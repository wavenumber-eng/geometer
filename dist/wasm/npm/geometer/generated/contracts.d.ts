/** Stable diagnostic category with distinct transport, contract, and operation domains. */
export type DiagnosticCategory = "transport" | "contract" | "operation";
/** A strict cross-transport diagnostic; message text is informative rather than identity. */
export interface DiagnosticA0 {
    /** Stable namespaced diagnostic identity. */
    readonly code: string;
    readonly category: DiagnosticCategory;
    /** Human-readable non-normative detail. */
    readonly message: string;
    readonly retryable: boolean;
    /** RFC 6901 JSON Pointer when a document location is meaningful. */
    readonly path?: string;
    /** Stable operation identity when the diagnostic is operation-scoped. */
    readonly operation?: string;
    /** Transport correlation identifier when available. */
    readonly request_id?: string;
}
/** A named binary attachment carrying a separately governed packed projection. */
export interface PackedAttachmentReferenceA0 {
    readonly attachment: string;
    readonly format: string;
}
/** Minimal JSON value used while an operation's logical DTO projection remains deferred. */
export interface PackedAttachmentProjectionA0 {
    readonly schema: string;
    readonly packet: PackedAttachmentReferenceA0;
}
/** Resource ceilings applied during Fast mesh preparation and projection. */
export interface FastHlrLimitsA0 {
    readonly max_vertices?: number;
    readonly max_triangles?: number;
    readonly max_edges?: number;
    readonly max_grid_references?: number;
    readonly max_candidate_pairs?: number;
    readonly max_fragments?: number;
    readonly max_output_segments?: number;
}
/** Fast vector-HLR controls. Angles are radians and geometric tolerances use model units. */
export interface FastHlrOptionsA0 {
    readonly include_boundaries?: boolean;
    readonly include_creases?: boolean;
    readonly include_silhouettes?: boolean;
    readonly include_hidden?: boolean;
    readonly suppress_coplanar_seams?: boolean;
    readonly crease_angle_rad?: number;
    readonly weld_tolerance?: number;
    readonly projected_tolerance?: number;
    readonly depth_tolerance?: number;
    readonly coplanar_seam_angle_rad?: number;
    readonly coplanar_seam_depth_tolerance?: number;
    readonly coplanar_seam_lateral_tolerance?: number;
    readonly limits?: FastHlrLimitsA0;
}
export type HlrMatrix4x4 = readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
];
export type HlrMeshDeflectionMode = "absolute" | "bbox-relative";
export type HlrOutlineAlgorithm = "mesh-shadow" | "fast-mesh-shadow";
export type HlrVector3 = readonly [number, number, number];
export type ProjectedSegment = readonly [number, number, number, number];
export type HlrVector2 = readonly [number, number];
/** A circular arc expressed in the requested view-plane XY frame. */
export interface ProjectedArc {
    readonly start: HlrVector2;
    readonly end: HlrVector2;
    readonly center: HlrVector2;
    readonly radius: number;
    readonly extent_rad: number;
    readonly ccw: boolean;
    readonly full_circle: boolean;
}
/** Axis-aligned bounds in the requested view-plane XY frame. */
export interface ProjectionBounds {
    readonly min_x: number;
    readonly min_y: number;
    readonly max_x: number;
    readonly max_y: number;
    readonly width: number;
    readonly height: number;
}
/** Segments, arcs, and bounds expressed in the requested view-plane XY frame. */
export interface ProjectedGeometry {
    readonly segments: readonly ProjectedSegment[];
    readonly arcs: readonly ProjectedArc[];
    /** Omitted when this output layer is empty. The legacy B0 writer emits null. */
    readonly bounds?: ProjectionBounds;
}
export interface HlrProjectionModes {
    readonly outline: ProjectedGeometry;
    readonly detail: ProjectedGeometry;
    readonly bbox: ProjectedGeometry;
}
/** Projection output in the view plane defined by direction and up. For
up=[0,1,0], direction=[0,0,1] maps model (x,y) to view (x,y), while
direction=[0,0,-1] maps it to (-x,y). To place footprint-local output on a
board, use board_point = occurrence_transform * view_to_model * view_point;
the axial bottom view_to_model is diag(-1,1) in 2D and is distinct from the
physical bottom-side occurrence transform. This frame applies equally to
silhouette/detail/outline segments, arcs, and bounds. */
export interface HlrProjectedView {
    readonly id: string;
    readonly direction: HlrVector3;
    readonly up: HlrVector3;
    readonly modes: HlrProjectionModes;
}
export type HlrProjectionAlgorithm = "fast";
/** An orthographic view whose output coordinates lie in its own view plane.
Geometer sets Z = normalize(direction), removes the Z component from up and
normalizes the remainder as Y, then sets X = Y cross Z. Direction points
along positive view depth, from the model toward the observer: greater
dot(point, Z) is closer and an outward normal with positive dot(normal, Z)
is front-facing. The basis origin is model-coordinate [0,0,0]; projection
does not recenter on source bounds. */
export interface HlrViewSpec {
    readonly id: string;
    /** Positive view-depth direction from the model toward the observer. */
    readonly direction: HlrVector3;
    /** Preferred positive view Y; its component along direction is removed. */
    readonly up: HlrVector3;
}
/** Presence-preserving additive options shared by STEP and indexed-mesh HLR operations. */
export interface HlrProjectionOptionsA0 {
    readonly views?: readonly HlrViewSpec[];
    readonly output_outline?: boolean;
    readonly output_detail?: boolean;
    readonly output_bbox?: boolean;
    /** Row-major affine transform applied to source points before view projection.
  Translation is retained and projection remains anchored at [0,0,0]; no
  source-bounds recentering occurs. */
    readonly model_transform?: HlrMatrix4x4;
    readonly strip_root_placement?: boolean;
    readonly round_digits?: number;
    /** Fast triangle detail. */
    readonly projection_algorithm?: HlrProjectionAlgorithm;
    readonly mesh_linear_deflection?: number;
    readonly mesh_angular_deflection?: number;
    readonly mesh_relative?: boolean;
    readonly mesh_deflection_mode?: HlrMeshDeflectionMode;
    readonly mesh_deflection_coefficient?: number;
    /** Omission selects Fast Mesh Shadow. */
    readonly outline_algorithm?: HlrOutlineAlgorithm;
    readonly fast?: FastHlrOptionsA0;
}
export type HlrSourceKind = "step" | "indexed_mesh";
export interface HlrProjectionSource {
    readonly kind: HlrSourceKind;
    readonly hash: string;
}
/** Timings are nondeterministic and excluded only by explicit conformance projections. */
export interface HlrProjectionTimings {
    readonly step_read_ms: number;
    readonly mesh_ms: number;
    readonly hlr_ms: number;
    readonly extract_ms: number;
}
export interface HlrProjectionResultA0 {
    readonly schema: "geometry.hlr_projection.result.a0";
    readonly units: "mm";
    readonly source: HlrProjectionSource;
    readonly views: readonly HlrProjectedView[];
    readonly timings: HlrProjectionTimings;
}
/** Independent hard work budgets for deterministic triangle clipping. */
export interface ClippingLimits {
    readonly max_output_triangles?: number;
    readonly max_generated_vertices?: number;
    readonly max_intersections?: number;
    readonly max_edge_plane_tests?: number;
}
export type IllustrationVector3 = readonly [number, number, number];
/** Canonical unit-normal plane returned in fragment metadata. */
export interface NormalizedHalfSpacePlane {
    readonly normal: IllustrationVector3;
    readonly distance_mm: number;
    readonly tolerance_mm: number;
}
/** Fully resolved clipping values that participate in semantic identity. */
export interface NormalizedClipping {
    readonly planes: readonly NormalizedHalfSpacePlane[];
    readonly cap_policy: "none";
    readonly max_output_triangles: number;
    readonly max_generated_vertices: number;
    readonly max_intersections: number;
    readonly max_edge_plane_tests: number;
}
/** Deterministic identity and size summary for the prepared world-space fragment. */
export interface FragmentMetadata {
    readonly clipping?: NormalizedClipping;
    readonly input_triangles: number;
    readonly output_triangles: number;
    readonly fragment_sha256: string;
    readonly linework_geometry_sha256: string;
    readonly raw_attachment_sha256?: string;
}
/** One world-space half-space. The kept side satisfies dot(normal, point) - distance_mm >= -tolerance_mm. */
export interface HalfSpacePlane {
    readonly normal: IllustrationVector3;
    readonly distance_mm: number;
    readonly tolerance_mm?: number;
}
/** Optional B0 clipping request. The first generation deliberately creates no section caps. */
export interface IllustrationClipping {
    readonly planes: readonly HalfSpacePlane[];
    readonly cap_policy: "none";
    readonly limits?: ClippingLimits;
}
/** Named raw-attachment declaration in the negotiated operation catalog. */
export interface IpcAttachmentDeclarationA0 {
    readonly name: string;
    readonly required: boolean;
    readonly media_types: readonly string[];
    readonly max_bytes: number;
}
/** wasm32 attachment-descriptor member offsets. */
export interface IpcAttachmentOffsetsWasm32A0 {
    readonly struct_size: number;
    readonly flags: number;
    readonly name: number;
    readonly name_size: number;
    readonly media_type: number;
    readonly media_type_size: number;
    readonly data: number;
    readonly data_size: number;
    readonly reserved0: number;
}
export interface IpcAttachmentLayoutWasm32A0 {
    readonly size: number;
    readonly offsets: IpcAttachmentOffsetsWasm32A0;
}
/** 64-bit attachment-descriptor member offsets. */
export interface IpcAttachmentOffsetsPointer64A0 {
    readonly struct_size: number;
    readonly flags: number;
    readonly name: number;
    readonly name_size: number;
    readonly media_type: number;
    readonly media_type_size: number;
    readonly data: number;
    readonly data_size: number;
    readonly reserved0: number;
}
export interface IpcAttachmentLayoutPointer64A0 {
    readonly size: number;
    readonly offsets: IpcAttachmentOffsetsPointer64A0;
}
export interface IpcAttachmentDescriptorA0 {
    readonly wasm32: IpcAttachmentLayoutWasm32A0;
    readonly pointer64: IpcAttachmentLayoutPointer64A0;
}
/** Successful queue-only cancellation outcome. */
export interface IpcCancelledA0 {
    readonly status: "cancelled";
}
/** Nonterminal cancellation rejection for an active or unknown request. */
export interface IpcCancelRejectedA0 {
    readonly status: "rejected";
    readonly diagnostic: DiagnosticA0;
}
/** Effective executable IPC A0 limits selected by the server. */
export interface IpcEffectiveLimitsA0 {
    readonly json_bytes: number;
    readonly attachment_count: number;
    readonly attachment_name_bytes: number;
    readonly attachment_media_type_bytes: number;
    readonly attachment_bytes: number;
    readonly frame_bytes: number;
    readonly queued_requests: number;
    readonly queued_bytes: number;
    readonly resident_request_bytes: number;
    readonly pending_writer_bytes: number;
}
/** Bounds shared by the generic C ABI operation catalog. */
export interface IpcGenericAbiLimitsA0 {
    readonly operation_id_bytes: number;
    readonly request_json_bytes: number;
    readonly response_json_bytes: number;
    readonly attachment_count: number;
    readonly attachment_name_bytes: number;
    readonly attachment_media_type_bytes: number;
    readonly attachment_bytes: number;
    readonly aggregate_attachment_bytes_native: number;
    readonly aggregate_attachment_bytes_wasm: number;
}
/** Client handshake for executable IPC A0. */
export interface IpcHelloA0 {
    readonly client_name: string;
    readonly client_version: string;
    readonly protocols: readonly string[];
    readonly capabilities?: readonly string[];
}
export type IpcRuntimeDispatchA0 = "logical_dto" | "packed_attachment";
export interface IpcPackedProjectionA0 {
    readonly kind: "packed_attachment";
    readonly attachment_name: string;
    readonly format: string;
}
/** One operation exposed by the negotiated generic transport. */
export interface IpcOperationDeclarationA0 {
    readonly identity: string;
    readonly request_contract: string;
    readonly result_contract: string;
    readonly runtime_dispatch: IpcRuntimeDispatchA0;
    readonly input_attachments: readonly IpcAttachmentDeclarationA0[];
    readonly output_attachments: readonly IpcAttachmentDeclarationA0[];
    readonly request_projection?: IpcPackedProjectionA0;
    readonly result_projection?: IpcPackedProjectionA0;
}
/** Exact operation catalog embedded into the welcome frame. */
export interface IpcOperationCatalogA0 {
    readonly catalog: "wn.geometer.operation_catalog.a0";
    readonly generic_abi: "a0";
    readonly release_version: string;
    readonly c_abi_generation: number;
    readonly operations: readonly IpcOperationDeclarationA0[];
    readonly attachment_descriptor: IpcAttachmentDescriptorA0;
    readonly limits: IpcGenericAbiLimitsA0;
}
/** Fatal connection-level protocol diagnostic. */
export interface IpcProtocolErrorA0 {
    readonly status: "protocol_error";
    readonly diagnostic: DiagnosticA0;
}
/** Optional human-readable reason used by cancel and shutdown controls. */
export interface IpcReasonA0 {
    readonly reason?: string;
}
export type IllustrationMatrix4x4 = readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
];
export interface MeshIllustrationMaterial {
    /** sRGB channels in the inclusive range [0, 1]. */
    readonly color: IllustrationVector3;
    readonly opacity?: number;
    readonly name?: string;
}
export type ModelRootPlacement = "strip" | "preserve";
/** Reusable bounded STEP tessellation controls. */
export interface ModelTessellationOptionsA0 {
    readonly linear_deflection_mm?: number;
    readonly angular_deflection_rad?: number;
    readonly root_placement?: ModelRootPlacement;
    readonly max_triangles?: number;
    /** Return usable faces with warnings when completed meshing has local face failures. */
    readonly allow_partial?: boolean;
}
export interface ModelAttachmentIllustrationSourceA0 {
    readonly kind: "model";
    readonly attachment: "model";
    /** Applied after root-placement normalization. */
    readonly transform?: IllustrationMatrix4x4;
    readonly material_override?: MeshIllustrationMaterial;
    readonly tessellation?: ModelTessellationOptionsA0;
}
export type IllustrationVector2Mm = readonly [number, number];
export interface IllustrationProfileLineA0 {
    readonly kind: "line";
}
export type PlanarArcSweep = "cw" | "ccw";
export interface IllustrationProfileCircularArcA0 {
    readonly kind: "circular_arc";
    readonly center_mm: IllustrationVector2Mm;
    readonly sweep: PlanarArcSweep;
}
export type IllustrationProfileSegmentA0 = IllustrationProfileLineA0 | IllustrationProfileCircularArcA0;
export interface IllustrationProfileRingA0 {
    /** Segment i connects point i to point (i + 1) modulo point count. */
    readonly points_mm: readonly IllustrationVector2Mm[];
    readonly segments: readonly IllustrationProfileSegmentA0[];
}
export interface IllustrationProfileRegionA0 {
    readonly outer: IllustrationProfileRingA0;
    readonly holes?: readonly IllustrationProfileRingA0[];
}
export interface AnalyticExtrusionA0 {
    readonly kind: "extrusion";
    readonly id: string;
    readonly regions: readonly IllustrationProfileRegionA0[];
    readonly z_min_mm: number;
    readonly z_max_mm: number;
    readonly material: MeshIllustrationMaterial;
}
export interface AnalyticCylinderA0 {
    readonly kind: "cylinder";
    readonly id: string;
    readonly center_mm: IllustrationVector2Mm;
    readonly radius_mm: number;
    readonly z_min_mm: number;
    readonly z_max_mm: number;
    readonly material: MeshIllustrationMaterial;
}
export interface AnalyticSphereA0 {
    readonly kind: "sphere";
    readonly id: string;
    readonly center_mm: IllustrationVector3;
    readonly radius_mm: number;
    readonly material: MeshIllustrationMaterial;
}
export type AnalyticPrimitiveA0 = AnalyticExtrusionA0 | AnalyticCylinderA0 | AnalyticSphereA0;
export interface AnalyticDefinitionA0 {
    readonly id: string;
    readonly primitives: readonly AnalyticPrimitiveA0[];
}
export interface AnalyticOccurrenceA0 {
    readonly id: string;
    readonly definition_id: string;
    /** Omitted means identity. Column-major affine transform; translations are millimeters. */
    readonly transform?: IllustrationMatrix4x4;
}
export interface AnalyticSceneA0 {
    readonly definitions: readonly AnalyticDefinitionA0[];
    readonly occurrences: readonly AnalyticOccurrenceA0[];
}
export interface AnalyticIllustrationLimitsA0 {
    readonly max_reached_definitions?: number;
    readonly max_reached_occurrences?: number;
    readonly max_reached_primitives?: number;
    readonly max_reached_rings?: number;
    readonly max_reached_points?: number;
    readonly max_generated_curve_samples?: number;
    readonly max_definition_triangles?: number;
    readonly max_topology_candidate_pairs?: number;
}
export interface AnalyticLoweringOptionsA0 {
    readonly linear_deflection_mm?: number;
    readonly angular_deflection_rad?: number;
    readonly limits?: AnalyticIllustrationLimitsA0;
}
export interface AnalyticIllustrationSourceA0 {
    readonly kind: "analytic";
    readonly scene: AnalyticSceneA0;
    readonly lowering?: AnalyticLoweringOptionsA0;
}
export type ModelIllustrationSourceA0 = ModelAttachmentIllustrationSourceA0 | AnalyticIllustrationSourceA0;
export interface MeshIllustrationView {
    readonly direction: IllustrationVector3;
    readonly up: IllustrationVector3;
    readonly mirror_x?: boolean;
}
export interface MeshIllustrationPrepareOptions {
    readonly max_triangles?: number;
    readonly weld_tolerance?: number;
}
export interface ModelIllustrationLineworkOptionsA0 {
    readonly fast?: FastHlrOptionsA0;
    /** Physical outline width applied after prepared source bounds are known. */
    readonly outline_width_mm?: number;
    /** Physical detail width applied after prepared source bounds are known. */
    readonly detail_width_mm?: number;
}
export type MeshIllustrationShading = "unlit" | "flat" | "lambert" | "banded" | "toon";
/** Presence-preserving illustration style. Package defaults apply to absent fields. */
export interface MeshIllustrationStyleA0 {
    readonly shading?: MeshIllustrationShading;
    readonly ambient?: number;
    readonly key_intensity?: number;
    readonly light_direction?: IllustrationVector3;
    readonly bands?: number;
    readonly source_colors?: boolean;
    readonly fallback_color?: IllustrationVector3;
    readonly background?: string;
    readonly transparent_background?: boolean;
    readonly fuse_surfaces?: boolean;
    readonly layer_coplanar_materials?: boolean;
    readonly show_hlr_outline?: boolean;
    readonly show_hlr_detail?: boolean;
    readonly show_outlines?: boolean;
    readonly show_creases?: boolean;
    readonly crease_angle_degrees?: number;
    readonly outline_color?: string;
    readonly crease_color?: string;
    readonly outline_width?: number;
    readonly crease_width?: number;
    readonly double_sided?: boolean;
    readonly rim_amount?: number;
}
/** Work limits a caller may set; omitted, the illustration's work is not limited. */
export interface ModelIllustrationWorkLimitsA0 {
    /** Maximum candidate comparisons in each Fast linework and illustration visibility stage. */
    readonly max_visibility_candidate_pairs?: number;
    /** Maximum drawing commands of the illustration and its Fast linework. */
    readonly max_drawing_commands?: number;
}
export interface ModelIllustrationGeometryRequestA0 {
    readonly schema: "geometry.model_illustration_geometry.request.a0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsA0;
    readonly style?: MeshIllustrationStyleA0;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
}
export interface MeshIllustrationSvgOptions {
    readonly coordinate_span?: number;
    readonly title?: string;
}
export interface ModelIllustrationRequestA0 {
    readonly schema: "geometry.model_illustration.request.a0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsA0;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
}
/** Reuses bounded mesh_collection and optional matching visible HLR attachments. */
export interface MeshIllustrationGeometryRequestA0 {
    readonly schema: "geometry.mesh_illustration_geometry.request.a0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
}
/** Native one-shot illustration settings. Meshes arrive in the required
mesh_collection attachment governed by geometry.mesh_collection.a0.
Reuses existing illustration A0 options and result; does not compute HLR.
Optional hlr_projection attachment is geometry.hlr_projection.result.a0:
exactly one matching view, millimeters, polyline outline/detail only.
Supply visibility-filtered HLR from the same model, placement and transform
as the meshes. The renderer mirrors and composes detail then outline over
surfaces according to show_hlr_detail/show_hlr_outline; it does not infer
visibility from arbitrary supplied segments. Maximum 1,000,000 segments. */
export interface MeshIllustrationRequestA0 {
    readonly schema: "geometry.mesh_illustration.request.a0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
}
/** Stateless STEP tessellation; component placement is retained in either root mode. */
export interface ModelTessellationRequestA0 {
    readonly schema: "geometry.model_tessellation.request.a0";
    readonly linear_deflection_mm?: number;
    readonly angular_deflection_rad?: number;
    readonly root_placement?: ModelRootPlacement;
    readonly max_triangles?: number;
    /** Return usable faces with warnings when completed meshing has local face failures. */
    readonly allow_partial?: boolean;
}
/** Canonical model source format. Compatibility readers may additionally accept STEP. */
export type ModelFormat = "step";
/** Row-major affine 4x4 matrix. Semantic validation requires final row [0,0,0,1]. */
export type Matrix4x4 = readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
];
/** Presence-preserving patch applied over focused C++ defaults. */
export interface ModelBoundsOptionsA0 {
    /** Absent preserves the inherited value; canonical default intent is step. */
    readonly format?: ModelFormat;
    /** Absent preserves the inherited transform; canonical default intent is identity. */
    readonly model_transform?: Matrix4x4;
}
export interface StepTopologyOpenRequestA0 {
    readonly schema: "geometry.step_topology.open.request.a0";
}
export interface SessionReference {
    readonly session_handle: string;
    readonly generation: number;
}
export interface StepTopologyCloseRequestA0 {
    readonly schema: "geometry.step_topology.close.request.a0";
    readonly session: SessionReference;
}
export interface PageRequest {
    readonly cursor?: string;
    readonly limit: number;
}
export interface StepTopologyInspectRequestA0 {
    readonly schema: "geometry.step_topology.inspect.request.a0";
    readonly session: SessionReference;
    readonly page: PageRequest;
    readonly include_source_entity_evidence: boolean;
    readonly include_diagnostics: boolean;
}
export interface TessellationOptions {
    readonly linear_deflection_mm: number;
    readonly angular_deflection_rad: number;
    readonly relative: boolean;
    readonly parallel: boolean;
    readonly source_to_render: readonly number[];
}
export interface StepTopologyRenderRequestA0 {
    readonly schema: "geometry.step_topology.render.request.a0";
    readonly session: SessionReference;
    readonly tessellation: TessellationOptions;
}
export interface StepTopologyResolveHitRequestA0 {
    readonly schema: "geometry.step_topology.resolve_hit.request.a0";
    readonly session: SessionReference;
    readonly artifact_handle: string;
    readonly content_sha256: string;
    readonly instance_index: number;
    readonly primitive_index: number;
    readonly primitive_triangle_index: number;
    readonly occurrence_handle: string;
    readonly body_handle: string;
    readonly face_handle: string;
}
export interface CreateLogicalGroupCommand {
    readonly kind: "create";
    readonly authored_id: string;
    readonly name: string;
    readonly member_handles: readonly string[];
}
export interface RenameLogicalGroupCommand {
    readonly kind: "rename";
    readonly authored_id: string;
    readonly expected_revision: number;
    readonly name: string;
}
export interface ReplaceLogicalGroupMembersCommand {
    readonly kind: "replace_members";
    readonly authored_id: string;
    readonly expected_revision: number;
    readonly member_handles: readonly string[];
}
export interface EraseLogicalGroupCommand {
    readonly kind: "erase";
    readonly authored_id: string;
    readonly expected_revision: number;
}
export type LogicalGroupCommand = CreateLogicalGroupCommand | RenameLogicalGroupCommand | ReplaceLogicalGroupMembersCommand | EraseLogicalGroupCommand;
export interface StepTopologyApplyLogicalGroupsRequestA0 {
    readonly schema: "geometry.step_topology.apply_logical_groups.request.a0";
    readonly session: SessionReference;
    readonly commands: readonly LogicalGroupCommand[];
}
export interface DocumentProbeTarget {
    readonly kind: "document";
}
export interface DefinitionProbeTarget {
    readonly kind: "definition";
    readonly target_handle: string;
}
export interface RootOccurrenceProbeTarget {
    readonly kind: "root_occurrence";
    readonly target_handle: string;
}
export interface ComponentOccurrenceProbeTarget {
    readonly kind: "occurrence";
    readonly target_handle: string;
}
export interface BodyProbeTarget {
    readonly kind: "body";
    readonly target_handle: string;
}
export interface FaceProbeTarget {
    readonly kind: "face";
    readonly target_handle: string;
}
export interface LogicalGroupProbeTarget {
    readonly kind: "logical_group";
    readonly group_authored_id: string;
}
export type MetadataProbeTarget = DocumentProbeTarget | DefinitionProbeTarget | RootOccurrenceProbeTarget | ComponentOccurrenceProbeTarget | BodyProbeTarget | FaceProbeTarget | LogicalGroupProbeTarget;
export interface AttachMetadataProbeCommand {
    readonly kind: "attach";
    readonly authored_id: string;
    readonly target: MetadataProbeTarget;
    readonly key: string;
    readonly value: string;
}
export interface ReplaceMetadataProbeCommand {
    readonly kind: "replace";
    readonly authored_id: string;
    readonly expected_revision: number;
    readonly target: MetadataProbeTarget;
    readonly key: string;
    readonly value: string;
}
export interface EraseMetadataProbeCommand {
    readonly kind: "erase";
    readonly authored_id: string;
    readonly expected_revision: number;
}
export type MetadataProbeCommand = AttachMetadataProbeCommand | ReplaceMetadataProbeCommand | EraseMetadataProbeCommand;
export interface StepTopologyApplyMetadataProbesRequestA0 {
    readonly schema: "geometry.step_topology.apply_metadata_probes.request.a0";
    readonly session: SessionReference;
    readonly commands: readonly MetadataProbeCommand[];
}
export interface StepTopologyCheckpointEditJournalRequestA0 {
    readonly schema: "geometry.step_topology.checkpoint_edit_journal.request.a0";
    readonly session: SessionReference;
}
export type HierarchySourceKind = "definition" | "body";
export interface CreateHierarchyProductCommand {
    readonly kind: "create_product";
    readonly authored_id: string;
    readonly name: string;
    readonly source_kind: HierarchySourceKind;
    readonly source_handle: string;
}
export interface CreateHierarchyAssemblyCommand {
    readonly kind: "create_assembly";
    readonly authored_id: string;
    readonly name: string;
}
export interface CreateHierarchyOccurrenceCommand {
    readonly kind: "create_occurrence";
    readonly authored_id: string;
    readonly child_authored_id: string;
    readonly parent_assembly_authored_id: string;
    readonly transform: readonly number[];
}
export interface ReparentHierarchyOccurrenceCommand {
    readonly kind: "reparent_occurrence";
    readonly authored_id: string;
    readonly expected_revision: number;
    readonly parent_assembly_authored_id: string;
    readonly transform: readonly number[];
}
export interface RenameHierarchyNodeCommand {
    readonly kind: "rename_node";
    readonly authored_id: string;
    readonly expected_revision: number;
    readonly name: string;
}
export interface EraseHierarchyOccurrenceCommand {
    readonly kind: "erase_occurrence";
    readonly authored_id: string;
    readonly expected_revision: number;
}
export interface EraseHierarchyNodeCommand {
    readonly kind: "erase_node";
    readonly authored_id: string;
    readonly expected_revision: number;
}
export type HierarchyCommand = CreateHierarchyProductCommand | CreateHierarchyAssemblyCommand | CreateHierarchyOccurrenceCommand | ReparentHierarchyOccurrenceCommand | RenameHierarchyNodeCommand | EraseHierarchyOccurrenceCommand | EraseHierarchyNodeCommand;
export interface StepTopologyApplyHierarchyRequestA0 {
    readonly schema: "geometry.step_topology.apply_hierarchy.request.a0";
    readonly session: SessionReference;
    readonly expected_hierarchy_revision: number;
    readonly commands: readonly HierarchyCommand[];
}
export type SaveCarrier = "xbf" | "xml_xcaf" | "step_ap242" | "json_sidecar";
export interface StepTopologySaveRequestA0 {
    readonly schema: "geometry.step_topology.save.request.a0";
    readonly session: SessionReference;
    readonly carrier: SaveCarrier;
    readonly include_diagnostics: boolean;
}
export interface SourceDescriptor {
    readonly format: "step";
    readonly sha256: string;
    readonly bytes: number;
    readonly normalized_length_unit: "millimeter";
}
export interface XbfPersistenceArtifact {
    readonly carrier: "xbf";
    readonly name: "state_artifact";
    readonly media_type: "application/vnd.opencascade.xbf";
    readonly format: "ocaf-xbf-version-12";
    readonly bytes: number;
    readonly sha256: string;
}
export interface XmlXcafPersistenceArtifact {
    readonly carrier: "xml_xcaf";
    readonly name: "state_artifact";
    readonly media_type: "application/vnd.opencascade.xml-xcaf";
    readonly format: "ocaf-xml-xcaf-version-12";
    readonly bytes: number;
    readonly sha256: string;
}
/** New AP242 producers use model_step. The legacy application_step token remains decodable in saved descriptors. */
export type StepAp242MediaType = "model/step" | "application/step";
/** New AP242 descriptors use model/step; legacy bare application/step remains readable. This candidate does not imply executable save support. */
export interface StepAp242PersistenceArtifact {
    readonly carrier: "step_ap242";
    readonly name: "state_artifact";
    readonly media_type: StepAp242MediaType;
    readonly format: "ap242-managed-model-based-3d-engineering";
    readonly bytes: number;
    readonly sha256: string;
}
export interface JsonSidecarPersistenceArtifact {
    readonly carrier: "json_sidecar";
    readonly name: "state_artifact";
    readonly media_type: "application/vnd.wavenumber.geometer.step-topology-sidecar+json";
    readonly format: "geometer.step_topology_sidecar.a0";
    readonly bytes: number;
    readonly sha256: string;
}
export interface EditJournalPersistenceArtifact {
    readonly carrier: "edit_journal";
    readonly name: "state_artifact";
    readonly media_type: "application/vnd.wavenumber.geometer.step-topology-edit-journal";
    readonly format: "geometer.step_topology_edit_journal.a0";
    readonly bytes: number;
    readonly sha256: string;
}
export type RestoreStateArtifact = XbfPersistenceArtifact | XmlXcafPersistenceArtifact | StepAp242PersistenceArtifact | JsonSidecarPersistenceArtifact | EditJournalPersistenceArtifact;
export interface EditJournalReplayPreconditions {
    readonly source_sha256: string;
    readonly source_brep_sha256: string;
    readonly target_inventory_sha256: string;
    readonly occt_version: string;
    readonly transaction_count: number;
}
export interface StepTopologyRestoreRequestA0 {
    readonly schema: "geometry.step_topology.restore.request.a0";
    readonly source: SourceDescriptor;
    readonly state_artifact: RestoreStateArtifact;
    readonly replay_preconditions?: EditJournalReplayPreconditions;
    readonly include_diagnostics: boolean;
}
export interface RecoveryProvenance {
    readonly source_artifact_sha256: string;
    readonly candidate_artifact_sha256: string;
    readonly source_occt_version: string;
    readonly candidate_occt_version: string;
    readonly source_driver: string;
    readonly candidate_driver: string;
    readonly source_writer_settings: string;
    readonly candidate_writer_settings: string;
    readonly command_provenance: string;
    readonly measured_wall_time_milliseconds: number;
}
export interface RecoveryTolerances {
    readonly length_mm: number;
    readonly area_mm2: number;
    readonly volume_mm3: number;
}
export type LogicalGroupMemberKind = "body" | "face";
export interface RecoveryFingerprint {
    readonly normalized_length_unit: "millimeter";
    readonly coordinate_frame: string;
    readonly occurrence_context: string;
    readonly geometry_kind: string;
    readonly area_mm2: number;
    readonly volume_mm3: number;
    readonly centroid_mm: readonly number[];
    readonly bounds_mm: readonly number[];
    readonly adjacency_sha256: string;
}
export type RecoveryLineage = "none" | "split_from_source" | "merged_from_sources";
export interface RecoveryCandidate {
    readonly target_handle: string;
    readonly kind: LogicalGroupMemberKind;
    readonly authored_target_id?: string;
    readonly topology_link_verified: boolean;
    readonly carrier_locator: string;
    readonly carrier_locator_validated: boolean;
    readonly carrier_record: string;
    readonly lineage: RecoveryLineage;
    readonly fingerprint?: RecoveryFingerprint;
}
export interface RecoveryMemberRequest {
    readonly member_record_id: string;
    readonly kind: LogicalGroupMemberKind;
    readonly authored_target_id: string;
    readonly carrier_locator: string;
    readonly source_fingerprint?: RecoveryFingerprint;
    readonly candidates: readonly RecoveryCandidate[];
}
export interface RecoveryGroupRequest {
    readonly group_authored_id: string;
    readonly provenance: RecoveryProvenance;
    readonly tolerances: RecoveryTolerances;
    readonly members: readonly RecoveryMemberRequest[];
}
export interface StepTopologyAnalyzeRecoveryRequestA0 {
    readonly schema: "geometry.step_topology.analyze_recovery.request.a0";
    readonly groups: readonly RecoveryGroupRequest[];
}
/** Structurally representable request payloads for executable IPC A0.
A variant is callable only when the negotiated runtime catalog advertises
its operation; structural presence does not imply runtime availability. */
export type IpcRequestValueA0 = ModelIllustrationGeometryRequestA0 | ModelIllustrationRequestA0 | MeshIllustrationGeometryRequestA0 | MeshIllustrationRequestA0 | ModelTessellationRequestA0 | ModelBoundsOptionsA0 | HlrProjectionOptionsA0 | PackedAttachmentProjectionA0 | StepTopologyOpenRequestA0 | StepTopologyCloseRequestA0 | StepTopologyInspectRequestA0 | StepTopologyRenderRequestA0 | StepTopologyResolveHitRequestA0 | StepTopologyApplyLogicalGroupsRequestA0 | StepTopologyApplyMetadataProbesRequestA0 | StepTopologyCheckpointEditJournalRequestA0 | StepTopologyApplyHierarchyRequestA0 | StepTopologySaveRequestA0 | StepTopologyRestoreRequestA0 | StepTopologyAnalyzeRecoveryRequestA0;
export interface IpcRequestA0 {
    readonly operation: string;
    readonly request: IpcRequestValueA0;
}
/** Final acknowledgment after every accepted request is terminal and flushed. */
export interface IpcShutdownAckA0 {
    readonly status: "complete";
    readonly activeRequestCompleted: boolean;
    readonly rejectedQueuedRequestCount: number;
}
/** Server handshake selecting executable IPC A0 and its effective limits. */
export interface IpcWelcomeA0 {
    readonly release_version: string;
    readonly c_abi_generation: number;
    readonly ipc: "a0";
    readonly catalog_sha256: string;
    readonly operation_catalog: IpcOperationCatalogA0;
    readonly limits: IpcEffectiveLimitsA0;
    readonly capabilities: readonly string[];
}
export interface ModelIllustrationGeometryRequestB0 {
    readonly schema: "geometry.model_illustration_geometry.request.b0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsA0;
    readonly style?: MeshIllustrationStyleA0;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
    readonly clipping?: IllustrationClipping;
}
export interface ModelIllustrationRequestB0 {
    readonly schema: "geometry.model_illustration.request.b0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsA0;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
    readonly clipping?: IllustrationClipping;
}
/** Attachment-backed B0 geometry request. */
export interface MeshIllustrationGeometryRequestB0 {
    readonly schema: "geometry.mesh_illustration_geometry.request.b0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly clipping?: IllustrationClipping;
}
/** Attachment-backed B0 mesh illustration request. */
export interface MeshIllustrationRequestB0 {
    readonly schema: "geometry.mesh_illustration.request.b0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly clipping?: IllustrationClipping;
}
/** Fast-only HLR request over the governed colored mesh collection. */
export interface MeshHlrProjectionRequestB0 {
    readonly schema: "geometry.mesh_hlr_projection.request.b0";
    readonly views?: readonly HlrViewSpec[];
    readonly output_outline?: boolean;
    readonly output_detail?: boolean;
    readonly output_bbox?: boolean;
    readonly model_transform?: HlrMatrix4x4;
    readonly round_digits?: number;
    readonly fast?: FastHlrOptionsA0;
    readonly clipping?: IllustrationClipping;
}
export type IpcRequestValueB0 = ModelIllustrationGeometryRequestB0 | ModelIllustrationRequestB0 | MeshIllustrationGeometryRequestB0 | MeshIllustrationRequestB0 | MeshHlrProjectionRequestB0;
export interface IpcRequestB0 {
    readonly operation: string;
    readonly request: IpcRequestValueB0;
}
/** Linework approximation mode for C0 illustration and HLR operations. */
export type IllustrationLineModeC0 = "lines" | "arcs" | "curves";
/** Linework options for C0 model illustration, defaulting to arc-fitted chained paths. */
export interface ModelIllustrationLineworkOptionsC0 {
    readonly fast?: FastHlrOptionsA0;
    /** Physical outline width applied after prepared source bounds are known. */
    readonly outline_width_mm?: number;
    /** Physical detail width applied after prepared source bounds are known. */
    readonly detail_width_mm?: number;
    /** Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans. */
    readonly line_mode?: IllustrationLineModeC0;
    /** Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um). */
    readonly arc_tolerance_mm?: number;
}
export interface ModelIllustrationGeometryRequestC0 {
    readonly schema: "geometry.model_illustration_geometry.request.c0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsC0;
    readonly style?: MeshIllustrationStyleA0;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
    readonly clipping?: IllustrationClipping;
}
export interface ModelIllustrationRequestC0 {
    readonly schema: "geometry.model_illustration.request.c0";
    readonly source: ModelIllustrationSourceA0;
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly linework?: ModelIllustrationLineworkOptionsC0;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly work_limits?: ModelIllustrationWorkLimitsA0;
    readonly clipping?: IllustrationClipping;
}
/** Optional polyline-chaining and curve-fitting controls. */
export interface IllustrationCurveOptionsC0 {
    /** Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans. */
    readonly line_mode?: IllustrationLineModeC0;
    /** Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um). */
    readonly arc_tolerance_mm?: number;
}
/** Attachment-backed C0 geometry request. */
export interface MeshIllustrationGeometryRequestC0 {
    readonly schema: "geometry.mesh_illustration_geometry.request.c0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly clipping?: IllustrationClipping;
    readonly curves?: IllustrationCurveOptionsC0;
}
/** Attachment-backed C0 mesh illustration request. */
export interface MeshIllustrationRequestC0 {
    readonly schema: "geometry.mesh_illustration.request.c0";
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly clipping?: IllustrationClipping;
    readonly curves?: IllustrationCurveOptionsC0;
}
/** Fast HLR request over a colored mesh collection with clipping and default circular-arc fitting. */
export interface MeshHlrProjectionRequestC0 {
    readonly schema: "geometry.mesh_hlr_projection.request.c0";
    readonly views?: readonly HlrViewSpec[];
    readonly output_outline?: boolean;
    readonly output_detail?: boolean;
    readonly output_bbox?: boolean;
    readonly model_transform?: HlrMatrix4x4;
    readonly round_digits?: number;
    readonly fast?: FastHlrOptionsA0;
    readonly clipping?: IllustrationClipping;
    readonly curves?: IllustrationCurveOptionsC0;
}
/** STEP HLR projection request emitting arc-fitted outline and detail geometry by default. */
export interface ModelHlrProjectionRequestC0 {
    readonly schema: "geometry.model_hlr_projection.request.c0";
    readonly views?: readonly HlrViewSpec[];
    readonly output_outline?: boolean;
    readonly output_detail?: boolean;
    readonly output_bbox?: boolean;
    readonly model_transform?: HlrMatrix4x4;
    readonly strip_root_placement?: boolean;
    readonly round_digits?: number;
    readonly projection_algorithm?: HlrProjectionAlgorithm;
    readonly mesh_linear_deflection?: number;
    readonly mesh_angular_deflection?: number;
    readonly mesh_relative?: boolean;
    readonly mesh_deflection_mode?: HlrMeshDeflectionMode;
    readonly mesh_deflection_coefficient?: number;
    readonly outline_algorithm?: HlrOutlineAlgorithm;
    readonly fast?: FastHlrOptionsA0;
    readonly curves?: IllustrationCurveOptionsC0;
}
export type IpcRequestValueC0 = ModelIllustrationGeometryRequestC0 | ModelIllustrationRequestC0 | MeshIllustrationGeometryRequestC0 | MeshIllustrationRequestC0 | MeshHlrProjectionRequestC0 | ModelHlrProjectionRequestC0;
export interface IpcRequestC0 {
    readonly operation: string;
    readonly request: IpcRequestValueC0;
}
export interface MeshCollectionHlrSource {
    readonly kind: "mesh_collection";
    readonly hash: string;
}
export interface HlrProjectionResultB0 {
    readonly schema: "geometry.hlr_projection.result.b0";
    readonly units: "mm";
    readonly empty: boolean;
    readonly source: MeshCollectionHlrSource;
    readonly views: readonly HlrProjectedView[];
    readonly timings: HlrProjectionTimings;
    readonly fragment: FragmentMetadata;
}
export type IllustrationPoint2 = readonly [number, number];
/** Straight segment connecting consecutive points of a path or ring. */
export interface IllustrationPathSegmentLineC0 {
    readonly kind: "line";
}
/** Directed traversal in the +Y-up projected view plane. */
export type IllustrationArcDirectionC0 = "cw" | "ccw";
/** Endpoint/radius-authored circular arc connecting consecutive points of a path or ring. */
export interface IllustrationPathSegmentCircularArcByRadiusC0 {
    readonly kind: "circular_arc_by_radius";
    readonly radius: number;
    readonly direction: IllustrationArcDirectionC0;
    readonly major_arc: boolean;
}
/** Quadratic (1 control point) or cubic (2 control points) Bezier segment aligned with GeomPathSegmentBezier. */
export interface IllustrationPathSegmentBezierC0 {
    readonly kind: "bezier";
    readonly control_points: readonly IllustrationPoint2[];
}
/** Segment union aligned with canonical GeomPathSegment2D in projected millimeters. */
export type IllustrationPathSegmentC0 = IllustrationPathSegmentLineC0 | IllustrationPathSegmentCircularArcByRadiusC0 | IllustrationPathSegmentBezierC0;
/** Chained open or closed projected path aligned with GeomPath2D in projected millimeters. */
export interface HlrProjectedPathC0 {
    readonly points: readonly IllustrationPoint2[];
    readonly segs: readonly IllustrationPathSegmentC0[];
}
/** Flat quadratic or cubic Bezier curve expressed in the view-plane XY frame. */
export interface ProjectedBezierC0 {
    readonly start: IllustrationPoint2;
    readonly control_points: readonly IllustrationPoint2[];
    readonly end: IllustrationPoint2;
}
/** Projected geometry carrying flat segments/arcs/beziers, chained open/closed paths, and bounds. */
export interface ProjectedGeometryC0 {
    readonly segments: readonly ProjectedSegment[];
    readonly arcs: readonly ProjectedArc[];
    readonly beziers: readonly ProjectedBezierC0[];
    readonly paths: readonly HlrProjectedPathC0[];
    /** Omitted when this output layer is empty. */
    readonly bounds?: ProjectionBounds;
}
export interface HlrProjectionModesC0 {
    readonly outline: ProjectedGeometryC0;
    readonly detail: ProjectedGeometryC0;
    readonly bbox: ProjectedGeometryC0;
}
export interface HlrProjectedViewC0 {
    readonly id: string;
    readonly direction: HlrVector3;
    readonly up: HlrVector3;
    readonly modes: HlrProjectionModesC0;
}
export interface MeshCollectionHlrSourceC0 {
    readonly kind: "mesh_collection";
    readonly hash: string;
}
export interface HlrProjectionResultC0 {
    readonly schema: "geometry.hlr_projection.result.c0";
    readonly units: "mm";
    readonly empty: boolean;
    readonly source: MeshCollectionHlrSourceC0;
    readonly views: readonly HlrProjectedViewC0[];
    readonly timings: HlrProjectionTimings;
    readonly fragment: FragmentMetadata;
}
export interface MeshIllustrationMesh {
    readonly id: string;
    readonly positions: readonly number[];
    readonly normals?: readonly number[];
    readonly indices?: readonly number[];
    readonly matrix?: IllustrationMatrix4x4;
    readonly materials: readonly MeshIllustrationMaterial[];
    readonly triangle_material_indices?: readonly number[];
    readonly double_sided?: boolean;
}
/** Serializable one-shot illustration input; reusable prepared scenes are opaque package objects. */
export interface MeshIllustrationInputA0 {
    readonly schema: "geometry.mesh_illustration.input.a0";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
}
export interface MeshIllustrationRenderStats {
    readonly triangles: number;
    readonly surface_draws: number;
    readonly layered_surfaces: number;
    readonly outlines: number;
    readonly details: number;
    readonly creases: number;
    readonly commands: number;
}
/** One-shot SVG result. Canvas rendering returns through the direct package API. */
export interface MeshIllustrationResultA0 {
    readonly schema: "geometry.mesh_illustration.result.a0";
    readonly svg: string;
    readonly stats: MeshIllustrationRenderStats;
    readonly warnings: readonly string[];
}
/** Serializable direct-value B0 illustration input. */
export interface MeshIllustrationInputB0 {
    readonly schema: "geometry.mesh_illustration.input.b0";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly clipping?: IllustrationClipping;
}
/** B0 SVG illustration result with explicit fragment emptiness and identity. */
export interface MeshIllustrationResultB0 {
    readonly schema: "geometry.mesh_illustration.result.b0";
    readonly empty: boolean;
    readonly svg: string;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
/** Serializable direct-value C0 illustration input. */
export interface MeshIllustrationInputC0 {
    readonly schema: "geometry.mesh_illustration.input.c0";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly svg?: MeshIllustrationSvgOptions;
    readonly clipping?: IllustrationClipping;
    readonly curves?: IllustrationCurveOptionsC0;
}
/** C0 SVG illustration result with arc-fitted paths by default and explicit fragment identity. */
export interface MeshIllustrationResultC0 {
    readonly schema: "geometry.mesh_illustration.result.c0";
    readonly empty: boolean;
    readonly svg: string;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
export interface IllustrationGeometryAttachment {
    readonly attachment: "illustration_geometry";
    readonly schema: "geometry.mesh_illustration.geometry.a0";
    readonly byte_length: number;
    readonly sha256: string;
}
export interface IllustrationGeometryBounds {
    readonly min: IllustrationPoint2;
    readonly max: IllustrationPoint2;
}
/** Implicitly closed ring. All rings of one layer form one even-odd filled path. */
export interface IllustrationRing {
    readonly points: readonly IllustrationPoint2[];
}
export interface IllustrationGeometryLayer {
    readonly rings: readonly IllustrationRing[];
    /** Sanitized CSS color. Color alpha and numeric layer opacity multiply. */
    readonly fill: string;
    readonly opacity: number;
}
/** Draw after all surfaces, in array order. Width is in projected millimeters. */
export interface IllustrationGeometryLine {
    readonly start: IllustrationPoint2;
    readonly end: IllustrationPoint2;
    readonly color: string;
    readonly width: number;
}
/** Target-independent paint semantics; SVG fitting/quantization stays in its adapter. */
export interface IllustrationGeometryPresentation {
    readonly fill_rule: "evenodd";
    readonly line_cap: "round";
    readonly line_join: "round";
    readonly background: string;
    readonly transparent_background: boolean;
    /** Same-fill seam stroke before target rounding/minimum-pixel rules. */
    readonly seam_width: number;
    /** Existing SVG viewport padding in projected millimeters. */
    readonly padding: number;
}
export type IllustrationSurfaceKind = "triangle" | "fused" | "layered";
/** Array order is paint order, including ordered underpaint/inlay layers. */
export interface IllustrationGeometrySurface {
    readonly kind: IllustrationSurfaceKind;
    readonly layers: readonly IllustrationGeometryLayer[];
}
/** Shaded, fused drawing geometry; no SVG/XML/path strings and no original 3D mesh.
Coordinates use X=dot(world,right) with mirror_x applied and Y=dot(world,up).
right/up are the orthonormal basis derived from view. Origin is world origin.
Bounds include valid triangles before culling, exclude supplied HLR, and are
[-1,-1]..[1,1] when all triangles skip. Arrays establish painter order:
surfaces/layers, then diagnostic raw lines, then HLR detail, then HLR outline.
Global limits: 2,000,000 layers and rings, 6,000,000 ring points, 1,000,000 lines.
stats.commands counts logical draws, not SVG elements after line chaining. */
export interface MeshIllustrationGeometryA0 {
    readonly schema: "geometry.mesh_illustration.geometry.a0";
    readonly length_unit: "millimeter";
    readonly view: MeshIllustrationView;
    readonly bounds: IllustrationGeometryBounds;
    readonly surfaces: readonly IllustrationGeometrySurface[];
    readonly lines: readonly IllustrationGeometryLine[];
    readonly presentation: IllustrationGeometryPresentation;
    readonly stats: MeshIllustrationRenderStats;
    readonly warnings: readonly string[];
}
/** Direct value input. Mesh coordinates and matrix translations must be millimeters. */
export interface MeshIllustrationGeometryInputA0 {
    readonly schema: "geometry.mesh_illustration_geometry.input.a0";
    readonly length_unit: "millimeter";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
}
/** Small transport result; statistics/warnings must match the geometry attachment. */
export interface MeshIllustrationGeometryResultA0 {
    readonly schema: "geometry.mesh_illustration_geometry.result.a0";
    readonly geometry: IllustrationGeometryAttachment;
    readonly stats: MeshIllustrationRenderStats;
    readonly warnings: readonly string[];
}
export interface IllustrationGeometryAttachmentB0 {
    readonly attachment: "illustration_geometry";
    readonly schema: "geometry.mesh_illustration.geometry.b0";
    readonly byte_length: number;
    readonly sha256: string;
}
/** Renderer-neutral B0 geometry with optional bounds for an empty fragment. */
export interface MeshIllustrationGeometryB0 {
    readonly schema: "geometry.mesh_illustration.geometry.b0";
    readonly length_unit: "millimeter";
    readonly empty: boolean;
    readonly view: MeshIllustrationView;
    readonly bounds?: IllustrationGeometryBounds;
    readonly surfaces: readonly IllustrationGeometrySurface[];
    readonly lines: readonly IllustrationGeometryLine[];
    readonly presentation: IllustrationGeometryPresentation;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
/** Direct-value B0 geometry input. */
export interface MeshIllustrationGeometryInputB0 {
    readonly schema: "geometry.mesh_illustration_geometry.input.b0";
    readonly length_unit: "millimeter";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly clipping?: IllustrationClipping;
}
/** B0 metadata for the renderer-neutral geometry attachment. */
export interface MeshIllustrationGeometryResultB0 {
    readonly schema: "geometry.mesh_illustration_geometry.result.b0";
    readonly empty: boolean;
    readonly geometry: IllustrationGeometryAttachmentB0;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
export interface IllustrationGeometryAttachmentC0 {
    readonly attachment: "illustration_geometry";
    readonly schema: "geometry.mesh_illustration.geometry.c0";
    readonly byte_length: number;
    readonly sha256: string;
}
/** Closed ring in projected millimeters. When segs is omitted, every edge i -> (i+1)%n is a straight line. */
export interface IllustrationRingC0 {
    readonly points: readonly IllustrationPoint2[];
    readonly segs?: readonly IllustrationPathSegmentC0[];
}
/** Filled planar region with CCW outer ring and optional CW hole rings. */
export interface IllustrationRegionC0 {
    readonly outer: IllustrationRingC0;
    readonly holes?: readonly IllustrationRingC0[];
}
/** One painted layer within a surface, carrying resolved outer/hole regions. */
export interface IllustrationGeometryLayerC0 {
    readonly regions: readonly IllustrationRegionC0[];
    /** Sanitized CSS color. Color alpha and numeric layer opacity multiply. */
    readonly fill: string;
    readonly opacity: number;
}
/** Chained open or closed path drawn after all surfaces, in array order.
Aligned with GeomPath2D: points.length == segs.length + 1 (closed loops repeat start at end). */
export interface IllustrationGeometryPathC0 {
    readonly points: readonly IllustrationPoint2[];
    readonly segs: readonly IllustrationPathSegmentC0[];
    readonly color: string;
    readonly width: number;
}
/** Array order is paint order, including ordered underpaint/inlay layers. */
export interface IllustrationGeometrySurfaceC0 {
    readonly kind: IllustrationSurfaceKind;
    readonly layers: readonly IllustrationGeometryLayerC0[];
}
/** Renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions. */
export interface MeshIllustrationGeometryC0 {
    readonly schema: "geometry.mesh_illustration.geometry.c0";
    readonly length_unit: "millimeter";
    readonly empty: boolean;
    readonly view: MeshIllustrationView;
    readonly bounds?: IllustrationGeometryBounds;
    readonly surfaces: readonly IllustrationGeometrySurfaceC0[];
    readonly paths: readonly IllustrationGeometryPathC0[];
    readonly presentation: IllustrationGeometryPresentation;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
/** Direct-value C0 geometry input. */
export interface MeshIllustrationGeometryInputC0 {
    readonly schema: "geometry.mesh_illustration_geometry.input.c0";
    readonly length_unit: "millimeter";
    readonly meshes: readonly MeshIllustrationMesh[];
    readonly view: MeshIllustrationView;
    readonly prepare?: MeshIllustrationPrepareOptions;
    readonly style?: MeshIllustrationStyleA0;
    readonly clipping?: IllustrationClipping;
    readonly curves?: IllustrationCurveOptionsC0;
}
/** C0 metadata for the renderer-neutral geometry attachment. */
export interface MeshIllustrationGeometryResultC0 {
    readonly schema: "geometry.mesh_illustration_geometry.result.c0";
    readonly empty: boolean;
    readonly geometry: IllustrationGeometryAttachmentC0;
    readonly stats: MeshIllustrationRenderStats;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
/** Source identity included in a successful model-bounds result. */
export interface ModelBoundsSource {
    readonly format: ModelFormat;
    readonly hash: string;
}
/** Exactly three finite millimeter coordinates. */
export type Vector3 = readonly [number, number, number];
/** Axis-aligned bounds in millimeters. */
export interface ModelBoundsValues {
    readonly min: Vector3;
    readonly max: Vector3;
    readonly size: Vector3;
    readonly center: Vector3;
}
/** Nondeterministic timings excluded only by explicit conformance projection. */
export interface ModelBoundsTimings {
    readonly model_read_ms: number;
    readonly bounds_ms: number;
}
/** Successful model-bounds result matching the compatible public JSON shape. */
export interface ModelBoundsResultA0 {
    readonly schema: "geometry.model_bounds.a0";
    readonly units: "mm";
    readonly source: ModelBoundsSource;
    readonly bounds: ModelBoundsValues;
    readonly timings: ModelBoundsTimings;
}
export interface ModelHlrProjectionResultC0 {
    readonly schema: "geometry.model_hlr_projection.result.c0";
    readonly units: "mm";
    readonly source: HlrProjectionSource;
    readonly views: readonly HlrProjectedViewC0[];
    readonly timings: HlrProjectionTimings;
}
export interface AnalyticSourceSummaryA0 {
    readonly kind: "analytic";
    readonly definitions: number;
    readonly occurrences: number;
    readonly primitives: number;
    readonly triangles: number;
}
/** New producers emit model_step. The legacy application_step spelling remains decodable; output descriptors contain bare canonical tokens, never input parameters. */
export type ModelAttachmentMediaTypeA0 = "application/step" | "model/step";
export interface ModelAttachmentSourceSummaryA0 {
    readonly kind: "model";
    readonly media_type: ModelAttachmentMediaTypeA0;
    readonly source_sha256: string;
    readonly meshes: number;
    readonly triangles: number;
}
export type ModelIllustrationBounds3MmA0 = readonly [
    number,
    number,
    number,
    number,
    number,
    number
];
export type ModelIllustrationSourceSummaryA0 = ModelAttachmentSourceSummaryA0 | AnalyticSourceSummaryA0;
export interface ModelIllustrationTimingsA0 {
    /** Model import+tessellation or analytic validation+lowering. */
    readonly source_preparation_ms: number;
    readonly linework_ms: number;
    /** Shading, ordering, fusion, and SVG construction when applicable. */
    readonly illustration_ms: number;
    /** Encoding a returned attachment, zero for the inline SVG operation. */
    readonly attachment_encoding_ms: number;
}
export interface ModelIllustrationGeometryResultA0 {
    readonly schema: "geometry.model_illustration_geometry.result.a0";
    readonly geometry: IllustrationGeometryAttachment;
    /** Prepared source bounds [min_x, min_y, min_z, max_x, max_y, max_z]. */
    readonly bounds_mm: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly warnings: readonly string[];
}
export interface ModelIllustrationResultA0 {
    readonly schema: "geometry.model_illustration.result.a0";
    readonly svg: string;
    /** Prepared source bounds [min_x, min_y, min_z, max_x, max_y, max_z]. */
    readonly bounds_mm: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly warnings: readonly string[];
}
export interface ModelIllustrationGeometryResultB0 {
    readonly schema: "geometry.model_illustration_geometry.result.b0";
    readonly empty: boolean;
    readonly geometry: IllustrationGeometryAttachmentB0;
    readonly bounds_mm?: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
export interface ModelIllustrationResultB0 {
    readonly schema: "geometry.model_illustration.result.b0";
    readonly empty: boolean;
    readonly svg: string;
    readonly bounds_mm?: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
export interface ModelIllustrationGeometryResultC0 {
    readonly schema: "geometry.model_illustration_geometry.result.c0";
    readonly empty: boolean;
    readonly geometry: IllustrationGeometryAttachmentC0;
    readonly bounds_mm?: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
export interface ModelIllustrationResultC0 {
    readonly schema: "geometry.model_illustration.result.c0";
    readonly empty: boolean;
    readonly svg: string;
    readonly bounds_mm?: ModelIllustrationBounds3MmA0;
    readonly source: ModelIllustrationSourceSummaryA0;
    readonly stats: MeshIllustrationRenderStats;
    readonly timings: ModelIllustrationTimingsA0;
    readonly fragment: FragmentMetadata;
    readonly warnings: readonly string[];
}
/** Shared colored indexed meshes. Coordinates and matrix translations are millimeters. */
export interface MeshCollectionA0 {
    readonly schema: "geometry.mesh_collection.a0";
    readonly length_unit: "millimeter";
    readonly meshes: readonly MeshIllustrationMesh[];
}
/** UTF-8 JSON attachment governed by geometry.mesh_collection.a0, not an opaque mesh format. */
export interface MeshCollectionAttachment {
    readonly attachment: "mesh_collection";
    readonly schema: "geometry.mesh_collection.a0";
    readonly byte_length: number;
    readonly sha256: string;
}
export interface ModelTessellationResultA0 {
    readonly schema: "geometry.model_tessellation.result.a0";
    readonly mesh_collection: MeshCollectionAttachment;
    readonly source_sha256: string;
    readonly meshes: number;
    readonly triangles: number;
    readonly warnings: readonly string[];
}
/** A rejected or failed operation with governed diagnostics. */
export interface OperationFailureA0 {
    readonly operation: string;
    readonly ok: false;
    readonly diagnostics: readonly DiagnosticA0[];
}
export interface ToolDescriptor {
    readonly name: "geometer";
    readonly release_version: string;
    readonly occt_version: string;
}
export interface StepTopologyOpenResultA0 {
    readonly schema: "geometry.step_topology.open.result.a0";
    readonly session: SessionReference;
    readonly source: SourceDescriptor;
    readonly tool: ToolDescriptor;
    readonly evicted_session_handles: readonly string[];
}
export interface StepTopologyCloseResultA0 {
    readonly schema: "geometry.step_topology.close.result.a0";
    readonly session_handle: string;
    readonly closed: true;
}
export interface InspectionCounts {
    readonly definitions: number;
    readonly root_occurrences: number;
    readonly component_occurrences: number;
    readonly bodies: number;
    readonly shells: number;
    readonly faces: number;
    readonly memberships: number;
}
export interface SourceEntityEvidence {
    readonly mapped: boolean;
    readonly shape_result_round_trip: boolean;
    readonly model_number?: number;
    readonly entity_type?: string;
    readonly mapping_method?: string;
}
export interface DefinitionSummary {
    readonly handle: string;
    readonly name: string;
    readonly assembly: boolean;
    readonly body_count: number;
    readonly face_count: number;
    readonly source_entity?: SourceEntityEvidence;
}
export interface RootOccurrenceSummary {
    readonly kind: "root";
    readonly handle: string;
    readonly definition_handle: string;
    readonly name: string;
    readonly transform: readonly number[];
}
export interface ComponentOccurrenceSummary {
    readonly kind: "component";
    readonly handle: string;
    readonly definition_handle: string;
    readonly parent_occurrence_handle: string;
    readonly depth: number;
    readonly name: string;
    readonly transform: readonly number[];
}
export type OccurrenceSummary = RootOccurrenceSummary | ComponentOccurrenceSummary;
export interface BodySummary {
    readonly handle: string;
    readonly definition_handle: string;
    readonly topology_kind: string;
    readonly shell_count: number;
    readonly face_count: number;
    readonly bounds_mm: readonly number[];
    readonly volume_mm3: number;
    readonly source_entity?: SourceEntityEvidence;
}
export interface ShellSummary {
    readonly handle: string;
    readonly definition_handle: string;
    readonly body_count: number;
    readonly face_count: number;
    readonly source_entity?: SourceEntityEvidence;
}
export interface FaceSummary {
    readonly handle: string;
    readonly definition_handle: string;
    readonly body_count: number;
    readonly shell_count: number;
    readonly bounds_mm: readonly number[];
    readonly area_mm2: number;
    readonly centroid_mm: readonly number[];
    readonly source_entity?: SourceEntityEvidence;
}
export type TopologyMembershipKind = "body_shell" | "body_face" | "shell_face";
export interface TopologyMembership {
    readonly kind: TopologyMembershipKind;
    readonly owner_handle: string;
    readonly member_handle: string;
}
export interface TopologyPage {
    readonly definitions: readonly DefinitionSummary[];
    readonly occurrences: readonly OccurrenceSummary[];
    readonly bodies: readonly BodySummary[];
    readonly shells: readonly ShellSummary[];
    readonly faces: readonly FaceSummary[];
    readonly memberships: readonly TopologyMembership[];
    readonly next_cursor?: string;
}
export interface TopologyTableAttachmentDescriptor {
    readonly name: "topology_table";
    readonly media_type: "application/vnd.wavenumber.geometer.step-topology-table";
    readonly format: "wn.geometer.step-topology-table.a0";
    readonly bytes: number;
    readonly sha256: string;
}
export interface StepTopologyInspectResultA0 {
    readonly schema: "geometry.step_topology.inspect.result.a0";
    readonly session: SessionReference;
    readonly counts: InspectionCounts;
    readonly page: TopologyPage;
    readonly compact_table?: TopologyTableAttachmentDescriptor;
    readonly diagnostics: readonly DiagnosticA0[];
}
export interface RenderCounts {
    readonly meshes: number;
    readonly instances: number;
    readonly primitives: number;
    readonly geometry_triangles: number;
    readonly instanced_triangles: number;
}
export interface RenderArtifactDescriptor {
    readonly artifact_handle: string;
    readonly content_sha256: string;
    readonly render_artifact_handle: string;
    readonly render_content_sha256: string;
    readonly binding_layout: "node-primitive-a0";
    readonly geometry_length_unit: "meter";
    readonly source_length_unit: "millimeter";
    readonly counts: RenderCounts;
}
export interface GlbAttachmentDescriptor {
    readonly name: "glb";
    readonly media_type: "model/gltf-binary";
    readonly format: "glb-2.0";
    readonly bytes: number;
    readonly sha256: string;
}
export interface TopologyBindingTableAttachmentDescriptor {
    readonly name: "topology_binding_table";
    readonly media_type: "application/vnd.wavenumber.geometer.step-topology-binding-table";
    readonly format: "wn.geometer.step-topology-binding-table.a0";
    readonly bytes: number;
    readonly sha256: string;
}
export interface StepTopologyRenderResultA0 {
    readonly schema: "geometry.step_topology.render.result.a0";
    readonly session: SessionReference;
    readonly artifact: RenderArtifactDescriptor;
    readonly glb: GlbAttachmentDescriptor;
    readonly compact_binding_table?: TopologyBindingTableAttachmentDescriptor;
}
export interface StepTopologyResolveHitResultA0 {
    readonly schema: "geometry.step_topology.resolve_hit.result.a0";
    readonly session: SessionReference;
    readonly instance_index: number;
    readonly primitive_index: number;
    readonly triangle_index: number;
    readonly occurrence_handle: string;
    readonly body_handle: string;
    readonly face_handle: string;
}
export interface MutationSessionState {
    readonly session: SessionReference;
    readonly edit_journal_revision: number;
    readonly accounted_string_bytes: number;
    readonly estimated_resident_bytes: number;
}
export interface LogicalGroupMember {
    readonly kind: LogicalGroupMemberKind;
    readonly target_handle: string;
}
export interface LogicalGroup {
    readonly authored_id: string;
    readonly revision: number;
    readonly name: string;
    readonly members: readonly LogicalGroupMember[];
}
export interface StepTopologyApplyLogicalGroupsResultA0 {
    readonly schema: "geometry.step_topology.apply_logical_groups.result.a0";
    readonly state: MutationSessionState;
    readonly groups: readonly LogicalGroup[];
    readonly diagnostics: readonly DiagnosticA0[];
}
export interface MetadataProbe {
    readonly authored_id: string;
    readonly revision: number;
    readonly target: MetadataProbeTarget;
    readonly key: string;
    readonly value: string;
}
export interface StepTopologyApplyMetadataProbesResultA0 {
    readonly schema: "geometry.step_topology.apply_metadata_probes.result.a0";
    readonly state: MutationSessionState;
    readonly groups: readonly LogicalGroup[];
    readonly probes: readonly MetadataProbe[];
    readonly diagnostics: readonly DiagnosticA0[];
}
export interface EditJournalAttachmentDescriptor {
    readonly name: "edit_journal";
    readonly media_type: "application/vnd.wavenumber.geometer.step-topology-edit-journal";
    readonly format: "geometer.step_topology_edit_journal.a0";
    readonly bytes: number;
    readonly sha256: string;
}
export interface StepTopologyCheckpointEditJournalResultA0 {
    readonly schema: "geometry.step_topology.checkpoint_edit_journal.result.a0";
    readonly state: MutationSessionState;
    readonly source_sha256: string;
    readonly source_brep_sha256: string;
    readonly target_inventory_sha256: string;
    readonly occt_version: string;
    readonly transaction_count: number;
    readonly journal: EditJournalAttachmentDescriptor;
    readonly diagnostics: readonly DiagnosticA0[];
}
export type HierarchyNodeKind = "product" | "assembly";
export interface HierarchyNode {
    readonly authored_id: string;
    readonly revision: number;
    readonly kind: HierarchyNodeKind;
    readonly name: string;
    readonly source_kind?: HierarchySourceKind;
    readonly source_handle?: string;
}
export interface HierarchyOccurrence {
    readonly authored_id: string;
    readonly revision: number;
    readonly child_authored_id: string;
    readonly parent_assembly_authored_id: string;
    readonly transform: readonly number[];
}
export interface HierarchyState {
    readonly hierarchy_revision: number;
    readonly source_brep_sha256: string;
    readonly nodes: readonly HierarchyNode[];
    readonly occurrences: readonly HierarchyOccurrence[];
}
export interface StepTopologyApplyHierarchyResultA0 {
    readonly schema: "geometry.step_topology.apply_hierarchy.result.a0";
    readonly state: MutationSessionState;
    readonly hierarchy: HierarchyState;
    readonly diagnostics: readonly DiagnosticA0[];
}
export type SavePersistenceArtifact = XbfPersistenceArtifact | XmlXcafPersistenceArtifact | StepAp242PersistenceArtifact | JsonSidecarPersistenceArtifact;
export type PersistenceCarrier = "xbf" | "xml_xcaf" | "step_ap242" | "json_sidecar" | "edit_journal";
export type CarrierSupportState = "supported" | "experimental" | "unsupported";
export interface CarrierCapabilityNote {
    readonly value: string;
}
export interface CarrierCapability {
    readonly carrier: PersistenceCarrier;
    readonly save: CarrierSupportState;
    readonly restore: CarrierSupportState;
    readonly authored_payload: CarrierSupportState;
    readonly topology_links: CarrierSupportState;
    readonly notes: readonly CarrierCapabilityNote[];
}
export interface StepTopologySaveResultA0 {
    readonly schema: "geometry.step_topology.save.result.a0";
    readonly state: MutationSessionState;
    readonly source_sha256: string;
    readonly artifact: SavePersistenceArtifact;
    readonly capabilities: readonly CarrierCapability[];
    readonly diagnostics: readonly DiagnosticA0[];
}
export type RecoveryResolutionState = "resolved" | "ambiguous" | "unresolved" | "unsupported";
export type RecoveryGroupCompleteness = "fully_recovered" | "partially_recovered" | "unrecovered" | "unsupported";
export type RecoveryResolutionMethod = "authored_id_topology_link" | "validated_carrier_locator" | "unique_geometry_adjacency_fingerprint" | "none";
export type RecoveryTopologyComparison = "unchanged" | "relocated" | "split" | "merged" | "otherwise_changed" | "not_compared" | "unavailable";
export type RecoveryConfidence = "high" | "medium" | "low" | "none";
export interface RecoveryComparedField {
    readonly value: string;
}
export interface RecoveryCarrierRecord {
    readonly value: string;
}
export interface RecoveryRejectedAlternative {
    readonly target_handle: string;
    readonly reason: string;
}
export interface RecoveryEvidence {
    readonly candidate_count: number;
    readonly matching_candidate_count: number;
    readonly compared_fields: readonly RecoveryComparedField[];
    readonly tolerances: RecoveryTolerances;
    readonly carrier_records: readonly RecoveryCarrierRecord[];
    readonly rejected_alternatives: readonly RecoveryRejectedAlternative[];
}
export interface RecoveryMemberResult {
    readonly member_record_id: string;
    readonly kind: LogicalGroupMemberKind;
    readonly authored_target_id: string;
    readonly resolution_state: RecoveryResolutionState;
    readonly resolution_method: RecoveryResolutionMethod;
    readonly topology_comparison: RecoveryTopologyComparison;
    readonly confidence: RecoveryConfidence;
    readonly resolved_target_handle?: string;
    readonly evidence: RecoveryEvidence;
}
export interface RecoveryGroupResult {
    readonly group_authored_id: string;
    readonly provenance: RecoveryProvenance;
    readonly resolution_state: RecoveryResolutionState;
    readonly completeness: RecoveryGroupCompleteness;
    readonly resolved_member_count: number;
    readonly ambiguous_member_count: number;
    readonly unresolved_member_count: number;
    readonly unsupported_member_count: number;
    readonly members: readonly RecoveryMemberResult[];
}
export interface StepTopologyRestoreResultA0 {
    readonly schema: "geometry.step_topology.restore.result.a0";
    readonly session: SessionReference;
    readonly source: SourceDescriptor;
    readonly tool: ToolDescriptor;
    readonly replayed_transaction_count: number;
    readonly evicted_session_handles?: readonly string[];
    readonly recovery: readonly RecoveryGroupResult[];
    readonly diagnostics: readonly DiagnosticA0[];
}
export interface StepTopologyAnalyzeRecoveryResultA0 {
    readonly schema: "geometry.step_topology.analyze_recovery.result.a0";
    readonly groups: readonly RecoveryGroupResult[];
    readonly diagnostics: readonly DiagnosticA0[];
}
/** Structurally representable operation results. A result variant may belong
to a runtime-unavailable experimental operation and is not an availability
claim; the negotiated operation catalog remains authoritative. */
export type OperationResultValueA0 = ModelIllustrationGeometryResultA0 | ModelIllustrationResultA0 | MeshIllustrationGeometryResultA0 | MeshIllustrationResultA0 | ModelTessellationResultA0 | ModelBoundsResultA0 | HlrProjectionResultA0 | PackedAttachmentProjectionA0 | StepTopologyOpenResultA0 | StepTopologyCloseResultA0 | StepTopologyInspectResultA0 | StepTopologyRenderResultA0 | StepTopologyResolveHitResultA0 | StepTopologyApplyLogicalGroupsResultA0 | StepTopologyApplyMetadataProbesResultA0 | StepTopologyCheckpointEditJournalResultA0 | StepTopologyApplyHierarchyResultA0 | StepTopologySaveResultA0 | StepTopologyRestoreResultA0 | StepTopologyAnalyzeRecoveryResultA0;
/** A completed operation with its operation-specific result. */
export interface OperationSuccessA0 {
    readonly operation: string;
    readonly ok: true;
    readonly result: OperationResultValueA0;
}
/** Transport-neutral typed outcome shared by the generic C ABI and executable IPC. */
export type OperationOutcomeA0 = OperationSuccessA0 | OperationFailureA0;
export interface OperationFailureB0 {
    readonly operation: string;
    readonly ok: false;
    readonly diagnostics: readonly DiagnosticA0[];
}
export type OperationResultValueB0 = ModelIllustrationGeometryResultB0 | ModelIllustrationResultB0 | MeshIllustrationGeometryResultB0 | MeshIllustrationResultB0 | HlrProjectionResultB0;
export interface OperationSuccessB0 {
    readonly operation: string;
    readonly ok: true;
    readonly result: OperationResultValueB0;
}
export type OperationOutcomeB0 = OperationSuccessB0 | OperationFailureB0;
export interface OperationFailureC0 {
    readonly operation: string;
    readonly ok: false;
    readonly diagnostics: readonly DiagnosticA0[];
}
export type OperationResultValueC0 = ModelIllustrationGeometryResultC0 | ModelIllustrationResultC0 | MeshIllustrationGeometryResultC0 | MeshIllustrationResultC0 | HlrProjectionResultC0 | ModelHlrProjectionResultC0;
export interface OperationSuccessC0 {
    readonly operation: string;
    readonly ok: true;
    readonly result: OperationResultValueC0;
}
export type OperationOutcomeC0 = OperationSuccessC0 | OperationFailureC0;
