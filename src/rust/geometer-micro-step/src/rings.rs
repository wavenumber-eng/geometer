//! Numeric formatting, analytic ring sanitization, and canonical shape keys
//! for Micro-STEP instancing.

use std::f64::consts::{PI, TAU};

use crate::{
    StepAnnulus, StepArcSegment, StepDisk, StepExtrusionProfile, StepPoint2D, StepRing,
    StepShape2D, StepTransform2D,
};

pub(crate) const EPS_DIST: f64 = 2e-5;
pub(crate) const EPS_ANGLE: f64 = 1e-6;
const QUANT_SCALE: f64 = 100_000.0;

/// Format a STEP REAL compactly and deterministically.
pub(crate) fn fmt_num(value: f64) -> String {
    if !value.is_finite() || value.abs() < 5e-10 {
        return "0.".to_owned();
    }
    let raw = format!("{value:.6}");
    let trimmed = raw.trim_end_matches('0');
    if trimmed.is_empty() || trimmed == "-0." || trimmed == "-0" {
        return "0.".to_owned();
    }
    if trimmed.contains('.') {
        trimmed.to_owned()
    } else {
        format!("{trimmed}.")
    }
}

/// Format a clamped color channel (`0.0..=1.0`) as a STEP REAL.
pub(crate) fn fmt_color(value: f64) -> String {
    let clamped = value.clamp(0.0, 1.0);
    if clamped.abs() < 1e-7 {
        return "0.".to_owned();
    }
    let raw = format!("{clamped:.6}");
    let trimmed = raw.trim_end_matches('0');
    if trimmed.contains('.') {
        trimmed.to_owned()
    } else {
        format!("{trimmed}.")
    }
}

/// Escape an ASCII-safe ISO 10303-21 string literal (escaped apostrophes and backslashes).
pub(crate) fn step_str(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 2);
    out.push('\'');
    for ch in value.chars() {
        let code = ch as u32;
        if (32..=126).contains(&code) {
            if ch == '\'' {
                out.push('\'');
            } else if ch == '\\' {
                out.push('\\');
            }
            out.push(ch);
        } else {
            out.push('_');
        }
    }
    out.push('\'');
    out
}

/// Euclidean distance between two 2D points in millimetres.
#[must_use]
pub fn dist2d(a: StepPoint2D, b: StepPoint2D) -> f64 {
    (b[0] - a[0]).hypot(b[1] - a[1])
}

/// Return `(start_angle_rad, signed_sweep_rad, radius)` for an arc from `p0` to `p1`.
#[must_use]
pub fn arc_sweep_rad(
    p0: StepPoint2D,
    p1: StepPoint2D,
    center: StepPoint2D,
    clockwise: bool,
) -> (f64, f64, f64) {
    let dx0 = p0[0] - center[0];
    let dy0 = p0[1] - center[1];
    let dx1 = p1[0] - center[0];
    let dy1 = p1[1] - center[1];
    let radius = 0.5 * (dx0.hypot(dy0) + dx1.hypot(dy1));
    let a0 = dy0.atan2(dx0);
    let a1 = dy1.atan2(dx1);
    if clockwise {
        let mut delta = (a0 - a1).rem_euclid(TAU);
        if delta < EPS_ANGLE {
            delta = TAU;
        }
        (a0, -delta, radius)
    } else {
        let mut delta = (a1 - a0).rem_euclid(TAU);
        if delta < EPS_ANGLE {
            delta = TAU;
        }
        (a0, delta, radius)
    }
}

/// Exact signed area of a closed line+arc ring (`+` CCW, `-` CW).
#[must_use]
pub fn ring_signed_area(ring: &StepRing) -> f64 {
    let n = ring.points.len();
    let mut area2 = 0.0;
    for i in 0..n {
        let p0 = ring.points[i];
        let p1 = ring.points[(i + 1) % n];
        area2 += p0[0] * p1[1] - p1[0] * p0[1];
        if let Some(seg) = ring.segs[i] {
            let (_, sweep, radius) = arc_sweep_rad(p0, p1, seg.center, seg.clockwise);
            area2 += radius * radius * (sweep - sweep.sin());
        }
    }
    0.5 * area2
}

/// Reverse traversal order of a ring (CCW <-> CW).
#[must_use]
pub fn reverse_ring(ring: &StepRing) -> StepRing {
    let n = ring.points.len();
    let mut rev_pts = Vec::with_capacity(n);
    let mut rev_segs = Vec::with_capacity(n);
    for i in (0..n).rev() {
        rev_pts.push(ring.points[(i + 1) % n]);
        rev_segs.push(ring.segs[i].map(|seg| StepArcSegment {
            center: seg.center,
            clockwise: !seg.clockwise,
        }));
    }
    StepRing {
        points: rev_pts,
        segs: rev_segs,
    }
}

