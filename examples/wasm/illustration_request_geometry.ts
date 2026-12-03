import type {
  MeshIllustrationInput,
  MeshIllustrationMaterial,
  MeshIllustrationMesh,
  MeshIllustrationView,
} from "@wavenumber/geometer/mesh-illustration";
import * as THREE from "three";
import {
  type ClipMode,
  type ClipSide,
  type IllustrationClipping,
  normalizeTuple,
  type ViewId,
} from "./illustration_demo_support.js";
import type { FixedViewFrame } from "./illustration_geometry_renderers.js";

export interface ModelBoundingSphereMm {
  centerMm: readonly [number, number, number];
  radiusMm: number;
}

interface ClippingElements {
  clipMode: HTMLSelectElement;
  clipSide: HTMLSelectElement;
  clipPosition: HTMLInputElement;
  clipPositionValue: HTMLOutputElement;
  ambientOcclusion: HTMLInputElement;
}

export function currentClipping(
  root: THREE.Object3D,
  view: MeshIllustrationView,
  elements: ClippingElements,
): IllustrationClipping | undefined {
  const mode = elements.clipMode.value as ClipMode;
  const active = mode !== "off";
  elements.clipSide.disabled = !active;
  elements.clipPosition.disabled = !active;
  elements.ambientOcclusion.disabled = active;
  if (!active) {
    elements.clipPositionValue.value = "Off";
    return undefined;
  }
  const basis: readonly [number, number, number] =
    mode === "x"
      ? [1, 0, 0]
      : mode === "y"
        ? [0, 1, 0]
        : mode === "z"
          ? [0, 0, 1]
          : normalizeTuple(view.direction);
  const sign = (elements.clipSide.value as ClipSide) === "positive" ? 1 : -1;
  const normal: [number, number, number] = [basis[0] * sign, basis[1] * sign, basis[2] * sign];
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const distances: number[] = [];
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z])
        distances.push((normal[0] * x + normal[1] * y + normal[2] * z) * 1000);
  const minimum = Math.min(...distances);
  const maximum = Math.max(...distances);
  const fraction = Number.parseFloat(elements.clipPosition.value) / 100;
  const centeredDistanceMm = minimum + (maximum - minimum) * fraction;
  // fitCamera centers root by subtracting center (so root.position = -center in metres).
  // mesh_illustration_geometry.c0 and mesh_hlr_projection.b0 operate in the uncentered mesh frame,
  // where p_mesh = p_centered + center_mm, so dot(n, p_mesh) >= d_centered + dot(n, center_mm).
  const centerOffsetMm =
    (normal[0] * -root.position.x + normal[1] * -root.position.y + normal[2] * -root.position.z) *
    1000;
  const distanceMm = centeredDistanceMm + centerOffsetMm;
  elements.clipPositionValue.value = `${centeredDistanceMm.toFixed(2)} mm`;
  return {
    planes: [{ normal, distance_mm: distanceMm, tolerance_mm: 1e-6 }],
    cap_policy: "none",
  };
}

export function wireClippingControls(
  elements: ClippingElements,
  render: () => void,
  cancelAmbientOcclusion: () => void,
): void {
  elements.clipMode.addEventListener("change", () => {
    if (elements.clipMode.value !== "off" && elements.ambientOcclusion.checked) {
      elements.ambientOcclusion.checked = false;
      cancelAmbientOcclusion();
    }
    render();
  });
  elements.clipSide.addEventListener("change", render);
  elements.clipPosition.addEventListener("input", render);
}

export function currentModelTransform(root: THREE.Object3D): number[] {
  root.updateMatrixWorld(true);
  const value = root.matrixWorld.elements;
  const at = (index: number): number => value[index] ?? (index % 5 === 0 ? 1 : 0);
  // Three stores column-major matrices; Geometer's HLR option is row-major.
  return [
    at(0),
    at(4),
    at(8),
    at(12) * 1000,
    at(1),
    at(5),
    at(9),
    at(13) * 1000,
    at(2),
    at(6),
    at(10),
    at(14) * 1000,
    at(3),
    at(7),
    at(11),
    at(15),
  ];
}

