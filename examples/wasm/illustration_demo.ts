import type { MeshIllustrationGeometryC0 } from "@wavenumber/geometer";
import {
  type MeshIllustrationScene,
  type MeshIllustrationStyle,
  type MeshIllustrationView,
  prepareMeshIllustration,
  renderMeshIllustrationCanvas,
  renderMeshIllustrationSvg,
  toMeshIllustrationStyleA0,
} from "@wavenumber/geometer/mesh-illustration";
import {
  applyExperimentalAmbientOcclusion,
  type ExperimentalAmbientOcclusionResult,
  prepareExperimentalAmbientOcclusion,
} from "@wavenumber/geometer/mesh-illustration-ao-experimental";
import * as THREE from "three";
import { TrackballControls } from "three/addons/controls/TrackballControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { PanelManager } from "./demo-tooling/panels.js";
import {
  type CameraViewState,
  type CurveSettings,
  colorFromHex,
  DEFAULT_SURFACE_MESH_KEY,
  DEMO_MODEL_ORDER,
  type DemoModel,
  downloadBlob,
  fetchArrayBuffer,
  formatBytes,
  formatDecimal,
  formatMs,
  type HlrProjection,
  type IllustrationClipping,
  type IllustrationWorkerResponse,
  type IllustrationWorkerTimings,
  type LineMode,
  MESH_QUALITY_PRESETS,
  type MeshQualityId,
  type MeshSettings,
  type OutputId,
  sanitizeFileStem,
  surfaceMeshKey,
  type ViewId,
} from "./illustration_demo_support.js";
import {
  buildNativeGeometrySvgElement,
  type FixedViewFrame,
  type NativeDisplayOverrides,
  renderNativeGeometryCanvas,
  serializeSvgElement,
  summarizeNativeGeometryCurves,
} from "./illustration_geometry_renderers.js";
import {
  applyPreviewLambertMaterials,
  canvasHasContent,
  computePreviewFitBounds,
  currentClipping,
  currentModelTransform,
  type ModelBoundingSphereMm,
  meshInput,
  namedView,
  projectModelSphereFrame,
  wireClippingControls,
} from "./illustration_request_geometry.js";

function required<T extends HTMLElement>(id: string): T {
  const value = document.getElementById(id);
  if (!(value instanceof HTMLElement)) throw new Error(`Missing required element #${id}.`);
  return value as T;
}

const els = {
  app: required<HTMLDivElement>("illustrationApp"),
  workspace: required<HTMLElement>("illustrationWorkspace"),
  settingsPanel: required<HTMLDivElement>("illustrationSettingsPanel"),
  stepInput: required<HTMLInputElement>("illustrationStepInput"),
  openButton: required<HTMLButtonElement>("illustrationOpenButton"),
  modelSelect: required<HTMLSelectElement>("illustrationModelSelect"),
  viewButtons: required<HTMLSpanElement>("illustrationViewButtons"),
  outputButtons: required<HTMLSpanElement>("illustrationOutputButtons"),
  downloadSvg: required<HTMLButtonElement>("illustrationDownloadSvg"),
  downloadStyle: required<HTMLButtonElement>("illustrationDownloadStyle"),
  modelPane: required<HTMLElement>("illustrationModelPane"),
  outputPane: required<HTMLElement>("illustrationOutputPane"),
  modelCanvas: required<HTMLCanvasElement>("illustrationModelCanvas"),
  illustrationCanvas: required<HTMLCanvasElement>("illustrationCanvas"),
  svgHost: required<HTMLDivElement>("illustrationSvgHost"),
  outputLabel: required<HTMLSpanElement>("illustrationOutputLabel"),
  busy: required<HTMLDivElement>("illustrationBusy"),
  busyText: required<HTMLDivElement>("illustrationBusyText"),
  status: required<HTMLSpanElement>("illustrationStatus"),
  timing: required<HTMLSpanElement>("illustrationTiming"),
  counts: required<HTMLParagraphElement>("illustrationCounts"),
  validation: required<HTMLPreElement>("illustrationValidation"),
  meshQuality: required<HTMLSelectElement>("illustrationMeshQuality"),
  linearDeflection: required<HTMLInputElement>("illustrationLinearDeflection"),
  angularDeflection: required<HTMLInputElement>("illustrationAngularDeflection"),
  hlrDeflection: required<HTMLInputElement>("illustrationHlrDeflection"),
  hlrAngularDeflection: required<HTMLInputElement>("illustrationHlrAngularDeflection"),
  meshInfo: required<HTMLParagraphElement>("illustrationMeshInfo"),
  clipMode: required<HTMLSelectElement>("illustrationClipMode"),
  clipSide: required<HTMLSelectElement>("illustrationClipSide"),
  clipPosition: required<HTMLInputElement>("illustrationClipPosition"),
  clipPositionValue: required<HTMLOutputElement>("illustrationClipPositionValue"),
  lineMode: required<HTMLSelectElement>("illustrationLineMode"),
  arcTolerance: required<HTMLInputElement>("illustrationArcTolerance"),
  curveTelemetry: required<HTMLParagraphElement>("illustrationCurveTelemetry"),
  shading: required<HTMLSelectElement>("illustrationShading"),
  bands: required<HTMLInputElement>("illustrationBands"),
  bandsValue: required<HTMLOutputElement>("illustrationBandsValue"),
  ambient: required<HTMLInputElement>("illustrationAmbient"),
  ambientValue: required<HTMLOutputElement>("illustrationAmbientValue"),
  ambientOcclusion: required<HTMLInputElement>("illustrationAmbientOcclusion"),
  aoControls: required<HTMLDivElement>("illustrationAoControls"),
  aoStrength: required<HTMLInputElement>("illustrationAoStrength"),
  aoStrengthValue: required<HTMLOutputElement>("illustrationAoStrengthValue"),
  aoRadius: required<HTMLInputElement>("illustrationAoRadius"),
  aoRadiusValue: required<HTMLOutputElement>("illustrationAoRadiusValue"),
  aoSamples: required<HTMLSelectElement>("illustrationAoSamples"),
  aoBands: required<HTMLInputElement>("illustrationAoBands"),
  aoBandsValue: required<HTMLOutputElement>("illustrationAoBandsValue"),
  key: required<HTMLInputElement>("illustrationKey"),
  keyValue: required<HTMLOutputElement>("illustrationKeyValue"),
  rim: required<HTMLInputElement>("illustrationRim"),
  rimValue: required<HTMLOutputElement>("illustrationRimValue"),
  sourceColors: required<HTMLInputElement>("illustrationSourceColors"),
  fuseSurfaces: required<HTMLInputElement>("illustrationFuseSurfaces"),
  layerCoplanar: required<HTMLInputElement>("illustrationLayerCoplanar"),
  fallback: required<HTMLInputElement>("illustrationFallback"),
  hlrOutline: required<HTMLInputElement>("illustrationHlrOutline"),
  hlrDetail: required<HTMLInputElement>("illustrationHlrDetail"),
  outlineColor: required<HTMLInputElement>("illustrationOutlineColor"),
  outlineWidth: required<HTMLInputElement>("illustrationOutlineWidth"),
  outlineWidthValue: required<HTMLOutputElement>("illustrationOutlineWidthValue"),
  doubleSided: required<HTMLInputElement>("illustrationDoubleSided"),
  fastCrease: required<HTMLInputElement>("illustrationFastCrease"),
  fastCreaseValue: required<HTMLOutputElement>("illustrationFastCreaseValue"),
  fastCoplanarSeams: required<HTMLInputElement>("illustrationFastCoplanarSeams"),
  fastSeamAngle: required<HTMLInputElement>("illustrationFastSeamAngle"),
  fastSeamAngleValue: required<HTMLOutputElement>("illustrationFastSeamAngleValue"),
  fastSeamDepth: required<HTMLInputElement>("illustrationFastSeamDepth"),
  fastSeamDepthValue: required<HTMLOutputElement>("illustrationFastSeamDepthValue"),
  background: required<HTMLInputElement>("illustrationBackground"),
  transparent: required<HTMLInputElement>("illustrationTransparent"),
};

