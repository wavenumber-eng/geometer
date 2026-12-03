#include "illustration_curves.h"
#include "illustration_curves_internal.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iterator>
#include <limits>
#include <stdexcept>
#include <unordered_map>
#include <utility>

namespace geometer::illustration_detail
{
namespace
{

bool point_in_ring(Vec2 point, const Ring& ring)
{
    bool inside = false;
    const std::size_t count = ring.size();
    for (std::size_t i = 0, j = count - 1; i < count; j = i++)
    {
        const Vec2& a = ring[i];
        const Vec2& b = ring[j];
        const bool straddles = (a[1] > point[1]) != (b[1] > point[1]);
        if (!straddles)
            continue;
        const double x_intersect = a[0] + (point[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
        if (point[0] < x_intersect)
            inside = !inside;
    }
    return inside;
}

contracts::IllustrationRingC0 make_contract_ring(const Ring& ring, bool want_ccw)
{
    if (ring.size() < 3)
        throw std::runtime_error("Illustration geometry ring has fewer than three points.");
    const bool is_ccw = signed_area(ring) >= 0.0;
    contracts::IllustrationRingC0 output;
    output.points.reserve(ring.size());
    if (is_ccw == want_ccw)
    {
        for (const Vec2& pt : ring)
            output.points.push_back(to_contract_point(pt));
    }
    else
    {
        for (std::size_t i = ring.size(); i-- > 0;)
            output.points.push_back(to_contract_point(ring[i]));
    }
    return output;
}

void consume_limit(std::size_t amount, std::size_t& remaining)
{
    if (amount > remaining)
        throw ResourceLimit("Illustration geometry exceeds its aggregate count limit.");
    remaining -= amount;
}

// Reconstruct exact minor-arc center & angular sweep from pinned endpoints, radius, and direction.
bool resolve_minor_arc_from_endpoints(Vec2 a, Vec2 b, double radius, bool clockwise, FittedArc* out)
{
    const double dx = b[0] - a[0];
    const double dy = b[1] - a[1];
    const double chord = std::hypot(dx, dy);
    if (!std::isfinite(chord) || chord <= 2.0e-6 || !std::isfinite(radius) || radius <= 0.0)
        return false;
    const double clamped_r = std::max(radius, 0.5 * chord * 1.0001);
    const double half_chord = 0.5 * chord;
    const double h_sq = std::max(0.0, clamped_r * clamped_r - half_chord * half_chord);
    const double h = std::sqrt(h_sq);
    if (!std::isfinite(h))
        return false;
    const double mx = 0.5 * (a[0] + b[0]);
    const double my = 0.5 * (a[1] + b[1]);
    const double nx = -dy / chord;
    const double ny = dx / chord;
    const double side = clockwise ? -1.0 : 1.0;
    const double cx = mx + side * nx * h;
    const double cy = my + side * ny * h;
    const double start_ang = std::atan2(a[1] - cy, a[0] - cx);
    const double end_ang = std::atan2(b[1] - cy, b[0] - cx);
    const double sweep = directed_sweep(start_ang, end_ang, clockwise);
    if (!std::isfinite(sweep) || sweep <= 0.0)
        return false;
    out->center_x = cx;
    out->center_y = cy;
    out->radius_mm = clamped_r;
    out->sweep_rad = sweep;
    out->clockwise = clockwise;
    return true;
}

bool snap_point_to_scale(Vec2 pt, double scale, Vec2* out)
{
    if (!std::isfinite(pt[0]) || !std::isfinite(pt[1]))
        return false;
    if (scale <= 0.0)
    {
        *out = pt;
        return true;
    }
    constexpr double kMaxGridCoord = 9.0e15;
    const double sx = pt[0] * scale;
    const double sy = pt[1] * scale;
    if (!std::isfinite(sx) || !std::isfinite(sy) || std::abs(sx) > kMaxGridCoord ||
        std::abs(sy) > kMaxGridCoord)
    {
        return false;
    }
    double rx = std::round(sx) / scale;
    double ry = std::round(sy) / scale;
    if (rx == 0.0)
        rx = 0.0;
    if (ry == 0.0)
        ry = 0.0;
    *out = {rx, ry};
    return true;
}

struct QuantizedPrimitive
{
    Vec2 a = {0.0, 0.0};
    Vec2 b = {0.0, 0.0};
    QuantizedKey ak;
    QuantizedKey bk;
    ProjectedPathSegmentKind kind = ProjectedPathSegmentKind::Line;
    FittedArc arc;
    Vec2 c1 = {0.0, 0.0};
    Vec2 c2 = {0.0, 0.0};
};

bool stitch_primitives_to_mode_geometry(const std::vector<FittedPrimitive>& raw_primitives,
                                        double scale, std::size_t max_output_primitives,
                                        ProjectedModeGeometry* out, bool* limit_exceeded)
{
    if (limit_exceeded != nullptr)
        *limit_exceeded = false;
    std::vector<QuantizedPrimitive> prims;
    prims.reserve(raw_primitives.size());
    std::unordered_map<QuantizedKey, std::vector<std::size_t>, QuantizedKeyHash> adjacency;
    adjacency.reserve(raw_primitives.size() * 2);

    for (const auto& raw : raw_primitives)
    {
        Vec2 sa;
        Vec2 sb;
        if (!snap_point_to_scale(raw.a, scale, &sa) || !snap_point_to_scale(raw.b, scale, &sb))
            return false;
        const QuantizedKey ak = quantize_point(sa);
        const QuantizedKey bk = quantize_point(sb);
        if (ak == bk)
            continue;

        ProjectedPathSegmentKind kind = raw.kind;
        FittedArc arc = raw.arc;
        Vec2 sc1 = raw.c1;
        Vec2 sc2 = raw.c2;
        if (kind == ProjectedPathSegmentKind::Arc)
        {
            if (!resolve_minor_arc_from_endpoints(sa, sb, raw.arc.radius_mm, raw.arc.clockwise,
                                                  &arc))
            {
                kind = ProjectedPathSegmentKind::Line;
            }
        }
        else if (kind == ProjectedPathSegmentKind::Bezier)
        {
            if (!snap_point_to_scale(raw.c1, scale, &sc1) ||
                !snap_point_to_scale(raw.c2, scale, &sc2))
            {
                return false;
            }
        }
        else
        {
            const auto found = adjacency.find(ak);
            bool duplicate = false;
            if (found != adjacency.end())
            {
                for (std::size_t existing : found->second)
                {
                    const auto& prev = prims[existing];
                    if (prev.kind == ProjectedPathSegmentKind::Line &&
                        ((prev.ak == ak && prev.bk == bk) || (prev.ak == bk && prev.bk == ak)))
                    {
                        duplicate = true;
                        break;
                    }
                }
            }
            if (duplicate)
                continue;
        }

        const std::size_t idx = prims.size();
        prims.push_back({sa, sb, ak, bk, kind, arc, sc1, sc2});
        adjacency[ak].push_back(idx);
        adjacency[bk].push_back(idx);
    }

    if (max_output_primitives > 0 && prims.size() > max_output_primitives)
    {
        if (limit_exceeded != nullptr)
            *limit_exceeded = true;
        return false;
    }

    std::vector<bool> used(prims.size(), false);
    std::vector<ProjectedSegment> out_segments;
    std::vector<ProjectedArc> out_arcs = std::move(out->arcs);
    std::vector<ProjectedBezier> out_beziers = std::move(out->beziers);
    std::vector<ProjectedPath> out_paths;
    out_segments.reserve(prims.size());

    const auto emit_step = [&](const QuantizedPrimitive& prim, bool forward, ProjectedPath* path)
    {
        const Vec2 from = forward ? prim.a : prim.b;
        const Vec2 to = forward ? prim.b : prim.a;
        path->points.push_back(to);
        if (prim.kind == ProjectedPathSegmentKind::Arc)
        {
            const bool cw = forward ? prim.arc.clockwise : !prim.arc.clockwise;
            FittedArc directed;
            if (resolve_minor_arc_from_endpoints(from, to, prim.arc.radius_mm, cw, &directed))
            {
                ProjectedPathSegment seg;
                seg.kind = ProjectedPathSegmentKind::Arc;
                seg.radius = directed.radius_mm;
                seg.clockwise = cw;
                seg.major_arc = false;
                path->segments.push_back(seg);
                ProjectedArc arc;
                arc.start = from;
                arc.end = to;
                arc.center = {directed.center_x, directed.center_y};
                arc.radius = directed.radius_mm;
                arc.extent_rad = directed.sweep_rad;
                arc.ccw = !cw;
                arc.full_circle = false;
                out_arcs.push_back(arc);
                return;
            }
        }
        else if (prim.kind == ProjectedPathSegmentKind::Bezier)
        {
            const Vec2 ctrl1 = forward ? prim.c1 : prim.c2;
            const Vec2 ctrl2 = forward ? prim.c2 : prim.c1;
            ProjectedPathSegment seg;
            seg.kind = ProjectedPathSegmentKind::Bezier;
            seg.c1 = ctrl1;
            seg.c2 = ctrl2;
            path->segments.push_back(seg);
            out_beziers.push_back({from, ctrl1, ctrl2, to});
            return;
        }
        ProjectedPathSegment seg;
        seg.kind = ProjectedPathSegmentKind::Line;
        path->segments.push_back(seg);
        out_segments.push_back({from[0], from[1], to[0], to[1]});
    };

    const auto trace = [&](std::size_t first_idx, QuantizedKey start_key, Vec2 start_pt)
    {
        used[first_idx] = true;
        const QuantizedPrimitive& first = prims[first_idx];
        const bool first_forward = (first.ak == start_key);
        QuantizedKey curr_key = first_forward ? first.bk : first.ak;

        ProjectedPath path;
        path.points.push_back(start_pt);
        emit_step(first, first_forward, &path);

        for (;;)
        {
            if (curr_key == start_key)
                break;
            const auto found = adjacency.find(curr_key);
            if (found == adjacency.end() || found->second.size() != 2)
                break;
            std::size_t next_idx = std::numeric_limits<std::size_t>::max();
            for (std::size_t candidate : found->second)
            {
                if (!used[candidate])
                {
                    next_idx = candidate;
                    break;
                }
            }
            if (next_idx == std::numeric_limits<std::size_t>::max())
                break;
            used[next_idx] = true;
            const QuantizedPrimitive& next = prims[next_idx];
            const bool forward = (next.ak == curr_key);
            curr_key = forward ? next.bk : next.ak;
            emit_step(next, forward, &path);
        }

        if (path.points.size() >= 3 && quantize_point(path.points.back()) == start_key)
            path.points.back() = path.points.front();
        if (!path.segments.empty())
            out_paths.push_back(std::move(path));
    };

    // Pass 1: open chains and branches starting at degree != 2 vertices.
    for (std::size_t i = 0; i < prims.size(); ++i)
    {
        if (used[i])
            continue;
        const std::size_t deg_a = adjacency[prims[i].ak].size();
        const std::size_t deg_b = adjacency[prims[i].bk].size();
        if (deg_a != 2)
            trace(i, prims[i].ak, prims[i].a);
        else if (deg_b != 2)
            trace(i, prims[i].bk, prims[i].b);
    }

    // Pass 2: remaining closed degree-2 loops.
    for (std::size_t i = 0; i < prims.size(); ++i)
    {
        if (used[i])
            continue;
        trace(i, prims[i].ak, prims[i].a);
    }

    out->segments = std::move(out_segments);
    out->arcs = std::move(out_arcs);
    out->beziers = std::move(out_beziers);
    out->paths = std::move(out_paths);
    return true;
}

} // namespace

std::vector<contracts::IllustrationRegionC0> rings_to_regions(const Rings& rings)
{
    std::vector<contracts::IllustrationRegionC0> regions;
    if (rings.empty())
        return regions;
    if (rings.size() == 1)
    {
        contracts::IllustrationRegionC0 region;
        region.outer = make_contract_ring(rings.front(), true);
        regions.push_back(std::move(region));
        return regions;
    }

    const std::size_t count = rings.size();
    std::vector<double> abs_areas(count, 0.0);
    std::vector<Bounds> boxes(count);
    for (std::size_t i = 0; i < count; ++i)
    {
        abs_areas[i] = std::abs(signed_area(rings[i]));
        for (const Vec2& pt : rings[i])
            boxes[i].include(pt);
    }

    // For each ring, find its direct parent (smallest enclosing ring with strictly larger area).
    constexpr std::size_t kNoParent = std::numeric_limits<std::size_t>::max();
    std::vector<std::size_t> parent(count, kNoParent);
    for (std::size_t child = 0; child < count; ++child)
    {
        const Vec2 probe = rings[child].front();
        double best_area = std::numeric_limits<double>::infinity();
        for (std::size_t cand = 0; cand < count; ++cand)
        {
            if (cand == child || abs_areas[cand] <= abs_areas[child])
                continue;
            const Bounds& b = boxes[cand];
            if (probe[0] < b.min_x || probe[0] > b.max_x || probe[1] < b.min_y ||
                probe[1] > b.max_y)
                continue;
            if (abs_areas[cand] < best_area && point_in_ring(probe, rings[cand]))
            {
                best_area = abs_areas[cand];
                parent[child] = cand;
            }
        }
    }

    std::vector<std::size_t> depth(count, 0);
    for (std::size_t i = 0; i < count; ++i)
    {
        std::size_t d = 0;
        std::size_t cur = parent[i];
        while (cur != kNoParent && d < count)
        {
            ++d;
            cur = parent[cur];
        }
        depth[i] = d;
    }

    std::vector<std::size_t> region_index(count, kNoParent);
    for (std::size_t i = 0; i < count; ++i)
    {
        if (depth[i] % 2 == 0)
        {
            region_index[i] = regions.size();
            contracts::IllustrationRegionC0 region;
            region.outer = make_contract_ring(rings[i], true);
            regions.push_back(std::move(region));
        }
    }
    for (std::size_t i = 0; i < count; ++i)
    {
        if (depth[i] % 2 == 1 && parent[i] != kNoParent && region_index[parent[i]] != kNoParent)
        {
            auto& target = regions[region_index[parent[i]]];
            if (!target.holes)
                target.holes.emplace();
            target.holes->push_back(make_contract_ring(rings[i], false));
        }
    }
    return regions;
}

void append_arc_commands_to_paths(const std::vector<ArcCommand>& arcs,
                                  std::vector<contracts::IllustrationGeometryPathC0>* paths)
{
    if (paths == nullptr)
        return;
    for (const auto& arc : arcs)
    {
        if (!std::isfinite(arc.radius) || arc.radius <= 0.0 || !std::isfinite(arc.width) ||
            arc.width < 0.0)
            continue;
        contracts::IllustrationGeometryPathC0 path;
        path.color = safe_illustration_color(arc.color);
        path.width = arc.width;
        const auto dir = arc.ccw ? contracts::IllustrationArcDirectionC0::ccw
                                 : contracts::IllustrationArcDirectionC0::cw;
        if (arc.full_circle || arc.extent_rad > kMaxArcSweepRad)
        {
            const double total_sweep = arc.full_circle ? kTau : arc.extent_rad;
            const std::size_t pieces = std::max<std::size_t>(
                2, static_cast<std::size_t>(std::ceil(total_sweep / (kPi * 0.75))));
            const double start_ang =
                std::atan2(arc.start[1] - arc.center[1], arc.start[0] - arc.center[0]);
            const double signed_step =
                (arc.ccw ? 1.0 : -1.0) * (total_sweep / static_cast<double>(pieces));
            path.points.reserve(pieces + 1);
            path.segs.reserve(pieces);
            path.points.push_back(to_contract_point(arc.start));
            for (std::size_t p = 1; p <= pieces; ++p)
            {
                Vec2 pt;
                if (p == pieces)
                    pt = arc.full_circle ? arc.start : arc.end;
                else
                {
                    const double ang = start_ang + signed_step * static_cast<double>(p);
                    pt = {arc.center[0] + arc.radius * std::cos(ang),
                          arc.center[1] + arc.radius * std::sin(ang)};
                }
                path.points.push_back(to_contract_point(pt));
                contracts::IllustrationPathSegmentCircularArcByRadiusC0 seg;
                seg.radius = arc.radius;
                seg.direction = dir;
                seg.major_arc = false;
                path.segs.emplace_back(std::move(seg));
            }
        }
        else
        {
            if (quantize_point(arc.start) == quantize_point(arc.end))
                continue;
            path.points.push_back(to_contract_point(arc.start));
            path.points.push_back(to_contract_point(arc.end));
            contracts::IllustrationPathSegmentCircularArcByRadiusC0 seg;
            seg.radius = arc.radius;
            seg.direction = dir;
            seg.major_arc = false;
            path.segs.emplace_back(std::move(seg));
        }
        paths->push_back(std::move(path));
    }
}

void fit_projected_mode_geometry(ProjectedModeGeometry* geometry, const CurveFitOptions& options)
{
    if (geometry == nullptr || geometry->segments.empty())
        return;
    std::vector<std::vector<ProjectedSegment>> single_group(1);
    single_group[0] = geometry->segments;
    fit_grouped_projected_segments(single_group, 0.0, options, 0, geometry, nullptr);
}

bool fit_grouped_projected_segments(const std::vector<std::vector<ProjectedSegment>>& groups,
                                    double scale, const CurveFitOptions& options,
                                    std::size_t max_output_primitives, ProjectedModeGeometry* out,
                                    bool* limit_exceeded)
{
    if (out == nullptr)
        return false;
    const double collinear_tol =
        (options.fit_arcs || options.fit_beziers)
            ? std::min(kCollinearToleranceMm, 0.25 * options.arc_tolerance_mm)
            : kCollinearToleranceMm;
    std::vector<FittedPrimitive> all_primitives;

    for (const auto& group : groups)
    {
        if (group.empty())
            continue;
        std::vector<Line> lines;
        lines.reserve(group.size());
        for (const auto& seg : group)
            lines.push_back({{{{seg.x1, seg.y1}, {seg.x2, seg.y2}}}, {}, 0.0, 0.0, 0});

        auto chains = chain_run(lines, 0, lines.size());
        for (auto& chain : chains)
        {
            chain = orient_closed_chain_seam(std::move(chain));
            const auto pts = collapse_collinear(chain, collinear_tol);
            if (pts.size() < 2)
                continue;
            auto fitted = fit_chain_to_primitives(pts, options);
            all_primitives.insert(all_primitives.end(), std::make_move_iterator(fitted.begin()),
                                  std::make_move_iterator(fitted.end()));
        }
    }

    return stitch_primitives_to_mode_geometry(all_primitives, scale, max_output_primitives, out,
                                              limit_exceeded);
}

bool fit_projected_closed_rings(const std::vector<std::vector<std::array<double, 2>>>& rings,
                                double scale, const CurveFitOptions& options,
                                std::size_t max_output_primitives, ProjectedModeGeometry* out,
                                bool* limit_exceeded)
{
    if (out == nullptr)
        return false;
    const double collinear_tol =
        (options.fit_arcs || options.fit_beziers)
            ? std::min(kCollinearToleranceMm, 0.25 * options.arc_tolerance_mm)
            : kCollinearToleranceMm;
    std::vector<FittedPrimitive> all_primitives;

    for (const auto& ring : rings)
    {
        if (ring.size() < 3)
            continue;
        std::vector<Vec2> chain;
        chain.reserve(ring.size() + 1);
        for (const auto& pt : ring)
            chain.push_back(pt);
        if (quantize_point(chain.front()) != quantize_point(chain.back()))
            chain.push_back(chain.front());
        chain = orient_closed_chain_seam(std::move(chain));
        const auto pts = collapse_collinear(chain, collinear_tol);
        if (pts.size() < 2)
            continue;
        auto fitted = fit_chain_to_primitives(pts, options);
        all_primitives.insert(all_primitives.end(), std::make_move_iterator(fitted.begin()),
                              std::make_move_iterator(fitted.end()));
    }

    return stitch_primitives_to_mode_geometry(all_primitives, scale, max_output_primitives, out,
                                              limit_exceeded);
}

contracts::MeshIllustrationGeometryC0 make_illustration_geometry_c0(
    const PreparedIllustration& prepared, const contracts::MeshIllustrationView& view,
    const contracts::FragmentMetadata& fragment, bool empty, const CurveFitOptions& curves)
{
    contracts::MeshIllustrationGeometryC0 result;
    const auto& commands = prepared.commands;
    const auto& bounds = prepared.scene.bounds;
    const auto& style = prepared.style;
    std::size_t surfaces_left = 2000000, layers_left = 2000000, rings_left = 2000000,
                points_left = 6000000, paths_left = 1000000;
    consume_limit(commands.surfaces.size(), surfaces_left);

    result.empty = empty;
    result.view = view;
    if (!empty)
    {
        contracts::IllustrationGeometryBounds out_bounds;
        out_bounds.min = to_contract_point({bounds.min_x, bounds.min_y});
        out_bounds.max = to_contract_point({bounds.max_x, bounds.max_y});
        result.bounds = std::move(out_bounds);
    }
    const double span = std::max({bounds.max_x - bounds.min_x, bounds.max_y - bounds.min_y, 1e-9});
    result.presentation.background = safe_illustration_color(style.background);
    result.presentation.transparent_background = style.transparent_background;
    result.presentation.padding = span * .06;
    result.presentation.seam_width = span * .003;
    result.stats = commands.stats;
    result.fragment = fragment;
    result.warnings = prepared.scene.warnings;

    result.surfaces.reserve(commands.surfaces.size());
    for (const auto& surface : commands.surfaces)
    {
        consume_limit(surface.layers.size(), layers_left);
        contracts::IllustrationGeometrySurfaceC0 output;
        output.kind = surface.layered   ? contracts::IllustrationSurfaceKind::layered
                      : surface.polygon ? contracts::IllustrationSurfaceKind::triangle
                                        : contracts::IllustrationSurfaceKind::fused;
        output.layers.reserve(surface.layers.size());
        for (const auto& layer : surface.layers)
        {
            consume_limit(layer.rings.size(), rings_left);
            for (const auto& ring : layer.rings)
                consume_limit(ring.size(), points_left);
            contracts::IllustrationGeometryLayerC0 paint;
            paint.fill = safe_illustration_color(layer.fill);
            paint.opacity = layer.opacity;
            paint.regions = rings_to_regions(layer.rings);
            output.layers.push_back(std::move(paint));
        }
        result.surfaces.push_back(std::move(output));
    }

    auto optimized_paths = optimize_lines_to_paths(commands.lines, curves);
    append_arc_commands_to_paths(commands.arcs, &optimized_paths);
    consume_limit(optimized_paths.size(), paths_left);
    result.paths = std::move(optimized_paths);
    return result;
}

std::string svg_path_from_curve_path(const contracts::IllustrationGeometryPathC0& path,
                                     const PointMapper& map_point, double svg_scale)
{
    if (path.points.size() < 2 || path.segs.size() + 1 != path.points.size())
        return {};
    const auto pt_at = [&](std::size_t idx) -> Vec2
    { return map_point({path.points[idx][0], path.points[idx][1]}); };

    const Vec2 start = pt_at(0);
    const bool closed = path.points.size() >= 3 &&
                        quantize_point({path.points.front()[0], path.points.front()[1]}) ==
                            quantize_point({path.points.back()[0], path.points.back()[1]});

    std::string d = "M" + number_text(start[0]) + " " + number_text(start[1]);
    Vec2 prev = start;
    bool emitted = false;
    for (std::size_t i = 0; i < path.segs.size(); ++i)
    {
        const Vec2 next = pt_at(i + 1);
        const bool is_last_closed_line =
            closed && i + 1 == path.segs.size() &&
            std::holds_alternative<contracts::IllustrationPathSegmentLineC0>(path.segs[i]);
        if (is_last_closed_line)
        {
            d += "Z";
            emitted = true;
            break;
        }
        if (std::abs(next[0] - prev[0]) <= 1.0e-12 && std::abs(next[1] - prev[1]) <= 1.0e-12)
            continue;
        if (const auto* arc =
                std::get_if<contracts::IllustrationPathSegmentCircularArcByRadiusC0>(&path.segs[i]))
        {
            const double svg_chord = std::hypot(next[0] - prev[0], next[1] - prev[1]);
            const double scaled_r =
                std::max({1.0, std::ceil(0.5 * svg_chord), js_round(arc->radius * svg_scale)});
            // View plane is +Y-up while SVG is +Y-down: view CW maps to SVG sweep=1, CCW to
            // sweep=0.
            const char* large_flag = arc->major_arc ? "1" : "0";
            const char* sweep_flag =
                (arc->direction == contracts::IllustrationArcDirectionC0::cw) ? "1" : "0";
            const std::string r_text = number_text(scaled_r);
            d += "A" + r_text + " " + r_text + " 0 " + large_flag + " " + sweep_flag + " " +
                 number_text(next[0]) + " " + number_text(next[1]);
        }
        else if (const auto* bez =
                     std::get_if<contracts::IllustrationPathSegmentBezierC0>(&path.segs[i]))
        {
            if (bez->control_points.size() == 2)
            {
                const Vec2 c1 = map_point({bez->control_points[0][0], bez->control_points[0][1]});
                const Vec2 c2 = map_point({bez->control_points[1][0], bez->control_points[1][1]});
                d += "C" + number_text(c1[0]) + " " + number_text(c1[1]) + " " +
                     number_text(c2[0]) + " " + number_text(c2[1]) + " " + number_text(next[0]) +
                     " " + number_text(next[1]);
            }
            else if (bez->control_points.size() == 1)
            {
                const Vec2 c1 = map_point({bez->control_points[0][0], bez->control_points[0][1]});
                d += "Q" + number_text(c1[0]) + " " + number_text(c1[1]) + " " +
                     number_text(next[0]) + " " + number_text(next[1]);
            }
            else
            {
                d += "L" + number_text(next[0]) + " " + number_text(next[1]);
            }
        }
        else
        {
            d += "L" + number_text(next[0]) + " " + number_text(next[1]);
        }
        prev = next;
        emitted = true;
    }
    if (closed && !d.empty() && d.back() != 'Z')
        d += "Z";
    return emitted ? d : std::string{};
}

} // namespace geometer::illustration_detail
