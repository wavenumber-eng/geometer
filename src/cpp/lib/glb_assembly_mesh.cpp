#include "glb_assembly_mesh.h"
#include "glb_assembly_raster.h"
#include "step_read_status.h"
#include "step_xcaf_root_frame.h"

#include <mapbox/earcut.hpp>

#include <BRepBndLib.hxx>
#include <BRepMesh_IncrementalMesh.hxx>
#include <Bnd_Box.hxx>
#include <Quantity_ColorRGBA.hxx>
#include <RWMesh_FaceIterator.hxx>
#include <STEPCAFControl_Reader.hxx>
#include <STEPConstruct_ExternRefs.hxx>
#include <TDocStd_Document.hxx>
#include <UnitsMethods_LengthUnit.hxx>
#include <XCAFDoc_DocumentTool.hxx>
#include <XCAFDoc_ShapeTool.hxx>
#include <XCAFPrs_DocumentExplorer.hxx>

#include <algorithm>
#include <cmath>
#include <fstream>
#include <map>
#include <tuple>

namespace geometer::glb_assembly
{
namespace
{
constexpr double kPi = 3.14159265358979323846;
constexpr double kTwoPi = 2.0 * kPi;
constexpr double kChordErrorMm = 0.006;

MaterialSpec resolve_material(const Appearance& base, const Appearance& override_style,
                              bool double_sided)
{
    MaterialSpec mat;
    mat.color = override_style.color.value_or(base.color.value_or(Rgb{0.72, 0.74, 0.78}));
    mat.opacity = override_style.opacity.value_or(base.opacity.value_or(1.0));
    mat.double_sided = double_sided;
    return mat;
}

double ring_signed_area(const std::vector<Point2>& ring)
{
    double area = 0.0;
    const size_t n = ring.size();
    for (size_t i = 0; i < n; ++i)
    {
        const Point2& a = ring[i];
        const Point2& b = ring[(i + 1) % n];
        area += a[0] * b[1] - b[0] * a[1];
    }
    return 0.5 * area;
}

std::array<float, 2> uv_for(const UvFrame& frame, const Point2& p)
{
    return {static_cast<float>((p[0] - frame.min_x) / frame.width),
            static_cast<float>((frame.max_y - p[1]) / frame.height)};
}

struct SampledShape2D
{
    std::vector<std::vector<Point2>> rings;
    std::vector<Point2> flat_pts;
    std::vector<std::uint32_t> cap_indices;
};

SampledShape2D sample_and_triangulate(const AnalyticShape& shape)
{
    SampledShape2D out;
    const auto raw_rings = sample_analytic_shape(shape, kChordErrorMm);
    if (raw_rings.empty() || raw_rings[0].size() < 3)
        return out;
    out.rings.reserve(raw_rings.size());
    for (const auto& ring : raw_rings)
    {
        if (ring.size() < 3)
            continue;
        out.rings.push_back(ring);
        out.flat_pts.insert(out.flat_pts.end(), ring.begin(), ring.end());
    }
    if (!out.rings.empty())
        out.cap_indices = mapbox::earcut<std::uint32_t>(out.rings);
    return out;
}

void append_sampled_cap(Triangles& tri, const SampledShape2D& sampled, double z_mm, bool top,
                        const UvFrame* frame)
{
    if (sampled.cap_indices.empty())
        return;
    const auto base = static_cast<std::uint32_t>(tri.positions.size());
    const std::array<float, 3> normal =
        top ? std::array<float, 3>{0.f, 1.f, 0.f} : std::array<float, 3>{0.f, -1.f, 0.f};
    tri.positions.reserve(tri.positions.size() + sampled.flat_pts.size());
    tri.normals.reserve(tri.normals.size() + sampled.flat_pts.size());
    if (frame != nullptr)
        tri.uv.reserve(tri.uv.size() + sampled.flat_pts.size());
    for (const Point2& p : sampled.flat_pts)
    {
        tri.positions.push_back(to_gltf_point(p[0], p[1], z_mm));
        tri.normals.push_back(normal);
        if (frame != nullptr)
            tri.uv.push_back(uv_for(*frame, p));
    }
    tri.indices.reserve(tri.indices.size() + sampled.cap_indices.size());
    for (size_t i = 0; i + 2 < sampled.cap_indices.size(); i += 3)
    {
        const std::uint32_t a = base + sampled.cap_indices[i];
        const std::uint32_t b = base + sampled.cap_indices[i + 1];
        const std::uint32_t c = base + sampled.cap_indices[i + 2];
        // earcut produces CCW triangles in board XY; in glTF Y-up (+Z = -Y) that maps to CCW for
        // top (+Y normal) and reversed for bottom (-Y normal).
        if (top)
        {
            tri.indices.push_back(a);
            tri.indices.push_back(b);
            tri.indices.push_back(c);
        }
        else
        {
            tri.indices.push_back(a);
            tri.indices.push_back(c);
            tri.indices.push_back(b);
        }
    }
}

void append_cap(Triangles& tri, const AnalyticShape& shape, double z_mm, bool top,
                const UvFrame* frame)
{
    const auto sampled = sample_and_triangulate(shape);
    append_sampled_cap(tri, sampled, z_mm, top, frame);
}

void append_sampled_walls(Triangles& tri, const std::vector<std::vector<Point2>>& rings,
                          double z0_mm, double z1_mm)
{
    for (size_t ring_idx = 0; ring_idx < rings.size(); ++ring_idx)
    {
        std::vector<Point2> ring = rings[ring_idx];
        if (ring.size() < 3)
            continue;
        const bool is_hole = ring_idx > 0;
        const double area = ring_signed_area(ring);
        // Ensure outer is CCW (area > 0) and holes are CW (area < 0) so outward normals point out.
        if ((!is_hole && area < 0.0) || (is_hole && area > 0.0))
            std::reverse(ring.begin(), ring.end());
        const size_t n = ring.size();
        for (size_t i = 0; i < n; ++i)
        {
            const Point2 a = ring[i];
            const Point2 b = ring[(i + 1) % n];
            const double dx = b[0] - a[0];
            const double dy = b[1] - a[1];
            const double len = std::hypot(dx, dy);
            if (len <= 1e-7)
                continue;
            // Right-hand outward normal for CCW outer / CW hole in board XY.
            const auto normal = to_gltf_dir(dy / len, -dx / len, 0.0);
            const auto base = static_cast<std::uint32_t>(tri.positions.size());
            tri.positions.push_back(to_gltf_point(a[0], a[1], z0_mm));
            tri.positions.push_back(to_gltf_point(b[0], b[1], z0_mm));
            tri.positions.push_back(to_gltf_point(b[0], b[1], z1_mm));
            tri.positions.push_back(to_gltf_point(a[0], a[1], z1_mm));
            for (int k = 0; k < 4; ++k)
                tri.normals.push_back(normal);
            tri.indices.insert(tri.indices.end(),
                               {base, base + 1, base + 2, base, base + 2, base + 3});
        }
    }
}

void append_step_face(const RWMesh_FaceIterator& face, Triangles& tri)
{
    const auto node_count = static_cast<size_t>(face.NbNodes());
    if (node_count == 0 || face.NbTriangles() == 0)
        return;
    const auto base = static_cast<std::uint32_t>(tri.positions.size());
    tri.positions.reserve(tri.positions.size() + node_count);
    tri.normals.reserve(tri.normals.size() + node_count);
    const bool has_normals = face.HasNormals();
    for (int node = face.NodeLower(); node <= face.NodeUpper(); ++node)
    {
        const gp_Pnt p = face.NodeTransformed(node);
        tri.positions.push_back(to_gltf_point(p.X(), p.Y(), p.Z()));
        if (has_normals)
        {
            const gp_Dir n = face.NormalTransformed(node);
            tri.normals.push_back(to_gltf_dir(n.X(), n.Y(), n.Z()));
        }
        else
        {
            tri.normals.push_back({0.f, 1.f, 0.f});
        }
    }
    tri.indices.reserve(tri.indices.size() + static_cast<size_t>(face.NbTriangles()) * 3);
    for (int elem = face.ElemLower(); elem <= face.ElemUpper(); ++elem)
    {
        const Poly_Triangle t = face.TriangleOriented(elem);
        const int i0 = t.Value(1) - face.NodeLower();
        const int i1 = t.Value(2) - face.NodeLower();
        const int i2 = t.Value(3) - face.NodeLower();
        if (i0 < 0 || i1 < 0 || i2 < 0 || static_cast<size_t>(i0) >= node_count ||
            static_cast<size_t>(i1) >= node_count || static_cast<size_t>(i2) >= node_count)
        {
            continue;
        }
        tri.indices.push_back(base + static_cast<std::uint32_t>(i0));
        tri.indices.push_back(base + static_cast<std::uint32_t>(i1));
        tri.indices.push_back(base + static_cast<std::uint32_t>(i2));
    }
}
} // namespace

std::array<float, 3> to_gltf_point(double x_mm, double y_mm, double z_mm)
{
    return {static_cast<float>(x_mm * 0.001), static_cast<float>(z_mm * 0.001),
            static_cast<float>(-y_mm * 0.001)};
}

std::array<float, 3> to_gltf_dir(double dx, double dy, double dz)
{
    const double len = std::sqrt(dx * dx + dy * dy + dz * dz);
    if (!std::isfinite(len) || !(len > 1e-12))
        return {0.f, 1.f, 0.f};
    return {static_cast<float>(dx / len), static_cast<float>(dz / len),
            static_cast<float>(-dy / len)};
}

std::array<double, 16> to_gltf_column_major_matrix(const std::array<double, 16>& m)
{
    constexpr int axes[3] = {0, 2, 1};
    constexpr double signs[3] = {1.0, 1.0, -1.0};
    std::array<double, 16> out{};
    for (int r = 0; r < 3; ++r)
    {
        out[12 + r] = m[static_cast<size_t>(axes[r] * 4 + 3)] * 0.001 * signs[r];
        for (int c = 0; c < 3; ++c)
        {
            out[static_cast<size_t>(c * 4 + r)] =
                m[static_cast<size_t>(axes[r] * 4 + axes[c])] * signs[r] * signs[c];
        }
    }
    out[15] = 1.0;
    return out;
}

std::vector<MeshPart> build_cylinder_mesh(const Definition& def, const Appearance& override_style)
{
    const double z0 = std::min(0.0, def.height_mm);
    const double z1 = std::max(0.0, def.height_mm);
    constexpr int kSegs = 28;
    Triangles tri;
    // Side wall
    for (int i = 0; i < kSegs; ++i)
    {
        const double a0 = kTwoPi * static_cast<double>(i) / kSegs;
        const double a1 = kTwoPi * static_cast<double>(i + 1) / kSegs;
        const double c0 = std::cos(a0), s0 = std::sin(a0);
        const double c1 = std::cos(a1), s1 = std::sin(a1);
        const auto base = static_cast<std::uint32_t>(tri.positions.size());
        tri.positions.push_back(to_gltf_point(def.radius_mm * c0, def.radius_mm * s0, z0));
        tri.positions.push_back(to_gltf_point(def.radius_mm * c1, def.radius_mm * s1, z0));
        tri.positions.push_back(to_gltf_point(def.radius_mm * c1, def.radius_mm * s1, z1));
        tri.positions.push_back(to_gltf_point(def.radius_mm * c0, def.radius_mm * s0, z1));
        tri.normals.push_back(to_gltf_dir(c0, s0, 0.0));
        tri.normals.push_back(to_gltf_dir(c1, s1, 0.0));
        tri.normals.push_back(to_gltf_dir(c1, s1, 0.0));
        tri.normals.push_back(to_gltf_dir(c0, s0, 0.0));
        tri.indices.insert(tri.indices.end(), {base, base + 1, base + 2, base, base + 2, base + 3});
    }
    // Top and bottom caps
    for (bool top : {true, false})
    {
        const double z = top ? z1 : z0;
        const std::array<float, 3> n =
            top ? std::array<float, 3>{0.f, 1.f, 0.f} : std::array<float, 3>{0.f, -1.f, 0.f};
        const auto center = static_cast<std::uint32_t>(tri.positions.size());
        tri.positions.push_back(to_gltf_point(0.0, 0.0, z));
        tri.normals.push_back(n);
        for (int i = 0; i < kSegs; ++i)
        {
            const double a = kTwoPi * static_cast<double>(i) / kSegs;
            tri.positions.push_back(
                to_gltf_point(def.radius_mm * std::cos(a), def.radius_mm * std::sin(a), z));
            tri.normals.push_back(n);
        }
        for (int i = 0; i < kSegs; ++i)
        {
            const auto v0 = center + 1 + static_cast<std::uint32_t>(i);
            const auto v1 = center + 1 + static_cast<std::uint32_t>((i + 1) % kSegs);
            if (top)
                tri.indices.insert(tri.indices.end(), {center, v0, v1});
            else
                tri.indices.insert(tri.indices.end(), {center, v1, v0});
        }
    }
    MeshPart part;
    part.geometry = std::move(tri);
    part.material = resolve_material(def.style, override_style, false);
    return {std::move(part)};
}

std::vector<MeshPart> build_sphere_mesh(const Definition& def, const Appearance& override_style)
{
    constexpr int kStacks = 14;
    constexpr int kSlices = 24;
    Triangles tri;
    for (int st = 0; st <= kStacks; ++st)
    {
        const double phi = kPi * static_cast<double>(st) / kStacks;
        const double sp = std::sin(phi), cp = std::cos(phi);
        for (int sl = 0; sl <= kSlices; ++sl)
        {
            const double theta = kTwoPi * static_cast<double>(sl) / kSlices;
            const double nx = sp * std::cos(theta);
            const double ny = sp * std::sin(theta);
            const double nz = cp;
            tri.positions.push_back(
                to_gltf_point(def.radius_mm * nx, def.radius_mm * ny, def.radius_mm * nz));
            tri.normals.push_back(to_gltf_dir(nx, ny, nz));
        }
    }
    const int stride = kSlices + 1;
    for (int st = 0; st < kStacks; ++st)
    {
        for (int sl = 0; sl < kSlices; ++sl)
        {
            const auto a = static_cast<std::uint32_t>(st * stride + sl);
            const auto b = static_cast<std::uint32_t>((st + 1) * stride + sl);
            const auto c = b + 1;
            const auto d = a + 1;
            if (st > 0)
                tri.indices.insert(tri.indices.end(), {a, b, d});
            if (st + 1 < kStacks)
                tri.indices.insert(tri.indices.end(), {b, c, d});
        }
    }
    MeshPart part;
    part.geometry = std::move(tri);
    part.material = resolve_material(def.style, override_style, false);
    return {std::move(part)};
}

std::vector<MeshPart> build_extrusion_mesh(const Definition& def, const Appearance& override_style)
{
    Triangles tri;
    for (const auto& shape : def.shapes)
    {
        const auto sampled = sample_and_triangulate(shape);
        append_sampled_cap(tri, sampled, def.z1_mm, true, nullptr);
        append_sampled_cap(tri, sampled, def.z0_mm, false, nullptr);
        append_sampled_walls(tri, sampled.rings, def.z0_mm, def.z1_mm);
    }
    if (tri.indices.empty())
        return {};
    MeshPart part;
    part.geometry = std::move(tri);
    part.material = resolve_material(def.style, override_style, def.double_sided);
    return {std::move(part)};
}

std::vector<MeshPart> build_textured_slab_mesh(const Definition& def)
{
    std::vector<MeshPart> parts;
    Triangles top_tri;
    Triangles bottom_tri;
    for (const auto& sec : def.sections)
    {
        Triangles edge_tri;
        for (const auto& slab : sec.slabs)
        {
            for (const auto& shape : slab.shapes)
            {
                const auto sampled = sample_and_triangulate(shape);
                append_sampled_cap(top_tri, sampled, slab.z1_mm, true, &def.uv_frame);
                append_sampled_cap(bottom_tri, sampled, slab.z0_mm, false, &def.uv_frame);
                append_sampled_walls(edge_tri, sampled.rings, slab.z0_mm, slab.z1_mm);
            }
        }
        if (!edge_tri.indices.empty())
        {
            MeshPart edge;
            edge.geometry = std::move(edge_tri);
            edge.material.color = sec.edge_color;
            edge.material.opacity = 1.0;
            parts.push_back(std::move(edge));
        }
    }
    if (!top_tri.indices.empty())
    {
        MeshPart top;
        top.geometry = std::move(top_tri);
        top.texture_slot = 0;
        parts.push_back(std::move(top));
    }
    if (!bottom_tri.indices.empty())
    {
        MeshPart bot;
        bot.geometry = std::move(bottom_tri);
        bot.texture_slot = 1;
        parts.push_back(std::move(bot));
    }
    for (const auto& cap : def.caps)
    {
        Triangles cap_tri;
        for (const auto& shape : cap.shapes)
            append_cap(cap_tri, shape, cap.z_mm, cap.top, nullptr);
        if (!cap_tri.indices.empty())
        {
            MeshPart part;
            part.geometry = std::move(cap_tri);
            part.material.color = cap.color;
            part.material.opacity = cap.opacity;
            part.material.double_sided = cap.double_sided;
            parts.push_back(std::move(part));
        }
    }
    return parts;
}

std::vector<MeshPart> tessellate_step_definition(const Definition& def,
                                                 const Appearance& override_style,
                                                 const std::string& id)
{
    STEPCAFControl_Reader reader;
    occ::handle<TDocStd_Document> doc = new TDocStd_Document(TCollection_ExtendedString("XmlOcaf"));
    XCAFDoc_DocumentTool::SetLengthUnit(doc, 1.0, UnitsMethods_LengthUnit_Millimeter);
    std::ifstream input(def.step, std::ios::binary);
    if (!input)
        throw std::runtime_error("cannot open STEP definition " + id + " from " +
                                 def.step.u8string());
    const auto status = read_step_stream(reader, "definition.step", input);
    if (status == StepReadStatus::invalid_model)
        throw RejectedModel("could not parse source STEP");
    if (status != StepReadStatus::ok)
        throw std::runtime_error("STEP reader failed for " + id);
    STEPConstruct_ExternRefs external(reader.Reader().WS());
    external.LoadExternRefs();
    if (external.NbExternRefs() != 0)
        throw RejectedModel("source STEP has external file references");
    if (!reader.NbRootsForTransfer())
        throw RejectedModel("source STEP contains no transferable shapes");
    if (!reader.Transfer(doc))
        throw std::runtime_error("STEP transfer failed for definition " + id);
    if (def.strip_root)
        strip_free_shape_root_locations(doc);
    NCollection_Sequence<TDF_Label> roots;
    XCAFDoc_DocumentTool::ShapeTool(doc->Main())->GetFreeShapes(roots);
    if (roots.IsEmpty())
        throw RejectedModel("source STEP contains no free shapes");

    // Compute model bounding box for adaptive deflection.
    Bnd_Box bbox;
    for (XCAFPrs_DocumentExplorer it(doc, XCAFPrs_DocumentExplorerFlags_OnlyLeafNodes); it.More();
         it.Next())
    {
        const auto& node = it.Current();
        TopoDS_Shape s = XCAFDoc_ShapeTool::GetShape(node.RefLabel);
        if (!s.IsNull())
        {
            if (!node.Location.IsIdentity())
                s = s.Moved(node.Location);
            BRepBndLib::Add(s, bbox);
        }
    }
    double deflection = 0.05;
    if (!bbox.IsVoid())
    {
        const double diag = std::sqrt(bbox.SquareExtent());
        deflection = std::clamp(diag * 0.003, 0.005, 0.25);
    }

    for (XCAFPrs_DocumentExplorer it(doc, XCAFPrs_DocumentExplorerFlags_OnlyLeafNodes); it.More();
         it.Next())
    {
        const auto& node = it.Current();
        TopoDS_Shape s = XCAFDoc_ShapeTool::GetShape(node.RefLabel);
        if (!s.IsNull())
            BRepMesh_IncrementalMesh(s, deflection, false, 0.5, true);
    }

    using ColorKey = std::tuple<int, int, int, int>;
    std::map<ColorKey, MeshPart> grouped;
    for (XCAFPrs_DocumentExplorer it(doc, XCAFPrs_DocumentExplorerFlags_OnlyLeafNodes); it.More();
         it.Next())
    {
        const auto& node = it.Current();
        for (RWMesh_FaceIterator face(node.RefLabel, node.Location, true, node.Style); face.More();
             face.Next())
        {
            Rgb color{0.72, 0.74, 0.78};
            double opacity = 1.0;
            if (face.HasFaceColor())
            {
                double r = 0, g = 0, b = 0;
                face.FaceColor().GetRGB().Values(r, g, b, Quantity_TOC_sRGB);
                color = {r, g, b};
                opacity = face.FaceColor().Alpha();
            }
            if (override_style.color)
                color = *override_style.color;
            if (override_style.opacity)
                opacity = *override_style.opacity;
            const ColorKey key{static_cast<int>(std::lround(color[0] * 1000.0)),
                               static_cast<int>(std::lround(color[1] * 1000.0)),
                               static_cast<int>(std::lround(color[2] * 1000.0)),
                               static_cast<int>(std::lround(opacity * 1000.0))};
            auto& part = grouped[key];
            part.material.color = color;
            part.material.opacity = opacity;
            append_step_face(face, part.geometry);
        }
    }

    std::vector<MeshPart> out;
    out.reserve(grouped.size());
    for (auto& [key, part] : grouped)
    {
        if (!part.geometry.indices.empty())
            out.push_back(std::move(part));
    }
    if (out.empty())
        throw RejectedModel("STEP tessellation produced no triangles");
    return out;
}
} // namespace geometer::glb_assembly
