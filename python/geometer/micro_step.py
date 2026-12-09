"""Pure-Python Micro-STEP AP242/AP214 2.5D B-Rep & Instanced Assembly writer.

Zero external runtime dependencies (Python standard library only).
Emits watertight 2-manifold ISO 10303-21 STEP files using analytic surfaces
(PLANE, CYLINDRICAL_SURFACE) and analytic curves (LINE, CIRCLE), with optional
canonical shape deduplication, assembly instancing via
NEXT_ASSEMBLY_USAGE_OCCURRENCE + ITEM_DEFINED_TRANSFORMATION, and surface
opacity via SURFACE_STYLE_TRANSPARENT.
"""

from __future__ import annotations

import math
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, TypeAlias

StepPoint2D: TypeAlias = tuple[float, float]
RgbColor: TypeAlias = tuple[float, float, float]
StepSchema: TypeAlias = Literal["ap242", "ap214"]

_EPS_DIST = 2e-5
_EPS_ANGLE = 1e-6
_QUANT_DECIMALS = 5
_QUANT_SCALE = 10**_QUANT_DECIMALS


@dataclass(frozen=True, slots=True)
class StepArcSegment:
    """Circular arc segment from vertex ``i`` to vertex ``i + 1`` in a ring."""

    center: StepPoint2D
    clockwise: bool


@dataclass(frozen=True, slots=True)
class StepRing:
    """Closed 2D loop of vertices and outgoing line/arc segments."""

    points: tuple[StepPoint2D, ...]
    segs: tuple[StepArcSegment | None, ...]

    def __post_init__(self) -> None:
        if len(self.points) != len(self.segs):
            raise ValueError(
                f"StepRing points ({len(self.points)}) and segs ({len(self.segs)}) "
                "must have equal length"
            )
        if len(self.points) < 2:
            raise ValueError("StepRing requires at least 2 vertices")

    @classmethod
    def from_points(cls, points: Sequence[StepPoint2D]) -> StepRing:
        """Construct a straight-edged closed ring from 2D vertices."""
        pts = tuple((float(x), float(y)) for x, y in points)
        return cls(points=pts, segs=(None,) * len(pts))


@dataclass(frozen=True, slots=True)
class StepDisk:
    """Analytic circular disk centered at ``(cx, cy)`` in millimetres."""

    cx: float
    cy: float
    radius: float


@dataclass(frozen=True, slots=True)
class StepAnnulus:
    """Analytic circular ring centered at ``(cx, cy)`` in millimetres."""

    cx: float
    cy: float
    outer_radius: float
    inner_radius: float


@dataclass(frozen=True, slots=True)
class StepExtrusionProfile:
    """Analytic 2D planar region with one outer ring and optional inner holes."""

    outer: StepRing
    holes: tuple[StepRing, ...] = ()


StepShape2D: TypeAlias = StepDisk | StepAnnulus | StepExtrusionProfile


@dataclass(frozen=True, slots=True)
class StepTransform2D:
    """Rigid 2D-in-3D placement transform (translation in mm, Z rotation in deg)."""

    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    rotation_deg: float = 0.0


@dataclass(frozen=True, slots=True)
class StepPrototype:
    """Reusable canonical B-Rep prototype for explicit assembly instancing."""

    name: str
    color_rgb: RgbColor
    z0_mm: float
    z1_mm: float
    shapes: tuple[StepShape2D, ...]
    opacity: float = 1.0


@dataclass(frozen=True, slots=True)
class StepInstance:
    """One placed occurrence of a ``StepPrototype``."""

    prototype: StepPrototype
    transform: StepTransform2D = StepTransform2D()
    name: str = ""


@dataclass(frozen=True, slots=True)
class StepBody:
    """Named extruded body or hierarchical sub-assembly."""

    name: str
    color_rgb: RgbColor
    z0_mm: float
    z1_mm: float
    shapes: tuple[StepShape2D, ...] = ()
    instances: tuple[StepInstance, ...] = ()
    children: tuple[StepBody, ...] = ()
    opacity: float = 1.0


@dataclass(frozen=True, slots=True)
class MicroStepStats:
    """Summary metrics returned alongside emitted STEP text."""

    schema: StepSchema
    entity_count: int
    solid_count: int
    prototype_count: int
    instance_count: int
    unique_solid_count: int
    byte_length: int


def parse_hex_color(raw: str | None, fallback: RgbColor) -> RgbColor:
    """Parse ``#RRGGBB`` or ``#RGB`` into normalized sRGB channels."""
    if not raw:
        return fallback
    hex_str = raw.strip().removeprefix("#")
    try:
        if len(hex_str) == 6:
            return (
                int(hex_str[0:2], 16) / 255.0,
                int(hex_str[2:4], 16) / 255.0,
                int(hex_str[4:6], 16) / 255.0,
            )
        if len(hex_str) == 3:
            return (
                int(hex_str[0], 16) * 17 / 255.0,
                int(hex_str[1], 16) * 17 / 255.0,
                int(hex_str[2], 16) * 17 / 255.0,
            )
    except ValueError:
        return fallback
    return fallback


def _fmt_num(value: float) -> str:
    if not math.isfinite(value) or abs(value) < 5e-10:
        return "0."
    text = f"{value:.6f}".rstrip("0")
    if text in {"-0.", "-0", ""}:
        return "0."
    return text if "." in text else f"{text}."


def _fmt_color(value: float) -> str:
    clamped = max(0.0, min(1.0, float(value)))
    if abs(clamped) < 1e-7:
        return "0."
    text = f"{clamped:.6f}".rstrip("0")
    return text if "." in text else f"{text}."


