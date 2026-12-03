#include "illustration_curves.h"
#include "illustration_curves_internal.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <limits>
#include <stdexcept>
#include <unordered_map>
#include <utility>

namespace geometer::illustration_detail
{
namespace
{

// Eligible circular-arc radius bounds in millimeters (10 um .. 500 mm).
constexpr double kMinArcRadiusMm = 0.01;
constexpr double kMaxArcRadiusMm = 500.0;
// Maximum vertex turning angle inside a smooth arc span (keeps sharp corners crisp).
constexpr double kMaxLocalTurnRad = 35.0 * kPi / 180.0;
// Minimum total angular sweep of a single fitted minor arc.
constexpr double kMinArcSweepRad = 15.0 * kPi / 180.0;
// Maximum chord half-angle per segment inside a circular arc (< 15 deg rejects regular 12-gons
// while accepting OCCT's default 0.5 rad = 28.65 deg angular deflection).
constexpr double kMaxChordHalfAngleRad = 14.75 * kPi / 180.0;
// Absolute upper bound on chord-to-arc bulge in millimeters (50 um) for coarse-mesh cylinders.
constexpr double kMaxChordBulgeCapMm = 0.05;
// Minimum segment count required before replacing a polyline run with one circular arc.
constexpr std::size_t kMinArcSegments = 3;
// Upper bound on greedy arc lookahead segments.
constexpr std::size_t kMaxArcLookahead = 128;

struct ChainSegment
{
    Vec2 a;
    Vec2 b;
    QuantizedKey ak;
    QuantizedKey bk;
};

double turn_angle_at(Vec2 prev, Vec2 curr, Vec2 next)
{
    const double v1x = curr[0] - prev[0];
    const double v1y = curr[1] - prev[1];
    const double v2x = next[0] - curr[0];
    const double v2y = next[1] - curr[1];
    const double l1 = std::hypot(v1x, v1y);
    const double l2 = std::hypot(v2x, v2y);
    if (l1 <= 1.0e-12 || l2 <= 1.0e-12)
        return kPi;
    const double cos_a = clamp((v1x * v2x + v1y * v2y) / (l1 * l2), -1.0, 1.0);
    return std::acos(cos_a);
}

bool has_sharp_corner(const std::vector<Vec2>& pts, std::size_t start, std::size_t end)
{
    for (std::size_t i = start; i + 2 <= end; ++i)
    {
        const double v1x = pts[i + 1][0] - pts[i][0];
        const double v1y = pts[i + 1][1] - pts[i][1];
        const double v2x = pts[i + 2][0] - pts[i + 1][0];
        const double v2y = pts[i + 2][1] - pts[i + 1][1];
        const double l1 = std::hypot(v1x, v1y);
        const double l2 = std::hypot(v2x, v2y);
        if (l1 <= 1.0e-6 || l2 <= 1.0e-6)
            return true;
        const double cos_a = clamp((v1x * v2x + v1y * v2y) / (l1 * l2), -1.0, 1.0);
        if (std::acos(cos_a) > kMaxLocalTurnRad)
            return true;
    }
    return false;
}

enum class SpanFitStatus
{
    Accepted,
    TooShallow,
    HardReject,
};

struct SpanFitResult
{
    SpanFitStatus status = SpanFitStatus::HardReject;
    FittedArc arc;
};

SpanFitResult test_arc_span(const std::vector<Vec2>& pts, std::size_t start, std::size_t end,
                            double arc_tolerance_mm)
{
    const std::size_t n = end - start + 1;
    if (n < kMinArcSegments + 1)
        return {SpanFitStatus::HardReject, {}};
    const Vec2 a = pts[start];
    const Vec2 b = pts[end];
    const double vx = b[0] - a[0];
    const double vy = b[1] - a[1];
    const double chord = std::hypot(vx, vy);
    if (chord <= 2.0e-6)
        return {SpanFitStatus::HardReject, {}};

    // Collect segment lengths and check local turn angles/consistency upfront.
    std::vector<double> seg_lens;
    seg_lens.reserve(n - 1);
    double total_len = 0.0;
    int turn_sign = 0;
    for (std::size_t k = 0; k + 1 < n; ++k)
    {
        const Vec2 p0 = pts[start + k];
        const Vec2 p1 = pts[start + k + 1];
        const double len = std::hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (len <= 1.0e-6)
            return {SpanFitStatus::HardReject, {}};
        seg_lens.push_back(len);
        total_len += len;
        if (k > 0)
        {
            const Vec2 pm = pts[start + k - 1];
            const double v1x = p0[0] - pm[0];
            const double v1y = p0[1] - pm[1];
            const double v2x = p1[0] - p0[0];
            const double v2y = p1[1] - p0[1];
            const double l1 = seg_lens[k - 1];
            const double local_cross = v1x * v2y - v1y * v2x;
            const double eps_cross = 1.0e-9 * l1 * len;
            if (local_cross > eps_cross)
            {
                if (turn_sign < 0)
                    return {SpanFitStatus::HardReject, {}};
                turn_sign = 1;
            }
            else if (local_cross < -eps_cross)
            {
                if (turn_sign > 0)
                    return {SpanFitStatus::HardReject, {}};
                turn_sign = -1;
            }
            const double cos_a = clamp((v1x * v2x + v1y * v2y) / (l1 * len), -1.0, 1.0);
            if (std::acos(cos_a) > kMaxLocalTurnRad)
                return {SpanFitStatus::HardReject, {}};
        }
    }

    if (turn_sign == 0)
        return {SpanFitStatus::TooShallow, {}};

    // 1-DOF endpoint-constrained circle fit in chord-local coordinates:
    // origin M = (a+b)/2, +x along (b-a), +y along left normal n = (-uy, ux).
    // Any circle passing through a=(-h0, 0) and b=(+h0, 0) has center (0, t), R = hypot(h0, t).
    const double h0 = 0.5 * chord;
    const double mx = 0.5 * (a[0] + b[0]);
    const double my = 0.5 * (a[1] + b[1]);
    const double ux = vx / chord;
    const double uy = vy / chord;
    const double nx = -uy;
    const double ny = ux;

    std::vector<double> lx(n - 2);
    std::vector<double> ly(n - 2);
    std::vector<double> weights(n - 2);
    double sum_wqy = 0.0;
    double sum_wqq = 0.0;
    for (std::size_t k = 1; k + 1 < n; ++k)
    {
        const double dx = pts[start + k][0] - mx;
        const double dy = pts[start + k][1] - my;
        const double xk = dx * ux + dy * uy;
        const double yk = dx * nx + dy * ny;
        const double wk = 0.5 * (seg_lens[k - 1] + seg_lens[k]);
        const double qk = xk * xk + yk * yk - h0 * h0;
        lx[k - 1] = xk;
        ly[k - 1] = yk;
        weights[k - 1] = wk;
        sum_wqy += wk * qk * yk;
        sum_wqq += wk * qk * qk;
    }

    if (sum_wqq <= 1.0e-24)
        return {SpanFitStatus::HardReject, {}};
    const double beta = sum_wqy / sum_wqq;
    if (!std::isfinite(beta))
        return {SpanFitStatus::HardReject, {}};
    if (std::abs(beta) < 0.5 / kMaxArcRadiusMm)
        return {SpanFitStatus::TooShallow, {}};

    double t = 0.5 / beta;

    // Refine `t` with 3 iterations of chord-weighted 1D Gauss-Newton on exact radial error.
    for (int iter = 0; iter < 3; ++iter)
    {
        const double r = std::hypot(h0, t);
        double sum_eg = 0.0;
        double sum_gg = 0.0;
        bool valid = true;
        for (std::size_t idx = 0; idx < lx.size(); ++idx)
        {
            const double dy = ly[idx] - t;
            const double rk = std::hypot(lx[idx], dy);
            if (rk <= 1.0e-12)
            {
                valid = false;
                break;
            }
            const double ek = rk - r;
            const double gk = -dy / rk - t / r;
            const double wk = weights[idx];
            sum_eg += wk * ek * gk;
            sum_gg += wk * gk * gk;
        }
        if (!valid || sum_gg <= 1.0e-24)
            break;
        double dt = -sum_eg / sum_gg;
        const double max_step = std::max(0.5 * r, h0);
        dt = clamp(dt, -max_step, max_step);
        t += dt;
        if (std::abs(dt) <= 1.0e-12 * std::max(1.0, r))
            break;
    }

    const double radius = std::hypot(h0, t);
    if (!std::isfinite(radius) || radius < kMinArcRadiusMm)
        return {SpanFitStatus::HardReject, {}};
    if (radius > kMaxArcRadiusMm)
        return {SpanFitStatus::TooShallow, {}};
    if (radius <= chord * 0.501)
        return {SpanFitStatus::HardReject, {}};

    const bool clockwise = (t < 0.0);
    // Verify fitted arc orientation matches the polyline's interior turning direction.
    if ((clockwise && turn_sign > 0) || (!clockwise && turn_sign < 0))
        return {SpanFitStatus::HardReject, {}};

    const double rcx = mx + t * nx;
    const double rcy = my + t * ny;
    const double start_ang = std::atan2(a[1] - rcy, a[0] - rcx);
    const double end_ang = std::atan2(b[1] - rcy, b[0] - rcx);
    const double sweep = directed_sweep(start_ang, end_ang, clockwise);
    if (sweep > kMaxArcSweepRad)
        return {SpanFitStatus::HardReject, {}};

    // Honor caller arc_tolerance_mm verbatim down to the schema minimum (1e-6 mm).
    const double tol = std::min(arc_tolerance_mm, radius * 0.02);
    const double total_sagitta = radius - std::abs(t);
    const bool shallow = (sweep < kMinArcSweepRad || total_sagitta <= 2.0 * tol);

    std::vector<double> sorted_lens = seg_lens;
    const std::size_t mid_rank = sorted_lens.size() / 2;
    std::nth_element(sorted_lens.begin(),
                     sorted_lens.begin() + static_cast<std::ptrdiff_t>(mid_rank),
                     sorted_lens.end());
    const double median_len = sorted_lens[mid_rank];

    const double max_seg_len = 2.0 * radius * std::sin(kMaxChordHalfAngleRad);
    // Explicit finite upper bound on per-chord bulge: strict `tol` on small fillets, bounded
    // linearly up to 50 um for coarse-mesh large cylinders, always rejecting polygons & straight
    // walls.
    const double max_chord_bulge = std::max(tol, std::min(kMaxChordBulgeCapMm, 0.01 * radius));
    double prev_progress = 0.0;

    for (std::size_t k = 0; k + 1 < n; ++k)
    {
        const Vec2 p0 = pts[start + k];
        const Vec2 p1 = pts[start + k + 1];
        const double seg_len = seg_lens[k];

        // Reject spans dominated by a long straight edge paired with tiny fillet chords.
        if (!shallow && (seg_len > 0.45 * total_len || seg_len > 4.0 * median_len))
            return {SpanFitStatus::HardReject, {}};

        if (seg_len > max_seg_len)
            return {SpanFitStatus::HardReject, {}};

        // Exact closed-form Hausdorff bulge of segment (p0, p1) away from the fitted circular arc.
        const double sx = p1[0] - p0[0];
        const double sy = p1[1] - p0[1];
        const double s2 = sx * sx + sy * sy;
        const double u_star =
            clamp(((rcx - p0[0]) * sx + (rcy - p0[1]) * sy) / std::max(s2, 1.0e-24), 0.0, 1.0);
        const double closest_x = p0[0] + u_star * sx;
        const double closest_y = p0[1] + u_star * sy;
        const double r_min = std::hypot(closest_x - rcx, closest_y - rcy);
        const double chord_bulge = std::abs(radius - r_min);
        if (chord_bulge > max_chord_bulge)
            return {SpanFitStatus::HardReject, {}};
        if (!shallow && chord_bulge > 0.25 * total_sagitta)
            return {SpanFitStatus::HardReject, {}};

        if (k + 1 < n - 1)
        {
            const double err = std::abs(std::hypot(p1[0] - rcx, p1[1] - rcy) - radius);
            if (err > tol)
                return {SpanFitStatus::HardReject, {}};
            const double ang = std::atan2(p1[1] - rcy, p1[0] - rcx);
            const double progress = directed_sweep(start_ang, ang, clockwise);
            if (progress <= prev_progress || progress >= sweep)
                return {SpanFitStatus::HardReject, {}};
            prev_progress = progress;
        }
    }

    if (shallow)
        return {SpanFitStatus::TooShallow, {}};

    return {SpanFitStatus::Accepted, FittedArc{rcx, rcy, radius, sweep, clockwise}};
}

struct LongestArcMatch
{
    std::size_t end_index = 0;
    FittedArc arc;
};

std::optional<LongestArcMatch> find_longest_arc(const std::vector<Vec2>& pts, std::size_t start,
                                                double arc_tolerance_mm)
{
    const std::size_t max_end = std::min(start + kMaxArcLookahead, pts.size() - 1);
    std::optional<LongestArcMatch> best;
    std::size_t consecutive_misses = 0;
    const QuantizedKey start_key = quantize_point(pts[start]);

    for (std::size_t end = start + kMinArcSegments; end <= max_end; ++end)
    {
        if (quantize_point(pts[end]) == start_key)
            break;
        const SpanFitResult fit = test_arc_span(pts, start, end, arc_tolerance_mm);
        if (fit.status == SpanFitStatus::Accepted)
        {
            best = LongestArcMatch{end, fit.arc};
            consecutive_misses = 0;
        }
        else if (fit.status == SpanFitStatus::TooShallow)
        {
            // Finely tessellated true circle has not yet accumulated enough sweep/sagitta;
            // keep scanning forward instead of aborting prematurely.
            if (best)
            {
                ++consecutive_misses;
                if (consecutive_misses >= 2)
                    break;
            }
        }
        else if (best)
        {
            ++consecutive_misses;
            if (consecutive_misses >= 2)
                break;
        }
        else
        {
            if (end == start + kMinArcSegments && has_sharp_corner(pts, start, end))
                break;
            if (end >= start + kMinArcSegments + 1)
                break;
        }
    }
    return best;
}

// Try splitting a remaining smooth arc run into 2 equal halves or 3 equal thirds so closed circles
// (360 deg with <= 150 deg cap per arc -> 3 x 120 deg) never leave short straight stubs.
bool try_balanced_arc_split(const std::vector<Vec2>& pts, std::size_t start, std::size_t last_idx,
                            double arc_tolerance_mm, std::vector<FittedPrimitive>* out)
{
    const std::size_t span = last_idx - start;
    if (span >= 2 * kMinArcSegments)
    {
        const std::size_t mid = start + span / 2;
        const auto h1 = test_arc_span(pts, start, mid, arc_tolerance_mm);
        if (h1.status == SpanFitStatus::Accepted)
        {
            const auto h2 = test_arc_span(pts, mid, last_idx, arc_tolerance_mm);
            if (h2.status == SpanFitStatus::Accepted)
            {
                out->push_back(FittedPrimitive::make_arc(pts[start], pts[mid], h1.arc));
                out->push_back(FittedPrimitive::make_arc(pts[mid], pts[last_idx], h2.arc));
                return true;
            }
        }
    }
    if (span >= 3 * kMinArcSegments)
    {
        const std::size_t t1 = start + span / 3;
        const std::size_t t2 = start + (2 * span) / 3;
        const auto p1 = test_arc_span(pts, start, t1, arc_tolerance_mm);
        if (p1.status == SpanFitStatus::Accepted)
        {
            const auto p2 = test_arc_span(pts, t1, t2, arc_tolerance_mm);
            if (p2.status == SpanFitStatus::Accepted)
            {
                const auto p3 = test_arc_span(pts, t2, last_idx, arc_tolerance_mm);
                if (p3.status == SpanFitStatus::Accepted)
                {
                    out->push_back(FittedPrimitive::make_arc(pts[start], pts[t1], p1.arc));
                    out->push_back(FittedPrimitive::make_arc(pts[t1], pts[t2], p2.arc));
                    out->push_back(FittedPrimitive::make_arc(pts[t2], pts[last_idx], p3.arc));
                    return true;
                }
            }
        }
    }
    return false;
}

Vec2 eval_cubic(Vec2 p0, Vec2 c1, Vec2 c2, Vec2 p3, double u)
{
    const double t = 1.0 - u;
    const double b0 = t * t * t;
    const double b1 = 3.0 * t * t * u;
    const double b2 = 3.0 * t * u * u;
    const double b3 = u * u * u;
    return {b0 * p0[0] + b1 * c1[0] + b2 * c2[0] + b3 * p3[0],
            b0 * p0[1] + b1 * c1[1] + b2 * c2[1] + b3 * p3[1]};
}

Vec2 eval_cubic_d1(Vec2 p0, Vec2 c1, Vec2 c2, Vec2 p3, double u)
{
    const double t = 1.0 - u;
    const double k0 = 3.0 * t * t;
    const double k1 = 6.0 * t * u;
    const double k2 = 3.0 * u * u;
    return {k0 * (c1[0] - p0[0]) + k1 * (c2[0] - c1[0]) + k2 * (p3[0] - c2[0]),
            k0 * (c1[1] - p0[1]) + k1 * (c2[1] - c1[1]) + k2 * (p3[1] - c2[1])};
}

Vec2 eval_cubic_d2(Vec2 p0, Vec2 c1, Vec2 c2, Vec2 p3, double u)
{
    const double t = 1.0 - u;
    const double k0 = 6.0 * t;
    const double k1 = 6.0 * u;
    return {k0 * (c2[0] - 2.0 * c1[0] + p0[0]) + k1 * (p3[0] - 2.0 * c2[0] + c1[0]),
            k0 * (c2[1] - 2.0 * c1[1] + p0[1]) + k1 * (p3[1] - 2.0 * c2[1] + c1[1])};
}

double point_to_segment_dist(Vec2 p, Vec2 a, Vec2 b)
{
    const double dx = b[0] - a[0];
    const double dy = b[1] - a[1];
    const double l2 = dx * dx + dy * dy;
    if (l2 <= 1.0e-24)
        return std::hypot(p[0] - a[0], p[1] - a[1]);
    const double t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0.0, 1.0);
    return std::hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

bool normalize_vec(double vx, double vy, Vec2* out)
{
    const double len = std::hypot(vx, vy);
    if (!std::isfinite(len) || len <= 1.0e-12)
        return false;
    *out = {vx / len, vy / len};
    return true;
}

bool solve_schneider_cubic(const std::vector<Vec2>& pts, std::size_t start, std::size_t end,
                           const std::vector<double>& u, Vec2 t1, Vec2 t2, Vec2* c1_out,
                           Vec2* c2_out)
{
    const Vec2 p0 = pts[start];
    const Vec2 p3 = pts[end];
    const double chord = std::hypot(p3[0] - p0[0], p3[1] - p0[1]);
    if (chord <= 1.0e-6)
        return false;

    double c00 = 0.0;
    double c01 = 0.0;
    double c11 = 0.0;
    double x0 = 0.0;
    double x1 = 0.0;

    for (std::size_t idx = 0; idx < u.size(); ++idx)
    {
        const double uk = u[idx];
        const double tk = 1.0 - uk;
        const double b0 = tk * tk * tk;
        const double b1 = 3.0 * tk * tk * uk;
        const double b2 = 3.0 * tk * uk * uk;
        const double b3 = uk * uk * uk;

        const double a1x = t1[0] * b1;
        const double a1y = t1[1] * b1;
        const double a2x = t2[0] * b2;
        const double a2y = t2[1] * b2;

        c00 += a1x * a1x + a1y * a1y;
        c01 += a1x * a2x + a1y * a2y;
        c11 += a2x * a2x + a2y * a2y;

        const double base_x = (b0 + b1) * p0[0] + (b2 + b3) * p3[0];
        const double base_y = (b0 + b1) * p0[1] + (b2 + b3) * p3[1];
        const double rx = pts[start + idx][0] - base_x;
        const double ry = pts[start + idx][1] - base_y;

        x0 += a1x * rx + a1y * ry;
        x1 += a2x * rx + a2y * ry;
    }

    const double det = c00 * c11 - c01 * c01;
    double alpha1 = chord / 3.0;
    double alpha2 = chord / 3.0;
    if (std::abs(det) > 1.0e-18)
    {
        alpha1 = (c11 * x0 - c01 * x1) / det;
        alpha2 = (c00 * x1 - c01 * x0) / det;
    }

    const double min_alpha = 1.0e-6 * chord;
    const double max_alpha = 1.25 * chord;
    if (!std::isfinite(alpha1) || !std::isfinite(alpha2) || alpha1 < min_alpha ||
        alpha2 < min_alpha || alpha1 > max_alpha || alpha2 > max_alpha)
    {
        // Reject pathological negative or wildly looping handle lengths; fall back to
        // conservative Wu/Barsky 1/3 chord handles only if endpoint tangents point inward.
        const double d1 = (p3[0] - p0[0]) * t1[0] + (p3[1] - p0[1]) * t1[1];
        const double d2 = (p0[0] - p3[0]) * t2[0] + (p0[1] - p3[1]) * t2[1];
        if (d1 <= 0.0 || d2 <= 0.0)
            return false;
        alpha1 = chord / 3.0;
        alpha2 = chord / 3.0;
    }

    *c1_out = {p0[0] + alpha1 * t1[0], p0[1] + alpha1 * t1[1]};
    *c2_out = {p3[0] + alpha2 * t2[0], p3[1] + alpha2 * t2[1]};
    return std::isfinite((*c1_out)[0]) && std::isfinite((*c1_out)[1]) &&
           std::isfinite((*c2_out)[0]) && std::isfinite((*c2_out)[1]);
}

bool fit_cubic_recursive(const std::vector<Vec2>& pts, std::size_t start, std::size_t end, Vec2 t1,
                         Vec2 t2, double tol, int depth, std::vector<FittedPrimitive>* out)
{
    const std::size_t n = end - start + 1;
    if (n < kMinArcSegments + 1)
        return false;

    const Vec2 p0 = pts[start];
    const Vec2 p3 = pts[end];
    const double chord = std::hypot(p3[0] - p0[0], p3[1] - p0[1]);
    if (chord <= 2.0e-6)
        return false;

    // Require non-trivial curvature so straight runs stay straight lines.
    double max_sagitta = 0.0;
    for (std::size_t k = 1; k + 1 < n; ++k)
    {
        const double d = point_to_segment_dist(pts[start + k], p0, p3);
        if (d > max_sagitta)
            max_sagitta = d;
    }
    if (max_sagitta <= 2.0 * tol)
        return false;

    // Chord-length parameterization.
    std::vector<double> u(n, 0.0);
    double total_len = 0.0;
    for (std::size_t k = 1; k < n; ++k)
    {
        total_len += std::hypot(pts[start + k][0] - pts[start + k - 1][0],
                                pts[start + k][1] - pts[start + k - 1][1]);
        u[k] = total_len;
    }
    if (total_len <= 1.0e-6)
        return false;
    for (std::size_t k = 1; k + 1 < n; ++k)
        u[k] /= total_len;
    u.back() = 1.0;

    Vec2 c1;
    Vec2 c2;
    if (!solve_schneider_cubic(pts, start, end, u, t1, t2, &c1, &c2))
        return false;

    const auto evaluate_vertex_error = [&](Vec2 q1, Vec2 q2, const std::vector<double>& params,
                                           std::size_t* worst_idx_out) -> double
    {
        double worst_err = 0.0;
        std::size_t worst_idx = start + n / 2;
        for (std::size_t k = 1; k + 1 < n; ++k)
        {
            const Vec2 bp = eval_cubic(p0, q1, q2, p3, params[k]);
            const double err = std::hypot(bp[0] - pts[start + k][0], bp[1] - pts[start + k][1]);
            if (err > worst_err)
            {
                worst_err = err;
                worst_idx = start + k;
            }
        }
        if (worst_idx_out != nullptr)
            *worst_idx_out = worst_idx;
        return worst_err;
    };

    std::size_t split_idx = start + n / 2;
    double best_err = evaluate_vertex_error(c1, c2, u, &split_idx);

    // Up to 3 iterations of Newton-Raphson reparameterization when close to tolerance.
    for (int iter = 0; iter < 3 && best_err > tol && best_err < 8.0 * tol; ++iter)
    {
        std::vector<double> u_next = u;
        for (std::size_t k = 1; k + 1 < n; ++k)
        {
            const Vec2 bp = eval_cubic(p0, c1, c2, p3, u[k]);
            const Vec2 d1 = eval_cubic_d1(p0, c1, c2, p3, u[k]);
            const Vec2 d2 = eval_cubic_d2(p0, c1, c2, p3, u[k]);
            const double rx = bp[0] - pts[start + k][0];
            const double ry = bp[1] - pts[start + k][1];
            const double num = rx * d1[0] + ry * d1[1];
            const double den = d1[0] * d1[0] + d1[1] * d1[1] + rx * d2[0] + ry * d2[1];
            if (std::abs(den) > 1.0e-18)
            {
                const double lo = u_next[k - 1] + 1.0e-6;
                const double hi = u[k + 1] - 1.0e-6;
                if (lo < hi)
                    u_next[k] = clamp(u[k] - num / den, lo, hi);
            }
        }
        Vec2 nc1;
        Vec2 nc2;
        if (!solve_schneider_cubic(pts, start, end, u_next, t1, t2, &nc1, &nc2))
            break;
        std::size_t nsplit = split_idx;
        const double nerr = evaluate_vertex_error(nc1, nc2, u_next, &nsplit);
        if (nerr < best_err)
        {
            u = std::move(u_next);
            c1 = nc1;
            c2 = nc2;
            best_err = nerr;
            split_idx = nsplit;
        }
        else
        {
            break;
        }
    }

    if (best_err <= tol)
    {
        // Bidirectional chord-bulge guard: ensure the cubic never bulges away from any
        // covered raw chord beyond our bounded cap.
        const double max_bulge = std::min(kMaxChordBulgeCapMm, std::max(tol, 0.25 * max_sagitta));
        bool bulge_ok = true;
        for (std::size_t k = 0; k + 1 < n; ++k)
        {
            const Vec2 q0 = pts[start + k];
            const Vec2 q1 = pts[start + k + 1];
            const double umid = 0.5 * (u[k] + u[k + 1]);
            const Vec2 bmid = eval_cubic(p0, c1, c2, p3, umid);
            const double d_curve = point_to_segment_dist(bmid, q0, q1);
            if (d_curve > max_bulge)
            {
                bulge_ok = false;
                break;
            }
            const Vec2 cmid = {0.5 * (q0[0] + q1[0]), 0.5 * (q0[1] + q1[1])};
            const double seg_len = std::hypot(q1[0] - q0[0], q1[1] - q0[1]);
            const double d_mid = std::hypot(bmid[0] - cmid[0], bmid[1] - cmid[1]);
            if (d_mid > std::max(max_bulge, 0.35 * seg_len))
            {
                bulge_ok = false;
                break;
            }
        }
        if (bulge_ok)
        {
            out->push_back(FittedPrimitive::make_bezier(p0, c1, c2, p3));
            return true;
        }
    }

    // Recursively split at worst-error vertex with matched G1 unit tangent if span is large enough.
    if (depth < 4 && (end - start) >= 2 * kMinArcSegments)
    {
        split_idx = clamp(split_idx, start + kMinArcSegments, end - kMinArcSegments);
        const double l1 = std::hypot(pts[split_idx][0] - pts[split_idx - 1][0],
                                     pts[split_idx][1] - pts[split_idx - 1][1]);
        const double l2 = std::hypot(pts[split_idx + 1][0] - pts[split_idx][0],
                                     pts[split_idx + 1][1] - pts[split_idx][1]);
        if (l1 > 1.0e-9 && l2 > 1.0e-9)
        {
            const double tx = (pts[split_idx][0] - pts[split_idx - 1][0]) / l1 +
                              (pts[split_idx + 1][0] - pts[split_idx][0]) / l2;
            const double ty = (pts[split_idx][1] - pts[split_idx - 1][1]) / l1 +
                              (pts[split_idx + 1][1] - pts[split_idx][1]) / l2;
            Vec2 t_mid;
            if (normalize_vec(tx, ty, &t_mid))
            {
                const std::size_t saved = out->size();
                const Vec2 t_left_end = {-t_mid[0], -t_mid[1]};
                if (fit_cubic_recursive(pts, start, split_idx, t1, t_left_end, tol, depth + 1,
                                        out) &&
                    fit_cubic_recursive(pts, split_idx, end, t_mid, t2, tol, depth + 1, out))
                {
                    return true;
                }
                out->resize(saved);
            }
        }
    }

    return false;
}

void emit_lines_range(const std::vector<Vec2>& pts, std::size_t s, std::size_t e,
                      std::vector<FittedPrimitive>* out)
{
    for (std::size_t k = s; k < e; ++k)
        out->push_back(FittedPrimitive::make_line(pts[k], pts[k + 1]));
}

bool fit_smooth_span_with_beziers(const std::vector<Vec2>& pts, std::size_t sub_start,
                                  std::size_t sub_end, double tol,
                                  std::vector<FittedPrimitive>* out)
{
    const std::size_t span = sub_end - sub_start;
    if (span < kMinArcSegments)
        return false;
    const bool closed_sub = quantize_point(pts[sub_start]) == quantize_point(pts[sub_end]);
    if (closed_sub)
    {
        if (span < 2 * kMinArcSegments)
            return false;
        const std::size_t mid = sub_start + span / 2;
        const auto tangent_at_closed = [&](std::size_t idx, Vec2* t_out) -> bool
        {
            const std::size_t prev_idx = (idx == sub_start) ? (sub_end - 1) : (idx - 1);
            const std::size_t next_idx = (idx == sub_end) ? (sub_start + 1) : (idx + 1);
            const double l1 =
                std::hypot(pts[idx][0] - pts[prev_idx][0], pts[idx][1] - pts[prev_idx][1]);
            const double l2 =
                std::hypot(pts[next_idx][0] - pts[idx][0], pts[next_idx][1] - pts[idx][1]);
            if (l1 <= 1.0e-9 || l2 <= 1.0e-9)
                return false;
            return normalize_vec(
                (pts[idx][0] - pts[prev_idx][0]) / l1 + (pts[next_idx][0] - pts[idx][0]) / l2,
                (pts[idx][1] - pts[prev_idx][1]) / l1 + (pts[next_idx][1] - pts[idx][1]) / l2,
                t_out);
        };
        Vec2 t_start;
        Vec2 t_mid;
        if (!tangent_at_closed(sub_start, &t_start) || !tangent_at_closed(mid, &t_mid))
            return false;
        const Vec2 neg_t_mid = {-t_mid[0], -t_mid[1]};
        const Vec2 neg_t_start = {-t_start[0], -t_start[1]};
        const std::size_t saved = out->size();
        if (fit_cubic_recursive(pts, sub_start, mid, t_start, neg_t_mid, tol, 0, out) &&
            fit_cubic_recursive(pts, mid, sub_end, t_mid, neg_t_start, tol, 0, out))
        {
            return true;
        }
        out->resize(saved);
        return false;
    }

    Vec2 t1;
    Vec2 t2;
    if (!normalize_vec(pts[sub_start + 1][0] - pts[sub_start][0],
                       pts[sub_start + 1][1] - pts[sub_start][1], &t1) ||
        !normalize_vec(pts[sub_end - 1][0] - pts[sub_end][0], pts[sub_end - 1][1] - pts[sub_end][1],
                       &t2))
    {
        return false;
    }
    const std::size_t saved = out->size();
    if (fit_cubic_recursive(pts, sub_start, sub_end, t1, t2, tol, 0, out))
        return true;
    out->resize(saved);
    return false;
}

void fit_greedy_arcs_range(const std::vector<Vec2>& pts, std::size_t range_start,
                           std::size_t range_end, double arc_tolerance_mm,
                           std::vector<FittedPrimitive>* out)
{
    std::size_t i = range_start;
    while (i < range_end)
    {
        if (arc_tolerance_mm > 0.0 && range_end - i >= kMinArcSegments)
        {
            if (auto match = find_longest_arc(pts, i, arc_tolerance_mm))
            {
                const std::size_t remaining = range_end - match->end_index;
                if (remaining > 0 && remaining < kMinArcSegments)
                {
                    if (try_balanced_arc_split(pts, i, range_end, arc_tolerance_mm, out))
                        return;
                }
                out->push_back(
                    FittedPrimitive::make_arc(pts[i], pts[match->end_index], match->arc));
                i = match->end_index;
                continue;
            }
        }
        out->push_back(FittedPrimitive::make_line(pts[i], pts[i + 1]));
        ++i;
    }
}

// Curves mode: segment chain into smooth convex sub-spans; prefer exact single/balanced circular
// arcs whenever a true circle fits, otherwise fit G1 cubic Beziers for non-circular smooth spans
// (projected oblique ellipses, gull-wing leads), falling back to greedy arcs -> lines.
void fit_curves_hybrid(const std::vector<Vec2>& pts, double tol, std::vector<FittedPrimitive>* out)
{
    constexpr double kMaxSmoothTurnRad = 30.0 * kPi / 180.0;
    const std::size_t last_idx = pts.size() - 1;
    std::size_t sub_start = 0;

    while (sub_start < last_idx)
    {
        std::size_t sub_end = sub_start + 1;
        int sign = 0;
        while (sub_end < last_idx)
        {
            const Vec2 pm = pts[sub_end - 1];
            const Vec2 p0 = pts[sub_end];
            const Vec2 p1 = pts[sub_end + 1];
            const double v1x = p0[0] - pm[0];
            const double v1y = p0[1] - pm[1];
            const double v2x = p1[0] - p0[0];
            const double v2y = p1[1] - p0[1];
            const double l1 = std::hypot(v1x, v1y);
            const double l2 = std::hypot(v2x, v2y);
            if (l1 <= 1.0e-6 || l2 <= 1.0e-6)
                break;
            if (l2 > 4.0 * l1 || l1 > 4.0 * l2)
                break;
            const double cos_a = clamp((v1x * v2x + v1y * v2y) / (l1 * l2), -1.0, 1.0);
            if (std::acos(cos_a) > kMaxSmoothTurnRad)
                break;
            const double cross = v1x * v2y - v1y * v2x;
            const double eps = 1.0e-9 * l1 * l2;
            if (cross > eps)
            {
                if (sign < 0)
                    break;
                sign = 1;
            }
            else if (cross < -eps)
            {
                if (sign > 0)
                    break;
                sign = -1;
            }
            ++sub_end;
        }

        const std::size_t span = sub_end - sub_start;
        bool handled = false;
        if (sign != 0 && span >= kMinArcSegments)
        {
            // 1. Exact single circular arc (or balanced 2/3-way equal-radius split for a circle).
            const bool closed_sub = quantize_point(pts[sub_start]) == quantize_point(pts[sub_end]);
            if (!closed_sub)
            {
                const auto single_arc = test_arc_span(pts, sub_start, sub_end, tol);
                if (single_arc.status == SpanFitStatus::Accepted)
                {
                    out->push_back(
                        FittedPrimitive::make_arc(pts[sub_start], pts[sub_end], single_arc.arc));
                    handled = true;
                }
            }
            if (!handled && try_balanced_arc_split(pts, sub_start, sub_end, tol, out))
            {
                // Verify balanced split pieces share consistent circle radius (not an ellipse!).
                const std::size_t count = out->size();
                if (count >= 2 && (*out)[count - 1].kind == ProjectedPathSegmentKind::Arc &&
                    (*out)[count - 2].kind == ProjectedPathSegmentKind::Arc)
                {
                    const double r1 = (*out)[count - 1].arc.radius_mm;
                    const double r2 = (*out)[count - 2].arc.radius_mm;
                    if (std::abs(r1 - r2) <= std::max(0.02 * std::max(r1, r2), 2.0 * tol))
                        handled = true;
                    else
                    {
                        // Pop non-concentric split so Schneider G1 Beziers handle the ellipse.
                        while (out->size() > 0 &&
                               out->back().kind == ProjectedPathSegmentKind::Arc &&
                               quantize_point(out->back().a) != quantize_point(pts[sub_start]))
                            out->pop_back();
                        if (!out->empty() && out->back().kind == ProjectedPathSegmentKind::Arc &&
                            quantize_point(out->back().a) == quantize_point(pts[sub_start]))
                            out->pop_back();
                    }
                }
            }
            // 2. Non-circular smooth span (e.g. projected oblique ellipse / spline): fit G1
            // Beziers.
            if (!handled)
                handled = fit_smooth_span_with_beziers(pts, sub_start, sub_end, tol, out);
            // 3. Fallback: piecewise circular arcs -> lines.
            if (!handled)
            {
                fit_greedy_arcs_range(pts, sub_start, sub_end, tol, out);
                handled = true;
            }
        }
        if (!handled)
            emit_lines_range(pts, sub_start, sub_end, out);
        sub_start = sub_end;
    }
}

contracts::IllustrationGeometryPathC0 build_curve_path(const std::vector<Vec2>& pts,
                                                       const std::string& color, double width,
                                                       const CurveFitOptions& options)
{
    contracts::IllustrationGeometryPathC0 path;
    path.color = safe_illustration_color(color);
    path.width = width;
    const auto primitives = fit_chain_to_primitives(pts, options);
    if (primitives.empty())
        return path;
    path.points.reserve(primitives.size() + 1);
    path.segs.reserve(primitives.size());
    path.points.push_back(to_contract_point(primitives.front().a));
    for (const auto& prim : primitives)
    {
        path.points.push_back(to_contract_point(prim.b));
        if (prim.kind == ProjectedPathSegmentKind::Arc)
        {
            contracts::IllustrationPathSegmentCircularArcByRadiusC0 arc_seg;
            arc_seg.radius = prim.arc.radius_mm;
            arc_seg.direction = prim.arc.clockwise ? contracts::IllustrationArcDirectionC0::cw
                                                   : contracts::IllustrationArcDirectionC0::ccw;
            arc_seg.major_arc = false;
            path.segs.emplace_back(std::move(arc_seg));
        }
        else if (prim.kind == ProjectedPathSegmentKind::Bezier)
        {
            contracts::IllustrationPathSegmentBezierC0 bez_seg;
            bez_seg.control_points.push_back(to_contract_point(prim.c1));
            bez_seg.control_points.push_back(to_contract_point(prim.c2));
            path.segs.emplace_back(std::move(bez_seg));
        }
        else
        {
            path.segs.emplace_back(contracts::IllustrationPathSegmentLineC0{});
        }
    }
    return path;
}

} // namespace

std::vector<std::vector<Vec2>> chain_run(const std::vector<Line>& lines, std::size_t begin,
                                         std::size_t end)
{
    std::vector<ChainSegment> segments;
    segments.reserve(end - begin);
    std::unordered_map<QuantizedKey, std::vector<std::size_t>, QuantizedKeyHash> adjacency;
    adjacency.reserve((end - begin) * 2);

    for (std::size_t i = begin; i < end; ++i)
    {
        const Vec2 a = lines[i].points[0];
        const Vec2 b = lines[i].points[1];
        const QuantizedKey ak = quantize_point(a);
        const QuantizedKey bk = quantize_point(b);
        if (ak == bk)
            continue;
        const auto found = adjacency.find(ak);
        bool duplicate = false;
        if (found != adjacency.end())
        {
            for (std::size_t existing : found->second)
            {
                const auto& prev = segments[existing];
                if ((prev.ak == ak && prev.bk == bk) || (prev.ak == bk && prev.bk == ak))
                {
                    duplicate = true;
                    break;
                }
            }
        }
        if (duplicate)
            continue;
        const std::size_t seg_idx = segments.size();
        segments.push_back({a, b, ak, bk});
        adjacency[ak].push_back(seg_idx);
        adjacency[bk].push_back(seg_idx);
    }

    std::vector<bool> used(segments.size(), false);
    std::vector<std::vector<Vec2>> chains;

    const auto trace = [&](std::size_t first_seg, QuantizedKey start_key, Vec2 start_pt)
    {
        used[first_seg] = true;
        const ChainSegment& first = segments[first_seg];
        QuantizedKey curr_key = (first.ak == start_key) ? first.bk : first.ak;
        Vec2 curr_pt = (first.ak == start_key) ? first.b : first.a;
        std::vector<Vec2> pts;
        pts.push_back(start_pt);
        pts.push_back(curr_pt);

        for (;;)
        {
            if (curr_key == start_key)
                break;
            const auto found = adjacency.find(curr_key);
            if (found == adjacency.end() || found->second.size() != 2)
                break;
            std::size_t next_seg = std::numeric_limits<std::size_t>::max();
            for (std::size_t candidate : found->second)
            {
                if (!used[candidate])
                {
                    next_seg = candidate;
                    break;
                }
            }
            if (next_seg == std::numeric_limits<std::size_t>::max())
                break;
            used[next_seg] = true;
            const ChainSegment& seg = segments[next_seg];
            if (seg.ak == curr_key)
            {
                curr_key = seg.bk;
                curr_pt = seg.b;
            }
            else
            {
                curr_key = seg.ak;
                curr_pt = seg.a;
            }
            pts.push_back(curr_pt);
        }

        // If closed, snap final point exactly to start point so endpoints match verbatim.
        if (pts.size() >= 3 && quantize_point(pts.back()) == start_key)
            pts.back() = pts.front();
        chains.push_back(std::move(pts));
    };

    // Pass 1: open chains and branches starting at degree != 2 vertices.
    for (std::size_t i = 0; i < segments.size(); ++i)
    {
        if (used[i])
            continue;
        const std::size_t deg_a = adjacency[segments[i].ak].size();
        const std::size_t deg_b = adjacency[segments[i].bk].size();
        if (deg_a != 2)
            trace(i, segments[i].ak, segments[i].a);
        else if (deg_b != 2)
            trace(i, segments[i].bk, segments[i].b);
    }

    // Pass 2: remaining closed degree-2 loops.
    for (std::size_t i = 0; i < segments.size(); ++i)
    {
        if (used[i])
            continue;
        trace(i, segments[i].ak, segments[i].a);
    }

    return chains;
}

// Rotate a closed polyline so it starts at its sharpest corner (if any), preventing
// a smooth fillet arc from being split awkwardly across the loop's start/end seam.
std::vector<Vec2> orient_closed_chain_seam(std::vector<Vec2> pts)
{
    if (pts.size() < 4 || quantize_point(pts.front()) != quantize_point(pts.back()))
        return pts;
    const std::size_t n = pts.size() - 1;
    std::size_t best_idx = 0;
    double best_turn = -1.0;
    for (std::size_t i = 0; i < n; ++i)
    {
        const Vec2 prev = pts[(i + n - 1) % n];
        const Vec2 curr = pts[i];
        const Vec2 next = pts[(i + 1) % n];
        const double angle = turn_angle_at(prev, curr, next);
        if (angle > best_turn)
        {
            best_turn = angle;
            best_idx = i;
        }
    }
    constexpr double kCornerSeamThresholdRad = 20.0 * kPi / 180.0;
    if (best_idx == 0 || best_turn <= kCornerSeamThresholdRad)
        return pts;
    std::vector<Vec2> rotated;
    rotated.reserve(pts.size());
    for (std::size_t k = 0; k < n; ++k)
        rotated.push_back(pts[(best_idx + k) % n]);
    rotated.push_back(rotated.front());
    return rotated;
}

// Exact-span collinear merge: verifies EVERY dropped interior vertex lies within `max_dev_mm`
// of the replacement chord and progresses monotonically forward (eliminating quadratic drift).
std::vector<Vec2> collapse_collinear(const std::vector<Vec2>& pts, double max_dev_mm)
{
    if (pts.size() <= 2)
        return pts;
    std::vector<Vec2> dedup;
    dedup.reserve(pts.size());
    dedup.push_back(pts.front());
    for (std::size_t i = 1; i < pts.size(); ++i)
    {
        if (quantize_point(pts[i]) != quantize_point(dedup.back()))
            dedup.push_back(pts[i]);
    }
    if (quantize_point(pts.front()) == quantize_point(pts.back()) && dedup.size() >= 3 &&
        quantize_point(dedup.back()) != quantize_point(dedup.front()))
    {
        dedup.push_back(dedup.front());
    }
    if (dedup.size() <= 2)
        return dedup;

    std::vector<Vec2> out;
    out.reserve(dedup.size());
    out.push_back(dedup.front());
    std::size_t anchor = 0;

    while (anchor + 1 < dedup.size())
    {
        std::size_t best_next = anchor + 1;
        for (std::size_t candidate = anchor + 2; candidate < dedup.size(); ++candidate)
        {
            const Vec2 a = dedup[anchor];
            const Vec2 b = dedup[candidate];
            const double dx = b[0] - a[0];
            const double dy = b[1] - a[1];
            const double chord_sq = dx * dx + dy * dy;
            if (chord_sq <= 1.0e-18)
                break;
            const double chord = std::sqrt(chord_sq);

            // Fast O(1) pre-check on the most recently added interior point.
            const Vec2 latest = dedup[candidate - 1];
            const double latest_perp =
                std::abs((latest[0] - a[0]) * dy - (latest[1] - a[1]) * dx) / chord;
            if (latest_perp > max_dev_mm)
                break;

            bool span_valid = true;
            double prev_proj = 0.0;
            for (std::size_t k = anchor + 1; k < candidate; ++k)
            {
                const double vx = dedup[k][0] - a[0];
                const double vy = dedup[k][1] - a[1];
                const double proj = (vx * dx + vy * dy) / chord_sq;
                if (proj <= prev_proj - 1.0e-6 || proj <= 0.0 || proj >= 1.0)
                {
                    span_valid = false;
                    break;
                }
                const double perp = std::abs(vx * dy - vy * dx) / chord;
                if (perp > max_dev_mm)
                {
                    span_valid = false;
                    break;
                }
                prev_proj = proj;
            }
            if (!span_valid)
                break;
            best_next = candidate;
        }
        out.push_back(dedup[best_next]);
        anchor = best_next;
    }
    return out;
}

std::vector<FittedPrimitive> fit_chain_to_primitives(const std::vector<Vec2>& pts,
                                                     const CurveFitOptions& options)
{
    std::vector<FittedPrimitive> out;
    if (pts.size() < 2)
        return out;
    const std::size_t last_idx = pts.size() - 1;
    out.reserve(last_idx);

    if (!options.fit_arcs && !options.fit_beziers)
    {
        emit_lines_range(pts, 0, last_idx, &out);
        return out;
    }

    if (options.fit_beziers && options.arc_tolerance_mm > 0.0)
    {
        fit_curves_hybrid(pts, options.arc_tolerance_mm, &out);
        return out;
    }

    const bool is_closed =
        pts.size() >= 4 && quantize_point(pts.front()) == quantize_point(pts.back());
    if (options.fit_arcs && options.arc_tolerance_mm > 0.0 && is_closed &&
        !has_sharp_corner(pts, 0, last_idx))
    {
        if (try_balanced_arc_split(pts, 0, last_idx, options.arc_tolerance_mm, &out))
            return out;
    }

    fit_greedy_arcs_range(pts, 0, last_idx, options.arc_tolerance_mm, &out);
    return out;
}

CurveFitOptions
resolve_curve_options(const std::optional<contracts::IllustrationCurveOptionsC0>& options)
{
    CurveFitOptions resolved;
    if (!options)
        return resolved;
    if (options->line_mode)
    {
        resolved.fit_arcs = *options->line_mode == contracts::IllustrationLineModeC0::arcs ||
                            *options->line_mode == contracts::IllustrationLineModeC0::curves;
        resolved.fit_beziers = *options->line_mode == contracts::IllustrationLineModeC0::curves;
    }
    if (options->arc_tolerance_mm)
        resolved.arc_tolerance_mm = *options->arc_tolerance_mm;
    return resolved;
}

CurveFitOptions
resolve_curve_options(const std::optional<contracts::ModelIllustrationLineworkOptionsC0>& options)
{
    CurveFitOptions resolved;
    if (!options)
        return resolved;
    if (options->line_mode)
    {
        resolved.fit_arcs = *options->line_mode == contracts::IllustrationLineModeC0::arcs ||
                            *options->line_mode == contracts::IllustrationLineModeC0::curves;
        resolved.fit_beziers = *options->line_mode == contracts::IllustrationLineModeC0::curves;
    }
    if (options->arc_tolerance_mm)
        resolved.arc_tolerance_mm = *options->arc_tolerance_mm;
    return resolved;
}

std::vector<contracts::IllustrationGeometryPathC0>
optimize_lines_to_paths(const std::vector<Line>& lines, const CurveFitOptions& options)
{
    std::vector<contracts::IllustrationGeometryPathC0> paths;
    for (std::size_t index = 0; index < lines.size();)
    {
        const auto& first = lines[index];
        if (!std::isfinite(first.width) || first.width < 0.0)
            throw std::runtime_error(
                "Illustration geometry line width must be finite and nonnegative.");
        const bool first_is_hlr = first.depth == std::numeric_limits<double>::max();
        std::size_t end = index + 1;
        while (end < lines.size() && lines[end].color == first.color &&
               std::abs(lines[end].width - first.width) <= 1.0e-15 &&
               (lines[end].depth == std::numeric_limits<double>::max()) == first_is_hlr)
        {
            if (!std::isfinite(lines[end].width) || lines[end].width < 0.0)
                throw std::runtime_error(
                    "Illustration geometry line width must be finite and nonnegative.");
            ++end;
        }
        const double collinear_tol =
            options.fit_arcs ? std::min(kCollinearToleranceMm, 0.25 * options.arc_tolerance_mm)
                             : kCollinearToleranceMm;
        auto chains = chain_run(lines, index, end);
        for (auto& chain : chains)
        {
            chain = orient_closed_chain_seam(std::move(chain));
            auto simplified = collapse_collinear(chain, collinear_tol);
            if (simplified.size() < 2)
                continue;
            auto built = build_curve_path(simplified, first.color, first.width, options);
            if (!built.segs.empty())
                paths.push_back(std::move(built));
        }
        index = end;
    }
    return paths;
}

} // namespace geometer::illustration_detail
