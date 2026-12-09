#include "geometer/step_assembly.h"
#include "geometer/native_operation_execution_gate.h"
#include "step_assembly_preserved.h"
#include "step_assembly_request.h"
#include "step_assembly_shuo.h"
#include "step_read_status.h"
#include "step_xcaf_root_frame.h"

#include <BRepBuilderAPI_GTransform.hxx>
#include <BRepBuilderAPI_Transform.hxx>
#include <BRepPrimAPI_MakeCylinder.hxx>
#include <BRepPrimAPI_MakeSphere.hxx>
#include <BRep_Builder.hxx>
#include <DESTEP_Parameters.hxx>
#include <NCollection_Map.hxx>
#include <Quantity_ColorRGBA.hxx>
#include <STEPCAFControl_Reader.hxx>
#include <STEPCAFControl_Writer.hxx>
#include <STEPConstruct_ExternRefs.hxx>
#include <Standard_Failure.hxx>
#include <StepData_StepModel.hxx>
#include <StepRepr_SpecifiedHigherUsageOccurrence.hxx>
#include <TDataStd_Name.hxx>
#include <TDocStd_Document.hxx>
#include <TopoDS_Compound.hxx>
#include <UnitsMethods_LengthUnit.hxx>
#include <XCAFDoc_ColorTool.hxx>
#include <XCAFDoc_DocumentTool.hxx>
#include <XCAFDoc_Editor.hxx>
#include <XCAFDoc_ShapeTool.hxx>
#include <gp_GTrsf.hxx>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <map>
#include <set>
#include <stdexcept>
#include <tuple>

