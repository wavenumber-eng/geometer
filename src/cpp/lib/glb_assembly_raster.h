#pragma once

#include "glb_assembly_request.h"

#include <cstdint>
#include <vector>

namespace geometer::glb_assembly
{
// Sample an AnalyticShape into closed 2D rings (outer first, followed by holes).
std::vector<std::vector<Point2>> sample_analytic_shape(const AnalyticShape& shape,
                                                       double chord_error_mm);

// Load an external PNG or rasterize generic 2D colored face layers into PNG bytes.
std::vector<std::uint8_t> resolve_face_texture_png(const FaceTexture& texture,
                                                   const UvFrame& frame);
} // namespace geometer::glb_assembly
