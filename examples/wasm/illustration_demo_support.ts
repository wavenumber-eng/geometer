import type { MeshIllustrationGeometryC0 } from "@wavenumber/geometer";
import type { Rgb, Vec3 } from "@wavenumber/geometer/mesh-illustration";
import type * as THREE from "three";

export interface DemoModel {
  name: string;
  step: string;
  glb: string;
  stepBytes: number;
  glbBytes: number;
  cacheKey?: string;
  local?: boolean;
  glbBuffer?: ArrayBuffer;
  glbMeshKey?: string;
  stepBuffer?: ArrayBuffer;
}

export interface HlrProjection {
  views?: Array<{
    id?: string;
    modes?: {
      outline?: { segments?: Array<[number, number, number, number]> };
      detail?: { segments?: Array<[number, number, number, number]> };
    };
  }>;
}

export interface IllustrationWorkerTimings {
  moduleMs?: number;
  glbMs?: number;
  tessellateMs?: number;
  hlrMs?: number;
  illustrationMs?: number;
  totalMs?: number;
  meshCached?: boolean;
  hlrCached?: boolean;
}

export interface IllustrationWorkerResponse {
  id: number;
  ok: boolean;
  operation?: "step-to-glb" | "mesh-shadow" | "model-illustration";
  glbBuffer?: ArrayBuffer;
  projection?: HlrProjection;
  illustration?: {
    metadata: unknown;
    geometry: MeshIllustrationGeometryC0;
    sourceTriangles?: number;
  };
  error?: string;
  timings?: IllustrationWorkerTimings;
}

export interface EmbeddedDemoData {
  models: DemoModel[];
  workerSource: string;
}

declare global {
  interface Window {
    GeometerIllustrationEmbedded?: EmbeddedDemoData;
  }
}

export type ViewId = "top" | "front" | "right" | "iso" | "camera";
export type OutputId = "svg" | "canvas";
export type MeshQualityId = "draft" | "balanced" | "fine" | "extra-fine" | "custom";
export type ClipMode = "off" | "x" | "y" | "z" | "view";
export type ClipSide = "positive" | "negative";
export type LineMode = "lines" | "arcs" | "curves";

export interface CurveSettings {
  lineMode: LineMode;
  arcToleranceMm: number;
}

export interface IllustrationClipping {
  planes: Array<{
    normal: [number, number, number];
    distance_mm: number;
    tolerance_mm?: number;
  }>;
  cap_policy: "none";
}

export interface MeshSettings {
  linearDeflectionMm: number;
  angularDeflectionDegrees: number;
  hlrDeflectionCoefficient: number;
  hlrAngularDeflectionDegrees: number;
}

export interface CameraViewState {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  up: THREE.Vector3;
  target: THREE.Vector3;
  zoom: number;
  halfHeight: number;
}

export const MESH_QUALITY_PRESETS: Readonly<
  Record<Exclude<MeshQualityId, "custom">, MeshSettings>
> = {
  draft: {
    linearDeflectionMm: 0.25,
    angularDeflectionDegrees: 40,
    hlrDeflectionCoefficient: 0.008,
    hlrAngularDeflectionDegrees: 40,
  },
  balanced: {
    linearDeflectionMm: 0.1,
    angularDeflectionDegrees: 28.65,
    hlrDeflectionCoefficient: 0.004,
    hlrAngularDeflectionDegrees: 28.65,
  },
  fine: {
    linearDeflectionMm: 0.03,
    angularDeflectionDegrees: 15,
    hlrDeflectionCoefficient: 0.002,
    hlrAngularDeflectionDegrees: 15,
  },
  "extra-fine": {
    linearDeflectionMm: 0.01,
    angularDeflectionDegrees: 8,
    hlrDeflectionCoefficient: 0.001,
    hlrAngularDeflectionDegrees: 8,
  },
};

export const DEMO_MODEL_ORDER = [
  "SOT-23.STEP",
  "SOIC-8-W.step",
  "sot223.stp",
  "Cap_SMT_Aluminum_F.STEP",
  "BGA90-8X13mm.step",
] as const;

export function formatBytes(value: number): string {
  return value >= 1024 * 1024
    ? `${(value / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.max(1, Math.round(value / 1024))} KB`;
}

export function formatDecimal(value: number, maxDecimals: number): string {
  return String(Number(value.toFixed(maxDecimals)));
}

export function formatMs(value: number): string {
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.max(1, Math.round(value))} ms`;
}

export function colorFromHex(value: string): Rgb {
  const normalized = value.replace(/^#/u, "");
  const numeric = Number.parseInt(normalized, 16);
  return [((numeric >> 16) & 255) / 255, ((numeric >> 8) & 255) / 255, (numeric & 255) / 255];
}

export function surfaceMeshKey(settings: MeshSettings): string {
  const angularRadians = (settings.angularDeflectionDegrees * Math.PI) / 180;
  return `${settings.linearDeflectionMm.toPrecision(12)}|${angularRadians.toPrecision(12)}`;
}

export const DEFAULT_SURFACE_MESH_KEY = surfaceMeshKey(MESH_QUALITY_PRESETS.balanced);

export function normalizeTuple(value: Vec3): Vec3 {
  const length = Math.hypot(value[0], value[1], value[2]) || 1;
  return [value[0] / length, value[1] / length, value[2] / length];
}

export function assetUrl(path: string): string {
  if (path.startsWith("data:") || path.startsWith("blob:")) return path;
  return `/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function fetchArrayBuffer(path: string): Promise<ArrayBuffer> {
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`Asset fetch failed (${response.status}): ${path}`);
  return response.arrayBuffer();
}

export function downloadBlob(name: string, content: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function sanitizeFileStem(name: string | undefined): string {
  return (name ?? "model")
    .replace(/\.(?:step|stp|glb|gltf)$/iu, "")
    .replace(/[^a-z0-9._-]+/giu, "-");
}
