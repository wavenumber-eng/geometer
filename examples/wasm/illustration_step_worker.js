// STEP adapter for the mesh illustration lab. Runs STEP tessellation, cached
// Fast HLR, and C0 mesh illustration geometry off the UI thread.

importScripts("/examples/wasm/geometer_operation_worker.js");

let modulePromise = null;

function geometerModule() {
  if (!modulePromise) {
    importScripts("/dist/wasm/browser/geometer.js");
    modulePromise = self.createGeometerModule({
      locateFile: (path) => (path.endsWith(".wasm") ? `/dist/wasm/browser/${path}` : path),
    });
  }
  return modulePromise;
}

function stepToGlb(module, stepBytes, meshOptions = {}) {
  const stepPtr = module._malloc(stepBytes.length);
  const optionsJson = JSON.stringify({
    linear_deflection: meshOptions.linearDeflectionMm ?? 0.1,
    angular_deflection: meshOptions.angularDeflectionRad ?? 0.5,
  });
  const optionsBytes = module.lengthBytesUTF8(optionsJson) + 1;
  const optionsPtr = module._malloc(optionsBytes);
  const valueOut = module._malloc(4);
  const valueSizeOut = module._malloc(4);
  const errorOut = module._malloc(4);
  try {
    module.HEAPU8.set(stepBytes, stepPtr);
    module.HEAPU32[valueOut >> 2] = 0;
    module.HEAPU32[valueSizeOut >> 2] = 0;
    module.HEAPU32[errorOut >> 2] = 0;
    module.stringToUTF8(optionsJson, optionsPtr, optionsBytes);
    const code = module.ccall(
      "geometer_step_to_glb_bytes",
      "number",
      ["number", "number", "number", "number", "number", "number"],
      [stepPtr, stepBytes.length, optionsPtr, valueOut, valueSizeOut, errorOut],
    );
    const valuePtr = module.getValue(valueOut, "i32");
    const valueSize = module.getValue(valueSizeOut, "i32");
    const errorPtr = module.getValue(errorOut, "i32");
    if (code !== 0) {
      const message = errorPtr ? module.UTF8ToString(errorPtr) : `STEP to GLB failed: ${code}`;
      if (errorPtr) module._geometer_free_string(errorPtr);
      throw new Error(message);
    }
    const result = module.HEAPU8.slice(valuePtr, valuePtr + valueSize);
    module._geometer_free_bytes(valuePtr);
    return result.buffer;
  } finally {
    module._free(stepPtr);
    module._free(optionsPtr);
    module._free(valueOut);
    module._free(valueSizeOut);
    module._free(errorOut);
  }
}

const workerEncoder = new TextEncoder();
const workerDecoder = new TextDecoder();
const STEP_CACHE_LIMIT = 12;
const MESH_CACHE_LIMIT = 8;
const HLR_CACHE_LIMIT = 16;
const stepCache = new Map();
const meshCache = new Map();
const hlrCache = new Map();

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

function meshCacheKey(modelKey, linearDeflectionMm, angularDeflectionRad) {
  if (!modelKey) return "";
  return `${modelKey}|${linearDeflectionMm.toPrecision(10)}|${angularDeflectionRad.toPrecision(10)}`;
}

