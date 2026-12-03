# Rust Contracts And Native Clients

## Current status

`src/rust/geometer-client` is the async, Tokio-based `geometer-client` crate. Its
operation DTOs and strict Serde codecs are generated from the normalized
TypeSpec catalog. The live client spawns one persistent native
`geometer(.exe) serve --stdio` process and executes model bounds, model/mesh
and HLR through their named attachments.

The separate `src/rust/geometer-sys` crate is the narrow unsafe boundary for
the static C ABI SDK. Release SDK archives carry that crate beside their link
manifest. Its build script requires an explicit extracted SDK path, validates
release/target/runtime compatibility, and never downloads an SDK. Applications
should keep operation contracts and codecs in the safe generated client layer;
they must not create per-operation extern declarations or bind OCCT directly.

With the `direct-static` feature, `GeometerDirectClient` sends the same
catalog-defined request JSON and named attachments through the static C ABI.
The process and direct client types expose the same typed operation methods;
their request construction, generated validation, result decoding, attachment
integrity checks, and protocol-error handling are implemented once over the
shared safe backend boundary.
All direct clients share one bounded FIFO and one dedicated executor thread for
the process. Queue saturation fails locally. Dropped clients do not cancel
queued work; an active timeout is observational and the executor continues to
copy/free every Geometer-owned result before starting the next request. Use
self-hosted worker processes when hard cancellation or crash containment is
required.

The feature also re-exports the safe `serve_stdio()` bootstrap. A statically
linked application can reserve a hidden `serve --stdio` mode, spawn copies of
its own executable through the ordinary `GeometerClient`, and retain the
multi-process concurrency/crash boundary without distributing a second
`geometer` executable.

The
[`direct_static_illustration`](../../src/rust/geometer-client/examples/direct_static_illustration.rs)
example is the release qualification sample for the in-process path. Static SDK
validation builds it with `direct-static`, copies only the resulting application
binary into an unrelated package directory, removes Geometer executable
discovery variables and the normal executable search path, and runs a complete
STEP-to-SVG illustration. Qualification also rejects dynamic Geometer or OCCT
imports. This is distinct from `mesh_illustration`, which deliberately exercises
the sibling-process client.

The client provides typed `model_tessellation`, B0 `mesh_illustration` /
`model_illustration`, and C0 `model_illustration_c0` / `model_illustration_geometry_c0`
/ `model_hlr_projection_c0` / `mesh_hlr_projection_c0` methods using generated DTOs. Optional
`mesh_illustration_with_hlr(input, hlr)` returns the native composed SVG with
visibility-filtered outline/detail; consumers do not arrange SVG layers. The complete
[native STEP-to-SVG example](mesh-illustration-native.md) needs no JS/WASM runtime
or handwritten subprocess protocol. These additions require a matching catalog
and an exactly matching catalog/C ABI generation. Explicit `*_a0` methods are
retained only for compatibility tests and controlled migration.

The executable implementation preserves every file-oriented CLI command. Its
stdin and stdout are switched to binary mode on Windows; stdout is reserved for
complete A0 frames and stderr is captured separately by the client.

The TypeSpec source owns the strict hello, welcome, request, reason,
cancelled, cancel-rejected, protocol-error, shutdown-ack, and embedded
operation-catalog shapes. Generated C++ and Rust codecs are used by both ends
of the live connection, including the production request envelope. Model and
mesh HLR are implemented typed surfaces. Release promotion remains separately
gated on independent review, demo acceptance, hosted Windows, Linux x64, Linux
ARM64, and macOS ARM64 evidence.

The crate carries a local `wn-dev-std` 2026.10.26 Rust profile. Its stable
toolchain components, denied Rust/Clippy lints, declared Cargo signoff commands,
and strict Tree-sitter hygiene policy are enforced from the repository Rust
Rack stratum.

## Generated contracts

`scripts/generate-rust-contracts.mjs` reads the same normalized catalog as the
C++ and TypeScript generators and writes
`src/rust/geometer-client/src/generated`. Generated operation and IPC structs use
`deny_unknown_fields`; direct deserialization rejects duplicate keys and
trailing data; validation rejects non-finite/range-invalid numbers and contract
literals. Optional fields use a presence-aware deserializer so an absent value
maps to `None` while explicit JSON `null` is rejected.

