import * as THREE from "three";
import { TrackballControls } from "three/addons/controls/TrackballControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { PanelManager } from "/dist/wasm/demos/demo-tooling/panels.js";
import {
  AXIS_VECTORS,
  buildCompoundPathD,
  buildProjectionViews,
  extendBoundsFromGeometry,
  projectBoundingSphereFrame,
  summarizeModeGeometry,
} from "./hlr_projection_views.js";

const manifestUrl = "/tests/fixtures/embedded_models_manifest.json";
let topAxisId = "+y";
let frontAxisId = "+z";

let projectionViews = buildProjectionViews(topAxisId, frontAxisId);

const state = {
  models: [],
  selectedModel: null,
  viewId: "camera",
  mode: "both",
  backend: "current",
  projectionWorker: null,
  workerBackend: null,
  workerCachedModels: new Set(),
  projectionRequests: new Map(),
  nextProjectionRequestId: 1,
  projectionCache: new Map(),
  modelBoundsCache: new Map(),
  displayedProjection: null,
  displayedViewId: null,
  displayedTightViewBox: null,
  svgStyleEl: null,
  stepCache: new Map(),
  uploadedObjectUrls: [],
  uploadCounter: 0,
  exportReady: false,
  activeLoad: 0,
  activeProjection: 0,
  projectionInFlight: false,
  projectionPending: null,
  settingsReprojectTimer: 0,
  busyOverlayTimer: 0,
  suppressCameraChange: false,
  cameraLens: "orthographic",
  viewportAspect: 1,
  orthoHalfHeight: 1,
  validation: new URLSearchParams(window.location.search).get("validation") === "1",
};

const els = {
  modelSelect: document.getElementById("modelSelect"),
  topAxisSelect: document.getElementById("topAxisSelect"),
  frontAxisSelect: document.getElementById("frontAxisSelect"),
  stepFileInput: document.getElementById("stepFileInput"),
  openStepButton: document.getElementById("openStepButton"),
  exportSvgButton: document.getElementById("exportSvgButton"),
  viewButtons: document.getElementById("viewButtons"),
  moreViewsSelect: document.getElementById("moreViewsSelect"),
  modeButtons: document.getElementById("modeButtons"),
  status: document.getElementById("status"),
  curveTelemetry: document.getElementById("curveTelemetry"),
  canvas: document.getElementById("modelCanvas"),
  projectionSvg: document.getElementById("projectionSvg"),
  projectionMetric: document.getElementById("projectionMetric"),
  workOverlay: document.getElementById("workOverlay"),
  workTitle: document.getElementById("workTitle"),
  workSubtitle: document.getElementById("workSubtitle"),
  validationResult: document.getElementById("validationResult"),
  cameraLensSelect: document.getElementById("cameraLensSelect"),
  lineModeSelect: document.getElementById("lineModeSelect"),
  arcToleranceInput: document.getElementById("arcToleranceInput"),
  outlineAlgoSelect: document.getElementById("outlineAlgoSelect"),
  meshDeflectionModeSelect: document.getElementById("meshDeflectionModeSelect"),
  linDeflInput: document.getElementById("linDeflInput"),
  angDeflInput: document.getElementById("angDeflInput"),
  deflCoeffInput: document.getElementById("deflCoeffInput"),
  detailColorInput: document.getElementById("detailColorInput"),
  detailWidthInput: document.getElementById("detailWidthInput"),
  detailStyleSelect: document.getElementById("detailStyleSelect"),
  outlineColorInput: document.getElementById("outlineColorInput"),
  outlineWidthInput: document.getElementById("outlineWidthInput"),
  outlineStyleSelect: document.getElementById("outlineStyleSelect"),
  bboxColorInput: document.getElementById("bboxColorInput"),
  bboxWidthInput: document.getElementById("bboxWidthInput"),
  bboxStyleSelect: document.getElementById("bboxStyleSelect"),
  bboxToggleInput: document.getElementById("bboxToggleInput"),
  fastEdgeRow: document.getElementById("fastEdgeRow"),
  fastBoundariesInput: document.getElementById("fastBoundariesInput"),
  fastCreasesInput: document.getElementById("fastCreasesInput"),
  fastSilhouettesInput: document.getElementById("fastSilhouettesInput"),
  fastHiddenInput: document.getElementById("fastHiddenInput"),
  fastCoplanarSeamsInput: document.getElementById("fastCoplanarSeamsInput"),
  fastCreaseAngleInput: document.getElementById("fastCreaseAngleInput"),
  fastWeldToleranceInput: document.getElementById("fastWeldToleranceInput"),
  fastProjectedToleranceInput: document.getElementById("fastProjectedToleranceInput"),
  fastDepthToleranceInput: document.getElementById("fastDepthToleranceInput"),
  resetGeometryButton: document.getElementById("resetGeometryButton"),
  workspace: document.getElementById("workspace"),
  settingsPanelContent: document.getElementById("settingsPanelContent"),
  threePanelContent: document.getElementById("threePanelContent"),
  materialModeSelect: document.getElementById("materialModeSelect"),
  shadingModeSelect: document.getElementById("shadingModeSelect"),
  sidednessSelect: document.getElementById("sidednessSelect"),
  wireframeInput: document.getElementById("wireframeInput"),
  ambientLightInput: document.getElementById("ambientLightInput"),
  ambientLightValue: document.getElementById("ambientLightValue"),
  keyLightInput: document.getElementById("keyLightInput"),
  keyLightValue: document.getElementById("keyLightValue"),
  cameraLightInput: document.getElementById("cameraLightInput"),
  cameraLightValue: document.getElementById("cameraLightValue"),
  backgroundColorInput: document.getElementById("backgroundColorInput"),
  toneMappingSelect: document.getElementById("toneMappingSelect"),
  exposureInput: document.getElementById("exposureInput"),
  exposureValue: document.getElementById("exposureValue"),
  resetThreeButton: document.getElementById("resetThreeButton"),
};

const GEOMETRY_DEFAULTS = Object.freeze({
  lineMode: "arcs",
  arcTolerance: "0.005",
  outlineAlgorithm: "fast-mesh-shadow",
  meshDeflectionMode: "bbox-relative",
  deflectionCoefficient: "0.004",
  linearDeflection: "0.01",
  angularDeflection: "28.65",
  fastBoundaries: true,
  fastCreases: true,
  fastSilhouettes: true,
  fastHidden: false,
  fastCoplanarSeams: false,
  fastCreaseAngleDegrees: "30",
  fastWeldTolerance: "",
  fastProjectedTolerance: "",
  fastDepthTolerance: "",
});

const THREE_DEFAULTS = Object.freeze({
  materialMode: "lambert",
  shadingMode: "smooth",
  sidedness: "source",
  wireframe: false,
  ambientLight: "0.2",
  keyLight: "0.5",
  cameraLight: "0.75",
  background: "#ffffff",
  toneMapping: "none",
  exposure: "1",
});

let panelManager = null;

function syncGeometryControls() {
  const relative = els.meshDeflectionModeSelect.value === "bbox-relative";
  els.deflCoeffInput.disabled = !relative;
  els.linDeflInput.disabled = relative;
  els.arcToleranceInput.disabled = els.lineModeSelect.value === "lines";
}

