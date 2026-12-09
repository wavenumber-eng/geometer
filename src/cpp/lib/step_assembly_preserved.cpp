#include "step_assembly_preserved.h"
#include "step_read_status.h"

#include <HeaderSection_FileSchema.hxx>
#include <STEPCAFControl_Reader.hxx>
#include <STEPConstruct_Assembly.hxx>
#include <STEPConstruct_ExternRefs.hxx>
#include <STEPControl_Writer.hxx>
#include <StepAP214.hxx>
#include <StepAP214_Protocol.hxx>
#include <StepBasic_ConversionBasedUnitAndLengthUnit.hxx>
#include <StepBasic_SiUnitAndLengthUnit.hxx>
#include <StepData_StepModel.hxx>
#include <StepGeom_Axis2Placement3d.hxx>
#include <StepGeom_CartesianPoint.hxx>
#include <StepGeom_Direction.hxx>
#include <StepGeom_GeomRepContextAndGlobUnitAssCtxAndGlobUncertaintyAssCtx.hxx>
#include <StepGeom_GeometricRepresentationContextAndGlobalUnitAssignedContext.hxx>
#include <StepRepr_GlobalUnitAssignedContext.hxx>
#include <StepRepr_NextAssemblyUsageOccurrence.hxx>
#include <StepRepr_PropertyDefinition.hxx>
#include <StepRepr_Representation.hxx>
#include <StepShape_ManifoldSolidBrep.hxx>
#include <StepShape_ShapeDefinitionRepresentation.hxx>
#include <StepShape_ShapeRepresentation.hxx>
#include <TCollection_HAsciiString.hxx>

#include <algorithm>
#include <fstream>
#include <set>
#include <sstream>
#include <stdexcept>

