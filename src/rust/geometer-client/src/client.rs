use std::collections::HashMap;
use std::path::Path;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::time::Duration;

use tokio::io::AsyncReadExt;
use tokio::sync::{Mutex, oneshot};
use tokio::task::JoinHandle;

use crate::client_lifecycle::{
    cleanup_error, combine_cleanup_results, join_tasks_until, mark_cleanup_complete,
    start_cleanup_supervisor, terminate_and_reap_until, terminate_process, wait_for_process_exit,
};
use crate::generated::contracts::{
    self, DiagnosticCategory, IpcCancelRejectedA0, IpcCancelledA0, IpcHelloA0, IpcRequestA0,
    IpcRequestB0, IpcRequestC0, IpcWelcomeA0, OperationOutcomeA0, OperationOutcomeB0,
    OperationOutcomeC0,
};
use crate::ipc::{self, Attachment, Frame, FrameKind};
use crate::operation_validation::{
    decode_and_validate_request, operation_declaration, result_uses_b0, result_uses_c0,
    validate_operation_response,
};
use crate::process::{
    BoxAsyncRead, BoxAsyncWrite, GeometerClientOptions, GeometerProcess, GeometerProcessController,
    GeometerProcessExit, spawn_default,
};
use crate::session_validation::{
    discover_executable, encode_reason, validate_effective_request, validate_welcome,
};
use crate::{IPC_IDENTITY, IndexedMeshPacketError};

#[cfg(test)]
#[path = "client_tests.rs"]
mod tests;
#[path = "client_transport.rs"]
mod transport;

#[cfg(test)]
use transport::shutdown_ack_matches;
use transport::{frame_failure, reader_task, stderr_task};

/// Generated executable IPC A0 welcome contract retained under the pilot facade name.
pub type Welcome = IpcWelcomeA0;

#[derive(Debug, thiserror::Error)]
pub enum GeometerClientError {
    #[error(transparent)]
    Contract(#[from] contracts::ContractError),
    #[error(transparent)]
    Frame(#[from] ipc::FrameError),
    #[error(transparent)]
    IndexedMeshPacket(#[from] IndexedMeshPacketError),
    #[error("Geometer IPC protocol failed: {0}")]
    Protocol(String),
    #[error("Geometer process failed: {0}")]
    Process(String),
    #[error("{}", format_operation_error(operation, diagnostics))]
    Operation {
        operation: String,
        diagnostics: Vec<contracts::DiagnosticA0>,
    },
    #[error("Geometer request was cancelled before execution")]
    Cancelled,
    #[error(
        "Geometer request timed out locally (queued cancellation accepted: {queued_cancelled})"
    )]
    Timeout { queued_cancelled: bool },
    #[error("Geometer client is closing or closed")]
    Closed,
    #[error("Geometer static backend failed: {0}")]
    Static(String),
}

fn format_operation_error(operation: &str, diagnostics: &[contracts::DiagnosticA0]) -> String {
    if diagnostics.is_empty() {
        return format!("Geometer operation {operation} failed");
    }
    let summary = diagnostics
        .iter()
        .map(|diagnostic| format!("[{}] {}", diagnostic.code, diagnostic.message))
        .collect::<Vec<_>>()
        .join("; ");
    format!("Geometer operation {operation} failed: {summary}")
}

#[derive(Clone, Debug)]
pub struct OperationResponse {
    pub outcome: OperationOutcome,
    pub attachments: Vec<Attachment>,
}

#[derive(Clone, Debug)]
pub enum OperationOutcome {
    A0(OperationOutcomeA0),
    B0(OperationOutcomeB0),
    C0(OperationOutcomeC0),
}

impl OperationOutcome {
    pub(crate) fn into_a0(self) -> Result<OperationOutcomeA0, GeometerClientError> {
        match self {
            Self::A0(value) => Ok(value),
            Self::B0(_) | Self::C0(_) => Err(GeometerClientError::Protocol(
                "received a non-A0 outcome for an A0 operation".to_owned(),
            )),
        }
    }

