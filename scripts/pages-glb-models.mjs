// @ts-check

import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Curated real 3D CAD models from Geometer's committed STEP->GLB fixtures.
 * Each GLB is parsed directly from its glTF 2.0 JSON + BIN chunks (zero npm deps)
 * and packed into a static `window.GEOMETER_DEMO_MODELS` script so interactive
 * algorithm labs work 100% offline over both HTTPS and `file://` without CORS.
 */
export const CURATED_GLB_MODELS = [
  {
    key: "ftsh",
    label: "Samtec FTSH-105 Header (Real STEP/GLB)",
    file: "FTSH-105-01-X-DV-K-A.glb",
  },
  {
    key: "cap",
    label: "SMT Aluminum Capacitor (Real STEP/GLB)",
    file: "Cap_SMT_Aluminum_F.glb",
    upright: "z-is-up",
  },
  {
    key: "msop8",
    label: "MSOP-8 Gull-Wing IC (Real STEP/GLB)",
    file: "MSOP8.glb",
  },
  {
    key: "sot23",
    label: "SOT-23 Package Fixture (Real STEP/GLB)",
    file: "SOT-23.glb",
  },
];

export async function buildDemoModelsScript(repositoryRoot) {
  const glbDir = join(repositoryRoot, "tests", "fixtures", "glb", "embedded_models");
  const models = {};
  const summary = [];

  for (const spec of CURATED_GLB_MODELS) {
    const filePath = join(glbDir, spec.file);
    const bytes = await readFile(filePath);
    const parsed = parseGlbMesh(bytes, spec);
    models[spec.key] = parsed;
    summary.push({
      key: spec.key,
      file: spec.file,
      label: spec.label,
      vertices: parsed.v.length / 3,
      triangles: parsed.t.length / 3,
      faces: parsed.faceCount,
      materials: parsed.pal.length,
    });
  }

  const script = `/* Generated from Geometer committed STEP->GLB fixtures by build-pages-site.mjs */\nwindow.GEOMETER_DEMO_MODELS = ${JSON.stringify(models)};\n`;
  return { script, summary };
}