namespace geometer::step_assembly
{
namespace
{
using Model = occ::handle<StepData_StepModel>;
using Representation = occ::handle<StepShape_ShapeDefinitionRepresentation>;
using Axis = occ::handle<StepGeom_Axis2Placement3d>;

bool origin_axis(const Axis& axis)
{
    if (!axis || !axis->Location() || axis->Location()->NbCoordinates() != 3)
        return false;
    for (int i = 1; i <= 3; ++i)
        if (axis->Location()->CoordinatesValue(i) != 0)
            return false;
    const auto along = [](const occ::handle<StepGeom_Direction>& dir, int index)
    {
        if (!dir || dir->NbDirectionRatios() != 3)
            return false;
        for (int i = 1; i <= 3; ++i)
            if (i == index ? dir->DirectionRatiosValue(i) <= 0 : dir->DirectionRatiosValue(i) != 0)
                return false;
        return true;
    };
    return (!axis->HasAxis() || along(axis->Axis(), 3)) &&
           (!axis->HasRefDirection() || along(axis->RefDirection(), 1));
}

struct Root
{
    Representation shape;
    Axis origin;
};

Root root_representation(const Model& model)
{
    std::set<const Standard_Transient*> children;
    std::vector<Representation> definitions;
    for (int i = 1; i <= model->NbEntities(); ++i)
    {
        const auto& entity = model->Value(i);
        if (auto occurrence = occ::down_cast<StepRepr_NextAssemblyUsageOccurrence>(entity))
            children.insert(occurrence->RelatedProductDefinition().get());
        if (auto shape = occ::down_cast<StepShape_ShapeDefinitionRepresentation>(entity))
            definitions.push_back(shape);
    }
    Root root;
    for (const auto& shape : definitions)
    {
        const auto property = shape->Definition().PropertyDefinition();
        if (!property)
            continue;
        const auto product = property->Definition().ProductDefinition();
        if (!product || children.count(product.get()))
            continue;
        if (root.shape || !shape->UsedRepresentation())
            return {};
        root.shape = shape;
        const auto rep = shape->UsedRepresentation();
        if (rep->NbItems())
            root.origin = occ::down_cast<StepGeom_Axis2Placement3d>(rep->ItemsValue(1));
    }
    return origin_axis(root.origin) ? root : Root{};
}

// Match the edition as well as the AP. The two writers place whitespace differently.
bool matching_schema(const Model& model, bool ap242)
{
    if (!model->HasHeaderEntity(STANDARD_TYPE(HeaderSection_FileSchema)))
        return false;
    const auto schema = occ::down_cast<HeaderSection_FileSchema>(
        model->HeaderEntity(STANDARD_TYPE(HeaderSection_FileSchema)));
    if (!schema || schema->NbSchemaIdentifiers() != 1 || !schema->SchemaIdentifiersValue(1))
        return false;
    std::string spelling = schema->SchemaIdentifiersValue(1)->ToCString();
    std::replace(spelling.begin(), spelling.end(), '{', ' ');
    std::replace(spelling.begin(), spelling.end(), '}', ' ');
    std::istringstream words(spelling);
    std::string word, schema_id;
    while (words >> word)
        schema_id += (schema_id.empty() ? "" : " ") + word;
    return schema_id == (ap242
                             ? "AP242_MANAGED_MODEL_BASED_3D_ENGINEERING_MIM_LF 1 0 10303 442 1 1 4"
                             : "AUTOMOTIVE_DESIGN 1 0 10303 214 1 1 1 1");
}

bool millimetre_context(const occ::handle<StepRepr_RepresentationContext>& context)
{
    auto units = occ::down_cast<StepRepr_GlobalUnitAssignedContext>(context);
    if (auto combined =
            occ::down_cast<StepGeom_GeometricRepresentationContextAndGlobalUnitAssignedContext>(
                context))
        units = combined->GlobalUnitAssignedContext();
    else if (auto combined =
                 occ::down_cast<StepGeom_GeomRepContextAndGlobUnitAssCtxAndGlobUncertaintyAssCtx>(
                     context))
        units = combined->GlobalUnitAssignedContext();
    if (!units)
        return false;
    bool length = false;
    for (int i = 1; i <= units->NbUnits(); ++i)
    {
        const auto unit = units->UnitsValue(i);
        if (!unit || unit->IsKind(STANDARD_TYPE(StepBasic_ConversionBasedUnitAndLengthUnit)))
            return false;
        if (auto si = occ::down_cast<StepBasic_SiUnitAndLengthUnit>(unit))
        {
            if (length || si->Name() != StepBasic_sunMetre || !si->HasPrefix() ||
                si->Prefix() != StepBasic_spMilli)
                return false;
            length = true;
        }
    }
    return length;
}

bool solid_in_millimetres(const Model& model)
{
    bool solid = false;
    for (int i = 1; i <= model->NbEntities(); ++i)
    {
        const auto& entity = model->Value(i);
        if (model->IsReportEntity(i))
            return false;
        if (auto rep = occ::down_cast<StepShape_ShapeRepresentation>(entity);
            rep && !millimetre_context(rep->ContextOfItems()))
            return false;
        solid |= entity->IsKind(STANDARD_TYPE(StepShape_ManifoldSolidBrep));
    }
    return solid;
}

bool unchanged_occurrence(const Occurrence& occurrence)
{
    constexpr std::array<double, 16> identity = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
    return occurrence.group.empty() && !occurrence.style.color && !occurrence.style.opacity &&
           occurrence.transform == identity &&
           std::all_of(occurrence.name.begin(), occurrence.name.end(),
                       [](unsigned char c) { return c >= 32 && c < 127; });
}
} // namespace

class PreservedRepresentation
{
  public:
    // The reader owns the STEP work session. Destroying it clears the source entity graph.
    STEPCAFControl_Reader reader;
    Root root;
    std::string name;
};

PreservedRepresentations read_preserved_representations(const Request& request)
{
    PreservedRepresentations result;
    if (request.occurrences.empty())
        return result;
    std::map<std::string, size_t> references;
    for (const auto& occurrence : request.occurrences)
        ++references[occurrence.definition];
    for (const auto& occurrence : request.occurrences)
    {
        const auto& definition = request.definitions.at(occurrence.definition);
        if (!definition.preserve_representation || definition.strip_root || definition.optional ||
            references.at(occurrence.definition) != 1 || !unchanged_occurrence(occurrence))
            continue;
        auto source = std::make_shared<PreservedRepresentation>();
        std::ifstream file(definition.step, std::ios::binary);
        if (!file)
            throw std::runtime_error("cannot open STEP definition " + occurrence.definition);
        const auto status = read_step_stream(source->reader, "definition.step", file);
        if (status == StepReadStatus::reader_failure)
            throw std::runtime_error("STEP reader failed for " + occurrence.definition);
        if (status != StepReadStatus::ok)
            continue;
        const auto model = source->reader.Reader().StepModel();
        if (!matching_schema(model, request.ap242) || !solid_in_millimetres(model) ||
            source->reader.NbRootsForTransfer() != 1)
            continue;
        STEPConstruct_ExternRefs external(source->reader.Reader().WS());
        external.LoadExternRefs();
        if (external.NbExternRefs())
            continue;
        source->root = root_representation(model);
        if (!source->root.shape)
            continue;
        source->name = occurrence.name;
        result.emplace(occurrence.definition, std::move(source));
    }
    return result;
}

void attach_preserved_representations(const PreservedRepresentations& sources,
                                      STEPControl_Writer& writer)
{
    if (sources.empty())
        return;
    const auto model = writer.Model();
    const auto root = root_representation(model);
    if (!root.shape)
        throw std::runtime_error("assembled STEP has no aligned root representation");
    const auto protocol = StepAP214::Protocol(); // OCCT's protocol covers AP214 and AP242.
    for (const auto& [id, source] : sources)
    {
        const auto entities = source->reader.Reader().StepModel();
        for (int i = 1; i <= entities->NbEntities(); ++i)
            model->AddEntity(entities->Value(i));
        STEPConstruct_Assembly occurrence;
        occurrence.Init(source->root.shape, root.shape, source->root.origin, root.origin);
        occurrence.MakeRelationship();
        occurrence.GetNAUO()->SetName(new TCollection_HAsciiString(source->name.c_str()));
        model->AddWithRefs(occurrence.ItemValue(), protocol);
    }
}
} // namespace geometer::step_assembly
