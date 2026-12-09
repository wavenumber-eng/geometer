#include "step_assembly_request.h"

#include <rapidjson/document.h>
#include <rapidjson/error/en.h>
#include <rapidjson/istreamwrapper.h>

#include <algorithm>
#include <cmath>
#include <fstream>
#include <set>
#include <stdexcept>
#include <string_view>

namespace geometer::step_assembly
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
    for (const auto& field : value.GetObject())
    {
        std::string_view key(field.name.GetString(), field.name.GetStringLength());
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
std::string string(const Json& value, const char* key)
{
    const auto& v = field(value, key);
    require(v.IsString(), std::string(key) + " must be a string");
    std::string s(v.GetString(), v.GetStringLength());
    require(!s.empty() && s.find('\0') == std::string::npos,
            std::string(key) + " must be nonempty text");
    return s;
}
double number(const Json& value, const char* key)
{
    require(value.IsNumber() && std::isfinite(value.GetDouble()),
            std::string(key) + " must be finite");
    return value.GetDouble();
}
template <size_t N> std::array<double, N> numbers(const Json& value, const char* key)
{
    const auto& arr = field(value, key);
    require(arr.IsArray() && arr.Size() == N, std::string(key) + " has incorrect length");
    std::array<double, N> result;
    for (unsigned i = 0; i < N; ++i)
        result[i] = number(arr[i], key);
    return result;
}
Appearance appearance(const Json& value)
{
    Appearance style;
    if (value.HasMember("color"))
    {
        style.color = numbers<3>(value, "color");
        for (double c : *style.color)
            require(c >= 0 && c <= 1, "color channels must be in [0,1]");
    }
    if (value.HasMember("opacity"))
    {
        double alpha = number(field(value, "opacity"), "opacity");
        require(alpha >= 0 && alpha <= 1, "opacity must be in [0,1]");
        style.opacity = alpha;
    }
    return style;
}
void decompose_transform(const std::array<double, 16>& m, std::array<double, 16>& rigid_out,
                         std::optional<std::array<double, 3>>& scale_out)
{
    require(m[12] == 0 && m[13] == 0 && m[14] == 0 && m[15] == 1,
            "transform last row must be [0,0,0,1]");
    constexpr double tol = 1e-6;
    constexpr double scale_eps = 1e-7;
    std::array<double, 3> scales{};
    std::array<std::array<double, 3>, 3> cols{};
    for (int j = 0; j < 3; ++j)
    {
        const double x = m[j];
        const double y = m[4 + j];
        const double z = m[8 + j];
        const double len = std::sqrt(x * x + y * y + z * z);
        require(len > 1e-9, "transform scale must be positive");
        scales[j] = len;
        cols[j] = {x / len, y / len, z / len};
    }
    for (int i = 0; i < 3; ++i)
    {
        for (int j = i + 1; j < 3; ++j)
        {
            const double dot =
                cols[i][0] * cols[j][0] + cols[i][1] * cols[j][1] + cols[i][2] * cols[j][2];
            require(std::abs(dot) <= tol, "transform must be rigid or positively scaled");
        }
    }
    const double det = cols[0][0] * (cols[1][1] * cols[2][2] - cols[1][2] * cols[2][1]) -
                       cols[1][0] * (cols[0][1] * cols[2][2] - cols[0][2] * cols[2][1]) +
                       cols[2][0] * (cols[0][1] * cols[1][2] - cols[0][2] * cols[1][1]);
    require(std::abs(det - 1.0) <= tol, "transform must be a proper rotation");
    rigid_out = {cols[0][0], cols[1][0], cols[2][0], m[3],       cols[0][1], cols[1][1],
                 cols[2][1], m[7],       cols[0][2], cols[1][2], cols[2][2], m[11],
                 0.0,        0.0,        0.0,        1.0};
    if (std::abs(scales[0] - 1.0) > scale_eps || std::abs(scales[1] - 1.0) > scale_eps ||
        std::abs(scales[2] - 1.0) > scale_eps)
    {
        scale_out = scales;
    }
    else
    {
        scale_out.reset();
    }
}
Definition read_definition(const Json& value, const std::filesystem::path& base)
{
    Definition d;
    require(value.IsObject(), "definition must be an object");
    if (value.HasMember("step"))
    {
        fields(value, {"id", "step", "strip_root", "optional", "preserve_representation"});
        d.step = base / std::filesystem::u8path(string(value, "step"));
        const auto& strip = field(value, "strip_root");
        require(strip.IsBool(), "strip_root must be a boolean");
        d.strip_root = strip.GetBool();
        if (value.HasMember("preserve_representation"))
        {
            const auto& preserve = field(value, "preserve_representation");
            require(preserve.IsBool(), "preserve_representation must be a boolean");
            d.preserve_representation = preserve.GetBool();
        }
        if (value.HasMember("optional"))
        {
            const auto& optional = field(value, "optional");
            require(optional.IsBool(), "optional must be a boolean");
            d.optional = optional.GetBool();
        }
    }
    else
    {
        d.kind = string(value, "kind");
        if (d.kind == "cylinder")
        {
            fields(value, {"id", "kind", "radius_mm", "height_mm", "color", "opacity", "optional"});
            d.height_mm = number(field(value, "height_mm"), "height_mm");
            require(d.height_mm != 0, "cylinder height_mm must be nonzero");
        }
        else
        {
            require(d.kind == "sphere", "unknown primitive kind " + d.kind);
            fields(value, {"id", "kind", "radius_mm", "color", "opacity", "optional"});
        }
        d.radius_mm = number(field(value, "radius_mm"), "radius_mm");
        require(d.radius_mm > 0, "radius_mm must be positive");
        d.style = appearance(value);
        if (value.HasMember("optional"))
        {
            const auto& optional = field(value, "optional");
            require(optional.IsBool(), "optional must be a boolean");
            d.optional = optional.GetBool();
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
    fields(json, {"schema", "name", "protocol", "definitions", "occurrences"});
    require(string(json, "schema") == "geometer.step_assembly.a0", "unknown STEP assembly schema");
    Request request;
    request.name = string(json, "name");
    auto schema = string(json, "protocol");
    require(schema == "ap242" || schema == "ap214", "protocol must be ap242 or ap214");
    request.ap242 = schema == "ap242";
    auto& defs = field(json, "definitions");
    require(defs.IsArray(), "definitions must be an array");
    for (const auto& row : defs.GetArray())
    {
        auto d = read_definition(row, path.parent_path());
        const auto id = string(row, "id");
        require(request.definitions.emplace(id, std::move(d)).second, "duplicate definition " + id);
    }
    auto& occurrences = field(json, "occurrences");
    require(occurrences.IsArray() && !occurrences.Empty(), "occurrences must be a nonempty array");
    for (const auto& row : occurrences.GetArray())
    {
        fields(row, {"definition", "name", "group", "transform", "color", "opacity"});
        Occurrence o;
        o.definition = string(row, "definition");
        require(request.definitions.count(o.definition) != 0, "unknown definition " + o.definition);
        o.name = string(row, "name");
        if (row.HasMember("group"))
            o.group = string(row, "group");
        o.transform = numbers<16>(row, "transform");
        decompose_transform(o.transform, o.rigid_transform, o.scale);
        o.style = appearance(row);
        request.occurrences.push_back(std::move(o));
    }
    return request;
}
} // namespace geometer::step_assembly