const state: {
  models: DemoModel[];
  model: DemoModel | null;
  root: THREE.Object3D | null;
  modelSphereMm: ModelBoundingSphereMm | null;
  scene: MeshIllustrationScene | null;
  nativeGeometry: MeshIllustrationGeometryC0 | null;
  nativeBaseOutlineWidth: number;
  nativeSourceTriangles: number;
  style: MeshIllustrationStyle | null;
  tsSvg: string;
  view: ViewId;
  output: OutputId;
  activeLoad: number;
  worker: Worker | null;
  workerUrl: string;
  workerCachedModels: Set<string>;
  workerRequest: number;
  pendingWorker: Map<
    number,
    {
      resolve: (value: IllustrationWorkerResponse) => void;
      reject: (reason: Error) => void;
    }
  >;
  uploadedUrls: string[];
  projectionCache: Map<string, HlrProjection>;
  validation: boolean;
  suppressCamera: boolean;
  prepareGeneration: number;
  prepareRequest: number;
  prepareInFlight: boolean;
  pendingPrepareReason: string | null;
  arcTolTimer: number;
  showHlrOutline: boolean;
  showHlrDetail: boolean;
  ambientOcclusion: ExperimentalAmbientOcclusionResult | null;
  ambientOcclusionKey: string;
  ambientOcclusionAbort: AbortController | null;
  panelManager: PanelManager | null;
} = {
  models: [],
  model: null,
  root: null,
  modelSphereMm: null,
  scene: null,
  nativeGeometry: null,
  nativeBaseOutlineWidth: 0.006,
  nativeSourceTriangles: 0,
  style: null,
  tsSvg: "",
  view: "iso",
  output: "svg",
  activeLoad: 0,
  worker: null,
  workerUrl: "",
  workerCachedModels: new Set(),
  workerRequest: 0,
  pendingWorker: new Map(),
  uploadedUrls: [],
  projectionCache: new Map(),
  validation: new URLSearchParams(window.location.search).get("validation") === "1",
  suppressCamera: false,
  prepareGeneration: 0,
  prepareRequest: 0,
  prepareInFlight: false,
  pendingPrepareReason: null,
  arcTolTimer: 0,
  showHlrOutline: true,
  showHlrDetail: true,
  ambientOcclusion: null,
  ambientOcclusionKey: "",
  ambientOcclusionAbort: null,
  panelManager: null,
};

const renderer = new THREE.WebGLRenderer({
  canvas: els.modelCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0xffffff, 1);

const threeScene = new THREE.Scene();
threeScene.background = new THREE.Color(0xffffff);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.001, 100_000);
const controls = new TrackballControls(camera, renderer.domElement);
controls.rotateSpeed = 1;
controls.zoomSpeed = 1.2;
controls.panSpeed = 0.3;
controls.staticMoving = true;
threeScene.add(new THREE.AmbientLight(0xffffff, 0.25));
threeScene.add(new THREE.HemisphereLight(0xffffff, 0xd4dae0, 0.35));
const threeKey = new THREE.DirectionalLight(0xffffff, 0.65);
const threeCameraLight = new THREE.DirectionalLight(0xffffff, 0.85);
const previewLightRight = new THREE.Vector3();
const previewLightUp = new THREE.Vector3();
const previewLightTowardViewer = new THREE.Vector3();
threeScene.add(threeKey, threeKey.target, threeCameraLight);
const modelGroup = new THREE.Group();
threeScene.add(modelGroup);
const loader = new GLTFLoader();

function setBusy(message: string | null, presentation: "overlay" | "indicator" = "overlay"): void {
  els.busy.hidden = message === null;
  if (message) {
    els.busy.dataset.presentation = presentation;
    els.busyText.textContent = message;
  }
  els.app.dataset.state = message ? "loading" : "ready";
}

function setStatus(message: string): void {
  els.status.textContent = message;
}

function numberInput(input: HTMLInputElement, output: HTMLOutputElement, digits: number): number {
  const value = Number.parseFloat(input.value);
  output.value = Number.isFinite(value) ? value.toFixed(digits) : "0";
  return Number.isFinite(value) ? value : 0;
}

function boundedNumberInput(
  input: HTMLInputElement,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  const requested = Number.parseFloat(input.value);
  return Math.max(minimum, Math.min(maximum, Number.isFinite(requested) ? requested : fallback));
}

function currentMeshSettings(): MeshSettings {
  return {
    linearDeflectionMm: boundedNumberInput(els.linearDeflection, 0.001, 10, 0.1),
    angularDeflectionDegrees: boundedNumberInput(els.angularDeflection, 1, 60, 28.65),
    hlrDeflectionCoefficient: boundedNumberInput(els.hlrDeflection, 0.0001, 0.05, 0.004),
    hlrAngularDeflectionDegrees: boundedNumberInput(els.hlrAngularDeflection, 1, 60, 28.65),
  };
}

function currentCurveSettings(): CurveSettings {
  const rawMode = els.lineMode.value;
  const lineMode: LineMode = rawMode === "lines" || rawMode === "curves" ? rawMode : "arcs";
  els.arcTolerance.disabled = lineMode === "lines";
  return {
    lineMode,
    arcToleranceMm: boundedNumberInput(els.arcTolerance, 0.0001, 1, 0.005),
  };
}

function applyMeshSettings(settings: MeshSettings): void {
  els.linearDeflection.value = formatDecimal(settings.linearDeflectionMm, 4);
  els.angularDeflection.value = formatDecimal(settings.angularDeflectionDegrees, 2);
  els.hlrDeflection.value = formatDecimal(settings.hlrDeflectionCoefficient, 5);
  els.hlrAngularDeflection.value = formatDecimal(settings.hlrAngularDeflectionDegrees, 2);
}

function syncAoControls(): void {
  const enabled = els.ambientOcclusion.checked && !els.ambientOcclusion.disabled;
  els.aoControls.dataset.disabled = String(!enabled);
  for (const control of [els.aoStrength, els.aoRadius, els.aoSamples, els.aoBands]) {
    control.disabled = !enabled;
  }
}

function updateMeshInfo(prefix = "STEP mesh"): void {
  const settings = currentMeshSettings();
  els.meshInfo.textContent = `${prefix}: ${settings.linearDeflectionMm} mm / ${settings.angularDeflectionDegrees.toFixed(2)} deg`;
}

function currentStyle(): MeshIllustrationStyle {
  const bands = Math.round(numberInput(els.bands, els.bandsValue, 0));
  const ambient = numberInput(els.ambient, els.ambientValue, 2);
  const keyIntensity = numberInput(els.key, els.keyValue, 2);
  const rimAmount = numberInput(els.rim, els.rimValue, 2);
  const outlineWidth = numberInput(els.outlineWidth, els.outlineWidthValue, 3);
  const aoStrength = numberInput(els.aoStrength, els.aoStrengthValue, 2);
  const aoBands = Math.max(
    2,
    Math.min(32, Math.round(numberInput(els.aoBands, els.aoBandsValue, 0))),
  );
  return {
    shading: els.shading.value as MeshIllustrationStyle["shading"],
    ambient,
    keyIntensity,
    lightDirection: [0.35, 0.8, 0.48],
    bands,
    sourceColors: els.sourceColors.checked,
    fallbackColor: colorFromHex(els.fallback.value),
    background: els.background.value,
    transparentBackground: els.transparent.checked,
    fuseSurfaces: els.fuseSurfaces.checked,
    layerCoplanarMaterials: els.layerCoplanar.checked,
    showHlrOutline: state.showHlrOutline,
    showHlrDetail: state.showHlrDetail,
    showOutlines: false,
    showCreases: false,
    creaseAngleDegrees: 42,
    outlineColor: els.outlineColor.value,
    creaseColor: els.outlineColor.value,
    outlineWidth,
    creaseWidth: outlineWidth * 0.55,
    doubleSided: els.doubleSided.checked,
    rimAmount,
    experimentalAmbientOcclusionStrength: els.ambientOcclusion.checked ? aoStrength : 0,
    experimentalAmbientOcclusionBands: aoBands,
  } as MeshIllustrationStyle;
}

