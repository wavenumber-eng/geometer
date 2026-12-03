// HLR projection worker using cached model tessellation + C0 mesh HLR.
// Loads the current Geometer browser build from /dist/wasm/browser/.

importScripts("/examples/wasm/geometer_operation_worker.js");

let activeBackend = null;
let modulePromise = null;

function normalizeBackend(backend) {
  if (!backend || backend === "current") {
    return {
      dir: "/dist/wasm/browser",
      factory: "createGeometerModule",
      script: "geometer.js",
      wasm: "geometer.wasm",
    };
  }
  return {
    dir: backend,
    factory: "createGeometerModule",
    script: "geometer.js",
    wasm: "geometer.wasm",
  };
}

function geometerModule(backend) {
  const desc = normalizeBackend(backend);
  const key = desc.dir;
  if (activeBackend !== key) {
    importScripts(`${desc.dir}/${desc.script}`);
    activeBackend = key;
    modulePromise = self[desc.factory]({
      locateFile: (path) => (path.endsWith(".wasm") ? `${desc.dir}/${path}` : path),
    });
  }
  return modulePromise;
}

// --- worker implementation ---
const STEP_CACHE_LIMIT = 12;
const MESH_CACHE_LIMIT = 8;
const stepCache = new Map();
const boundsCache = new Map();
const meshCache = new Map();

function lruGet(cache, key) {
  if (!key || !cache.has(key)) return undefined;
  const value = cache.get(key);
  cache.delete(key);
  cache.set(key, value);
  return value;
}