    pub(crate) fn into_b0(self) -> Result<OperationOutcomeB0, GeometerClientError> {
        match self {
            Self::B0(value) => Ok(value),
            Self::A0(_) | Self::C0(_) => Err(GeometerClientError::Protocol(
                "received a non-B0 outcome for a B0 operation".to_owned(),
            )),
        }
    }

    pub(crate) fn into_c0(self) -> Result<OperationOutcomeC0, GeometerClientError> {
        match self {
            Self::C0(value) => Ok(value),
            Self::A0(_) | Self::B0(_) => Err(GeometerClientError::Protocol(
                "received a non-C0 outcome for a C0 operation".to_owned(),
            )),
        }
    }
}

struct PendingRequest {
    operation: String,
    resident_bytes: usize,
    sender: oneshot::Sender<Result<Frame, PendingFailure>>,
}

#[derive(Clone)]
enum PendingFailure {
    Protocol(String),
    Process(String),
}

impl PendingFailure {
    fn into_client(self) -> GeometerClientError {
        match self {
            Self::Protocol(message) => GeometerClientError::Protocol(message),
            Self::Process(message) => GeometerClientError::Process(message),
        }
    }
}

struct ShutdownWaiter {
    sender: oneshot::Sender<Result<(), PendingFailure>>,
    pending_at_request: usize,
    rejected_queued: u32,
    active_eligible: bool,
}

pub(crate) struct Inner {
    stdin: Mutex<Option<BoxAsyncWrite>>,
    pub(crate) process: std::sync::Mutex<Box<dyn GeometerProcessController>>,
    pending: Mutex<HashMap<u64, PendingRequest>>,
    cancellation: Mutex<HashMap<u64, oneshot::Sender<Result<bool, PendingFailure>>>>,
    shutdown: Mutex<Option<ShutdownWaiter>>,
    stderr: Mutex<Vec<u8>>,
    pub(crate) tasks: std::sync::Mutex<Option<ClientTasks>>,
    next_request_id: AtomicU64,
    public_handles: AtomicUsize,
    closing: AtomicBool,
    closed: AtomicBool,
    pub(crate) process_reaped: AtomicBool,
    pub(crate) tasks_complete: AtomicBool,
    pub(crate) cleanup_complete: AtomicBool,
    pub(crate) cleanup_supervisor_started: AtomicBool,
    shutdown_timeout: Duration,
    stderr_capture_limit: usize,
    welcome: Arc<IpcWelcomeA0>,
}

impl Drop for Inner {
    fn drop(&mut self) {
        if self.process_reaped.load(Ordering::SeqCst) {
            return;
        }
        let process = self
            .process
            .get_mut()
            .unwrap_or_else(|poison| poison.into_inner());
        if !matches!(process.try_wait(), Ok(Some(_))) {
            let _ = process.terminate();
        }
    }
}

pub struct GeometerClient {
    inner: Arc<Inner>,
    welcome: Arc<IpcWelcomeA0>,
}

pub(crate) struct ClientTasks {
    pub(crate) reader: JoinHandle<()>,
    pub(crate) stderr: JoinHandle<()>,
}

impl Clone for GeometerClient {
    fn clone(&self) -> Self {
        self.inner.public_handles.fetch_add(1, Ordering::SeqCst);
        Self {
            inner: Arc::clone(&self.inner),
            welcome: Arc::clone(&self.welcome),
        }
    }
}

impl Drop for GeometerClient {
    fn drop(&mut self) {
        if self.inner.public_handles.fetch_sub(1, Ordering::SeqCst) != 1 {
            return;
        }
        if self.inner.cleanup_complete.load(Ordering::SeqCst) {
            return;
        }
        self.inner.closing.store(true, Ordering::SeqCst);
        let _ = terminate_process(&self.inner);
        if let Ok(runtime) = tokio::runtime::Handle::try_current() {
            let inner = Arc::clone(&self.inner);
            runtime.spawn(async move {
                let deadline = tokio::time::Instant::now() + inner.shutdown_timeout;
                let _ = finish_connection_until(
                    &inner,
                    PendingFailure::Process("last Geometer client handle was dropped".to_owned()),
                    true,
                    deadline,
                )
                .await;
                let _ = join_tasks_until(&inner, deadline).await;
                mark_cleanup_complete(&inner);
            });
        }
    }
}

pub struct OperationCall {
    client: GeometerClient,
    operation: String,
    request_id: u64,
    receiver: oneshot::Receiver<Result<Frame, PendingFailure>>,
}

impl OperationCall {
    pub fn request_id(&self) -> u64 {
        self.request_id
    }

