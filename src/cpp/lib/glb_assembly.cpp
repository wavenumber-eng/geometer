#include "geometer/glb_assembly.h"
#include "geometer/native_operation_execution_gate.h"
#include "glb_assembly_mesh.h"
#include "glb_assembly_raster.h"
#include "glb_assembly_request.h"

#include <draco/compression/encode.h>
#include <draco/core/encoder_buffer.h>
#include <draco/mesh/mesh.h>

#include <rapidjson/document.h>
#include <rapidjson/stringbuffer.h>
#include <rapidjson/writer.h>

#include <Standard_Failure.hxx>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <limits>
#include <map>
#include <set>
#include <stdexcept>
#include <tuple>
#include <vector>

namespace geometer
{
namespace
{
namespace fs = std::filesystem;
using namespace glb_assembly;

double srgb_to_linear(double c)
{
    return c <= 0.04045 ? c / 12.92 : std::pow((c + 0.055) / 1.055, 2.4);
}

void pad_bytes(std::vector<std::uint8_t>& buf, std::uint8_t fill)
{
    while ((buf.size() & 3u) != 0)
        buf.push_back(fill);
}

void write_u32_le(std::vector<std::uint8_t>& out, std::uint32_t value)
{
    out.push_back(static_cast<std::uint8_t>(value & 0xFFu));
    out.push_back(static_cast<std::uint8_t>((value >> 8) & 0xFFu));
    out.push_back(static_cast<std::uint8_t>((value >> 16) & 0xFFu));
    out.push_back(static_cast<std::uint8_t>((value >> 24) & 0xFFu));
}

bool is_identity_4x4(const std::array<double, 16>& m)
{
    constexpr std::array<double, 16> kId = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
    for (size_t i = 0; i < 16; ++i)
        if (std::abs(m[i] - kId[i]) > 1e-12)
            return false;
    return true;
}

class GlbBuilder
{
  public:
    explicit GlbBuilder(bool draco) : draco_(draco)
    {
        doc_.SetObject();
        auto& alloc = doc_.GetAllocator();
        nodes_.SetArray();
        meshes_.SetArray();
        materials_.SetArray();
        images_.SetArray();
        textures_.SetArray();
        accessors_.SetArray();
        views_.SetArray();
        (void)alloc;
    }

    int add_image_material(const std::string& name, const std::vector<std::uint8_t>& png)
    {
        auto& alloc = doc_.GetAllocator();
        const int view = add_view(png.data(), png.size(), 0);
        rapidjson::Value img(rapidjson::kObjectType);
        img.AddMember("name", rapidjson::Value(name.c_str(), alloc), alloc);
        img.AddMember("mimeType", "image/png", alloc);
        img.AddMember("bufferView", view, alloc);
        const int img_idx = static_cast<int>(images_.Size());
        images_.PushBack(img, alloc);

        rapidjson::Value tex(rapidjson::kObjectType);
        tex.AddMember("source", img_idx, alloc);
        tex.AddMember("sampler", 0, alloc);
        const int tex_idx = static_cast<int>(textures_.Size());
        textures_.PushBack(tex, alloc);

        rapidjson::Value bct(rapidjson::kObjectType);
        bct.AddMember("index", tex_idx, alloc);
        rapidjson::Value pbr(rapidjson::kObjectType);
        pbr.AddMember("baseColorTexture", bct, alloc);
        pbr.AddMember("metallicFactor", 0.0, alloc);
        pbr.AddMember("roughnessFactor", 0.75, alloc);

        rapidjson::Value mat(rapidjson::kObjectType);
        mat.AddMember("name", rapidjson::Value(name.c_str(), alloc), alloc);
        mat.AddMember("pbrMetallicRoughness", pbr, alloc);
        const int mat_idx = static_cast<int>(materials_.Size());
        materials_.PushBack(mat, alloc);
        return mat_idx;
    }