function lruSet(cache, key, value, limit) {
  if (!key) return;
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  while (cache.size > limit) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

function resolveStepBytes(modelKey, stepBuffer) {
  if (stepBuffer) {
    const bytes = new Uint8Array(stepBuffer);
    lruSet(stepCache, modelKey, bytes, STEP_CACHE_LIMIT);
    return bytes;
  }
  const cached = lruGet(stepCache, modelKey);
  if (!cached) throw new Error(`Missing STEP bytes in worker cache for ${modelKey || "model"}.`);
  return cached;
}

function resolveModelBounds(module, modelKey, stepBytes) {
  const cached = lruGet(boundsCache, modelKey);
  if (cached !== undefined) return cached;
  const result = self.GeometerOperationWorker.executeOneAttachment(
    module,
    "geometry.model_bounds.a0",
    {},
    { name: "model", mediaType: "model/step", data: stepBytes },
  );
  const min = Array.isArray(result?.bounds?.min) ? result.bounds.min : [0, 0, 0];
  const max = Array.isArray(result?.bounds?.max) ? result.bounds.max : [1, 1, 1];
  const size = Array.isArray(result?.bounds?.size)
    ? result.bounds.size
    : [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const center = Array.isArray(result?.bounds?.center)
    ? result.bounds.center
    : [(min[0] + max[0]) * 0.5, (min[1] + max[1]) * 0.5, (min[2] + max[2]) * 0.5];
  const maxExtent = Math.max(size[0] || 0, size[1] || 0, size[2] || 0, 1e-3);
  const radius = Math.max(0.5 * Math.hypot(size[0] || 0, size[1] || 0, size[2] || 0), 1e-3);
  const entry = { min, max, size, center, maxExtent, radius };
  lruSet(boundsCache, modelKey, entry, STEP_CACHE_LIMIT);
  return entry;
}

function resolveMeshCollection(
  module,
  modelKey,
  stepBytes,
  linearDeflectionMm,
  angularDeflectionRad,
  rootPlacement,
  timings,
) {
  const key = modelKey
    ? `${modelKey}|${linearDeflectionMm.toPrecision(10)}|${angularDeflectionRad.toPrecision(10)}|${rootPlacement}`
    : "";
  const cached = lruGet(meshCache, key);
  if (cached) {
    timings.meshCached = true;
    timings.tessellateMs = 0;
    return cached;
  }
  const tessStart = performance.now();
  const response = self.GeometerOperationWorker.executeOneAttachmentWithOutputs(
    module,
    "geometry.model_tessellation.a0",
    {
      schema: "geometry.model_tessellation.request.a0",
      linear_deflection_mm: linearDeflectionMm,
      angular_deflection_rad: angularDeflectionRad,
      root_placement: rootPlacement,
      allow_partial: true,
    },
    { name: "model", mediaType: "model/step", data: stepBytes },
  );
  const attachment = response.attachments.find((item) => item.name === "mesh_collection");
  if (!attachment) throw new Error("Model tessellation returned no mesh_collection attachment.");
  const entry = {
    bytes: new Uint8Array(attachment.data),
    triangles: response.result?.triangles ?? 0,
    meshes: response.result?.meshes ?? 0,
  };
  timings.tessellateMs = performance.now() - tessStart;
  timings.meshCached = false;
  lruSet(meshCache, key, entry, MESH_CACHE_LIMIT);
  return entry;
}

function curveOptionsPayload(opts) {
  const lineMode = opts.curves?.line_mode;
  const normalizedMode = lineMode === "lines" || lineMode === "curves" ? lineMode : "arcs";
  const arcTolerance = Number.isFinite(opts.curves?.arc_tolerance_mm)
    ? opts.curves.arc_tolerance_mm
    : 0.005;
  return {
    line_mode: normalizedMode,
    arc_tolerance_mm: arcTolerance,
  };
}

function project(module, modelKey, stepBytes, views, options, timings, modelBounds) {
  const opts = options || {};
  const curves = curveOptionsPayload(opts);
  const viewList = views.map(({ id, direction, up }) => ({ id, direction, up }));

  if (opts.outline_algorithm === "mesh-shadow") {
    const payload = {
      schema: "geometry.model_hlr_projection.request.c0",
      views: viewList,
      output_outline: true,
      output_detail: true,
      output_bbox: true,
      round_digits: opts.round_digits ?? 3,
      projection_algorithm: "fast",
      outline_algorithm: "mesh-shadow",
      curves,
    };
    if (Array.isArray(opts.model_transform)) payload.model_transform = opts.model_transform;
    if (Number.isFinite(opts.mesh_linear_deflection)) {
      payload.mesh_linear_deflection = opts.mesh_linear_deflection;
    }
    if (Number.isFinite(opts.mesh_angular_deflection)) {
      payload.mesh_angular_deflection = opts.mesh_angular_deflection;
    }
    if (typeof opts.mesh_relative === "boolean") payload.mesh_relative = opts.mesh_relative;
    if (opts.mesh_deflection_mode) payload.mesh_deflection_mode = opts.mesh_deflection_mode;
    if (Number.isFinite(opts.mesh_deflection_coefficient)) {
      payload.mesh_deflection_coefficient = opts.mesh_deflection_coefficient;
    }
    if (opts.fast && typeof opts.fast === "object" && !Array.isArray(opts.fast)) {
      payload.fast = opts.fast;
    }
    timings.meshCached = false;
    return self.GeometerOperationWorker.executeOneAttachment(
      module,
      "geometry.model_hlr_projection.c0",
      payload,
      { name: "model", mediaType: "model/step", data: stepBytes },
    );
  }

  let linearDeflectionMm;
  if (opts.mesh_deflection_mode === "absolute") {
    linearDeflectionMm = Number.isFinite(opts.mesh_linear_deflection)
      ? opts.mesh_linear_deflection
      : 0.01;
  } else {
    const maxExtentMm = modelBounds.maxExtent;
    const coef = Number.isFinite(opts.mesh_deflection_coefficient)
      ? opts.mesh_deflection_coefficient
      : 0.004;
    linearDeflectionMm = Math.max(1e-5, maxExtentMm * coef);
  }
  const angularDeflectionRad = Number.isFinite(opts.mesh_angular_deflection)
    ? opts.mesh_angular_deflection
    : 0.5;
  const meshEntry = resolveMeshCollection(
    module,
    modelKey,
    stepBytes,
    linearDeflectionMm,
    angularDeflectionRad,
    "preserve",
    timings,
  );
  const payload = {
    schema: "geometry.mesh_hlr_projection.request.c0",
    views: viewList,
    output_outline: true,
    output_detail: true,
    output_bbox: true,
    round_digits: opts.round_digits ?? 3,
    curves,
  };
  if (Array.isArray(opts.model_transform)) payload.model_transform = opts.model_transform;
  if (opts.fast && typeof opts.fast === "object" && !Array.isArray(opts.fast)) {
    payload.fast = opts.fast;
  }
  return self.GeometerOperationWorker.execute(
    module,
    "geometry.mesh_hlr_projection.c0",
    payload,
    [
      {
        name: "mesh_collection",
        mediaType: "application/vnd.wavenumber.geometer.mesh-collection+json",
        data: meshEntry.bytes,
      },
    ],
    false,
  );
}

function stepToGlb(module, stepBytes) {
  const stepPtr = module._malloc(stepBytes.length);
  const valueOut = module._malloc(4);
  const valueSizeOut = module._malloc(4);
  const errorOut = module._malloc(4);

  try {
    module.HEAPU8.set(stepBytes, stepPtr);
    module.HEAPU32[valueOut >> 2] = 0;
    module.HEAPU32[valueSizeOut >> 2] = 0;
    module.HEAPU32[errorOut >> 2] = 0;

    const code = module.ccall(
      "geometer_step_to_glb_bytes",
      "number",
      ["number", "number", "number", "number", "number", "number"],
      [stepPtr, stepBytes.length, 0, valueOut, valueSizeOut, errorOut],
    );

    const valuePtr = module.getValue(valueOut, "i32");
    const valueSize = module.getValue(valueSizeOut, "i32");
    const errorPtr = module.getValue(errorOut, "i32");
    if (code !== 0) {
      const message = errorPtr ? module.UTF8ToString(errorPtr) : `STEP to GLB failed: ${code}`;
      if (errorPtr) module._geometer_free_string(errorPtr);
      throw new Error(message);
    }

    const glbBytes = module.HEAPU8.slice(valuePtr, valuePtr + valueSize);
    module._geometer_free_bytes(valuePtr);
    return glbBytes.buffer;
  } finally {
    module._free(stepPtr);
    module._free(valueOut);
    module._free(valueSizeOut);
    module._free(errorOut);
  }
}

self.onmessage = async (event) => {
  const { id, operation = "project", modelKey, stepBuffer, views, options, backend } = event.data;
  const timings = {};

  try {
    const moduleStart = performance.now();
    const module = await geometerModule(backend);
    timings.moduleMs = performance.now() - moduleStart;

    const stepBytes = resolveStepBytes(modelKey, stepBuffer);
    if (operation === "step-to-glb") {
      const glbStart = performance.now();
      const glbBuffer = stepToGlb(module, stepBytes);
      timings.glbMs = performance.now() - glbStart;
      self.postMessage({ id, ok: true, glbBuffer, timings, backend: activeBackend }, [glbBuffer]);
      return;
    }
    if (operation !== "project") throw new Error(`Unsupported worker operation: ${operation}`);

    const hlrStart = performance.now();
    const modelBounds = resolveModelBounds(module, modelKey, stepBytes);
    const projection = project(module, modelKey, stepBytes, views, options, timings, modelBounds);
    timings.hlrMs = performance.now() - hlrStart;

    if (projection && projection.timings) {
      timings.stepReadMs = projection.timings.step_read_ms;
      timings.meshMs = projection.timings.mesh_ms;
      timings.nativeHlrMs = projection.timings.hlr_ms;
      timings.extractMs = projection.timings.extract_ms;
    }

    self.postMessage({
      id,
      ok: true,
      projection,
      modelBounds: { center: modelBounds.center, radius: modelBounds.radius },
      timings,
      backend: activeBackend,
    });
  } catch (error) {
    self.postMessage({
      id,
      ok: false,
      error: error && error.stack ? error.stack : String(error),
      timings,
      backend: activeBackend,
    });
  }
};