function resetGeometryDefaults({ reproject = true } = {}) {
  els.lineModeSelect.value = GEOMETRY_DEFAULTS.lineMode;
  els.arcToleranceInput.value = GEOMETRY_DEFAULTS.arcTolerance;
  els.outlineAlgoSelect.value = GEOMETRY_DEFAULTS.outlineAlgorithm;
  els.meshDeflectionModeSelect.value = GEOMETRY_DEFAULTS.meshDeflectionMode;
  els.deflCoeffInput.value = GEOMETRY_DEFAULTS.deflectionCoefficient;
  els.linDeflInput.value = GEOMETRY_DEFAULTS.linearDeflection;
  els.angDeflInput.value = GEOMETRY_DEFAULTS.angularDeflection;
  els.fastBoundariesInput.checked = GEOMETRY_DEFAULTS.fastBoundaries;
  els.fastCreasesInput.checked = GEOMETRY_DEFAULTS.fastCreases;
  els.fastSilhouettesInput.checked = GEOMETRY_DEFAULTS.fastSilhouettes;
  els.fastHiddenInput.checked = GEOMETRY_DEFAULTS.fastHidden;
  els.fastCoplanarSeamsInput.checked = GEOMETRY_DEFAULTS.fastCoplanarSeams;
  els.fastCreaseAngleInput.value = GEOMETRY_DEFAULTS.fastCreaseAngleDegrees;
  els.fastWeldToleranceInput.value = GEOMETRY_DEFAULTS.fastWeldTolerance;
  els.fastProjectedToleranceInput.value = GEOMETRY_DEFAULTS.fastProjectedTolerance;
  els.fastDepthToleranceInput.value = GEOMETRY_DEFAULTS.fastDepthTolerance;
  syncGeometryControls();
  if (reproject && state.selectedModel) scheduleProjection({ force: true });
}

const renderer = new THREE.WebGLRenderer({
  canvas: els.canvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setClearColor(0xffffff, 1);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);
const perspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100000);
const orthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100000);
let camera = orthographicCamera;
const controls = new TrackballControls(camera, renderer.domElement);
controls.rotateSpeed = 1.0;
controls.zoomSpeed = 1.2;
controls.panSpeed = 0.3;
controls.staticMoving = true;

const ambient = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambient);
const key = new THREE.DirectionalLight(0xffffff, 0.5);
key.position.set(5, 10, 7.5);
scene.add(key);
const cameraLight = new THREE.DirectionalLight(0xffffff, 0.75);
scene.add(cameraLight);

const modelGroup = new THREE.Group();
scene.add(modelGroup);
const grid = new THREE.GridHelper(10, 10, 0xa7b0ba, 0xc6cdd4);
grid.visible = false;
scene.add(grid);

const loader = new GLTFLoader();
const resizeObserver = new ResizeObserver(resizeRenderer);
resizeObserver.observe(document.getElementById("modelPane"));

function assetUrl(path) {
  if (path.startsWith("data:") || path.startsWith("blob:")) return path;
  return `/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatMs(ms) {
  if (!Number.isFinite(ms)) return "0 ms";
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.max(1, Math.round(ms))} ms`;
}

function projectionTimingText(timings) {
  if (timings.cached) return "cached";
  const meshText = timings.meshCached
    ? "mesh cache"
    : Number.isFinite(timings.tessellateMs) && timings.tessellateMs > 0
      ? `mesh ${formatMs(timings.tessellateMs)}`
      : timings.cachedStep
        ? "STEP cache"
        : `STEP ${formatMs(timings.stepFetchMs)}`;
  const phases = [];
  if (Number.isFinite(timings.nativeHlrMs)) phases.push(`HLR ${formatMs(timings.nativeHlrMs)}`);
  if (Number.isFinite(timings.extractMs)) phases.push(`extract ${formatMs(timings.extractMs)}`);
  const phaseText = phases.length ? ` (${phases.join(" / ")})` : "";
  return `${meshText} · HLR ${formatMs(timings.hlrMs)}${phaseText}`;
}

function moduleTimingText(timings) {
  return Number.isFinite(timings.moduleMs) && timings.moduleMs > 1
    ? ` · WASM ${formatMs(timings.moduleMs)}`
    : "";
}

function setStatus(text, busy = false, detail = "", { immediateIndicator = false } = {}) {
  els.status.textContent = text;
  document.body.classList.toggle("busy", busy);
  window.clearTimeout(state.busyOverlayTimer);
  if (!busy) {
    els.workOverlay.classList.remove("visible");
    els.workOverlay.setAttribute("aria-busy", "false");
    els.workTitle.textContent = "Idle";
    els.workSubtitle.textContent = "";
    return;
  }
  els.workTitle.textContent = text;
  els.workSubtitle.textContent = detail;
  if (immediateIndicator) {
    els.workOverlay.classList.add("visible");
    els.workOverlay.setAttribute("aria-busy", "true");
    return;
  }
  state.busyOverlayTimer = window.setTimeout(() => {
    if (!document.body.classList.contains("busy")) return;
    els.workOverlay.classList.add("visible");
    els.workOverlay.setAttribute("aria-busy", "true");
  }, 150);
}

function setValidation(text, pass) {
  els.validationResult.textContent = text;
  if (state.validation) {
    document.title = text.startsWith("RUNNING") ? "RUNNING" : pass ? "PASS" : "FAIL";
  }
}

function cssNumber(value) {
  return String(Number(value.toFixed(3)));
}

function lineDasharray(style, width) {
  if (style === "dashed") return `${cssNumber(width * 4)} ${cssNumber(width * 2.5)}`;
  if (style === "dotted") return `${cssNumber(width * 0.2)} ${cssNumber(width * 2.5)}`;
  return "none";
}

function projectionLayerStyle(layer) {
  const colorInput = els[`${layer}ColorInput`];
  const widthInput = els[`${layer}WidthInput`];
  const styleSelect = els[`${layer}StyleSelect`];
  const width = Math.min(5, Math.max(0.25, Number.parseFloat(widthInput.value) || 1));
  widthInput.value = cssNumber(width);
  const dasharray = lineDasharray(styleSelect.value, width);
  return `stroke: ${colorInput.value}; stroke-width: ${width}px; stroke-dasharray: ${dasharray};`;
}

function projectionAppearanceCss() {
  return `
    .detail { ${projectionLayerStyle("detail")} }
    .outline { ${projectionLayerStyle("outline")} }
    .bbox { ${projectionLayerStyle("bbox")} }
    line, path, circle { fill: none; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  `;
}

function updateProjectionAppearanceStyle() {
  if (state.svgStyleEl) {
    state.svgStyleEl.textContent = projectionAppearanceCss();
    return;
  }
  redrawCurrentProjection();
}

function resizeRenderer() {
  const rect = els.canvas.parentElement.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  controls.handleResize();
  state.viewportAspect = width / height;
  perspectiveCamera.aspect = state.viewportAspect;
  perspectiveCamera.updateProjectionMatrix();
  orthographicCamera.left = -state.orthoHalfHeight * state.viewportAspect;
  orthographicCamera.right = state.orthoHalfHeight * state.viewportAspect;
  orthographicCamera.top = state.orthoHalfHeight;
  orthographicCamera.bottom = -state.orthoHalfHeight;
  orthographicCamera.updateProjectionMatrix();
  renderOnce();
}

