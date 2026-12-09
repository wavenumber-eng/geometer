#include "step_assembly_shuo.h"

#include <NCollection_DataMap.hxx>
#include <NCollection_Map.hxx>
#include <Quantity_ColorRGBA.hxx>
#include <XCAFDoc_ColorTool.hxx>
#include <XCAFDoc_DocumentTool.hxx>
#include <XCAFDoc_GraphNode.hxx>
#include <XCAFDoc_ShapeTool.hxx>
#include <XCAFDoc_VisMaterial.hxx>
#include <XCAFDoc_VisMaterialTool.hxx>

#include <stdexcept>

namespace geometer::step_assembly
{
namespace
{
using Path = NCollection_Sequence<TDF_Label>;
using LabelMap = NCollection_DataMap<TDF_Label, TDF_Label>;
TDF_Label definition(const TDF_Label& l)
{
    TDF_Label d;
    return XCAFDoc_ShapeTool::GetReferredShape(l, d) ? d : l;
}
void map_components(const Path& parents, const TDF_Label& target, LabelMap& components,
                    NCollection_Map<TDF_Label>& visited)
{
    Path copies;
    XCAFDoc_ShapeTool::GetComponents(definition(target), copies);
    if (parents.Length() != copies.Length())
        throw std::runtime_error("cannot map imported STEP occurrence graph");
    for (int i = 1; i <= parents.Length(); ++i)
    {
        const auto original = parents.Value(i), copy = copies.Value(i), part = definition(original);
        if (XCAFDoc_ShapeTool::IsComponent(original))
            components.Bind(original, copy);
        if (!visited.Add(part))
            continue;
        Path nested;
        if (XCAFDoc_ShapeTool::GetComponents(part, nested))
            map_components(nested, copy, components, visited);
    }
}
void set_appearance(const TDF_Label& source, const TDF_Label& target, const Appearance& style)
{
    auto colors = XCAFDoc_DocumentTool::ColorTool(target);
    colors->SetVisibility(target, XCAFDoc_ColorTool::IsVisible(source));
    Quantity_ColorRGBA rgba;
    if (XCAFDoc_ColorTool::GetColor(source, XCAFDoc_ColorSurf, rgba) ||
        XCAFDoc_ColorTool::GetColor(source, XCAFDoc_ColorGen, rgba))
    {
        if (style.color)
            rgba.SetRGB(Quantity_Color((*style.color)[0], (*style.color)[1], (*style.color)[2],
                                       Quantity_TOC_sRGB));
        if (style.opacity)
            rgba.SetAlpha(static_cast<float>(*style.opacity));
        // OCCT's STEP higher-usage writer reads plain RGB for ColorSurf. Its
        // visual material fallback preserves alpha using surface rendering style.
        auto materials = XCAFDoc_DocumentTool::VisMaterialTool(target);
        occ::handle<XCAFDoc_VisMaterial> material = new XCAFDoc_VisMaterial;
        XCAFDoc_VisMaterialPBR pbr;
        pbr.BaseColor = rgba;
        material->SetPbrMaterial(pbr);
        materials->SetShapeMaterial(target, materials->AddMaterial(material, "occurrence surface"));
    }
    Quantity_Color curve;
    if (XCAFDoc_ColorTool::GetColor(source, XCAFDoc_ColorCurv, curve) ||
        XCAFDoc_ColorTool::GetColor(source, XCAFDoc_ColorGen, curve))
        colors->SetColor(target, curve, XCAFDoc_ColorCurv);
}
void copy_branch(const occ::handle<XCAFDoc_GraphNode>& node, const TDF_Label& styled,
                 const LabelMap& components, Path& path, const Appearance& style)
{
    const auto* component = components.Seek(node->Label().Father());
    if (!component)
        throw std::runtime_error("unmapped styled STEP occurrence");
    path.Append(*component);
    if (node->NbChildren() == 0)
    {
        occ::handle<XCAFDoc_GraphNode> copy;
        if (!XCAFDoc_DocumentTool::ShapeTool(*component)->SetSHUO(path, copy))
            throw std::runtime_error("cannot transfer styled STEP occurrence");
        set_appearance(styled, copy->Label(), style);
    }
    else
        for (int i = 1; i <= node->NbChildren(); ++i)
            copy_branch(node->GetChild(i), styled, components, path, style);
    path.Remove(path.Length());
}
void copy_root_styles(const TDF_Label& source, const TDF_Label& copy, const Appearance& style)
{
    Path originals;
    if (!XCAFDoc_ShapeTool::GetComponents(definition(source), originals))
        return;
    LabelMap components;
    NCollection_Map<TDF_Label> visited;
    map_components(originals, copy, components, visited);
    for (LabelMap::Iterator it(components); it.More(); it.Next())
    {
        NCollection_Sequence<occ::handle<TDF_Attribute>> nodes;
        XCAFDoc_ShapeTool::GetAllComponentSHUO(it.Key(), nodes);
        for (const auto& attribute : nodes)
        {
            auto node = occ::handle<XCAFDoc_GraphNode>::DownCast(attribute);
            if (!node.IsNull() && node->NbFathers() == 0)
            {
                Path path;
                copy_branch(node, node->Label(), components, path, style);
            }
        }
    }
}
} // namespace

void copy_path_styles(const Path& roots, const TDF_Label& target, const Appearance& style)
{
    // Extract creates a separate clone map for each input free root. A shared
    // subassembly can therefore have different destination labels under two roots.
    Path copies;
    XCAFDoc_ShapeTool::GetComponents(target, copies);
    if (roots.Length() != copies.Length())
        throw std::runtime_error("cannot map imported STEP roots");
    for (int i = 1; i <= roots.Length(); ++i)
        copy_root_styles(roots.Value(i), copies.Value(i), style);
}
} // namespace geometer::step_assembly
