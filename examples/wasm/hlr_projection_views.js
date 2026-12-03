// A preset frame is explicit: Top and Front are viewer directions in model
// coordinates. Right is derived as Top x Front to keep the frame right-handed.
// Defaults use the demo convention requested for STEP models: Top +Y, Front +Z.
export const AXIS_VECTORS = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

function negateVector(value) {
  return value.map((component) => -component);
}

function crossVector(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dotVector(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalizeVector(value) {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const length = Math.hypot(value[0], value[1], value[2]);
  if (!Number.isFinite(length) || length <= 1e-15) return null;
  return [value[0] / length, value[1] / length, value[2] / length];
}

export function projectBoundingSphereFrame(boundsSphere, viewSpec, marginScale = 1.08) {
  if (!boundsSphere || !viewSpec) return null;
  const { center, radius } = boundsSphere;
  if (
    !Array.isArray(center) ||
    center.length !== 3 ||
    !center.every(Number.isFinite) ||
    !Number.isFinite(radius) ||
    radius <= 0
  ) {
    return null;
  }
  const z = normalizeVector(viewSpec.direction);
  const rawUp = normalizeVector(viewSpec.up);
  if (!z || !rawUp) return null;
  const upDepth = dotVector(rawUp, z);
  const y = normalizeVector([
    rawUp[0] - z[0] * upDepth,
    rawUp[1] - z[1] * upDepth,
    rawUp[2] - z[2] * upDepth,
  ]);
  if (!y) return null;
  const x = normalizeVector(crossVector(y, z));
  if (!x) return null;
  const sx = viewSpec.mirrorX ? -1 : 1;
  const svgCenterX = sx * dotVector(center, x);
  const svgCenterY = -dotVector(center, y);
  const halfSpan = Math.max(radius * marginScale, 1e-3);
  return {
    minX: svgCenterX - halfSpan,
    minY: svgCenterY - halfSpan,
    width: halfSpan * 2,
    height: halfSpan * 2,
    halfSpan,
  };
}

function normalizedSum(...vectors) {
  const result = [0, 0, 0];
  for (const vector of vectors)
    for (let index = 0; index < 3; index += 1) result[index] += vector[index];
  const length = Math.hypot(...result) || 1;
  return result.map((component) => component / length);
}

export function buildProjectionViews(topAxisId, frontAxisId) {
  const top = AXIS_VECTORS[topAxisId];
  const front = AXIS_VECTORS[frontAxisId];
  const right = crossVector(top, front);
  return [
    { id: "top", label: "Top", direction: top, up: negateVector(front) },
    { id: "bottom", label: "Bottom", direction: negateVector(top), up: negateVector(front) },
    { id: "front", label: "Front", direction: front, up: top },
    { id: "back", label: "Back", direction: negateVector(front), up: top, mirrorX: true },
    { id: "left", label: "Left", direction: negateVector(right), up: top, mirrorX: true },
    { id: "right", label: "Right", direction: right, up: top },
    {
      id: "isoTop",
      label: "ISO Top",
      direction: normalizedSum(right, negateVector(front), top),
      up: negateVector(front),
    },
    {
      id: "isoBottom",
      label: "ISO Bot",
      direction: normalizedSum(right, front, negateVector(top)),
      up: front,
    },
    { id: "isoFront", label: "ISO Front", direction: normalizedSum(right, front, top), up: top },
    {
      id: "isoBack",
      label: "ISO Back",
      direction: normalizedSum(right, negateVector(front), negateVector(top)),
      up: negateVector(top),
    },
  ];
}

function extendBoundsPoint(bounds, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < bounds.minX) bounds.minX = x;
  if (y < bounds.minY) bounds.minY = y;
  if (x > bounds.maxX) bounds.maxX = x;
  if (y > bounds.maxY) bounds.maxY = y;
}

export function extendBoundsFromGeometry(bounds, geometry, mirrorX) {
  if (!geometry) return;
  const sx = mirrorX ? -1 : 1;
  if (geometry.bounds) {
    const b = geometry.bounds;
    extendBoundsPoint(bounds, sx * b.min_x, -b.max_y);
    extendBoundsPoint(bounds, sx * b.max_x, -b.min_y);
    return;
  }
  for (const path of geometry.paths || []) {
    for (const pt of path.points || []) extendBoundsPoint(bounds, sx * pt[0], -pt[1]);
    for (const seg of path.segs || []) {
      if (seg.kind === "bezier" && seg.control_points) {
        for (const cp of seg.control_points) extendBoundsPoint(bounds, sx * cp[0], -cp[1]);
      }
    }
  }
  for (const [x1, y1, x2, y2] of geometry.segments || []) {
    extendBoundsPoint(bounds, sx * x1, -y1);
    extendBoundsPoint(bounds, sx * x2, -y2);
  }
  for (const arc of geometry.arcs || []) {
    const cx = sx * arc.center[0];
    const cy = -arc.center[1];
    extendBoundsPoint(bounds, cx - arc.radius, cy - arc.radius);
    extendBoundsPoint(bounds, cx + arc.radius, cy + arc.radius);
  }
  for (const bez of geometry.beziers || []) {
    extendBoundsPoint(bounds, sx * bez.start[0], -bez.start[1]);
    extendBoundsPoint(bounds, sx * bez.end[0], -bez.end[1]);
    for (const cp of bez.control_points || []) extendBoundsPoint(bounds, sx * cp[0], -cp[1]);
  }
}

export function summarizeModeGeometry(geometry) {
  if (!geometry) return { paths: 0, lines: 0, arcs: 0, beziers: 0, total: 0 };
  const pathList = geometry.paths || [];
  if (pathList.length > 0) {
    let lines = 0;
    let arcs = 0;
    let beziers = 0;
    for (const path of pathList) {
      for (const seg of path.segs || []) {
        if (seg.kind === "circular_arc_by_radius") arcs += 1;
        else if (seg.kind === "bezier") beziers += 1;
        else lines += 1;
      }
    }
    return { paths: pathList.length, lines, arcs, beziers, total: lines + arcs + beziers };
  }
  const lines = (geometry.segments || []).length;
  const arcs = (geometry.arcs || []).length;
  const beziers = (geometry.beziers || []).length;
  return { paths: lines + arcs + beziers, lines, arcs, beziers, total: lines + arcs + beziers };
}

export function buildCompoundPathD(geometry, mirrorX) {
  if (!geometry) return "";
  const sx = mirrorX ? -1 : 1;
  const parts = [];
  const pathList = geometry.paths || [];
  if (pathList.length > 0) {
    for (const path of pathList) {
      const pts = path.points || [];
      const segs = path.segs || [];
      if (pts.length < 2 || segs.length + 1 !== pts.length) continue;
      let px = sx * pts[0][0];
      let py = -pts[0][1];
      const closed =
        pts.length >= 3 &&
        Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) <= 1e-9;
      parts.push(`M${px} ${py}`);
      for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const nx = sx * pts[i + 1][0];
        const ny = -pts[i + 1][1];
        if (closed && i + 1 === segs.length && seg.kind === "line") {
          parts.push("Z");
          break;
        }
        if (seg.kind === "circular_arc_by_radius") {
          const chord = Math.hypot(nx - px, ny - py);
          const r = Math.max(seg.radius, 0.5 * chord);
          const largeArc = seg.major_arc ? 1 : 0;
          const sweep = (seg.direction === "cw") !== mirrorX ? 1 : 0;
          parts.push(`A${r} ${r} 0 ${largeArc} ${sweep} ${nx} ${ny}`);
        } else if (seg.kind === "bezier" && seg.control_points?.length === 2) {
          const [c1, c2] = seg.control_points;
          parts.push(`C${sx * c1[0]} ${-c1[1]} ${sx * c2[0]} ${-c2[1]} ${nx} ${ny}`);
        } else if (seg.kind === "bezier" && seg.control_points?.length === 1) {
          const [c1] = seg.control_points;
          parts.push(`Q${sx * c1[0]} ${-c1[1]} ${nx} ${ny}`);
        } else {
          parts.push(`L${nx} ${ny}`);
        }
        px = nx;
        py = ny;
      }
      if (closed && parts[parts.length - 1] !== "Z") parts.push("Z");
    }
    return parts.join("");
  }

  for (const [x1, y1, x2, y2] of geometry.segments || []) {
    parts.push(`M${sx * x1} ${-y1}L${sx * x2} ${-y2}`);
  }
  for (const arc of geometry.arcs || []) {
    if (arc.full_circle) {
      const cx = sx * arc.center[0];
      const cy = -arc.center[1];
      const r = arc.radius;
      parts.push(
        `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}`,
      );
    } else {
      const largeArc = Math.abs(arc.extent_rad) > Math.PI ? 1 : 0;
      const sweep = arc.ccw ? (mirrorX ? 1 : 0) : mirrorX ? 0 : 1;
      parts.push(
        `M${sx * arc.start[0]} ${-arc.start[1]}A${arc.radius} ${arc.radius} 0 ${largeArc} ${sweep} ${sx * arc.end[0]} ${-arc.end[1]}`,
      );
    }
  }
  for (const bez of geometry.beziers || []) {
    const startX = sx * bez.start[0];
    const startY = -bez.start[1];
    const endX = sx * bez.end[0];
    const endY = -bez.end[1];
    if (bez.control_points?.length === 2) {
      const [c1, c2] = bez.control_points;
      parts.push(
        `M${startX} ${startY}C${sx * c1[0]} ${-c1[1]} ${sx * c2[0]} ${-c2[1]} ${endX} ${endY}`,
      );
    } else if (bez.control_points?.length === 1) {
      const [c1] = bez.control_points;
      parts.push(`M${startX} ${startY}Q${sx * c1[0]} ${-c1[1]} ${endX} ${endY}`);
    } else {
      parts.push(`M${startX} ${startY}L${endX} ${endY}`);
    }
  }
  return parts.join("");
}