    int add_solid_material(const MaterialSpec& spec)
    {
        const MaterialKey key{static_cast<int>(std::lround(spec.color[0] * 10000.0)),
                              static_cast<int>(std::lround(spec.color[1] * 10000.0)),
                              static_cast<int>(std::lround(spec.color[2] * 10000.0)),
                              static_cast<int>(std::lround(spec.opacity * 10000.0)),
                              spec.double_sided};
        const auto it = material_cache_.find(key);
        if (it != material_cache_.end())
            return it->second;

        auto& alloc = doc_.GetAllocator();
        rapidjson::Value factor(rapidjson::kArrayType);
        factor.PushBack(srgb_to_linear(spec.color[0]), alloc);
        factor.PushBack(srgb_to_linear(spec.color[1]), alloc);
        factor.PushBack(srgb_to_linear(spec.color[2]), alloc);
        factor.PushBack(spec.opacity, alloc);

        rapidjson::Value pbr(rapidjson::kObjectType);
        pbr.AddMember("baseColorFactor", factor, alloc);
        pbr.AddMember("metallicFactor", 0.0, alloc);
        pbr.AddMember("roughnessFactor", 0.72, alloc);

        rapidjson::Value mat(rapidjson::kObjectType);
        mat.AddMember("pbrMetallicRoughness", pbr, alloc);
        if (spec.opacity < 1.0 - 1e-4)
            mat.AddMember("alphaMode", "BLEND", alloc);
        if (spec.double_sided)
            mat.AddMember("doubleSided", true, alloc);

        const int mat_idx = static_cast<int>(materials_.Size());
        materials_.PushBack(mat, alloc);
        material_cache_.emplace(key, mat_idx);
        return mat_idx;
    }

    int add_mesh(const std::string& name, const std::vector<MeshPart>& parts,
                 const int texture_materials[2])
    {
        auto& alloc = doc_.GetAllocator();
        rapidjson::Value primitives(rapidjson::kArrayType);
        for (const auto& part : parts)
        {
            if (part.geometry.indices.empty() || part.geometry.positions.empty())
                continue;
            rapidjson::Value prim = draco_ ? build_draco_primitive(part.geometry)
                                           : build_plain_primitive(part.geometry);
            const int mat_idx = (part.texture_slot == 0 || part.texture_slot == 1)
                                    ? texture_materials[part.texture_slot]
                                    : add_solid_material(part.material);
            prim.AddMember("material", mat_idx, alloc);
            primitives.PushBack(prim, alloc);
        }
        if (primitives.Empty())
            return -1;
        rapidjson::Value mesh(rapidjson::kObjectType);
        mesh.AddMember("name", rapidjson::Value(name.c_str(), alloc), alloc);
        mesh.AddMember("primitives", primitives, alloc);
        const int idx = static_cast<int>(meshes_.Size());
        meshes_.PushBack(mesh, alloc);
        return idx;
    }

    int add_node(const std::string& name, int mesh_idx,
                 const std::optional<std::array<double, 16>>& gltf_matrix,
                 const std::optional<std::string>& extras_json)
    {
        auto& alloc = doc_.GetAllocator();
        rapidjson::Value node(rapidjson::kObjectType);
        node.AddMember("name", rapidjson::Value(name.c_str(), alloc), alloc);
        if (mesh_idx >= 0)
            node.AddMember("mesh", mesh_idx, alloc);
        if (gltf_matrix && !is_identity_4x4(*gltf_matrix))
        {
            rapidjson::Value mat(rapidjson::kArrayType);
            for (double v : *gltf_matrix)
                mat.PushBack(v, alloc);
            node.AddMember("matrix", mat, alloc);
        }
        if (extras_json)
            attach_extras(node, *extras_json);
        const int idx = static_cast<int>(nodes_.Size());
        nodes_.PushBack(node, alloc);
        return idx;
    }

    void add_child(int parent_idx, int child_idx)
    {
        auto& alloc = doc_.GetAllocator();
        auto& parent = nodes_[static_cast<rapidjson::SizeType>(parent_idx)];
        if (!parent.HasMember("children"))
            parent.AddMember("children", rapidjson::Value(rapidjson::kArrayType), alloc);
        parent["children"].PushBack(child_idx, alloc);
    }