namespace geometer
{
namespace
{
namespace fs = std::filesystem;
using namespace step_assembly;
using Document = occ::handle<TDocStd_Document>;
using Shapes = occ::handle<XCAFDoc_ShapeTool>;

Document new_document()
{
    Document doc = new TDocStd_Document(TCollection_ExtendedString("XmlOcaf"));
    XCAFDoc_DocumentTool::SetLengthUnit(doc, 1.0, UnitsMethods_LengthUnit_Millimeter);
    return doc;
}
void name_label(const TDF_Label& label, const std::string& name)
{
    TDataStd_Name::Set(label, TCollection_ExtendedString(name.c_str(), true));
}
TDF_Label new_assembly(const Shapes& shapes, const std::string& name)
{
    TopoDS_Compound compound;
    BRep_Builder().MakeCompound(compound);
    const auto assembly = shapes->AddShape(compound, true);
    name_label(assembly, name);
    return assembly;
}
TopLoc_Location location(const std::array<double, 16>& m)
{
    gp_Trsf trsf;
    trsf.SetValues(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11]);
    return TopLoc_Location(trsf);
}
void apply_style(const TDF_Label& label, const Appearance& style, bool default_if_missing)
{
    auto colors = XCAFDoc_DocumentTool::ColorTool(label);
    Quantity_ColorRGBA existing(Quantity_Color(0.72, 0.74, 0.78, Quantity_TOC_sRGB), 1.f);
    bool has_color = colors->GetColor(label, XCAFDoc_ColorSurf, existing) ||
                     colors->GetColor(label, XCAFDoc_ColorGen, existing);
    if (!default_if_missing && !has_color)
        return;
    if (style.color)
        existing.SetRGB(Quantity_Color((*style.color)[0], (*style.color)[1], (*style.color)[2],
                                       Quantity_TOC_sRGB));
    if (style.opacity)
        existing.SetAlpha(static_cast<float>(*style.opacity));
    colors->SetColor(label, existing, XCAFDoc_ColorSurf);
}

// STEPCAF cannot carry a style on an entire nested assembly occurrence. Rewrite
// explicit surface styles within this appearance's private prototype instead.
void style_tree(const TDF_Label& label, const Appearance& style,
                NCollection_Map<TDF_Label>& visited)
{
    if (!visited.Add(label))
        return;
    auto shapes = XCAFDoc_DocumentTool::ShapeTool(label);
    TDF_Label referred;
    if (shapes->GetReferredShape(label, referred))
    {
        apply_style(label, style, false);
        style_tree(referred, style, visited);
        return;
    }
    NCollection_Sequence<TDF_Label> children;
    if (shapes->IsAssembly(label))
        shapes->GetComponents(label, children);
    else
    {
        apply_style(label, style, true);
        shapes->GetSubShapes(label, children);
        for (const auto& child : children)
            apply_style(child, style, false);
        return;
    }
    for (const auto& child : children)
        style_tree(child, style, visited);
}

struct RejectedModel : std::runtime_error
{
    using std::runtime_error::runtime_error;
};

using Scale3 = std::array<double, 3>;
using ScaleKey = std::array<std::int64_t, 3>;

std::optional<ScaleKey> quantize_scale(const std::optional<Scale3>& scale)
{
    if (!scale)
        return std::nullopt;
    return ScaleKey{static_cast<std::int64_t>(std::llround((*scale)[0] * 1e6)),
                    static_cast<std::int64_t>(std::llround((*scale)[1] * 1e6)),
                    static_cast<std::int64_t>(std::llround((*scale)[2] * 1e6))};
}

bool is_uniform_scale(const Scale3& s)
{
    return std::abs(s[0] - s[1]) <= 1e-7 && std::abs(s[0] - s[2]) <= 1e-7;
}

TopoDS_Shape apply_scale_to_shape(const TopoDS_Shape& shape, const Scale3& scale)
{
    if (is_uniform_scale(scale))
    {
        gp_Trsf trsf;
        trsf.SetScale(gp_Pnt(0.0, 0.0, 0.0), scale[0]);
        return BRepBuilderAPI_Transform(shape, trsf, true).Shape();
    }
    gp_GTrsf gtrsf;
    gtrsf.SetValue(1, 1, scale[0]);
    gtrsf.SetValue(2, 2, scale[1]);
    gtrsf.SetValue(3, 3, scale[2]);
    return BRepBuilderAPI_GTransform(shape, gtrsf, true).Shape();
}

void collect_scaled_leaves(const TDF_Label& label, const TopLoc_Location& parent_loc,
                           const Scale3& scale, const Appearance& override_style,
                           const Shapes& target_shapes, const TDF_Label& target_assembly,
                           int& leaf_index)
{
    auto src_shapes = XCAFDoc_DocumentTool::ShapeTool(label);
    const TopLoc_Location local = src_shapes->GetLocation(label);
    const TopLoc_Location combined = parent_loc * local;
    TDF_Label referred;
    if (src_shapes->GetReferredShape(label, referred))
    {
        collect_scaled_leaves(referred, combined, scale, override_style, target_shapes,
                              target_assembly, leaf_index);
        return;
    }
    if (src_shapes->IsAssembly(label))
    {
        NCollection_Sequence<TDF_Label> children;
        src_shapes->GetComponents(label, children);
        for (const auto& child : children)
            collect_scaled_leaves(child, combined, scale, override_style, target_shapes,
                                  target_assembly, leaf_index);
        return;
    }
    TopoDS_Shape shape = src_shapes->GetShape(label);
    if (shape.IsNull())
        return;
    if (!combined.IsIdentity())
        shape = shape.Moved(combined);
    const TopoDS_Shape scaled = apply_scale_to_shape(shape, scale);
    const TDF_Label leaf = target_shapes->AddShape(scaled, false);
    name_label(leaf, "scaled_" + std::to_string(leaf_index++));
    auto src_colors = XCAFDoc_DocumentTool::ColorTool(label);
    Quantity_ColorRGBA rgba(Quantity_Color(0.72, 0.74, 0.78, Quantity_TOC_sRGB), 1.f);
    bool has_color = src_colors->GetColor(label, XCAFDoc_ColorSurf, rgba) ||
                     src_colors->GetColor(label, XCAFDoc_ColorGen, rgba);
    if (override_style.color)
    {
        rgba.SetRGB(Quantity_Color((*override_style.color)[0], (*override_style.color)[1],
                                   (*override_style.color)[2], Quantity_TOC_sRGB));
        has_color = true;
    }
    if (override_style.opacity)
    {
        rgba.SetAlpha(static_cast<float>(*override_style.opacity));
        has_color = true;
    }
    if (has_color)
        XCAFDoc_DocumentTool::ColorTool(leaf)->SetColor(leaf, rgba, XCAFDoc_ColorSurf);
    target_shapes->AddComponent(target_assembly, leaf, TopLoc_Location());
}

TDF_Label imported(const Definition& definition, const Appearance& override_style,
                   const std::optional<Scale3>& scale, const Shapes& shapes, const std::string& id)
{
    STEPCAFControl_Reader reader;
    Document source = new_document();
    std::ifstream input(definition.step, std::ios::binary);
    if (!input)
        throw std::runtime_error("cannot open STEP definition " + id + " from " +
                                 definition.step.u8string());
    const auto status = read_step_stream(reader, "definition.step", input);
    if (status == StepReadStatus::invalid_model)
        throw RejectedModel("could not parse source STEP");
    if (status != StepReadStatus::ok)
        throw std::runtime_error("STEP reader failed for " + id);
    STEPConstruct_ExternRefs external(reader.Reader().WS());
    external.LoadExternRefs();
    if (external.NbExternRefs() != 0)
        throw RejectedModel("source STEP has external file references");
    const auto model = reader.Reader().StepModel();
    bool has_path_styles = false;
    for (int i = 1; i <= model->NbEntities(); ++i)
        if (model->Value(i)->IsKind(STANDARD_TYPE(StepRepr_SpecifiedHigherUsageOccurrence)))
        {
            has_path_styles = true;
            break;
        }
    reader.SetSHUOMode(has_path_styles);
    if (!reader.NbRootsForTransfer())
        throw RejectedModel("source STEP contains no transferable shapes");
    if (!reader.Transfer(source))
        throw std::runtime_error("STEP transfer failed for definition " + id);
    if (definition.strip_root)
        strip_free_shape_root_locations(source);
    NCollection_Sequence<TDF_Label> roots;
    XCAFDoc_DocumentTool::ShapeTool(source->Main())->GetFreeShapes(roots);
    if (roots.IsEmpty())
        throw RejectedModel("source STEP contains no free shapes");
    if (scale && !is_uniform_scale(*scale))
    {
        const auto assembled = new_assembly(shapes, id);
        int leaf_index = 0;
        for (const auto& root : roots)
            collect_scaled_leaves(root, TopLoc_Location(), *scale, override_style, shapes,
                                  assembled, leaf_index);
        if (leaf_index == 0)
            throw RejectedModel("source STEP contains no scalable shapes");
        return assembled;
    }
    if (scale && is_uniform_scale(*scale))
    {
        for (const auto& root : roots)
            XCAFDoc_Editor::RescaleGeometry(root, (*scale)[0]);
    }
    if (override_style.color || override_style.opacity)
    {
        NCollection_Map<TDF_Label> visited;
        for (const auto& root : roots)
            style_tree(root, override_style, visited);
    }
    const auto assembled = new_assembly(shapes, id);
    if (!XCAFDoc_Editor::Extract(roots, assembled))
        throw std::runtime_error("cannot transfer STEP definition " + id);
    if (has_path_styles)
        copy_path_styles(roots, assembled, override_style);
    return assembled;
}

TDF_Label primitive(const Definition& definition, Appearance style,
                    const std::optional<Scale3>& scale, const Shapes& shapes, const std::string& id)
{
    TopoDS_Shape shape;
    if (definition.kind == "sphere")
        shape = BRepPrimAPI_MakeSphere(definition.radius_mm).Shape();
    else
    {
        const auto axis = gp_Ax2(gp_Pnt(0, 0, 0), gp_Dir(0, 0, definition.height_mm < 0 ? -1 : 1));
        shape = BRepPrimAPI_MakeCylinder(axis, definition.radius_mm, std::abs(definition.height_mm))
                    .Shape();
    }
    if (scale)
        shape = apply_scale_to_shape(shape, *scale);
    const auto result = shapes->AddShape(shape, false);
    name_label(result, id);
    if (!style.color)
        style.color = definition.style.color;
    if (!style.opacity)
        style.opacity = definition.style.opacity;
    if (style.color || style.opacity)
        apply_style(result, style, true);
    return result;
}

TDF_Label build(const Request& request, const Shapes& shapes,
                std::vector<StepDefinitionError>* rejected, PreservedRepresentations& preserved)
{
    using Key =
        std::tuple<std::string, std::optional<Rgb>, std::optional<double>, std::optional<ScaleKey>>;
    std::map<Key, TDF_Label> prototypes;
    std::set<std::string> omitted;
    std::vector<std::pair<const Occurrence*, TDF_Label>> usable;
    for (const auto& occurrence : request.occurrences)
    {
        if (omitted.count(occurrence.definition) || preserved.count(occurrence.definition))
            continue;
        const auto& definition = request.definitions.at(occurrence.definition);
        Key key{occurrence.definition, occurrence.style.color, occurrence.style.opacity,
                quantize_scale(occurrence.scale)};
        auto [prototype, added] = prototypes.try_emplace(key);
        if (added)
        {
            try
            {
                prototype->second = definition.step.empty()
                                        ? primitive(definition, occurrence.style, occurrence.scale,
                                                    shapes, occurrence.definition)
                                        : imported(definition, occurrence.style, occurrence.scale,
                                                   shapes, occurrence.definition);
            }
            catch (const RejectedModel& e)
            {
                if (rejected)
                    rejected->push_back({occurrence.definition, e.what(), definition.optional});
                if (!definition.optional)
                    throw std::runtime_error("STEP definition " + occurrence.definition + ": " +
                                             e.what());
                omitted.insert(occurrence.definition);
                continue;
            }
            catch (const Standard_Failure& e)
            {
                const std::string msg =
                    e.GetMessageString() ? e.GetMessageString() : "OCCT operation failed";
                if (!definition.optional)
                    throw std::runtime_error("STEP definition " + occurrence.definition + ": " +
                                             msg);
                if (rejected)
                    rejected->push_back({occurrence.definition, msg, true});
                omitted.insert(occurrence.definition);
                continue;
            }
            catch (const std::exception& e)
            {
                if (!definition.optional)
                    throw;
                if (rejected)
                    rejected->push_back({occurrence.definition, e.what(), true});
                omitted.insert(occurrence.definition);
                continue;
            }
        }
        usable.emplace_back(&occurrence, prototype->second);
    }
    if (usable.empty() && preserved.empty())
        throw std::runtime_error("no usable assembly occurrences");
    auto root = new_assembly(shapes, request.name);
    std::map<std::string, TDF_Label> groups;
    for (const auto& [row, prototype] : usable)
    {
        const auto& occurrence = *row;
        auto parent = root;
        if (!occurrence.group.empty())
        {
            auto [group, new_group] = groups.try_emplace(occurrence.group);
            if (new_group)
            {
                group->second = new_assembly(shapes, occurrence.group);
                name_label(shapes->AddComponent(root, group->second, TopLoc_Location()),
                           occurrence.group);
            }
            parent = group->second;
        }
        name_label(shapes->AddComponent(parent, prototype, location(occurrence.rigid_transform)),
                   occurrence.name);
    }
    shapes->UpdateAssemblies();
    return root;
}

// Reserve a same-volume staging directory without sharing temporary names with
// concurrent exporters. Publishing only follows a fully flushed successful write.
struct Staging
{
    fs::path dir;
    explicit Staging(const fs::path& output)
    {
        for (size_t suffix = 0;; ++suffix)
        {
            dir = output;
            dir += ".assembly-tmp-" + std::to_string(suffix);
            if (fs::create_directory(dir))
                break;
        }
    }
    ~Staging()
    {
        std::error_code ignored;
        fs::remove(dir / "result.step", ignored);
        fs::remove(dir, ignored);
    }
};

bool aliases(const fs::path& a, const fs::path& b)
{
    return fs::exists(a) && fs::exists(b) && fs::equivalent(a, b);
}
} // namespace

