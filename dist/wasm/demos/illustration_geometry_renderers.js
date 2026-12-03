const SVG_NS = "http://www.w3.org/2000/svg";
function svgSegmentCommand(seg, px, py, nx, ny) {
    if (seg.kind === "circular_arc_by_radius") {
        const chord = Math.hypot(nx - px, ny - py);
        const radius = Math.max(seg.radius, 0.5 * chord);
        const largeArc = seg.major_arc ? 1 : 0;
        const sweep = seg.direction === "cw" ? 1 : 0;
        return `A${radius} ${radius} 0 ${largeArc} ${sweep} ${nx} ${ny}`;
    }
    if (seg.kind === "bezier") {
        const cps = seg.control_points;
        if (cps.length === 2 && cps[0] && cps[1]) {
            return `C${cps[0][0]} ${-cps[0][1]} ${cps[1][0]} ${-cps[1][1]} ${nx} ${ny}`;
        }
        if (cps.length === 1 && cps[0]) {
            return `Q${cps[0][0]} ${-cps[0][1]} ${nx} ${ny}`;
        }
    }
    return `L${nx} ${ny}`;
}
function ringToSvgPath(ring) {
    const pts = ring.points;
    if (pts.length === 0)
        return "";
    const first = pts[0];
    if (!first)
        return "";
    const segs = ring.segs;
    const parts = [`M${first[0]} ${-first[1]}`];
    if (!segs || segs.length === 0) {
        for (let i = 1; i < pts.length; i += 1) {
            const pt = pts[i];
            if (pt)
                parts.push(`L${pt[0]} ${-pt[1]}`);
        }
        parts.push("Z");
        return parts.join("");
    }
    let px = first[0];
    let py = -first[1];
    const n = pts.length;
    for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const next = pts[(i + 1) % n];
        if (!seg || !next)
            continue;
        const nx = next[0];
        const ny = -next[1];
        if (i + 1 === segs.length && seg.kind === "line") {
            parts.push("Z");
            return parts.join("");
        }
        parts.push(svgSegmentCommand(seg, px, py, nx, ny));
        px = nx;
        py = ny;
    }
    parts.push("Z");
    return parts.join("");
}
function curvePathToSvgD(path) {
    const pts = path.points;
    const segs = path.segs;
    if (pts.length < 2 || segs.length + 1 !== pts.length)
        return "";
    const start = pts[0];
    const end = pts[pts.length - 1];
    if (!start || !end)
        return "";
    const closed = pts.length >= 3 && Math.hypot(start[0] - end[0], start[1] - end[1]) <= 1e-9;
    let px = start[0];
    let py = -start[1];
    const parts = [`M${px} ${py}`];
    for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const next = pts[i + 1];
        if (!seg || !next)
            continue;
        const nx = next[0];
        const ny = -next[1];
        if (closed && i + 1 === segs.length && seg.kind === "line") {
            parts.push("Z");
            return parts.join("");
        }
        parts.push(svgSegmentCommand(seg, px, py, nx, ny));
        px = nx;
        py = ny;
    }
    if (closed)
        parts.push("Z");
    return parts.join("");
}
function traceCanvasSegment(context, seg, px, py, nx, ny, scale, mapPoint) {
    if (seg.kind === "circular_arc_by_radius") {
        const dx = nx - px;
        const dy = ny - py;
        const chord = Math.hypot(dx, dy);
        if (chord <= 1e-9)
            return;
        const radius = Math.max(seg.radius * scale, 0.5 * chord);
        const mx = 0.5 * (px + nx);
        const my = 0.5 * (py + ny);
        const halfChord = 0.5 * chord;
        const h = Math.sqrt(Math.max(0, radius * radius - halfChord * halfChord));
        const sweepClockwise = seg.direction === "cw";
        const sign = seg.major_arc === sweepClockwise ? -1 : 1;
        const ux = -dy / chord;
        const uy = dx / chord;
        const cx = mx + sign * h * ux;
        const cy = my + sign * h * uy;
        const startAngle = Math.atan2(py - cy, px - cx);
        const endAngle = Math.atan2(ny - cy, nx - cx);
        context.arc(cx, cy, radius, startAngle, endAngle, !sweepClockwise);
        return;
    }
    if (seg.kind === "bezier") {
        const cps = seg.control_points;
        if (cps.length === 2 && cps[0] && cps[1]) {
            const [c1x, c1y] = mapPoint(cps[0]);
            const [c2x, c2y] = mapPoint(cps[1]);
            context.bezierCurveTo(c1x, c1y, c2x, c2y, nx, ny);
            return;
        }
        if (cps.length === 1 && cps[0]) {
            const [c1x, c1y] = mapPoint(cps[0]);
            context.quadraticCurveTo(c1x, c1y, nx, ny);
            return;
        }
    }
    context.lineTo(nx, ny);
}
function traceCanvasRing(context, ring, scale, mapPoint) {
    const pts = ring.points;
    if (pts.length === 0)
        return;
    const first = pts[0];
    if (!first)
        return;
    let [px, py] = mapPoint(first);
    context.moveTo(px, py);
    const segs = ring.segs;
    if (!segs || segs.length === 0) {
        for (let i = 1; i < pts.length; i += 1) {
            const pt = pts[i];
            if (!pt)
                continue;
            const [nx, ny] = mapPoint(pt);
            context.lineTo(nx, ny);
        }
        context.closePath();
        return;
    }
    const n = pts.length;
    for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const next = pts[(i + 1) % n];
        if (!seg || !next)
            continue;
        const [nx, ny] = mapPoint(next);
        if (i + 1 === segs.length && seg.kind === "line") {
            context.closePath();
            return;
        }
        traceCanvasSegment(context, seg, px, py, nx, ny, scale, mapPoint);
        px = nx;
        py = ny;
    }
    context.closePath();
}
function traceCanvasCurvePath(context, path, scale, mapPoint) {
    const pts = path.points;
    const segs = path.segs;
    if (pts.length < 2 || segs.length + 1 !== pts.length)
        return;
    const start = pts[0];
    const end = pts[pts.length - 1];
    if (!start || !end)
        return;
    const closed = pts.length >= 3 && Math.hypot(start[0] - end[0], start[1] - end[1]) <= 1e-9;
    let [px, py] = mapPoint(start);
    context.moveTo(px, py);
    for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const next = pts[i + 1];
        if (!seg || !next)
            continue;
        const [nx, ny] = mapPoint(next);
        if (closed && i + 1 === segs.length && seg.kind === "line") {
            context.closePath();
            return;
        }
        traceCanvasSegment(context, seg, px, py, nx, ny, scale, mapPoint);
        px = nx;
        py = ny;
    }
    if (closed)
        context.closePath();
}
export function summarizeNativeGeometryCurves(geometry) {
    let lines = 0;
    let arcs = 0;
    let beziers = 0;
    for (const path of geometry.paths) {
        for (const seg of path.segs) {
            if (seg.kind === "circular_arc_by_radius")
                arcs += 1;
            else if (seg.kind === "bezier")
                beziers += 1;
            else
                lines += 1;
        }
    }
    return { paths: geometry.paths.length, lines, arcs, beziers };
}
export function buildNativeGeometrySvgElement(geometry, title, display) {
    const root = document.createElementNS(SVG_NS, "svg");
    root.setAttribute("xmlns", SVG_NS);
    const background = display?.background ?? geometry.presentation.background;
    const transparentBackground = display?.transparentBackground ?? geometry.presentation.transparent_background;
    const widthScale = display?.widthScale ?? 1;
    const bounds = geometry.bounds;
    const fixed = display?.fixedFrame;
    const useFixedFrame = fixed !== undefined &&
        Number.isFinite(fixed.centerX) &&
        Number.isFinite(fixed.centerY) &&
        Number.isFinite(fixed.halfSpan) &&
        fixed.halfSpan > 0;
    let viewMinX;
    let viewMinY;
    let viewWidth;
    let viewHeight;
    if (useFixedFrame) {
        viewMinX = fixed.centerX - fixed.halfSpan;
        viewMinY = -fixed.centerY - fixed.halfSpan;
        viewWidth = fixed.halfSpan * 2;
        viewHeight = fixed.halfSpan * 2;
    }
    else {
        const minX = bounds ? bounds.min[0] : -1;
        const minY = bounds ? bounds.min[1] : -1;
        const maxX = bounds ? bounds.max[0] : 1;
        const maxY = bounds ? bounds.max[1] : 1;
        const width = Math.max(maxX - minX, 1e-9);
        const height = Math.max(maxY - minY, 1e-9);
        const pad = bounds ? geometry.presentation.padding : 0.1;
        viewMinX = minX - pad;
        viewMinY = -maxY - pad;
        viewWidth = width + 2 * pad;
        viewHeight = height + 2 * pad;
    }
    root.setAttribute("viewBox", `${viewMinX} ${viewMinY} ${viewWidth} ${viewHeight}`);
    const titleElement = document.createElementNS(SVG_NS, "title");
    titleElement.textContent = title;
    root.append(titleElement);
    const metadata = document.createElementNS(SVG_NS, "metadata");
    metadata.textContent = "geometry.mesh_illustration.geometry.c0";
    root.append(metadata);
    if (!transparentBackground) {
        const rect = document.createElementNS(SVG_NS, "rect");
        rect.setAttribute("x", String(viewMinX));
        rect.setAttribute("y", String(viewMinY));
        rect.setAttribute("width", String(viewWidth));
        rect.setAttribute("height", String(viewHeight));
        rect.setAttribute("fill", background);
        root.append(rect);
    }
    if (geometry.empty || !bounds)
        return root;
    for (const surface of geometry.surfaces) {
        for (const layer of surface.layers) {
            const regionParts = [];
            for (const region of layer.regions) {
                const outerD = ringToSvgPath(region.outer);
                if (outerD)
                    regionParts.push(outerD);
                for (const hole of region.holes ?? []) {
                    const holeD = ringToSvgPath(hole);
                    if (holeD)
                        regionParts.push(holeD);
                }
            }
            if (regionParts.length === 0)
                continue;
            const path = document.createElementNS(SVG_NS, "path");
            path.setAttribute("class", "gms-native");
            path.setAttribute("d", regionParts.join(""));
            path.setAttribute("fill", layer.fill);
            path.setAttribute("fill-rule", "evenodd");
            path.setAttribute("stroke", layer.fill);
            path.setAttribute("stroke-width", String(geometry.presentation.seam_width));
            path.setAttribute("stroke-linejoin", geometry.presentation.line_join);
            if (layer.opacity < 0.999)
                path.setAttribute("opacity", String(layer.opacity));
            root.append(path);
        }
    }
    // Group linework paths into compound <path> elements by (color, width) preserving draw order.
    let index = 0;
    while (index < geometry.paths.length) {
        const first = geometry.paths[index];
        if (!first) {
            index += 1;
            continue;
        }
        const baseColor = first.color;
        const baseWidth = first.width;
        const chunks = [];
        while (index < geometry.paths.length) {
            const candidate = geometry.paths[index];
            if (!candidate ||
                candidate.color !== baseColor ||
                Math.abs(candidate.width - baseWidth) > 1e-12) {
                break;
            }
            const d = curvePathToSvgD(candidate);
            if (d)
                chunks.push(d);
            index += 1;
        }
        if (chunks.length === 0)
            continue;
        const element = document.createElementNS(SVG_NS, "path");
        element.setAttribute("class", "gml-native");
        element.setAttribute("d", chunks.join(""));
        element.setAttribute("fill", "none");
        element.setAttribute("stroke", display?.outlineColor ?? baseColor);
        element.setAttribute("stroke-width", String(baseWidth * widthScale));
        element.setAttribute("stroke-linecap", geometry.presentation.line_cap);
        element.setAttribute("stroke-linejoin", geometry.presentation.line_join);
        root.append(element);
    }
    return root;
}
export function serializeSvgElement(svg) {
    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}