    std::vector<std::uint8_t> finish(const std::string& scene_name, const std::vector<int>& roots,
                                     const std::optional<std::string>& scene_extras)
    {
        auto& alloc = doc_.GetAllocator();
        rapidjson::Value asset(rapidjson::kObjectType);
        asset.AddMember("version", "2.0", alloc);
        asset.AddMember("generator", "Geometer", alloc);
        doc_.AddMember("asset", asset, alloc);
        doc_.AddMember("scene", 0, alloc);

        rapidjson::Value scene(rapidjson::kObjectType);
        scene.AddMember("name", rapidjson::Value(scene_name.c_str(), alloc), alloc);
        rapidjson::Value root_arr(rapidjson::kArrayType);
        for (int r : roots)
            root_arr.PushBack(r, alloc);
        scene.AddMember("nodes", root_arr, alloc);
        if (scene_extras)
            attach_extras(scene, *scene_extras);
        rapidjson::Value scenes(rapidjson::kArrayType);
        scenes.PushBack(scene, alloc);
        doc_.AddMember("scenes", scenes, alloc);

        doc_.AddMember("nodes", nodes_, alloc);
        doc_.AddMember("meshes", meshes_, alloc);
        doc_.AddMember("materials", materials_, alloc);
        if (!images_.Empty())
        {
            doc_.AddMember("images", images_, alloc);
            doc_.AddMember("textures", textures_, alloc);
            rapidjson::Value sampler(rapidjson::kObjectType);
            sampler.AddMember("wrapS", 33071, alloc);
            sampler.AddMember("wrapT", 33071, alloc);
            sampler.AddMember("minFilter", 9987, alloc);
            sampler.AddMember("magFilter", 9729, alloc);
            rapidjson::Value samplers(rapidjson::kArrayType);
            samplers.PushBack(sampler, alloc);
            doc_.AddMember("samplers", samplers, alloc);
        }
        doc_.AddMember("accessors", accessors_, alloc);
        doc_.AddMember("bufferViews", views_, alloc);
        pad_bytes(bin_, 0);
        rapidjson::Value buffer(rapidjson::kObjectType);
        buffer.AddMember("byteLength", static_cast<std::uint64_t>(bin_.size()), alloc);
        rapidjson::Value buffers(rapidjson::kArrayType);
        buffers.PushBack(buffer, alloc);
        doc_.AddMember("buffers", buffers, alloc);

        if (draco_ && used_draco_)
        {
            rapidjson::Value exts(rapidjson::kArrayType);
            exts.PushBack("KHR_draco_mesh_compression", alloc);
            rapidjson::Value req(rapidjson::kArrayType);
            req.PushBack("KHR_draco_mesh_compression", alloc);
            doc_.AddMember("extensionsUsed", exts, alloc);
            doc_.AddMember("extensionsRequired", req, alloc);
        }

        rapidjson::StringBuffer sb;
        rapidjson::Writer<rapidjson::StringBuffer> writer(sb);
        doc_.Accept(writer);
        std::vector<std::uint8_t> json_bytes(sb.GetString(), sb.GetString() + sb.GetSize());
        pad_bytes(json_bytes, static_cast<std::uint8_t>(' '));

        const std::uint64_t total_len = 12 + 8 + json_bytes.size() + 8 + bin_.size();
        if (total_len > std::numeric_limits<std::uint32_t>::max())
            throw std::runtime_error("GLB exceeds 4 GiB limit");
        std::vector<std::uint8_t> out;
        out.reserve(static_cast<size_t>(total_len));
        out.insert(out.end(), {'g', 'l', 'T', 'F'});
        write_u32_le(out, 2);
        write_u32_le(out, static_cast<std::uint32_t>(total_len));
        write_u32_le(out, static_cast<std::uint32_t>(json_bytes.size()));
        out.insert(out.end(), {'J', 'S', 'O', 'N'});
        out.insert(out.end(), json_bytes.begin(), json_bytes.end());
        write_u32_le(out, static_cast<std::uint32_t>(bin_.size()));
        out.insert(out.end(), {'B', 'I', 'N', '\0'});
        out.insert(out.end(), bin_.begin(), bin_.end());
        return out;
    }

  private:
    using MaterialKey = std::tuple<int, int, int, int, bool>;

    void attach_extras(rapidjson::Value& target, const std::string& extras_json)
    {
        rapidjson::Document parsed;
        parsed.Parse(extras_json.c_str(), extras_json.size());
        if (parsed.HasParseError() || !parsed.IsObject())
            throw std::runtime_error("invalid extras JSON object");
        rapidjson::Value copy(parsed, doc_.GetAllocator());
        target.AddMember("extras", copy, doc_.GetAllocator());
    }

