#pragma once

#include "glb_assembly_request.h"

#include <array>
#include <cstdint>
#include <filesystem>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace geometer::glb_assembly
{
struct Triangles
{
    std::vector<std::array<float, 3>> positions;
    std::vector<std::array<float, 3>> normals;
    std::vector<std::array<float, 2>> uv;
    std::vector<std::uint32_t> indices;
};

struct MaterialSpec
{
    Rgb color{0.72, 0.74, 0.78};
    double opacity = 1.0;
    bool double_sided = false;
};

struct MeshPart
{
    Triangles geometry;
    MaterialSpec material;
    int texture_slot = -1; // -1: solid material, 0: top texture, 1: bottom texture
};

struct RejectedModel : std::runtime_error
{
    using std::runtime_error::runtime_error;
};

// Coordinate conversion from board Z-up millimetres to glTF Y-up metres.
std::array<float, 3> to_gltf_point(double x_mm, double y_mm, double z_mm);
std::array<float, 3> to_gltf_dir(double dx, double dy, double dz);
std::array<double, 16> to_gltf_column_major_matrix(const std::array<double, 16>& row_major_mm);

// Mesh builders for analytic primitives, extrusions, textured slabs, and STEP files.
std::vector<MeshPart> build_cylinder_mesh(const Definition& def, const Appearance& override_style);
std::vector<MeshPart> build_sphere_mesh(const Definition& def, const Appearance& override_style);
std::vector<MeshPart> build_extrusion_mesh(const Definition& def, const Appearance& override_style);
std::vector<MeshPart> build_textured_slab_mesh(const Definition& def);
std::vector<MeshPart> tessellate_step_definition(const Definition& def,
                                                 const Appearance& override_style,
                                                 const std::string& id);
} // namespace geometer::glb_assembly
