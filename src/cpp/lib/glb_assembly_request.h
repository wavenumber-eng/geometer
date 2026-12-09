#pragma once

#include <array>
#include <filesystem>
#include <map>
#include <optional>
#include <string>
#include <vector>

namespace geometer::glb_assembly
{
using Point2 = std::array<double, 2>;
using Rgb = std::array<double, 3>;
using Rgba = std::array<double, 4>;

struct ArcSegment
{
    Point2 center{};
    bool clockwise = false;
};

struct AnalyticRing
{
    std::vector<Point2> points;
    std::vector<std::optional<ArcSegment>> segs;
};

struct DiskShape
{
    double cx = 0;
    double cy = 0;
    double radius = 0;
};

struct AnnulusShape
{
    double cx = 0;
    double cy = 0;
    double outer_radius = 0;
    double inner_radius = 0;
};

struct PolygonShape
{
    AnalyticRing outer;
    std::vector<AnalyticRing> holes;
};

struct AnalyticShape
{
    enum class Kind
    {
        disk,
        annulus,
        polygon,
    };
    Kind kind = Kind::polygon;
    DiskShape disk;
    AnnulusShape annulus;
    PolygonShape polygon;
};

struct UvFrame
{
    double min_x = 0;
    double max_y = 0;
    double width = 1;
    double height = 1;
};

struct FaceTextureLayer
{
    Rgba color{0, 0, 0, 1};
    std::vector<AnalyticShape> shapes;
};

struct FaceTexture
{
    std::string name;
    std::filesystem::path png_path; // non-empty for PNG mode
    double pixels_per_mm = 40.0;
    int max_image_side = 4096;
    Rgba background{0, 0, 0, 1};
    std::vector<FaceTextureLayer> layers;
};

struct SlabBand
{
    double z0_mm = 0;
    double z1_mm = 0;
    std::vector<AnalyticShape> shapes;
};

struct SlabSection
{
    Rgb edge_color{0.7, 0.7, 0.7};
    std::vector<SlabBand> slabs;
};

struct FilmCap
{
    double z_mm = 0;
    bool top = true;
    Rgb color{0.1, 0.4, 0.2};
    double opacity = 1.0;
    bool double_sided = true;
    std::vector<AnalyticShape> shapes;
};

struct Appearance
{
    std::optional<Rgb> color;
    std::optional<double> opacity;
};

struct Definition
{
    enum class Kind
    {
        step,
        cylinder,
        sphere,
        extrusion,
        textured_slab,
    };
    Kind kind = Kind::step;
    std::filesystem::path step;
    bool strip_root = false;
    bool optional = false;
    double radius_mm = 0;
    double height_mm = 0;
    double z0_mm = 0;
    double z1_mm = 0;
    bool double_sided = false;
    Appearance style;
    std::vector<AnalyticShape> shapes;
    UvFrame uv_frame;
    FaceTexture top_texture;
    FaceTexture bottom_texture;
    std::vector<SlabSection> sections;
    std::vector<FilmCap> caps;
};

struct Occurrence
{
    std::string definition;
    std::string name;
    std::string group;
    std::array<double, 16> transform{};
    Appearance style;
    std::optional<std::string> extras_json;
};

struct Request
{
    std::string name;
    bool draco = false;
    std::optional<std::string> extras_json;
    std::map<std::string, Definition> definitions;
    std::vector<Occurrence> occurrences;
};

Request read_request(const std::filesystem::path& path);
} // namespace geometer::glb_assembly