/// Represent a full circle as two exact 180-degree semicircular arcs.
#[must_use]
pub fn disk_to_ring(cx: f64, cy: f64, radius: f64, want_ccw: bool) -> StepRing {
    let seg = Some(StepArcSegment::new([cx, cy], !want_ccw));
    StepRing {
        points: vec![[cx + radius, cy], [cx - radius, cy]],
        segs: vec![seg, seg],
    }
}

fn recompute_equidistant_center(
    p0: StepPoint2D,
    p1: StepPoint2D,
    approx_center: StepPoint2D,
    radius: f64,
) -> StepPoint2D {
    let mx = 0.5 * (p0[0] + p1[0]);
    let my = 0.5 * (p0[1] + p1[1]);
    let dx = p1[0] - p0[0];
    let dy = p1[1] - p0[1];
    let chord = dx.hypot(dy);
    if chord < EPS_DIST {
        return approx_center;
    }
    let nx = -dy / chord;
    let ny = dx / chord;
    let half_chord = 0.5 * chord;
    let proj = (approx_center[0] - mx) * nx + (approx_center[1] - my) * ny;
    if radius > half_chord {
        let h = (radius * radius - half_chord * half_chord).max(0.0).sqrt();
        let sign = if proj >= 0.0 { 1.0 } else { -1.0 };
        [mx + sign * h * nx, my + sign * h * ny]
    } else {
        [mx + proj * nx, my + proj * ny]
    }
}

fn push_sanitized_arc(
    p0: StepPoint2D,
    p1: StepPoint2D,
    seg: StepArcSegment,
    clean_pts: &mut Vec<StepPoint2D>,
    clean_segs: &mut Vec<Option<StepArcSegment>>,
) {
    let (mut a0, mut sweep, mut radius) = arc_sweep_rad(p0, p1, seg.center, seg.clockwise);
    if radius < EPS_DIST {
        if dist2d(p0, p1) >= EPS_DIST {
            clean_pts.push(p0);
            clean_segs.push(None);
        }
        return;
    }
    if sweep.abs() * radius < EPS_DIST {
        return;
    }
    let mut center = seg.center;
    let r0 = dist2d(p0, center);
    let r1 = dist2d(p1, center);
    if (r0 - r1).abs() > 1e-5 && dist2d(p0, p1) > EPS_DIST {
        center = recompute_equidistant_center(p0, p1, center, radius);
        (a0, sweep, radius) = arc_sweep_rad(p0, p1, center, seg.clockwise);
    }
    if sweep.abs() > PI + 1e-5 {
        let parts = if sweep.abs() <= TAU + 1e-5 { 2 } else { 3 };
        for k in 0..parts {
            let sp = if k == 0 {
                p0
            } else {
                let ang = a0 + sweep * (f64::from(k) / f64::from(parts));
                [
                    center[0] + radius * ang.cos(),
                    center[1] + radius * ang.sin(),
                ]
            };
            clean_pts.push(sp);
            clean_segs.push(Some(StepArcSegment::new(center, seg.clockwise)));
        }
    } else {
        clean_pts.push(p0);
        clean_segs.push(Some(StepArcSegment::new(center, seg.clockwise)));
    }
}

fn collapse_degenerate_lines(
    clean_pts: &mut Vec<StepPoint2D>,
    clean_segs: &mut Vec<Option<StepArcSegment>>,
) {
    if clean_pts.len() < 2 {
        return;
    }
    let mut out_pts: Vec<StepPoint2D> = Vec::with_capacity(clean_pts.len());
    let mut out_segs: Vec<Option<StepArcSegment>> = Vec::with_capacity(clean_segs.len());
    for (pt, seg) in clean_pts.iter().copied().zip(clean_segs.iter().copied()) {
        while let (Some(&prev_pt), Some(prev_seg)) = (out_pts.last(), out_segs.last()) {
            if prev_seg.is_none() && dist2d(prev_pt, pt) < EPS_DIST {
                out_pts.pop();
                out_segs.pop();
            } else {
                break;
            }
        }
        out_pts.push(pt);
        out_segs.push(seg);
    }
    while out_pts.len() >= 2 {
        let last = out_pts.len() - 1;
        if out_segs[last].is_none() && dist2d(out_pts[last], out_pts[0]) < EPS_DIST {
            out_pts.pop();
            out_segs.pop();
        } else {
            break;
        }
    }
    *clean_pts = out_pts;
    *clean_segs = out_segs;
}

