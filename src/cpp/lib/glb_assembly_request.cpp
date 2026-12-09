#include "glb_assembly_request.h"

#include <rapidjson/document.h>
#include <rapidjson/error/en.h>
#include <rapidjson/istreamwrapper.h>
#include <rapidjson/stringbuffer.h>
#include <rapidjson/writer.h>

#include <algorithm>
#include <cmath>
#include <fstream>
#include <set>
#include <stdexcept>
#include <string_view>

namespace geometer::glb_assembly
{
namespace
{
using Json = rapidjson::Value;

void require(bool condition, const std::string& message)
{
    if (!condition)
        throw std::runtime_error(message);
}

void fields(const Json& value, std::initializer_list<std::string_view> allowed)
{
    require(value.IsObject(), "expected an object");
    std::set<std::string_view> seen;
    for (const auto& member : value.GetObject())
    {
        std::string_view key(member.name.GetString(), member.name.GetStringLength());
        require(std::find(allowed.begin(), allowed.end(), key) != allowed.end(),
                "unknown field " + std::string(key));
        require(seen.insert(key).second, "duplicate field " + std::string(key));
    }
}

const Json& field(const Json& value, const char* key)
{
    const auto it = value.FindMember(key);
    require(it != value.MemberEnd(), std::string("missing field ") + key);
    return it->value;
}

std::string read_string(const Json& value, const char* key)
{
    const auto& v = field(value, key);
    require(v.IsString(), std::string(key) + " must be a string");
    std::string s(v.GetString(), v.GetStringLength());
    require(!s.empty() && s.find('\0') == std::string::npos,
            std::string(key) + " must be nonempty text");
    return s;
}

bool read_bool(const Json& value, const char* key, bool fallback)
{
    if (!value.HasMember(key))
        return fallback;
    const auto& v = field(value, key);
    require(v.IsBool(), std::string(key) + " must be a boolean");
    return v.GetBool();
}

double read_number(const Json& value, const char* key)
{
    require(value.IsNumber() && std::isfinite(value.GetDouble()),
            std::string(key) + " must be finite");
    return value.GetDouble();
}

template <size_t N> std::array<double, N> read_numbers(const Json& value, const char* key)
{
    const auto& arr = field(value, key);
    require(arr.IsArray() && arr.Size() == N, std::string(key) + " has incorrect length");
    std::array<double, N> result{};
    for (unsigned i = 0; i < N; ++i)
        result[i] = read_number(arr[i], key);
    return result;
}

Rgb read_rgb(const Json& value, const char* key)
{
    const auto c = read_numbers<3>(value, key);
    for (double ch : c)
        require(ch >= 0.0 && ch <= 1.0, std::string(key) + " channels must be in [0,1]");
    return c;
}

Rgba read_rgba(const Json& value, const char* key)
{
    const auto c = read_numbers<4>(value, key);
    for (double ch : c)
        require(ch >= 0.0 && ch <= 1.0, std::string(key) + " channels must be in [0,1]");
    return c;
}

Appearance read_appearance(const Json& value)
{
    Appearance style;
    if (value.HasMember("color"))
        style.color = read_rgb(value, "color");
    if (value.HasMember("opacity"))
    {
        const double alpha = read_number(field(value, "opacity"), "opacity");
        require(alpha >= 0.0 && alpha <= 1.0, "opacity must be in [0,1]");
        style.opacity = alpha;
    }
    return style;
}

std::optional<std::string> read_extras_json(const Json& value)
{
    if (!value.HasMember("extras"))
        return std::nullopt;
    const auto& extras = field(value, "extras");
    require(extras.IsObject(), "extras must be a JSON object");
    rapidjson::StringBuffer buf;
    rapidjson::Writer<rapidjson::StringBuffer> writer(buf);
    extras.Accept(writer);
    return std::string(buf.GetString(), buf.GetSize());
}

Point2 read_point2(const Json& value, const char* key)
{
    require(value.IsArray() && value.Size() == 2, std::string(key) + " must be [x, y]");
    return {read_number(value[0], key), read_number(value[1], key)};
}

AnalyticRing read_ring(const Json& value)
{
    fields(value, {"points", "segs"});
    const auto& pts = field(value, "points");
    require(pts.IsArray() && pts.Size() >= 2, "ring points must have at least 2 entries");
    AnalyticRing ring;
    ring.points.reserve(pts.Size());
    for (const auto& pt : pts.GetArray())
        ring.points.push_back(read_point2(pt, "point"));
    if (value.HasMember("segs"))
    {
        const auto& segs = field(value, "segs");
        require(segs.IsArray() && segs.Size() == ring.points.size(),
                "ring segs length must match points length");
        ring.segs.reserve(segs.Size());
        for (const auto& seg : segs.GetArray())
        {
            if (seg.IsNull())
            {
                ring.segs.push_back(std::nullopt);
            }
            else
            {
                fields(seg, {"center", "clockwise"});
                ArcSegment arc;
                arc.center = read_point2(field(seg, "center"), "center");
                const auto& cw = field(seg, "clockwise");
                require(cw.IsBool(), "clockwise must be a boolean");
                arc.clockwise = cw.GetBool();
                ring.segs.push_back(arc);
            }
        }
    }
    return ring;
}

AnalyticShape read_shape(const Json& value)
{
    require(value.IsObject(), "shape must be an object");
    AnalyticShape shape;
    if (value.HasMember("disk"))
    {
        fields(value, {"disk"});
        const auto& d = field(value, "disk");
        fields(d, {"cx", "cy", "radius"});
        shape.kind = AnalyticShape::Kind::disk;
        shape.disk.cx = read_number(field(d, "cx"), "cx");
        shape.disk.cy = read_number(field(d, "cy"), "cy");
        shape.disk.radius = read_number(field(d, "radius"), "radius");
        require(shape.disk.radius > 0.0, "disk radius must be positive");
        return shape;
    }
    if (value.HasMember("annulus"))
    {
        fields(value, {"annulus"});
        const auto& a = field(value, "annulus");
        fields(a, {"cx", "cy", "outer_radius", "inner_radius"});
        shape.kind = AnalyticShape::Kind::annulus;
        shape.annulus.cx = read_number(field(a, "cx"), "cx");
        shape.annulus.cy = read_number(field(a, "cy"), "cy");
        shape.annulus.outer_radius = read_number(field(a, "outer_radius"), "outer_radius");
        shape.annulus.inner_radius = read_number(field(a, "inner_radius"), "inner_radius");
        require(shape.annulus.outer_radius > 0.0 && shape.annulus.inner_radius >= 0.0 &&
                    shape.annulus.outer_radius > shape.annulus.inner_radius,
                "annulus radii must satisfy outer_radius > inner_radius >= 0");
        return shape;
    }
    fields(value, {"outer", "holes"});
    shape.kind = AnalyticShape::Kind::polygon;
    shape.polygon.outer = read_ring(field(value, "outer"));
    if (value.HasMember("holes"))
    {
        const auto& holes = field(value, "holes");
        require(holes.IsArray(), "holes must be an array");
        shape.polygon.holes.reserve(holes.Size());
        for (const auto& hole : holes.GetArray())
            shape.polygon.holes.push_back(read_ring(hole));
    }
    return shape;
}

std::vector<AnalyticShape> read_shapes(const Json& value, const char* key)
{
    const auto& arr = field(value, key);
    require(arr.IsArray(), std::string(key) + " must be an array");
    std::vector<AnalyticShape> out;
    out.reserve(arr.Size());
    for (const auto& item : arr.GetArray())
        out.push_back(read_shape(item));
    return out;
}

FaceTexture read_face_texture(const Json& value, const std::filesystem::path& base,
                              const std::string& default_name)
{
    require(value.IsObject(), "face texture must be an object");
    FaceTexture tex;
    tex.name = value.HasMember("name") ? read_string(value, "name") : default_name;
    if (value.HasMember("png"))
    {
        fields(value, {"name", "png"});
        tex.png_path = base / std::filesystem::u8path(read_string(value, "png"));
        return tex;
    }
    fields(value, {"name", "pixels_per_mm", "max_image_side", "background", "layers"});
    if (value.HasMember("pixels_per_mm"))
    {
        tex.pixels_per_mm = read_number(field(value, "pixels_per_mm"), "pixels_per_mm");
        require(tex.pixels_per_mm > 0.0, "pixels_per_mm must be positive");
    }
    if (value.HasMember("max_image_side"))
    {
        const auto& side = field(value, "max_image_side");
        require(side.IsInt() && side.GetInt() >= 16 && side.GetInt() <= 8192,
                "max_image_side must be an integer in [16, 8192]");
        tex.max_image_side = side.GetInt();
    }
    tex.background = read_rgba(value, "background");
    const auto& layers = field(value, "layers");
    require(layers.IsArray(), "layers must be an array");
    tex.layers.reserve(layers.Size());
    for (const auto& layer_val : layers.GetArray())
    {
        fields(layer_val, {"color", "shapes"});
        FaceTextureLayer layer;
        layer.color = read_rgba(layer_val, "color");
        layer.shapes = read_shapes(layer_val, "shapes");
        tex.layers.push_back(std::move(layer));
    }
    return tex;
}

void validate_transform(const std::array<double, 16>& m)
{
    require(m[12] == 0.0 && m[13] == 0.0 && m[14] == 0.0 && m[15] == 1.0,
            "transform last row must be [0,0,0,1]");
    const double det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) +
                       m[2] * (m[4] * m[9] - m[5] * m[8]);
    require(std::isfinite(det) && std::abs(det) > 1e-12, "transform must be invertible");
}

Definition read_definition(const Json& value, const std::filesystem::path& base)
{
    require(value.IsObject(), "definition must be an object");
    Definition d;
    if (value.HasMember("step"))
    {
        fields(value, {"id", "step", "strip_root", "optional"});
        d.kind = Definition::Kind::step;
        d.step = base / std::filesystem::u8path(read_string(value, "step"));
        const auto& strip = field(value, "strip_root");
        require(strip.IsBool(), "strip_root must be a boolean");
        d.strip_root = strip.GetBool();
        d.optional = read_bool(value, "optional", false);
        return d;
    }
    const std::string kind = read_string(value, "kind");
    if (kind == "cylinder")
    {
        fields(value, {"id", "kind", "radius_mm", "height_mm", "color", "opacity", "optional"});
        d.kind = Definition::Kind::cylinder;
        d.radius_mm = read_number(field(value, "radius_mm"), "radius_mm");
        d.height_mm = read_number(field(value, "height_mm"), "height_mm");
        require(d.radius_mm > 0.0 && d.height_mm != 0.0,
                "cylinder requires positive radius_mm and nonzero height_mm");
        d.style = read_appearance(value);
        d.optional = read_bool(value, "optional", false);
        return d;
    }
    if (kind == "sphere")
    {
        fields(value, {"id", "kind", "radius_mm", "color", "opacity", "optional"});
        d.kind = Definition::Kind::sphere;
        d.radius_mm = read_number(field(value, "radius_mm"), "radius_mm");
        require(d.radius_mm > 0.0, "sphere requires positive radius_mm");
        d.style = read_appearance(value);
        d.optional = read_bool(value, "optional", false);
        return d;
    }
    if (kind == "extrusion")
    {
        fields(value, {"id", "kind", "z0_mm", "z1_mm", "shapes", "color", "opacity", "double_sided",
                       "optional"});
        d.kind = Definition::Kind::extrusion;
        d.z0_mm = read_number(field(value, "z0_mm"), "z0_mm");
        d.z1_mm = read_number(field(value, "z1_mm"), "z1_mm");
        require(d.z1_mm > d.z0_mm, "extrusion requires z1_mm > z0_mm");
        d.shapes = read_shapes(value, "shapes");
        d.style = read_appearance(value);
        d.double_sided = read_bool(value, "double_sided", false);
        d.optional = read_bool(value, "optional", false);
        return d;
    }
    require(kind == "textured_slab", "unknown definition kind " + kind);
    fields(value, {"id", "kind", "uv_frame", "top_texture", "bottom_texture", "sections", "caps",
                   "optional"});
    d.kind = Definition::Kind::textured_slab;
    d.optional = read_bool(value, "optional", false);
    const auto& frame = field(value, "uv_frame");
    fields(frame, {"min_x", "max_y", "width", "height"});
    d.uv_frame.min_x = read_number(field(frame, "min_x"), "min_x");
    d.uv_frame.max_y = read_number(field(frame, "max_y"), "max_y");
    d.uv_frame.width = read_number(field(frame, "width"), "width");
    d.uv_frame.height = read_number(field(frame, "height"), "height");
    require(d.uv_frame.width > 0.0 && d.uv_frame.height > 0.0,
            "uv_frame width and height must be positive");
    d.top_texture = read_face_texture(field(value, "top_texture"), base, "board_top");
    d.bottom_texture = read_face_texture(field(value, "bottom_texture"), base, "board_bottom");
    const auto& sections = field(value, "sections");
    require(sections.IsArray() && !sections.Empty(), "sections must be a nonempty array");
    for (const auto& sec_val : sections.GetArray())
    {
        fields(sec_val, {"edge_color", "slabs"});
        SlabSection sec;
        sec.edge_color = read_rgb(sec_val, "edge_color");
        const auto& slabs = field(sec_val, "slabs");
        require(slabs.IsArray() && !slabs.Empty(), "slabs must be a nonempty array");
        for (const auto& slab_val : slabs.GetArray())
        {
            fields(slab_val, {"z0_mm", "z1_mm", "shapes"});
            SlabBand band;
            band.z0_mm = read_number(field(slab_val, "z0_mm"), "z0_mm");
            band.z1_mm = read_number(field(slab_val, "z1_mm"), "z1_mm");
            require(band.z1_mm > band.z0_mm, "slab band requires z1_mm > z0_mm");
            band.shapes = read_shapes(slab_val, "shapes");
            sec.slabs.push_back(std::move(band));
        }
        d.sections.push_back(std::move(sec));
    }
    if (value.HasMember("caps"))
    {
        const auto& caps = field(value, "caps");
        require(caps.IsArray(), "caps must be an array");
        for (const auto& cap_val : caps.GetArray())
        {
            fields(cap_val, {"z_mm", "top", "color", "opacity", "double_sided", "shapes"});
            FilmCap cap;
            cap.z_mm = read_number(field(cap_val, "z_mm"), "z_mm");
            cap.top = read_bool(cap_val, "top", true);
            cap.color = read_rgb(cap_val, "color");
            cap.opacity = read_number(field(cap_val, "opacity"), "opacity");
            require(cap.opacity >= 0.0 && cap.opacity <= 1.0, "cap opacity must be in [0,1]");
            cap.double_sided = read_bool(cap_val, "double_sided", true);
            cap.shapes = read_shapes(cap_val, "shapes");
            d.caps.push_back(std::move(cap));
        }
    }
    return d;
}
} // namespace

