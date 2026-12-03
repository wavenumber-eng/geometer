// Classic-worker adapter for Geometer's governed generic WASM operation ABI.
// Geometry behavior remains in the production C++ operation registry.
(function installGeometerOperationWorker(global) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function asBytes(data) {
    if (data instanceof Uint8Array) return data;
    if (data instanceof ArrayBuffer) return new Uint8Array(data);
    if (ArrayBuffer.isView(data)) {
      return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    }
    throw new TypeError("Attachment data must be a Uint8Array or ArrayBuffer.");
  }

  function allocate(module, bytes, allocations) {
    if (bytes.byteLength === 0) return 0;
    const pointer = module._malloc(bytes.byteLength);
    if (!pointer) throw new Error(`Could not allocate ${bytes.byteLength} WASM bytes.`);
    module.HEAPU8.set(bytes, pointer);
    allocations.push(pointer);
    return pointer;
  }

  function allocateSlot(module, allocations) {
    const pointer = module._malloc(4);
    if (!pointer) throw new Error("Could not allocate a WASM output slot.");
    allocations.push(pointer);
    module.HEAPU32[pointer >>> 2] = 0;
    return pointer;
  }

  function normalizeAttachments(attachments) {
    if (!attachments) return [];
    return Array.isArray(attachments) ? attachments.filter(Boolean) : [attachments];
  }

  function execute(module, operation, request, attachments, includeOutputs = false) {
    const allocations = [];
    let resultPointer = 0;
    let errorPointer = 0;
    try {
      const operationBytes = encoder.encode(operation);
      const requestBytes = encoder.encode(JSON.stringify(request));
      const operationPointer = allocate(module, operationBytes, allocations);
      const requestPointer = allocate(module, requestBytes, allocations);
      const list = normalizeAttachments(attachments);
      let descriptorPointer = 0;
      if (list.length > 0) {
        descriptorPointer = module._malloc(36 * list.length);
        if (!descriptorPointer) {
          throw new Error("Could not allocate WASM attachment descriptors.");
        }
        allocations.push(descriptorPointer);
        for (let index = 0; index < list.length; index += 1) {
          const item = list[index];
          const nameBytes = encoder.encode(item.name);
          const mediaTypeBytes = encoder.encode(item.mediaType);
          const dataBytes = asBytes(item.data);
          const namePointer = allocate(module, nameBytes, allocations);
          const mediaTypePointer = allocate(module, mediaTypeBytes, allocations);
          const dataPointer = allocate(module, dataBytes, allocations);
          module.HEAPU32.set(
            [
              36,
              0,
              namePointer,
              nameBytes.byteLength,
              mediaTypePointer,
              mediaTypeBytes.byteLength,
              dataPointer,
              dataBytes.byteLength,
              0,
            ],
            (descriptorPointer >>> 2) + index * 9,
          );
        }
      }
      const resultOut = allocateSlot(module, allocations);
      const errorOut = allocateSlot(module, allocations);
      const code = module._geometer_operation_execute(
        operationPointer,
        operationBytes.byteLength,
        requestPointer,
        requestBytes.byteLength,
        descriptorPointer,
        list.length,
        resultOut,
        errorOut,
      );
      resultPointer = module.HEAPU32[resultOut >>> 2];
      errorPointer = module.HEAPU32[errorOut >>> 2];
      if (code !== 0 || !resultPointer || errorPointer) {
        const detail = errorPointer ? module.UTF8ToString(errorPointer) : "No local detail.";
        throw new Error(`Geometer generic operation failed (${code}): ${detail}`);
      }
      const jsonPointer = module._geometer_operation_result_json_data(resultPointer);
      const jsonSize = module._geometer_operation_result_json_size(resultPointer);
      const outcome = JSON.parse(
        decoder.decode(module.HEAPU8.slice(jsonPointer, jsonPointer + jsonSize)),
      );
      if (!outcome.ok) {
        const detail = outcome.diagnostics
          ?.map((item) => `${item.code}${item.path ? ` at ${item.path}` : ""}: ${item.message}`)
          .join("; ");
        throw new Error(detail || `Geometer operation ${operation} failed.`);
      }
      if (outcome.operation !== operation) throw new Error("Geometer operation identity mismatch.");
      if (!includeOutputs) return outcome.result;
      const outputs = [];
      const sizeOut = allocateSlot(module, allocations);
      const count = module._geometer_operation_result_attachment_count(resultPointer);
      for (let index = 0; index < count; index += 1) {
        const namePointer = module._geometer_operation_result_attachment_name(
          resultPointer,
          index,
          sizeOut,
        );
        const nameSize = module.HEAPU32[sizeOut >>> 2];
        const name = decoder.decode(module.HEAPU8.slice(namePointer, namePointer + nameSize));
        const mediaTypePointer = module._geometer_operation_result_attachment_media_type(
          resultPointer,
          index,
          sizeOut,
        );
        const mediaTypeSize = module.HEAPU32[sizeOut >>> 2];
        const mediaType = decoder.decode(
          module.HEAPU8.slice(mediaTypePointer, mediaTypePointer + mediaTypeSize),
        );
        const dataPointer = module._geometer_operation_result_attachment_data(
          resultPointer,
          index,
          sizeOut,
        );
        const dataSize = module.HEAPU32[sizeOut >>> 2];
        outputs.push({
          name,
          mediaType,
          data: module.HEAPU8.slice(dataPointer, dataPointer + dataSize).buffer,
        });
      }
      return { result: outcome.result, attachments: outputs };
    } finally {
      if (errorPointer) module._geometer_free_string(errorPointer);
      if (resultPointer) module._geometer_operation_result_free(resultPointer);
      for (const pointer of allocations.reverse()) module._free(pointer);
    }
  }

  function executeOneAttachment(module, operation, request, attachment) {
    return execute(module, operation, request, attachment ? [attachment] : [], false);
  }

  function executeOneAttachmentWithOutputs(module, operation, request, attachment) {
    return execute(module, operation, request, attachment ? [attachment] : [], true);
  }

  global.GeometerOperationWorker = Object.freeze({
    execute,
    executeOneAttachment,
    executeOneAttachmentWithOutputs,
  });
})(self);