function currentDisplayOverrides(
  style: MeshIllustrationStyle,
  fixedFrame?: FixedViewFrame,
): NativeDisplayOverrides {
  const widthScale =
    state.nativeBaseOutlineWidth > 0 ? style.outlineWidth / state.nativeBaseOutlineWidth : 1;
  return {
    background: style.background,
    transparentBackground: style.transparentBackground,
    outlineColor: style.outlineColor,
    widthScale,
    ...(fixedFrame ? { fixedFrame } : {}),
  };
}

function ambientOcclusionSettings(): { samples: number; radiusFraction: number } {
  const radiusPercent = boundedNumberInput(els.aoRadius, 1, 60, 5);
  const samples = Math.max(
    8,
    Math.min(128, Math.trunc(Number.parseFloat(els.aoSamples.value) || 16)),
  );
  els.aoRadiusValue.value = `${radiusPercent.toFixed(0)}%`;
  return { samples, radiusFraction: radiusPercent / 100 };
}

function cancelAmbientOcclusion(): void {
  state.ambientOcclusionAbort?.abort();
  state.ambientOcclusionAbort = null;
}

function ambientOcclusionCacheKey(model: DemoModel, settings: MeshSettings): string {
  const ao = ambientOcclusionSettings();
  return `${model.cacheKey ?? model.name}|${surfaceMeshKey(settings)}|${ao.samples}|${ao.radiusFraction.toFixed(4)}`;
}

function usesNativeC0Path(model: DemoModel | null = state.model): boolean {
  if (!model || (!model.step && !model.stepBuffer)) return false;
  return !els.ambientOcclusion.checked || els.clipMode.value !== "off";
}

function schedulePrepare(reason: string): void {
  if (!state.root) return;
  if (state.prepareInFlight) {
    state.pendingPrepareReason = reason;
    return;
  }
  drainPrepareQueue(reason).catch(showError);
}

async function drainPrepareQueue(initialReason: string): Promise<void> {
  state.prepareInFlight = true;
  let reason = initialReason;
  try {
    while (state.root) {
      await runPrepareOnce(reason);
      if (!state.pendingPrepareReason) break;
      reason = state.pendingPrepareReason;
      state.pendingPrepareReason = null;
    }
  } finally {
    state.prepareInFlight = false;
  }
}

function syncFastLineworkOutputs(): void {
  const crease = boundedNumberInput(els.fastCrease, 1, 80, 25);
  const seamAngle = boundedNumberInput(els.fastSeamAngle, 0, 10, 1);
  const seamDepth = boundedNumberInput(els.fastSeamDepth, 0, 0.01, 0.001);
  els.fastCreaseValue.value = `${crease.toFixed(0)} deg`;
  els.fastSeamAngleValue.value = `${seamAngle.toFixed(1)} deg`;
  els.fastSeamDepthValue.value = `${seamDepth.toFixed(4)} mm`;
}

function handleFastLineworkChange(): void {
  syncFastLineworkOutputs();
  if (!state.root || (!state.showHlrDetail && !state.showHlrOutline)) return;
  schedulePrepare("linework");
}

function handleStyleRecompute(): void {
  currentStyle();
  if (state.root && usesNativeC0Path()) {
    schedulePrepare("style");
    return;
  }
  redrawCurrentOutput();
}

function activateButtons(container: HTMLElement, key: "view" | "output", value: string): void {
  for (const button of Array.from(container.querySelectorAll<HTMLButtonElement>("button"))) {
    button.classList.toggle("active", button.dataset[key] === value);
  }
}

function clearModel(): void {
  while (modelGroup.children.length > 0) {
    const child = modelGroup.children.pop();
    child?.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.geometry.dispose();
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) material.dispose();
      }
    });
  }
  state.root = null;
  state.modelSphereMm = null;
  state.nativeGeometry = null;
}

function resize(): void {
  const modelRect = els.modelPane.getBoundingClientRect();
  const modelWidth = Math.max(1, Math.round(modelRect.width));
  const modelHeight = Math.max(1, Math.round(modelRect.height));
  renderer.setSize(modelWidth, modelHeight, false);
  const aspect = modelWidth / modelHeight;
  const halfHeight = Number(camera.userData.halfHeight ?? 1);
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
  updatePreviewLighting();
  renderer.render(threeScene, camera);

  const outputRect = els.outputPane.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  els.illustrationCanvas.width = Math.max(1, Math.round(outputRect.width * ratio));
  els.illustrationCanvas.height = Math.max(1, Math.round(outputRect.height * ratio));
  if (state.output === "canvas") redrawCurrentOutput();
}

function captureCameraView(): CameraViewState {
  return {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
    up: camera.up.clone(),
    target: controls.target.clone(),
    zoom: camera.zoom,
    halfHeight: Number(camera.userData.halfHeight ?? 1),
  };
}

function fitCamera(root: THREE.Object3D, preservedView?: CameraViewState): void {
  const modelRect = els.modelPane.getBoundingClientRect();
  const { radius, halfHeight, sphereMm } = computePreviewFitBounds(
    root,
    modelRect.width,
    modelRect.height,
  );
  state.modelSphereMm = sphereMm;
  camera.userData.halfHeight = preservedView?.halfHeight ?? halfHeight;
  camera.near = Math.max(radius / 1000, 0.0001);
  camera.far = Math.max(radius * 20, 10);
  controls.minDistance = radius * 0.05;
  controls.maxDistance = radius * 20;
  if (preservedView) {
    camera.position.copy(preservedView.position);
    camera.quaternion.copy(preservedView.quaternion);
    camera.up.copy(preservedView.up);
    camera.zoom = preservedView.zoom;
    controls.target.copy(preservedView.target);
    camera.updateMatrixWorld(true);
  } else {
    camera.zoom = 1;
    controls.target.set(0, 0, 0);
    moveCameraToView(state.view === "camera" ? "iso" : state.view);
  }
  resize();
}

function currentView(): MeshIllustrationView {
  if (state.view !== "camera") return namedView(state.view);
  const direction = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  const up = camera.up.clone().normalize();
  return { direction: [direction.x, direction.y, direction.z], up: [up.x, up.y, up.z] };
}

function moveCameraToView(viewId: Exclude<ViewId, "camera">): void {
  const view = namedView(viewId);
  const distance = Math.max(Number(camera.userData.halfHeight ?? 1) * 4, 1);
  state.suppressCamera = true;
  camera.position.set(
    view.direction[0] * distance,
    view.direction[1] * distance,
    view.direction[2] * distance,
  );
  camera.up.set(view.up[0], view.up[1], view.up[2]);
  controls.target.set(0, 0, 0);
  camera.lookAt(controls.target);
  controls.update();
  state.suppressCamera = false;
}

function drawSvgMarkup(svg: string): void {
  const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
  const error = parsed.querySelector("parsererror");
  if (error) {
    throw new Error(`Generated SVG failed to parse: ${error.textContent ?? "unknown error"}`);
  }
  els.svgHost.replaceChildren(document.importNode(parsed.documentElement, true));
}