    pub async fn cancel(&self, reason: Option<&str>) -> Result<bool, GeometerClientError> {
        self.client.cancel(self.request_id, reason).await
    }

    pub async fn wait(self) -> Result<OperationResponse, GeometerClientError> {
        let operation = self.operation;
        let frame = self
            .receiver
            .await
            .map_err(|_| GeometerClientError::Process("response channel closed".to_owned()))?
            .map_err(PendingFailure::into_client)?;
        decode_operation_response(&self.client.welcome, &operation, frame)
    }

    pub async fn wait_timeout(
        mut self,
        duration: Duration,
    ) -> Result<OperationResponse, GeometerClientError> {
        match tokio::time::timeout(duration, &mut self.receiver).await {
            Ok(received) => {
                let frame = received
                    .map_err(|_| {
                        GeometerClientError::Process("response channel closed".to_owned())
                    })?
                    .map_err(PendingFailure::into_client)?;
                decode_operation_response(&self.client.welcome, &self.operation, frame)
            }
            Err(_) => {
                let queued_cancelled = self
                    .client
                    .cancel(self.request_id, Some("local client timeout"))
                    .await?;
                Err(GeometerClientError::Timeout { queued_cancelled })
            }
        }
    }
}

fn decode_operation_response(
    welcome: &IpcWelcomeA0,
    operation: &str,
    frame: Frame,
) -> Result<OperationResponse, GeometerClientError> {
    if frame.kind == FrameKind::Cancelled {
        return Err(GeometerClientError::Cancelled);
    }
    if frame.kind != FrameKind::Response {
        return Err(GeometerClientError::Protocol(format!(
            "expected response for {operation}, received {:?}",
            frame.kind
        )));
    }
    let outcome = decode_outcome(welcome, operation, &frame.json)?;
    if outcome_operation(&outcome) != operation {
        return Err(GeometerClientError::Protocol(
            "response operation does not match its request".to_owned(),
        ));
    }
    validate_operation_response(welcome, operation, &outcome, &frame.attachments)?;
    Ok(OperationResponse {
        outcome,
        attachments: frame.attachments,
    })
}

impl GeometerClient {
    pub async fn spawn(
        executable: impl AsRef<Path>,
        client_name: &str,
        client_version: &str,
    ) -> Result<Self, GeometerClientError> {
        Self::spawn_with_options(
            executable,
            client_name,
            client_version,
            GeometerClientOptions::default(),
        )
        .await
    }

    /// Start the default Tokio-managed executable with explicit client bounds.
    pub async fn spawn_with_options(
        executable: impl AsRef<Path>,
        client_name: &str,
        client_version: &str,
        options: GeometerClientOptions,
    ) -> Result<Self, GeometerClientError> {
        let process = spawn_default(executable.as_ref())
            .map_err(|error| GeometerClientError::Process(error.to_string()))?;
        Self::from_process_with_options(process, client_name, client_version, options).await
    }

    /// Adopt a caller-launched process after the caller has applied its own
    /// platform containment and stream policy.
    pub async fn from_process(
        process: GeometerProcess,
        client_name: &str,
        client_version: &str,
    ) -> Result<Self, GeometerClientError> {
        Self::from_process_with_options(
            process,
            client_name,
            client_version,
            GeometerClientOptions::default(),
        )
        .await
    }