All contract test vectors replay through this projection. Generation is
part of `npm run generate:contracts` and freshness is part of
`npm run check:contracts`.

The generated operation catalog is also used by the Rust client during handshake
negotiation. Packed request/result roots are deliberately excluded from generated
JSON codecs: their logical DTOs remain generated, while logical request decoding
and request/result identity matching are generated in
`generated/dispatch.rs` from the TypeSpec IPC unions and catalog roots. The
generic client selects the exact negotiated request contract before decoding;
it does not guess from union order (bounds and HLR can both accept `{}`). This
also allows generic `execute` calls for advertised native topology operations.
Their experimental lifecycle is unchanged; generated support is not production
promotion. New logical operations must join the authored TypeSpec unions and
catalog, then regenerate all bindings, rather than add handwritten Rust
dispatch cases. Attachment and runtime-availability checks still use the
negotiated operation declaration; packed packet dispatch stays separate.

The `model_tessellation()` facade returns colored millimeter
meshes through a generated attachment contract. See
[model tessellation A0](model-tessellation-a0.md) for defaults, limits and current
release-qualification status. It requires a matching executable; it is
not present in the released 2026.9.4 binary.

## Client lifecycle

`GeometerClient::find_executable()` resolves the same local path as
`discover_and_spawn()` without launching it, so desktop consumers can show or
override the selected executable. Windows spawn uses `CREATE_NO_WINDOW` while
retaining piped stdin/stdout/stderr. These process-support helpers are not new
TypeSpec geometry operations. The optional
[Rust/wgpu demo](../../examples/rust/native_viewer/README.md) demonstrates the
typed native APIs without adding GUI dependencies to this crate.

`GeometerClient::spawn()` starts an explicit executable path, sends `hello`,
and requires a `welcome` selecting `a0`, the exact normalized-catalog digest,
all required capabilities, and effective limits no larger than the A0 maxima.
`discover_and_spawn()` additionally checks `GEOMETER_EXECUTABLE`, an executable
sibling, and the source checkout's grouped native distribution path.

Production desktop applications may instead launch and contain the executable
themselves, then call `GeometerClient::from_process()` (or
`from_process_with_options()` for explicit bounds). A `GeometerProcess`
atomically transfers three binary async streams and a
`GeometerProcessController`; the client still owns all framing, negotiation,
request routing, stderr draining and shutdown. This lets a consumer assign a
Windows Job Object or POSIX process group/session before any protocol bytes are
sent. The controller's `try_wait()` reports completion only after the whole
containment unit is reaped or proven empty, `terminate()` is prompt and
idempotent, and its `Drop` is the final cleanup backstop. Production containment
controllers should synchronously prove their tree empty in `Drop`; the portable
Tokio launcher and example can only request termination and delegate final
reaping to Tokio's process runtime.

`GeometerClientOptions` bounds handshake time, graceful/forced cleanup time and
captured stderr. Negotiation failure, handshake timeout or cancellation drops
the construction guard, terminates the supplied process and continues reaping
it on the current Tokio runtime. Dropping the final public client handle does
the same; internal reader tasks do not keep an abandoned child alive. A caller
that wraps blocking OS pipe handles can use an async adapter such as
`tokio::fs::File::from_std`; the adapter, not Geometer's protocol reader, must
keep blocking reads off Tokio worker threads.

One absolute shutdown deadline covers protocol acknowledgment, escalation,
process reaping and stream-task cleanup. A stream adapter that never reports EOF
is aborted at that deadline. Protocol-terminal state and verified cleanup are
tracked separately, so cleanup errors are surfaced and a later `close()` can
retry containment proof instead of treating the earlier failure as success.
Cancelling a `close()` future aborts any stream tasks whose handles it had
claimed, and a later `close()` escalates an interrupted graceful shutdown to
termination. Terminal reader failures start the same bounded task-cleanup
supervisor without requiring another public API call.