function setCameraLens(lens) {
  const normalized = lens === "perspective" ? "perspective" : "orthographic";
  const nextCamera = normalized === "perspective" ? perspectiveCamera : orthographicCamera;
  els.cameraLensSelect.value = normalized;
  state.cameraLens = normalized;
  els.canvas.dataset.cameraLens = normalized;
  if (nextCamera === camera) return;

  const target = controls.target.clone();
  const direction = camera.position.clone().sub(target).normalize();
  const currentDistance = Math.max(camera.position.distanceTo(target), 0.0001);
  const visibleHalfHeight = camera.isPerspectiveCamera
    ? (currentDistance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) /
      Math.max(camera.zoom, 0.0001)
    : state.orthoHalfHeight / Math.max(camera.zoom, 0.0001);
  const nextDistance = nextCamera.isPerspectiveCamera
    ? visibleHalfHeight / Math.tan(THREE.MathUtils.degToRad(nextCamera.fov) / 2)
    : currentDistance;

  nextCamera.position.copy(target).addScaledVector(direction, nextDistance);
  nextCamera.up.copy(camera.up);
  nextCamera.near = camera.near;
  nextCamera.far = camera.far;
  nextCamera.zoom = nextCamera.isOrthographicCamera
    ? state.orthoHalfHeight / Math.max(visibleHalfHeight, 0.0001)
    : 1;
  camera = nextCamera;
  controls.object = camera;
  state.suppressCameraChange = true;
  resizeRenderer();
  controls.update();
  state.suppressCameraChange = false;
}

function renderOnce() {
  controls.update();
  cameraLight.position.copy(camera.position);
  renderer.render(scene, camera);
}

function animate() {
  requestAnimationFrame(animate);
  renderOnce();
}

function materialSlots(material) {
  return (Array.isArray(material) ? material : [material]).filter(Boolean);
}

function commonMaterialParameters(source) {
  return {
    name: source.name ? `${source.name} demo` : "Geometer demo material",
    color: source.color?.clone() || new THREE.Color(0xd8d8d8),
    map: source.map || null,
    alphaMap: source.alphaMap || null,
    aoMap: source.aoMap || null,
    lightMap: source.lightMap || null,
    vertexColors: Boolean(source.vertexColors),
    opacity: Number.isFinite(source.opacity) ? source.opacity : 1,
    transparent: Boolean(source.transparent),
    alphaTest: Number.isFinite(source.alphaTest) ? source.alphaTest : 0,
    side: source.side,
    depthTest: source.depthTest !== false,
    depthWrite: source.depthWrite !== false,
  };
}

function convertedMaterial(source, mode) {
  const common = commonMaterialParameters(source);
  if (mode === "basic") return new THREE.MeshBasicMaterial(common);
  return new THREE.MeshLambertMaterial({
    ...common,
    emissive: source.emissive?.clone() || new THREE.Color(0x000000),
    emissiveMap: source.emissiveMap || null,
  });
}

function meshMaterialCache(mesh) {
  if (mesh.userData.geometerDemoMaterials) return mesh.userData.geometerDemoMaterials;
  const source = materialSlots(mesh.material);
  const cache = {
    source,
    sourceWasArray: Array.isArray(mesh.material),
    originalSides: source.map((material) => material.side),
    lambert: null,
    basic: null,
  };
  mesh.userData.geometerDemoMaterials = cache;
  return cache;
}

function applyThreeMaterials(root = modelGroup) {
  const mode = els.materialModeSelect.value;
  const flatShading = els.shadingModeSelect.value === "flat";
  const wireframe = els.wireframeInput.checked;
  const sidedness = els.sidednessSelect.value;
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const cache = meshMaterialCache(node);
    if (mode !== "source" && !cache[mode]) {
      cache[mode] = cache.source.map((material) => convertedMaterial(material, mode));
    }
    const active = mode === "source" ? cache.source : cache[mode];
    active.forEach((material, index) => {
      if ("flatShading" in material) material.flatShading = flatShading;
      if ("wireframe" in material) material.wireframe = wireframe;
      material.side =
        sidedness === "double"
          ? THREE.DoubleSide
          : sidedness === "front"
            ? THREE.FrontSide
            : cache.originalSides[index];
      material.needsUpdate = true;
    });
    node.material = cache.sourceWasArray ? active : active[0];
  });
}

function rangeValue(input, output) {
  const value = Number.parseFloat(input.value) || 0;
  output.value = value.toFixed(2);
  return value;
}

function syncThreeSettings() {
  ambient.intensity = rangeValue(els.ambientLightInput, els.ambientLightValue);
  key.intensity = rangeValue(els.keyLightInput, els.keyLightValue);
  cameraLight.intensity = rangeValue(els.cameraLightInput, els.cameraLightValue);
  const exposure = rangeValue(els.exposureInput, els.exposureValue);
  const toneMapping = els.toneMappingSelect.value;
  els.exposureInput.disabled = toneMapping === "none";
  renderer.toneMapping = toneMapping === "aces" ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = exposure;
  scene.background.set(els.backgroundColorInput.value);
  renderer.setClearColor(els.backgroundColorInput.value, 1);
  applyThreeMaterials();
  els.canvas.dataset.materialMode = els.materialModeSelect.value;
  els.canvas.dataset.shadingMode = els.shadingModeSelect.value;
  els.canvas.dataset.sidedness = els.sidednessSelect.value;
  els.canvas.dataset.wireframe = String(els.wireframeInput.checked);
  els.canvas.dataset.toneMapping = toneMapping;
  els.canvas.dataset.ambientLight = ambient.intensity.toFixed(2);
  els.canvas.dataset.keyLight = key.intensity.toFixed(2);
  els.canvas.dataset.cameraLight = cameraLight.intensity.toFixed(2);
  els.canvas.dataset.exposure = exposure.toFixed(2);
  els.canvas.dataset.background = els.backgroundColorInput.value;
  renderOnce();
}

function resetThreeDefaults() {
  els.materialModeSelect.value = THREE_DEFAULTS.materialMode;
  els.shadingModeSelect.value = THREE_DEFAULTS.shadingMode;
  els.sidednessSelect.value = THREE_DEFAULTS.sidedness;
  els.wireframeInput.checked = THREE_DEFAULTS.wireframe;
  els.ambientLightInput.value = THREE_DEFAULTS.ambientLight;
  els.keyLightInput.value = THREE_DEFAULTS.keyLight;
  els.cameraLightInput.value = THREE_DEFAULTS.cameraLight;
  els.backgroundColorInput.value = THREE_DEFAULTS.background;
  els.toneMappingSelect.value = THREE_DEFAULTS.toneMapping;
  els.exposureInput.value = THREE_DEFAULTS.exposure;
  syncThreeSettings();
}

function clearModel() {
  while (modelGroup.children.length) {
    const child = modelGroup.children.pop();
    child.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      const cache = node.userData?.geometerDemoMaterials;
      const materials = cache
        ? [...cache.source, ...(cache.lambert || []), ...(cache.basic || [])]
        : materialSlots(node.material);
      for (const material of new Set(materials)) material.dispose();
    });
  }
}