function resolveMeshCollection(module, modelKey, stepBytes, meshOptions, timings) {
  const linearDeflectionMm = meshOptions?.linearDeflectionMm ?? 0.1;
  const angularDeflectionRad = meshOptions?.angularDeflectionRad ?? 0.5;
  const key = meshCacheKey(modelKey, linearDeflectionMm, angularDeflectionRad);
  const cached = lruGet(meshCache, key);
  if (cached) {
    timings.meshCached = true;
    timings.tessellateMs = 0;
    return { key, entry: cached };
  }
  const started = performance.now();
  const response = self.GeometerOperationWorker.executeOneAttachmentWithOutputs(
    module,
    "geometry.model_tessellation.a0",
    {
      schema: "geometry.model_tessellation.request.a0",
      linear_deflection_mm: linearDeflectionMm,
      angular_deflection_rad: angularDeflectionRad,
      root_placement: "strip",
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
  timings.tessellateMs = performance.now() - started;
  timings.meshCached = false;
  lruSet(meshCache, key, entry, MESH_CACHE_LIMIT);
  return { key, entry };
}

function hlrCacheKey(meshKey, view, clipping, fastOptions) {
  if (!meshKey) return "";
  const viewTag = [
    ...view.direction,
    ...view.up,
    view.mirrorX ? 1 : 0,
  ]
    .map((v) => Number(v).toFixed(7))
    .join(",");
  const clipTag = clipping
    ? JSON.stringify(clipping)
    : "none";
  const fastTag = [
    fastOptions.crease_angle_rad,
    fastOptions.suppress_coplanar_seams ? 1 : 0,
    fastOptions.coplanar_seam_angle_rad,
    fastOptions.coplanar_seam_depth_tolerance,
  ].join(",");
  return `${meshKey}|${viewTag}|${clipTag}|${fastTag}`;
}

function resolveMeshHlrB0(module, meshKey, meshBytes, view, clipping, hlrOptions, timings) {
  const fast = {
    include_boundaries: true,
    include_creases: true,
    include_silhouettes: true,
    include_hidden: false,
    crease_angle_rad: hlrOptions?.creaseAngleRad ?? (25 * Math.PI) / 180,
    suppress_coplanar_seams: hlrOptions?.suppressCoplanarSeams ?? false,
    coplanar_seam_angle_rad: hlrOptions?.coplanarSeamAngleRad ?? Math.PI / 180,
    coplanar_seam_depth_tolerance: hlrOptions?.coplanarSeamDepthTolerance ?? 0.001,
  };
  const key = hlrCacheKey(meshKey, view, clipping, fast);
  const cached = lruGet(hlrCache, key);
  if (cached) {
    timings.hlrCached = true;
    timings.hlrMs = 0;
    return cached;
  }
  const started = performance.now();
  const request = {
    schema: "geometry.mesh_hlr_projection.request.b0",
    views: [{ id: "illustration", direction: view.direction, up: view.up }],
    output_outline: true,
    output_detail: true,
    output_bbox: false,
    round_digits: 6,
    fast,
    ...(clipping ? { clipping } : {}),
  };
  const result = self.GeometerOperationWorker.execute(
    module,
    "geometry.mesh_hlr_projection.b0",
    request,
    [
      {
        name: "mesh_collection",
        mediaType: "application/vnd.wavenumber.geometer.mesh-collection+json",
        data: meshBytes,
      },
    ],
    false,
  );
  const bytes = workerEncoder.encode(JSON.stringify(result));
  timings.hlrMs = performance.now() - started;
  timings.hlrCached = false;
  lruSet(hlrCache, key, bytes, HLR_CACHE_LIMIT);
  return bytes;
}

function projectMeshShadow(module, stepBytes, view, modelTransform, hlrOptions = {}) {
  const options = {
    views: [{ id: "illustration", direction: view.direction, up: view.up }],
    model_transform: modelTransform,
    strip_root_placement: true,
    round_digits: 6,
    projection_algorithm: "fast",
    outline_algorithm: "fast-mesh-shadow",
    output_outline: hlrOptions.outputOutline ?? true,
    output_detail: hlrOptions.outputDetail ?? true,
    output_bbox: false,
    mesh_deflection_mode: "bbox-relative",
    mesh_angular_deflection: hlrOptions.angularDeflectionRad ?? 0.5,
    mesh_deflection_coefficient: hlrOptions.deflectionCoefficient ?? 0.004,
    fast: {
      include_boundaries: true,
      include_creases: true,
      include_silhouettes: true,
      include_hidden: false,
      crease_angle_rad: hlrOptions.creaseAngleRad ?? (25 * Math.PI) / 180,
      suppress_coplanar_seams: hlrOptions.suppressCoplanarSeams ?? false,
      coplanar_seam_angle_rad: hlrOptions.coplanarSeamAngleRad ?? Math.PI / 180,
      coplanar_seam_depth_tolerance: hlrOptions.coplanarSeamDepthTolerance ?? 0.001,
    },
  };
  return self.GeometerOperationWorker.executeOneAttachment(
    module,
    "geometry.model_hlr_projection.a0",
    options,
    { name: "model", mediaType: "model/step", data: stepBytes },
  );
}

function illustrateMeshC0(
  module,
  modelKey,
  stepBytes,
  view,
  meshOptions = {},
  hlrOptions = {},
  style = {},
  clipping,
  curves = {},
  timings,
) {
  const { key: meshKey, entry: meshEntry } = resolveMeshCollection(
    module,
    modelKey,
    stepBytes,
    meshOptions,
    timings,
  );
  const attachments = [
    {
      name: "mesh_collection",
      mediaType: "application/vnd.wavenumber.geometer.mesh-collection+json",
      data: meshEntry.bytes,
    },
  ];
  const needsLinework = Boolean(style.showHlrOutline || style.showHlrDetail);
  if (needsLinework) {
    const hlrBytes = resolveMeshHlrB0(
      module,
      meshKey,
      meshEntry.bytes,
      view,
      clipping,
      hlrOptions,
      timings,
    );
    attachments.push({
      name: "hlr_projection",
      mediaType: "application/vnd.wavenumber.geometer.hlr-projection+json",
      data: hlrBytes,
    });
  } else {
    timings.hlrCached = false;
    timings.hlrMs = 0;
  }

  const lineMode =
    curves?.lineMode === "lines" || curves?.lineMode === "curves" ? curves.lineMode : "arcs";
  const arcToleranceMm = Number.isFinite(curves?.arcToleranceMm) ? curves.arcToleranceMm : 0.005;
  const request = {
    schema: "geometry.mesh_illustration_geometry.request.c0",
    view: {
      direction: view.direction,
      up: view.up,
      mirror_x: view.mirrorX ?? false,
    },
    style: {
      shading: style.shading,
      ambient: style.ambient,
      key_intensity: style.keyIntensity,
      light_direction: style.lightDirection,
      bands: style.bands,
      source_colors: style.sourceColors,
      fallback_color: style.fallbackColor,
      background: style.background,
      transparent_background: style.transparentBackground,
      fuse_surfaces: style.fuseSurfaces,
      layer_coplanar_materials: style.layerCoplanarMaterials,
      show_hlr_outline: style.showHlrOutline,
      show_hlr_detail: style.showHlrDetail,
      show_outlines: false,
      show_creases: false,
      outline_color: style.outlineColor,
      crease_color: style.creaseColor,
      outline_width: style.outlineWidth,
      crease_width: style.creaseWidth,
      double_sided: style.doubleSided,
      rim_amount: style.rimAmount,
    },
    curves: {
      line_mode: lineMode,
      arc_tolerance_mm: arcToleranceMm,
    },
    ...(clipping ? { clipping } : {}),
  };

  const illStarted = performance.now();
  const response = self.GeometerOperationWorker.execute(
    module,
    "geometry.mesh_illustration_geometry.c0",
    request,
    attachments,
    true,
  );
  const attachment = response.attachments.find((item) => item.name === "illustration_geometry");
  if (!attachment) throw new Error("Mesh illustration C0 returned no drawing geometry.");
  const geometry = JSON.parse(workerDecoder.decode(attachment.data));
  timings.illustrationMs = performance.now() - illStarted;
  return {
    metadata: response.result,
    geometry,
    sourceTriangles: meshEntry.triangles,
  };
}

self.onmessage = async (event) => {
  const {
    id,
    operation = "step-to-glb",
    modelKey,
    stepBuffer,
    view,
    modelTransform,
    meshOptions,
    hlrOptions,
    curves,
  } = event.data;
  const timings = {};
  try {
    const moduleStarted = performance.now();
    const module = await geometerModule();
    timings.moduleMs = performance.now() - moduleStarted;
    const stepBytes = resolveStepBytes(modelKey, stepBuffer);
    if (operation === "step-to-glb") {
      const conversionStarted = performance.now();
      const glbBuffer = stepToGlb(module, stepBytes, meshOptions);
      timings.glbMs = performance.now() - conversionStarted;
      self.postMessage({ id, ok: true, operation, glbBuffer, timings }, [glbBuffer]);
      return;
    }
    if (operation === "model-illustration") {
      const totalStarted = performance.now();
      const illustration = illustrateMeshC0(
        module,
        modelKey,
        stepBytes,
        view,
        meshOptions,
        hlrOptions,
        event.data.style,
        event.data.clipping,
        curves,
        timings,
      );
      timings.totalMs = performance.now() - totalStarted;
      self.postMessage({ id, ok: true, operation, illustration, timings });
      return;
    }
    if (operation !== "mesh-shadow") throw new Error(`Unsupported operation: ${operation}`);
    const projectionStarted = performance.now();
    const projection = projectMeshShadow(module, stepBytes, view, modelTransform, hlrOptions);
    timings.hlrMs = performance.now() - projectionStarted;
    self.postMessage({ id, ok: true, operation, projection, timings });
  } catch (error) {
    self.postMessage({
      id,
      ok: false,
      error: error && error.stack ? error.stack : String(error),
      timings,
    });
  }
};