def _step_str(value: str) -> str:
    cleaned = (
        "".join(ch if 32 <= ord(ch) <= 126 else "_" for ch in value)
        .replace("\\", "\\\\")
        .replace("'", "''")
    )
    return f"'{cleaned}'"


def _dist2d(a: StepPoint2D, b: StepPoint2D) -> float:
    return math.hypot(b[0] - a[0], b[1] - a[1])


def _arc_sweep_rad(
    p0: StepPoint2D,
    p1: StepPoint2D,
    center: StepPoint2D,
    clockwise: bool,
) -> tuple[float, float, float]:
    cx, cy = center
    dx0, dy0 = p0[0] - cx, p0[1] - cy
    dx1, dy1 = p1[0] - cx, p1[1] - cy
    radius = 0.5 * (math.hypot(dx0, dy0) + math.hypot(dx1, dy1))
    a0 = math.atan2(dy0, dx0)
    a1 = math.atan2(dy1, dx1)
    if clockwise:
        delta = (a0 - a1) % (2.0 * math.pi)
        return a0, -(2.0 * math.pi if delta < _EPS_ANGLE else delta), radius
    delta = (a1 - a0) % (2.0 * math.pi)
    return a0, (2.0 * math.pi if delta < _EPS_ANGLE else delta), radius


def _ring_signed_area(ring: StepRing) -> float:
    pts, segs = ring.points, ring.segs
    n = len(pts)
    area2 = 0.0
    for i in range(n):
        p0, p1 = pts[i], pts[(i + 1) % n]
        area2 += p0[0] * p1[1] - p1[0] * p0[1]
        seg = segs[i]
        if seg is not None:
            _, sweep, radius = _arc_sweep_rad(p0, p1, seg.center, seg.clockwise)
            area2 += radius * radius * (sweep - math.sin(sweep))
    return 0.5 * area2


def _reverse_ring(ring: StepRing) -> StepRing:
    n = len(ring.points)
    rev_pts: list[StepPoint2D] = []
    rev_segs: list[StepArcSegment | None] = []
    for i in range(n - 1, -1, -1):
        rev_pts.append(ring.points[(i + 1) % n])
        seg = ring.segs[i]
        rev_segs.append(
            None if seg is None else StepArcSegment(seg.center, not seg.clockwise)
        )
    return StepRing(tuple(rev_pts), tuple(rev_segs))


def _recompute_equidistant_center(
    p0: StepPoint2D,
    p1: StepPoint2D,
    approx_center: StepPoint2D,
    radius: float,
) -> StepPoint2D:
    mx, my = 0.5 * (p0[0] + p1[0]), 0.5 * (p0[1] + p1[1])
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    chord = math.hypot(dx, dy)
    if chord < _EPS_DIST:
        return approx_center
    nx, ny = -dy / chord, dx / chord
    half_chord = 0.5 * chord
    proj = (approx_center[0] - mx) * nx + (approx_center[1] - my) * ny
    if radius > half_chord:
        h = math.sqrt(max(0.0, radius * radius - half_chord * half_chord))
        sign = 1.0 if proj >= 0.0 else -1.0
        return (mx + sign * h * nx, my + sign * h * ny)
    return (mx + proj * nx, my + proj * ny)


def _push_sanitized_arc(
    p0: StepPoint2D,
    p1: StepPoint2D,
    seg: StepArcSegment,
    clean_pts: list[StepPoint2D],
    clean_segs: list[StepArcSegment | None],
) -> None:
    a0, sweep, radius = _arc_sweep_rad(p0, p1, seg.center, seg.clockwise)
    if radius < _EPS_DIST:
        if _dist2d(p0, p1) >= _EPS_DIST:
            clean_pts.append(p0)
            clean_segs.append(None)
        return
    if abs(sweep) * radius < _EPS_DIST:
        return
    center = seg.center
    if abs(_dist2d(p0, center) - _dist2d(p1, center)) > 1e-5 and _dist2d(p0, p1) > _EPS_DIST:
        center = _recompute_equidistant_center(p0, p1, center, radius)
        a0, sweep, radius = _arc_sweep_rad(p0, p1, center, seg.clockwise)
    if abs(sweep) > math.pi + 1e-5:
        parts = 2 if abs(sweep) <= 2.0 * math.pi + 1e-5 else 3
        cx, cy = center
        for k in range(parts):
            sp = (
                p0
                if k == 0
                else (
                    cx + radius * math.cos(a0 + sweep * (k / parts)),
                    cy + radius * math.sin(a0 + sweep * (k / parts)),
                )
            )
            clean_pts.append(sp)
            clean_segs.append(StepArcSegment(center=center, clockwise=seg.clockwise))
    else:
        clean_pts.append(p0)
        clean_segs.append(StepArcSegment(center=center, clockwise=seg.clockwise))


