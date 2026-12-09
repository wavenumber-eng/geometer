#include "geometer/glb_assembly.h"

#include <draco/compression/decode.h>
#include <draco/core/decoder_buffer.h>
#include <draco/mesh/mesh.h>

#include <rapidjson/document.h>

#include <cmath>
#include <cstdint>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace
{
namespace fs = std::filesystem;

void check(bool condition, const std::string& message)
{
    if (!condition)
        throw std::runtime_error(message);
}

struct ParsedGlb
{
    rapidjson::Document json;
    std::vector<std::uint8_t> bin;
};

ParsedGlb parse_glb(const fs::path& path)
{
    std::ifstream f(path, std::ios::binary);
    check(bool(f), "cannot open GLB " + path.u8string());
    std::vector<std::uint8_t> bytes((std::istreambuf_iterator<char>(f)),
                                    std::istreambuf_iterator<char>());
    check(bytes.size() >= 28, "GLB truncated");
    check(std::memcmp(bytes.data(), "glTF", 4) == 0, "invalid GLB magic");
    auto u32 = [&](size_t off) -> std::uint32_t
    {
        return static_cast<std::uint32_t>(bytes[off]) |
               (static_cast<std::uint32_t>(bytes[off + 1]) << 8) |
               (static_cast<std::uint32_t>(bytes[off + 2]) << 16) |
               (static_cast<std::uint32_t>(bytes[off + 3]) << 24);
    };
    check(u32(4) == 2, "expected glTF 2.0");
    check(u32(8) == bytes.size(), "GLB total length mismatch");
    const std::uint32_t json_len = u32(12);
    check(std::memcmp(bytes.data() + 16, "JSON", 4) == 0, "missing JSON chunk");
    ParsedGlb parsed;
    parsed.json.Parse(reinterpret_cast<const char*>(bytes.data() + 20), json_len);
    check(!parsed.json.HasParseError() && parsed.json.IsObject(), "invalid GLB JSON chunk");
    const size_t bin_hdr = 20 + json_len;
    const std::uint32_t bin_len = u32(bin_hdr);
    check(std::memcmp(bytes.data() + bin_hdr + 4, "BIN\0", 4) == 0, "missing BIN chunk");
    parsed.bin.assign(bytes.begin() + static_cast<std::ptrdiff_t>(bin_hdr + 8),
                      bytes.begin() + static_cast<std::ptrdiff_t>(bin_hdr + 8 + bin_len));
    return parsed;
}

void run(const fs::path& step_fixture)
{
    const fs::path manifest = "glb_assembly_test.json";
    const fs::path plain_out = "glb_assembly_plain.glb";
    const fs::path draco_out = "glb_assembly_draco.glb";
    const fs::path geom_out = "glb_assembly_geom.glb";
    const fs::path step_copy = "glb_assembly_part.step";
    const fs::path bad_step = "glb_assembly_bad.step";
    fs::copy_file(step_fixture, step_copy, fs::copy_options::overwrite_existing);
    std::ofstream(bad_step) << "not valid step";

    auto make_manifest = [&](const std::string& compression) -> std::string
    {
        return R"({
            "schema": "geometer.glb_assembly.a0",
            "name": "demo_board",
            "compression": ")" +
               compression + R"(",
            "extras": {"schema": "board_meta.a0", "board": "demo"},
            "definitions": [
                {
                    "id": "board",
                    "kind": "textured_slab",
                    "uv_frame": {"min_x": 0, "max_y": 20, "width": 30, "height": 20},
                    "top_texture": {
                        "name": "top_face",
                        "pixels_per_mm": 10,
                        "max_image_side": 512,
                        "background": [0.1, 0.35, 0.15, 1.0],
                        "layers": [
                            {"color": [0.85, 0.65, 0.2, 1.0],
                             "shapes": [{"disk": {"cx": 10, "cy": 10, "radius": 2.5}}]},
                            {"color": [1.0, 1.0, 1.0, 1.0],
                             "shapes": [{"outer": {"points": [[2, 2], [6, 2], [6, 4], [2, 4]]}}]}
                        ]
                    },
                    "bottom_texture": {
                        "name": "bottom_face",
                        "pixels_per_mm": 10,
                        "max_image_side": 512,
                        "background": [0.1, 0.35, 0.15, 1.0],
                        "layers": []
                    },
                    "sections": [{
                        "edge_color": [0.65, 0.62, 0.45],
                        "slabs": [{
                            "z0_mm": 0.0,
                            "z1_mm": 1.6,
                            "shapes": [{
                                "outer": {"points": [[0, 0], [30, 0], [30, 20], [0, 20]]},
                                "holes": [{"points": [[14, 9], [16, 9], [16, 11], [14, 11]]}]
                            }]
                        }]
                    }],
                    "caps": [{
                        "z_mm": 1.635,
                        "top": true,
                        "color": [0.05, 0.4, 0.15],
                        "opacity": 0.6,
                        "shapes": [{"outer": {"points": [[0, 0], [30, 0], [30, 20], [0, 20]]}}]
                    }]
                },
                {"id": "part", "step": "glb_assembly_part.step", "strip_root": true},
                {"id": "broken", "step": "glb_assembly_bad.step", "strip_root": true, "optional": true},
                {"id": "pin", "kind": "cylinder", "radius_mm": 0.5, "height_mm": 3.0, "color": [0.8, 0.7, 0.2]}
            ],
            "occurrences": [
                {"definition": "board", "name": "board", "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]},
                {"definition": "part", "name": "U1", "group": "components",
                 "transform": [1,0,0,10, 0,1,0,10, 0,0,1,1.6, 0,0,0,1],
                 "extras": {"occurrence": "U1", "designator": "U1", "side": "top"}},
                {"definition": "part", "name": "U2", "group": "components",
                 "transform": [1,0,0,20, 0,1,0,10, 0,0,1,1.6, 0,0,0,1],
                 "extras": {"occurrence": "U2", "designator": "U2", "side": "top"}},
                {"definition": "pin", "name": "J1_pin", "transform": [1,0,0,5, 0,1,0,5, 0,0,1,1.6, 0,0,0,1]},
                {"definition": "broken", "name": "BAD1", "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]}
            ]
        })";
    };

    std::string error;
    std::vector<geometer::GlbDefinitionError> rejected;

    // 1. Plain GLB
    std::ofstream(manifest) << make_manifest("plain");
    check(geometer::write_glb_assembly(manifest, plain_out, error, &rejected), error);
    check(rejected.size() == 1 && rejected[0].id == "broken" && rejected[0].optional,
          "expected optional STEP rejection diagnostic");
    auto plain = parse_glb(plain_out);
    check(!plain.json.HasMember("extensionsRequired"), "plain GLB should not require extensions");
    check(plain.json["scenes"][0]["extras"]["board"] == "demo", "missing scene extras");
    check(plain.json["images"].Size() == 2, "expected 2 rasterized face PNG images");
    // Verify U1 and U2 share one instanced mesh and preserve node extras.
    int u1_mesh = -1, u2_mesh = -1;
    for (const auto& node : plain.json["nodes"].GetArray())
    {
        const std::string n = node["name"].GetString();
        if (n == "U1")
        {
            u1_mesh = node["mesh"].GetInt();
            check(node["extras"]["designator"] == "U1", "missing U1 extras");
        }
        else if (n == "U2")
        {
            u2_mesh = node["mesh"].GetInt();
            check(node["extras"]["designator"] == "U2", "missing U2 extras");
        }
    }
    check(u1_mesh >= 0 && u1_mesh == u2_mesh, "instanced STEP components must share mesh index");

    // Verify embedded PNG signature in BIN chunk.
    const auto& img_bv = plain.json["bufferViews"][plain.json["images"][0]["bufferView"].GetUint()];
    const size_t img_off = img_bv["byteOffset"].GetUint64();
    check(plain.bin.size() >= img_off + 8 && plain.bin[img_off] == 0x89 &&
              plain.bin[img_off + 1] == 'P' && plain.bin[img_off + 2] == 'N' &&
              plain.bin[img_off + 3] == 'G',
          "embedded face texture is not a valid PNG");

    // 2. Draco GLB
    std::ofstream(manifest) << make_manifest("draco");
    check(geometer::write_glb_assembly(manifest, draco_out, error, &rejected), error);
    auto draco = parse_glb(draco_out);
    check(draco.json.HasMember("extensionsRequired") &&
              std::string(draco.json["extensionsRequired"][0].GetString()) ==
                  "KHR_draco_mesh_compression",
          "Draco GLB must require KHR_draco_mesh_compression");
    check(draco.json["images"].Size() == 2, "Draco GLB must keep face PNG textures intact");
    // Decode every Draco primitive to prove valid bitstreams!
    for (const auto& mesh_val : draco.json["meshes"].GetArray())
    {
        for (const auto& prim : mesh_val["primitives"].GetArray())
        {
            const auto& ext = prim["extensions"]["KHR_draco_mesh_compression"];
            const auto& bv = draco.json["bufferViews"][ext["bufferView"].GetUint()];
            const size_t off = bv["byteOffset"].GetUint64();
            const size_t len = bv["byteLength"].GetUint64();
            draco::DecoderBuffer dbuf;
            dbuf.Init(reinterpret_cast<const char*>(draco.bin.data() + off), len);
            draco::Decoder decoder;
            auto decoded = decoder.DecodeMeshFromBuffer(&dbuf);
            check(decoded.ok() && decoded.value()->num_faces() > 0,
                  "failed decoding Draco primitive: " + decoded.status().error_msg_string());
        }
    }
    check(fs::file_size(draco_out) < fs::file_size(plain_out),
          "expected Draco GLB to be smaller than plain GLB");

    // 3. Geometry-mode extrusion definition (no textures)
    const std::string geom_manifest = R"({
        "schema": "geometer.glb_assembly.a0",
        "name": "geometry_mode",
        "compression": "draco",
        "definitions": [
            {
                "id": "copper",
                "kind": "extrusion",
                "z0_mm": 1.6,
                "z1_mm": 1.635,
                "color": [0.85, 0.55, 0.2],
                "shapes": [
                    {"annulus": {"cx": 5, "cy": 5, "outer_radius": 1.5, "inner_radius": 0.5}},
                    {"outer": {"points": [[0, 0], [10, 0], [10, 2], [0, 2]]}}
                ]
            }
        ],
        "occurrences": [
            {"definition": "copper", "name": "top_copper",
             "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]}
        ]
    })";
    std::ofstream(manifest) << geom_manifest;
    check(geometer::write_glb_assembly(manifest, geom_out, error), error);
    auto geom = parse_glb(geom_out);
    check(!geom.json.HasMember("images"), "geometry-mode GLB should have no images");
    check(geom.json["meshes"].Size() == 1, "expected 1 extrusion mesh");

    // 4. Degenerate 2-point straight outer ring with a hole must NOT promote the hole to a solid.
    const std::string degen_manifest = R"({
        "schema": "geometer.glb_assembly.a0",
        "name": "degenerate_outer",
        "definitions": [
            {
                "id": "bad_poly",
                "kind": "extrusion",
                "z0_mm": 0.0,
                "z1_mm": 1.0,
                "color": [0.5, 0.5, 0.5],
                "shapes": [{
                    "outer": {"points": [[0, 0], [10, 0]]},
                    "holes": [{"points": [[1, 1], [3, 1], [3, 3], [1, 3]]}]
                }]
            }
        ],
        "occurrences": [
            {"definition": "bad_poly", "name": "degen",
             "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]}
        ]
    })";
    const fs::path degen_out = "glb_assembly_degen.glb";
    std::ofstream(manifest) << degen_manifest;
    check(!geometer::write_glb_assembly(manifest, degen_out, error),
          "degenerate 2-point outer ring must not promote hole to solid mesh");
    check(error.find("no usable") != std::string::npos,
          "expected 'no usable' error for degenerate-only assembly, got: " + error);

    // 5. Optional cylinder, sphere, and extrusion definitions are accepted; degenerate optional
    // extrusion is skipped while valid optional cylinder/sphere still export cleanly.
    const std::string opt_glb_manifest = R"({
        "schema": "geometer.glb_assembly.a0",
        "name": "optional_analytic",
        "definitions": [
            {"id": "opt_cyl", "kind": "cylinder", "radius_mm": 1.0, "height_mm": 2.0,
             "color": [0.2, 0.5, 0.8], "optional": true},
            {"id": "opt_sph", "kind": "sphere", "radius_mm": 1.0,
             "color": [0.8, 0.2, 0.2], "optional": true},
            {"id": "opt_ext", "kind": "extrusion", "z0_mm": 0.0, "z1_mm": 1.0,
             "color": [0.5, 0.5, 0.5], "optional": true,
             "shapes": [{"outer": {"points": [[0, 0], [5, 0]]}}]}
        ],
        "occurrences": [
            {"definition": "opt_cyl", "name": "cyl_1",
             "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]},
            {"definition": "opt_sph", "name": "sph_1",
             "transform": [1,0,0,5, 0,1,0,0, 0,0,1,0, 0,0,0,1]},
            {"definition": "opt_ext", "name": "ext_bad",
             "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]}
        ]
    })";
    const fs::path opt_out = "glb_assembly_opt.glb";
    std::ofstream(manifest) << opt_glb_manifest;
    check(geometer::write_glb_assembly(manifest, opt_out, error),
          "optional analytic GLB assembly failed: " + error);
    const auto opt_doc = parse_glb(opt_out);
    check(opt_doc.json["meshes"].Size() == 2, "expected 2 valid optional analytic meshes");

    fs::remove(manifest);
    fs::remove(plain_out);
    fs::remove(draco_out);
    fs::remove(geom_out);
    std::error_code ec;
    fs::remove(degen_out, ec);
    fs::remove(opt_out, ec);
    fs::remove(step_copy);
    fs::remove(bad_step);
}
} // namespace

int main(int argc, char** argv)
{
    try
    {
        check(argc == 2, "expected STEP fixture path");
        run(argv[1]);
        return 0;
    }
    catch (const std::exception& e)
    {
        std::cerr << e.what() << '\n';
        return 1;
    }
}