function parseGlbMesh(buffer, spec) {
  const magic = buffer.readUInt32LE(0);
  if (magic !== 0x46546c67) {
    throw new Error(`${spec.file}: invalid GLB magic header.`);
  }
  const jsonLength = buffer.readUInt32LE(12);
  const jsonType = buffer.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) {
    throw new Error(`${spec.file}: missing glTF JSON chunk.`);
  }
  const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString("utf8"));
  const binHeaderOffset = 20 + jsonLength;
  const binLength = buffer.readUInt32LE(binHeaderOffset);
  const binType = buffer.readUInt32LE(binHeaderOffset + 4);
  if (binType !== 0x004e4942) {
    throw new Error(`${spec.file}: missing glTF BIN chunk.`);
  }
  const bin = buffer.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLength);

  // Build sRGB material palette from glTF linear baseColorFactor.
  const materials = (gltf.materials ?? []).map((material) => {
    const factor = material.pbrMetallicRoughness?.baseColorFactor ?? [0.65, 0.7, 0.76, 1.0];
    const srgb = [linearToSrgb(factor[0]), linearToSrgb(factor[1]), linearToSrgb(factor[2])];
    // Lift pitch-black epoxy slightly so toon bands remain legible on dark canvas.
    const luma = 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
    if (luma < 0.14) {
      return [
        round3(Math.max(srgb[0], 0.2)),
        round3(Math.max(srgb[1], 0.22)),
        round3(Math.max(srgb[2], 0.25)),
      ];
    }
    return [round3(srgb[0]), round3(srgb[1]), round3(srgb[2])];
  });
  if (materials.length === 0) {
    materials.push([0.62, 0.7, 0.78]);
  }

  const rawPositions = [];
  const rawNormals = [];
  const triIndices = [];
  const triMaterials = [];
  const triFaces = [];
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let faceId = 0;

  for (const mesh of gltf.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      faceId += 1;
      const posAccessor = gltf.accessors[primitive.attributes.POSITION];
      const normAccessor =
        primitive.attributes.NORMAL !== undefined
          ? gltf.accessors[primitive.attributes.NORMAL]
          : null;
      const baseVertex = rawPositions.length / 3;
      const positions = readFloatAccessor(gltf, bin, posAccessor, 3);
      const normals = normAccessor ? readFloatAccessor(gltf, bin, normAccessor, 3) : null;

      for (let i = 0; i < posAccessor.count; i += 1) {
        const gx = positions[i * 3];
        const gy = positions[i * 3 + 1];
        const gz = positions[i * 3 + 2];
        // Most glTF STEP exports are Y-up -> rotate to Z-up (gx, -gz, gy); Cap_SMT_Aluminum_F is already Z-up.
        const x = gx;
        const y = spec.upright === "z-is-up" ? gy : -gz;
        const z = spec.upright === "z-is-up" ? gz : gy;
        rawPositions.push(x, y, z);
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (z < minZ) minZ = z;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (z > maxZ) maxZ = z;

        if (normals) {
          const gnx = normals[i * 3];
          const gny = normals[i * 3 + 1];
          const gnz = normals[i * 3 + 2];
          const nx = gnx;
          const ny = spec.upright === "z-is-up" ? gny : -gnz;
          const nz = spec.upright === "z-is-up" ? gnz : gny;
          const len = Math.hypot(nx, ny, nz) || 1;
          rawNormals.push(round3(nx / len), round3(ny / len), round3(nz / len));
        } else {
          rawNormals.push(0, 0, 1);
        }
      }

      const matIndex =
        primitive.material !== undefined && primitive.material < materials.length
          ? primitive.material
          : 0;

      if (primitive.indices !== undefined) {
        const idxAccessor = gltf.accessors[primitive.indices];
        const indices = readIndexAccessor(gltf, bin, idxAccessor);
        for (let i = 0; i + 2 < indices.length; i += 3) {
          triIndices.push(
            baseVertex + indices[i],
            baseVertex + indices[i + 1],
            baseVertex + indices[i + 2],
          );
          triMaterials.push(matIndex);
          triFaces.push(faceId);
        }
      } else {
        for (let i = 0; i + 2 < posAccessor.count; i += 3) {
          triIndices.push(baseVertex + i, baseVertex + i + 1, baseVertex + i + 2);
          triMaterials.push(matIndex);
          triFaces.push(faceId);
        }
      }
    }
  }

  // Center at origin and normalize max half-extent to 1.25 units.
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const halfSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-9) * 0.5;
  const scale = 1.25 / halfSpan;
  const positions = new Array(rawPositions.length);
  for (let i = 0; i < rawPositions.length; i += 3) {
    positions[i] = round4((rawPositions[i] - cx) * scale);
    positions[i + 1] = round4((rawPositions[i + 1] - cy) * scale);
    positions[i + 2] = round4((rawPositions[i + 2] - cz) * scale);
  }

  return {
    label: spec.label,
    source: spec.file,
    faceCount: faceId,
    pal: materials,
    v: positions,
    n: rawNormals,
    t: triIndices,
    m: triMaterials,
    f: triFaces,
  };
}

function readFloatAccessor(gltf, bin, accessor, components) {
  const view = gltf.bufferViews[accessor.bufferView];
  const stride = view.byteStride ?? components * 4;
  const baseOffset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const out = new Float32Array(accessor.count * components);
  for (let i = 0; i < accessor.count; i += 1) {
    const offset = baseOffset + i * stride;
    for (let c = 0; c < components; c += 1) {
      out[i * components + c] = bin.readFloatLE(offset + c * 4);
    }
  }
  return out;
}

function readIndexAccessor(gltf, bin, accessor) {
  const view = gltf.bufferViews[accessor.bufferView];
  const baseOffset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const count = accessor.count;
  const out = new Uint32Array(count);
  if (accessor.componentType === 5123) {
    const stride = view.byteStride ?? 2;
    for (let i = 0; i < count; i += 1) out[i] = bin.readUInt16LE(baseOffset + i * stride);
  } else if (accessor.componentType === 5125) {
    const stride = view.byteStride ?? 4;
    for (let i = 0; i < count; i += 1) out[i] = bin.readUInt32LE(baseOffset + i * stride);
  } else if (accessor.componentType === 5121) {
    const stride = view.byteStride ?? 1;
    for (let i = 0; i < count; i += 1) out[i] = bin.readUInt8(baseOffset + i * stride);
  } else {
    throw new Error(`Unsupported glTF index componentType ${accessor.componentType}`);
  }
  return out;
}

function linearToSrgb(value) {
  const v = Math.min(1, Math.max(0, value));
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function round4(value) {
  return Math.round(value * 10000) / 10000;
}
