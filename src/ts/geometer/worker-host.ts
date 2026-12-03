import type {
  OperationOutcomeA0,
  OperationOutcomeB0,
  OperationOutcomeC0,
} from "./generated/index.js";
import {
  encodeOperationOutcomeA0Json,
  encodeOperationOutcomeB0Json,
  encodeOperationOutcomeC0Json,
} from "./generated/index.js";
import type { EmscriptenGeometerFactory, GeometerOperationAttachment } from "./wasm.js";
import {
  createGeometerWasmClient,
  GeometerOperationError,
  GeometerWasmTransportError,
} from "./wasm.js";
import type {
  GeometerWorkerAttachmentMessage,
  GeometerWorkerRequestMessage,
  GeometerWorkerResponseMessage,
  GeometerWorkerSerializedError,
} from "./worker.js";
import { GEOMETER_WASM_WORKER_PROTOCOL } from "./worker.js";

export interface GeometerWorkerScope {
  addEventListener(type: "message", listener: (event: MessageEvent<unknown>) => void): void;
  close?(): void;
  postMessage(message: GeometerWorkerResponseMessage, transfer?: readonly Transferable[]): void;
}

export interface GeometerWorkerHostOptions {
  /** Worker-local Emscripten options merged before structured-cloned initialization options. */
  readonly moduleOptions?: Readonly<Record<string, unknown>>;
}

/** Installs the generic Geometer A0 protocol into a dedicated Worker scope. */
export function startGeometerWorkerHost(
  factory: EmscriptenGeometerFactory,
  scope: GeometerWorkerScope,
  options: GeometerWorkerHostOptions = {},
): void {
  let clientPromise: ReturnType<typeof createGeometerWasmClient> | undefined;
  let operationQueue = Promise.resolve();
  let shutdownQueued = false;

  scope.addEventListener("message", (event) => {
    const request = event.data;
    if (!isWorkerRequest(request)) {
      if (
        isRecord(request) &&
        request.protocol === GEOMETER_WASM_WORKER_PROTOCOL &&
        typeof request.requestId === "string"
      ) {
        postError(request.requestId, new Error("Malformed Geometer Worker request."));
      }
      return;
    }
    if (request.kind === "initialize") {
      void initialize(request);
      return;
    }
    if (shutdownQueued) {
      postError(request.requestId, new Error("Geometer Worker shutdown is already queued."));
      return;
    }
    shutdownQueued = request.kind === "shutdown";
    operationQueue = operationQueue.then(
      () => dispatchSerialized(request),
      () => dispatchSerialized(request),
    );
  });

  async function initialize(
    request: Extract<GeometerWorkerRequestMessage, { kind: "initialize" }>,
  ): Promise<void> {
    if (clientPromise) {
      postError(request.requestId, new Error("Geometer Worker is already initialized."));
      return;
    }
    clientPromise = createGeometerWasmClient(factory, {
      ...(options.moduleOptions ?? {}),
      ...request.moduleOptions,
      wasmBinary: request.wasmBinary,
    });
    try {
      const client = await clientPromise;
      scope.postMessage({
        capabilities: client.capabilities,
        kind: "ready",
        protocol: GEOMETER_WASM_WORKER_PROTOCOL,
        requestId: request.requestId,
      });
    } catch (error) {
      clientPromise = undefined;
      postError(request.requestId, error);
    }
  }

  async function dispatchSerialized(
    request: Exclude<GeometerWorkerRequestMessage, { kind: "initialize" }>,
  ): Promise<void> {
    try {
      if (request.kind === "shutdown") {
        scope.postMessage({
          kind: "closed",
          protocol: GEOMETER_WASM_WORKER_PROTOCOL,
          requestId: request.requestId,
        });
        scope.close?.();
        return;
      }
      if (!clientPromise) throw new Error("Geometer Worker is not initialized.");
      const client = await clientPromise;
      const response = client.execute(
        request.operation,
        request.requestJson,
        request.attachments.map((attachment) => ({
          data: new Uint8Array(attachment.data),
          mediaType: attachment.mediaType,
          name: attachment.name,
        })),
      );
      const attachments = response.attachments.map(toTransferAttachment);
      scope.postMessage(
        {
          attachments,
          kind: "operation_result",
          outcomeJson: request.operation.endsWith(".c0")
            ? encodeOperationOutcomeC0Json(response.outcome as OperationOutcomeC0)
            : request.operation.endsWith(".b0")
              ? encodeOperationOutcomeB0Json(response.outcome as OperationOutcomeB0)
              : encodeOperationOutcomeA0Json(response.outcome as OperationOutcomeA0),
          protocol: GEOMETER_WASM_WORKER_PROTOCOL,
          requestId: request.requestId,
        },
        attachments.map((attachment) => attachment.data),
      );
    } catch (error) {
      postError(request.requestId, error);
    }
  }

  function postError(requestId: string, error: unknown): void {
    scope.postMessage({
      error: serializeError(error),
      kind: "error",
      protocol: GEOMETER_WASM_WORKER_PROTOCOL,
      requestId,
    });
  }
}

function isWorkerRequest(value: unknown): value is GeometerWorkerRequestMessage {
  if (!isRecord(value) || value.protocol !== GEOMETER_WASM_WORKER_PROTOCOL) return false;
  if (typeof value.requestId !== "string" || typeof value.kind !== "string") return false;
  if (value.kind === "shutdown") return true;
  if (value.kind === "initialize") {
    return isRecord(value.moduleOptions) && value.wasmBinary instanceof ArrayBuffer;
  }
  if (value.kind === "execute") {
    return (
      typeof value.operation === "string" &&
      typeof value.requestJson === "string" &&
      Array.isArray(value.attachments) &&
      value.attachments.every(isAttachmentMessage)
    );
  }
  return false;
}

function isAttachmentMessage(value: unknown): value is GeometerWorkerAttachmentMessage {
  return (
    isRecord(value) &&
    value.data instanceof ArrayBuffer &&
    typeof value.mediaType === "string" &&
    typeof value.name === "string"
  );
}

function toTransferAttachment(
  attachment: GeometerOperationAttachment,
): GeometerWorkerAttachmentMessage {
  if (
    attachment.data.buffer instanceof ArrayBuffer &&
    attachment.data.byteOffset === 0 &&
    attachment.data.byteLength === attachment.data.buffer.byteLength
  ) {
    return {
      data: attachment.data.buffer,
      mediaType: attachment.mediaType,
      name: attachment.name,
    };
  }
  const copy = new Uint8Array(attachment.data.byteLength);
  copy.set(attachment.data);
  return { data: copy.buffer, mediaType: attachment.mediaType, name: attachment.name };
}

function serializeError(error: unknown): GeometerWorkerSerializedError {
  if (error instanceof GeometerWasmTransportError) {
    return {
      code: error.code,
      message: error.message,
      name: error.name,
      ...(error.stack ? { stack: error.stack } : {}),
    };
  }
  if (error instanceof GeometerOperationError) {
    return {
      diagnostics: error.diagnostics,
      message: error.message,
      name: error.name,
      operation: error.operation,
      ...(error.stack ? { stack: error.stack } : {}),
    };
  }
  if (error instanceof Error) {
    return {
      message: error.message,
      name: error.name,
      ...(error.stack ? { stack: error.stack } : {}),
    };
  }
  return { message: String(error), name: "Error" };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
