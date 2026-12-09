#pragma once

#include <filesystem>
#include <string>
#include <vector>

namespace geometer
{
struct GlbDefinitionError
{
    std::string id;
    std::string reason;
    bool optional = false;
};

// Build a single binary glTF 2.0 (GLB) scene in Y-up metres from a
// geometer.glb_assembly.a0 JSON manifest, supporting analytic extrusions,
// textured slabs (pre-rendered PNG or C++-rasterized 2D face layers),
// analytic cylinders/spheres, in-process OCCT STEP tessellation, pass-through
// glTF extras, and optional per-primitive Draco mesh compression.
bool write_glb_assembly(const std::filesystem::path& manifest, const std::filesystem::path& output,
                        std::string& error, std::vector<GlbDefinitionError>* rejected = nullptr);
} // namespace geometer