    /// Adopt a caller-launched process with explicit lifecycle bounds.
    pub async fn from_process_with_options(
        mut process: GeometerProcess,
        client_name: &str,
        client_version: &str,
        options: GeometerClientOptions,
    ) -> Result<Self, GeometerClientError> {
        let options = options.validate()?;
        process.set_cleanup_timeout(options.shutdown_timeout);
        let hello = contracts::encode_ipc_hello_a0_json(&IpcHelloA0 {
            client_name: client_name.to_owned(),
            client_version: client_version.to_owned(),
            protocols: vec![IPC_IDENTITY.to_owned()],
            capabilities: Some(vec!["raw_attachments".to_owned()]),
        })?;
        let welcome_frame = tokio::time::timeout(options.handshake_timeout, async {
            ipc::write_frame(
                process.stdin_mut(),
                &Frame {
                    kind: FrameKind::Hello,
                    request_id: 0,
                    json: hello,
                    attachments: Vec::new(),
                },
            )
            .await?;
            ipc::read_frame(process.stdout_mut()).await?.ok_or_else(|| {
                GeometerClientError::Process("child exited before welcome".to_owned())
            })
        })
        .await
        .map_err(|_| GeometerClientError::Process("Geometer handshake timed out".to_owned()))??;
        if welcome_frame.kind != FrameKind::Welcome
            || welcome_frame.request_id != 0
            || !welcome_frame.attachments.is_empty()
        {
            return Err(GeometerClientError::Protocol(
                "server did not return a valid welcome frame".to_owned(),
            ));
        }
        let welcome = contracts::decode_ipc_welcome_a0_json(&welcome_frame.json)?;
        validate_welcome(&welcome)?;
        let (stdin, stdout, stderr, controller) = process.into_parts();
        let welcome = Arc::new(welcome);
        let inner = Arc::new(Inner {
            stdin: Mutex::new(Some(stdin)),
            process: std::sync::Mutex::new(controller),
            pending: Mutex::new(HashMap::new()),
            cancellation: Mutex::new(HashMap::new()),
            shutdown: Mutex::new(None),
            stderr: Mutex::new(Vec::new()),
            tasks: std::sync::Mutex::new(None),
            next_request_id: AtomicU64::new(1),
            public_handles: AtomicUsize::new(1),
            closing: AtomicBool::new(false),
            closed: AtomicBool::new(false),
            process_reaped: AtomicBool::new(false),
            tasks_complete: AtomicBool::new(false),
            cleanup_complete: AtomicBool::new(false),
            cleanup_supervisor_started: AtomicBool::new(false),
            shutdown_timeout: options.shutdown_timeout,
            stderr_capture_limit: options.stderr_capture_limit,
            welcome: Arc::clone(&welcome),
        });
        let client = Self {
            inner: Arc::clone(&inner),
            welcome,
        };
        let reader = tokio::spawn(reader_task(Arc::clone(&inner), stdout));
        let stderr = tokio::spawn(stderr_task(Arc::clone(&inner), stderr));
        *inner
            .tasks
            .lock()
            .unwrap_or_else(|poison| poison.into_inner()) = Some(ClientTasks { reader, stderr });
        Ok(client)
    }

    pub async fn discover_and_spawn(
        client_name: &str,
        client_version: &str,
    ) -> Result<Self, GeometerClientError> {
        let path = discover_executable().ok_or_else(|| {
            GeometerClientError::Process(
                "could not discover geometer; set GEOMETER_EXECUTABLE".to_owned(),
            )
        })?;
        Self::spawn(path, client_name, client_version).await
    }

    /// Resolve the same local executable used by `discover_and_spawn` without launching it.
    pub fn find_executable() -> Option<std::path::PathBuf> {
        discover_executable()
    }

    pub fn welcome(&self) -> &IpcWelcomeA0 {
        &self.welcome
    }

    pub async fn stderr_text(&self) -> String {
        String::from_utf8_lossy(&self.inner.stderr.lock().await).into_owned()
    }