function meshBounds(root) {
  const box = new THREE.Box3();
  let empty = true;
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    const local = node.geometry.boundingBox;
    if (!local || !Number.isFinite(local.min.x) || !Number.isFinite(local.max.x)) return;
    const world = local.clone().applyMatrix4(node.matrixWorld);
    box.union(world);
    empty = false;
  });
  if (empty) return new THREE.Box3().setFromObject(root);
  return box;
}

function fitCamera(root) {
  const bounds = meshBounds(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);
  root.position.sub(center);

  const sphere = new THREE.Sphere();
  meshBounds(root).getBoundingSphere(sphere);
  const radius = Math.max(sphere.radius, Math.max(size.x, size.y, size.z) * 0.5, 0.001);
  const halfFovV = (perspectiveCamera.fov * Math.PI) / 180 / 2;
  const halfFovH = Math.atan(Math.tan(halfFovV) * Math.max(state.viewportAspect, 0.01));
  const halfFov = Math.min(halfFovV, halfFovH);
  const distance = (radius / Math.sin(halfFov)) * 1.05;
  const viewDirection = new THREE.Vector3(0.72, 0.54, 1.0).normalize();
  const cameraPosition = viewDirection.multiplyScalar(distance);
  state.orthoHalfHeight = (radius * 1.05) / Math.min(state.viewportAspect, 1);
  for (const modelCamera of [perspectiveCamera, orthographicCamera]) {
    modelCamera.near = Math.max(radius / 1000, 0.0001);
    modelCamera.far = Math.max(distance * 8, radius * 8, 10);
    modelCamera.position.copy(cameraPosition);
    modelCamera.up.set(0, 1, 0);
    modelCamera.zoom = 1;
    modelCamera.updateProjectionMatrix();
  }
  controls.target.set(0, 0, 0);
  state.suppressCameraChange = true;
  resizeRenderer();
  controls.update();
  state.suppressCameraChange = false;
  controls.minDistance = Math.max(radius * 0.01, 0.0001);
  controls.maxDistance = Math.max(distance * 8, radius * 8);

  grid.scale.setScalar(Math.max(radius / 10, 1));
  grid.visible = false;

  if (state.viewId === "camera") els.canvas.dataset.cameraView = "camera";
  else moveCameraToView(projectionView(state.viewId));
}

