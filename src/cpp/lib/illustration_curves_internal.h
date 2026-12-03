#pragma once

#include "illustration_curves.h"

#include <cmath>
#include <cstdint>
#include <stdexcept>
#include <vector>

namespace geometer::illustration_detail
{

constexpr double kPi = 3.14159265358979323846;
constexpr double kTau = 2.0 * kPi;

// Endpoint weld grid: 1 nm in millimeter units.
constexpr double kWeldScale = 1.0e6;
// Maximum collinear simplification deviation in millimeter units (0.1 um).
constexpr double kCollinearToleranceMm = 1.0e-4;
// Maximum total angular sweep of a single fitted minor arc.
constexpr double kMaxArcSweepRad = 150.0 * kPi / 180.0;

struct QuantizedKey
{
    std::int64_t x = 0;
    std::int64_t y = 0;

    bool operator==(const QuantizedKey& other) const
    {
        return x == other.x && y == other.y;
    }

    bool operator!=(const QuantizedKey& other) const
    {
        return !(*this == other);
    }
};

struct QuantizedKeyHash
{
    std::size_t operator()(const QuantizedKey& key) const noexcept
    {
        const auto hx = static_cast<std::uint64_t>(key.x);
        const auto hy = static_cast<std::uint64_t>(key.y);
        return static_cast<std::size_t>(hx * 0x9e3779b97f4a7c15ULL ^
                                        (hy + 0x9e3779b97f4a7c15ULL + (hx << 6) + (hx >> 2)));
    }
};

struct FittedArc
{
    double center_x = 0.0;
    double center_y = 0.0;
    double radius_mm = 0.0;
    double sweep_rad = 0.0;
    bool clockwise = false;
};

struct FittedPrimitive
{
    Vec2 a = {0.0, 0.0};
    Vec2 b = {0.0, 0.0};
    ProjectedPathSegmentKind kind = ProjectedPathSegmentKind::Line;
    FittedArc arc;
    Vec2 c1 = {0.0, 0.0};
    Vec2 c2 = {0.0, 0.0};

    static FittedPrimitive make_line(Vec2 p0, Vec2 p1)
    {
        return {p0, p1, ProjectedPathSegmentKind::Line, {}, {0.0, 0.0}, {0.0, 0.0}};
    }

    static FittedPrimitive make_arc(Vec2 p0, Vec2 p1, const FittedArc& fitted)
    {
        return {p0, p1, ProjectedPathSegmentKind::Arc, fitted, {0.0, 0.0}, {0.0, 0.0}};
    }

    static FittedPrimitive make_bezier(Vec2 p0, Vec2 ctrl1, Vec2 ctrl2, Vec2 p1)
    {
        return {p0, p1, ProjectedPathSegmentKind::Bezier, {}, ctrl1, ctrl2};
    }
};

inline QuantizedKey quantize_point(Vec2 point)
{
    return {static_cast<std::int64_t>(std::llround(point[0] * kWeldScale)),
            static_cast<std::int64_t>(std::llround(point[1] * kWeldScale))};
}

inline double directed_sweep(double start, double end, bool clockwise)
{
    double delta = clockwise ? (start - end) : (end - start);
    delta = std::fmod(delta, kTau);
    if (delta < 0.0)
        delta += kTau;
    return delta;
}

inline std::vector<double> to_contract_point(Vec2 value)
{
    if (!std::isfinite(value[0]) || !std::isfinite(value[1]))
        throw std::runtime_error("Illustration geometry coordinates must be finite.");
    return {value[0], value[1]};
}

std::vector<std::vector<Vec2>> chain_run(const std::vector<Line>& lines, std::size_t begin,
                                         std::size_t end);
std::vector<Vec2> orient_closed_chain_seam(std::vector<Vec2> pts);
std::vector<Vec2> collapse_collinear(const std::vector<Vec2>& pts, double max_dev_mm);
std::vector<FittedPrimitive> fit_chain_to_primitives(const std::vector<Vec2>& pts,
                                                     const CurveFitOptions& options);

} // namespace geometer::illustration_detail
