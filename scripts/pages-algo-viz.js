/*
 * Self-contained offline 3D -> 2D interactive visualizer for Geometer's core algorithms:
 *   1. Fast Mesh Shadow Outline (per-face directed-edge cancellation + projected outer/hole contour)
 *   2. Fast Vector HLR (boundary/crease/silhouette classification + 2D triangle clipping + 1D depth splitting)
 *   3. Toon Shading & Technical Illustration (half-space clipping + linear-sRGB toon + painter order + coplanar fusion)
 *
 * Zero external dependencies. Runs purely on Canvas 2D for rock-solid offline & headless rendering.
 */
(() => {
  "use strict";

  const DEG = Math.PI / 180;

  // ---------- Vector & Color Math (matching Geometer C++ implementations) ----------
  const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vCross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const vLen = (a) => Math.hypot(a[0], a[1], a[2]);
  const vNorm = (a) => {
    const l = vLen(a);
    return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
  };
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  // Exact sRGB <-> linear transfer from src/cpp/lib/mesh_illustration_style.cpp
  const srgbToLinear = (v) => {
    const c = clamp(v);
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const linearToSrgb = (v) => {
    const c = clamp(v);
    return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
  };
  function shadeTriangle(baseColor, geometricNormal, smoothNormal, viewDir, lightDir, opts) {
    if (opts.shading === "unlit") {
      return rgbCss(baseColor, 1, 0, 0);
    }
    const normal = opts.shading === "flat" ? geometricNormal : smoothNormal;
    const ndl = Math.max(0, vDot(normal, lightDir));
    let intensity = clamp(opts.ambient + opts.keyIntensity * ndl);
    if (opts.shading === "toon" || opts.shading === "banded") {
      const bands = clamp(Math.round(opts.bands), 2, 32);
      intensity = Math.round(intensity * (bands - 1)) / (bands - 1);
    }
    const isToon = opts.shading === "toon";
    const rim = isToon
      ? clamp(opts.rimAmount) * clamp((1 - Math.abs(vDot(normal, viewDir)) - 0.45) / 0.55)
      : 0;
    return rgbCss(baseColor, intensity, rim, isToon ? 0.012 : 0);
  }
  function rgbCss(color, intensity, rim, lift) {
    const out = [0, 0, 0];
    for (let i = 0; i < 3; i += 1) {
      const lit = srgbToLinear(color[i]) * Math.max(0, intensity) + clamp(lift, 0, 0.08);
      const withRim = lit + (1 - lit) * clamp(rim);
      out[i] = Math.round(clamp(linearToSrgb(withRim)) * 255);
    }
    return `rgb(${out[0]},${out[1]},${out[2]})`;
  }

  // ---------- Procedural CAD Mesh Builders (watertight indexed meshes with source_face IDs) ----------
  function MeshBuilder() {
    this.vertices = [];
    this.triangles = [];
    this.nextFace = 1;
  }
  MeshBuilder.prototype.addVert = function addVert(x, y, z) {
    const idx = this.vertices.length;
    this.vertices.push([x, y, z]);
    return idx;
  };
  MeshBuilder.prototype.addQuad = function addQuad(a, b, c, d, color, faceId, vn) {
    if (vn) {
      this.triangles.push({ v: [a, b, c], color, face: faceId, vn: [vn[0], vn[1], vn[2]] });
      this.triangles.push({ v: [a, c, d], color, face: faceId, vn: [vn[0], vn[2], vn[3]] });
    } else {
      this.triangles.push({ v: [a, b, c], color, face: faceId });
      this.triangles.push({ v: [a, c, d], color, face: faceId });
    }
  };
  MeshBuilder.prototype.addBox = function addBox(x0, y0, z0, x1, y1, z1, color) {
    const v = [
      this.addVert(x0, y0, z0),
      this.addVert(x1, y0, z0),
      this.addVert(x1, y1, z0),
      this.addVert(x0, y1, z0),
      this.addVert(x0, y0, z1),
      this.addVert(x1, y0, z1),
      this.addVert(x1, y1, z1),
      this.addVert(x0, y1, z1),
    ];
    this.addQuad(v[0], v[3], v[2], v[1], color, this.nextFace++); // -Z
    this.addQuad(v[4], v[5], v[6], v[7], color, this.nextFace++); // +Z
    this.addQuad(v[0], v[1], v[5], v[4], color, this.nextFace++); // -Y
    this.addQuad(v[2], v[3], v[7], v[6], color, this.nextFace++); // +Y
    this.addQuad(v[0], v[4], v[7], v[3], color, this.nextFace++); // -X
    this.addQuad(v[1], v[2], v[6], v[5], color, this.nextFace++); // +X
  };
  MeshBuilder.prototype.addCylinder = function addCylinder(cx, cy, z0, z1, r, segments, color, axis = "z") {
    const bot = [];
    const top = [];
    const mapPt = (u, w, h) => {
      if (axis === "z") return [cx + u, cy + w, h];
      if (axis === "y") return [cx + u, h, cy + w];
      return [h, cx + u, cy + w];
    };
    const mapDir = (u, w) => {
      if (axis === "z") return vNorm([u, w, 0]);
      if (axis === "y") return vNorm([u, 0, w]);
      return vNorm([0, u, w]);
    };
    const radialNormals = [];
    for (let i = 0; i < segments; i += 1) {
      const ang = (i / segments) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const u = ca * r;
      const w = sa * r;
      const p0 = mapPt(u, w, z0);
      const p1 = mapPt(u, w, z1);
      bot.push(this.addVert(p0[0], p0[1], p0[2]));
      top.push(this.addVert(p1[0], p1[1], p1[2]));
      radialNormals.push(mapDir(ca, sa));
    }
    const cBot = this.addVert(...mapPt(0, 0, z0));
    const cTop = this.addVert(...mapPt(0, 0, z1));
    const sideFace = this.nextFace++;
    const botFace = this.nextFace++;
    const topFace = this.nextFace++;
    for (let i = 0; i < segments; i += 1) {
      const j = (i + 1) % segments;
      const ni = radialNormals[i];
      const nj = radialNormals[j];
      this.addQuad(bot[i], bot[j], top[j], top[i], color, sideFace, [ni, nj, nj, ni]);
      this.triangles.push({ v: [cBot, bot[j], bot[i]], color, face: botFace });
      this.triangles.push({ v: [cTop, top[i], top[j]], color, face: topFace });
    }
  };
  // Extruded rectangular plate with a circular through-bore (for interior hole shadow outline!)
  MeshBuilder.prototype.addPlateWithHole = function addPlateWithHole(x0, x1, y0, y1, z0, z1, hx, hy, hr, segments, color) {
    const outerBot = [];
    const outerTop = [];
    const innerBot = [];
    const innerTop = [];
    // Ray-cast from hole center to outer rectangle perimeter at matching angles for watertight radial triangulation.
    const corners = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    const outerPts = [];
    for (let i = 0; i < segments; i += 1) {
      const ang = (i / segments) * Math.PI * 2;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      let tMin = Infinity;
      if (dx > 1e-9) tMin = Math.min(tMin, (x1 - hx) / dx);
      if (dx < -1e-9) tMin = Math.min(tMin, (x0 - hx) / dx);
      if (dy > 1e-9) tMin = Math.min(tMin, (y1 - hy) / dy);
      if (dy < -1e-9) tMin = Math.min(tMin, (y0 - hy) / dy);
      outerPts.push([hx + dx * tMin, hy + dy * tMin]);
    }
    // Snap nearest ray points to exact rectangle corners so corners stay crisp.
    for (const [cx, cy] of corners) {
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < outerPts.length; i += 1) {
        const d = Math.hypot(outerPts[i][0] - cx, outerPts[i][1] - cy);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      outerPts[best] = [cx, cy];
    }
    const boreNormals = [];
    for (let i = 0; i < segments; i += 1) {
      const ang = (i / segments) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const ix = hx + ca * hr;
      const iy = hy + sa * hr;
      outerBot.push(this.addVert(outerPts[i][0], outerPts[i][1], z0));
      outerTop.push(this.addVert(outerPts[i][0], outerPts[i][1], z1));
      innerBot.push(this.addVert(ix, iy, z0));
      innerTop.push(this.addVert(ix, iy, z1));
      boreNormals.push([-ca, -sa, 0]);
    }
    const topFace = this.nextFace++;
    const botFace = this.nextFace++;
    const boreFace = this.nextFace++;
    for (let i = 0; i < segments; i += 1) {
      const j = (i + 1) % segments;
      // Top & bottom rings
      this.addQuad(innerTop[i], outerTop[i], outerTop[j], innerTop[j], color, topFace);
      this.addQuad(outerBot[i], innerBot[i], innerBot[j], outerBot[j], color, botFace);
      // Inner cylindrical bore wall (smooth inward radial normals)
      const ni = boreNormals[i];
      const nj = boreNormals[j];
      this.addQuad(innerBot[j], innerBot[i], innerTop[i], innerTop[j], color, boreFace, [
        nj,
        ni,
        ni,
        nj,
      ]);
      // Outer side wall (split face ID by wall normal so corners are creases)
      const ox = outerPts[i][0] + outerPts[j][0];
      const oy = outerPts[i][1] + outerPts[j][1];
      let wallFace = boreFace + 1;
      if (Math.abs(oy - 2 * y0) < 1e-4) wallFace = boreFace + 1;
      else if (Math.abs(ox - 2 * x1) < 1e-4) wallFace = boreFace + 2;
      else if (Math.abs(oy - 2 * y1) < 1e-4) wallFace = boreFace + 3;
      else wallFace = boreFace + 4;
      this.addQuad(outerBot[i], outerBot[j], outerTop[j], outerTop[i], color, wallFace);
    }
    this.nextFace = boreFace + 5;
  };

  function buildBracketModel() {
    const mb = new MeshBuilder();
    const steel = [0.54, 0.66, 0.78];
    const brass = [0.85, 0.68, 0.34];
    const teal = [0.22, 0.67, 0.78];
    // Horizontal base plate with circular through-bore (watertight 2-manifold)
    mb.addPlateWithHole(-1.35, 1.35, -0.95, 0.95, -0.85, -0.5, 0.42, 0.0, 0.42, 24, steel);
    // Vertical back wall (offset 0.002 so each solid body remains a watertight 2-manifold with Bnd: 0)
    mb.addBox(-1.35, -0.95, -0.498, -0.95, 0.95, 1.05, steel);
    // Stepped cylindrical boss on vertical wall (horizontal cylinder along X)
    mb.addCylinder(0.0, 0.35, -0.948, -0.32, 0.38, 18, brass, "x");
    // Diagonal reinforcing rib / gusset (complete closed 5-face watertight wedge)
    const g0 = mb.addVert(-0.948, -0.14, -0.498);
    const g1 = mb.addVert(-0.18, -0.14, -0.498);
    const g2 = mb.addVert(-0.948, -0.14, 0.45);
    const g3 = mb.addVert(-0.948, 0.14, -0.498);
    const g4 = mb.addVert(-0.18, 0.14, -0.498);
    const g5 = mb.addVert(-0.948, 0.14, 0.45);
    const fRib1 = mb.nextFace++;
    const fRib2 = mb.nextFace++;
    const fRibSlope = mb.nextFace++;
    const fRibBottom = mb.nextFace++;
    const fRibBack = mb.nextFace++;
    mb.triangles.push({ v: [g0, g1, g2], color: teal, face: fRib1 });
    mb.triangles.push({ v: [g3, g5, g4], color: teal, face: fRib2 });
    mb.addQuad(g1, g4, g5, g2, teal, fRibSlope);
    mb.addQuad(g0, g3, g4, g1, teal, fRibBottom);
    mb.addQuad(g0, g2, g5, g3, teal, fRibBack);
    return mb;
  }

  function buildIcPackageModel() {
    const mb = new MeshBuilder();
    const epoxy = [0.24, 0.27, 0.31];
    const tin = [0.76, 0.81, 0.86];
    const cap = [0.2, 0.68, 0.85];
    const mark = [0.9, 0.72, 0.36];
    // Stepped package body (lower skirt + beveled upper cap; each sub-solid watertight)
    mb.addBox(-1.1, -0.78, -0.25, 1.1, 0.78, 0.18, epoxy);
    mb.addBox(-0.96, -0.66, 0.182, 0.96, 0.66, 0.48, epoxy);
    // Cylindrical thermal slug / lid boss on top + Pin-1 index dot
    mb.addCylinder(0.05, 0.0, 0.482, 0.62, 0.36, 20, cap, "z");
    mb.addCylinder(-0.68, 0.42, 0.482, 0.54, 0.11, 14, mark, "z");
    // 4 gull-wing leads on each side
    for (let i = 0; i < 4; i += 1) {
      const x = -0.72 + i * 0.48;
      // +Y side lead (shoulder + vertical leg + foot)
      mb.addBox(x - 0.1, 0.782, -0.04, x + 0.1, 1.02, 0.08, tin);
      mb.addBox(x - 0.1, 0.94, -0.42, x + 0.1, 1.06, -0.042, tin);
      mb.addBox(x - 0.1, 0.94, -0.48, x + 0.1, 1.24, -0.36, tin);
      // -Y side lead
      mb.addBox(x - 0.1, -1.02, -0.04, x + 0.1, -0.782, 0.08, tin);
      mb.addBox(x - 0.1, -1.06, -0.42, x + 0.1, -0.94, -0.042, tin);
      mb.addBox(x - 0.1, -1.24, -0.48, x + 0.1, -0.94, -0.36, tin);
    }
    return mb;
  }

  function buildHeaderModel() {
    const mb = new MeshBuilder();
    const housing = [0.26, 0.3, 0.36];
    const gold = [0.92, 0.75, 0.32];
    const pcb = [0.18, 0.52, 0.42];
    // PCB carrier strip with mounting bore
    mb.addPlateWithHole(-1.45, 1.45, -0.7, 0.7, -0.72, -0.48, -1.08, 0.0, 0.22, 16, pcb);
    // Shrouded header housing (offset 0.002 between sub-bodies so each solid is a closed 2-manifold)
    mb.addBox(-0.68, -0.45, -0.478, 1.12, 0.45, 0.36, housing);
    mb.addBox(-0.68, 0.32, 0.362, 1.12, 0.45, 0.68, housing);
    mb.addBox(-0.68, -0.45, 0.362, 1.12, -0.32, 0.68, housing);
    // 4 square gold posts + cylindrical solder tails
    for (let i = 0; i < 4; i += 1) {
      const x = -0.38 + i * 0.4;
      mb.addBox(x - 0.07, -0.07, -0.476, x + 0.07, 0.07, 0.96, gold);
      mb.addCylinder(x, 0.0, -0.92, -0.722, 0.06, 10, gold, "z");
    }
    return mb;
  }

  function decodeGlbPack(pack) {
    const vertices = [];
    const vertNormals = [];
    for (let i = 0; i < pack.v.length; i += 3) {
      vertices.push([pack.v[i], pack.v[i + 1], pack.v[i + 2]]);
      vertNormals.push([pack.n[i], pack.n[i + 1], pack.n[i + 2]]);
    }
    const triangles = [];
    for (let i = 0, ti = 0; i + 2 < pack.t.length; i += 3, ti += 1) {
      const a = pack.t[i];
      const b = pack.t[i + 1];
      const c = pack.t[i + 2];
      triangles.push({
        v: [a, b, c],
        color: pack.pal[pack.m[ti]] || [0.65, 0.72, 0.78],
        face: pack.f[ti],
        vn: [vertNormals[a], vertNormals[b], vertNormals[c]],
      });
    }
    return { vertices, triangles, isRealGlb: true };
  }

  const MODELS = {
    ftsh: {
      label: "Samtec FTSH-105 Header (Real STEP/GLB)",
      build: () =>
        window.GEOMETER_DEMO_MODELS?.ftsh
          ? decodeGlbPack(window.GEOMETER_DEMO_MODELS.ftsh)
          : buildHeaderModel(),
    },
    cap: {
      label: "SMT Aluminum Capacitor (Real STEP/GLB)",
      build: () =>
        window.GEOMETER_DEMO_MODELS?.cap
          ? decodeGlbPack(window.GEOMETER_DEMO_MODELS.cap)
          : buildIcPackageModel(),
    },
    msop8: {
      label: "MSOP-8 Gull-Wing IC (Real STEP/GLB)",
      build: () =>
        window.GEOMETER_DEMO_MODELS?.msop8
          ? decodeGlbPack(window.GEOMETER_DEMO_MODELS.msop8)
          : buildIcPackageModel(),
    },
    sot23: {
      label: "SOT-23 Package Fixture (Real STEP/GLB)",
      build: () =>
        window.GEOMETER_DEMO_MODELS?.sot23
          ? decodeGlbPack(window.GEOMETER_DEMO_MODELS.sot23)
          : buildIcPackageModel(),
    },
    bracket: { label: "Stepped L-Bracket w/ Bore (Analytic)", build: buildBracketModel },
  };

  // ---------- Stage 0: Half-Space Clipping (illustration_clipping.cpp) ----------
  // Retains dot(normal, p) - distance >= -tolerance, cap_policy = "none"
  function clipMeshByHalfSpace(mesh, clipNormal, clipDistance) {
    const n = vNorm(clipNormal);
    const outVerts = [];
    const outTris = [];
    const tol = 1e-6;

    function pushVert(p) {
      const idx = outVerts.length;
      outVerts.push(p);
      return idx;
    }

    for (const tri of mesh.triangles) {
      const pts = [mesh.vertices[tri.v[0]], mesh.vertices[tri.v[1]], mesh.vertices[tri.v[2]]];
      const dists = pts.map((p) => vDot(n, p) - clipDistance + tol);
      const insideCount = dists.filter((d) => d >= 0).length;
      if (insideCount === 0) continue;
      if (insideCount === 3) {
        const a = pushVert(pts[0]);
        const b = pushVert(pts[1]);
        const c = pushVert(pts[2]);
        outTris.push({ v: [a, b, c], color: tri.color, face: tri.face, vn: tri.vn, clipped: false });
        continue;
      }
      // Sutherland-Hodgman clip against the single half-space (interpolating smooth normals when present)
      const poly = [];
      const polyN = [];
      for (let i = 0; i < 3; i += 1) {
        const j = (i + 1) % 3;
        const p0 = pts[i];
        const p1 = pts[j];
        const d0 = dists[i];
        const d1 = dists[j];
        const in0 = d0 >= 0;
        const in1 = d1 >= 0;
        if (in0) {
          poly.push(p0);
          if (tri.vn) polyN.push(tri.vn[i]);
        }
        if (in0 !== in1) {
          const t = d0 / (d0 - d1);
          poly.push([
            p0[0] + t * (p1[0] - p0[0]),
            p0[1] + t * (p1[1] - p0[1]),
            p0[2] + t * (p1[2] - p0[2]),
          ]);
          if (tri.vn) {
            const n0 = tri.vn[i];
            const n1 = tri.vn[j];
            polyN.push(
              vNorm([
                n0[0] + t * (n1[0] - n0[0]),
                n0[1] + t * (n1[1] - n0[1]),
                n0[2] + t * (n1[2] - n0[2]),
              ]),
            );
          }
        }
      }
      if (poly.length >= 3) {
        const idx = poly.map((p) => pushVert(p));
        for (let k = 1; k + 1 < idx.length; k += 1) {
          const vn = tri.vn ? [polyN[0], polyN[k], polyN[k + 1]] : undefined;
          outTris.push({ v: [idx[0], idx[k], idx[k + 1]], color: tri.color, face: tri.face, vn, clipped: true });
        }
      }
    }
    return { vertices: outVerts, triangles: outTris };
  }

  // ---------- Vertex Welding & Edge Incidence (fast_hlr.cpp) ----------
  function prepareMeshTopology(rawMesh, weldTol = 1e-3) {
    const inv = 1 / weldTol;
    const map = new Map();
    const vertices = [];
    const remap = new Int32Array(rawMesh.vertices.length);
    for (let i = 0; i < rawMesh.vertices.length; i += 1) {
      const p = rawMesh.vertices[i];
      const key = `${Math.round(p[0] * inv)},${Math.round(p[1] * inv)},${Math.round(p[2] * inv)}`;
      let id = map.get(key);
      if (id === undefined) {
        id = vertices.length;
        vertices.push(p);
        map.set(key, id);
      }
      remap[i] = id;
    }

    const triangles = [];
    const edgeMap = new Map();
    for (const t of rawMesh.triangles) {
      const a = remap[t.v[0]];
      const b = remap[t.v[1]];
      const c = remap[t.v[2]];
      if (a === b || b === c || c === a) continue;
      const e1 = vSub(vertices[b], vertices[a]);
      const e2 = vSub(vertices[c], vertices[a]);
      const cr = vCross(e1, e2);
      if (vLen(cr) <= 1e-10) continue;
      const normal = vNorm(cr);
      let smoothNormal = normal;
      if (t.vn) {
        const avg = [
          t.vn[0][0] + t.vn[1][0] + t.vn[2][0],
          t.vn[0][1] + t.vn[1][1] + t.vn[2][1],
          t.vn[0][2] + t.vn[1][2] + t.vn[2][2],
        ];
        if (vLen(avg) > 1e-9) {
          smoothNormal = vNorm(avg);
        }
      }
      const triIdx = triangles.length;
      triangles.push({ v: [a, b, c], normal, smoothNormal, color: t.color, face: t.face });
      const pairs = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [u, w] of pairs) {
        const lo = Math.min(u, w);
        const hi = Math.max(u, w);
        const key = `${lo}:${hi}`;
        let list = edgeMap.get(key);
        if (!list) {
          list = { v: [lo, hi], tris: [] };
          edgeMap.set(key, list);
        }
        list.tris.push(triIdx);
      }
    }
    return { vertices, triangles, edges: [...edgeMap.values()] };
  }

  // ---------- Orthographic View Basis ----------
  function makeOrbitBasis(yawDeg, pitchDeg) {
    const yaw = yawDeg * DEG;
    const pitch = pitchDeg * DEG;
    const cz = Math.cos(pitch);
    const z = vNorm([Math.sin(yaw) * cz, -Math.cos(yaw) * cz, Math.sin(pitch)]);
    const worldUp = Math.abs(z[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1];
    const upDepth = vDot(worldUp, z);
    const y = vNorm([
      worldUp[0] - z[0] * upDepth,
      worldUp[1] - z[1] * upDepth,
      worldUp[2] - z[2] * upDepth,
    ]);
    const x = vNorm(vCross(y, z));
    return { x, y, z };
  }

  function projectVertices(vertices, basis) {
    return vertices.map((p) => ({
      x: vDot(p, basis.x),
      y: vDot(p, basis.y),
      z: vDot(p, basis.z),
    }));
  }

  function signedArea2(a, b, c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  }

  // ---------- Algorithm 1: Fast Mesh Shadow Outline (fast_mesh_shadow_outline.cpp) ----------
  // Step A: Per-face directed-edge cancellation (patch_paths)
  function computePerFaceLoops(prepared, projVerts) {
    const faceEdges = new Map();
    for (const tri of prepared.triangles) {
      const a = projVerts[tri.v[0]];
      const b = projVerts[tri.v[1]];
      const c = projVerts[tri.v[2]];
      const area = signedArea2(a, b, c);
      if (Math.abs(area) <= 1e-7) continue;
      const verts = area > 0 ? tri.v : [tri.v[0], tri.v[2], tri.v[1]];
      for (let i = 0; i < 3; i += 1) {
        const s = verts[i];
        const e = verts[(i + 1) % 3];
        const lo = Math.min(s, e);
        const hi = Math.max(s, e);
        const key = `${tri.face}:${lo}:${hi}`;
        const prev = faceEdges.get(key);
        if (!prev) {
          faceEdges.set(key, { s, e, face: tri.face });
        } else if (prev.s === e && prev.e === s) {
          faceEdges.delete(key); // Opposite interior shared edge cancels out!
        }
      }
    }
    return [...faceEdges.values()].map((ed) => ({
      x1: projVerts[ed.s].x,
      y1: projVerts[ed.s].y,
      x2: projVerts[ed.e].x,
      y2: projVerts[ed.e].y,
    }));
  }

  // ---------- Spatial TriangleGrid (mirroring fast_hlr.cpp TriangleGrid) ----------
  function buildTriangleGrid(projTris) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const tri of projTris) {
      if (tri.minX < minX) minX = tri.minX;
      if (tri.minY < minY) minY = tri.minY;
      if (tri.maxX > maxX) maxX = tri.maxX;
      if (tri.maxY > maxY) maxY = tri.maxY;
    }
    const dim = Math.max(1, Math.min(36, Math.ceil(Math.sqrt(Math.max(1, projTris.length) / 6))));
    const spanX = Math.max(maxX - minX, 1e-9);
    const spanY = Math.max(maxY - minY, 1e-9);
    const cells = Array.from({ length: dim * dim }, () => []);
    const cellIdx = (val, lo, span) => {
      const idx = Math.floor(((val - lo) / span) * dim);
      return idx < 0 ? 0 : idx >= dim ? dim - 1 : idx;
    };
    for (let i = 0; i < projTris.length; i += 1) {
      const t = projTris[i];
      const x0 = cellIdx(t.minX, minX, spanX);
      const x1 = cellIdx(t.maxX, minX, spanX);
      const y0 = cellIdx(t.minY, minY, spanY);
      const y1 = cellIdx(t.maxY, minY, spanY);
      for (let y = y0; y <= y1; y += 1) {
        const row = y * dim;
        for (let x = x0; x <= x1; x += 1) {
          cells[row + x].push(i);
        }
      }
    }
    const seen = new Int32Array(projTris.length);
    let generation = 0;
    return {
      query(qMinX, qMinY, qMaxX, qMaxY, out) {
        out.length = 0;
        generation += 1;
        const x0 = cellIdx(qMinX, minX, spanX);
        const x1 = cellIdx(qMaxX, minX, spanX);
        const y0 = cellIdx(qMinY, minY, spanY);
        const y1 = cellIdx(qMaxY, minY, spanY);
        for (let y = y0; y <= y1; y += 1) {
          const row = y * dim;
          for (let x = x0; x <= x1; x += 1) {
            const bucket = cells[row + x];
            for (let k = 0; k < bucket.length; k += 1) {
              const ti = bucket[k];
              if (seen[ti] !== generation) {
                seen[ti] = generation;
                out.push(projTris[ti]);
              }
            }
          }
        }
      },
    };
  }

  // Exact 2D union boundary of projected triangles using 1D interval subtraction against ALL projected triangles
  // (keeps only edge fragments whose exterior side is uncovered by any other triangle — exact outer silhouette + interior holes!).
  function computeShadowOutlineSegments(prepared, projVerts, projTris, grid) {
    // Use per-face boundary loops first (just like patch_paths), then keep only segments lying on the true 2D union boundary.
    const faceLoops = computePerFaceLoops(prepared, projVerts);
    const outerSegs = [];
    const seenSegs = new Set();
    const candidates = [];
    const eps = 1e-4;
    const quantKey = (x, y) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;

    for (const seg of faceLoops) {
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const len = Math.hypot(dx, dy);
      if (len < 1e-5) continue;
      // Probe along the outward 2D normal (dy, -dx) / len * 0.0025 for each CCW face-loop edge.
      const nx = (dy / len) * 0.0025;
      const ny = (-dx / len) * 0.0025;
      // Split segment against all projected triangle overlaps on the outward side.
      const covered = [];
      const minX = Math.min(seg.x1, seg.x2) - 0.004;
      const maxX = Math.max(seg.x1, seg.x2) + 0.004;
      const minY = Math.min(seg.y1, seg.y2) - 0.004;
      const maxY = Math.max(seg.y1, seg.y2) + 0.004;

      const sOut = { x: seg.x1 + nx, y: seg.y1 + ny, z: 0 };
      const eOut = { x: seg.x2 + nx, y: seg.y2 + ny, z: 0 };
      grid.query(minX, minY, maxX, maxY, candidates);
      for (let ci = 0; ci < candidates.length; ci += 1) {
        const tri = candidates[ci];
        if (tri.maxX < minX || tri.minX > maxX || tri.maxY < minY || tri.minY > maxY) continue;
        const iv = clipSegmentToTri2D(sOut, eOut, tri, eps);
        if (iv) covered.push(iv);
      }
      const visible = subtractIntervals([[0, 1]], mergeIntervals(covered, 1e-4));
      for (const [t0, t1] of visible) {
        if (t1 - t0 > 1e-4) {
          const x1 = seg.x1 + dx * t0;
          const y1 = seg.y1 + dy * t0;
          const x2 = seg.x1 + dx * t1;
          const y2 = seg.y1 + dy * t1;
          const a = quantKey(x1, y1);
          const b = quantKey(x2, y2);
          if (a === b) continue;
          const segKey = a < b ? `${a}|${b}` : `${b}|${a}`;
          if (seenSegs.has(segKey)) continue;
          seenSegs.add(segKey);
          outerSegs.push({ x1, y1, x2, y2 });
        }
      }
    }
    return { faceLoops, outerSegs };
  }

  // ---------- Algorithm 2: Fast Vector HLR (fast_hlr.cpp) ----------
  function buildProjectedTriangles(prepared, projVerts) {
    const out = [];
    for (let i = 0; i < prepared.triangles.length; i += 1) {
      const t = prepared.triangles[i];
      let p0 = projVerts[t.v[0]];
      let p1 = projVerts[t.v[1]];
      let p2 = projVerts[t.v[2]];
      let area2 = signedArea2(p0, p1, p2);
      if (Math.abs(area2) <= 1e-7) continue;
      if (area2 < 0) {
        const tmp = p1;
        p1 = p2;
        p2 = tmp;
        area2 = -area2;
      }
      // Exact linear depth plane z(x, y) = dx*x + dy*y + dc (fast_hlr.cpp lines 905-911)
      const depthX = ((p1.z - p0.z) * (p2.y - p0.y) - (p2.z - p0.z) * (p1.y - p0.y)) / area2;
      const depthY = ((p1.x - p0.x) * (p2.z - p0.z) - (p2.x - p0.x) * (p1.z - p0.z)) / area2;
      const depthC = p0.z - depthX * p0.x - depthY * p0.y;
      out.push({
        index: i,
        pts: [p0, p1, p2],
        minX: Math.min(p0.x, p1.x, p2.x),
        maxX: Math.max(p0.x, p1.x, p2.x),
        minY: Math.min(p0.y, p1.y, p2.y),
        maxY: Math.max(p0.y, p1.y, p2.y),
        depthX,
        depthY,
        depthC,
        tri: t,
      });
    }
    return out;
  }

  // Cyrus-Beck 2D segment clipping against CCW triangle (fast_hlr.cpp clip_segment_to_triangle)
  function clipSegmentToTri2D(start, end, tri, tol) {
    let first = 0;
    let second = 1;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    for (let i = 0; i < 3; i += 1) {
      const a = tri.pts[i];
      const b = tri.pts[(i + 1) % 3];
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const constant = ex * (start.y - a.y) - ey * (start.x - a.x);
      const slope = ex * dy - ey * dx;
      const threshold = -tol * Math.hypot(ex, ey);
      if (Math.abs(slope) <= 1e-12) {
        if (constant < threshold) return null;
        continue;
      }
      const crossing = (threshold - constant) / slope;
      if (slope > 0) first = Math.max(first, crossing);
      else second = Math.min(second, crossing);
      if (first >= second) return null;
    }
    first = Math.max(0, first);
    second = Math.min(1, second);
    return first < second ? [first, second] : null;
  }

  // Analytic 1D depth-occlusion subinterval (fast_hlr.cpp hidden_subinterval)
  function hiddenSubinterval(start, end, tri, overlap, depthTol) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dz = end.z - start.z;
    const triStart = tri.depthX * start.x + tri.depthY * start.y + tri.depthC;
    const diffStart = triStart - start.z;
    const diffSlope = tri.depthX * dx + tri.depthY * dy - dz;
    const d0 = diffStart + diffSlope * overlap[0];
    const d1 = diffStart + diffSlope * overlap[1];
    const h0 = d0 > depthTol;
    const h1 = d1 > depthTol;
    if (!h0 && !h1) return null;
    if (h0 && h1) return overlap;
    if (Math.abs(diffSlope) <= 1e-12) return null;
    const crossing = (depthTol - diffStart) / diffSlope;
    const res = h0
      ? [overlap[0], Math.min(overlap[1], crossing)]
      : [Math.max(overlap[0], crossing), overlap[1]];
    return res[0] < res[1] ? res : null;
  }

  function mergeIntervals(intervals, gapTol) {
    if (intervals.length <= 1) return intervals.slice();
    const sorted = intervals.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const merged = [sorted[0].slice()];
    for (let i = 1; i < sorted.length; i += 1) {
      const iv = sorted[i];
      const last = merged[merged.length - 1];
      if (iv[0] > last[1] + gapTol) merged.push(iv.slice());
      else last[1] = Math.max(last[1], iv[1]);
    }
    return merged;
  }

  function subtractIntervals(source, removed) {
    const out = [];
    for (const [s0, s1] of source) {
      let cursor = s0;
      for (const [r0, r1] of removed) {
        if (r1 <= cursor) continue;
        if (r0 >= s1) break;
        if (r0 > cursor) out.push([cursor, Math.min(s1, r0)]);
        cursor = Math.max(cursor, r1);
        if (cursor >= s1) break;
      }
      if (cursor < s1) out.push([cursor, s1]);
    }
    return out;
  }

  function computeFastHlr(prepared, projVerts, projTris, grid, viewDir, creaseDeg) {
    const cosCrease = Math.cos(creaseDeg * DEG);
    const visibleSegs = [];
    const hiddenSegs = [];
    const candidates = [];
    const stats = { boundary: 0, crease: 0, silhouette: 0, hiddenSplits: 0 };

    for (const edge of prepared.edges) {
      const isBoundary = edge.tris.length !== 2;
      let isCrease = false;
      let isSilhouette = false;
      if (edge.tris.length === 2) {
        const t0 = prepared.triangles[edge.tris[0]];
        const t1 = prepared.triangles[edge.tris[1]];
        if (t0.face !== t1.face && vDot(t0.normal, t1.normal) < cosCrease) {
          isCrease = true;
        }
        const f0 = vDot(t0.normal, viewDir);
        const f1 = vDot(t1.normal, viewDir);
        const g0 = Math.abs(f0) <= 1e-6;
        const g1 = Math.abs(f1) <= 1e-6;
        if ((f0 > 1e-6 && f1 < -1e-6) || (f0 < -1e-6 && f1 > 1e-6) || g0 !== g1) {
          isSilhouette = true;
        }
      }
      if (!isBoundary && !isCrease && !isSilhouette) continue;
      if (isBoundary) stats.boundary += 1;
      if (isCrease) stats.crease += 1;
      if (isSilhouette) stats.silhouette += 1;

      const cat = isBoundary ? "boundary" : isSilhouette ? "silhouette" : "crease";
      const s = projVerts[edge.v[0]];
      const e = projVerts[edge.v[1]];
      if (Math.hypot(e.x - s.x, e.y - s.y) < 1e-5) continue;
      const minX = Math.min(s.x, e.x);
      const maxX = Math.max(s.x, e.x);
      const minY = Math.min(s.y, e.y);
      const maxY = Math.max(s.y, e.y);

      const hiddenIvs = [];
      grid.query(minX - 1e-4, minY - 1e-4, maxX + 1e-4, maxY + 1e-4, candidates);
      for (let ci = 0; ci < candidates.length; ci += 1) {
        const tri = candidates[ci];
        if (edge.tris.includes(tri.index)) continue;
        if (tri.maxX < minX - 1e-4 || tri.minX > maxX + 1e-4 || tri.maxY < minY - 1e-4 || tri.minY > maxY + 1e-4) {
          continue;
        }
        const ov = clipSegmentToTri2D(s, e, tri, 1e-4);
        if (!ov) continue;
        const hid = hiddenSubinterval(s, e, tri, ov, 1e-3);
        if (hid) hiddenIvs.push(hid);
      }
      const mergedHidden = mergeIntervals(hiddenIvs, 1e-4);
      stats.hiddenSplits += mergedHidden.length;
      const visIvs = subtractIntervals([[0, 1]], mergedHidden);
      for (const [t0, t1] of visIvs) {
        if (t1 - t0 > 1e-4) {
          visibleSegs.push({
            x1: s.x + (e.x - s.x) * t0,
            y1: s.y + (e.y - s.y) * t0,
            x2: s.x + (e.x - s.x) * t1,
            y2: s.y + (e.y - s.y) * t1,
            cat,
          });
        }
      }
      for (const [t0, t1] of mergedHidden) {
        if (t1 - t0 > 1e-4) {
          hiddenSegs.push({
            x1: s.x + (e.x - s.x) * t0,
            y1: s.y + (e.y - s.y) * t0,
            x2: s.x + (e.x - s.x) * t1,
            y2: s.y + (e.y - s.y) * t1,
            cat,
          });
        }
      }
    }
    return { visibleSegs, hiddenSegs, stats };
  }

  // ---------- Algorithm 3: Toon Shading + Painter Ordering + Same-Color Surface Fusion ----------
  function computeToonSurfaces(prepared, projVerts, basis, styleOpts) {
    const lightDir = vNorm([
      0.42 * basis.x[0] + 0.65 * basis.y[0] + 0.63 * basis.z[0],
      0.42 * basis.x[1] + 0.65 * basis.y[1] + 0.63 * basis.z[1],
      0.42 * basis.x[2] + 0.65 * basis.y[2] + 0.63 * basis.z[2],
    ]);

    const commands = [];
    for (let i = 0; i < prepared.triangles.length; i += 1) {
      const tri = prepared.triangles[i];
      const facing = vDot(tri.normal, basis.z);
      // Back-face cull unless double-sided (kept when clipped so interior walls show!)
      if (!styleOpts.doubleSided && facing <= 1e-6) continue;
      const p0 = projVerts[tri.v[0]];
      const p1 = projVerts[tri.v[1]];
      const p2 = projVerts[tri.v[2]];
      if (Math.abs(signedArea2(p0, p1, p2)) <= 1e-7) continue;
      const geomNormal = facing < 0 ? [-tri.normal[0], -tri.normal[1], -tri.normal[2]] : tri.normal;
      const smoothNormal =
        facing < 0
          ? [-tri.smoothNormal[0], -tri.smoothNormal[1], -tri.smoothNormal[2]]
          : tri.smoothNormal;
      const fill = shadeTriangle(tri.color, geomNormal, smoothNormal, basis.z, lightDir, styleOpts);
      const depth = (p0.z + p1.z + p2.z) / 3;
      commands.push({
        triIndex: i,
        v: tri.v,
        pts: [p0, p1, p2],
        depth,
        fill,
        face: tri.face,
      });
    }
    // Back-to-front painter sort
    commands.sort((a, b) => a.depth - b.depth);

    // Same-color adjacent triangle fusion (mirroring mesh_illustration_fusion.cpp edge cancellation)
    const parent = commands.map((_, idx) => idx);
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const edgeOwners = new Map();
    for (let idx = 0; idx < commands.length; idx += 1) {
      const cmd = commands[idx];
      const v = cmd.v;
      for (let e = 0; e < 3; e += 1) {
        const lo = Math.min(v[e], v[(e + 1) % 3]);
        const hi = Math.max(v[e], v[(e + 1) % 3]);
        const key = `${cmd.face}:${cmd.fill}:${lo}:${hi}`;
        const prev = edgeOwners.get(key);
        if (prev === undefined) {
          edgeOwners.set(key, idx);
        } else {
          const ra = find(prev);
          const rb = find(idx);
          if (ra !== rb) parent[rb] = ra;
        }
      }
    }
    const groups = new Map();
    for (let idx = 0; idx < commands.length; idx += 1) {
      const r = find(idx);
      let list = groups.get(r);
      if (!list) {
        list = [];
        groups.set(r, list);
      }
      list.push(idx);
    }

    // Build boundary edges of each fused group for fusion visualization
    const fusedBoundaryEdges = [];
    for (const members of groups.values()) {
      const bMap = new Map();
      for (const idx of members) {
        const cmd = commands[idx];
        const area = signedArea2(cmd.pts[0], cmd.pts[1], cmd.pts[2]);
        const verts = area >= 0 ? cmd.v : [cmd.v[0], cmd.v[2], cmd.v[1]];
        for (let e = 0; e < 3; e += 1) {
          const s = verts[e];
          const en = verts[(e + 1) % 3];
          const key = `${Math.min(s, en)}:${Math.max(s, en)}`;
          const prev = bMap.get(key);
          if (!prev) bMap.set(key, { s, e: en });
          else if (prev.s === en && prev.e === s) bMap.delete(key);
        }
      }
      for (const ed of bMap.values()) {
        fusedBoundaryEdges.push({
          x1: projVerts[ed.s].x,
          y1: projVerts[ed.s].y,
          x2: projVerts[ed.e].x,
          y2: projVerts[ed.e].y,
        });
      }
    }

    return {
      commands,
      fusedGroupCount: groups.size,
      fusedBoundaryEdges,
    };
  }

  // ---------- Interactive Widget Controller ----------
  function initVisualizer(container) {
    const preset = container.dataset.vizPreset || "full";
    const canvas = container.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const state = {
      modelKey:
        container.dataset.vizModel ||
        (preset === "shadow" ? "bracket" : preset === "hlr" ? "msop8" : preset === "toon" ? "cap" : "ftsh"),
      stage:
        preset === "shadow"
          ? "shadow"
          : preset === "hlr"
            ? "hlr"
            : preset === "toon"
              ? "toon"
              : "illustration",
      yaw: preset === "shadow" ? 34 : 38,
      pitch: preset === "shadow" ? 28 : 26,
      playing: true,
      clipEnabled: false,
      clipZ: 0.25,
      creaseDeg: 28,
      showHidden: preset === "hlr",
      colorCategories: preset === "hlr",
      showFaceLoops: false,
      shading: "toon",
      bands: 4,
      rimAmount: 0.35,
      showFusion: preset === "toon",
      showMeshEdges: false,
    };

    const builtModels = {};
    function getModel(key) {
      if (!builtModels[key]) builtModels[key] = MODELS[key].build();
      return builtModels[key];
    }

    const bind = (selector, event, handler) => {
      const el = container.querySelector(selector);
      if (el) el.addEventListener(event, handler);
      return el;
    };
    const bindToggle = (selector, key) =>
      bind(selector, "change", (ev) => {
        state[key] = ev.target.checked;
        renderFrame();
      });

    bind('[data-ctrl="model"]', "change", (ev) => {
      state.modelKey = ev.target.value;
      renderFrame();
    });
    container.querySelectorAll('[data-ctrl="stage"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.stage = btn.dataset.value;
        syncButtons();
        renderFrame();
      });
    });
    const VIEW_PRESETS = { iso: [38, 26], top: [0, 89], front: [0, 0], side: [90, 0] };
    container.querySelectorAll('[data-ctrl="view"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const pair = VIEW_PRESETS[btn.dataset.value];
        state.playing = false;
        if (pair) [state.yaw, state.pitch] = pair;
        syncButtons();
        renderFrame();
      });
    });
    const playBtn = bind('[data-ctrl="play"]', "click", () => {
      state.playing = !state.playing;
      syncButtons();
    });
    bindToggle('[data-ctrl="clip-toggle"]', "clipEnabled");
    const clipValEl = container.querySelector('[data-readout="clip"]');
    bind('[data-ctrl="clip-z"]', "input", (ev) => {
      state.clipZ = Number(ev.target.value);
      state.clipEnabled = true;
      const tog = container.querySelector('[data-ctrl="clip-toggle"]');
      if (tog) tog.checked = true;
      if (clipValEl) clipValEl.textContent = `${state.clipZ.toFixed(2)} mm`;
      renderFrame();
    });
    const creaseValEl = container.querySelector('[data-readout="crease"]');
    bind('[data-ctrl="crease"]', "input", (ev) => {
      state.creaseDeg = Number(ev.target.value);
      if (creaseValEl) creaseValEl.textContent = `${state.creaseDeg}°`;
      renderFrame();
    });
    bindToggle('[data-ctrl="hidden"]', "showHidden");
    bindToggle('[data-ctrl="categories"]', "colorCategories");
    bindToggle('[data-ctrl="face-loops"]', "showFaceLoops");
    bind('[data-ctrl="shading"]', "change", (ev) => {
      state.shading = ev.target.value;
      renderFrame();
    });
    const bandsValEl = container.querySelector('[data-readout="bands"]');
    bind('[data-ctrl="bands"]', "input", (ev) => {
      state.bands = Number(ev.target.value);
      if (bandsValEl) bandsValEl.textContent = String(state.bands);
      renderFrame();
    });
    const rimValEl = container.querySelector('[data-readout="rim"]');
    bind('[data-ctrl="rim"]', "input", (ev) => {
      state.rimAmount = Number(ev.target.value);
      if (rimValEl) rimValEl.textContent = state.rimAmount.toFixed(2);
      renderFrame();
    });
    bindToggle('[data-ctrl="fusion"]', "showFusion");
    bindToggle('[data-ctrl="mesh-edges"]', "showMeshEdges");

    function syncButtons() {
      container.querySelectorAll('[data-ctrl="stage"]').forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.value === state.stage);
      });
      if (playBtn) {
        playBtn.textContent = state.playing ? "Pause" : "Play";
        playBtn.classList.toggle("is-active", state.playing);
      }
    }

    // Pointer orbit interaction
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    canvas.addEventListener("pointerdown", (ev) => {
      dragging = true;
      state.playing = false;
      syncButtons();
      lastX = ev.clientX;
      lastY = ev.clientY;
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener("pointermove", (ev) => {
      if (!dragging) return;
      state.yaw -= (ev.clientX - lastX) * 0.55;
      state.pitch = clamp(state.pitch + (ev.clientY - lastY) * 0.45, -89, 89);
      lastX = ev.clientX;
      lastY = ev.clientY;
      renderFrame();
    });
    canvas.addEventListener("pointerup", () => {
      dragging = false;
    });
    canvas.addEventListener("pointercancel", () => {
      dragging = false;
    });

    const statsEl = container.querySelector('[data-role="stats"]');

    function renderFrame() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.round(rect.width || 680));
      const height = Math.max(260, Math.round(rect.height || 380));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Clean technical dark canvas backdrop + subtle engineering grid
      ctx.fillStyle = "#14181d";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(61, 72, 84, 0.25)";
      ctx.lineWidth = 1;
      for (let gx = 24; gx < width; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 24; gy < height; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const rawModel = getModel(state.modelKey);
      const activeMesh = state.clipEnabled
        ? clipMeshByHalfSpace(rawModel, [0, 0, -1], -state.clipZ)
        : rawModel;
      const prepared = prepareMeshTopology(activeMesh, rawModel.isRealGlb ? 1e-3 : 1e-4);
      const basis = makeOrbitBasis(state.yaw, state.pitch);
      const projVerts = projectVertices(prepared.vertices, basis);
      const projTris = buildProjectedTriangles(prepared, projVerts);
      const grid = buildTriangleGrid(projTris);

      const scale = Math.min(width, height) * 0.255;
      const cx = width * 0.5;
      const cy = height * 0.52;
      const toScreen = (x, y) => [cx + x * scale, cy - y * scale];
      const strokeSegments = (segs) => {
        ctx.beginPath();
        for (const seg of segs) {
          const [x1, y1] = toScreen(seg.x1, seg.y1);
          const [x2, y2] = toScreen(seg.x2, seg.y2);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      };

      let telemetry = [];
      telemetry.push(`Tris: ${prepared.triangles.length}`);
      if (state.clipEnabled) telemetry.push(`Clip: z <= ${state.clipZ.toFixed(2)} mm`);

      if (state.stage === "wireframe") {
        // Draw projected mesh triangles lightly filled + wireframe edges
        ctx.lineWidth = 0.85;
        for (const tri of projTris) {
          const [x0, y0] = toScreen(tri.pts[0].x, tri.pts[0].y);
          const [x1, y1] = toScreen(tri.pts[1].x, tri.pts[1].y);
          const [x2, y2] = toScreen(tri.pts[2].x, tri.pts[2].y);
          ctx.fillStyle = "rgba(51, 182, 247, 0.06)";
          ctx.strokeStyle = "rgba(120, 208, 251, 0.44)";
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        telemetry.push(`Edges: ${prepared.edges.length}`);
      } else if (state.stage === "shadow") {
        const { faceLoops, outerSegs } = computeShadowOutlineSegments(prepared, projVerts, projTris, grid);
        ctx.fillStyle = "rgba(51, 182, 247, 0.14)";
        for (const tri of projTris) {
          const [x0, y0] = toScreen(tri.pts[0].x, tri.pts[0].y);
          const [x1, y1] = toScreen(tri.pts[1].x, tri.pts[1].y);
          const [x2, y2] = toScreen(tri.pts[2].x, tri.pts[2].y);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
        }
        if (state.showFaceLoops) {
          ctx.strokeStyle = "rgba(226, 184, 102, 0.65)";
          ctx.lineWidth = 1.1;
          strokeSegments(faceLoops);
        }
        ctx.strokeStyle = "#33b6f7";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        strokeSegments(outerSegs);
        telemetry.push(`Face-loop edges: ${faceLoops.length}`);
        telemetry.push(`Shadow segs: ${outerSegs.length}`);
      } else if (state.stage === "hlr") {
        const { visibleSegs, hiddenSegs, stats } = computeFastHlr(
          prepared,
          projVerts,
          projTris,
          grid,
          basis.z,
          state.creaseDeg,
        );
        if (state.showHidden) {
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "rgba(152, 164, 174, 0.45)";
          ctx.lineWidth = 1.1;
          strokeSegments(hiddenSegs);
          ctx.restore();
        }
        const colors = { boundary: "#e07b8a", silhouette: "#33b6f7", crease: "#6ad19e" };
        ctx.lineCap = "round";
        for (const seg of visibleSegs) {
          ctx.strokeStyle = state.colorCategories ? colors[seg.cat] : "#e6edf3";
          ctx.lineWidth = seg.cat === "silhouette" || seg.cat === "boundary" ? 2.1 : 1.5;
          const [x1, y1] = toScreen(seg.x1, seg.y1);
          const [x2, y2] = toScreen(seg.x2, seg.y2);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        telemetry.push(`Sil: ${stats.silhouette} | Crease: ${stats.crease} | Bnd: ${stats.boundary}`);
        telemetry.push(`Hidden splits: ${stats.hiddenSplits}`);
      } else {
        // "toon" or "illustration" (full pipeline: toon + fusion + Fast HLR + shadow outline)
        const toon = computeToonSurfaces(prepared, projVerts, basis, {
          shading: state.shading,
          ambient: 0.34,
          keyIntensity: 0.72,
          bands: state.bands,
          rimAmount: state.rimAmount,
          doubleSided: state.clipEnabled,
        });
        for (const cmd of toon.commands) {
          const [x0, y0] = toScreen(cmd.pts[0].x, cmd.pts[0].y);
          const [x1, y1] = toScreen(cmd.pts[1].x, cmd.pts[1].y);
          const [x2, y2] = toScreen(cmd.pts[2].x, cmd.pts[2].y);
          ctx.fillStyle = cmd.fill;
          ctx.strokeStyle = state.showMeshEdges ? "rgba(15, 20, 26, 0.38)" : cmd.fill;
          ctx.lineWidth = state.showMeshEdges ? 0.7 : 0.85;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (state.showFusion) {
          ctx.strokeStyle = "#6ad19e";
          ctx.lineWidth = 1.6;
          strokeSegments(toon.fusedBoundaryEdges);
        }
        if (state.stage === "illustration") {
          const { visibleSegs, hiddenSegs } = computeFastHlr(
            prepared,
            projVerts,
            projTris,
            grid,
            basis.z,
            state.creaseDeg,
          );
          if (state.showHidden) {
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = "rgba(230, 238, 245, 0.34)";
            ctx.lineWidth = 1.0;
            strokeSegments(hiddenSegs);
            ctx.restore();
          }
          ctx.strokeStyle = "#101419";
          ctx.lineWidth = 1.25;
          ctx.lineCap = "round";
          strokeSegments(visibleSegs);

          const { outerSegs } = computeShadowOutlineSegments(prepared, projVerts, projTris, grid);
          ctx.strokeStyle = "#080b0e";
          ctx.lineWidth = 2.6;
          strokeSegments(outerSegs);
        }
        const savedPct =
          toon.commands.length > 0
            ? Math.round((1 - toon.fusedGroupCount / toon.commands.length) * 100)
            : 0;
        telemetry.push(`Lit tris: ${toon.commands.length} -> Fused polys: ${toon.fusedGroupCount} (-${savedPct}%)`);
      }

      // Draw subtle clip plane indicator when half-space clipping is active
      if (state.clipEnabled) {
        const corners = [
          [-1.55, -1.25, state.clipZ],
          [1.55, -1.25, state.clipZ],
          [1.55, 1.25, state.clipZ],
          [-1.55, 1.25, state.clipZ],
        ].map((p) => toScreen(vDot(p, basis.x), vDot(p, basis.y)));
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "rgba(226, 184, 102, 0.85)";
        ctx.fillStyle = "rgba(226, 184, 102, 0.06)";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(corners[0][0], corners[0][1]);
        for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i][0], corners[i][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Mini 3D axis triad in bottom-left
      const axX = 36;
      const axY = height - 34;
      const axes = [
        { v: [1, 0, 0], c: "#e07b8a", l: "X" },
        { v: [0, 1, 0], c: "#6ad19e", l: "Y" },
        { v: [0, 0, 1], c: "#33b6f7", l: "Z" },
      ];
      ctx.font = '700 11px "Cousine", monospace';
      for (const axis of axes) {
        const px = vDot(axis.v, basis.x) * 20;
        const py = -vDot(axis.v, basis.y) * 20;
        ctx.strokeStyle = axis.c;
        ctx.fillStyle = axis.c;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(axX, axY);
        ctx.lineTo(axX + px, axY + py);
        ctx.stroke();
        ctx.fillText(axis.l, axX + px * 1.28 - 3, axY + py * 1.28 + 4);
      }

      if (statsEl) {
        statsEl.textContent = telemetry.join("  ·  ");
      }
    }

    syncButtons();
    renderFrame();

    let lastTs = 0;
    function tick(ts) {
      if (state.playing && !document.hidden) {
        if (lastTs) {
          const dt = Math.min(0.05, (ts - lastTs) / 1000);
          state.yaw = (state.yaw + dt * 22) % 360;
          renderFrame();
        }
        lastTs = ts;
      } else {
        lastTs = 0;
      }
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
    window.addEventListener("resize", renderFrame);
  }
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-geometer-viz]").forEach(initVisualizer);
  });
})();