function parseAutoTolerance(input, fallback) {
  const parsed = Number.parseFloat(input.value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function currentOptions() {
  const creaseAngleDegrees = Number.parseFloat(els.fastCreaseAngleInput.value);
  const angularDeflectionDegrees = Number.parseFloat(els.angDeflInput.value);
  const rawArcTol = Number.parseFloat(els.arcToleranceInput.value);
  const arcToleranceMm = Number.isFinite(rawArcTol)
    ? Math.min(1, Math.max(0.0001, rawArcTol))
    : 0.005;
  return {
    projection_algorithm: "fast",
    outline_algorithm: els.outlineAlgoSelect.value,
    mesh_linear_deflection: Number.parseFloat(els.linDeflInput.value) || 0.01,
    mesh_angular_deflection:
      ((Number.isFinite(angularDeflectionDegrees) ? angularDeflectionDegrees : 28.65) * Math.PI) /
      180,
    mesh_relative: false,
    mesh_deflection_mode: els.meshDeflectionModeSelect.value,
    mesh_deflection_coefficient: Number.parseFloat(els.deflCoeffInput.value) || 0.004,
    curves: {
      line_mode: els.lineModeSelect.value || "arcs",
      arc_tolerance_mm: arcToleranceMm,
    },
    fast: {
      include_boundaries: els.fastBoundariesInput.checked,
      include_creases: els.fastCreasesInput.checked,
      include_silhouettes: els.fastSilhouettesInput.checked,
      include_hidden: els.fastHiddenInput.checked,
      suppress_coplanar_seams: els.fastCoplanarSeamsInput.checked,
      crease_angle_rad:
        ((Number.isFinite(creaseAngleDegrees) ? creaseAngleDegrees : 30) * Math.PI) / 180,
      weld_tolerance: parseAutoTolerance(els.fastWeldToleranceInput, 0.0000001),
      projected_tolerance: parseAutoTolerance(els.fastProjectedToleranceInput, 0.00000001),
      depth_tolerance: parseAutoTolerance(els.fastDepthToleranceInput, 0.0000001),
    },
  };
}

function ensureProjectionWorker(backend) {
  if (state.projectionWorker && state.workerBackend === backend) return state.projectionWorker;
  if (state.projectionWorker) {
    state.projectionWorker.terminate();
    state.projectionRequests.clear();
  }
  state.workerCachedModels.clear();
  state.projectionWorker = new Worker("/examples/wasm/hlr_projection_worker.js");
  state.workerBackend = backend;
  state.projectionWorker.onmessage = (event) => {
    const { id, ok, error, timings } = event.data;
    const request = state.projectionRequests.get(id);
    if (!request) return;
    state.projectionRequests.delete(id);
    if (ok) request.resolve(event.data);
    else {
      const failure = new Error(error || "HLR worker failed.");
      failure.timings = timings || {};
      request.reject(failure);
    }
  };
  const rejectPending = (error) => {
    const failure =
      error instanceof Error ? error : new Error(String(error || "HLR worker failed."));
    for (const request of state.projectionRequests.values()) request.reject(failure);
    state.projectionRequests.clear();
  };
  state.projectionWorker.onerror = (event) => {
    rejectPending(event.message || "HLR worker startup failed.");
  };
  state.projectionWorker.onmessageerror = () => {
    rejectPending("HLR worker returned an unreadable message.");
  };
  return state.projectionWorker;
}

function cameraViewSpec() {
  const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  const up = camera.up.clone().normalize();
  if (!Number.isFinite(dir.x) || dir.length() < 1e-6) {
    return { id: "camera", direction: [0, 0, 1], up: [0, 1, 0], mirrorX: false };
  }
  return {
    id: "camera",
    direction: [dir.x, dir.y, dir.z],
    up: [up.x, up.y, up.z],
    mirrorX: false,
  };
}

function projectionView(viewId) {
  if (viewId === "camera") return cameraViewSpec();
  return projectionViews.find((view) => view.id === viewId) || projectionViews[0];
}

function axisVectorLabel(vector) {
  for (const [id, candidate] of Object.entries(AXIS_VECTORS)) {
    if (candidate.every((component, index) => component === vector[index])) return id.toUpperCase();
  }
  return `[${vector.map((component) => component.toFixed(3)).join(", ")}]`;
}

function axesAreParallel(firstId, secondId) {
  return firstId.slice(1) === secondId.slice(1);
}

function defaultFrontAxis(topId) {
  return topId.slice(1) === "z" ? "+x" : "+z";
}

function syncPresetAxes({ reproject = false } = {}) {
  topAxisId = els.topAxisSelect.value;
  for (const option of els.frontAxisSelect.options) {
    option.disabled = axesAreParallel(topAxisId, option.value);
  }
  if (axesAreParallel(topAxisId, els.frontAxisSelect.value)) {
    els.frontAxisSelect.value = defaultFrontAxis(topAxisId);
  }
  frontAxisId = els.frontAxisSelect.value;
  projectionViews = buildProjectionViews(topAxisId, frontAxisId);
  els.viewButtons.dataset.topAxis = topAxisId;
  els.viewButtons.dataset.frontAxis = frontAxisId;
  for (const button of els.viewButtons.querySelectorAll("button[data-view]")) {
    if (button.dataset.view === "camera") continue;
    const view = projectionViews.find((candidate) => candidate.id === button.dataset.view);
    button.title = `${view.label}: viewer ${axisVectorLabel(view.direction)}; page up ${axisVectorLabel(view.up)}.`;
  }
  state.projectionCache.clear();
  if (reproject && state.selectedModel && state.viewId !== "camera") {
    moveCameraToView(projectionView(state.viewId));
    scheduleProjection({ force: false });
  }
}

function moveCameraToView(viewSpec) {
  if (!viewSpec || viewSpec.id === "camera") return;
  const target = controls.target.clone();
  const currentDistance = camera.position.distanceTo(target);
  const dir = new THREE.Vector3(
    viewSpec.direction[0],
    viewSpec.direction[1],
    viewSpec.direction[2],
  ).normalize();
  if (dir.length() < 1e-6) return;
  camera.up.set(viewSpec.up[0], viewSpec.up[1], viewSpec.up[2]).normalize();
  camera.position.copy(target).addScaledVector(dir, currentDistance);
  camera.lookAt(target);
  state.suppressCameraChange = true;
  controls.update();
  state.suppressCameraChange = false;
  els.canvas.dataset.cameraView = viewSpec.id;
  renderOnce();
}

function optionsCacheTag(opts) {
  const base = [
    opts.projection_algorithm,
    opts.outline_algorithm,
    opts.mesh_linear_deflection,
    opts.mesh_angular_deflection,
    opts.mesh_relative,
    opts.mesh_deflection_mode,
    opts.mesh_deflection_coefficient,
    opts.curves?.line_mode,
    opts.curves?.arc_tolerance_mm,
  ];
  const fast = JSON.stringify(opts.fast || {});
  return [...base, fast].join(":");
}

function modelCacheKey(model) {
  return model.cacheKey || model.name;
}

function projectionCacheKey(model, viewId, opts, backend) {
  return `${backend}|${optionsCacheTag(opts)}|${modelCacheKey(model)}|${viewId}`;
}

async function loadStepBuffer(model) {
  const key = modelCacheKey(model);
  const cached = state.stepCache.get(key);
  if (cached) return { stepBuffer: cached, stepFetchMs: 0, cachedStep: true };

  const fetchStart = performance.now();
  const response = await fetch(assetUrl(model.step));
  if (!response.ok) throw new Error(`STEP fetch failed: ${response.status}`);
  const stepBuffer = await response.arrayBuffer();
  const stepFetchMs = performance.now() - fetchStart;
  state.stepCache.set(key, stepBuffer);
  return { stepBuffer, stepFetchMs, cachedStep: false };
}

function markWorkerModelCached(modelKey) {
  if (!modelKey) return;
  state.workerCachedModels.delete(modelKey);
  state.workerCachedModels.add(modelKey);
  while (state.workerCachedModels.size > 10) {
    const oldest = state.workerCachedModels.values().next().value;
    if (oldest === undefined) break;
    state.workerCachedModels.delete(oldest);
  }
}

function runWorkerRequest(message, transferBuffer, backend) {
  const id = state.nextProjectionRequestId++;
  const worker = ensureProjectionWorker(backend);
  return new Promise((resolve, reject) => {
    state.projectionRequests.set(id, { resolve, reject });
    if (transferBuffer) {
      worker.postMessage({ id, backend, ...message }, [transferBuffer]);
    } else {
      worker.postMessage({ id, backend, ...message });
    }
  });
}

function runProjectionInWorker(modelKey, stepBuffer, views, backend, options) {
  const transferBuffer = stepBuffer ? stepBuffer.slice(0) : null;
  return runWorkerRequest(
    { operation: "project", modelKey, stepBuffer: transferBuffer, views, options },
    transferBuffer,
    backend,
  );
}

function runStepToGlbInWorker(modelKey, stepBuffer, backend) {
  const transferBuffer = stepBuffer.slice(0);
  return runWorkerRequest(
    { operation: "step-to-glb", modelKey, stepBuffer: transferBuffer },
    transferBuffer,
    backend,
  );
}

async function loadProjection(model, viewId, opts, backend) {
  const cacheable = viewId !== "camera";
  const cacheKey = projectionCacheKey(model, viewId, opts, backend);
  if (cacheable) {
    const cached = state.projectionCache.get(cacheKey);
    if (cached) {
      return {
        projection: cached,
        timings: { cached: true, stepFetchMs: 0, moduleMs: 0, hlrMs: 0 },
      };
    }
  }

  const key = modelCacheKey(model);
  ensureProjectionWorker(backend);
  const workerHasStep = state.workerCachedModels.has(key);
  const step = workerHasStep
    ? { stepBuffer: null, stepFetchMs: 0, cachedStep: true }
    : await loadStepBuffer(model);
  const workerResult = await runProjectionInWorker(
    key,
    step.stepBuffer,
    [projectionView(viewId)],
    backend,
    opts,
  );
  markWorkerModelCached(key);
  if (workerResult.modelBounds) state.modelBoundsCache.set(key, workerResult.modelBounds);
  const projection = workerResult.projection;
  if (cacheable) state.projectionCache.set(cacheKey, projection);
  return {
    projection,
    timings: {
      ...workerResult.timings,
      stepFetchMs: step.stepFetchMs,
      cachedStep: step.cachedStep,
      cached: false,
    },
  };
}

function scheduleProjection({ force = true } = {}) {
  if (!state.selectedModel) return;
  if (state.projectionInFlight) {
    state.projectionPending = { force: Boolean(force || state.projectionPending?.force) };
    return;
  }
  drainProjectionQueue(force).catch((error) => {
    setStatus(`Error: ${error?.message ? error.message : error}`, false);
    console.error(error);
  });
}

async function drainProjectionQueue(initialForce) {
  state.projectionInFlight = true;
  let force = initialForce;
  try {
    while (state.selectedModel) {
      await renderProjectionForCurrentView({ force });
      if (!state.projectionPending) break;
      force = state.projectionPending.force;
      state.projectionPending = null;
    }
  } finally {
    state.projectionInFlight = false;
  }
}

async function renderProjectionForCurrentView({ force = false } = {}) {
  const model = state.selectedModel;
  if (!model) return null;

  const loadId = state.activeLoad;
  const projectionId = ++state.activeProjection;
  const viewId = state.viewId;
  const backend = state.backend;
  const opts = currentOptions();
  if (force) {
    state.projectionCache.delete(projectionCacheKey(model, viewId, opts, backend));
  }
  const started = performance.now();
  setStatus(`Projecting ${model.name}: ${viewId}`, true);
  const projectionResult = await loadProjection(model, viewId, opts, backend);
  if (loadId !== state.activeLoad || projectionId !== state.activeProjection) {
    return null;
  }

  const counts = drawProjection(projectionResult.projection, viewId);
  els.projectionSvg.dataset.projectionAlgorithm = opts.projection_algorithm;
  els.projectionSvg.dataset.outlineAlgorithm = opts.outline_algorithm;
  els.projectionSvg.dataset.lineMode = opts.curves.line_mode;
  const timings = projectionResult.timings || {};
  const hlrText = projectionTimingText(timings);
  const totalMs = performance.now() - started;
  setStatus(
    `${model.name} (${formatBytes(model.stepBytes)}) · ${viewId} · ${hlrText}${moduleTimingText(timings)} · ${formatMs(totalMs)}`,
    false,
  );
  return { counts, projectionResult };
}

function drawProjection(projection, viewId = state.viewId, mode = state.mode) {
  const viewGeometry = (projection.views || []).find((view) => view.id === viewId);
  if (!viewGeometry) throw new Error(`Projection view not found: ${viewId}`);

  const viewSpec = projectionView(viewId);
  const mirrorX = !!viewSpec?.mirrorX;

  const activeLayers = [];
  if (mode === "both") {
    activeLayers.push("detail", "outline");
  } else {
    activeLayers.push(mode);
  }
  if (els.bboxToggleInput.checked && mode !== "bbox") activeLayers.push("bbox");

  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const layerPaths = [];
  let visiblePaths = 0;
  let visibleLines = 0;
  let visibleArcs = 0;
  let visibleBeziers = 0;

  for (const layerName of activeLayers) {
    const geometry = viewGeometry.modes?.[layerName];
    if (!geometry) continue;
    extendBoundsFromGeometry(bounds, geometry, mirrorX);
    const d = buildCompoundPathD(geometry, mirrorX);
    const summary = summarizeModeGeometry(geometry);
    if (d) {
      layerPaths.push({ layerName, d, summary });
      visiblePaths += summary.paths;
      visibleLines += summary.lines;
      visibleArcs += summary.arcs;
      visibleBeziers += summary.beziers;
    }
  }

  if (!Number.isFinite(bounds.minX)) {
    bounds.minX = -1;
    bounds.minY = -1;
    bounds.maxX = 1;
    bounds.maxY = 1;
  }
  const tightWidth = Math.max(bounds.maxX - bounds.minX, 1e-6);
  const tightHeight = Math.max(bounds.maxY - bounds.minY, 1e-6);
  const tightPad = Math.max(tightWidth, tightHeight) * 0.08;
  const tightViewBox = [
    bounds.minX - tightPad,
    bounds.minY - tightPad,
    tightWidth + tightPad * 2,
    tightHeight + tightPad * 2,
  ];

  const frameViewSpec =
    Array.isArray(viewGeometry.direction) && Array.isArray(viewGeometry.up)
      ? { direction: viewGeometry.direction, up: viewGeometry.up, mirrorX }
      : viewSpec;
  const modelBounds = state.selectedModel
    ? state.modelBoundsCache.get(modelCacheKey(state.selectedModel))
    : null;
  const fixedFrame = projectBoundingSphereFrame(modelBounds, frameViewSpec, 1.08);

  const svg = els.projectionSvg;
  state.displayedProjection = projection;
  state.displayedViewId = viewId;
  state.displayedTightViewBox = tightViewBox;
  svg.replaceChildren();
  svg.setAttribute(
    "viewBox",
    fixedFrame
      ? `${fixedFrame.minX} ${fixedFrame.minY} ${fixedFrame.width} ${fixedFrame.height}`
      : tightViewBox.join(" "),
  );

  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = projectionAppearanceCss();
  state.svgStyleEl = style;
  defs.append(style);
  svg.append(defs);

  for (const { layerName, d, summary } of layerPaths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", layerName);
    path.setAttribute("d", d);
    path.dataset.primitiveCount = String(summary.total);
    svg.append(path);
  }

  const detailSummary = summarizeModeGeometry(viewGeometry.modes?.detail);
  const outlineSummary = summarizeModeGeometry(viewGeometry.modes?.outline);
  const bboxSummary = summarizeModeGeometry(viewGeometry.modes?.bbox);
  const detailCount = detailSummary.total;
  const outlineCount = outlineSummary.total;
  const bboxCount = bboxSummary.total;

  svg.dataset.detailCount = String(detailCount);
  svg.dataset.outlineCount = String(outlineCount);
  svg.dataset.bboxCount = String(bboxCount);
  svg.dataset.pathCount = String(visiblePaths);
  svg.dataset.lineCount = String(visibleLines);
  svg.dataset.arcCount = String(visibleArcs);
  svg.dataset.bezierCount = String(visibleBeziers);

  const telemetryText = `${visiblePaths} paths · ${visibleLines} lines · ${visibleArcs} arcs · ${visibleBeziers} beziers`;
  els.curveTelemetry.textContent = telemetryText;
  els.projectionMetric.dataset.view = viewId;
  els.projectionMetric.textContent = `2D Projection · ${detailCount} detail, ${outlineCount} outline`;

  const primitiveCount = visibleLines + visibleArcs + visibleBeziers;
  state.exportReady = primitiveCount > 0;
  els.exportSvgButton.disabled = !state.exportReady;
  return { detailCount, outlineCount, bboxCount, primitiveCount };
}

function exportCurrentSvg() {
  if (!state.exportReady || !state.selectedModel) return;
  const source = els.projectionSvg;
  const clone = source.cloneNode(true);
  const tightViewBox = state.displayedTightViewBox;
  const viewBox = tightViewBox
    ? tightViewBox
    : (clone.getAttribute("viewBox") || "0 0 1 1").split(/\s+/).map(Number);
  if (tightViewBox) clone.setAttribute("viewBox", tightViewBox.join(" "));
  clone.removeAttribute("id");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", `${Math.max(viewBox[2] || 1, 1e-3)}mm`);
  clone.setAttribute("height", `${Math.max(viewBox[3] || 1, 1e-3)}mm`);
  const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
  title.textContent = `${state.selectedModel.name} - ${state.viewId} ${state.mode}`;
  clone.prepend(title);
  const serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}\n`;
  const url = URL.createObjectURL(new Blob([serialized], { type: "image/svg+xml" }));
  const stem = state.selectedModel.name
    .replace(/\.(?:step|stp)$/iu, "")
    .replace(/[^a-z0-9._-]+/giu, "-");
  const link = document.createElement("a");
  link.href = url;
  link.download = `${stem || "model"}-${state.viewId}-${state.mode}.svg`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function activateSegmented(container, attribute, value) {
  for (const button of container.querySelectorAll("button")) {
    button.classList.toggle("active", button.dataset[attribute] === value);
  }
}

function syncActiveViewControls(viewId) {
  activateSegmented(els.viewButtons, "view", viewId);
  const moreMatch = Array.from(els.moreViewsSelect.options).some(
    (option) => option.value === viewId && option.value !== "",
  );
  els.moreViewsSelect.value = moreMatch ? viewId : "";
  els.moreViewsSelect.classList.toggle("active", moreMatch);
}

async function loadSelectedModel() {
  const model = state.selectedModel;
  if (!model) return;

  const loadId = ++state.activeLoad;
  state.projectionPending = null;
  const viewId = state.viewId;
  const backend = state.backend;
  const opts = currentOptions();
  const totalStart = performance.now();
  state.exportReady = false;
  els.exportSvgButton.disabled = true;
  setStatus(`Loading ${model.name}`, true);
  els.projectionMetric.dataset.view = "";
  els.projectionMetric.textContent = "2D Projection · pending";
  setValidation("RUNNING", false);

  try {
    let projectionPromise = null;
    if (viewId !== "camera") {
      projectionPromise = loadProjection(model, viewId, opts, backend)
        .then((projectionResult) => ({ projectionResult }))
        .catch((projectionError) => ({ projectionError }));
    }

    const glbResult = await loadGlb(model, loadId);
    if (loadId !== state.activeLoad) return;
    setStatus(`Projecting ${model.name}: ${viewId}`, true);
    if (viewId === "camera") {
      projectionPromise = loadProjection(model, viewId, opts, backend)
        .then((projectionResult) => ({ projectionResult }))
        .catch((projectionError) => ({ projectionError }));
    }

    const projectionOutcome = await projectionPromise;
    if (loadId !== state.activeLoad) return;
    if (viewId !== state.viewId) return;
    if (projectionOutcome.projectionError) throw projectionOutcome.projectionError;

    const projectionResult = projectionOutcome.projectionResult;
    const projection = projectionResult.projection;
    const counts = drawProjection(projection, viewId);
    els.projectionSvg.dataset.projectionAlgorithm = opts.projection_algorithm;
    els.projectionSvg.dataset.outlineAlgorithm = opts.outline_algorithm;
    els.projectionSvg.dataset.lineMode = opts.curves.line_mode;
    const totalMs = performance.now() - totalStart;
    const timings = projectionResult.timings || {};
    const hlrText = projectionTimingText(timings);
    const moduleText = moduleTimingText(timings);
    const glbText = `GLB ${formatMs(glbResult.glbMs)}`;
    setStatus(
      `${model.name} (${formatBytes(model.stepBytes)}) · ${glbText} · ${hlrText}${moduleText} · ${formatMs(totalMs)}`,
      false,
    );

    if (state.validation) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const nonBlank = canvasHasPixels();
      const pass = nonBlank && counts.detailCount > 0 && counts.outlineCount > 0;
      setValidation(
        pass
          ? `PASS model=${model.name} detail=${counts.detailCount} outline=${counts.outlineCount} hlr=${formatMs(timings.hlrMs)} glb=${formatMs(glbResult.glbMs)}`
          : "FAIL render check",
        pass,
      );
    }
  } catch (error) {
    const message = error?.stack ? error.stack : String(error);
    setStatus(`Error: ${error?.message ? error.message : error}`, false);
    setValidation(`FAIL ${message}`, false);
    throw error;
  }
}

function loadGlb(model, loadId) {
  const started = performance.now();
  return new Promise((resolve, reject) => {
    loader.load(
      assetUrl(model.glb),
      (gltf) => {
        const glbMs = performance.now() - started;
        if (loadId !== state.activeLoad) {
          resolve({ loaded: false, glbMs });
          return;
        }
        clearModel();
        modelGroup.add(gltf.scene);
        fitCamera(gltf.scene);
        applyThreeMaterials(gltf.scene);
        renderOnce();
        resolve({ loaded: true, glbMs });
      },
      undefined,
      reject,
    );
  });
}

function canvasHasPixels() {
  const canvas = renderer.domElement;
  const sample = document.createElement("canvas");
  sample.width = 16;
  sample.height = 16;
  const context = sample.getContext("2d", { willReadFrequently: true });
  context.drawImage(canvas, 0, 0, sample.width, sample.height);
  const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] !== 223 || pixels[i + 1] !== 229 || pixels[i + 2] !== 234) return true;
  }
  return false;
}

function appendModelOption(model, local = false) {
  const option = document.createElement("option");
  option.value = modelCacheKey(model);
  option.textContent = local ? `${model.name} (local)` : model.name;
  els.modelSelect.append(option);
}

async function openStepFile(file) {
  if (!file) return;
  if (!/\.(?:step|stp)$/iu.test(file.name)) throw new Error("Choose a .step or .stp model.");
  if (file.size > 256 * 1024 * 1024) {
    throw new Error("STEP files larger than 256 MB are not supported.");
  }

  els.openStepButton.disabled = true;
  state.exportReady = false;
  els.exportSvgButton.disabled = true;
  setStatus(`Opening ${file.name}`, true, "STEP → GLB", { immediateIndicator: true });
  try {
    const stepBuffer = await file.arrayBuffer();
    const cacheKey = `local:${++state.uploadCounter}:${file.name}`;
    state.stepCache.set(cacheKey, stepBuffer);
    const converted = await runStepToGlbInWorker(cacheKey, stepBuffer, state.backend);
    markWorkerModelCached(cacheKey);
    const glbUrl = URL.createObjectURL(
      new Blob([converted.glbBuffer], { type: "model/gltf-binary" }),
    );
    state.uploadedObjectUrls.push(glbUrl);
    const model = {
      name: file.name,
      cacheKey,
      step: "",
      glb: glbUrl,
      stepBytes: file.size,
      glbBytes: converted.glbBuffer.byteLength,
      local: true,
    };
    state.models.push(model);
    appendModelOption(model, true);
    await selectModelByName(cacheKey);
  } finally {
    els.openStepButton.disabled = false;
    els.stepFileInput.value = "";
  }
}

function selectModelByName(name) {
  const model =
    state.models.find((item) => modelCacheKey(item) === name || item.name === name) ||
    state.models[0];
  state.selectedModel = model;
  els.modelSelect.value = modelCacheKey(model);
  return loadSelectedModel();
}

function scheduleNumberInputReprojection({ immediate = false } = {}) {
  window.clearTimeout(state.settingsReprojectTimer);
  if (immediate) {
    scheduleProjection({ force: true });
    return;
  }
  state.settingsReprojectTimer = window.setTimeout(() => scheduleProjection({ force: true }), 150);
}

function redrawCurrentProjection() {
  if (!state.selectedModel) return;
  if (state.displayedProjection && state.displayedViewId === state.viewId) {
    drawProjection(state.displayedProjection);
    return;
  }
  const opts = currentOptions();
  const cached = state.projectionCache.get(
    projectionCacheKey(state.selectedModel, state.viewId, opts, state.backend),
  );
  if (cached) drawProjection(cached);
  else scheduleProjection({ force: false });
}

function scheduleCameraProjection() {
  if (!state.selectedModel || state.suppressCameraChange) return;
  els.canvas.dataset.cameraView = "camera";
  if (state.viewId !== "camera") {
    state.viewId = "camera";
    syncActiveViewControls(state.viewId);
  }
  scheduleProjection({ force: true });
}

async function init() {
  setStatus("Loading manifest", true, "");
  const response = await fetch(manifestUrl);
  if (!response.ok) throw new Error(`Manifest fetch failed: ${response.status}`);
  state.models = await response.json();

  for (const model of state.models) appendModelOption(model);

  els.workspace.addEventListener("geometer-demo-panel-layout-change", resizeRenderer);
  panelManager = new PanelManager(els.workspace);
  panelManager.register(
    {
      id: "settings",
      title: "Settings",
      side: "right",
      mount: (container) => container.append(els.settingsPanelContent),
    },
    "open",
  );
  panelManager.register({
    id: "three",
    title: "3D",
    side: "right",
    mount: (container) => container.append(els.threePanelContent),
  });

  for (const control of [
    els.materialModeSelect,
    els.shadingModeSelect,
    els.sidednessSelect,
    els.wireframeInput,
    els.backgroundColorInput,
    els.toneMappingSelect,
  ]) {
    control.addEventListener("change", syncThreeSettings);
  }
  for (const control of [
    els.ambientLightInput,
    els.keyLightInput,
    els.cameraLightInput,
    els.exposureInput,
  ]) {
    control.addEventListener("input", syncThreeSettings);
  }
  els.resetThreeButton.addEventListener("click", resetThreeDefaults);
  resetThreeDefaults();

  els.modelSelect.addEventListener("change", () => {
    selectModelByName(els.modelSelect.value).catch(console.error);
  });

  els.topAxisSelect.addEventListener("change", () => syncPresetAxes({ reproject: true }));
  els.frontAxisSelect.addEventListener("change", () => syncPresetAxes({ reproject: true }));

  els.openStepButton.addEventListener("click", () => els.stepFileInput.click());
  els.stepFileInput.addEventListener("change", () => {
    openStepFile(els.stepFileInput.files?.[0]).catch((error) => {
      setStatus(`Error: ${error?.message ? error.message : error}`, false);
      console.error(error);
    });
  });
  els.exportSvgButton.addEventListener("click", exportCurrentSvg);
  els.cameraLensSelect.addEventListener("change", () => setCameraLens(els.cameraLensSelect.value));
  window.addEventListener("pagehide", () => {
    window.clearTimeout(state.settingsReprojectTimer);
    window.clearTimeout(state.busyOverlayTimer);
    for (const url of state.uploadedObjectUrls) URL.revokeObjectURL(url);
    panelManager?.destroy();
  });

  controls.addEventListener("change", scheduleCameraProjection);

  els.viewButtons.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-view]");
    if (!button) return;
    state.viewId = button.dataset.view;
    syncActiveViewControls(state.viewId);
    moveCameraToView(projectionView(state.viewId));
    scheduleProjection({ force: false });
  });

  els.moreViewsSelect.addEventListener("change", () => {
    const selected = els.moreViewsSelect.value;
    if (!selected) return;
    state.viewId = selected;
    syncActiveViewControls(state.viewId);
    moveCameraToView(projectionView(state.viewId));
    scheduleProjection({ force: false });
  });

  els.modeButtons.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-mode]");
    if (!button) return;
    state.mode = button.dataset.mode;
    activateSegmented(els.modeButtons, "mode", state.mode);
    redrawCurrentProjection();
  });

  els.lineModeSelect.addEventListener("change", () => {
    syncGeometryControls();
    scheduleProjection({ force: true });
  });

  els.meshDeflectionModeSelect.addEventListener("change", () => {
    syncGeometryControls();
    scheduleProjection({ force: true });
  });

  els.outlineAlgoSelect.addEventListener("change", () => scheduleProjection({ force: true }));
  for (const input of [
    els.arcToleranceInput,
    els.linDeflInput,
    els.angDeflInput,
    els.deflCoeffInput,
    els.fastCreaseAngleInput,
    els.fastWeldToleranceInput,
    els.fastProjectedToleranceInput,
    els.fastDepthToleranceInput,
  ]) {
    input.addEventListener("input", () => scheduleNumberInputReprojection());
    input.addEventListener("change", () => scheduleNumberInputReprojection({ immediate: true }));
  }
  els.fastEdgeRow.addEventListener("change", () => scheduleProjection({ force: true }));

  for (const input of [
    els.detailColorInput,
    els.detailWidthInput,
    els.detailStyleSelect,
    els.outlineColorInput,
    els.outlineWidthInput,
    els.outlineStyleSelect,
    els.bboxColorInput,
    els.bboxWidthInput,
    els.bboxStyleSelect,
  ]) {
    input.addEventListener("input", updateProjectionAppearanceStyle);
    input.addEventListener("change", updateProjectionAppearanceStyle);
  }

  els.bboxToggleInput.addEventListener("change", redrawCurrentProjection);
  els.resetGeometryButton.addEventListener("click", () => resetGeometryDefaults());

  const params = new URLSearchParams(window.location.search);
  resetGeometryDefaults({ reproject: false });
  const requestedLens = params.get("lens");
  setCameraLens(requestedLens === "perspective" ? "perspective" : "orthographic");
  const requestedTopAxis = (params.get("topAxis") || "+y").toLowerCase();
  const requestedFrontAxis = (params.get("frontAxis") || "+z").toLowerCase();
  if (AXIS_VECTORS[requestedTopAxis]) els.topAxisSelect.value = requestedTopAxis;
  if (AXIS_VECTORS[requestedFrontAxis]) els.frontAxisSelect.value = requestedFrontAxis;
  syncPresetAxes();
  const requestedView = params.get("view");
  if (requestedView === "camera" || projectionViews.some((view) => view.id === requestedView)) {
    state.viewId = requestedView;
    syncActiveViewControls(state.viewId);
  }
  const requestedMode = params.get("mode");
  if (["detail", "outline", "both"].includes(requestedMode)) {
    state.mode = requestedMode;
    activateSegmented(els.modeButtons, "mode", state.mode);
  }
  const requestedLineMode = params.get("lineMode") || params.get("line_mode");
  if (["lines", "arcs", "curves"].includes(requestedLineMode)) {
    els.lineModeSelect.value = requestedLineMode;
  }
  const arcTol = params.get("arcTol") || params.get("arc_tolerance_mm");
  if (arcTol) els.arcToleranceInput.value = arcTol;
  const requestedOutlineAlgo = params.get("outlineAlgo") || params.get("outline_algorithm");
  if (["mesh-shadow", "fast-mesh-shadow"].includes(requestedOutlineAlgo)) {
    els.outlineAlgoSelect.value = requestedOutlineAlgo;
  }
  const requestedMeshMode = params.get("meshMode") || params.get("mesh_deflection_mode");
  if (["bbox-relative", "absolute"].includes(requestedMeshMode)) {
    els.meshDeflectionModeSelect.value = requestedMeshMode;
  }
  const lin = params.get("lin");
  if (lin) els.linDeflInput.value = lin;
  const ang = params.get("ang");
  if (ang) els.angDeflInput.value = ang;
  const coef = params.get("coef");
  if (coef) els.deflCoeffInput.value = coef;
  syncGeometryControls();

  const requested = params.get("model");
  const index = Number.parseInt(params.get("index") || "0", 10);
  const initial =
    requested ||
    (state.models[Math.max(0, Math.min(index, state.models.length - 1))] || state.models[0]).name;

  resizeRenderer();
  animate();
  await selectModelByName(initial);
}

init().catch((error) => {
  const message = error?.stack ? error.stack : String(error);
  setStatus(`Error: ${error?.message ? error.message : error}`, false);
  setValidation(`FAIL ${message}`, false);
  console.error(error);
});
