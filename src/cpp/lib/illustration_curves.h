#pragma once

#include "geometer/projection.h"
#include "mesh_illustration_internal.h"
#include "mesh_illustration_svg.h"

#include <optional>
#include <string>
#include <vector>

namespace geometer::illustration_detail
{

struct CurveFitOptions
{
    bool fit_arcs = true;
    bool fit_beziers = false;
    double arc_tolerance_mm = 0.005;
};

CurveFitOptions
resolve_curve_options(const std::optional<contracts::IllustrationCurveOptionsC0>& options);
CurveFitOptions
resolve_curve_options(const std::optional<contracts::ModelIllustrationLineworkOptionsC0>& options);

/// Convert valid non-self-intersecting even-odd rings into canonical CCW outer / CW hole regions.
std::vector<contracts::IllustrationRegionC0> rings_to_regions(const Rings& rings);

/// Chain, collinear-simplify, and optionally fit minor circular arcs to ordered illustration lines.
std::vector<contracts::IllustrationGeometryPathC0>
optimize_lines_to_paths(const std::vector<Line>& lines, const CurveFitOptions& options);

/// Convert supplied HLR arc commands into chained C0 minor-arc paths and append them.
void append_arc_commands_to_paths(const std::vector<ArcCommand>& arcs,
                                  std::vector<contracts::IllustrationGeometryPathC0>* paths);

/// Chain, collinear-simplify, and optionally fit circular arcs / cubic Beziers directly on
/// HLR/MeshShadow projected geometry, populating segments, arcs, beziers, and chained paths.
void fit_projected_mode_geometry(ProjectedModeGeometry* geometry, const CurveFitOptions& options);

/// Fit pre-quantized Fast HLR segment groups (grouped by face-pair provenance), snap to `scale`,
/// re-project curve parameters, and stitch continuous paths + flat segments/arcs/beziers.
bool fit_grouped_projected_segments(const std::vector<std::vector<ProjectedSegment>>& groups,
                                    double scale, const CurveFitOptions& options,
                                    std::size_t max_output_primitives, ProjectedModeGeometry* out,
                                    bool* limit_exceeded = nullptr);

/// Fit pre-quantized closed outline rings (e.g., Fast Mesh Shadow Clipper2 PathsD), snap to
/// `scale`, re-project curve parameters, and emit chained paths + flat segments/arcs/beziers.
bool fit_projected_closed_rings(const std::vector<std::vector<std::array<double, 2>>>& rings,
                                double scale, const CurveFitOptions& options,
                                std::size_t max_output_primitives, ProjectedModeGeometry* out,
                                bool* limit_exceeded = nullptr);

/// Build renderer-neutral C0 geometry (regions + chained arc-fitted paths).
contracts::MeshIllustrationGeometryC0 make_illustration_geometry_c0(
    const PreparedIllustration& prepared, const contracts::MeshIllustrationView& view,
    const contracts::FragmentMetadata& fragment, bool empty, const CurveFitOptions& curves);

/// Format one chained C0 path into an SVG path `d` attribute using native `A` arc commands.
std::string svg_path_from_curve_path(const contracts::IllustrationGeometryPathC0& path,
                                     const PointMapper& map_point, double svg_scale);

} // namespace geometer::illustration_detail