    pub async fn start_execute(
        &self,
        operation: &str,
        request_json: &[u8],
        mut attachments: Vec<Attachment>,
    ) -> Result<OperationCall, GeometerClientError> {
        let declaration = self
            .welcome
            .operation_catalog
            .operations
            .iter()
            .find(|candidate| candidate.identity == operation)
            .ok_or_else(|| {
                GeometerClientError::Protocol(format!(
                    "operation {operation} is absent from the negotiated catalog"
                ))
            })?;
        let request = decode_and_validate_request(declaration, request_json, &mut attachments)?;
        let json = match request {
            crate::operation_validation::OperationRequest::A0(request) => {
                contracts::encode_ipc_request_a0_json(&IpcRequestA0 {
                    operation: operation.to_owned(),
                    request,
                })?
            }
            crate::operation_validation::OperationRequest::B0(request) => {
                contracts::encode_ipc_request_b0_json(&IpcRequestB0 {
                    operation: operation.to_owned(),
                    request,
                })?
            }
            crate::operation_validation::OperationRequest::C0(request) => {
                contracts::encode_ipc_request_c0_json(&IpcRequestC0 {
                    operation: operation.to_owned(),
                    request,
                })?
            }
        };
        let request_id = self.next_request_id()?;
        let (sender, receiver) = oneshot::channel();
        let frame = Frame {
            kind: FrameKind::Request,
            request_id,
            json,
            attachments,
        };
        validate_effective_request(&frame, &self.welcome.limits)?;
        let resident_bytes = frame.encoded_size()?;
        let mut stdin_guard = self.inner.stdin.lock().await;
        if self.inner.closing.load(Ordering::SeqCst) || self.inner.closed.load(Ordering::SeqCst) {
            return Err(GeometerClientError::Closed);
        }
        let stdin = stdin_guard.as_mut().ok_or(GeometerClientError::Closed)?;
        let mut pending = self.inner.pending.lock().await;
        let pending_bytes = pending.values().try_fold(0_usize, |total, request| {
            total.checked_add(request.resident_bytes).ok_or_else(|| {
                GeometerClientError::Protocol("pending request byte accounting overflow".to_owned())
            })
        })?;
        if pending.len() >= self.welcome.limits.queued_requests as usize
            || pending_bytes
                .checked_add(resident_bytes)
                .is_none_or(|value| value > self.welcome.limits.resident_request_bytes as usize)
        {
            return Err(GeometerClientError::Protocol(
                "request exceeds the welcome queue or resident-byte limit".to_owned(),
            ));
        }
        pending.insert(
            request_id,
            PendingRequest {
                operation: operation.to_owned(),
                resident_bytes,
                sender,
            },
        );
        if let Err(error) = ipc::write_frame(stdin, &frame).await {
            pending.remove(&request_id);
            drop(pending);
            drop(stdin_guard);
            let failure = frame_failure("request write", &error);
            fail_connection(&self.inner, failure.clone()).await;
            return Err(failure.into_client());
        }
        drop(pending);
        drop(stdin_guard);
        Ok(OperationCall {
            client: self.clone(),
            operation: operation.to_owned(),
            request_id,
            receiver,
        })
    }

    pub async fn execute(
        &self,
        operation: &str,
        request_json: &[u8],
        attachments: Vec<Attachment>,
    ) -> Result<OperationResponse, GeometerClientError> {
        self.start_execute(operation, request_json, attachments)
            .await?
            .wait()
            .await
    }

    pub(crate) async fn poison_protocol(&self, message: String) -> GeometerClientError {
        fail_connection(&self.inner, PendingFailure::Protocol(message.clone())).await;
        GeometerClientError::Protocol(message)
    }

    pub async fn cancel(
        &self,
        request_id: u64,
        reason: Option<&str>,
    ) -> Result<bool, GeometerClientError> {
        if request_id == 0 {
            return Err(GeometerClientError::Protocol(
                "cancellation requires a nonzero request id".to_owned(),
            ));
        }
        let frame = Frame {
            kind: FrameKind::Cancel,
            request_id,
            json: encode_reason(reason)?,
            attachments: Vec::new(),
        };
        let mut stdin_guard = self.inner.stdin.lock().await;
        if self.inner.closing.load(Ordering::SeqCst) || self.inner.closed.load(Ordering::SeqCst) {
            return Err(GeometerClientError::Closed);
        }
        let stdin = stdin_guard.as_mut().ok_or(GeometerClientError::Closed)?;
        let (sender, receiver) = oneshot::channel();
        {
            let mut cancellation = self.inner.cancellation.lock().await;
            match cancellation.entry(request_id) {
                std::collections::hash_map::Entry::Vacant(entry) => {
                    entry.insert(sender);
                }
                std::collections::hash_map::Entry::Occupied(_) => {
                    return Err(GeometerClientError::Protocol(
                        "a cancellation is already pending for this request".to_owned(),
                    ));
                }
            }
        }
        if let Err(error) = ipc::write_frame(stdin, &frame).await {
            self.inner.cancellation.lock().await.remove(&request_id);
            drop(stdin_guard);
            let failure = frame_failure("cancellation write", &error);
            fail_connection(&self.inner, failure.clone()).await;
            return Err(failure.into_client());
        }
        drop(stdin_guard);
        receiver
            .await
            .map_err(|_| GeometerClientError::Process("cancellation channel closed".to_owned()))?
            .map_err(PendingFailure::into_client)
    }