def _sanitize_and_orient_ring(ring: StepRing, *, want_ccw: bool) -> StepRing | None:
    clean_pts: list[StepPoint2D] = []
    clean_segs: list[StepArcSegment | None] = []
    n = len(ring.points)
    for i in range(n):
        p0, p1, seg = ring.points[i], ring.points[(i + 1) % n], ring.segs[i]
        if seg is None:
            if _dist2d(p0, p1) >= _EPS_DIST:
                clean_pts.append(p0)
                clean_segs.append(None)
        else:
            _push_sanitized_arc(p0, p1, seg, clean_pts, clean_segs)
    out_pts: list[StepPoint2D] = []
    out_segs: list[StepArcSegment | None] = []
    for pt, seg in zip(clean_pts, clean_segs, strict=True):
        while out_pts and out_segs[-1] is None and _dist2d(out_pts[-1], pt) < _EPS_DIST:
            out_pts.pop()
            out_segs.pop()
        out_pts.append(pt)
        out_segs.append(seg)
    while len(out_pts) >= 2 and out_segs[-1] is None and _dist2d(out_pts[-1], out_pts[0]) < _EPS_DIST:
        out_pts.pop()
        out_segs.pop()
    clean_pts, clean_segs = out_pts, out_segs
    if len(clean_pts) < 2 or (len(clean_pts) == 2 and clean_segs[0] is None and clean_segs[1] is None):
        return None
    result = StepRing(tuple(clean_pts), tuple(clean_segs))
    area = _ring_signed_area(result)
    if abs(area) < 1e-10:
        return None
    if (want_ccw and area < 0.0) or (not want_ccw and area > 0.0):
        return _reverse_ring(result)
    return result


def _disk_to_ring(cx: float, cy: float, radius: float, *, want_ccw: bool) -> StepRing:
    seg = StepArcSegment(center=(cx, cy), clockwise=not want_ccw)
    return StepRing(((cx + radius, cy), (cx - radius, cy)), (seg, seg))


def _shape_to_rings(shape: StepShape2D) -> tuple[StepRing, tuple[StepRing, ...]] | None:
    if isinstance(shape, StepDisk):
        if shape.radius <= _EPS_DIST:
            return None
        return _disk_to_ring(shape.cx, shape.cy, shape.radius, want_ccw=True), ()
    if isinstance(shape, StepAnnulus):
        if shape.outer_radius <= _EPS_DIST or shape.inner_radius >= shape.outer_radius - _EPS_DIST:
            return None
        outer = _disk_to_ring(shape.cx, shape.cy, shape.outer_radius, want_ccw=True)
        if shape.inner_radius <= _EPS_DIST:
            return outer, ()
        return outer, (_disk_to_ring(shape.cx, shape.cy, shape.inner_radius, want_ccw=False),)
    outer_ring = _sanitize_and_orient_ring(shape.outer, want_ccw=True)
    if outer_ring is None:
        return None
    holes = tuple(
        oriented
        for hole in shape.holes
        if (oriented := _sanitize_and_orient_ring(hole, want_ccw=False)) is not None
    )
    return outer_ring, holes


def _q(value: float) -> int:
    return round(value * _QUANT_SCALE)


def _color_key(rgb: RgbColor, opacity: float) -> tuple[int, int, int, int]:
    return (
        round(max(0.0, min(1.0, rgb[0])) * 10000),
        round(max(0.0, min(1.0, rgb[1])) * 10000),
        round(max(0.0, min(1.0, rgb[2])) * 10000),
        round(max(0.0, min(1.0, opacity)) * 10000),
    )


def _rotate_pt(pt: StepPoint2D, cos_a: float, sin_a: float) -> StepPoint2D:
    return (pt[0] * cos_a - pt[1] * sin_a, pt[0] * sin_a + pt[1] * cos_a)


def _xform_ring_local(
    ring: StepRing,
    start_idx: int,
    cx: float,
    cy: float,
    cos_a: float,
    sin_a: float,
) -> tuple[StepRing, tuple[tuple[int, ...], ...]]:
    m = len(ring.points)
    pts_local: list[StepPoint2D] = []
    segs_local: list[StepArcSegment | None] = []
    key_items: list[tuple[int, ...]] = []
    for k in range(m):
        idx = (start_idx + k) % m
        px, py = ring.points[idx]
        lx, ly = _rotate_pt((px - cx, py - cy), cos_a, sin_a)
        pts_local.append((lx, ly))
        seg = ring.segs[idx]
        if seg is None:
            segs_local.append(None)
            key_items.append((0, _q(lx), _q(ly)))
        else:
            acx, acy = _rotate_pt((seg.center[0] - cx, seg.center[1] - cy), cos_a, sin_a)
            segs_local.append(StepArcSegment((acx, acy), seg.clockwise))
            key_items.append((1, _q(lx), _q(ly), _q(acx), _q(acy), int(seg.clockwise)))
    return StepRing(tuple(pts_local), tuple(segs_local)), tuple(key_items)


def _canonicalize_profile(
    shape: StepExtrusionProfile,
) -> tuple[tuple[object, ...], StepShape2D, StepTransform2D] | None:
    if (
        len(shape.outer.points) > 32
        or len(shape.holes) > 4
        or any(len(h.points) > 16 for h in shape.holes)
    ):
        return None
    oriented = _shape_to_rings(shape)
    if oriented is None:
        return None
    outer, holes = oriented
    xs = [p[0] for p in outer.points]
    ys = [p[1] for p in outer.points]
    cx, cy = 0.5 * (min(xs) + max(xs)), 0.5 * (min(ys) + max(ys))
    best_len, best_idx, best_angle = -1.0, 0, 0.0
    n = len(outer.points)
    for i in range(n):
        p0, p1 = outer.points[i], outer.points[(i + 1) % n]
        score = _dist2d(p0, p1) + (1000.0 if outer.segs[i] is None else 0.0)
        if score > best_len + 1e-6:
            best_len, best_idx = score, i
            best_angle = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    rot_deg = math.degrees(best_angle) % 360.0
    if abs(rot_deg - 360.0) < 1e-6 or abs(rot_deg) < 1e-6:
        rot_deg = 0.0
    rad = math.radians(-rot_deg)
    cos_a, sin_a = math.cos(rad), math.sin(rad)
    canon_outer, outer_key = _xform_ring_local(outer, best_idx, cx, cy, cos_a, sin_a)
    canon_holes: list[StepRing] = []
    hole_keys: list[tuple[tuple[int, ...], ...]] = []
    for hole in holes:
        ch, hk = _xform_ring_local(hole, 0, cx, cy, cos_a, sin_a)
        canon_holes.append(ch)
        hole_keys.append(hk)
    hole_keys.sort()
    return (
        ("profile", outer_key, tuple(hole_keys)),
        StepExtrusionProfile(canon_outer, tuple(canon_holes)),
        StepTransform2D(x=cx, y=cy, rotation_deg=rot_deg),
    )