bool write_step_assembly(const std::filesystem::path& manifest, const std::filesystem::path& output,
                         std::string& error, std::vector<StepDefinitionError>* rejected)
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
        for (const auto& entry : request.definitions)
            if (!entry.second.step.empty() && aliases(entry.second.step, output))
                throw std::runtime_error("output aliases input definition " + entry.first);
        const auto document = new_document();
        auto preserved = read_preserved_representations(request);
        const auto root =
            build(request, XCAFDoc_DocumentTool::ShapeTool(document->Main()), rejected, preserved);
        STEPCAFControl_Writer writer;
        writer.SetSHUOMode(true);
        DESTEP_Parameters parameters;
        parameters.WriteSchema = request.ap242 ? DESTEP_Parameters::WriteMode_StepSchema_AP242DIS
                                               : DESTEP_Parameters::WriteMode_StepSchema_AP214IS;
        if (!writer.Transfer(root, parameters))
            throw std::runtime_error("cannot transfer assembled STEP");
        attach_preserved_representations(preserved, writer.ChangeWriter());
        Staging staging(output);
        const auto staged = staging.dir / "result.step";
        std::ofstream result(staged, std::ios::binary);
        if (!result || writer.WriteStream(result) != IFSelect_RetDone)
            throw std::runtime_error("cannot write assembled STEP");
        result.close();
        if (!result)
            throw std::runtime_error("cannot finish assembled STEP");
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