The complete [supervised-process example](../../src/rust/geometer-client/examples/supervised_process.rs)
shows the portable ownership contract. Platform containment remains consumer
policy: assign it before constructing `GeometerProcess`, retain it in the
controller, and make the controller's `Drop` prove the contained process tree
is empty.

Calls receive monotonically increasing nonzero `u64` request identifiers. One
reader task routes responses exclusively by identifier and verifies that the
generated outcome operation matches the pending operation. Unknown,
completed, malformed, or wrong-direction frames fail the connection and every
pending call.

`GeometerClient::model_hlr_projection()` accepts STEP bytes and HLR options
(use `model_hlr_projection_c0()` for chained paths and arc/cubic curve fitting).
`mesh_hlr_projection()` accepts a `MeshCollectionA0` and the generated
`MeshHlrProjectionRequestB0`, then returns a correlated B0 fragment digest for
illustration composition (`mesh_hlr_projection_c0()` returns C0 curves and paths).
The explicit `mesh_hlr_projection_a0()` compatibility method accepts an
indexed-mesh A0 packet; `MeshHlrProjectionRequestA0::from_mesh()` encodes a
structured mesh.

`OperationCall::cancel()` requests queue-only cancellation. `wait_timeout()` is
a local timeout: it sends a cancellation request and reports whether the server
removed queued work; it never claims an active OCCT operation stopped. The
client continues draining any active terminal response. `close()` performs the
30-second graceful protocol shutdown, while `terminate()` is the explicit
forced-child escalation. Captured stderr is available through `stderr_text()`.

## Supervised runtime

`geometer_client::runtime` is the generic host runtime for applications that
run many operations over a job or a session. It knows no application data
model.

- `GeometerRuntime::new(RuntimeConfig)` validates settings and starts nothing.
  `RuntimeConfig::new(transport)` supplies the defaults; hosts adjust its
  public fields. It selects the transport (`Transport::Process` with an
  `ExecutableSource`: an explicit path, `find_executable()` discovery, or a
  host resolver such as a bundle extractor), the pool size (1 to 64), an
  optional exact `RuntimePin` (release version and C ABI generation), the
  per-call deadline (120 seconds by default), the startup deadline for
  spawning a process worker and completing its handshake (10 seconds by
  default, at most 5 minutes), the hello client name and version, and the
  `FatalPolicy`.
- `lease()` reuses an idle worker or starts one. A worker opens its
  executable with writes denied, hashes it, spawns it, checks the pin and
  hashes it again; every worker must report the same `ArtifactIdentity`
  (release, C ABI generation and executable digest). Starts are serialized
  under the pool lock and bounded by the startup deadline; a host resolver
  runs before that bound. A lease is exclusive until dropped.
- `Worker::run(name, |client| ...)` executes typed calls through
  `WorkerClient`, which has the same typed methods as `GeometerClient`. An
  operation error is local to the request. Any other client error, or the
  deadline (`"{name} deadline exceeded"`), terminates the process and
  retires the worker. Hosts retire a worker whose result they reject with
  `mark_broken(reason)`. A retired worker refuses further calls.
- A retired worker never returns to service, whether or not the host reports
  the failure. When its lease ends it is closed; under `FatalPolicy::Latch`
  the runtime latches with its reason and every later lease fails (batch
  jobs), and under `FatalPolicy::Respawn` the next lease starts a verified
  replacement (interactive hosts). A lease that unwinds from a panic is
  treated the same way. `fail(message)` reports a host-side fatal failure
  under the same policy.
- `finish()` waits for active leases, closes every worker and reports the
  latched failure together with any cleanup failure.
- The runtime is blocking. Lease and call from ordinary threads; async hosts
  call from `tokio::task::spawn_blocking`. A worker never panics inside a
  Tokio runtime context: there it drives its private runtime, and closes and
  drops it, on a short-lived helper thread. Its calls still block the
  calling thread.
- `ArtifactIdentity::result_identity(operation, schema)` gives the
  `ResultIdentity` for cached results. `ResultCache` is a bounded in-memory
  LRU of successful opaque results keyed by the caller's request digest and
  that identity. With the `disk-cache` feature, `DiskResultCache` keeps the
  same records in a host-chosen directory: records are written atomically
  under an OS lock, bounded by `DiskCacheLimits`, evicted oldest first, and
  named by a `DiskCacheLayout` so different applications never adopt each
  other's files. Corrupt, foreign or oversized records are misses. Callers
  insert only results their own completion accepted, and complete every hit
  again.