function lineworkSummaryLabel(): string {
  const layers: string[] = [];
  if (state.showHlrOutline) layers.push("Outline");
  if (state.showHlrDetail) layers.push("Detail");
  return layers.length > 0 ? layers.join(" + ") : "No linework";
}

function redrawCurrentOutput(): void {
  if (!state.nativeGeometry && !state.scene) return;
  const style = currentStyle();
  state.style = style;
  els.svgHost.classList.toggle("hidden", state.output !== "svg");
  els.illustrationCanvas.classList.toggle("hidden", state.output !== "canvas");
  els.downloadSvg.disabled = false;
  els.downloadStyle.disabled = false;
  els.outputPane.dataset.output = state.output;
  els.outputPane.dataset.shading = style.shading;
  threeScene.background = new THREE.Color(style.background);
  renderer.setClearColor(style.background, 1);

  if (state.nativeGeometry) {
    const geometry = state.nativeGeometry;
    const fixedFrame = projectModelSphereFrame(state.modelSphereMm, geometry.view);
    const display = currentDisplayOverrides(style, fixedFrame);
    const title = `${state.model?.name ?? "model"} ${state.view} illustration`;
    const stats = geometry.stats;
    const curves = summarizeNativeGeometryCurves(geometry);
    const curveText = `${curves.paths} paths · ${curves.lines} lines · ${curves.arcs} arcs · ${curves.beziers} beziers`;
    els.curveTelemetry.textContent = curveText;
    els.outputPane.dataset.engine = "mesh-illustration-c0";
    els.outputPane.dataset.lineMode = els.lineMode.value;
    els.outputPane.dataset.curvePaths = String(curves.paths);
    els.outputPane.dataset.curveLines = String(curves.lines);
    els.outputPane.dataset.curveArcs = String(curves.arcs);
    els.outputPane.dataset.curveBeziers = String(curves.beziers);
    els.outputPane.dataset.canvasOutlines = String(stats.outlines + stats.details);
    els.outputPane.dataset.canvasDetails = String(stats.details);
    els.outputPane.dataset.visibleTriangles = String(stats.triangles);
    els.outputPane.dataset.surfaceDraws = String(stats.surface_draws);
    els.outputPane.dataset.layeredSurfaces = String(stats.layered_surfaces);

    if (state.output === "svg") {
      const svgElement = buildNativeGeometrySvgElement(geometry, title, display);
      els.svgHost.replaceChildren(svgElement);
      const svgBytes = svgElement.outerHTML.length;
      els.outputPane.dataset.svgBytes = String(svgBytes);
      els.outputLabel.textContent = `SVG · ${lineworkSummaryLabel()} · ${formatBytes(svgBytes)}`;
      els.counts.textContent = `${stats.triangles.toLocaleString()} tris → ${stats.surface_draws.toLocaleString()} regions · ${stats.layered_surfaces.toLocaleString()} coplanar · ${curveText} · SVG ${formatBytes(svgBytes)}`;
    } else {
      const context = els.illustrationCanvas.getContext("2d");
      if (!context) throw new Error("Canvas2D is unavailable.");
      const commands = renderNativeGeometryCanvas(context, geometry, display);
      els.outputLabel.textContent = `Canvas · ${lineworkSummaryLabel()} · ${commands.toLocaleString()} draws`;
      els.counts.textContent = `${stats.triangles.toLocaleString()} tris → ${stats.surface_draws.toLocaleString()} regions · ${stats.layered_surfaces.toLocaleString()} coplanar · ${curveText}`;
    }
    return;
  }

  if (!state.scene) return;
  const title = `${state.model?.name ?? "model"} ${state.view} illustration`;
  els.outputPane.dataset.engine = "mesh-illustration-ts";
  if (state.output === "svg") {
    const rendered = renderMeshIllustrationSvg(state.scene, style, title);
    state.tsSvg = rendered.svg;
    const svgBytes = new TextEncoder().encode(rendered.svg).byteLength;
    drawSvgMarkup(rendered.svg);
    els.outputLabel.textContent = `SVG · ${lineworkSummaryLabel()} · ${formatBytes(svgBytes)}`;
    els.counts.textContent = `${rendered.stats.triangles.toLocaleString()} tris → ${rendered.stats.surfaceDraws.toLocaleString()} regions · ${rendered.stats.layeredSurfaces.toLocaleString()} coplanar · SVG ${formatBytes(svgBytes)}`;
    els.outputPane.dataset.canvasOutlines = String(
      rendered.stats.outlines + rendered.stats.details,
    );
    els.outputPane.dataset.canvasDetails = String(rendered.stats.details);
    els.outputPane.dataset.visibleTriangles = String(rendered.stats.triangles);
    els.outputPane.dataset.surfaceDraws = String(rendered.stats.surfaceDraws);
    els.outputPane.dataset.layeredSurfaces = String(rendered.stats.layeredSurfaces);
    els.outputPane.dataset.svgBytes = String(svgBytes);
  } else {
    const context = els.illustrationCanvas.getContext("2d");
    if (!context) throw new Error("Canvas2D is unavailable.");
    const canvasStats = renderMeshIllustrationCanvas(context, state.scene, style);
    els.outputLabel.textContent = `Canvas · ${lineworkSummaryLabel()} · ${canvasStats.commands.toLocaleString()} draws`;
    els.counts.textContent = `${canvasStats.triangles.toLocaleString()} tris → ${canvasStats.surfaceDraws.toLocaleString()} regions · ${canvasStats.layeredSurfaces.toLocaleString()} coplanar`;
    els.outputPane.dataset.canvasOutlines = String(canvasStats.outlines + canvasStats.details);
    els.outputPane.dataset.canvasDetails = String(canvasStats.details);
    els.outputPane.dataset.visibleTriangles = String(canvasStats.triangles);
    els.outputPane.dataset.surfaceDraws = String(canvasStats.surfaceDraws);
    els.outputPane.dataset.layeredSurfaces = String(canvasStats.layeredSurfaces);
  }
}

function exportSvgString(): string {
  if (state.nativeGeometry) {
    const title = `${state.model?.name ?? "model"} ${state.view} illustration`;
    const svgElement = buildNativeGeometrySvgElement(
      state.nativeGeometry,
      title,
      currentDisplayOverrides(currentStyle()),
    );
    return serializeSvgElement(svgElement);
  }
  if (state.scene) {
    if (state.output === "svg" && state.tsSvg) return state.tsSvg;
    return renderMeshIllustrationSvg(
      state.scene,
      currentStyle(),
      `${state.model?.name ?? "model"} ${state.view} illustration`,
    ).svg;
  }
  return "";
}

function syncHlrControls(): void {
  els.hlrOutline.checked = state.showHlrOutline;
  els.hlrDetail.checked = state.showHlrDetail;
}

function recordViewportDatasets(
  view: MeshIllustrationView,
  triangles: number,
  meshSettings: MeshSettings,
  clipping: IllustrationClipping | undefined,
): void {
  els.outputPane.dataset.view = state.view;
  els.outputPane.dataset.direction = view.direction.map((value) => value.toFixed(6)).join(",");
  els.outputPane.dataset.triangles = String(triangles);
  els.outputPane.dataset.meshKey = surfaceMeshKey(meshSettings);
  els.outputPane.dataset.cameraPosition = camera.position
    .toArray()
    .map((value) => value.toFixed(9))
    .join(",");
  els.outputPane.dataset.cameraTarget = controls.target
    .toArray()
    .map((value) => value.toFixed(9))
    .join(",");
  els.outputPane.dataset.cameraZoom = camera.zoom.toFixed(9);
  els.outputPane.dataset.cameraHalfHeight = Number(camera.userData.halfHeight ?? 1).toFixed(9);
  els.outputPane.dataset.prepareGeneration = String(state.prepareGeneration);
  els.outputPane.dataset.clipping = clipping ? els.clipMode.value : "off";
  els.outputPane.dataset.clipSide = clipping ? els.clipSide.value : "none";
  els.outputPane.dataset.clipDistanceMm = clipping
    ? String(clipping.planes[0]?.distance_mm ?? 0)
    : "";
  if (state.showHlrDetail) {
    els.outputPane.dataset.fastVectorCrease = els.fastCrease.value;
    els.outputPane.dataset.fastVectorCoplanarSeams = String(els.fastCoplanarSeams.checked);
  }
}

