#include "geometer/step_assembly.h"
#include "step_assembly_shuo.h"

#include <BRepBndLib.hxx>
#include <BRep_Builder.hxx>
#include <Bnd_Box.hxx>
#include <Quantity_ColorRGBA.hxx>
#include <STEPCAFControl_Reader.hxx>
#include <STEPCAFControl_Writer.hxx>
#include <TDataStd_Name.hxx>
#include <TDocStd_Document.hxx>
#include <TopoDS_Compound.hxx>
#include <XCAFDoc_ColorTool.hxx>
#include <XCAFDoc_DocumentTool.hxx>
#include <XCAFDoc_Editor.hxx>
#include <XCAFDoc_GraphNode.hxx>
#include <XCAFDoc_ShapeTool.hxx>
#include <XCAFDoc_VisMaterial.hxx>
#include <XCAFDoc_VisMaterialTool.hxx>

#include <array>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <map>
#include <stdexcept>

namespace
{
namespace fs = std::filesystem;
void check(bool condition, const std::string& message)
{
    if (!condition)
        throw std::runtime_error(message);
}
std::string contents(const fs::path& p)
{
    std::ifstream f(p, std::ios::binary);
    return {std::istreambuf_iterator<char>(f), std::istreambuf_iterator<char>()};
}
std::string name(TDF_Label label)
{
    occ::handle<TDataStd_Name> n;
    check(label.FindAttribute(TDataStd_Name::GetID(), n), "missing STEP name");
    return TCollection_AsciiString(n->Get()).ToCString();
}
occ::handle<TDocStd_Document> reopen(const fs::path& path)
{
    occ::handle<TDocStd_Document> doc = new TDocStd_Document("XmlOcaf");
    STEPCAFControl_Reader reader;
    reader.SetSHUOMode(true);
    check(reader.ReadFile(path.u8string().c_str()) == IFSelect_RetDone && reader.Transfer(doc),
          "independent STEP reopen failed");
    return doc;
}
TDF_Label referred(const TDF_Label& occurrence)
{
    TDF_Label label;
    check(XCAFDoc_ShapeTool::GetReferredShape(occurrence, label), "missing occurrence reference");
    return label;
}
std::map<std::string, TDF_Label> children(const TDF_Label& assembly)
{
    NCollection_Sequence<TDF_Label> labels;
    check(XCAFDoc_ShapeTool::GetComponents(assembly, labels), "expected subassembly");
    std::map<std::string, TDF_Label> result;
    for (const auto& label : labels)
        check(result.emplace(name(label), label).second, "duplicate name in test assembly");
    return result;
}
std::array<double, 6> bounds(TDF_Label label)
{
    Bnd_Box box;
    BRepBndLib::AddOptimal(XCAFDoc_ShapeTool::GetShape(label), box, false, false);
    std::array<double, 6> b;
    box.Get(b[0], b[1], b[2], b[3], b[4], b[5]);
    return b;
}
TDF_Label root(const occ::handle<TDocStd_Document>& doc)
{
    NCollection_Sequence<TDF_Label> labels;
    XCAFDoc_DocumentTool::ShapeTool(doc->Main())->GetFreeShapes(labels);
    check(labels.Length() == 1, "expected exactly one free root");
    return labels.First();
}
void close_to(double a, double b)
{
    check(std::abs(a - b) < 1e-5, "expected " + std::to_string(b) + ", got " + std::to_string(a));
}
const char* seed = R"({
    "schema":"geometer.step_assembly.a0","name":"source","protocol":"ap242",
    "definitions":[{"id":"pin","kind":"cylinder","radius_mm":1,"height_mm":-4,"color":[0.1,0.5,0.3],"opacity":0.45},
                   {"id":"ball","kind":"sphere","radius_mm":2}],
    "occurrences":[{"definition":"pin","name":"contact","group":"multi","transform":[0,0,1,9,0,1,0,2,-1,0,0,3,0,0,0,1]},
                   {"definition":"ball","name":"solder","group":"multi","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}]})";
void author_nested_tint(const occ::handle<TDocStd_Document>& document, const fs::path& source)
{
    auto shapes = XCAFDoc_DocumentTool::ShapeTool(document->Main());
    auto assembly = root(document);
    auto multi = children(assembly).at("multi");
    gp_Trsf translation;
    translation.SetTranslation(gp_Vec(17, 0, 0));
    auto plain = shapes->AddComponent(assembly, referred(multi), TopLoc_Location(translation));
    TDataStd_Name::Set(plain, TCollection_ExtendedString("plain"));
    shapes->UpdateAssemblies();
    NCollection_Sequence<TDF_Label> path;
    path.Append(plain);
    path.Append(children(referred(plain)).at("contact"));
    occ::handle<XCAFDoc_GraphNode> shuo;
    check(shapes->SetSHUO(path, shuo), "could not author test occurrence path");
    occ::handle<XCAFDoc_VisMaterial> material = new XCAFDoc_VisMaterial;
    XCAFDoc_VisMaterialPBR pbr;
    pbr.BaseColor = Quantity_ColorRGBA(Quantity_Color(0.8, 0.1, 0.4, Quantity_TOC_sRGB), 0.6f);
    material->SetPbrMaterial(pbr);
    auto materials = XCAFDoc_DocumentTool::VisMaterialTool(document->Main());
    materials->SetShapeMaterial(shuo->Label(), materials->AddMaterial(material, "tint"));
    STEPCAFControl_Writer writer;
    writer.SetSHUOMode(true);
    check(writer.Transfer(document) && writer.Write(source.u8string().c_str()) == IFSelect_RetDone,
          "could not write test path tint");
    check(contents(source).find("SPECIFIED_HIGHER_USAGE_OCCURRENCE") != std::string::npos,
          "fixture has no styled path");
}
void check_nested_tint(const TDF_Label& assembly, double alpha)
{
    auto occurrence = children(assembly).at("plain");
    NCollection_Sequence<occ::handle<TDF_Attribute>> attrs;
    XCAFDoc_ShapeTool::GetAllComponentSHUO(occurrence, attrs);
    check(attrs.Length() == 1, "lost path-specific style");
    auto graph = occ::handle<XCAFDoc_GraphNode>::DownCast(attrs.First());
    check(graph->NbChildren() == 1 &&
              graph->GetChild(1)->Label().Father() == children(referred(occurrence)).at("contact"),
          "style targets incorrect nested occurrence");
    Quantity_ColorRGBA rgba;
    check(XCAFDoc_ColorTool::GetColor(attrs.First()->Label(), XCAFDoc_ColorSurf, rgba),
          "missing path-specific surface color");
    double r, g, b;
    rgba.GetRGB().Values(r, g, b, Quantity_TOC_sRGB);
    close_to(r, 0.8);
    close_to(g, 0.1);
    close_to(b, 0.4);
    close_to(rgba.Alpha(), alpha);
}
void check_multiple_free_roots(const occ::handle<TDocStd_Document>& source)
{
    auto original = root(source);
    auto shapes = XCAFDoc_DocumentTool::ShapeTool(source->Main());
    auto shared = referred(children(original).at("plain"));
    TopoDS_Compound compound;
    BRep_Builder().MakeCompound(compound);
    auto second = shapes->AddShape(compound, true);
    auto instance = shapes->AddComponent(second, shared, TopLoc_Location());
    TDataStd_Name::Set(instance, TCollection_ExtendedString("other"));
    NCollection_Sequence<TDF_Label> path;
    path.Append(instance);
    path.Append(children(shared).at("solder"));
    occ::handle<XCAFDoc_GraphNode> shuo;
    check(shapes->SetSHUO(path, shuo), "could not author second root tint");
    XCAFDoc_DocumentTool::ColorTool(source->Main())
        ->SetColor(shuo->Label(), Quantity_Color(Quantity_NOC_RED), XCAFDoc_ColorSurf);
    shapes->UpdateAssemblies();
    occ::handle<TDocStd_Document> dest = new TDocStd_Document("XmlOcaf");
    TopoDS_Compound wrapper;
    BRep_Builder().MakeCompound(wrapper);
    auto target = XCAFDoc_DocumentTool::ShapeTool(dest->Main())->AddShape(wrapper, true);
    NCollection_Sequence<TDF_Label> roots;
    roots.Append(original);
    roots.Append(second);
    check(XCAFDoc_Editor::Extract(roots, target), "could not clone free roots");
    geometer::step_assembly::copy_path_styles(roots, target, {});
    NCollection_Sequence<TDF_Label> copies;
    XCAFDoc_ShapeTool::GetComponents(target, copies);
    auto other = children(referred(copies.Last())).at("other");
    NCollection_Sequence<occ::handle<TDF_Attribute>> attrs;
    XCAFDoc_ShapeTool::GetAllComponentSHUO(other, attrs);
    check(attrs.Length() == 1, "lost second root style");
    auto head = occ::handle<XCAFDoc_GraphNode>::DownCast(attrs.First());
    check(head->GetChild(1)->Label().Father() == children(referred(other)).at("solder"),
          "crossed source free-root clone maps");
}
void run(const fs::path& fixture)
{
    const fs::path manifest = "step_assembly_test.json", source = "step_assembly_source.step",
                   output = "step_assembly_output.step";
    const fs::path slab = "step_assembly_slab.step";
    fs::copy_file(fixture, slab, fs::copy_options::overwrite_existing);
    std::string error;
    std::ofstream(manifest) << seed;
    check(geometer::write_step_assembly(manifest, source, error), error);
    auto material_doc = reopen(source);
    auto src_pins = children(referred(children(root(material_doc)).at("multi")));
    auto pin_bounds = bounds(src_pins.at("contact"));
    close_to(pin_bounds[0], 5);
    close_to(pin_bounds[3], 9);
    close_to(pin_bounds[1], 1);
    close_to(pin_bounds[5], 4);
    author_nested_tint(material_doc, source);
    check_nested_tint(root(reopen(source)), 0.6);
    check_multiple_free_roots(reopen(source));

    const auto slab_document = reopen(slab);
    const auto original_slab = root(slab_document);
    const auto slab_bounds = bounds(original_slab);
    const bool source_is_ap242 = contents(source).find("AP242_MANAGED_MODEL") != std::string::npos;
    for (const std::string protocol : {"ap214", "ap242"})
    {
        std::ofstream f(manifest);
        f << R"({"schema":"geometer.step_assembly.a0","name":"complete","protocol":")" << protocol
          << R"(",
            "definitions":[{"id":"base","step":"step_assembly_source.step","strip_root":false},
                           {"id":"as_graph","step":"step_assembly_source.step","strip_root":false,"preserve_representation":true},
                           {"id":"slab","step":"step_assembly_slab.step","strip_root":false,"preserve_representation":true},
                           {"id":"local","step":"step_assembly_slab.step","strip_root":true}],
            "occurrences":[{"definition":"base","name":"foo__U1","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                           {"definition":"as_graph","name":"retained","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                           {"definition":"base","name":"foo__U2","transform":[1,0,0,20,0,1,0,0,0,0,1,0,0,0,0,1]},
                           {"definition":"base","name":"override","opacity":0.7,"transform":[1,0,0,40,0,1,0,0,0,0,1,0,0,0,0,1]},
                           {"definition":"slab","name":"global","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                           {"definition":"local","name":"naked","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}]})";
        f.close();
        check(geometer::write_step_assembly(manifest, output, error), error);
        const auto data = contents(output);
        check(data.find(protocol == "ap214" ? "AUTOMOTIVE_DESIGN" : "AP242_MANAGED_MODEL") !=
                  std::string::npos,
              "wrong STEP protocol");
        auto doc = reopen(output);
        auto assembly = root(doc);
        check(name(assembly) == "complete", "lost assembly name");
        auto occurrences = children(assembly);
        check(name(referred(occurrences.at("global"))) == "slab",
              "nonidentity source root must follow the ordinary import path");
        const bool matching = source_is_ap242 == (protocol == "ap242");
        check(name(referred(occurrences.at("retained"))) == (matching ? "source" : "as_graph"),
              "preserve matching representation and convert a different STEP edition");
        if (matching)
            check_nested_tint(referred(occurrences.at("retained")), 0.6);
        check(referred(occurrences.at("foo__U1")) == referred(occurrences.at("foo__U2")),
              "prototype was duplicated");
        auto copied = bounds(occurrences.at("global")), local = bounds(occurrences.at("naked"));
        for (size_t i = 0; i < 6; ++i)
            close_to(copied[i], slab_bounds[i]);
        check(std::abs(local[2] - copied[2]) > 0.1, "free root was not stripped");
        close_to(bounds(occurrences.at("foo__U2"))[3], bounds(occurrences.at("foo__U1"))[3] + 20);
        for (const auto& pair : {std::make_pair("foo__U1", 0.45), std::make_pair("override", 0.7)})
        {
            auto src = children(referred(occurrences.at(pair.first))).begin()->second;
            check_nested_tint(referred(src), pair.first == std::string("override") ? 0.7 : 0.6);
            auto multi = children(referred(src)).at("multi");
            auto contact = children(referred(multi)).at("contact");
            auto position = bounds(contact);
            for (size_t i = 0; i < 6; ++i)
                close_to(position[i], pin_bounds[i]);
            Quantity_ColorRGBA rgba;
            check(XCAFDoc_ColorTool::GetColor(referred(contact), XCAFDoc_ColorSurf, rgba) ||
                      XCAFDoc_ColorTool::GetColor(referred(contact), XCAFDoc_ColorGen, rgba),
                  "lost color of nested pin");
            close_to(rgba.Alpha(), pair.second);
            double red, green, blue;
            rgba.GetRGB().Values(red, green, blue, Quantity_TOC_sRGB);
            close_to(red, 0.1);
            close_to(green, 0.5);
            close_to(blue, 0.3);
        }
    }
    const auto preserved = contents(output);
    // Positive uniform and anisotropic scaling (with prototype sharing per scale triple).
    {
        const std::string scaled =
            R"({"schema":"geometer.step_assembly.a0","name":"scaled","protocol":"ap242",
           "definitions":[{"id":"ball","kind":"sphere","radius_mm":1}],
           "occurrences":[{"definition":"ball","name":"uni_a","transform":[2,0,0,0,0,2,0,0,0,0,2,0,0,0,0,1]},
                          {"definition":"ball","name":"uni_b","transform":[2,0,0,10,0,2,0,0,0,0,2,0,0,0,0,1]},
                          {"definition":"ball","name":"aniso","transform":[2,0,0,0,0,0.5,0,0,0,0,3,0,0,0,0,1]}]})";
        std::ofstream(manifest) << scaled;
        check(geometer::write_step_assembly(manifest, output, error), error);
        auto scaled_doc = reopen(output);
        auto occs = children(root(scaled_doc));
        check(referred(occs.at("uni_a")) == referred(occs.at("uni_b")),
              "identically scaled prototypes were duplicated");
        auto ub = bounds(occs.at("uni_a"));
        close_to(ub[3] - ub[0], 4.0);
        close_to(ub[4] - ub[1], 4.0);
        close_to(ub[5] - ub[2], 4.0);
        auto ab = bounds(occs.at("aniso"));
        close_to(ab[3] - ab[0], 4.0);
        close_to(ab[4] - ab[1], 1.0);
        close_to(ab[5] - ab[2], 6.0);
    }
    // Reject sheared transform and reflected transform.
    const auto saved_after_scale = contents(output);
    auto sheared = std::string(seed);
    sheared.replace(sheared.find("1,0,0,0,0,1,0,0,0,0,1,0"), 23, "1,0.5,0,0,0,1,0,0,0,0,1,0");
    std::ofstream(manifest) << sheared;
    check(!geometer::write_step_assembly(manifest, output, error) &&
              error.find("rigid") != std::string::npos,
          "accepted sheared transform");
    auto reflected = std::string(seed);
    reflected.replace(reflected.find("1,0,0,0,0,1,0,0,0,0,1,0"), 23, "-1,0,0,0,0,1,0,0,0,0,1,0");
    std::ofstream(manifest) << reflected;
    check(!geometer::write_step_assembly(manifest, output, error) &&
              error.find("proper rotation") != std::string::npos,
          "accepted reflected transform");
    check(contents(output) == saved_after_scale, "failed assembly replaced previous output");
    (void)preserved;
    {
        std::ofstream malformed(manifest, std::ios::binary);
        malformed << seed;
        malformed.put('\0');
        malformed << "hidden";
    }
    check(!geometer::write_step_assembly(manifest, output, error),
          "accepted bytes following a raw NUL");
    const fs::path damaged = "step_assembly_incomplete.step";
    std::ofstream(damaged) << "invalid STEP data";
    const std::string partial =
        R"({"schema":"geometer.step_assembly.a0","name":"partial","protocol":"ap214",
       "definitions":[{"id":"failed","step":"step_assembly_incomplete.step","optional":true,"strip_root":true},
                      {"id":"ball","kind":"sphere","radius_mm":1}],
       "occurrences":[{"definition":"failed","name":"missing","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                      {"definition":"ball","name":"survivor","group":"single","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                      {"definition":"failed","name":"repeated","group":"single","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}]})";
    std::vector<geometer::StepDefinitionError> rejected;
    std::ofstream(manifest) << partial;
    check(geometer::write_step_assembly(manifest, output, error, &rejected), error);
    check(rejected.size() == 1 && rejected.front().id == "failed" && rejected.front().optional,
          "missing optional input diagnostic");
    const auto partial_document = reopen(output);
    const auto kept = children(root(partial_document));
    check(kept.size() == 1 && kept.count("single") &&
              children(referred(kept.at("single"))).count("survivor"),
          "optional model rejection removed the valid occurrence or its named group");
    auto required = partial;
    required.replace(required.find("\"optional\":true"), 15, "\"optional\":false");
    std::ofstream(manifest) << required;
    check(!geometer::write_step_assembly(manifest, output, error, &rejected) &&
              rejected.size() == 1 && !rejected.front().optional,
          "damaged required input was accepted");
    // Single preserved occurrence (with all optional occurrences rejected) must not fail
    // and must preserve the root assembly name and child occurrence without B-Rep retransfer.
    {
        const std::string preserved_only =
            R"({"schema":"geometer.step_assembly.a0","name":"bare_board","protocol":"ap242",
           "definitions":[{"id":"as_graph","step":"step_assembly_source.step","strip_root":false,"preserve_representation":true},
                          {"id":"failed","step":"step_assembly_incomplete.step","optional":true,"strip_root":true},
                          {"id":"opt_cyl","kind":"cylinder","radius_mm":0.5,"height_mm":2.0,"optional":true},
                          {"id":"opt_sph","kind":"sphere","radius_mm":0.5,"optional":true}],
           "occurrences":[{"definition":"as_graph","name":"bare_board__pcb","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                          {"definition":"failed","name":"bad_part","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}]})";
        std::ofstream(manifest) << preserved_only;
        check(geometer::write_step_assembly(manifest, output, error, &rejected), error);
        check(rejected.size() == 1 && rejected.front().id == "failed",
              "missing rejected optional diagnostic on preserved-only assembly");
        auto doc = reopen(output);
        auto assembly = root(doc);
        check(name(assembly) == "bare_board", "lost root name on preserved-only assembly");
        auto occs = children(assembly);
        check(occs.size() == 1 && occs.count("bare_board__pcb"),
              "lost preserved child occurrence on preserved-only assembly");
    }
    // Optional analytic cylinder and sphere definitions are accepted and placed.
    {
        const std::string opt_analytic =
            R"({"schema":"geometer.step_assembly.a0","name":"opt_analytic","protocol":"ap242",
           "definitions":[{"id":"opt_cyl","kind":"cylinder","radius_mm":1.0,"height_mm":2.0,"optional":true},
                          {"id":"opt_sph","kind":"sphere","radius_mm":1.0,"optional":true}],
           "occurrences":[{"definition":"opt_cyl","name":"c1","transform":[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},
                          {"definition":"opt_sph","name":"s1","transform":[1,0,0,5,0,1,0,0,0,0,1,0,0,0,0,1]}]})";
        std::ofstream(manifest) << opt_analytic;
        check(geometer::write_step_assembly(manifest, output, error, &rejected), error);
        check(rejected.empty(), "valid optional analytic definitions must not be rejected");
        auto doc = reopen(output);
        auto occs = children(root(doc));
        check(occs.size() == 2 && occs.count("c1") && occs.count("s1"),
              "missing optional analytic occurrences");
    }
    fs::remove(damaged);
    fs::remove(manifest);
    fs::remove(source);
    fs::remove(output);
    fs::remove(slab);
}
} // namespace
int main(int argc, char** argv)
{
    try
    {
        check(argc == 2, "expected fixture path");
        run(argv[1]);
        return 0;
    }
    catch (const std::exception& e)
    {
        std::cerr << e.what() << '\n';
        return 1;
    }
}