fn collect_sanitized_edges(ring: &StepRing) -> (Vec<StepPoint2D>, Vec<Option<StepArcSegment>>) {
    let n = ring.points.len();
    let mut clean_pts = Vec::with_capacity(n);
    let mut clean_segs = Vec::with_capacity(n);
    for i in 0..n {
        let p0 = ring.points[i];
        let p1 = ring.points[(i + 1) % n];
        match ring.segs[i] {
            None if dist2d(p0, p1) >= EPS_DIST => {
                clean_pts.push(p0);
                clean_segs.push(None);
            }
            None => {}
            Some(seg) => push_sanitized_arc(p0, p1, seg, &mut clean_pts, &mut clean_segs),
        }
    }
    collapse_degenerate_lines(&mut clean_pts, &mut clean_segs);
    (clean_pts, clean_segs)
}

pub(crate) fn sanitize_and_orient_ring(ring: &StepRing, want_ccw: bool) -> Option<StepRing> {
    let (clean_pts, clean_segs) = collect_sanitized_edges(ring);
    let degenerate_two_line =
        clean_pts.len() == 2 && clean_segs[0].is_none() && clean_segs[1].is_none();
    if clean_pts.len() < 2 || degenerate_two_line {
        return None;
    }
    let result = StepRing {
        points: clean_pts,
        segs: clean_segs,
    };
    let area = ring_signed_area(&result);
    if area.abs() < 1e-10 {
        return None;
    }
    let flip = (want_ccw && area < 0.0) || (!want_ccw && area > 0.0);
    Some(if flip { reverse_ring(&result) } else { result })
}

pub(crate) fn shape_to_rings(shape: &StepShape2D) -> Option<(StepRing, Vec<StepRing>)> {
    match shape {
        StepShape2D::Disk(d) => {
            if d.radius <= EPS_DIST {
                return None;
            }
            Some((disk_to_ring(d.cx, d.cy, d.radius, true), Vec::new()))
        }
        StepShape2D::Annulus(a) => {
            if a.outer_radius <= EPS_DIST || a.inner_radius >= a.outer_radius - EPS_DIST {
                return None;
            }
            let outer = disk_to_ring(a.cx, a.cy, a.outer_radius, true);
            if a.inner_radius <= EPS_DIST {
                return Some((outer, Vec::new()));
            }
            let inner = disk_to_ring(a.cx, a.cy, a.inner_radius, false);
            Some((outer, vec![inner]))
        }
        StepShape2D::Profile(p) => {
            let outer = sanitize_and_orient_ring(&p.outer, true)?;
            let holes = p
                .holes
                .iter()
                .filter_map(|h| sanitize_and_orient_ring(h, false))
                .collect();
            Some((outer, holes))
        }
    }
}

#[allow(
    clippy::cast_possible_truncation,
    reason = "quantized mm coordinates fit safely within i64"
)]
pub(crate) fn quantize(value: f64) -> i64 {
    (value * QUANT_SCALE).round() as i64
}

#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub(crate) enum CanonSegKey {
    Line(i64, i64),
    Arc(i64, i64, i64, i64, bool),
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(crate) enum ShapeCanonKey {
    Disk(i64),
    Annulus(i64, i64),
    Profile(Vec<CanonSegKey>, Vec<Vec<CanonSegKey>>),
}

fn rotate_pt(pt: StepPoint2D, cos_a: f64, sin_a: f64) -> StepPoint2D {
    [pt[0] * cos_a - pt[1] * sin_a, pt[0] * sin_a + pt[1] * cos_a]
}

fn xform_ring_local(
    ring: &StepRing,
    start_idx: usize,
    center: StepPoint2D,
    cos_a: f64,
    sin_a: f64,
) -> (StepRing, Vec<CanonSegKey>) {
    let m = ring.points.len();
    let mut pts_local = Vec::with_capacity(m);
    let mut segs_local = Vec::with_capacity(m);
    let mut key_items = Vec::with_capacity(m);
    for k in 0..m {
        let idx = (start_idx + k) % m;
        let p = ring.points[idx];
        let local = rotate_pt([p[0] - center[0], p[1] - center[1]], cos_a, sin_a);
        pts_local.push(local);
        match ring.segs[idx] {
            None => {
                segs_local.push(None);
                key_items.push(CanonSegKey::Line(quantize(local[0]), quantize(local[1])));
            }
            Some(seg) => {
                let ac = rotate_pt(
                    [seg.center[0] - center[0], seg.center[1] - center[1]],
                    cos_a,
                    sin_a,
                );
                segs_local.push(Some(StepArcSegment::new(ac, seg.clockwise)));
                key_items.push(CanonSegKey::Arc(
                    quantize(local[0]),
                    quantize(local[1]),
                    quantize(ac[0]),
                    quantize(ac[1]),
                    seg.clockwise,
                ));
            }
        }
    }
    (
        StepRing {
            points: pts_local,
            segs: segs_local,
        },
        key_items,
    )
}