export function namedView(view: Exclude<ViewId, "camera">): MeshIllustrationView {
  if (view === "top") return { direction: [0, 1, 0], up: [0, 0, -1] };
  if (view === "front") return { direction: [0, 0, 1], up: [0, 1, 0] };
  if (view === "right") return { direction: [1, 0, 0], up: [0, 1, 0] };
  return { direction: normalizeTuple([1, 1, 1]), up: [0, 1, 0] };
}

function materialColor(material: THREE.Material): MeshIllustrationMaterial {
  const candidate = material as THREE.Material & { color?: THREE.Color; opacity?: number };
  const color = candidate.color ?? new THREE.Color(0xb8bdc7);
  const toSrgb = (value: number): number =>
    value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return {
    ...(material.name ? { name: material.name } : {}),
    color: [toSrgb(color.r), toSrgb(color.g), toSrgb(color.b)],
    opacity: Number.isFinite(candidate.opacity) ? candidate.opacity : 1,
  };
}

export function meshInput(root: THREE.Object3D): MeshIllustrationInput {
  const meshes: MeshIllustrationMesh[] = [];
  root.updateMatrixWorld(true);
  let meshIndex = 0;
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.visible) return;
    const position = node.geometry.getAttribute("position");
    if (!position || position.itemSize < 3) return;
    const positions = new Float32Array(position.count * 3);
    for (let index = 0; index < position.count; index += 1) {
      positions[index * 3] = position.getX(index);
      positions[index * 3 + 1] = position.getY(index);
      positions[index * 3 + 2] = position.getZ(index);
    }
    const sourceNormal = node.geometry.getAttribute("normal");
    let normals: Float32Array | undefined;
    if (sourceNormal && sourceNormal.itemSize >= 3 && sourceNormal.count === position.count) {
      normals = new Float32Array(sourceNormal.count * 3);
      for (let index = 0; index < sourceNormal.count; index += 1) {
        normals[index * 3] = sourceNormal.getX(index);
        normals[index * 3 + 1] = sourceNormal.getY(index);
        normals[index * 3 + 2] = sourceNormal.getZ(index);
      }
    }
    const sourceIndex = node.geometry.getIndex();
    let indices: Uint32Array | undefined;
    if (sourceIndex) {
      indices = new Uint32Array(sourceIndex.count);
      for (let index = 0; index < sourceIndex.count; index += 1) {
        indices[index] = sourceIndex.getX(index);
      }
    }
    const triangleCount = (indices?.length ?? positions.length / 3) / 3;
    const triangleMaterialIndices = new Uint32Array(triangleCount);
    for (const group of node.geometry.groups) {
      const firstTriangle = Math.floor(group.start / 3);
      const lastTriangle = Math.min(triangleCount, Math.ceil((group.start + group.count) / 3));
      for (let index = firstTriangle; index < lastTriangle; index += 1) {
        triangleMaterialIndices[index] = group.materialIndex ?? 0;
      }
    }
    const materialSlots = Array.isArray(node.material) ? node.material : [node.material];
    meshes.push({
      id: `${node.name || "mesh"}-${meshIndex++}`,
      positions,
      ...(normals ? { normals } : {}),
      ...(indices ? { indices } : {}),
      matrix: node.matrixWorld.elements.slice(),
      materials: materialSlots.map(materialColor),
      triangleMaterialIndices,
      doubleSided: materialSlots.some((material) => material.side === THREE.DoubleSide),
    });
  });
  if (meshes.length === 0) throw new Error("The loaded model contains no triangle meshes.");
  return { meshes };
}

