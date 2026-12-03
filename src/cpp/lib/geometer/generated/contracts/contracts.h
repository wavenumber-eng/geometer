// Generated from wn_geometer_contract_catalog.a0.json. Do not edit.
#pragma once

#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>
#include <variant>
#include <vector>

namespace geometer::contracts
{

struct ContractError
{
    std::string code;
    std::string path;
    std::string message;
};

enum class DiagnosticCategory
{
    transport,
    contract,
    operation,
};

struct DiagnosticA0
{
    std::string code{};
    DiagnosticCategory category{};
    std::string message{};
    bool retryable{};
    std::optional<std::string> path{};
    std::optional<std::string> operation{};
    std::optional<std::string> request_id{};
};

struct PackedAttachmentReferenceA0
{
    std::string attachment{};
    std::string format{};
};

struct PackedAttachmentProjectionA0
{
    std::string schema{};
    PackedAttachmentReferenceA0 packet{};
};

struct FastHlrLimitsA0
{
    std::optional<std::uint32_t> max_vertices{};
    std::optional<std::uint32_t> max_triangles{};
    std::optional<std::uint32_t> max_edges{};
    std::optional<std::uint32_t> max_grid_references{};
    std::optional<std::uint32_t> max_candidate_pairs{};
    std::optional<std::uint32_t> max_fragments{};
    std::optional<std::uint32_t> max_output_segments{};
};

struct FastHlrOptionsA0
{
    std::optional<bool> include_boundaries{};
    std::optional<bool> include_creases{};
    std::optional<bool> include_silhouettes{};
    std::optional<bool> include_hidden{};
    std::optional<bool> suppress_coplanar_seams{};
    std::optional<double> crease_angle_rad{};
    std::optional<double> weld_tolerance{};
    std::optional<double> projected_tolerance{};
    std::optional<double> depth_tolerance{};
    std::optional<double> coplanar_seam_angle_rad{};
    std::optional<double> coplanar_seam_depth_tolerance{};
    std::optional<double> coplanar_seam_lateral_tolerance{};
    std::optional<FastHlrLimitsA0> limits{};
};

using HlrMatrix4x4 = std::vector<double>;

enum class HlrMeshDeflectionMode
{
    absolute,
    bbox_relative,
};

enum class HlrOutlineAlgorithm
{
    mesh_shadow,
    fast_mesh_shadow,
};

using HlrVector3 = std::vector<double>;

using ProjectedSegment = std::vector<double>;

using HlrVector2 = std::vector<double>;

struct ProjectedArc
{
    HlrVector2 start{};
    HlrVector2 end{};
    HlrVector2 center{};
    double radius{};
    double extent_rad{};
    bool ccw{};
    bool full_circle{};
};

struct ProjectionBounds
{
    double min_x{};
    double min_y{};
    double max_x{};
    double max_y{};
    double width{};
    double height{};
};

struct ProjectedGeometry
{
    std::vector<ProjectedSegment> segments{};
    std::vector<ProjectedArc> arcs{};
    std::optional<ProjectionBounds> bounds{};
};

struct HlrProjectionModes
{
    ProjectedGeometry outline{};
    ProjectedGeometry detail{};
    ProjectedGeometry bbox{};
};

struct HlrProjectedView
{
    std::string id{};
    HlrVector3 direction{};
    HlrVector3 up{};
    HlrProjectionModes modes{};
};

enum class HlrProjectionAlgorithm
{
    fast,
};

struct HlrViewSpec
{
    std::string id{};
    HlrVector3 direction{};
    HlrVector3 up{};
};

struct HlrProjectionOptionsA0
{
    std::optional<std::vector<HlrViewSpec>> views{};
    std::optional<bool> output_outline{};
    std::optional<bool> output_detail{};
    std::optional<bool> output_bbox{};
    std::optional<HlrMatrix4x4> model_transform{};
    std::optional<bool> strip_root_placement{};
    std::optional<std::uint32_t> round_digits{};
    std::optional<HlrProjectionAlgorithm> projection_algorithm{};
    std::optional<double> mesh_linear_deflection{};
    std::optional<double> mesh_angular_deflection{};
    std::optional<bool> mesh_relative{};
    std::optional<HlrMeshDeflectionMode> mesh_deflection_mode{};
    std::optional<double> mesh_deflection_coefficient{};
    std::optional<HlrOutlineAlgorithm> outline_algorithm{};
    std::optional<FastHlrOptionsA0> fast{};
};

enum class HlrSourceKind
{
    step,
    indexed_mesh,
};

struct HlrProjectionSource
{
    HlrSourceKind kind{};
    std::string hash{};
};

struct HlrProjectionTimings
{
    double step_read_ms{};
    double mesh_ms{};
    double hlr_ms{};
    double extract_ms{};
};

struct HlrProjectionResultA0
{
    std::string schema = "geometry.hlr_projection.result.a0";
    std::string units = "mm";
    HlrProjectionSource source{};
    std::vector<HlrProjectedView> views{};
    HlrProjectionTimings timings{};
};

struct ClippingLimits
{
    std::optional<std::uint32_t> max_output_triangles{};
    std::optional<std::uint32_t> max_generated_vertices{};
    std::optional<std::uint32_t> max_intersections{};
    std::optional<std::uint32_t> max_edge_plane_tests{};
};

using IllustrationVector3 = std::vector<double>;

struct NormalizedHalfSpacePlane
{
    IllustrationVector3 normal{};
    double distance_mm{};
    double tolerance_mm{};
};

struct NormalizedClipping
{
    std::vector<NormalizedHalfSpacePlane> planes{};
    std::string cap_policy = "none";
    std::uint32_t max_output_triangles{};
    std::uint32_t max_generated_vertices{};
    std::uint32_t max_intersections{};
    std::uint32_t max_edge_plane_tests{};
};

struct FragmentMetadata
{
    std::optional<NormalizedClipping> clipping{};
    std::uint32_t input_triangles{};
    std::uint32_t output_triangles{};
    std::string fragment_sha256{};
    std::string linework_geometry_sha256{};
    std::optional<std::string> raw_attachment_sha256{};
};

struct HalfSpacePlane
{
    IllustrationVector3 normal{};
    double distance_mm{};
    std::optional<double> tolerance_mm{};
};

struct IllustrationClipping
{
    std::vector<HalfSpacePlane> planes{};
    std::string cap_policy = "none";
    std::optional<ClippingLimits> limits{};
};

struct IpcAttachmentDeclarationA0
{
    std::string name{};
    bool required{};
    std::vector<std::string> media_types{};
    std::uint32_t max_bytes{};
};

struct IpcAttachmentOffsetsWasm32A0
{
    std::uint32_t struct_size{};
    std::uint32_t flags{};
    std::uint32_t name{};
    std::uint32_t name_size{};
    std::uint32_t media_type{};
    std::uint32_t media_type_size{};
    std::uint32_t data{};
    std::uint32_t data_size{};
    std::uint32_t reserved0{};
};

struct IpcAttachmentLayoutWasm32A0
{
    std::uint32_t size{};
    IpcAttachmentOffsetsWasm32A0 offsets{};
};

struct IpcAttachmentOffsetsPointer64A0
{
    std::uint32_t struct_size{};
    std::uint32_t flags{};
    std::uint32_t name{};
    std::uint32_t name_size{};
    std::uint32_t media_type{};
    std::uint32_t media_type_size{};
    std::uint32_t data{};
    std::uint32_t data_size{};
    std::uint32_t reserved0{};
};

struct IpcAttachmentLayoutPointer64A0
{
    std::uint32_t size{};
    IpcAttachmentOffsetsPointer64A0 offsets{};
};

struct IpcAttachmentDescriptorA0
{
    IpcAttachmentLayoutWasm32A0 wasm32{};
    IpcAttachmentLayoutPointer64A0 pointer64{};
};

struct IpcCancelledA0
{
    std::string status = "cancelled";
};

struct IpcCancelRejectedA0
{
    std::string status = "rejected";
    DiagnosticA0 diagnostic{};
};

struct IpcEffectiveLimitsA0
{
    std::uint32_t json_bytes{};
    std::uint32_t attachment_count{};
    std::uint32_t attachment_name_bytes{};
    std::uint32_t attachment_media_type_bytes{};
    std::uint32_t attachment_bytes{};
    std::uint32_t frame_bytes{};
    std::uint32_t queued_requests{};
    std::uint32_t queued_bytes{};
    std::uint32_t resident_request_bytes{};
    std::uint32_t pending_writer_bytes{};
};

struct IpcGenericAbiLimitsA0
{
    std::uint32_t operation_id_bytes{};
    std::uint32_t request_json_bytes{};
    std::uint32_t response_json_bytes{};
    std::uint32_t attachment_count{};
    std::uint32_t attachment_name_bytes{};
    std::uint32_t attachment_media_type_bytes{};
    std::uint32_t attachment_bytes{};
    std::uint32_t aggregate_attachment_bytes_native{};
    std::uint32_t aggregate_attachment_bytes_wasm{};
};

struct IpcHelloA0
{
    std::string client_name{};
    std::string client_version{};
    std::vector<std::string> protocols{};
    std::optional<std::vector<std::string>> capabilities{};
};

enum class IpcRuntimeDispatchA0
{
    logical_dto,
    packed_attachment,
};

struct IpcPackedProjectionA0
{
    std::string kind = "packed_attachment";
    std::string attachment_name{};
    std::string format{};
};

struct IpcOperationDeclarationA0
{
    std::string identity{};
    std::string request_contract{};
    std::string result_contract{};
    IpcRuntimeDispatchA0 runtime_dispatch{};
    std::vector<IpcAttachmentDeclarationA0> input_attachments{};
    std::vector<IpcAttachmentDeclarationA0> output_attachments{};
    std::optional<IpcPackedProjectionA0> request_projection{};
    std::optional<IpcPackedProjectionA0> result_projection{};
};

struct IpcOperationCatalogA0
{
    std::string catalog = "wn.geometer.operation_catalog.a0";
    std::string generic_abi = "a0";
    std::string release_version{};
    std::uint32_t c_abi_generation{};
    std::vector<IpcOperationDeclarationA0> operations{};
    IpcAttachmentDescriptorA0 attachment_descriptor{};
    IpcGenericAbiLimitsA0 limits{};
};

struct IpcProtocolErrorA0
{
    std::string status = "protocol_error";
    DiagnosticA0 diagnostic{};
};

struct IpcReasonA0
{
    std::optional<std::string> reason{};
};

using IllustrationMatrix4x4 = std::vector<double>;

struct MeshIllustrationMaterial
{
    IllustrationVector3 color{};
    std::optional<double> opacity{};
    std::optional<std::string> name{};
};

enum class ModelRootPlacement
{
    strip,
    preserve,
};

struct ModelTessellationOptionsA0
{
    std::optional<double> linear_deflection_mm{};
    std::optional<double> angular_deflection_rad{};
    std::optional<ModelRootPlacement> root_placement{};
    std::optional<std::uint32_t> max_triangles{};
    std::optional<bool> allow_partial{};
};

struct ModelAttachmentIllustrationSourceA0
{
    std::string kind = "model";
    std::string attachment = "model";
    std::optional<IllustrationMatrix4x4> transform{};
    std::optional<MeshIllustrationMaterial> material_override{};
    std::optional<ModelTessellationOptionsA0> tessellation{};
};

using IllustrationVector2Mm = std::vector<double>;

struct IllustrationProfileLineA0
{
    std::string kind = "line";
};

enum class PlanarArcSweep
{
    cw,
    ccw,
};

struct IllustrationProfileCircularArcA0
{
    std::string kind = "circular_arc";
    IllustrationVector2Mm center_mm{};
    PlanarArcSweep sweep{};
};

using IllustrationProfileSegmentA0 =
    std::variant<IllustrationProfileLineA0, IllustrationProfileCircularArcA0>;

struct IllustrationProfileRingA0
{
    std::vector<IllustrationVector2Mm> points_mm{};
    std::vector<IllustrationProfileSegmentA0> segments{};
};

struct IllustrationProfileRegionA0
{
    IllustrationProfileRingA0 outer{};
    std::optional<std::vector<IllustrationProfileRingA0>> holes{};
};

struct AnalyticExtrusionA0
{
    std::string kind = "extrusion";
    std::string id{};
    std::vector<IllustrationProfileRegionA0> regions{};
    double z_min_mm{};
    double z_max_mm{};
    MeshIllustrationMaterial material{};
};

struct AnalyticCylinderA0
{
    std::string kind = "cylinder";
    std::string id{};
    IllustrationVector2Mm center_mm{};
    double radius_mm{};
    double z_min_mm{};
    double z_max_mm{};
    MeshIllustrationMaterial material{};
};

struct AnalyticSphereA0
{
    std::string kind = "sphere";
    std::string id{};
    IllustrationVector3 center_mm{};
    double radius_mm{};
    MeshIllustrationMaterial material{};
};

using AnalyticPrimitiveA0 = std::variant<AnalyticExtrusionA0, AnalyticCylinderA0, AnalyticSphereA0>;

struct AnalyticDefinitionA0
{
    std::string id{};
    std::vector<AnalyticPrimitiveA0> primitives{};
};

struct AnalyticOccurrenceA0
{
    std::string id{};
    std::string definition_id{};
    std::optional<IllustrationMatrix4x4> transform{};
};

struct AnalyticSceneA0
{
    std::vector<AnalyticDefinitionA0> definitions{};
    std::vector<AnalyticOccurrenceA0> occurrences{};
};

struct AnalyticIllustrationLimitsA0
{
    std::optional<std::uint32_t> max_reached_definitions{};
    std::optional<std::uint32_t> max_reached_occurrences{};
    std::optional<std::uint32_t> max_reached_primitives{};
    std::optional<std::uint32_t> max_reached_rings{};
    std::optional<std::uint32_t> max_reached_points{};
    std::optional<std::uint32_t> max_generated_curve_samples{};
    std::optional<std::uint32_t> max_definition_triangles{};
    std::optional<std::uint32_t> max_topology_candidate_pairs{};
};

struct AnalyticLoweringOptionsA0
{
    std::optional<double> linear_deflection_mm{};
    std::optional<double> angular_deflection_rad{};
    std::optional<AnalyticIllustrationLimitsA0> limits{};
};

struct AnalyticIllustrationSourceA0
{
    std::string kind = "analytic";
    AnalyticSceneA0 scene{};
    std::optional<AnalyticLoweringOptionsA0> lowering{};
};

using ModelIllustrationSourceA0 =
    std::variant<ModelAttachmentIllustrationSourceA0, AnalyticIllustrationSourceA0>;

struct MeshIllustrationView
{
    IllustrationVector3 direction{};
    IllustrationVector3 up{};
    std::optional<bool> mirror_x{};
};

struct MeshIllustrationPrepareOptions
{
    std::optional<std::uint32_t> max_triangles{};
    std::optional<double> weld_tolerance{};
};

struct ModelIllustrationLineworkOptionsA0
{
    std::optional<FastHlrOptionsA0> fast{};
    std::optional<double> outline_width_mm{};
    std::optional<double> detail_width_mm{};
};

enum class MeshIllustrationShading
{
    unlit,
    flat,
    lambert,
    banded,
    toon,
};

struct MeshIllustrationStyleA0
{
    std::optional<MeshIllustrationShading> shading{};
    std::optional<double> ambient{};
    std::optional<double> key_intensity{};
    std::optional<IllustrationVector3> light_direction{};
    std::optional<std::uint32_t> bands{};
    std::optional<bool> source_colors{};
    std::optional<IllustrationVector3> fallback_color{};
    std::optional<std::string> background{};
    std::optional<bool> transparent_background{};
    std::optional<bool> fuse_surfaces{};
    std::optional<bool> layer_coplanar_materials{};
    std::optional<bool> show_hlr_outline{};
    std::optional<bool> show_hlr_detail{};
    std::optional<bool> show_outlines{};
    std::optional<bool> show_creases{};
    std::optional<double> crease_angle_degrees{};
    std::optional<std::string> outline_color{};
    std::optional<std::string> crease_color{};
    std::optional<double> outline_width{};
    std::optional<double> crease_width{};
    std::optional<bool> double_sided{};
    std::optional<double> rim_amount{};
};

struct ModelIllustrationWorkLimitsA0
{
    std::optional<std::uint32_t> max_visibility_candidate_pairs{};
    std::optional<std::uint32_t> max_drawing_commands{};
};

struct ModelIllustrationGeometryRequestA0
{
    std::string schema = "geometry.model_illustration_geometry.request.a0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsA0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
};

struct MeshIllustrationSvgOptions
{
    std::optional<std::uint32_t> coordinate_span{};
    std::optional<std::string> title{};
};

struct ModelIllustrationRequestA0
{
    std::string schema = "geometry.model_illustration.request.a0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsA0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
};

struct MeshIllustrationGeometryRequestA0
{
    std::string schema = "geometry.mesh_illustration_geometry.request.a0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
};

struct MeshIllustrationRequestA0
{
    std::string schema = "geometry.mesh_illustration.request.a0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
};

struct ModelTessellationRequestA0
{
    std::string schema = "geometry.model_tessellation.request.a0";
    std::optional<double> linear_deflection_mm{};
    std::optional<double> angular_deflection_rad{};
    std::optional<ModelRootPlacement> root_placement{};
    std::optional<std::uint32_t> max_triangles{};
    std::optional<bool> allow_partial{};
};

enum class ModelFormat
{
    step,
};

using Matrix4x4 = std::vector<double>;

struct ModelBoundsOptionsA0
{
    std::optional<ModelFormat> format{};
    std::optional<Matrix4x4> model_transform{};
};

struct StepTopologyOpenRequestA0
{
    std::string schema = "geometry.step_topology.open.request.a0";
};

struct SessionReference
{
    std::string session_handle{};
    std::uint32_t generation{};
};

struct StepTopologyCloseRequestA0
{
    std::string schema = "geometry.step_topology.close.request.a0";
    SessionReference session{};
};

struct PageRequest
{
    std::optional<std::string> cursor{};
    std::uint32_t limit{};
};

struct StepTopologyInspectRequestA0
{
    std::string schema = "geometry.step_topology.inspect.request.a0";
    SessionReference session{};
    PageRequest page{};
    bool include_source_entity_evidence{};
    bool include_diagnostics{};
};

struct TessellationOptions
{
    double linear_deflection_mm{};
    double angular_deflection_rad{};
    bool relative{};
    bool parallel{};
    std::vector<double> source_to_render{};
};

struct StepTopologyRenderRequestA0
{
    std::string schema = "geometry.step_topology.render.request.a0";
    SessionReference session{};
    TessellationOptions tessellation{};
};

struct StepTopologyResolveHitRequestA0
{
    std::string schema = "geometry.step_topology.resolve_hit.request.a0";
    SessionReference session{};
    std::string artifact_handle{};
    std::string content_sha256{};
    std::uint32_t instance_index{};
    std::uint32_t primitive_index{};
    std::uint32_t primitive_triangle_index{};
    std::string occurrence_handle{};
    std::string body_handle{};
    std::string face_handle{};
};

struct CreateLogicalGroupCommand
{
    std::string kind = "create";
    std::string authored_id{};
    std::string name{};
    std::vector<std::string> member_handles{};
};

struct RenameLogicalGroupCommand
{
    std::string kind = "rename";
    std::string authored_id{};
    std::uint32_t expected_revision{};
    std::string name{};
};

struct ReplaceLogicalGroupMembersCommand
{
    std::string kind = "replace_members";
    std::string authored_id{};
    std::uint32_t expected_revision{};
    std::vector<std::string> member_handles{};
};

struct EraseLogicalGroupCommand
{
    std::string kind = "erase";
    std::string authored_id{};
    std::uint32_t expected_revision{};
};

using LogicalGroupCommand =
    std::variant<CreateLogicalGroupCommand, RenameLogicalGroupCommand,
                 ReplaceLogicalGroupMembersCommand, EraseLogicalGroupCommand>;

struct StepTopologyApplyLogicalGroupsRequestA0
{
    std::string schema = "geometry.step_topology.apply_logical_groups.request.a0";
    SessionReference session{};
    std::vector<LogicalGroupCommand> commands{};
};

struct DocumentProbeTarget
{
    std::string kind = "document";
};

struct DefinitionProbeTarget
{
    std::string kind = "definition";
    std::string target_handle{};
};

struct RootOccurrenceProbeTarget
{
    std::string kind = "root_occurrence";
    std::string target_handle{};
};

struct ComponentOccurrenceProbeTarget
{
    std::string kind = "occurrence";
    std::string target_handle{};
};

struct BodyProbeTarget
{
    std::string kind = "body";
    std::string target_handle{};
};

struct FaceProbeTarget
{
    std::string kind = "face";
    std::string target_handle{};
};

struct LogicalGroupProbeTarget
{
    std::string kind = "logical_group";
    std::string group_authored_id{};
};

using MetadataProbeTarget = std::variant<DocumentProbeTarget, DefinitionProbeTarget,
                                         RootOccurrenceProbeTarget, ComponentOccurrenceProbeTarget,
                                         BodyProbeTarget, FaceProbeTarget, LogicalGroupProbeTarget>;

struct AttachMetadataProbeCommand
{
    std::string kind = "attach";
    std::string authored_id{};
    MetadataProbeTarget target{};
    std::string key{};
    std::string value{};
};

struct ReplaceMetadataProbeCommand
{
    std::string kind = "replace";
    std::string authored_id{};
    std::uint32_t expected_revision{};
    MetadataProbeTarget target{};
    std::string key{};
    std::string value{};
};

struct EraseMetadataProbeCommand
{
    std::string kind = "erase";
    std::string authored_id{};
    std::uint32_t expected_revision{};
};

using MetadataProbeCommand = std::variant<AttachMetadataProbeCommand, ReplaceMetadataProbeCommand,
                                          EraseMetadataProbeCommand>;

struct StepTopologyApplyMetadataProbesRequestA0
{
    std::string schema = "geometry.step_topology.apply_metadata_probes.request.a0";
    SessionReference session{};
    std::vector<MetadataProbeCommand> commands{};
};

struct StepTopologyCheckpointEditJournalRequestA0
{
    std::string schema = "geometry.step_topology.checkpoint_edit_journal.request.a0";
    SessionReference session{};
};

enum class HierarchySourceKind
{
    definition,
    body,
};

struct CreateHierarchyProductCommand
{
    std::string kind = "create_product";
    std::string authored_id{};
    std::string name{};
    HierarchySourceKind source_kind{};
    std::string source_handle{};
};

struct CreateHierarchyAssemblyCommand
{
    std::string kind = "create_assembly";
    std::string authored_id{};
    std::string name{};
};

struct CreateHierarchyOccurrenceCommand
{
    std::string kind = "create_occurrence";
    std::string authored_id{};
    std::string child_authored_id{};
    std::string parent_assembly_authored_id{};
    std::vector<double> transform{};
};

struct ReparentHierarchyOccurrenceCommand
{
    std::string kind = "reparent_occurrence";
    std::string authored_id{};
    std::uint32_t expected_revision{};
    std::string parent_assembly_authored_id{};
    std::vector<double> transform{};
};

struct RenameHierarchyNodeCommand
{
    std::string kind = "rename_node";
    std::string authored_id{};
    std::uint32_t expected_revision{};
    std::string name{};
};

struct EraseHierarchyOccurrenceCommand
{
    std::string kind = "erase_occurrence";
    std::string authored_id{};
    std::uint32_t expected_revision{};
};

struct EraseHierarchyNodeCommand
{
    std::string kind = "erase_node";
    std::string authored_id{};
    std::uint32_t expected_revision{};
};

using HierarchyCommand =
    std::variant<CreateHierarchyProductCommand, CreateHierarchyAssemblyCommand,
                 CreateHierarchyOccurrenceCommand, ReparentHierarchyOccurrenceCommand,
                 RenameHierarchyNodeCommand, EraseHierarchyOccurrenceCommand,
                 EraseHierarchyNodeCommand>;

struct StepTopologyApplyHierarchyRequestA0
{
    std::string schema = "geometry.step_topology.apply_hierarchy.request.a0";
    SessionReference session{};
    std::uint32_t expected_hierarchy_revision{};
    std::vector<HierarchyCommand> commands{};
};

enum class SaveCarrier
{
    xbf,
    xml_xcaf,
    step_ap242,
    json_sidecar,
};

struct StepTopologySaveRequestA0
{
    std::string schema = "geometry.step_topology.save.request.a0";
    SessionReference session{};
    SaveCarrier carrier{};
    bool include_diagnostics{};
};

struct SourceDescriptor
{
    std::string format = "step";
    std::string sha256{};
    std::uint32_t bytes{};
    std::string normalized_length_unit = "millimeter";
};

struct XbfPersistenceArtifact
{
    std::string carrier = "xbf";
    std::string name = "state_artifact";
    std::string media_type = "application/vnd.opencascade.xbf";
    std::string format = "ocaf-xbf-version-12";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct XmlXcafPersistenceArtifact
{
    std::string carrier = "xml_xcaf";
    std::string name = "state_artifact";
    std::string media_type = "application/vnd.opencascade.xml-xcaf";
    std::string format = "ocaf-xml-xcaf-version-12";
    std::uint32_t bytes{};
    std::string sha256{};
};

enum class StepAp242MediaType
{
    model_step,
    application_step,
};

struct StepAp242PersistenceArtifact
{
    std::string carrier = "step_ap242";
    std::string name = "state_artifact";
    StepAp242MediaType media_type{};
    std::string format = "ap242-managed-model-based-3d-engineering";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct JsonSidecarPersistenceArtifact
{
    std::string carrier = "json_sidecar";
    std::string name = "state_artifact";
    std::string media_type = "application/vnd.wavenumber.geometer.step-topology-sidecar+json";
    std::string format = "geometer.step_topology_sidecar.a0";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct EditJournalPersistenceArtifact
{
    std::string carrier = "edit_journal";
    std::string name = "state_artifact";
    std::string media_type = "application/vnd.wavenumber.geometer.step-topology-edit-journal";
    std::string format = "geometer.step_topology_edit_journal.a0";
    std::uint32_t bytes{};
    std::string sha256{};
};

using RestoreStateArtifact =
    std::variant<XbfPersistenceArtifact, XmlXcafPersistenceArtifact, StepAp242PersistenceArtifact,
                 JsonSidecarPersistenceArtifact, EditJournalPersistenceArtifact>;

struct EditJournalReplayPreconditions
{
    std::string source_sha256{};
    std::string source_brep_sha256{};
    std::string target_inventory_sha256{};
    std::string occt_version{};
    std::uint32_t transaction_count{};
};

struct StepTopologyRestoreRequestA0
{
    std::string schema = "geometry.step_topology.restore.request.a0";
    SourceDescriptor source{};
    RestoreStateArtifact state_artifact{};
    std::optional<EditJournalReplayPreconditions> replay_preconditions{};
    bool include_diagnostics{};
};

struct RecoveryProvenance
{
    std::string source_artifact_sha256{};
    std::string candidate_artifact_sha256{};
    std::string source_occt_version{};
    std::string candidate_occt_version{};
    std::string source_driver{};
    std::string candidate_driver{};
    std::string source_writer_settings{};
    std::string candidate_writer_settings{};
    std::string command_provenance{};
    double measured_wall_time_milliseconds{};
};

struct RecoveryTolerances
{
    double length_mm{};
    double area_mm2{};
    double volume_mm3{};
};

enum class LogicalGroupMemberKind
{
    body,
    face,
};

struct RecoveryFingerprint
{
    std::string normalized_length_unit = "millimeter";
    std::string coordinate_frame{};
    std::string occurrence_context{};
    std::string geometry_kind{};
    double area_mm2{};
    double volume_mm3{};
    std::vector<double> centroid_mm{};
    std::vector<double> bounds_mm{};
    std::string adjacency_sha256{};
};

enum class RecoveryLineage
{
    none,
    split_from_source,
    merged_from_sources,
};

struct RecoveryCandidate
{
    std::string target_handle{};
    LogicalGroupMemberKind kind{};
    std::optional<std::string> authored_target_id{};
    bool topology_link_verified{};
    std::string carrier_locator{};
    bool carrier_locator_validated{};
    std::string carrier_record{};
    RecoveryLineage lineage{};
    std::optional<RecoveryFingerprint> fingerprint{};
};

struct RecoveryMemberRequest
{
    std::string member_record_id{};
    LogicalGroupMemberKind kind{};
    std::string authored_target_id{};
    std::string carrier_locator{};
    std::optional<RecoveryFingerprint> source_fingerprint{};
    std::vector<RecoveryCandidate> candidates{};
};

struct RecoveryGroupRequest
{
    std::string group_authored_id{};
    RecoveryProvenance provenance{};
    RecoveryTolerances tolerances{};
    std::vector<RecoveryMemberRequest> members{};
};

struct StepTopologyAnalyzeRecoveryRequestA0
{
    std::string schema = "geometry.step_topology.analyze_recovery.request.a0";
    std::vector<RecoveryGroupRequest> groups{};
};

using IpcRequestValueA0 = std::variant<
    ModelIllustrationGeometryRequestA0, ModelIllustrationRequestA0,
    MeshIllustrationGeometryRequestA0, MeshIllustrationRequestA0, ModelTessellationRequestA0,
    ModelBoundsOptionsA0, HlrProjectionOptionsA0, PackedAttachmentProjectionA0,
    StepTopologyOpenRequestA0, StepTopologyCloseRequestA0, StepTopologyInspectRequestA0,
    StepTopologyRenderRequestA0, StepTopologyResolveHitRequestA0,
    StepTopologyApplyLogicalGroupsRequestA0, StepTopologyApplyMetadataProbesRequestA0,
    StepTopologyCheckpointEditJournalRequestA0, StepTopologyApplyHierarchyRequestA0,
    StepTopologySaveRequestA0, StepTopologyRestoreRequestA0, StepTopologyAnalyzeRecoveryRequestA0>;

struct IpcRequestA0
{
    std::string operation{};
    IpcRequestValueA0 request{};
};

struct IpcShutdownAckA0
{
    std::string status = "complete";
    bool activeRequestCompleted{};
    std::uint32_t rejectedQueuedRequestCount{};
};

struct IpcWelcomeA0
{
    std::string release_version{};
    std::uint32_t c_abi_generation{};
    std::string ipc = "a0";
    std::string catalog_sha256{};
    IpcOperationCatalogA0 operation_catalog{};
    IpcEffectiveLimitsA0 limits{};
    std::vector<std::string> capabilities{};
};

struct ModelIllustrationGeometryRequestB0
{
    std::string schema = "geometry.model_illustration_geometry.request.b0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsA0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
    std::optional<IllustrationClipping> clipping{};
};

struct ModelIllustrationRequestB0
{
    std::string schema = "geometry.model_illustration.request.b0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsA0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
    std::optional<IllustrationClipping> clipping{};
};

struct MeshIllustrationGeometryRequestB0
{
    std::string schema = "geometry.mesh_illustration_geometry.request.b0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<IllustrationClipping> clipping{};
};

struct MeshIllustrationRequestB0
{
    std::string schema = "geometry.mesh_illustration.request.b0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<IllustrationClipping> clipping{};
};

struct MeshHlrProjectionRequestB0
{
    std::string schema = "geometry.mesh_hlr_projection.request.b0";
    std::optional<std::vector<HlrViewSpec>> views{};
    std::optional<bool> output_outline{};
    std::optional<bool> output_detail{};
    std::optional<bool> output_bbox{};
    std::optional<HlrMatrix4x4> model_transform{};
    std::optional<std::uint32_t> round_digits{};
    std::optional<FastHlrOptionsA0> fast{};
    std::optional<IllustrationClipping> clipping{};
};

using IpcRequestValueB0 =
    std::variant<ModelIllustrationGeometryRequestB0, ModelIllustrationRequestB0,
                 MeshIllustrationGeometryRequestB0, MeshIllustrationRequestB0,
                 MeshHlrProjectionRequestB0>;

struct IpcRequestB0
{
    std::string operation{};
    IpcRequestValueB0 request{};
};

enum class IllustrationLineModeC0
{
    lines,
    arcs,
    curves,
};

struct ModelIllustrationLineworkOptionsC0
{
    std::optional<FastHlrOptionsA0> fast{};
    std::optional<double> outline_width_mm{};
    std::optional<double> detail_width_mm{};
    std::optional<IllustrationLineModeC0> line_mode{};
    std::optional<double> arc_tolerance_mm{};
};

struct ModelIllustrationGeometryRequestC0
{
    std::string schema = "geometry.model_illustration_geometry.request.c0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsC0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
    std::optional<IllustrationClipping> clipping{};
};

struct ModelIllustrationRequestC0
{
    std::string schema = "geometry.model_illustration.request.c0";
    ModelIllustrationSourceA0 source{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<ModelIllustrationLineworkOptionsC0> linework{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<ModelIllustrationWorkLimitsA0> work_limits{};
    std::optional<IllustrationClipping> clipping{};
};

struct IllustrationCurveOptionsC0
{
    std::optional<IllustrationLineModeC0> line_mode{};
    std::optional<double> arc_tolerance_mm{};
};

struct MeshIllustrationGeometryRequestC0
{
    std::string schema = "geometry.mesh_illustration_geometry.request.c0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<IllustrationClipping> clipping{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

struct MeshIllustrationRequestC0
{
    std::string schema = "geometry.mesh_illustration.request.c0";
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<IllustrationClipping> clipping{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

struct MeshHlrProjectionRequestC0
{
    std::string schema = "geometry.mesh_hlr_projection.request.c0";
    std::optional<std::vector<HlrViewSpec>> views{};
    std::optional<bool> output_outline{};
    std::optional<bool> output_detail{};
    std::optional<bool> output_bbox{};
    std::optional<HlrMatrix4x4> model_transform{};
    std::optional<std::uint32_t> round_digits{};
    std::optional<FastHlrOptionsA0> fast{};
    std::optional<IllustrationClipping> clipping{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

struct ModelHlrProjectionRequestC0
{
    std::string schema = "geometry.model_hlr_projection.request.c0";
    std::optional<std::vector<HlrViewSpec>> views{};
    std::optional<bool> output_outline{};
    std::optional<bool> output_detail{};
    std::optional<bool> output_bbox{};
    std::optional<HlrMatrix4x4> model_transform{};
    std::optional<bool> strip_root_placement{};
    std::optional<std::uint32_t> round_digits{};
    std::optional<HlrProjectionAlgorithm> projection_algorithm{};
    std::optional<double> mesh_linear_deflection{};
    std::optional<double> mesh_angular_deflection{};
    std::optional<bool> mesh_relative{};
    std::optional<HlrMeshDeflectionMode> mesh_deflection_mode{};
    std::optional<double> mesh_deflection_coefficient{};
    std::optional<HlrOutlineAlgorithm> outline_algorithm{};
    std::optional<FastHlrOptionsA0> fast{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

using IpcRequestValueC0 =
    std::variant<ModelIllustrationGeometryRequestC0, ModelIllustrationRequestC0,
                 MeshIllustrationGeometryRequestC0, MeshIllustrationRequestC0,
                 MeshHlrProjectionRequestC0, ModelHlrProjectionRequestC0>;

struct IpcRequestC0
{
    std::string operation{};
    IpcRequestValueC0 request{};
};

struct MeshCollectionHlrSource
{
    std::string kind = "mesh_collection";
    std::string hash{};
};

struct HlrProjectionResultB0
{
    std::string schema = "geometry.hlr_projection.result.b0";
    std::string units = "mm";
    bool empty{};
    MeshCollectionHlrSource source{};
    std::vector<HlrProjectedView> views{};
    HlrProjectionTimings timings{};
    FragmentMetadata fragment{};
};

using IllustrationPoint2 = std::vector<double>;

struct IllustrationPathSegmentLineC0
{
    std::string kind = "line";
};

enum class IllustrationArcDirectionC0
{
    cw,
    ccw,
};

struct IllustrationPathSegmentCircularArcByRadiusC0
{
    std::string kind = "circular_arc_by_radius";
    double radius{};
    IllustrationArcDirectionC0 direction{};
    bool major_arc{};
};

struct IllustrationPathSegmentBezierC0
{
    std::string kind = "bezier";
    std::vector<IllustrationPoint2> control_points{};
};

using IllustrationPathSegmentC0 =
    std::variant<IllustrationPathSegmentLineC0, IllustrationPathSegmentCircularArcByRadiusC0,
                 IllustrationPathSegmentBezierC0>;

struct HlrProjectedPathC0
{
    std::vector<IllustrationPoint2> points{};
    std::vector<IllustrationPathSegmentC0> segs{};
};

struct ProjectedBezierC0
{
    IllustrationPoint2 start{};
    std::vector<IllustrationPoint2> control_points{};
    IllustrationPoint2 end{};
};

struct ProjectedGeometryC0
{
    std::vector<ProjectedSegment> segments{};
    std::vector<ProjectedArc> arcs{};
    std::vector<ProjectedBezierC0> beziers{};
    std::vector<HlrProjectedPathC0> paths{};
    std::optional<ProjectionBounds> bounds{};
};

struct HlrProjectionModesC0
{
    ProjectedGeometryC0 outline{};
    ProjectedGeometryC0 detail{};
    ProjectedGeometryC0 bbox{};
};

struct HlrProjectedViewC0
{
    std::string id{};
    HlrVector3 direction{};
    HlrVector3 up{};
    HlrProjectionModesC0 modes{};
};

struct MeshCollectionHlrSourceC0
{
    std::string kind = "mesh_collection";
    std::string hash{};
};

struct HlrProjectionResultC0
{
    std::string schema = "geometry.hlr_projection.result.c0";
    std::string units = "mm";
    bool empty{};
    MeshCollectionHlrSourceC0 source{};
    std::vector<HlrProjectedViewC0> views{};
    HlrProjectionTimings timings{};
    FragmentMetadata fragment{};
};

struct MeshIllustrationMesh
{
    std::string id{};
    std::vector<double> positions{};
    std::optional<std::vector<double>> normals{};
    std::optional<std::vector<std::uint32_t>> indices{};
    std::optional<IllustrationMatrix4x4> matrix{};
    std::vector<MeshIllustrationMaterial> materials{};
    std::optional<std::vector<std::uint32_t>> triangle_material_indices{};
    std::optional<bool> double_sided{};
};

struct MeshIllustrationInputA0
{
    std::string schema = "geometry.mesh_illustration.input.a0";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
};

struct MeshIllustrationRenderStats
{
    std::uint32_t triangles{};
    std::uint32_t surface_draws{};
    std::uint32_t layered_surfaces{};
    std::uint32_t outlines{};
    std::uint32_t details{};
    std::uint32_t creases{};
    std::uint32_t commands{};
};

struct MeshIllustrationResultA0
{
    std::string schema = "geometry.mesh_illustration.result.a0";
    std::string svg{};
    MeshIllustrationRenderStats stats{};
    std::vector<std::string> warnings{};
};

struct MeshIllustrationInputB0
{
    std::string schema = "geometry.mesh_illustration.input.b0";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<IllustrationClipping> clipping{};
};

struct MeshIllustrationResultB0
{
    std::string schema = "geometry.mesh_illustration.result.b0";
    bool empty{};
    std::string svg{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct MeshIllustrationInputC0
{
    std::string schema = "geometry.mesh_illustration.input.c0";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<MeshIllustrationSvgOptions> svg{};
    std::optional<IllustrationClipping> clipping{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

struct MeshIllustrationResultC0
{
    std::string schema = "geometry.mesh_illustration.result.c0";
    bool empty{};
    std::string svg{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct IllustrationGeometryAttachment
{
    std::string attachment = "illustration_geometry";
    std::string schema = "geometry.mesh_illustration.geometry.a0";
    std::uint32_t byte_length{};
    std::string sha256{};
};

struct IllustrationGeometryBounds
{
    IllustrationPoint2 min{};
    IllustrationPoint2 max{};
};

struct IllustrationRing
{
    std::vector<IllustrationPoint2> points{};
};

struct IllustrationGeometryLayer
{
    std::vector<IllustrationRing> rings{};
    std::string fill{};
    double opacity{};
};

struct IllustrationGeometryLine
{
    IllustrationPoint2 start{};
    IllustrationPoint2 end{};
    std::string color{};
    double width{};
};

struct IllustrationGeometryPresentation
{
    std::string fill_rule = "evenodd";
    std::string line_cap = "round";
    std::string line_join = "round";
    std::string background{};
    bool transparent_background{};
    double seam_width{};
    double padding{};
};

enum class IllustrationSurfaceKind
{
    triangle,
    fused,
    layered,
};

struct IllustrationGeometrySurface
{
    IllustrationSurfaceKind kind{};
    std::vector<IllustrationGeometryLayer> layers{};
};

struct MeshIllustrationGeometryA0
{
    std::string schema = "geometry.mesh_illustration.geometry.a0";
    std::string length_unit = "millimeter";
    MeshIllustrationView view{};
    IllustrationGeometryBounds bounds{};
    std::vector<IllustrationGeometrySurface> surfaces{};
    std::vector<IllustrationGeometryLine> lines{};
    IllustrationGeometryPresentation presentation{};
    MeshIllustrationRenderStats stats{};
    std::vector<std::string> warnings{};
};

struct MeshIllustrationGeometryInputA0
{
    std::string schema = "geometry.mesh_illustration_geometry.input.a0";
    std::string length_unit = "millimeter";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
};

struct MeshIllustrationGeometryResultA0
{
    std::string schema = "geometry.mesh_illustration_geometry.result.a0";
    IllustrationGeometryAttachment geometry{};
    MeshIllustrationRenderStats stats{};
    std::vector<std::string> warnings{};
};

struct IllustrationGeometryAttachmentB0
{
    std::string attachment = "illustration_geometry";
    std::string schema = "geometry.mesh_illustration.geometry.b0";
    std::uint32_t byte_length{};
    std::string sha256{};
};

struct MeshIllustrationGeometryB0
{
    std::string schema = "geometry.mesh_illustration.geometry.b0";
    std::string length_unit = "millimeter";
    bool empty{};
    MeshIllustrationView view{};
    std::optional<IllustrationGeometryBounds> bounds{};
    std::vector<IllustrationGeometrySurface> surfaces{};
    std::vector<IllustrationGeometryLine> lines{};
    IllustrationGeometryPresentation presentation{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct MeshIllustrationGeometryInputB0
{
    std::string schema = "geometry.mesh_illustration_geometry.input.b0";
    std::string length_unit = "millimeter";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<IllustrationClipping> clipping{};
};

struct MeshIllustrationGeometryResultB0
{
    std::string schema = "geometry.mesh_illustration_geometry.result.b0";
    bool empty{};
    IllustrationGeometryAttachmentB0 geometry{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct IllustrationGeometryAttachmentC0
{
    std::string attachment = "illustration_geometry";
    std::string schema = "geometry.mesh_illustration.geometry.c0";
    std::uint32_t byte_length{};
    std::string sha256{};
};

struct IllustrationRingC0
{
    std::vector<IllustrationPoint2> points{};
    std::optional<std::vector<IllustrationPathSegmentC0>> segs{};
};

struct IllustrationRegionC0
{
    IllustrationRingC0 outer{};
    std::optional<std::vector<IllustrationRingC0>> holes{};
};

struct IllustrationGeometryLayerC0
{
    std::vector<IllustrationRegionC0> regions{};
    std::string fill{};
    double opacity{};
};

struct IllustrationGeometryPathC0
{
    std::vector<IllustrationPoint2> points{};
    std::vector<IllustrationPathSegmentC0> segs{};
    std::string color{};
    double width{};
};

struct IllustrationGeometrySurfaceC0
{
    IllustrationSurfaceKind kind{};
    std::vector<IllustrationGeometryLayerC0> layers{};
};

struct MeshIllustrationGeometryC0
{
    std::string schema = "geometry.mesh_illustration.geometry.c0";
    std::string length_unit = "millimeter";
    bool empty{};
    MeshIllustrationView view{};
    std::optional<IllustrationGeometryBounds> bounds{};
    std::vector<IllustrationGeometrySurfaceC0> surfaces{};
    std::vector<IllustrationGeometryPathC0> paths{};
    IllustrationGeometryPresentation presentation{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct MeshIllustrationGeometryInputC0
{
    std::string schema = "geometry.mesh_illustration_geometry.input.c0";
    std::string length_unit = "millimeter";
    std::vector<MeshIllustrationMesh> meshes{};
    MeshIllustrationView view{};
    std::optional<MeshIllustrationPrepareOptions> prepare{};
    std::optional<MeshIllustrationStyleA0> style{};
    std::optional<IllustrationClipping> clipping{};
    std::optional<IllustrationCurveOptionsC0> curves{};
};

struct MeshIllustrationGeometryResultC0
{
    std::string schema = "geometry.mesh_illustration_geometry.result.c0";
    bool empty{};
    IllustrationGeometryAttachmentC0 geometry{};
    MeshIllustrationRenderStats stats{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct ModelBoundsSource
{
    ModelFormat format{};
    std::string hash{};
};

using Vector3 = std::vector<double>;

struct ModelBoundsValues
{
    Vector3 min{};
    Vector3 max{};
    Vector3 size{};
    Vector3 center{};
};

struct ModelBoundsTimings
{
    double model_read_ms{};
    double bounds_ms{};
};

struct ModelBoundsResultA0
{
    std::string schema = "geometry.model_bounds.a0";
    std::string units = "mm";
    ModelBoundsSource source{};
    ModelBoundsValues bounds{};
    ModelBoundsTimings timings{};
};

struct ModelHlrProjectionResultC0
{
    std::string schema = "geometry.model_hlr_projection.result.c0";
    std::string units = "mm";
    HlrProjectionSource source{};
    std::vector<HlrProjectedViewC0> views{};
    HlrProjectionTimings timings{};
};

struct AnalyticSourceSummaryA0
{
    std::string kind = "analytic";
    std::uint32_t definitions{};
    std::uint32_t occurrences{};
    std::uint32_t primitives{};
    std::uint32_t triangles{};
};

enum class ModelAttachmentMediaTypeA0
{
    application_step,
    model_step,
};

struct ModelAttachmentSourceSummaryA0
{
    std::string kind = "model";
    ModelAttachmentMediaTypeA0 media_type{};
    std::string source_sha256{};
    std::uint32_t meshes{};
    std::uint32_t triangles{};
};

using ModelIllustrationBounds3MmA0 = std::vector<double>;

using ModelIllustrationSourceSummaryA0 =
    std::variant<ModelAttachmentSourceSummaryA0, AnalyticSourceSummaryA0>;

struct ModelIllustrationTimingsA0
{
    double source_preparation_ms{};
    double linework_ms{};
    double illustration_ms{};
    double attachment_encoding_ms{};
};

struct ModelIllustrationGeometryResultA0
{
    std::string schema = "geometry.model_illustration_geometry.result.a0";
    IllustrationGeometryAttachment geometry{};
    ModelIllustrationBounds3MmA0 bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    std::vector<std::string> warnings{};
};

struct ModelIllustrationResultA0
{
    std::string schema = "geometry.model_illustration.result.a0";
    std::string svg{};
    ModelIllustrationBounds3MmA0 bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    std::vector<std::string> warnings{};
};

struct ModelIllustrationGeometryResultB0
{
    std::string schema = "geometry.model_illustration_geometry.result.b0";
    bool empty{};
    IllustrationGeometryAttachmentB0 geometry{};
    std::optional<ModelIllustrationBounds3MmA0> bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct ModelIllustrationResultB0
{
    std::string schema = "geometry.model_illustration.result.b0";
    bool empty{};
    std::string svg{};
    std::optional<ModelIllustrationBounds3MmA0> bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct ModelIllustrationGeometryResultC0
{
    std::string schema = "geometry.model_illustration_geometry.result.c0";
    bool empty{};
    IllustrationGeometryAttachmentC0 geometry{};
    std::optional<ModelIllustrationBounds3MmA0> bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct ModelIllustrationResultC0
{
    std::string schema = "geometry.model_illustration.result.c0";
    bool empty{};
    std::string svg{};
    std::optional<ModelIllustrationBounds3MmA0> bounds_mm{};
    ModelIllustrationSourceSummaryA0 source{};
    MeshIllustrationRenderStats stats{};
    ModelIllustrationTimingsA0 timings{};
    FragmentMetadata fragment{};
    std::vector<std::string> warnings{};
};

struct MeshCollectionA0
{
    std::string schema = "geometry.mesh_collection.a0";
    std::string length_unit = "millimeter";
    std::vector<MeshIllustrationMesh> meshes{};
};

struct MeshCollectionAttachment
{
    std::string attachment = "mesh_collection";
    std::string schema = "geometry.mesh_collection.a0";
    std::uint32_t byte_length{};
    std::string sha256{};
};

struct ModelTessellationResultA0
{
    std::string schema = "geometry.model_tessellation.result.a0";
    MeshCollectionAttachment mesh_collection{};
    std::string source_sha256{};
    std::uint32_t meshes{};
    std::uint32_t triangles{};
    std::vector<std::string> warnings{};
};

struct OperationFailureA0
{
    std::string operation{};
    bool ok = false;
    std::vector<DiagnosticA0> diagnostics{};
};

struct ToolDescriptor
{
    std::string name = "geometer";
    std::string release_version{};
    std::string occt_version{};
};

struct StepTopologyOpenResultA0
{
    std::string schema = "geometry.step_topology.open.result.a0";
    SessionReference session{};
    SourceDescriptor source{};
    ToolDescriptor tool{};
    std::vector<std::string> evicted_session_handles{};
};

struct StepTopologyCloseResultA0
{
    std::string schema = "geometry.step_topology.close.result.a0";
    std::string session_handle{};
    bool closed = true;
};

struct InspectionCounts
{
    std::uint32_t definitions{};
    std::uint32_t root_occurrences{};
    std::uint32_t component_occurrences{};
    std::uint32_t bodies{};
    std::uint32_t shells{};
    std::uint32_t faces{};
    std::uint32_t memberships{};
};

struct SourceEntityEvidence
{
    bool mapped{};
    bool shape_result_round_trip{};
    std::optional<std::uint32_t> model_number{};
    std::optional<std::string> entity_type{};
    std::optional<std::string> mapping_method{};
};

struct DefinitionSummary
{
    std::string handle{};
    std::string name{};
    bool assembly{};
    std::uint32_t body_count{};
    std::uint32_t face_count{};
    std::optional<SourceEntityEvidence> source_entity{};
};

struct RootOccurrenceSummary
{
    std::string kind = "root";
    std::string handle{};
    std::string definition_handle{};
    std::string name{};
    std::vector<double> transform{};
};

struct ComponentOccurrenceSummary
{
    std::string kind = "component";
    std::string handle{};
    std::string definition_handle{};
    std::string parent_occurrence_handle{};
    std::uint32_t depth{};
    std::string name{};
    std::vector<double> transform{};
};

using OccurrenceSummary = std::variant<RootOccurrenceSummary, ComponentOccurrenceSummary>;

struct BodySummary
{
    std::string handle{};
    std::string definition_handle{};
    std::string topology_kind{};
    std::uint32_t shell_count{};
    std::uint32_t face_count{};
    std::vector<double> bounds_mm{};
    double volume_mm3{};
    std::optional<SourceEntityEvidence> source_entity{};
};

struct ShellSummary
{
    std::string handle{};
    std::string definition_handle{};
    std::uint32_t body_count{};
    std::uint32_t face_count{};
    std::optional<SourceEntityEvidence> source_entity{};
};

struct FaceSummary
{
    std::string handle{};
    std::string definition_handle{};
    std::uint32_t body_count{};
    std::uint32_t shell_count{};
    std::vector<double> bounds_mm{};
    double area_mm2{};
    std::vector<double> centroid_mm{};
    std::optional<SourceEntityEvidence> source_entity{};
};

enum class TopologyMembershipKind
{
    body_shell,
    body_face,
    shell_face,
};

struct TopologyMembership
{
    TopologyMembershipKind kind{};
    std::string owner_handle{};
    std::string member_handle{};
};

struct TopologyPage
{
    std::vector<DefinitionSummary> definitions{};
    std::vector<OccurrenceSummary> occurrences{};
    std::vector<BodySummary> bodies{};
    std::vector<ShellSummary> shells{};
    std::vector<FaceSummary> faces{};
    std::vector<TopologyMembership> memberships{};
    std::optional<std::string> next_cursor{};
};

struct TopologyTableAttachmentDescriptor
{
    std::string name = "topology_table";
    std::string media_type = "application/vnd.wavenumber.geometer.step-topology-table";
    std::string format = "wn.geometer.step-topology-table.a0";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct StepTopologyInspectResultA0
{
    std::string schema = "geometry.step_topology.inspect.result.a0";
    SessionReference session{};
    InspectionCounts counts{};
    TopologyPage page{};
    std::optional<TopologyTableAttachmentDescriptor> compact_table{};
    std::vector<DiagnosticA0> diagnostics{};
};

struct RenderCounts
{
    std::uint32_t meshes{};
    std::uint32_t instances{};
    std::uint32_t primitives{};
    std::uint32_t geometry_triangles{};
    std::uint32_t instanced_triangles{};
};

struct RenderArtifactDescriptor
{
    std::string artifact_handle{};
    std::string content_sha256{};
    std::string render_artifact_handle{};
    std::string render_content_sha256{};
    std::string binding_layout = "node-primitive-a0";
    std::string geometry_length_unit = "meter";
    std::string source_length_unit = "millimeter";
    RenderCounts counts{};
};

struct GlbAttachmentDescriptor
{
    std::string name = "glb";
    std::string media_type = "model/gltf-binary";
    std::string format = "glb-2.0";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct TopologyBindingTableAttachmentDescriptor
{
    std::string name = "topology_binding_table";
    std::string media_type = "application/vnd.wavenumber.geometer.step-topology-binding-table";
    std::string format = "wn.geometer.step-topology-binding-table.a0";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct StepTopologyRenderResultA0
{
    std::string schema = "geometry.step_topology.render.result.a0";
    SessionReference session{};
    RenderArtifactDescriptor artifact{};
    GlbAttachmentDescriptor glb{};
    std::optional<TopologyBindingTableAttachmentDescriptor> compact_binding_table{};
};

struct StepTopologyResolveHitResultA0
{
    std::string schema = "geometry.step_topology.resolve_hit.result.a0";
    SessionReference session{};
    std::uint32_t instance_index{};
    std::uint32_t primitive_index{};
    std::uint32_t triangle_index{};
    std::string occurrence_handle{};
    std::string body_handle{};
    std::string face_handle{};
};

struct MutationSessionState
{
    SessionReference session{};
    std::uint32_t edit_journal_revision{};
    std::uint32_t accounted_string_bytes{};
    std::uint32_t estimated_resident_bytes{};
};

struct LogicalGroupMember
{
    LogicalGroupMemberKind kind{};
    std::string target_handle{};
};

struct LogicalGroup
{
    std::string authored_id{};
    std::uint32_t revision{};
    std::string name{};
    std::vector<LogicalGroupMember> members{};
};

struct StepTopologyApplyLogicalGroupsResultA0
{
    std::string schema = "geometry.step_topology.apply_logical_groups.result.a0";
    MutationSessionState state{};
    std::vector<LogicalGroup> groups{};
    std::vector<DiagnosticA0> diagnostics{};
};

struct MetadataProbe
{
    std::string authored_id{};
    std::uint32_t revision{};
    MetadataProbeTarget target{};
    std::string key{};
    std::string value{};
};

struct StepTopologyApplyMetadataProbesResultA0
{
    std::string schema = "geometry.step_topology.apply_metadata_probes.result.a0";
    MutationSessionState state{};
    std::vector<LogicalGroup> groups{};
    std::vector<MetadataProbe> probes{};
    std::vector<DiagnosticA0> diagnostics{};
};

struct EditJournalAttachmentDescriptor
{
    std::string name = "edit_journal";
    std::string media_type = "application/vnd.wavenumber.geometer.step-topology-edit-journal";
    std::string format = "geometer.step_topology_edit_journal.a0";
    std::uint32_t bytes{};
    std::string sha256{};
};

struct StepTopologyCheckpointEditJournalResultA0
{
    std::string schema = "geometry.step_topology.checkpoint_edit_journal.result.a0";
    MutationSessionState state{};
    std::string source_sha256{};
    std::string source_brep_sha256{};
    std::string target_inventory_sha256{};
    std::string occt_version{};
    std::uint32_t transaction_count{};
    EditJournalAttachmentDescriptor journal{};
    std::vector<DiagnosticA0> diagnostics{};
};

enum class HierarchyNodeKind
{
    product,
    assembly,
};

struct HierarchyNode
{
    std::string authored_id{};
    std::uint32_t revision{};
    HierarchyNodeKind kind{};
    std::string name{};
    std::optional<HierarchySourceKind> source_kind{};
    std::optional<std::string> source_handle{};
};

struct HierarchyOccurrence
{
    std::string authored_id{};
    std::uint32_t revision{};
    std::string child_authored_id{};
    std::string parent_assembly_authored_id{};
    std::vector<double> transform{};
};

struct HierarchyState
{
    std::uint32_t hierarchy_revision{};
    std::string source_brep_sha256{};
    std::vector<HierarchyNode> nodes{};
    std::vector<HierarchyOccurrence> occurrences{};
};

struct StepTopologyApplyHierarchyResultA0
{
    std::string schema = "geometry.step_topology.apply_hierarchy.result.a0";
    MutationSessionState state{};
    HierarchyState hierarchy{};
    std::vector<DiagnosticA0> diagnostics{};
};

using SavePersistenceArtifact =
    std::variant<XbfPersistenceArtifact, XmlXcafPersistenceArtifact, StepAp242PersistenceArtifact,
                 JsonSidecarPersistenceArtifact>;

enum class PersistenceCarrier
{
    xbf,
    xml_xcaf,
    step_ap242,
    json_sidecar,
    edit_journal,
};

enum class CarrierSupportState
{
    supported,
    experimental,
    unsupported,
};

struct CarrierCapabilityNote
{
    std::string value{};
};

struct CarrierCapability
{
    PersistenceCarrier carrier{};
    CarrierSupportState save{};
    CarrierSupportState restore{};
    CarrierSupportState authored_payload{};
    CarrierSupportState topology_links{};
    std::vector<CarrierCapabilityNote> notes{};
};

struct StepTopologySaveResultA0
{
    std::string schema = "geometry.step_topology.save.result.a0";
    MutationSessionState state{};
    std::string source_sha256{};
    SavePersistenceArtifact artifact{};
    std::vector<CarrierCapability> capabilities{};
    std::vector<DiagnosticA0> diagnostics{};
};

enum class RecoveryResolutionState
{
    resolved,
    ambiguous,
    unresolved,
    unsupported,
};

enum class RecoveryGroupCompleteness
{
    fully_recovered,
    partially_recovered,
    unrecovered,
    unsupported,
};

enum class RecoveryResolutionMethod
{
    authored_id_topology_link,
    validated_carrier_locator,
    unique_geometry_adjacency_fingerprint,
    none,
};

enum class RecoveryTopologyComparison
{
    unchanged,
    relocated,
    split,
    merged,
    otherwise_changed,
    not_compared,
    unavailable,
};

enum class RecoveryConfidence
{
    high,
    medium,
    low,
    none,
};

struct RecoveryComparedField
{
    std::string value{};
};

struct RecoveryCarrierRecord
{
    std::string value{};
};

struct RecoveryRejectedAlternative
{
    std::string target_handle{};
    std::string reason{};
};

struct RecoveryEvidence
{
    std::uint32_t candidate_count{};
    std::uint32_t matching_candidate_count{};
    std::vector<RecoveryComparedField> compared_fields{};
    RecoveryTolerances tolerances{};
    std::vector<RecoveryCarrierRecord> carrier_records{};
    std::vector<RecoveryRejectedAlternative> rejected_alternatives{};
};

struct RecoveryMemberResult
{
    std::string member_record_id{};
    LogicalGroupMemberKind kind{};
    std::string authored_target_id{};
    RecoveryResolutionState resolution_state{};
    RecoveryResolutionMethod resolution_method{};
    RecoveryTopologyComparison topology_comparison{};
    RecoveryConfidence confidence{};
    std::optional<std::string> resolved_target_handle{};
    RecoveryEvidence evidence{};
};

struct RecoveryGroupResult
{
    std::string group_authored_id{};
    RecoveryProvenance provenance{};
    RecoveryResolutionState resolution_state{};
    RecoveryGroupCompleteness completeness{};
    std::uint32_t resolved_member_count{};
    std::uint32_t ambiguous_member_count{};
    std::uint32_t unresolved_member_count{};
    std::uint32_t unsupported_member_count{};
    std::vector<RecoveryMemberResult> members{};
};

struct StepTopologyRestoreResultA0
{
    std::string schema = "geometry.step_topology.restore.result.a0";
    SessionReference session{};
    SourceDescriptor source{};
    ToolDescriptor tool{};
    std::uint32_t replayed_transaction_count{};
    std::optional<std::vector<std::string>> evicted_session_handles{};
    std::vector<RecoveryGroupResult> recovery{};
    std::vector<DiagnosticA0> diagnostics{};
};

struct StepTopologyAnalyzeRecoveryResultA0
{
    std::string schema = "geometry.step_topology.analyze_recovery.result.a0";
    std::vector<RecoveryGroupResult> groups{};
    std::vector<DiagnosticA0> diagnostics{};
};

using OperationResultValueA0 = std::variant<
    ModelIllustrationGeometryResultA0, ModelIllustrationResultA0, MeshIllustrationGeometryResultA0,
    MeshIllustrationResultA0, ModelTessellationResultA0, ModelBoundsResultA0, HlrProjectionResultA0,
    PackedAttachmentProjectionA0, StepTopologyOpenResultA0, StepTopologyCloseResultA0,
    StepTopologyInspectResultA0, StepTopologyRenderResultA0, StepTopologyResolveHitResultA0,
    StepTopologyApplyLogicalGroupsResultA0, StepTopologyApplyMetadataProbesResultA0,
    StepTopologyCheckpointEditJournalResultA0, StepTopologyApplyHierarchyResultA0,
    StepTopologySaveResultA0, StepTopologyRestoreResultA0, StepTopologyAnalyzeRecoveryResultA0>;

struct OperationSuccessA0
{
    std::string operation{};
    bool ok = true;
    OperationResultValueA0 result{};
};

using OperationOutcomeA0 = std::variant<OperationSuccessA0, OperationFailureA0>;

struct OperationFailureB0
{
    std::string operation{};
    bool ok = false;
    std::vector<DiagnosticA0> diagnostics{};
};

using OperationResultValueB0 =
    std::variant<ModelIllustrationGeometryResultB0, ModelIllustrationResultB0,
                 MeshIllustrationGeometryResultB0, MeshIllustrationResultB0, HlrProjectionResultB0>;

struct OperationSuccessB0
{
    std::string operation{};
    bool ok = true;
    OperationResultValueB0 result{};
};

using OperationOutcomeB0 = std::variant<OperationSuccessB0, OperationFailureB0>;

struct OperationFailureC0
{
    std::string operation{};
    bool ok = false;
    std::vector<DiagnosticA0> diagnostics{};
};

using OperationResultValueC0 =
    std::variant<ModelIllustrationGeometryResultC0, ModelIllustrationResultC0,
                 MeshIllustrationGeometryResultC0, MeshIllustrationResultC0, HlrProjectionResultC0,
                 ModelHlrProjectionResultC0>;

struct OperationSuccessC0
{
    std::string operation{};
    bool ok = true;
    OperationResultValueC0 result{};
};

using OperationOutcomeC0 = std::variant<OperationSuccessC0, OperationFailureC0>;

bool decode_json(const unsigned char* data, std::size_t size, DiagnosticA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const DiagnosticA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, HlrProjectionOptionsA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const HlrProjectionOptionsA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, HlrProjectionResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const HlrProjectionResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcCancelledA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcCancelledA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcCancelRejectedA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcCancelRejectedA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcHelloA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcHelloA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcOperationCatalogA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcOperationCatalogA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcProtocolErrorA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcProtocolErrorA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcReasonA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcReasonA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcRequestA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcShutdownAckA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcShutdownAckA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcWelcomeA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcWelcomeA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcRequestB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcRequestB0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, IpcRequestC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const IpcRequestC0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, HlrProjectionResultB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const HlrProjectionResultB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshHlrProjectionRequestB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshHlrProjectionRequestB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, HlrProjectionResultC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const HlrProjectionResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshHlrProjectionRequestC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshHlrProjectionRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationInputA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationInputA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationStyleA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationStyleA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationInputB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationInputB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationRequestB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationRequestB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationResultB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationResultB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationInputC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationInputC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationRequestC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationResultC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationGeometryA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryInputA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryInputA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationGeometryB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryInputB0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryInputB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryRequestB0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryRequestB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryResultB0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryResultB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationGeometryC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryInputC0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryInputC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryRequestC0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 MeshIllustrationGeometryResultC0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationGeometryResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshIllustrationRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshIllustrationRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelBoundsOptionsA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelBoundsOptionsA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelBoundsResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelBoundsResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelHlrProjectionRequestC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelHlrProjectionRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelHlrProjectionResultC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelHlrProjectionResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryRequestB0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryRequestB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryResultB0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryResultB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationRequestB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationRequestB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationResultB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationResultB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryRequestC0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 ModelIllustrationGeometryResultC0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationGeometryResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationRequestC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationRequestC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelIllustrationResultC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelIllustrationResultC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, MeshCollectionA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const MeshCollectionA0& value, std::string* json, ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelTessellationRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelTessellationRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, ModelTessellationResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const ModelTessellationResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, OperationOutcomeA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const OperationOutcomeA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, OperationOutcomeB0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const OperationOutcomeB0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, OperationOutcomeC0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const OperationOutcomeC0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyAnalyzeRecoveryRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyAnalyzeRecoveryRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyAnalyzeRecoveryResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyAnalyzeRecoveryResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyHierarchyRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyHierarchyRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyHierarchyResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyHierarchyResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyLogicalGroupsRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyLogicalGroupsRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyLogicalGroupsResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyLogicalGroupsResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyMetadataProbesRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyMetadataProbesRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyApplyMetadataProbesResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyApplyMetadataProbesResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyCheckpointEditJournalRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyCheckpointEditJournalRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyCheckpointEditJournalResultA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyCheckpointEditJournalResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyCloseRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyCloseRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyCloseResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyCloseResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyInspectRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyInspectRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyInspectResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyInspectResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyOpenRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyOpenRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyOpenResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyOpenResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyRenderRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyRenderRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyRenderResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyRenderResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size,
                 StepTopologyResolveHitRequestA0* value, ContractError* error = nullptr,
                 std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyResolveHitRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyResolveHitResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyResolveHitResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyRestoreRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyRestoreRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologyRestoreResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologyRestoreResultA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologySaveRequestA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologySaveRequestA0& value, std::string* json,
                 ContractError* error = nullptr);

bool decode_json(const unsigned char* data, std::size_t size, StepTopologySaveResultA0* value,
                 ContractError* error = nullptr, std::size_t max_json_bytes = 32U * 1024U * 1024U);
bool encode_json(const StepTopologySaveResultA0& value, std::string* json,
                 ContractError* error = nullptr);

} // namespace geometer::contracts