    int add_view(const void* data, size_t size, int target)
    {
        pad_bytes(bin_, 0);
        const size_t offset = bin_.size();
        if (size > 0)
        {
            const auto* bytes = static_cast<const std::uint8_t*>(data);
            bin_.insert(bin_.end(), bytes, bytes + size);
        }
        auto& alloc = doc_.GetAllocator();
        rapidjson::Value view(rapidjson::kObjectType);
        view.AddMember("buffer", 0, alloc);
        view.AddMember("byteOffset", static_cast<std::uint64_t>(offset), alloc);
        view.AddMember("byteLength", static_cast<std::uint64_t>(size), alloc);
        if (target != 0)
            view.AddMember("target", target, alloc);
        const int idx = static_cast<int>(views_.Size());
        views_.PushBack(view, alloc);
        return idx;
    }

    void add_bounds(rapidjson::Value& accessor, const std::vector<std::array<float, 3>>& pos)
    {
        auto& alloc = doc_.GetAllocator();
        std::array<float, 3> mn = pos.front();
        std::array<float, 3> mx = pos.front();
        for (const auto& p : pos)
        {
            for (int c = 0; c < 3; ++c)
            {
                mn[c] = std::min(mn[c], p[c]);
                mx[c] = std::max(mx[c], p[c]);
            }
        }
        rapidjson::Value min_arr(rapidjson::kArrayType);
        rapidjson::Value max_arr(rapidjson::kArrayType);
        for (int c = 0; c < 3; ++c)
        {
            min_arr.PushBack(static_cast<double>(mn[c]), alloc);
            max_arr.PushBack(static_cast<double>(mx[c]), alloc);
        }
        accessor.AddMember("min", min_arr, alloc);
        accessor.AddMember("max", max_arr, alloc);
    }

    rapidjson::Value build_plain_primitive(const Triangles& tri)
    {
        auto& alloc = doc_.GetAllocator();
        rapidjson::Value attrs(rapidjson::kObjectType);

        // POSITION
        {
            const int view = add_view(tri.positions.data(), tri.positions.size() * 12, 34962);
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("bufferView", view, alloc);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", static_cast<std::uint64_t>(tri.positions.size()), alloc);
            acc.AddMember("type", "VEC3", alloc);
            add_bounds(acc, tri.positions);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("POSITION", idx, alloc);
        }
        // NORMAL
        if (tri.normals.size() == tri.positions.size())
        {
            const int view = add_view(tri.normals.data(), tri.normals.size() * 12, 34962);
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("bufferView", view, alloc);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", static_cast<std::uint64_t>(tri.normals.size()), alloc);
            acc.AddMember("type", "VEC3", alloc);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("NORMAL", idx, alloc);
        }
        // TEXCOORD_0
        if (tri.uv.size() == tri.positions.size())
        {
            const int view = add_view(tri.uv.data(), tri.uv.size() * 8, 34962);
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("bufferView", view, alloc);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", static_cast<std::uint64_t>(tri.uv.size()), alloc);
            acc.AddMember("type", "VEC2", alloc);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("TEXCOORD_0", idx, alloc);
        }

        // INDICES
        int idx_acc = 0;
        if (tri.positions.size() < 65535u)
        {
            std::vector<std::uint16_t> idx16(tri.indices.size());
            for (size_t i = 0; i < tri.indices.size(); ++i)
                idx16[i] = static_cast<std::uint16_t>(tri.indices[i]);
            const int view = add_view(idx16.data(), idx16.size() * 2, 34963);
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("bufferView", view, alloc);
            acc.AddMember("componentType", 5123, alloc);
            acc.AddMember("count", static_cast<std::uint64_t>(tri.indices.size()), alloc);
            acc.AddMember("type", "SCALAR", alloc);
            idx_acc = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
        }
        else
        {
            const int view = add_view(tri.indices.data(), tri.indices.size() * 4, 34963);
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("bufferView", view, alloc);
            acc.AddMember("componentType", 5125, alloc);
            acc.AddMember("count", static_cast<std::uint64_t>(tri.indices.size()), alloc);
            acc.AddMember("type", "SCALAR", alloc);
            idx_acc = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
        }

        rapidjson::Value prim(rapidjson::kObjectType);
        prim.AddMember("attributes", attrs, alloc);
        prim.AddMember("indices", idx_acc, alloc);
        return prim;
    }

