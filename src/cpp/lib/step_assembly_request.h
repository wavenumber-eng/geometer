#pragma once

#include <array>
#include <filesystem>
#include <map>
#include <optional>
#include <string>
#include <vector>

namespace geometer::step_assembly
{
using Rgb = std::array<double, 3>;
struct Appearance
{
    std::optional<Rgb> color;
    std::optional<double> opacity;
};
struct Definition
{
    std::filesystem::path step;
    bool strip_root = false;
    bool optional = false;
    bool preserve_representation = false;
    std::string kind;
    double radius_mm = 0;
    double height_mm = 0;
    Appearance style;
};
struct Occurrence
{
    std::string definition;
    std::string name;
    std::string group;
    std::array<double, 16> transform;
    std::array<double, 16> rigid_transform;
    std::optional<std::array<double, 3>> scale;
    Appearance style;
};
struct Request
{
    std::string name;
    bool ap242;
    std::map<std::string, Definition> definitions;
    std::vector<Occurrence> occurrences;
};
Request read_request(const std::filesystem::path& path);
} // namespace geometer::step_assembly