async function runPrepareOnce(reason: string): Promise<void> {
  const root = state.root;
  const model = state.model;
  if (!root || !model) return;
  const loadId = state.activeLoad;
  const requestId = ++state.prepareRequest;
  cancelAmbientOcclusion();
  syncHlrControls();
  const started = performance.now();
  setBusy(`Updating ${reason}...`, "indicator");

  try {
    const view = currentView();
    const clipping = currentClipping(root, view, els);
    syncAoControls();
    const meshSettings = currentMeshSettings();
    const curves = currentCurveSettings();
    const style = currentStyle();

    if (usesNativeC0Path(model)) {
      els.outputPane.dataset.ambientOcclusion = "false";
      delete els.outputPane.dataset.ambientOcclusionSamples;
      delete els.outputPane.dataset.ambientOcclusionRadius;
      delete els.outputPane.dataset.ambientOcclusionCached;

      const native = await loadMeshIllustrationC0(model, view, style, curves, clipping);
      if (
        loadId !== state.activeLoad ||
        requestId !== state.prepareRequest ||
        state.root !== root
      ) {
        return;
      }
      if (state.pendingPrepareReason !== null) return;

      state.scene = null;
      state.nativeGeometry = native.geometry;
      state.nativeBaseOutlineWidth = style.outlineWidth;
      state.nativeSourceTriangles = native.sourceTriangles;
      state.prepareGeneration += 1;
      recordViewportDatasets(view, native.sourceTriangles, meshSettings, clipping);
      redrawCurrentOutput();

      const elapsed = performance.now() - started;
      const t = native.timings;
      const cacheTag =
        t.meshCached && t.hlrCached
          ? "mesh+hlr cache"
          : t.meshCached
            ? "mesh cache"
            : `mesh ${formatMs(t.tessellateMs ?? 0)}`;
      els.timing.textContent = `${formatMs(elapsed)} · ${cacheTag} · Render ${formatMs(t.illustrationMs ?? 0)} · ${native.sourceTriangles.toLocaleString()} tris`;
      setStatus(`${model.name} · ${state.view} · ${state.output.toUpperCase()}`);
      await validateIfRequested(loadId, requestId);
      return;
    }

    // Fallback TS path: Experimental AO or GLB-only model without STEP.
    const input = meshInput(root);
    let prepared = prepareMeshIllustration(input, view, { weldTolerance: 1e-5 });
    let aoMs = 0;
    let aoCached = true;
    if (els.ambientOcclusion.checked) {
      const aoKey = ambientOcclusionCacheKey(model, meshSettings);
      if (!state.ambientOcclusion || state.ambientOcclusionKey !== aoKey) {
        const ao = ambientOcclusionSettings();
        const controller = new AbortController();
        state.ambientOcclusionAbort = controller;
        const result = await prepareExperimentalAmbientOcclusion(input, {
          samples: ao.samples,
          radiusFraction: ao.radiusFraction,
          maxTriangles: 100_000,
          signal: controller.signal,
        });
        if (
          loadId !== state.activeLoad ||
          requestId !== state.prepareRequest ||
          state.root !== root
        ) {
          return;
        }
        state.ambientOcclusion = result;
        state.ambientOcclusionKey = aoKey;
        state.ambientOcclusionAbort = null;
        aoMs = result.stats.milliseconds;
        aoCached = false;
      }
      applyExperimentalAmbientOcclusion(prepared, state.ambientOcclusion);
      els.outputPane.dataset.ambientOcclusion = "true";
      els.outputPane.dataset.ambientOcclusionSamples = String(state.ambientOcclusion.stats.samples);
      els.outputPane.dataset.ambientOcclusionRadius = String(state.ambientOcclusion.stats.radius);
      els.outputPane.dataset.ambientOcclusionCached = String(aoCached);
      els.outputPane.dataset.ambientOcclusionBuildMs =
        state.ambientOcclusion.stats.milliseconds.toFixed(3);
      els.outputPane.dataset.ambientOcclusionMinimum =
        state.ambientOcclusion.stats.minimumAccessibility.toFixed(6);
      els.outputPane.dataset.ambientOcclusionMean =
        state.ambientOcclusion.stats.meanAccessibility.toFixed(6);
    } else {
      els.outputPane.dataset.ambientOcclusion = "false";
    }

    let hlrMs = 0;
    if ((state.showHlrOutline || state.showHlrDetail) && (model.step || model.stepBuffer)) {
      const linework = await loadHlrLinework(model, view, currentModelTransform(root));
      hlrMs = linework.hlrMs;
      prepared = {
        ...prepared,
        outlineSegments: linework.outlineSegments,
        detailSegments: linework.detailSegments,
      };
    }
    if (loadId !== state.activeLoad || requestId !== state.prepareRequest || state.root !== root) {
      return;
    }
    if (state.pendingPrepareReason !== null) return;

    state.nativeGeometry = null;
    state.scene = prepared;
    state.prepareGeneration += 1;
    recordViewportDatasets(view, prepared.stats.projectedTriangles, meshSettings, clipping);
    redrawCurrentOutput();
    const elapsed = performance.now() - started;
    const aoTiming = els.ambientOcclusion.checked
      ? ` · AO ${aoMs > 0 ? formatMs(aoMs) : "cached"}`
      : "";
    els.timing.textContent = `${formatMs(elapsed)} · HLR ${formatMs(hlrMs)}${aoTiming} · ${prepared.stats.sourceTriangles.toLocaleString()} tris`;
    setStatus(`${model.name} · ${state.view} · ${state.output.toUpperCase()}`);
    await validateIfRequested(loadId, requestId);
  } catch (error) {
    if (loadId !== state.activeLoad || requestId !== state.prepareRequest || state.root !== root) {
      return;
    }
    throw error;
  } finally {
    if (requestId === state.prepareRequest && state.pendingPrepareReason === null) {
      setBusy(null);
    }
  }
}

function scheduleCameraIllustration(): void {
  if (state.suppressCamera || !state.root) return;
  state.view = "camera";
  activateButtons(els.viewButtons, "view", state.view);
  schedulePrepare("camera");
}

function updatePreviewLighting(): void {
  const scale = Math.max(Number(camera.userData.halfHeight ?? 1), 0.001);
  previewLightRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  previewLightUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  previewLightTowardViewer.subVectors(camera.position, controls.target).normalize();
  threeKey.position
    .copy(controls.target)
    .addScaledVector(previewLightTowardViewer, scale * 2.6)
    .addScaledVector(previewLightUp, scale * 1.1)
    .addScaledVector(previewLightRight, scale * 0.65);
  threeKey.target.position.copy(controls.target);
  threeCameraLight.position.copy(camera.position);
}

function renderLoop(): void {
  requestAnimationFrame(renderLoop);
  controls.update();
  updatePreviewLighting();
  renderer.render(threeScene, camera);
}

function loadGlb(buffer: ArrayBuffer): Promise<THREE.Object3D> {
  return new Promise((resolve, reject) => {
    loader.parse(buffer, "", (gltf) => resolve(gltf.scene), reject);
  });
}