    pub async fn close(&self) -> Result<(), GeometerClientError> {
        let deadline = tokio::time::Instant::now() + self.inner.shutdown_timeout;
        let process_result = self.close_until(deadline).await;
        let task_result = join_tasks_until(&self.inner, deadline).await;
        mark_cleanup_complete(&self.inner);
        combine_cleanup_results(process_result, task_result)
    }

    async fn close_until(&self, deadline: tokio::time::Instant) -> Result<(), GeometerClientError> {
        if self.inner.closed.load(Ordering::SeqCst) {
            return terminate_and_reap_until(&self.inner, deadline)
                .await
                .map_err(cleanup_error);
        }
        if self.inner.closing.swap(true, Ordering::SeqCst) {
            return finish_connection_until(
                &self.inner,
                PendingFailure::Process(
                    "Geometer shutdown was resumed by another cleanup caller".to_owned(),
                ),
                true,
                deadline,
            )
            .await
            .map_err(cleanup_error);
        }
        let (sender, receiver) = oneshot::channel();
        let mut stdin_guard = self.inner.stdin.lock().await;
        let stdin = stdin_guard.as_mut().ok_or(GeometerClientError::Closed)?;
        let pending_at_request = self.inner.pending.lock().await.len();
        *self.inner.shutdown.lock().await = Some(ShutdownWaiter {
            sender,
            pending_at_request,
            rejected_queued: 0,
            active_eligible: false,
        });
        let shutdown_frame = Frame {
            kind: FrameKind::Shutdown,
            request_id: 0,
            json: encode_reason(None)?,
            attachments: Vec::new(),
        };
        if let Err(error) = ipc::write_frame(stdin, &shutdown_frame).await {
            self.inner.shutdown.lock().await.take();
            drop(stdin_guard);
            let failure = frame_failure("graceful shutdown write", &error);
            return Err(failure_after_cleanup(&self.inner, failure, deadline).await);
        }
        drop(stdin_guard);
        self.await_shutdown_ack(deadline, receiver).await?;
        let status = self.await_child_exit(deadline).await?;
        if !status.success() {
            let failure = PendingFailure::Process(format!("Geometer exited with {status}"));
            return Err(failure_after_cleanup(&self.inner, failure, deadline).await);
        }
        self.inner.closed.store(true, Ordering::SeqCst);
        Ok(())
    }

    async fn await_shutdown_ack(
        &self,
        deadline: tokio::time::Instant,
        receiver: oneshot::Receiver<Result<(), PendingFailure>>,
    ) -> Result<(), GeometerClientError> {
        let failure = match tokio::time::timeout_at(deadline, receiver).await {
            Ok(Ok(Ok(()))) => return Ok(()),
            Ok(Ok(Err(failure))) => failure,
            Ok(Err(_)) => PendingFailure::Process("shutdown channel closed".to_owned()),
            Err(_) => PendingFailure::Process("graceful shutdown timed out".to_owned()),
        };
        Err(failure_after_cleanup(&self.inner, failure, deadline).await)
    }

    async fn await_child_exit(
        &self,
        deadline: tokio::time::Instant,
    ) -> Result<GeometerProcessExit, GeometerClientError> {
        match wait_for_process_exit(&self.inner, deadline).await {
            Ok(Some(status)) => Ok(status),
            Ok(None) => {
                let failure = PendingFailure::Process(
                    "Geometer did not exit before the shutdown deadline".to_owned(),
                );
                Err(failure_after_cleanup(&self.inner, failure, deadline).await)
            }
            Err(error) => {
                let failure = PendingFailure::Process(format!("child wait failed: {error}"));
                Err(failure_after_cleanup(&self.inner, failure, deadline).await)
            }
        }
    }