export function applyPreviewLambertMaterials(root: THREE.Object3D): void {
  const toLambert = (material: THREE.Material): THREE.MeshLambertMaterial => {
    const source = material as THREE.MeshStandardMaterial;
    const lambert = new THREE.MeshLambertMaterial({
      name: source.name || "",
      color: source.color?.clone() ?? new THREE.Color(0xd8d8d8),
      map: source.map ?? null,
      alphaMap: source.alphaMap ?? null,
      aoMap: source.aoMap ?? null,
      lightMap: source.lightMap ?? null,
      vertexColors: Boolean(source.vertexColors),
      opacity: Number.isFinite(source.opacity) ? source.opacity : 1,
      transparent: Boolean(source.transparent),
      alphaTest: Number.isFinite(source.alphaTest) ? source.alphaTest : 0,
      side: source.side,
      depthTest: source.depthTest !== false,
      depthWrite: source.depthWrite !== false,
      emissive: source.emissive?.clone() ?? new THREE.Color(0x000000),
      emissiveMap: source.emissiveMap ?? null,
    });
    return lambert;
  };
  const replaced = new Set<THREE.Material>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !node.material) return;
    if (Array.isArray(node.material)) {
      const next = node.material.map((slot) => {
        replaced.add(slot);
        return toLambert(slot);
      });
      node.material = next;
    } else {
      replaced.add(node.material);
      node.material = toLambert(node.material);
    }
  });
  for (const oldMaterial of replaced) oldMaterial.dispose();
}

export function computePreviewFitBounds(
  root: THREE.Object3D,
  viewportWidth: number,
  viewportHeight: number,
): { radius: number; halfHeight: number; sphereMm: ModelBoundingSphereMm } {
  root.updateMatrixWorld(true);
  let bounds = new THREE.Box3().setFromObject(root);
  const center = bounds.getCenter(new THREE.Vector3());
  const uncenteredCenter = center.clone().sub(root.position);
  root.position.sub(center);
  root.updateMatrixWorld(true);
  bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, Math.max(size.x, size.y, size.z) * 0.5, 0.001);
  const aspect = Math.max(viewportWidth, 1) / Math.max(viewportHeight, 1);
  const halfHeight = (radius * 1.35) / Math.min(1, aspect);
  return {
    radius,
    halfHeight,
    sphereMm: {
      centerMm: [uncenteredCenter.x * 1000, uncenteredCenter.y * 1000, uncenteredCenter.z * 1000],
      radiusMm: Math.max(radius * 1000, 1e-3),
    },
  };
}

function dot3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize3(value: readonly number[]): [number, number, number] | null {
  if (value.length < 3) return null;
  const x = value[0] ?? 0;
  const y = value[1] ?? 0;
  const z = value[2] ?? 0;
  const length = Math.hypot(x, y, z);
  if (!Number.isFinite(length) || length <= 1e-15) return null;
  return [x / length, y / length, z / length];
}

export function projectModelSphereFrame(
  sphereMm: ModelBoundingSphereMm | null,
  view: { direction: readonly number[]; up: readonly number[]; mirror_x?: boolean } | null,
  marginScale = 1.1,
): FixedViewFrame | undefined {
  if (!sphereMm || !view || !(sphereMm.radiusMm > 0)) return undefined;
  const direction = normalize3(view.direction);
  const requestedUp = normalize3(view.up);
  if (!direction || !requestedUp) return undefined;
  const right = normalize3(cross3(requestedUp, direction));
  if (!right) return undefined;
  const orthoUp = normalize3(cross3(direction, right));
  if (!orthoUp) return undefined;
  const mirror = view.mirror_x === true ? -1 : 1;
  return {
    centerX: mirror * dot3(sphereMm.centerMm, right),
    centerY: dot3(sphereMm.centerMm, orthoUp),
    halfSpan: Math.max(sphereMm.radiusMm * marginScale, 1e-3),
  };
}

export function canvasHasContent(canvas: HTMLCanvasElement): boolean {
  const sample = document.createElement("canvas");
  sample.width = 16;
  sample.height = 16;
  const context = sample.getContext("2d", { willReadFrequently: true });
  if (!context) return false;
  context.drawImage(canvas, 0, 0, 16, 16);
  const pixels = context.getImageData(0, 0, 16, 16).data;
  let first: string | null = null;
  for (let index = 0; index < pixels.length; index += 4) {
    const current = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]},${pixels[index + 3]}`;
    if (first === null) first = current;
    else if (current !== first) return true;
  }
  return false;
}