async function modelGlbBuffer(model: DemoModel): Promise<{
  buffer: ArrayBuffer;
  meshMs: number;
  source: "prebuilt" | "remeshed" | "cached" | "fixed-glb";
}> {
  const settings = currentMeshSettings();
  const meshKey = surfaceMeshKey(settings);
  const stepBacked = Boolean(model.step || model.stepBuffer);
  if (!stepBacked) {
    const buffer = model.glbBuffer ?? (await fetchArrayBuffer(model.glb));
    model.glbBuffer = buffer;
    model.glbMeshKey = "fixed-glb";
    return { buffer, meshMs: 0, source: "fixed-glb" };
  }
  if (model.glbBuffer && model.glbMeshKey === meshKey) {
    return { buffer: model.glbBuffer, meshMs: 0, source: "cached" };
  }
  if (!model.local && model.glb && meshKey === DEFAULT_SURFACE_MESH_KEY) {
    const buffer = await fetchArrayBuffer(model.glb);
    model.glbBuffer = buffer;
    model.glbMeshKey = meshKey;
    model.glbBytes = buffer.byteLength;
    return { buffer, meshMs: 0, source: "prebuilt" };
  }
  const modelKey = model.cacheKey ?? model.name;
  const source = state.workerCachedModels.has(modelKey) ? null : await modelStepBuffer(model);
  const converted = await convertStep(modelKey, source, settings);
  model.glbBuffer = converted.buffer;
  model.glbMeshKey = meshKey;
  model.glbBytes = converted.buffer.byteLength;
  return { buffer: converted.buffer, meshMs: converted.glbMs, source: "remeshed" };
}

async function selectModel(
  model: DemoModel,
  options: { preserveCamera?: boolean } = {},
): Promise<void> {
  const preservedView = options.preserveCamera && state.root ? captureCameraView() : undefined;
  const loadId = ++state.activeLoad;
  state.prepareRequest += 1;
  state.pendingPrepareReason = null;
  state.model = model;
  state.scene = null;
  state.nativeGeometry = null;
  cancelAmbientOcclusion();
  const stepBacked = Boolean(model.step || model.stepBuffer);
  for (const control of [
    els.meshQuality,
    els.linearDeflection,
    els.angularDeflection,
    els.hlrDeflection,
    els.hlrAngularDeflection,
  ]) {
    control.disabled = !stepBacked;
  }
  els.downloadSvg.disabled = true;
  els.modelSelect.value = model.cacheKey ?? model.name;
  setBusy(`Loading ${model.name}...`);
  setStatus(`Loading ${model.name}`);
  const started = performance.now();
  try {
    const meshResult = await modelGlbBuffer(model);
    const { buffer } = meshResult;
    if (loadId !== state.activeLoad) return;
    const root = await loadGlb(buffer.slice(0));
    if (loadId !== state.activeLoad) return;
    applyPreviewLambertMaterials(root);
    clearModel();
    modelGroup.add(root);
    state.root = root;
    fitCamera(root, preservedView);
    await drainPrepareQueue("mesh");
    if (loadId !== state.activeLoad) return;
    const elapsed = performance.now() - started;
    const sourceLabel =
      meshResult.source === "fixed-glb"
        ? "fixed GLB"
        : meshResult.source === "prebuilt"
          ? "GLB"
          : meshResult.source === "cached"
            ? "cached GLB"
            : `STEP→GLB ${formatMs(meshResult.meshMs)}`;
    els.timing.textContent = `${sourceLabel} · ${formatBytes(buffer.byteLength)} · ${formatMs(elapsed)}`;
    updateMeshInfo(meshResult.source === "fixed-glb" ? "Fixed GLB" : "STEP mesh");
  } catch (error) {
    showError(error);
  } finally {
    if (loadId === state.activeLoad) setBusy(null);
  }
}

function workerUrl(): string {
  const embedded = window.GeometerIllustrationEmbedded;
  if (!embedded) return "/examples/wasm/illustration_step_worker.js";
  if (!state.workerUrl) {
    state.workerUrl = URL.createObjectURL(
      new Blob([embedded.workerSource], { type: "text/javascript" }),
    );
  }
  return state.workerUrl;
}

function stepWorker(): Worker {
  if (state.worker) return state.worker;
  state.workerCachedModels.clear();
  const worker = new Worker(workerUrl());
  worker.onmessage = (event: MessageEvent) => {
    const data = event.data as IllustrationWorkerResponse;
    const pending = state.pendingWorker.get(data.id);
    if (!pending) return;
    state.pendingWorker.delete(data.id);
    if (data.ok) pending.resolve(data);
    else pending.reject(new Error(data.error ?? "STEP adapter Worker failed."));
  };
  const failWorker = (error: Error): void => {
    for (const pending of state.pendingWorker.values()) pending.reject(error);
    state.pendingWorker.clear();
    state.workerCachedModels.clear();
    worker.terminate();
    if (state.worker === worker) state.worker = null;
    showError(error);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    failWorker(new Error(event.message || "STEP conversion Worker error."));
  };
  worker.onmessageerror = () => failWorker(new Error("STEP conversion Worker message error."));
  state.worker = worker;
  return worker;
}

function markWorkerModelCached(modelKey: string): void {
  if (!modelKey) return;
  state.workerCachedModels.delete(modelKey);
  state.workerCachedModels.add(modelKey);
  while (state.workerCachedModels.size > 10) {
    const oldest = state.workerCachedModels.values().next().value;
    if (oldest === undefined) break;
    state.workerCachedModels.delete(oldest);
  }
}