    rapidjson::Value build_draco_primitive(const Triangles& tri)
    {
        const auto num_pts = static_cast<std::uint32_t>(tri.positions.size());
        const size_t num_faces = tri.indices.size() / 3;

        draco::Mesh mesh;
        mesh.set_num_points(num_pts);
        mesh.SetNumFaces(num_faces);

        auto add_attr = [&](draco::GeometryAttribute::Type type, int comps,
                            const float* data) -> std::uint32_t
        {
            draco::GeometryAttribute ga;
            ga.Init(type, nullptr, comps, draco::DT_FLOAT32, false,
                    static_cast<std::int64_t>(comps) * static_cast<std::int64_t>(sizeof(float)), 0);
            const int att_id = mesh.AddAttribute(ga, true, num_pts);
            draco::PointAttribute* pa = mesh.attribute(att_id);
            for (std::uint32_t i = 0; i < num_pts; ++i)
                pa->SetAttributeValue(draco::AttributeValueIndex(i), data + i * comps);
            return pa->unique_id();
        };

        const std::uint32_t pos_uid =
            add_attr(draco::GeometryAttribute::POSITION, 3, &tri.positions[0][0]);
        std::optional<std::uint32_t> norm_uid;
        if (tri.normals.size() == tri.positions.size())
            norm_uid = add_attr(draco::GeometryAttribute::NORMAL, 3, &tri.normals[0][0]);
        std::optional<std::uint32_t> uv_uid;
        if (tri.uv.size() == tri.positions.size())
            uv_uid = add_attr(draco::GeometryAttribute::TEX_COORD, 2, &tri.uv[0][0]);

        for (size_t f = 0; f < num_faces; ++f)
        {
            const draco::Mesh::Face face{draco::PointIndex(tri.indices[f * 3]),
                                         draco::PointIndex(tri.indices[f * 3 + 1]),
                                         draco::PointIndex(tri.indices[f * 3 + 2])};
            mesh.SetFace(draco::FaceIndex(static_cast<std::uint32_t>(f)), face);
        }

        draco::Encoder encoder;
        encoder.SetSpeedOptions(7, 7);
        // Lossless float32 positions keep thin board layers and component bases exact.
        encoder.SetAttributeQuantization(draco::GeometryAttribute::POSITION, 0);
        if (norm_uid)
            encoder.SetAttributeQuantization(draco::GeometryAttribute::NORMAL, 10);
        if (uv_uid)
            encoder.SetAttributeQuantization(draco::GeometryAttribute::TEX_COORD, 14);
        encoder.SetTrackEncodedProperties(true);

        draco::EncoderBuffer buffer;
        const draco::Status status = encoder.EncodeMeshToBuffer(mesh, &buffer);
        if (!status.ok())
            throw std::runtime_error(std::string("Draco encoding failed: ") + status.error_msg());

        if (encoder.num_encoded_points() == 0 || encoder.num_encoded_faces() == 0)
            return build_plain_primitive(tri);

        used_draco_ = true;
        const int view = add_view(buffer.data(), buffer.size(), 0);
        const std::uint64_t encoded_pts = encoder.num_encoded_points();
        const std::uint64_t encoded_indices = encoder.num_encoded_faces() * 3;

        auto& alloc = doc_.GetAllocator();
        rapidjson::Value attrs(rapidjson::kObjectType);
        rapidjson::Value draco_attrs(rapidjson::kObjectType);
        {
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", encoded_pts, alloc);
            acc.AddMember("type", "VEC3", alloc);
            add_bounds(acc, tri.positions);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("POSITION", idx, alloc);
            draco_attrs.AddMember("POSITION", pos_uid, alloc);
        }
        if (norm_uid)
        {
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", encoded_pts, alloc);
            acc.AddMember("type", "VEC3", alloc);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("NORMAL", idx, alloc);
            draco_attrs.AddMember("NORMAL", *norm_uid, alloc);
        }
        if (uv_uid)
        {
            rapidjson::Value acc(rapidjson::kObjectType);
            acc.AddMember("componentType", 5126, alloc);
            acc.AddMember("count", encoded_pts, alloc);
            acc.AddMember("type", "VEC2", alloc);
            const int idx = static_cast<int>(accessors_.Size());
            accessors_.PushBack(acc, alloc);
            attrs.AddMember("TEXCOORD_0", idx, alloc);
            draco_attrs.AddMember("TEXCOORD_0", *uv_uid, alloc);
        }

        rapidjson::Value idx_acc_val(rapidjson::kObjectType);
        idx_acc_val.AddMember("componentType", 5125, alloc);
        idx_acc_val.AddMember("count", encoded_indices, alloc);
        idx_acc_val.AddMember("type", "SCALAR", alloc);
        const int idx_acc = static_cast<int>(accessors_.Size());
        accessors_.PushBack(idx_acc_val, alloc);

        rapidjson::Value draco_ext(rapidjson::kObjectType);
        draco_ext.AddMember("bufferView", view, alloc);
        draco_ext.AddMember("attributes", draco_attrs, alloc);
        rapidjson::Value exts(rapidjson::kObjectType);
        exts.AddMember("KHR_draco_mesh_compression", draco_ext, alloc);

        rapidjson::Value prim(rapidjson::kObjectType);
        prim.AddMember("attributes", attrs, alloc);
        prim.AddMember("indices", idx_acc, alloc);
        prim.AddMember("extensions", exts, alloc);
        return prim;
    }

