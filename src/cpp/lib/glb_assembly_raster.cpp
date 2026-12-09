#include "glb_assembly_raster.h"

#include <lodepng.h>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <stdexcept>
#include <vector>

namespace geometer::glb_assembly
{
namespace
{
constexpr double kPi = 3.14159265358979323846;
constexpr double kTwoPi = 2.0 * kPi;

int arc_steps(double radius, double sweep, double chord_error_mm)
{
    if (radius <= 1e-9 || sweep <= 1e-9)
        return 1;
    const double ratio = std::clamp(1.0 - chord_error_mm / radius, -1.0, 1.0);
    const double max_step = std::max(2.0 * std::acos(ratio), 1e-3);
    const int steps = static_cast<int>(std::ceil(sweep / max_step));
    return std::clamp(steps, 2, 256);
}

std::vector<Point2> sample_circle(double cx, double cy, double radius, bool ccw,
                                  double chord_error_mm)
{
    const int n = std::clamp(arc_steps(radius, kTwoPi, chord_error_mm), 12, 256);
    std::vector<Point2> pts;
    pts.reserve(static_cast<size_t>(n));
    for (int i = 0; i < n; ++i)
    {
        const double angle = (ccw ? 1.0 : -1.0) * kTwoPi * static_cast<double>(i) / n;
        pts.push_back({cx + radius * std::cos(angle), cy + radius * std::sin(angle)});
    }
    return pts;
}

std::vector<Point2> sample_ring(const AnalyticRing& ring, double chord_error_mm)
{
    const size_t n = ring.points.size();
    std::vector<Point2> out;
    out.reserve(n * 2);
    for (size_t i = 0; i < n; ++i)
    {
        const Point2 p0 = ring.points[i];
        const Point2 p1 = ring.points[(i + 1) % n];
        out.push_back(p0);
        if (i < ring.segs.size() && ring.segs[i].has_value())
        {
            const ArcSegment& arc = *ring.segs[i];
            const double r0 = std::hypot(p0[0] - arc.center[0], p0[1] - arc.center[1]);
            const double r1 = std::hypot(p1[0] - arc.center[0], p1[1] - arc.center[1]);
            const double r = 0.5 * (r0 + r1);
            if (r > 1e-9)
            {
                const double a0 = std::atan2(p0[1] - arc.center[1], p0[0] - arc.center[0]);
                const double a1 = std::atan2(p1[1] - arc.center[1], p1[0] - arc.center[0]);
                double sweep = arc.clockwise ? (a0 - a1) : (a1 - a0);
                while (sweep <= 1e-9)
                    sweep += kTwoPi;
                while (sweep > kTwoPi + 1e-9)
                    sweep -= kTwoPi;
                const int steps = arc_steps(r, sweep, chord_error_mm);
                for (int s = 1; s < steps; ++s)
                {
                    const double t = static_cast<double>(s) / static_cast<double>(steps);
                    const double angle = arc.clockwise ? (a0 - t * sweep) : (a0 + t * sweep);
                    out.push_back(
                        {arc.center[0] + r * std::cos(angle), arc.center[1] + r * std::sin(angle)});
                }
            }
        }
    }
    return out;
}

struct Edge
{
    double x0 = 0;
    double y0 = 0;
    double x1 = 0;
    double y1 = 0;
};

void collect_shape_edges(const AnalyticShape& shape, const UvFrame& frame, double scale_x,
                         double scale_y, double chord_mm, std::vector<Edge>& edges)
{
    const auto rings = sample_analytic_shape(shape, chord_mm);
    for (const auto& ring : rings)
    {
        if (ring.size() < 3)
            continue;
        for (size_t i = 0; i < ring.size(); ++i)
        {
            const Point2 a = ring[i];
            const Point2 b = ring[(i + 1) % ring.size()];
            const double ax = (a[0] - frame.min_x) * scale_x;
            const double ay = (frame.max_y - a[1]) * scale_y;
            const double bx = (b[0] - frame.min_x) * scale_x;
            const double by = (frame.max_y - b[1]) * scale_y;
            if (std::abs(ay - by) < 1e-9)
                continue;
            if (ay < by)
                edges.push_back({ax, ay, bx, by});
            else
                edges.push_back({bx, by, ax, ay});
        }
    }
}

std::uint8_t to_u8(double value)
{
    return static_cast<std::uint8_t>(std::clamp(std::lround(value * 255.0), 0L, 255L));
}

void blend_pixel(std::uint8_t* dst, const Rgba& src, double coverage)
{
    const double sa = src[3] * coverage;
    if (sa <= 0.0)
        return;
    const double da = static_cast<double>(dst[3]) / 255.0;
    const double out_a = sa + da * (1.0 - sa);
    if (out_a <= 1e-9)
    {
        dst[0] = dst[1] = dst[2] = dst[3] = 0;
        return;
    }
    for (int c = 0; c < 3; ++c)
    {
        const double dc = static_cast<double>(dst[c]) / 255.0;
        const double out_c = (src[c] * sa + dc * da * (1.0 - sa)) / out_a;
        dst[c] = to_u8(out_c);
    }
    dst[3] = to_u8(out_a);
}

void rasterize_layer(const FaceTextureLayer& layer, const UvFrame& frame, int width, int height,
                     std::vector<std::uint8_t>& rgba)
{
    if (layer.shapes.empty() || layer.color[3] <= 0.0)
        return;
    const double scale_x = static_cast<double>(width) / frame.width;
    const double scale_y = static_cast<double>(height) / frame.height;
    const double pixel_mm = std::min(frame.width / width, frame.height / height);
    const double chord_mm = std::max(pixel_mm * 0.35, 0.004);

    // 2x2 subpixel bitmask per pixel prevents double-blending overlapping shapes in the same layer.
    constexpr int kSub = 2;
    const int sub_w = width * kSub;
    const int sub_h = height * kSub;
    std::vector<std::uint8_t> layer_mask(static_cast<size_t>(width) * static_cast<size_t>(height),
                                         0);
    std::vector<Edge> edges;
    std::vector<double> xs;
    std::vector<std::vector<size_t>> buckets(static_cast<size_t>(height));
    int dirty_py0 = height;
    int dirty_py1 = -1;

    for (const auto& shape : layer.shapes)
    {
        edges.clear();
        collect_shape_edges(shape, frame, scale_x * kSub, scale_y * kSub, chord_mm, edges);
        if (edges.empty())
            continue;
        double min_y = static_cast<double>(sub_h);
        double max_y = 0.0;
        for (const auto& e : edges)
        {
            min_y = std::min(min_y, e.y0);
            max_y = std::max(max_y, e.y1);
        }
        const int py0 = std::clamp(static_cast<int>(std::floor(min_y / kSub)), 0, height - 1);
        const int py1 = std::clamp(static_cast<int>(std::ceil(max_y / kSub)), 0, height - 1);
        dirty_py0 = std::min(dirty_py0, py0);
        dirty_py1 = std::max(dirty_py1, py1);
        for (int py = py0; py <= py1; ++py)
            buckets[static_cast<size_t>(py)].clear();
        for (size_t idx = 0; idx < edges.size(); ++idx)
        {
            const int b0 = std::clamp(static_cast<int>(std::floor(edges[idx].y0 / kSub)), py0, py1);
            const int b1 = std::clamp(static_cast<int>(std::floor(edges[idx].y1 / kSub)), py0, py1);
            for (int py = b0; py <= b1; ++py)
                buckets[static_cast<size_t>(py)].push_back(idx);
        }
        for (int py = py0; py <= py1; ++py)
        {
            const auto& row_edges = buckets[static_cast<size_t>(py)];
            if (row_edges.empty())
                continue;
            std::uint8_t* mask_row = &layer_mask[static_cast<size_t>(py) * width];
            for (int sy = 0; sy < kSub; ++sy)
            {
                const double scan_y = static_cast<double>(py * kSub + sy) + 0.5;
                xs.clear();
                for (size_t idx : row_edges)
                {
                    const Edge& e = edges[idx];
                    if (scan_y >= e.y0 && scan_y < e.y1)
                    {
                        const double t = (scan_y - e.y0) / (e.y1 - e.y0);
                        xs.push_back(e.x0 + t * (e.x1 - e.x0));
                    }
                }
                if (xs.size() < 2)
                    continue;
                std::sort(xs.begin(), xs.end());
                for (size_t k = 0; k + 1 < xs.size(); k += 2)
                {
                    const int sx0 = std::clamp(static_cast<int>(std::ceil(xs[k] - 0.5)), 0, sub_w);
                    const int sx1 =
                        std::clamp(static_cast<int>(std::ceil(xs[k + 1] - 0.5)), 0, sub_w);
                    for (int sx = sx0; sx < sx1; ++sx)
                    {
                        const std::uint8_t bit =
                            static_cast<std::uint8_t>(1u << (sy * kSub + (sx & 1)));
                        mask_row[static_cast<size_t>(sx >> 1)] |= bit;
                    }
                }
            }
        }
    }
    if (dirty_py0 > dirty_py1)
        return;
    static constexpr double kPop4[16] = {
        0.0, 0.25, 0.25, 0.5, 0.25, 0.5, 0.5, 0.75, 0.25, 0.5, 0.5, 0.75, 0.5, 0.75, 0.75, 1.0,
    };
    for (int py = dirty_py0; py <= dirty_py1; ++py)
    {
        const std::uint8_t* mask_row = &layer_mask[static_cast<size_t>(py) * width];
        std::uint8_t* rgba_row = &rgba[static_cast<size_t>(py) * width * 4];
        for (int px = 0; px < width; ++px)
        {
            const std::uint8_t m = mask_row[static_cast<size_t>(px)];
            if (m != 0)
                blend_pixel(&rgba_row[static_cast<size_t>(px) * 4], layer.color, kPop4[m & 15]);
        }
    }
}
} // namespace

std::vector<std::vector<Point2>> sample_analytic_shape(const AnalyticShape& shape,
                                                       double chord_error_mm)
{
    std::vector<std::vector<Point2>> rings;
    if (shape.kind == AnalyticShape::Kind::disk)
    {
        rings.push_back(
            sample_circle(shape.disk.cx, shape.disk.cy, shape.disk.radius, true, chord_error_mm));
        return rings;
    }
    if (shape.kind == AnalyticShape::Kind::annulus)
    {
        rings.push_back(sample_circle(shape.annulus.cx, shape.annulus.cy,
                                      shape.annulus.outer_radius, true, chord_error_mm));
        if (shape.annulus.inner_radius > 1e-6)
        {
            rings.push_back(sample_circle(shape.annulus.cx, shape.annulus.cy,
                                          shape.annulus.inner_radius, false, chord_error_mm));
        }
        return rings;
    }
    auto outer = sample_ring(shape.polygon.outer, chord_error_mm);
    if (outer.size() < 3)
        return rings;
    rings.push_back(std::move(outer));
    for (const auto& hole : shape.polygon.holes)
    {
        auto h = sample_ring(hole, chord_error_mm);
        if (h.size() >= 3)
            rings.push_back(std::move(h));
    }
    return rings;
}

std::vector<std::uint8_t> resolve_face_texture_png(const FaceTexture& texture, const UvFrame& frame)
{
    if (!texture.png_path.empty())
    {
        std::ifstream input(texture.png_path, std::ios::binary);
        if (!input)
            throw std::runtime_error("cannot open texture PNG " + texture.png_path.u8string());
        std::vector<std::uint8_t> bytes((std::istreambuf_iterator<char>(input)),
                                        std::istreambuf_iterator<char>());
        if (bytes.size() < 8 || bytes[0] != 0x89 || bytes[1] != 'P' || bytes[2] != 'N' ||
            bytes[3] != 'G')
        {
            throw std::runtime_error("texture file is not a valid PNG: " +
                                     texture.png_path.u8string());
        }
        return bytes;
    }
    const double max_dim = std::max(frame.width, frame.height);
    const double scale =
        std::min(texture.pixels_per_mm, static_cast<double>(texture.max_image_side) / max_dim);
    const int width =
        std::clamp(static_cast<int>(std::ceil(frame.width * scale)), 16, texture.max_image_side);
    const int height =
        std::clamp(static_cast<int>(std::ceil(frame.height * scale)), 16, texture.max_image_side);
    std::vector<std::uint8_t> rgba(static_cast<size_t>(width) * static_cast<size_t>(height) * 4);
    const std::uint8_t bg[4] = {to_u8(texture.background[0]), to_u8(texture.background[1]),
                                to_u8(texture.background[2]), to_u8(texture.background[3])};
    for (size_t i = 0; i < rgba.size(); i += 4)
    {
        rgba[i] = bg[0];
        rgba[i + 1] = bg[1];
        rgba[i + 2] = bg[2];
        rgba[i + 3] = bg[3];
    }
    for (const auto& layer : texture.layers)
        rasterize_layer(layer, frame, width, height, rgba);
    std::vector<std::uint8_t> png;
    const unsigned err =
        lodepng::encode(png, rgba, static_cast<unsigned>(width), static_cast<unsigned>(height));
    if (err != 0)
        throw std::runtime_error(std::string("PNG encoding failed: ") + lodepng_error_text(err));
    return png;
}
} // namespace geometer::glb_assembly