fn longest_canonical_edge(outer: &StepRing) -> (usize, f64) {
    let (mut best_len, mut best_idx, mut best_angle) = (-1.0, 0usize, 0.0);
    let n = outer.points.len();
    for i in 0..n {
        let (p0, p1) = (outer.points[i], outer.points[(i + 1) % n]);
        let score = dist2d(p0, p1) + if outer.segs[i].is_none() { 1000.0 } else { 0.0 };
        if score > best_len + 1e-6 {
            best_len = score;
            best_idx = i;
            best_angle = (p1[1] - p0[1]).atan2(p1[0] - p0[0]);
        }
    }
    let rot_deg = best_angle.to_degrees().rem_euclid(360.0);
    let clean_rot = if (rot_deg - 360.0).abs() < 1e-6 || rot_deg.abs() < 1e-6 {
        0.0
    } else {
        rot_deg
    };
    (best_idx, clean_rot)
}

fn canonicalize_profile(
    profile: &StepExtrusionProfile,
) -> Option<(ShapeCanonKey, StepShape2D, StepTransform2D)> {
    if profile.outer.points.len() > 32
        || profile.holes.len() > 4
        || profile.holes.iter().any(|h| h.points.len() > 16)
    {
        return None;
    }
    let (outer, holes) = shape_to_rings(&StepShape2D::Profile(profile.clone()))?;
    let (mut min_x, mut max_x) = (f64::INFINITY, f64::NEG_INFINITY);
    let (mut min_y, mut max_y) = (f64::INFINITY, f64::NEG_INFINITY);
    for p in &outer.points {
        min_x = min_x.min(p[0]);
        max_x = max_x.max(p[0]);
        min_y = min_y.min(p[1]);
        max_y = max_y.max(p[1]);
    }
    let center = [0.5 * (min_x + max_x), 0.5 * (min_y + max_y)];
    let (best_idx, rot_deg) = longest_canonical_edge(&outer);
    let (sin_a, cos_a) = (-rot_deg).to_radians().sin_cos();

    let (canon_outer, outer_key) = xform_ring_local(&outer, best_idx, center, cos_a, sin_a);
    let mut canon_holes = Vec::with_capacity(holes.len());
    let mut hole_keys = Vec::with_capacity(holes.len());
    for hole in &holes {
        let (ch, hk) = xform_ring_local(hole, 0, center, cos_a, sin_a);
        canon_holes.push(ch);
        hole_keys.push(hk);
    }
    hole_keys.sort();
    Some((
        ShapeCanonKey::Profile(outer_key, hole_keys),
        StepShape2D::Profile(StepExtrusionProfile {
            outer: canon_outer,
            holes: canon_holes,
        }),
        StepTransform2D {
            x: center[0],
            y: center[1],
            z: 0.0,
            rotation_deg: rot_deg,
        },
    ))
}

#[allow(
    clippy::cast_precision_loss,
    reason = "quantized mm radii fit cleanly in f64"
)]
pub(crate) fn canonicalize_shape(
    shape: &StepShape2D,
) -> Option<(ShapeCanonKey, StepShape2D, StepTransform2D)> {
    match shape {
        StepShape2D::Disk(d) => {
            if d.radius <= EPS_DIST {
                return None;
            }
            let rq = quantize(d.radius);
            Some((
                ShapeCanonKey::Disk(rq),
                StepShape2D::Disk(StepDisk {
                    cx: 0.0,
                    cy: 0.0,
                    radius: (rq as f64) / QUANT_SCALE,
                }),
                StepTransform2D {
                    x: d.cx,
                    y: d.cy,
                    ..StepTransform2D::default()
                },
            ))
        }
        StepShape2D::Annulus(a) => {
            if a.outer_radius <= EPS_DIST || a.inner_radius >= a.outer_radius - EPS_DIST {
                return None;
            }
            if a.inner_radius <= EPS_DIST {
                return canonicalize_shape(&StepShape2D::Disk(StepDisk {
                    cx: a.cx,
                    cy: a.cy,
                    radius: a.outer_radius,
                }));
            }
            let roq = quantize(a.outer_radius);
            let riq = quantize(a.inner_radius);
            Some((
                ShapeCanonKey::Annulus(roq, riq),
                StepShape2D::Annulus(StepAnnulus {
                    cx: 0.0,
                    cy: 0.0,
                    outer_radius: (roq as f64) / QUANT_SCALE,
                    inner_radius: (riq as f64) / QUANT_SCALE,
                }),
                StepTransform2D {
                    x: a.cx,
                    y: a.cy,
                    ..StepTransform2D::default()
                },
            ))
        }
        StepShape2D::Profile(p) => canonicalize_profile(p),
    }
}