def _canonicalize_shape(
    shape: StepShape2D,
) -> tuple[tuple[object, ...], StepShape2D, StepTransform2D] | None:
    if isinstance(shape, StepDisk):
        if shape.radius <= _EPS_DIST:
            return None
        rq = _q(shape.radius)
        return (("disk", rq), StepDisk(0.0, 0.0, rq / _QUANT_SCALE), StepTransform2D(x=shape.cx, y=shape.cy))
    if isinstance(shape, StepAnnulus):
        if shape.outer_radius <= _EPS_DIST or shape.inner_radius >= shape.outer_radius - _EPS_DIST:
            return None
        if shape.inner_radius <= _EPS_DIST:
            return _canonicalize_shape(StepDisk(shape.cx, shape.cy, shape.outer_radius))
        roq, riq = _q(shape.outer_radius), _q(shape.inner_radius)
        return (
            ("annulus", roq, riq),
            StepAnnulus(0.0, 0.0, roq / _QUANT_SCALE, riq / _QUANT_SCALE),
            StepTransform2D(x=shape.cx, y=shape.cy),
        )
    return _canonicalize_profile(shape)


class _StepBuilder:
    """Streaming ISO 10303-21 entity emitter with geometry and style caching."""

    def __init__(self, schema: StepSchema) -> None:
        self.schema: StepSchema = schema
        self._lines: list[str] = []
        self._next_id: int = 1
        self._products: list[int] = []
        self._dir_cache: dict[tuple[str, str, str], int] = {}
        self._pt_cache: dict[tuple[str, str, str], int] = {}
        self._style_cache: dict[tuple[int, int, int, int], int] = {}
        self._init_boilerplate()

    @property
    def entity_count(self) -> int:
        return self._next_id - 1

    def emit(self, body: str) -> int:
        eid = self._next_id
        self._next_id += 1
        self._lines.append(f"#{eid}={body};")
        return eid

    def _init_boilerplate(self) -> None:
        if self.schema == "ap242":
            app_ctx_id = self.emit("APPLICATION_CONTEXT('managed model based 3d engineering')")
            self.emit(
                f"APPLICATION_PROTOCOL_DEFINITION('international standard','ap242_managed_model_based_3d_engineering',2011,#{app_ctx_id})"
            )
        else:
            app_ctx_id = self.emit(
                "APPLICATION_CONTEXT('core data for automotive mechanical design processes')"
            )
            self.emit(
                f"APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#{app_ctx_id})"
            )
        self.prod_ctx_id = self.emit(f"PRODUCT_CONTEXT('',#{app_ctx_id},'mechanical')")
        self.pdc_id = self.emit(
            f"PRODUCT_DEFINITION_CONTEXT('part definition',#{app_ctx_id},'design')"
        )
        len_u = self.emit("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))")
        ang_u = self.emit("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))")
        sang_u = self.emit("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())")
        unc = self.emit(
            f"UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),#{len_u},'distance_accuracy_value','confusion accuracy')"
        )
        self.geom_ctx_id = self.emit(
            f"(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#{unc}))"
            f"GLOBAL_UNIT_ASSIGNED_CONTEXT((#{len_u},#{ang_u},#{sang_u}))"
            "REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY'))"
        )
        origin_pt_id = self.point(0.0, 0.0, 0.0)
        self.dir_z_pos_id = self.direction(0.0, 0.0, 1.0)
        self.dir_z_neg_id = self.direction(0.0, 0.0, -1.0)
        self.dir_x_pos_id = self.direction(1.0, 0.0, 0.0)
        self.origin_ax_id = self.axis2(origin_pt_id, self.dir_z_pos_id, self.dir_x_pos_id)

    def point(self, x: float, y: float, z: float) -> int:
        key = (_fmt_num(x), _fmt_num(y), _fmt_num(z))
        if (found := self._pt_cache.get(key)) is not None:
            return found
        eid = self.emit(f"CARTESIAN_POINT('',({key[0]},{key[1]},{key[2]}))")
        self._pt_cache[key] = eid
        return eid

    def direction(self, dx: float, dy: float, dz: float) -> int:
        key = (_fmt_num(dx), _fmt_num(dy), _fmt_num(dz))
        if (found := self._dir_cache.get(key)) is not None:
            return found
        eid = self.emit(f"DIRECTION('',({key[0]},{key[1]},{key[2]}))")
        self._dir_cache[key] = eid
        return eid

    def axis2(self, origin_id: int, axis_dir_id: int, ref_dir_id: int) -> int:
        return self.emit(f"AXIS2_PLACEMENT_3D('',#{origin_id},#{axis_dir_id},#{ref_dir_id})")

    def style_assignment(self, rgb: RgbColor, opacity: float) -> int:
        key = _color_key(rgb, opacity)
        if (found := self._style_cache.get(key)) is not None:
            return found
        col = self.emit(
            f"COLOUR_RGB('',{_fmt_color(rgb[0])},{_fmt_color(rgb[1])},{_fmt_color(rgb[2])})"
        )
        fasc = self.emit(f"FILL_AREA_STYLE_COLOUR('',#{col})")
        fas = self.emit(f"FILL_AREA_STYLE('',(#{fasc}))")
        ssfa = self.emit(f"SURFACE_STYLE_FILL_AREA(#{fas})")
        if opacity < 1.0:
            transparency = self.emit(f"SURFACE_STYLE_TRANSPARENT({_fmt_color(1.0 - opacity)})")
            rendering = self.emit(
                f"SURFACE_STYLE_RENDERING_WITH_PROPERTIES(.NORMAL_SHADING.,#{col},(#{transparency}))"
            )
            styles = f"#{ssfa},#{rendering}"
        else:
            styles = f"#{ssfa}"
        sss = self.emit(f"SURFACE_SIDE_STYLE('',({styles}))")
        ssu = self.emit(f"SURFACE_STYLE_USAGE(.BOTH.,#{sss})")
        psa = self.emit(f"PRESENTATION_STYLE_ASSIGNMENT((#{ssu}))")
        self._style_cache[key] = psa
        return psa

    def create_product(self, name: str) -> tuple[int, int]:
        sname = _step_str(name)
        prod = self.emit(f"PRODUCT({sname},{sname},'',(#{self.prod_ctx_id}))")
        self._products.append(prod)
        pdf = self.emit(f"PRODUCT_DEFINITION_FORMATION('','',#{prod})")
        pd = self.emit(f"PRODUCT_DEFINITION('design','',#{pdf},#{self.pdc_id})")
        pds = self.emit(f"PRODUCT_DEFINITION_SHAPE('','',#{pd})")
        return pd, pds

    def create_assembly_node(self, name: str) -> tuple[int, int]:
        pd, pds = self.create_product(name)
        sr = self.emit(
            f"SHAPE_REPRESENTATION({_step_str(name)},(#{self.origin_ax_id}),#{self.geom_ctx_id})"
        )
        self.emit(f"SHAPE_DEFINITION_REPRESENTATION(#{pds},#{sr})")
        return pd, sr

    def add_assembly_occurrence(
        self,
        parent: tuple[int, int],
        child: tuple[int, int],
        transform: StepTransform2D,
        occ_id: str,
        occ_name: str,
    ) -> None:
        norm_rot = transform.rotation_deg % 360.0
        zero_rot = norm_rot < 1e-7 or (360.0 - norm_rot) < 1e-7
        if abs(transform.x) < 1e-9 and abs(transform.y) < 1e-9 and abs(transform.z) < 1e-9 and zero_rot:
            target_ax = self.origin_ax_id
        else:
            rad = math.radians(transform.rotation_deg)
            ref_dir = self.direction(math.cos(rad), math.sin(rad), 0.0)
            pt = self.point(transform.x, transform.y, transform.z)
            target_ax = self.axis2(pt, self.dir_z_pos_id, ref_dir)
        xform = self.emit(f"ITEM_DEFINED_TRANSFORMATION('',$,#{self.origin_ax_id},#{target_ax})")
        rr = self.emit(
            f"(REPRESENTATION_RELATIONSHIP('','',#{child[1]},#{parent[1]})"
            f"REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(#{xform})"
            "SHAPE_REPRESENTATION_RELATIONSHIP())"
        )
        nauo = self.emit(
            f"NEXT_ASSEMBLY_USAGE_OCCURRENCE({_step_str(occ_id)},{_step_str(occ_name)},'',#{parent[0]},#{child[0]},$)"
        )
        pds_nauo = self.emit(f"PRODUCT_DEFINITION_SHAPE('','',#{nauo})")
        self.emit(f"CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(#{rr},#{pds_nauo})")

    def _emit_ring_edge(
        self,
        p0: StepPoint2D,
        p1: StepPoint2D,
        seg: StepArcSegment | None,
        verts: tuple[int, int, int, int],
        z0: float,
        z1: float,
    ) -> tuple[int, int, int, str]:
        vbi, vbj, vti, vtj = verts
        if seg is None:
            dx, dy = p1[0] - p0[0], p1[1] - p0[1]
            length = math.hypot(dx, dy)
            tx, ty = (dx / length, dy / length) if length > 1e-12 else (1.0, 0.0)
            tdir = self.direction(tx, ty, 0.0)
            vec = self.emit(f"VECTOR('',#{tdir},1.)")
            pb0, pt0 = self.point(p0[0], p0[1], z0), self.point(p0[0], p0[1], z1)
            line_b = self.emit(f"LINE('',#{pb0},#{vec})")
            line_t = self.emit(f"LINE('',#{pt0},#{vec})")
            ec_b = self.emit(f"EDGE_CURVE('',#{vbi},#{vbj},#{line_b},.T.)")
            ec_t = self.emit(f"EDGE_CURVE('',#{vti},#{vtj},#{line_t},.T.)")
            ndir = self.direction(ty, -tx, 0.0)
            surf = self.emit(f"PLANE('',#{self.axis2(pb0, ndir, tdir)})")
            return ec_b, ec_t, surf, ".T."
        radius = 0.5 * (_dist2d(p0, seg.center) + _dist2d(p1, seg.center))
        r_str = _fmt_num(radius)
        circ_axis = self.dir_z_neg_id if seg.clockwise else self.dir_z_pos_id
        cb = self.point(seg.center[0], seg.center[1], z0)
        ct = self.point(seg.center[0], seg.center[1], z1)
        circ_b = self.emit(f"CIRCLE('',#{self.axis2(cb, circ_axis, self.dir_x_pos_id)},{r_str})")
        circ_t = self.emit(f"CIRCLE('',#{self.axis2(ct, circ_axis, self.dir_x_pos_id)},{r_str})")
        ec_b = self.emit(f"EDGE_CURVE('',#{vbi},#{vbj},#{circ_b},.T.)")
        ec_t = self.emit(f"EDGE_CURVE('',#{vti},#{vtj},#{circ_t},.T.)")
        surf = self.emit(
            f"CYLINDRICAL_SURFACE('',#{self.axis2(cb, self.dir_z_pos_id, self.dir_x_pos_id)},{r_str})"
        )
        return ec_b, ec_t, surf, (".F." if seg.clockwise else ".T.")

    def _emit_ring_side_faces(
        self, ring: StepRing, z0: float, z1: float, side_faces: list[int]
    ) -> tuple[int, int]:
        pts, segs = ring.points, ring.segs
        n = len(pts)
        vb = [self.emit(f"VERTEX_POINT('',#{self.point(x, y, z0)})") for x, y in pts]
        vt = [self.emit(f"VERTEX_POINT('',#{self.point(x, y, z1)})") for x, y in pts]
        ev: list[int] = []
        for i, (x, y) in enumerate(pts):
            vec = self.emit(f"VECTOR('',#{self.dir_z_pos_id},1.)")
            line = self.emit(f"LINE('',#{self.point(x, y, z0)},#{vec})")
            ev.append(self.emit(f"EDGE_CURVE('',#{vb[i]},#{vt[i]},#{line},.T.)"))
        eb: list[int] = []
        et: list[int] = []
        for i in range(n):
            j = (i + 1) % n
            ec_b, ec_t, surf, same_sense = self._emit_ring_edge(
                pts[i], pts[j], segs[i], (vb[i], vb[j], vt[i], vt[j]), z0, z1
            )
            eb.append(ec_b)
            et.append(ec_t)
            oe_bot = self.emit(f"ORIENTED_EDGE('',*,*,#{ec_b},.T.)")
            oe_right = self.emit(f"ORIENTED_EDGE('',*,*,#{ev[j]},.T.)")
            oe_top = self.emit(f"ORIENTED_EDGE('',*,*,#{ec_t},.F.)")
            oe_left = self.emit(f"ORIENTED_EDGE('',*,*,#{ev[i]},.F.)")
            eloop = self.emit(f"EDGE_LOOP('',(#{oe_bot},#{oe_right},#{oe_top},#{oe_left}))")
            fbound = self.emit(f"FACE_OUTER_BOUND('',#{eloop},.T.)")
            side_faces.append(self.emit(f"ADVANCED_FACE('',(#{fbound}),#{surf},{same_sense})"))
        top_ids = [self.emit(f"ORIENTED_EDGE('',*,*,#{ec_t},.T.)") for ec_t in et]
        bot_ids = [self.emit(f"ORIENTED_EDGE('',*,*,#{eb[i]},.F.)") for i in range(n - 1, -1, -1)]
        top_oes = [f"#{item_id}" for item_id in top_ids]
        bot_oes = [f"#{item_id}" for item_id in bot_ids]
        return (
            self.emit(f"EDGE_LOOP('',({','.join(top_oes)}))"),
            self.emit(f"EDGE_LOOP('',({','.join(bot_oes)}))"),
        )

    def _emit_cap_face(self, loops: list[int], z: float, dir_z: int) -> int:
        bounds: list[str] = []
        for idx, loop_id in enumerate(loops):
            bound_kind = "FACE_OUTER_BOUND" if idx == 0 else "FACE_BOUND"
            bound_id = self.emit(f"{bound_kind}('',#{loop_id},.T.)")
            bounds.append(f"#{bound_id}")
        plane = self.emit(f"PLANE('',#{self.axis2(self.point(0.0, 0.0, z), dir_z, self.dir_x_pos_id)})")
        return self.emit(f"ADVANCED_FACE('',({','.join(bounds)}),#{plane},.T.)")

    def emit_extruded_solid(
        self, name: str, outer: StepRing, holes: tuple[StepRing, ...], z0: float, z1: float
    ) -> int:
        if z1 <= z0 + 1e-9:
            raise ValueError(f"Extrusion requires z1 > z0 (got z0={z0}, z1={z1})")
        side_faces: list[int] = []
        top_loops: list[int] = []
        bot_loops: list[int] = []
        for ring in (outer, *holes):
            tl, bl = self._emit_ring_side_faces(ring, z0, z1, side_faces)
            top_loops.append(tl)
            bot_loops.append(bl)
        top_face = self._emit_cap_face(top_loops, z1, self.dir_z_pos_id)
        bot_face = self._emit_cap_face(bot_loops, z0, self.dir_z_neg_id)
        all_faces = ",".join(f"#{fid}" for fid in (*side_faces, top_face, bot_face))
        shell = self.emit(f"CLOSED_SHELL('',({all_faces}))")
        return self.emit(f"MANIFOLD_SOLID_BREP({_step_str(name)},#{shell})")

    def emit_leaf_part(
        self,
        *,
        name: str,
        color_rgb: RgbColor,
        opacity: float,
        z0: float,
        z1: float,
        shapes: tuple[StepShape2D, ...],
    ) -> tuple[int, int, int] | None:
        solids: list[int] = []
        for idx, shape in enumerate(shapes):
            if (rings := _shape_to_rings(shape)) is None:
                continue
            outer, holes = rings
            solid_name = name if len(shapes) == 1 else f"{name}_{idx}"
            solids.append(self.emit_extruded_solid(solid_name, outer, holes, z0, z1))
        if not solids:
            return None
        pd, pds = self.create_product(name)
        rep_items = ",".join([f"#{self.origin_ax_id}", *(f"#{sid}" for sid in solids)])
        sr = self.emit(f"ADVANCED_BREP_SHAPE_REPRESENTATION({_step_str(name)},({rep_items}),#{self.geom_ctx_id})")
        self.emit(f"SHAPE_DEFINITION_REPRESENTATION(#{pds},#{sr})")
        psa = self.style_assignment(color_rgb, opacity)
        styled_ids = [self.emit(f"STYLED_ITEM('color',(#{psa}),#{sid})") for sid in solids]
        styled = ",".join(f"#{item_id}" for item_id in styled_ids)
        self.emit(
            f"MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',({styled}),#{self.geom_ctx_id})"
        )
        return pd, sr, len(solids)

    def finish(self, model_name: str, author: str = "geometer") -> str:
        if self._products:
            prods = ",".join(f"#{pid}" for pid in self._products)
            self.emit(f"PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,({prods}))")
        schema_decl = (
            "AP242_MANAGED_MODEL_BASED_3D_ENGINEERING_MIM_LF { 1 0 10303 442 1 1 4 }"
            if self.schema == "ap242"
            else "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }"
        )
        timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
        header = (
            "ISO-10303-21;",
            "HEADER;",
            "FILE_DESCRIPTION(('Micro-STEP 2.5D B-Rep Model'),'2;1');",
            f"FILE_NAME({_step_str(model_name)},'{timestamp}',({_step_str(author)}),"
            "('Wavenumber'),'geometer.micro_step','geometer','');",
            f"FILE_SCHEMA(('{schema_decl}'));",
            "ENDSEC;",
            "DATA;",
        )
        return "\n".join((*header, *self._lines, "ENDSEC;", "END-ISO-10303-21;", ""))