function runStepWorker(
  message: Record<string, unknown>,
  stepBuffer: ArrayBuffer | null,
): Promise<IllustrationWorkerResponse> {
  const id = ++state.workerRequest;
  return new Promise((resolve, reject) => {
    state.pendingWorker.set(id, { resolve, reject });
    try {
      if (stepBuffer) {
        const transfer = stepBuffer.slice(0);
        stepWorker().postMessage({ id, ...message, stepBuffer: transfer }, [transfer]);
      } else {
        stepWorker().postMessage({ id, ...message, stepBuffer: null });
      }
    } catch (error) {
      state.pendingWorker.delete(id);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

async function convertStep(
  modelKey: string,
  stepBuffer: ArrayBuffer | null,
  settings: MeshSettings = currentMeshSettings(),
): Promise<{ buffer: ArrayBuffer; glbMs: number }> {
  const result = await runStepWorker(
    {
      operation: "step-to-glb",
      modelKey,
      meshOptions: {
        linearDeflectionMm: settings.linearDeflectionMm,
        angularDeflectionRad: (settings.angularDeflectionDegrees * Math.PI) / 180,
      },
    },
    stepBuffer,
  );
  markWorkerModelCached(modelKey);
  if (!result.glbBuffer) throw new Error("STEP conversion Worker returned no GLB data.");
  return { buffer: result.glbBuffer, glbMs: result.timings?.glbMs ?? 0 };
}

async function modelStepBuffer(model: DemoModel): Promise<ArrayBuffer> {
  if (model.stepBuffer) return model.stepBuffer;
  if (!model.step) throw new Error(`${model.name} has no STEP source.`);
  model.stepBuffer = await fetchArrayBuffer(model.step);
  return model.stepBuffer;
}

async function loadMeshIllustrationC0(
  model: DemoModel,
  view: MeshIllustrationView,
  style: MeshIllustrationStyle,
  curves: CurveSettings,
  clipping?: IllustrationClipping,
): Promise<{
  geometry: MeshIllustrationGeometryC0;
  sourceTriangles: number;
  timings: IllustrationWorkerTimings;
}> {
  const modelKey = model.cacheKey ?? model.name;
  stepWorker();
  const source = state.workerCachedModels.has(modelKey) ? null : await modelStepBuffer(model);
  const settings = currentMeshSettings();
  const result = await runStepWorker(
    {
      operation: "model-illustration",
      modelKey,
      view,
      meshOptions: {
        linearDeflectionMm: settings.linearDeflectionMm,
        angularDeflectionRad: (settings.angularDeflectionDegrees * Math.PI) / 180,
      },
      hlrOptions: {
        creaseAngleRad: (Number.parseFloat(els.fastCrease.value) * Math.PI) / 180,
        suppressCoplanarSeams: els.fastCoplanarSeams.checked,
        coplanarSeamAngleRad: (Number.parseFloat(els.fastSeamAngle.value) * Math.PI) / 180,
        coplanarSeamDepthTolerance: Number.parseFloat(els.fastSeamDepth.value),
      },
      style,
      curves,
      clipping,
    },
    source,
  );
  markWorkerModelCached(modelKey);
  if (!result.illustration) {
    throw new Error("Illustration Worker returned no drawing geometry.");
  }
  return {
    geometry: result.illustration.geometry,
    sourceTriangles:
      result.illustration.sourceTriangles ?? result.illustration.geometry.stats.triangles,
    timings: result.timings ?? {},
  };
}

function projectionCacheKey(
  model: DemoModel,
  view: MeshIllustrationView,
  modelTransform: readonly number[],
): string {
  const settings = currentMeshSettings();
  const values = [
    ...view.direction,
    ...view.up,
    view.mirrorX ? 1 : 0,
    ...modelTransform,
    (settings.hlrAngularDeflectionDegrees * Math.PI) / 180,
    settings.hlrDeflectionCoefficient,
    Number.parseFloat(els.fastCrease.value),
    els.fastCoplanarSeams.checked ? 1 : 0,
    Number.parseFloat(els.fastSeamAngle.value),
    Number.parseFloat(els.fastSeamDepth.value),
    state.showHlrOutline ? 1 : 0,
    state.showHlrDetail ? 1 : 0,
  ];
  return `${model.cacheKey ?? model.name}|${values.map((value) => value.toFixed(7)).join(",")}`;
}

async function loadHlrLinework(
  model: DemoModel,
  view: MeshIllustrationView,
  modelTransform: number[],
): Promise<{
  outlineSegments: Array<{ points: [[number, number], [number, number]] }>;
  detailSegments: Array<{ points: [[number, number], [number, number]] }>;
  hlrMs: number;
}> {
  const cacheKey = projectionCacheKey(model, view, modelTransform);
  let projection = state.projectionCache.get(cacheKey);
  if (projection) {
    state.projectionCache.delete(cacheKey);
    state.projectionCache.set(cacheKey, projection);
  }
  let hlrMs = 0;
  if (!projection) {
    const modelKey = model.cacheKey ?? model.name;
    stepWorker();
    const source = state.workerCachedModels.has(modelKey) ? null : await modelStepBuffer(model);
    const settings = currentMeshSettings();
    const result = await runStepWorker(
      {
        operation: "mesh-shadow",
        modelKey,
        view,
        modelTransform,
        hlrOptions: {
          angularDeflectionRad: (settings.hlrAngularDeflectionDegrees * Math.PI) / 180,
          deflectionCoefficient: settings.hlrDeflectionCoefficient,
          creaseAngleRad: (Number.parseFloat(els.fastCrease.value) * Math.PI) / 180,
          suppressCoplanarSeams: els.fastCoplanarSeams.checked,
          coplanarSeamAngleRad: (Number.parseFloat(els.fastSeamAngle.value) * Math.PI) / 180,
          coplanarSeamDepthTolerance: Number.parseFloat(els.fastSeamDepth.value),
          outputOutline: state.showHlrOutline,
          outputDetail: state.showHlrDetail,
        },
      },
      source,
    );
    markWorkerModelCached(modelKey);
    if (!result.projection) throw new Error("HLR Worker returned no projection data.");
    projection = result.projection;
    hlrMs = result.timings?.hlrMs ?? 0;
    state.projectionCache.set(cacheKey, projection);
    while (state.projectionCache.size > 8) {
      const oldest = state.projectionCache.keys().next().value;
      if (oldest === undefined) break;
      state.projectionCache.delete(oldest);
    }
  }
  const mirrorX = view.mirrorX === true ? -1 : 1;
  const millimetresToMetres = 0.001;
  const convertSegments = (
    segments: Array<[number, number, number, number]>,
  ): Array<{ points: [[number, number], [number, number]] }> =>
    segments
      .filter((segment) => segment.length === 4 && segment.every(Number.isFinite))
      .map(([x1, y1, x2, y2]) => ({
        points: [
          [mirrorX * x1 * millimetresToMetres, y1 * millimetresToMetres],
          [mirrorX * x2 * millimetresToMetres, y2 * millimetresToMetres],
        ],
      }));
  return {
    outlineSegments: convertSegments(projection.views?.[0]?.modes?.outline?.segments ?? []),
    detailSegments: convertSegments(projection.views?.[0]?.modes?.detail?.segments ?? []),
    hlrMs,
  };
}

function appendModel(model: DemoModel): void {
  const option = document.createElement("option");
  option.value = model.cacheKey ?? model.name;
  option.textContent = model.local ? `${model.name} (local)` : model.name;
  els.modelSelect.append(option);
}

async function openStep(file: File): Promise<void> {
  if (!/\.(?:step|stp)$/iu.test(file.name)) throw new Error("Choose a .step or .stp model.");
  if (file.size > 256 * 1024 * 1024) {
    throw new Error("STEP files larger than 256 MB are not supported.");
  }
  els.openButton.disabled = true;
  setBusy(`Converting ${file.name}...`);
  try {
    const stepBuffer = await file.arrayBuffer();
    const cacheKey = `local:${Date.now()}:${file.name}`;
    const converted = await convertStep(cacheKey, stepBuffer);
    const settings = currentMeshSettings();
    const model: DemoModel = {
      name: file.name,
      cacheKey,
      step: "",
      glb: "",
      stepBytes: file.size,
      glbBytes: converted.buffer.byteLength,
      glbBuffer: converted.buffer,
      glbMeshKey: surfaceMeshKey(settings),
      stepBuffer,
      local: true,
    };
    state.models.push(model);
    appendModel(model);
    await selectModel(model);
    els.timing.textContent = `STEP→GLB ${formatMs(converted.glbMs)} · ${formatBytes(model.glbBytes)}`;
  } finally {
    els.openButton.disabled = false;
    els.stepInput.value = "";
    setBusy(null);
  }
}

function styleJson(): string {
  return `${JSON.stringify(toMeshIllustrationStyleA0(currentStyle()), null, 2)}\n`;
}

async function validateIfRequested(loadId: number, requestId: number): Promise<void> {
  if (!state.validation || (!state.nativeGeometry && !state.scene)) return;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  if (loadId !== state.activeLoad || requestId !== state.prepareRequest) return;
  if (!state.nativeGeometry && !state.scene) return;
  const svgDraws = els.svgHost.querySelectorAll("polygon, path").length;
  const visibleTriangles =
    state.nativeGeometry?.stats.triangles ?? state.scene?.stats.projectedTriangles ?? 0;
  const outputOk = state.output === "svg" ? svgDraws > 0 : canvasHasContent(els.illustrationCanvas);
  const pass = visibleTriangles > 0 && outputOk && canvasHasContent(els.modelCanvas);
  const result = pass
    ? `PASS triangles=${visibleTriangles} svg=${svgDraws} view=${state.view}`
    : "FAIL nonblank illustration validation";
  els.validation.textContent = result;
  document.title = pass ? result : `FAIL ${result}`;
}

function showError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(error);
  els.app.dataset.state = "error";
  setStatus(`Error: ${message}`);
  setBusy(null);
  if (state.validation) {
    els.validation.textContent = `FAIL ${message}`;
    document.title = `FAIL ${message}`;
  }
}

function markMeshQualityCustom(): void {
  els.meshQuality.value = "custom";
  applyMeshSettings(currentMeshSettings());
}

async function applyMeshQualityPreset(): Promise<void> {
  const quality = els.meshQuality.value as MeshQualityId;
  if (quality === "custom") return;
  applyMeshSettings(MESH_QUALITY_PRESETS[quality]);
  updateMeshInfo(els.meshQuality.selectedOptions[0]?.textContent ?? quality);
  if (state.model) await selectModel(state.model, { preserveCamera: true });
}

async function rebuildSurfaceMesh(): Promise<void> {
  markMeshQualityCustom();
  updateMeshInfo("Custom STEP");
  if (state.model) await selectModel(state.model, { preserveCamera: true });
}

function rebuildHlrLinework(): void {
  markMeshQualityCustom();
  updateMeshInfo("Custom HLR");
  schedulePrepare("HLR");
}

function wireEvents(): void {
  els.workspace.addEventListener("geometer-demo-panel-layout-change", resize);
  state.panelManager = new PanelManager(els.workspace, { rightSize: 340 });
  state.panelManager.register(
    {
      id: "settings",
      title: "Settings",
      side: "right",
      mount: (container) => container.append(els.settingsPanel),
    },
    "open",
  );

  new ResizeObserver(resize).observe(els.modelPane);
  new ResizeObserver(resize).observe(els.outputPane);
  controls.addEventListener("change", scheduleCameraIllustration);
  els.openButton.addEventListener("click", () => els.stepInput.click());
  els.stepInput.addEventListener("change", () => {
    const file = els.stepInput.files?.[0];
    if (file) openStep(file).catch(showError);
  });
  els.modelSelect.addEventListener("change", () => {
    const selected = state.models.find(
      (model) => (model.cacheKey ?? model.name) === els.modelSelect.value,
    );
    if (selected) selectModel(selected).catch(showError);
  });
  els.meshQuality.addEventListener("change", () => {
    applyMeshQualityPreset().catch(showError);
  });
  for (const control of [els.linearDeflection, els.angularDeflection]) {
    control.addEventListener("change", () => {
      rebuildSurfaceMesh().catch(showError);
    });
  }
  for (const control of [els.hlrDeflection, els.hlrAngularDeflection]) {
    control.addEventListener("change", rebuildHlrLinework);
  }
  els.viewButtons.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "button[data-view]",
    );
    if (!button) return;
    state.view = button.dataset.view as ViewId;
    activateButtons(els.viewButtons, "view", state.view);
    if (state.view !== "camera") moveCameraToView(state.view);
    schedulePrepare(state.view);
  });
  els.outputButtons.addEventListener("click", (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>(
      "button[data-output]",
    );
    if (!button) return;
    state.output = button.dataset.output as OutputId;
    activateButtons(els.outputButtons, "output", state.output);
    if (!state.nativeGeometry && !state.scene) {
      schedulePrepare("output");
    } else {
      redrawCurrentOutput();
    }
  });

  // Curve fitting (C0) controls: reuse BOTH cached mesh_collection AND cached hlr_projection.
  els.lineMode.addEventListener("change", () => {
    currentCurveSettings();
    if (state.root && usesNativeC0Path()) schedulePrepare("curves");
  });
  els.arcTolerance.addEventListener("input", () => {
    window.clearTimeout(state.arcTolTimer);
    state.arcTolTimer = window.setTimeout(() => {
      if (state.root && usesNativeC0Path()) schedulePrepare("curves");
    }, 150);
  });
  els.arcTolerance.addEventListener("change", () => {
    window.clearTimeout(state.arcTolTimer);
    if (state.root && usesNativeC0Path()) schedulePrepare("curves");
  });

  // Geometry/shading controls: reuse cached mesh_collection + hlr_projection.
  for (const control of [
    els.shading,
    els.sourceColors,
    els.fuseSurfaces,
    els.layerCoplanar,
    els.fallback,
    els.doubleSided,
  ]) {
    control.addEventListener("change", handleStyleRecompute);
  }
  for (const control of [els.bands, els.ambient, els.key, els.rim]) {
    control.addEventListener("input", handleStyleRecompute);
    control.addEventListener("change", handleStyleRecompute);
  }

  // Pure display controls: instant <1 ms local redraw with ZERO worker call!
  for (const control of [els.background, els.transparent, els.outlineColor, els.outlineWidth]) {
    control.addEventListener("input", redrawCurrentOutput);
    control.addEventListener("change", redrawCurrentOutput);
  }

  els.hlrOutline.addEventListener("change", () => {
    state.showHlrOutline = els.hlrOutline.checked;
    schedulePrepare("linework");
  });
  els.hlrDetail.addEventListener("change", () => {
    state.showHlrDetail = els.hlrDetail.checked;
    schedulePrepare("linework");
  });
  els.ambientOcclusion.addEventListener("change", () => {
    syncAoControls();
    schedulePrepare("ambient occlusion");
  });
  wireClippingControls(els, () => schedulePrepare("clipping"), cancelAmbientOcclusion);
  for (const control of [els.aoRadius, els.aoSamples]) {
    control.addEventListener("change", () => {
      state.ambientOcclusion = null;
      state.ambientOcclusionKey = "";
      schedulePrepare("ambient occlusion");
    });
  }
  for (const control of [els.aoStrength, els.aoBands]) {
    control.addEventListener("input", redrawCurrentOutput);
    control.addEventListener("change", redrawCurrentOutput);
  }

  for (const control of [els.fastCrease, els.fastSeamAngle, els.fastSeamDepth]) {
    control.addEventListener("input", handleFastLineworkChange);
    control.addEventListener("change", handleFastLineworkChange);
  }
  els.fastCoplanarSeams.addEventListener("change", handleFastLineworkChange);

  els.downloadSvg.addEventListener("click", () =>
    downloadBlob(
      `${sanitizeFileStem(state.model?.name)}-${state.view}.svg`,
      exportSvgString(),
      "image/svg+xml",
    ),
  );
  els.downloadStyle.addEventListener("click", () =>
    downloadBlob(
      `${sanitizeFileStem(state.model?.name)}.illustration-style.json`,
      styleJson(),
      "application/json",
    ),
  );
  window.addEventListener("beforeunload", () => {
    state.worker?.terminate();
    if (state.workerUrl) URL.revokeObjectURL(state.workerUrl);
    for (const url of state.uploadedUrls) URL.revokeObjectURL(url);
    cancelAmbientOcclusion();
    window.clearTimeout(state.arcTolTimer);
    state.panelManager?.destroy();
  });
}

async function loadModels(): Promise<DemoModel[]> {
  if (window.GeometerIllustrationEmbedded) return window.GeometerIllustrationEmbedded.models;
  const response = await fetch("/tests/fixtures/embedded_models_manifest.json");
  if (!response.ok) throw new Error(`Model manifest fetch failed: ${response.status}`);
  const models = (await response.json()) as DemoModel[];
  const modelByName = new Map(models.map((model) => [model.name, model]));
  const selected = DEMO_MODEL_ORDER.map((name) => modelByName.get(name)).filter(
    (model): model is DemoModel => model !== undefined,
  );
  return selected.length > 0 ? selected : models.filter((model) => Boolean(model.glb)).slice(0, 5);
}

async function init(): Promise<void> {
  currentCurveSettings();
  syncFastLineworkOutputs();
  syncAoControls();
  wireEvents();
  resize();
  renderLoop();
  setBusy("Loading bundled models...");
  state.models = await loadModels();
  if (state.models.length === 0) throw new Error("No bundled mesh fixtures are available.");
  for (const model of state.models) appendModel(model);
  await selectModel(state.models[0] as DemoModel);
}

init().catch(showError);
