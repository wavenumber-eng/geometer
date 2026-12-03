#pragma once

#include "geometer/generated/contracts/contracts.h"
#include "geometer/status.h"

#include <cstddef>
#include <limits>

namespace geometer
{
/// Work limits a caller may set; by default the work is not limited.
struct MeshIllustrationExecutionLimits
{
    std::size_t max_candidate_comparisons = std::numeric_limits<std::size_t>::max();
    std::size_t max_drawing_commands = std::numeric_limits<std::size_t>::max();
};

/// Return owning, ordered shaded geometry in millimeters without generating SVG.
/// Reuses the SVG renderer's preparation, shading, fusion and supplied-HLR rules.
/// Array order is painter order; layers use implicit closed even-odd rings.
/// Returns 102 on resource limits; all failures clear the result.
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputA0& input,
                             contracts::MeshIllustrationGeometryA0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputA0& input,
                             const contracts::HlrProjectionResultA0& hlr,
                             contracts::MeshIllustrationGeometryA0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputA0& input,
                             const contracts::HlrProjectionResultA0* hlr,
                             const MeshIllustrationExecutionLimits& limits,
                             contracts::MeshIllustrationGeometryA0* result,
                             Status* status = nullptr);

/// B0 direct-value geometry API. Affine transforms and ordered clipping planes
/// are applied before bounds, visibility, projection, and painter ordering.
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputB0& input,
                             contracts::MeshIllustrationGeometryB0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputB0& input,
                             const contracts::HlrProjectionResultB0& hlr,
                             contracts::MeshIllustrationGeometryB0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputB0& input,
                             const contracts::HlrProjectionResultB0* hlr,
                             const MeshIllustrationExecutionLimits& limits,
                             contracts::MeshIllustrationGeometryB0* result,
                             Status* status = nullptr);

/// C0 direct-value geometry API with chained arc-fitted paths and outer/hole regions.
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputC0& input,
                             contracts::MeshIllustrationGeometryC0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputC0& input,
                             const contracts::HlrProjectionResultB0& hlr,
                             contracts::MeshIllustrationGeometryC0* result,
                             Status* status = nullptr);
int illustrate_mesh_geometry(const contracts::MeshIllustrationGeometryInputC0& input,
                             const contracts::HlrProjectionResultB0* hlr,
                             const MeshIllustrationExecutionLimits& limits,
                             contracts::MeshIllustrationGeometryC0* result,
                             Status* status = nullptr);

/// Render the governed A0 illustration input without a JavaScript/WASM runtime.
/// This direct value API shares the browser renderer's production styling policy.
/// Returns 102 on native resource limits; errors clear the result (no partial SVG).
int illustrate_mesh(const contracts::MeshIllustrationInputA0& input,
                    contracts::MeshIllustrationResultA0* result, Status* status = nullptr);

/// Compose already visibility-filtered HLR from the same model/frame (millimeters).
/// Exactly one view with a matching projection basis is required. Request polyline
/// HLR: arcs are rejected, not approximated. The renderer applies mirror_x and
/// draws selected detail then outline over surfaces, as in the browser Lab.
/// Supplied linework is not re-occluded; callers must exclude hidden HLR edges.
/// Maximum 1,000,000 segments across all layers, including disabled layers.
int illustrate_mesh(const contracts::MeshIllustrationInputA0& input,
                    const contracts::HlrProjectionResultA0& hlr,
                    contracts::MeshIllustrationResultA0* result, Status* status = nullptr);
int illustrate_mesh(const contracts::MeshIllustrationInputA0& input,
                    const contracts::HlrProjectionResultA0* hlr,
                    const MeshIllustrationExecutionLimits& limits,
                    contracts::MeshIllustrationResultA0* result, Status* status = nullptr);

/// Render the governed B0 input directly. Empty clipped fragments are successful
/// results; supplied B0 HLR must identify the exact transformed/clipped fragment.
int illustrate_mesh(const contracts::MeshIllustrationInputB0& input,
                    contracts::MeshIllustrationResultB0* result, Status* status = nullptr);
int illustrate_mesh(const contracts::MeshIllustrationInputB0& input,
                    const contracts::HlrProjectionResultB0& hlr,
                    contracts::MeshIllustrationResultB0* result, Status* status = nullptr);
int illustrate_mesh(const contracts::MeshIllustrationInputB0& input,
                    const contracts::HlrProjectionResultB0* hlr,
                    const MeshIllustrationExecutionLimits& limits,
                    contracts::MeshIllustrationResultB0* result, Status* status = nullptr);

/// Render the governed C0 input directly, emitting native SVG arc commands by default.
int illustrate_mesh(const contracts::MeshIllustrationInputC0& input,
                    contracts::MeshIllustrationResultC0* result, Status* status = nullptr);
int illustrate_mesh(const contracts::MeshIllustrationInputC0& input,
                    const contracts::HlrProjectionResultB0& hlr,
                    contracts::MeshIllustrationResultC0* result, Status* status = nullptr);
int illustrate_mesh(const contracts::MeshIllustrationInputC0& input,
                    const contracts::HlrProjectionResultB0* hlr,
                    const MeshIllustrationExecutionLimits& limits,
                    contracts::MeshIllustrationResultC0* result, Status* status = nullptr);
} // namespace geometer