Request read_request(const std::filesystem::path& path)
{
    std::ifstream input(path, std::ios::binary);
    require(bool(input), "cannot open manifest " + path.u8string());
    rapidjson::IStreamWrapper stream(input);
    rapidjson::Document json;
    json.ParseStream<rapidjson::kParseValidateEncodingFlag>(stream);
    require(!json.HasParseError(), std::string("invalid manifest JSON: ") +
                                       rapidjson::GetParseError_En(json.GetParseError()));
    require(input.peek() == std::char_traits<char>::eof() && !input.bad(),
            "trailing bytes or I/O error in manifest");
    fields(json, {"schema", "name", "compression", "extras", "definitions", "occurrences"});
    require(read_string(json, "schema") == "geometer.glb_assembly.a0",
            "unknown GLB assembly schema");
    Request request;
    request.name = read_string(json, "name");
    if (json.HasMember("compression"))
    {
        const std::string comp = read_string(json, "compression");
        require(comp == "plain" || comp == "draco", "compression must be plain or draco");
        request.draco = (comp == "draco");
    }
    request.extras_json = read_extras_json(json);
    const auto& defs = field(json, "definitions");
    require(defs.IsArray(), "definitions must be an array");
    for (const auto& row : defs.GetArray())
    {
        auto def = read_definition(row, path.parent_path());
        const std::string id = read_string(row, "id");
        require(request.definitions.emplace(id, std::move(def)).second,
                "duplicate definition " + id);
    }
    const auto& occurrences = field(json, "occurrences");
    require(occurrences.IsArray() && !occurrences.Empty(), "occurrences must be a nonempty array");
    for (const auto& row : occurrences.GetArray())
    {
        fields(row, {"definition", "name", "group", "transform", "color", "opacity", "extras"});
        Occurrence o;
        o.definition = read_string(row, "definition");
        require(request.definitions.count(o.definition) != 0, "unknown definition " + o.definition);
        o.name = read_string(row, "name");
        if (row.HasMember("group"))
            o.group = read_string(row, "group");
        o.transform = read_numbers<16>(row, "transform");
        validate_transform(o.transform);
        o.style = read_appearance(row);
        o.extras_json = read_extras_json(row);
        request.occurrences.push_back(std::move(o));
    }
    return request;
}
} // namespace geometer::glb_assembly