class _AssemblyState:
    def __init__(self, schema: StepSchema, enable_instancing: bool, min_instance_count: int) -> None:
        self.builder = _StepBuilder(schema=schema)
        self.enable_instancing = enable_instancing
        self.min_instance_count = min_instance_count
        self.explicit_proto_cache: dict[int, tuple[int, int]] = {}
        self.auto_proto_cache: dict[tuple[object, ...], tuple[int, int]] = {}
        self.auto_groups: dict[tuple[object, ...], int] = defaultdict(int)
        self.body_canon: list[list[tuple[tuple[object, ...] | None, StepShape2D, StepTransform2D | None]]] = []
        self.prototype_count = 0
        self.instance_count = 0
        self.unique_solid_count = 0
        self.total_solid_count = 0
        self.occ_counter = 0

    def prescan(self, body: StepBody) -> None:
        entries: list[tuple[tuple[object, ...] | None, StepShape2D, StepTransform2D | None]] = []
        if self.enable_instancing and body.shapes:
            ck = _color_key(body.color_rgb, body.opacity)
            zk = (_q(body.z0_mm), _q(body.z1_mm))
            for shape in body.shapes:
                canon = _canonicalize_shape(shape)
                if canon is None:
                    entries.append((None, shape, None))
                else:
                    skey, cshape, xform = canon
                    full_key: tuple[object, ...] = (ck, zk, skey)
                    self.auto_groups[full_key] += 1
                    entries.append((full_key, cshape, xform))
        self.body_canon.append(entries)
        for child in body.children:
            self.prescan(child)

    def _get_explicit_proto(self, proto: StepPrototype) -> tuple[int, int] | None:
        key = id(proto)
        if (cached := self.explicit_proto_cache.get(key)) is not None:
            return cached
        emitted = self.builder.emit_leaf_part(
            name=proto.name,
            color_rgb=proto.color_rgb,
            opacity=proto.opacity,
            z0=proto.z0_mm,
            z1=proto.z1_mm,
            shapes=proto.shapes,
        )
        if emitted is None:
            return None
        pd, sr, n_solids = emitted
        self.explicit_proto_cache[key] = (pd, sr)
        self.prototype_count += 1
        self.total_solid_count += n_solids
        return pd, sr

    def _partition(
        self, body: StepBody, slot: int
    ) -> tuple[list[StepShape2D], list[tuple[tuple[object, ...], StepShape2D, StepTransform2D]]]:
        unique_shapes: list[StepShape2D] = []
        auto_occ: list[tuple[tuple[object, ...], StepShape2D, StepTransform2D]] = []
        entries = self.body_canon[slot]
        if self.enable_instancing and entries:
            for idx, (full_key, cshape, xform) in enumerate(entries):
                if (
                    full_key is not None
                    and xform is not None
                    and self.auto_groups[full_key] >= self.min_instance_count
                ):
                    auto_occ.append((full_key, cshape, xform))
                else:
                    unique_shapes.append(body.shapes[idx])
        else:
            unique_shapes.extend(body.shapes)
        return unique_shapes, auto_occ

    def emit_body(self, body: StepBody, cursor: list[int]) -> tuple[int, int] | None:
        slot = cursor[0]
        cursor[0] += 1
        unique_shapes, auto_occ = self._partition(body, slot)
        if not (auto_occ or body.instances or body.children):
            emitted = self.builder.emit_leaf_part(
                name=body.name,
                color_rgb=body.color_rgb,
                opacity=body.opacity,
                z0=body.z0_mm,
                z1=body.z1_mm,
                shapes=tuple(unique_shapes),
            )
            if emitted is None:
                return None
            pd, sr, n_solids = emitted
            self.unique_solid_count += n_solids
            self.total_solid_count += n_solids
            return pd, sr

        child_links: list[tuple[int, int, StepTransform2D, str]] = []
        if unique_shapes:
            emitted = self.builder.emit_leaf_part(
                name=f"{body.name}_geometry",
                color_rgb=body.color_rgb,
                opacity=body.opacity,
                z0=body.z0_mm,
                z1=body.z1_mm,
                shapes=tuple(unique_shapes),
            )
            if emitted is not None:
                u_pd, u_sr, n_solids = emitted
                self.unique_solid_count += n_solids
                self.total_solid_count += n_solids
                child_links.append((u_pd, u_sr, StepTransform2D(), f"{body.name}_geometry"))
        self._emit_auto_occurrences(body, auto_occ, child_links)
        self._emit_explicit_instances(body, child_links)
        for child in body.children:
            if (child_res := self.emit_body(child, cursor)) is not None:
                child_links.append((child_res[0], child_res[1], StepTransform2D(), child.name))
        if not child_links:
            return None
        asm = self.builder.create_assembly_node(body.name)
        for c_pd, c_sr, xform, occ_name in child_links:
            self.occ_counter += 1
            self.builder.add_assembly_occurrence(asm, (c_pd, c_sr), xform, str(self.occ_counter), occ_name)
        return asm

    def _emit_auto_occurrences(
        self,
        body: StepBody,
        auto_occ: list[tuple[tuple[object, ...], StepShape2D, StepTransform2D]],
        child_links: list[tuple[int, int, StepTransform2D, str]],
    ) -> None:
        for full_key, cshape, xform in auto_occ:
            proto_pair = self.auto_proto_cache.get(full_key)
            if proto_pair is None:
                emitted = self.builder.emit_leaf_part(
                    name=f"{body.name}_proto_{self.prototype_count + 1}",
                    color_rgb=body.color_rgb,
                    opacity=body.opacity,
                    z0=body.z0_mm,
                    z1=body.z1_mm,
                    shapes=(cshape,),
                )
                if emitted is None:
                    continue
                p_pd, p_sr, n_solids = emitted
                proto_pair = (p_pd, p_sr)
                self.auto_proto_cache[full_key] = proto_pair
                self.prototype_count += 1
                self.total_solid_count += n_solids
            self.instance_count += 1
            child_links.append((proto_pair[0], proto_pair[1], xform, f"{body.name}_inst_{self.instance_count}"))

    def _emit_explicit_instances(
        self, body: StepBody, child_links: list[tuple[int, int, StepTransform2D, str]]
    ) -> None:
        for inst in body.instances:
            if (proto_pair := self._get_explicit_proto(inst.prototype)) is None:
                continue
            self.instance_count += 1
            occ_label = inst.name or f"{inst.prototype.name}_{self.instance_count}"
            child_links.append((proto_pair[0], proto_pair[1], inst.transform, occ_label))