    bool draco_ = false;
    bool used_draco_ = false;
    rapidjson::Document doc_;
    rapidjson::Value nodes_;
    rapidjson::Value meshes_;
    rapidjson::Value materials_;
    rapidjson::Value images_;
    rapidjson::Value textures_;
    rapidjson::Value accessors_;
    rapidjson::Value views_;
    std::map<MaterialKey, int> material_cache_;
    std::vector<std::uint8_t> bin_;
};

struct Staging
{
    fs::path dir;
    explicit Staging(const fs::path& output)
    {
        for (size_t suffix = 0;; ++suffix)
        {
            dir = output;
            dir += ".glb-tmp-" + std::to_string(suffix);
            if (fs::create_directory(dir))
                break;
        }
    }
    ~Staging()
    {
        std::error_code ignored;
        fs::remove(dir / "result.glb", ignored);
        fs::remove(dir, ignored);
    }
};

bool aliases(const fs::path& a, const fs::path& b)
{
    return fs::exists(a) && fs::exists(b) && fs::equivalent(a, b);
}
} // namespace

bool write_glb_assembly(const std::filesystem::path& manifest, const std::filesystem::path& output,
                        std::string& error, std::vector<GlbDefinitionError>* rejected)
{
    error.clear();
    if (rejected)
        rejected->clear();
    try
    {
        const auto request = read_request(manifest);
        NativeOperationExecutionGuard operation;
        if (aliases(manifest, output))
            throw std::runtime_error("output aliases the manifest");
        for (const auto& [id, def] : request.definitions)
        {
            if (def.kind == Definition::Kind::step && aliases(def.step, output))
                throw std::runtime_error("output aliases input definition " + id);
            if (def.kind == Definition::Kind::textured_slab)
            {
                if (!def.top_texture.png_path.empty() && aliases(def.top_texture.png_path, output))
                    throw std::runtime_error("output aliases top texture of definition " + id);
                if (!def.bottom_texture.png_path.empty() &&
                    aliases(def.bottom_texture.png_path, output))
                    throw std::runtime_error("output aliases bottom texture of definition " + id);
            }
        }

        GlbBuilder builder(request.draco);
        using ProtoKey = std::tuple<std::string, std::optional<Rgb>, std::optional<double>>;
        std::map<ProtoKey, int> prototypes;
        std::set<std::string> omitted;
        std::map<std::string, int> groups;
        std::vector<int> roots;
        int placed_count = 0;

        for (const auto& occ : request.occurrences)
        {
            if (omitted.count(occ.definition))
                continue;
            const auto& def = request.definitions.at(occ.definition);
            const ProtoKey key = def.kind == Definition::Kind::textured_slab
                                     ? ProtoKey{occ.definition, std::nullopt, std::nullopt}
                                     : ProtoKey{occ.definition, occ.style.color, occ.style.opacity};
            auto [proto_it, added] = prototypes.try_emplace(key, -1);
            if (added)
            {
                try
                {
                    int tex_mats[2] = {-1, -1};
                    std::vector<MeshPart> parts;
                    switch (def.kind)
                    {
                    case Definition::Kind::step:
                        parts = tessellate_step_definition(def, occ.style, occ.definition);
                        break;
                    case Definition::Kind::cylinder:
                        parts = build_cylinder_mesh(def, occ.style);
                        break;
                    case Definition::Kind::sphere:
                        parts = build_sphere_mesh(def, occ.style);
                        break;
                    case Definition::Kind::extrusion:
                        parts = build_extrusion_mesh(def, occ.style);
                        break;
                    case Definition::Kind::textured_slab:
                    {
                        parts = build_textured_slab_mesh(def);
                        if (!parts.empty())
                        {
                            const auto top_png =
                                resolve_face_texture_png(def.top_texture, def.uv_frame);
                            const auto bot_png =
                                resolve_face_texture_png(def.bottom_texture, def.uv_frame);
                            tex_mats[0] = builder.add_image_material(def.top_texture.name, top_png);
                            tex_mats[1] =
                                builder.add_image_material(def.bottom_texture.name, bot_png);
                        }
                        break;
                    }
                    }
                    proto_it->second = builder.add_mesh(occ.definition, parts, tex_mats);
                }
                catch (const RejectedModel& e)
                {
                    if (rejected)
                        rejected->push_back({occ.definition, e.what(), def.optional});
                    if (!def.optional)
                        throw std::runtime_error("GLB definition " + occ.definition + ": " +
                                                 e.what());
                    omitted.insert(occ.definition);
                    continue;
                }
                catch (const Standard_Failure& e)
                {
                    const std::string msg =
                        e.GetMessageString() ? e.GetMessageString() : "OCCT operation failed";
                    if (!def.optional)
                        throw std::runtime_error("GLB definition " + occ.definition + ": " + msg);
                    if (rejected)
                        rejected->push_back({occ.definition, msg, true});
                    omitted.insert(occ.definition);
                    continue;
                }
                catch (const std::exception& e)
                {
                    if (!def.optional)
                        throw;
                    if (rejected)
                        rejected->push_back({occ.definition, e.what(), true});
                    omitted.insert(occ.definition);
                    continue;
                }
            }
            if (proto_it->second < 0)
                continue;
            const auto gltf_mat = to_gltf_column_major_matrix(occ.transform);
            const int node_idx =
                builder.add_node(occ.name, proto_it->second, gltf_mat, occ.extras_json);
            if (!occ.group.empty())
            {
                auto [grp_it, new_grp] = groups.try_emplace(occ.group, -1);
                if (new_grp)
                {
                    grp_it->second = builder.add_node(occ.group, -1, std::nullopt, std::nullopt);
                    roots.push_back(grp_it->second);
                }
                builder.add_child(grp_it->second, node_idx);
            }
            else
            {
                roots.push_back(node_idx);
            }
            ++placed_count;
        }

        if (placed_count == 0)
            throw std::runtime_error("no usable GLB assembly occurrences");

        const auto glb_bytes = builder.finish(request.name, roots, request.extras_json);
        Staging staging(output);
        const auto staged = staging.dir / "result.glb";
        std::ofstream result(staged, std::ios::binary);
        if (!result)
            throw std::runtime_error("cannot open staged GLB output");
        result.write(reinterpret_cast<const char*>(glb_bytes.data()),
                     static_cast<std::streamsize>(glb_bytes.size()));
        result.close();
        if (!result)
            throw std::runtime_error("cannot finish writing GLB");
        fs::rename(staged, output);
        return true;
    }
    catch (const Standard_Failure& e)
    {
        error = e.GetMessageString() ? e.GetMessageString() : "OCCT operation failed";
    }
    catch (const std::exception& e)
    {
        error = e.what();
    }
    return false;
}
} // namespace geometer