export function renderNativeGeometryCanvas(context, geometry, display) {
    const canvas = context.canvas;
    context.clearRect(0, 0, canvas.width, canvas.height);
    const background = display?.background ?? geometry.presentation.background;
    const transparentBackground = display?.transparentBackground ?? geometry.presentation.transparent_background;
    const widthScale = display?.widthScale ?? 1;
    if (!transparentBackground) {
        context.fillStyle = background;
        context.fillRect(0, 0, canvas.width, canvas.height);
    }
    const bounds = geometry.bounds;
    if (geometry.empty || !bounds)
        return 0;
    const fixed = display?.fixedFrame;
    let scale;
    let offsetX;
    let offsetY;
    if (fixed !== undefined &&
        Number.isFinite(fixed.centerX) &&
        Number.isFinite(fixed.centerY) &&
        Number.isFinite(fixed.halfSpan) &&
        fixed.halfSpan > 0) {
        const span = fixed.halfSpan * 2;
        scale = Math.min(canvas.width / span, canvas.height / span);
        offsetX = canvas.width / 2 - fixed.centerX * scale;
        offsetY = canvas.height / 2 + fixed.centerY * scale;
    }
    else {
        const width = Math.max(bounds.max[0] - bounds.min[0], 1e-9);
        const height = Math.max(bounds.max[1] - bounds.min[1], 1e-9);
        const pad = geometry.presentation.padding;
        scale = Math.min(canvas.width / (width + 2 * pad), canvas.height / (height + 2 * pad));
        offsetX = (canvas.width - width * scale) / 2 - bounds.min[0] * scale;
        offsetY = (canvas.height - height * scale) / 2 + bounds.max[1] * scale;
    }
    const mapPoint = (value) => [
        offsetX + value[0] * scale,
        offsetY - value[1] * scale,
    ];
    context.lineCap = geometry.presentation.line_cap;
    context.lineJoin = geometry.presentation.line_join;
    for (const surface of geometry.surfaces) {
        for (const layer of surface.layers) {
            context.beginPath();
            for (const region of layer.regions) {
                traceCanvasRing(context, region.outer, scale, mapPoint);
                for (const hole of region.holes ?? []) {
                    traceCanvasRing(context, hole, scale, mapPoint);
                }
            }
            context.globalAlpha = layer.opacity;
            context.fillStyle = context.strokeStyle = layer.fill;
            context.fill("evenodd");
            context.lineWidth = Math.max(0.7, geometry.presentation.seam_width * scale);
            context.stroke();
        }
    }
    context.globalAlpha = 1;
    let index = 0;
    while (index < geometry.paths.length) {
        const first = geometry.paths[index];
        if (!first) {
            index += 1;
            continue;
        }
        const baseColor = first.color;
        const baseWidth = first.width;
        context.beginPath();
        while (index < geometry.paths.length) {
            const candidate = geometry.paths[index];
            if (!candidate ||
                candidate.color !== baseColor ||
                Math.abs(candidate.width - baseWidth) > 1e-12) {
                break;
            }
            traceCanvasCurvePath(context, candidate, scale, mapPoint);
            index += 1;
        }
        context.strokeStyle = display?.outlineColor ?? baseColor;
        context.lineWidth = Math.max(0.6, baseWidth * widthScale * scale);
        context.stroke();
    }
    return geometry.stats.commands;
}