    pub async fn terminate(&self) -> Result<(), GeometerClientError> {
        self.inner.closing.store(true, Ordering::SeqCst);
        let deadline = tokio::time::Instant::now() + self.inner.shutdown_timeout;
        let process_result = finish_connection_until(
            &self.inner,
            PendingFailure::Process("Geometer process was terminated by the client".to_owned()),
            true,
            deadline,
        )
        .await
        .map_err(cleanup_error);
        let task_result = join_tasks_until(&self.inner, deadline).await;
        mark_cleanup_complete(&self.inner);
        combine_cleanup_results(process_result, task_result)
    }

    fn next_request_id(&self) -> Result<u64, GeometerClientError> {
        let id = self.inner.next_request_id.fetch_add(1, Ordering::SeqCst);
        if id == 0 || id == u64::MAX {
            return Err(GeometerClientError::Protocol(
                "request identifier space is exhausted".to_owned(),
            ));
        }
        Ok(id)
    }
}

async fn fail_connection(inner: &Arc<Inner>, failure: PendingFailure) {
    let deadline = tokio::time::Instant::now() + inner.shutdown_timeout;
    let _ = finish_connection_until(inner, failure, true, deadline).await;
    start_cleanup_supervisor(inner, deadline);
}

async fn failure_after_cleanup(
    inner: &Arc<Inner>,
    failure: PendingFailure,
    deadline: tokio::time::Instant,
) -> GeometerClientError {
    let primary = failure.clone().into_client();
    match finish_connection_until(inner, failure, true, deadline).await {
        Ok(()) => primary,
        Err(cleanup) => GeometerClientError::Process(format!(
            "{primary}; additional cleanup failure: {cleanup}"
        )),
    }
}

async fn finish_connection_until(
    inner: &Arc<Inner>,
    failure: PendingFailure,
    kill_child: bool,
    deadline: tokio::time::Instant,
) -> std::io::Result<()> {
    let first_terminal = !inner.closed.swap(true, Ordering::SeqCst);
    inner.closing.store(true, Ordering::SeqCst);
    if first_terminal {
        inner.stdin.lock().await.take();
        for (_, pending) in inner.pending.lock().await.drain() {
            let _ = pending.sender.send(Err(failure.clone()));
        }
        for (_, cancellation) in inner.cancellation.lock().await.drain() {
            let _ = cancellation.send(Err(failure.clone()));
        }
        if let Some(shutdown) = inner.shutdown.lock().await.take() {
            let _ = shutdown.sender.send(Err(failure.clone()));
        }
    }
    if kill_child {
        terminate_and_reap_until(inner, deadline).await?;
    }
    Ok(())
}

fn decode_outcome(
    welcome: &IpcWelcomeA0,
    operation: &str,
    json: &[u8],
) -> Result<OperationOutcome, contracts::ContractError> {
    let declaration =
        operation_declaration(&welcome.operation_catalog, operation).map_err(|error| {
            contracts::ContractError::Validation {
                path: "/operation".to_owned(),
                message: error.to_string(),
            }
        })?;
    if result_uses_c0(declaration) {
        Ok(OperationOutcome::C0(
            contracts::decode_operation_outcome_c0_json(json)?,
        ))
    } else if result_uses_b0(declaration) {
        Ok(OperationOutcome::B0(
            contracts::decode_operation_outcome_b0_json(json)?,
        ))
    } else {
        Ok(OperationOutcome::A0(
            contracts::decode_operation_outcome_a0_json(json)?,
        ))
    }
}

fn outcome_operation(outcome: &OperationOutcome) -> String {
    match outcome {
        OperationOutcome::A0(OperationOutcomeA0::Success(value)) => value.operation.clone(),
        OperationOutcome::A0(OperationOutcomeA0::Failure(value)) => value.operation.clone(),
        OperationOutcome::B0(OperationOutcomeB0::Success(value)) => value.operation.clone(),
        OperationOutcome::B0(OperationOutcomeB0::Failure(value)) => value.operation.clone(),
        OperationOutcome::C0(OperationOutcomeC0::Success(value)) => value.operation.clone(),
        OperationOutcome::C0(OperationOutcomeC0::Failure(value)) => value.operation.clone(),
    }
}