- A `DiskCacheLayout` is an on-disk compatibility shape. Its record format
  string and namespace alone derive the writer lock
  `.{namespace}-write-lock`, the generation marker
  `.{namespace}-directory-generation` and its staging files, the marker's
  10-byte magic (the first four namespace characters uppercased and padded
  with `_`, then `CDIR01`), the record file names and the record header. A
  host that keeps its two strings keeps reading its earlier releases'
  directories, and should pin those derived names in its own tests.
- With the `test-support` feature, `Transport::Fake` starts in-process
  `FakeWorker`s instead of processes, so hosts can test their supervision,
  batching and caching without a Geometer executable. Everything except the
  process boundary is the real runtime. It is not for production builds.

`Transport`, `ExecutableSource`, `RuntimeConfig`, `ArtifactIdentity` (built
with `ArtifactIdentity::new`), `DiskCacheLimits` and `Failure` are
non-exhaustive. An application serving as its own single-file worker and the
in-process `direct-static` client are planned as further transports behind
the same `WorkerClient` surface.

## Wire projection

The frame layout and limits are exactly those in
[Executable IPC A0](executable-ipc-a0.md). The client uses these strict JSON
objects inside frames:

| Frame | JSON projection |
| --- | --- |
| `hello` | `client_name`, `client_version`, `protocols`, optional `capabilities` |
| `welcome` | release/C ABI/IPC identities, catalog digest and operation catalog, effective limits, capabilities |
| `request` | `operation` and the operation-specific `request` object |
| `response` | generated `OperationOutcomeA0` |
| `cancel`, `shutdown` | optional `reason` |
| `cancelled` | `status: "cancelled"` |
| `cancel_rejected`, `protocol_error` | status plus a transport diagnostic |
| `shutdown_ack` | the three fields defined by the A0 spec |

Raw attachments follow the JSON section with their declared name, media type,
and data lengths. They are never base64 encoded.

## Verification

The Rust Rack stratum checks formatting, Clippy with warnings denied, all
contract vectors, exact shutdown bytes in both C++ and Rust, binary attachment
round trips, fixed-header rejection before payload allocation, strict malformed
request recovery, unknown and queued cancellation, local timeout behavior,
duplicate-attachment correlation, wrong-direction fatal handling,
close/request race resolution, repeated real STEP work through one child,
graceful shutdown, and typed illustration IPC from a clean
Cargo-listed source staging against the platform executable in
`dist/native/<platform>/`. The staging carries `geometer-sys` beside
`geometer-client`, matching the static SDK layout; crates.io publication is not
part of this release model. Static direct-link qualification separately builds
and runs the packaged illustration sample from the relocated SDK.
The external-process suite additionally proves a caller-supplied lifecycle
controller through model tessellation, Fast HLR and HLR-composed illustration;
last-handle drop, handshake timeout and cancelled construction must terminate,
reap and drop that controller. Non-EOF stream adapters are aborted at the
shared deadline, cancelled shutdown writes and task joins remain retryable, and
injected controller errors remain visible and retryable.
The failure-path matrix additionally covers incompatible negotiation,
oversized fixed headers before payload reads, broken stdout, explicit forced
termination with pending requests, the server shutdown deadline, and an
independently unexpected child exit. The forced-termination case closed a
reader/terminator race that could otherwise leave a pending call unresolved.
The deadline and unexpected-exit cases use non-distributed native test servers
with deterministic timing/failure injection; the production server retains its
30-second deadline. Native and release CI run these live Rust tests on
every supported native platform after building that platform's executable.
## STEP MIME inputs and defaults

The maintained client normalizes valid STEP input MIME values to `model/step` before sending attachments. This includes case variants, comments, unknown parameters and the legacy `application/step` spelling. New constructors and attachment producers use `model/step`; response validation remains exact. See the [STEP media policy](../geometer/adr/geometer-adr-020-standard-step-media-types.md).