def build_micro_step(
    *,
    model_name: str,
    bodies: tuple[StepBody, ...] | list[StepBody],
    schema: StepSchema = "ap242",
    enable_instancing: bool = True,
    min_instance_count: int = 2,
) -> tuple[str, MicroStepStats]:
    """Build a complete ISO 10303-21 STEP string and summary statistics."""
    if schema not in ("ap242", "ap214"):
        raise ValueError(f"Unsupported STEP schema {schema!r}; expected 'ap242' or 'ap214'")
    state = _AssemblyState(schema, enable_instancing, min_instance_count)
    for body in bodies:
        state.prescan(body)
    cursor = [0]
    emitted_roots: list[tuple[int, int, str]] = []
    for body in bodies:
        if (res := state.emit_body(body, cursor)) is not None:
            emitted_roots.append((res[0], res[1], body.name))
    if len(emitted_roots) > 1 or (len(emitted_roots) == 1 and emitted_roots[0][2] != model_name):
        root = state.builder.create_assembly_node(model_name)
        for c_pd, c_sr, bname in emitted_roots:
            state.occ_counter += 1
            state.builder.add_assembly_occurrence(
                root, (c_pd, c_sr), StepTransform2D(), str(state.occ_counter), bname
            )
    text = state.builder.finish(model_name=model_name)
    stats = MicroStepStats(
        schema=schema,
        entity_count=state.builder.entity_count,
        solid_count=state.total_solid_count,
        prototype_count=state.prototype_count,
        instance_count=state.instance_count,
        unique_solid_count=state.unique_solid_count,
        byte_length=len(text.encode("utf-8")),
    )
    return text, stats


def write_micro_step(
    output_path: str | Path,
    *,
    model_name: str,
    bodies: tuple[StepBody, ...] | list[StepBody],
    schema: StepSchema = "ap242",
    enable_instancing: bool = True,
    min_instance_count: int = 2,
) -> MicroStepStats:
    """Write an ISO 10303-21 STEP file to ``output_path`` and return stats."""
    text, stats = build_micro_step(
        model_name=model_name,
        bodies=bodies,
        schema=schema,
        enable_instancing=enable_instancing,
        min_instance_count=min_instance_count,
    )
    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8", newline="\n")
    return stats


__all__ = [
    "MicroStepStats",
    "RgbColor",
    "StepAnnulus",
    "StepArcSegment",
    "StepBody",
    "StepDisk",
    "StepExtrusionProfile",
    "StepInstance",
    "StepPoint2D",
    "StepPrototype",
    "StepRing",
    "StepSchema",
    "StepShape2D",
    "StepTransform2D",
    "build_micro_step",
    "parse_hex_color",
    "write_micro_step",
]
