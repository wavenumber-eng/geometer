# Generated from wn_geometer_contract_catalog.a0.json. Do not edit.

from dataclasses import dataclass
from enum import Enum
from typing import Literal, TypeAlias

NORMALIZED_CATALOG_SHA256 = "916728f02470d7faf11a8fe96e9cb1c40b7e0bfa0de286ef3ee545c40a40f7c6"


# Stable diagnostic category with distinct transport, contract, and operation domains.
class DiagnosticCategory(str, Enum):
    TRANSPORT = "transport"
    CONTRACT = "contract"
    OPERATION = "operation"


# A strict cross-transport diagnostic; message text is informative rather than identity.
@dataclass(frozen=True, slots=True, kw_only=True)
class DiagnosticA0:
    # Stable namespaced diagnostic identity.
    code: str
    category: DiagnosticCategory
    # Human-readable non-normative detail.
    message: str
    retryable: bool
    # RFC 6901 JSON Pointer when a document location is meaningful.
    path: str | None = None
    # Stable operation identity when the diagnostic is operation-scoped.
    operation: str | None = None
    # Transport correlation identifier when available.
    request_id: str | None = None


# A named binary attachment carrying a separately governed packed projection.
@dataclass(frozen=True, slots=True, kw_only=True)
class PackedAttachmentReferenceA0:
    attachment: str
    format: str


# Minimal JSON value used while an operation's logical DTO projection remains deferred.
@dataclass(frozen=True, slots=True, kw_only=True)
class PackedAttachmentProjectionA0:
    schema: str
    packet: PackedAttachmentReferenceA0


# Resource ceilings applied during Fast mesh preparation and projection.
@dataclass(frozen=True, slots=True, kw_only=True)
class FastHlrLimitsA0:
    max_vertices: int | None = None
    max_triangles: int | None = None
    max_edges: int | None = None
    max_grid_references: int | None = None
    max_candidate_pairs: int | None = None
    max_fragments: int | None = None
    max_output_segments: int | None = None


# Fast vector-HLR controls. Angles are radians and geometric tolerances use model units.
@dataclass(frozen=True, slots=True, kw_only=True)
class FastHlrOptionsA0:
    include_boundaries: bool | None = None
    include_creases: bool | None = None
    include_silhouettes: bool | None = None
    include_hidden: bool | None = None
    suppress_coplanar_seams: bool | None = None
    crease_angle_rad: float | None = None
    weld_tolerance: float | None = None
    projected_tolerance: float | None = None
    depth_tolerance: float | None = None
    coplanar_seam_angle_rad: float | None = None
    coplanar_seam_depth_tolerance: float | None = None
    coplanar_seam_lateral_tolerance: float | None = None
    limits: FastHlrLimitsA0 | None = None


HlrMatrix4x4: TypeAlias = tuple[
    float, float, float, float, float, float, float, float, float, float, float, float, float, float, float, float
]


class HlrMeshDeflectionMode(str, Enum):
    ABSOLUTE = "absolute"
    BBOX_RELATIVE = "bbox-relative"


class HlrOutlineAlgorithm(str, Enum):
    MESH_SHADOW = "mesh-shadow"
    FAST_MESH_SHADOW = "fast-mesh-shadow"


HlrVector3: TypeAlias = tuple[float, float, float]

ProjectedSegment: TypeAlias = tuple[float, float, float, float]

HlrVector2: TypeAlias = tuple[float, float]


# A circular arc expressed in the requested view-plane XY frame.
@dataclass(frozen=True, slots=True, kw_only=True)
class ProjectedArc:
    start: HlrVector2
    end: HlrVector2
    center: HlrVector2
    radius: float
    extent_rad: float
    ccw: bool
    full_circle: bool


# Axis-aligned bounds in the requested view-plane XY frame.
@dataclass(frozen=True, slots=True, kw_only=True)
class ProjectionBounds:
    min_x: float
    min_y: float
    max_x: float
    max_y: float
    width: float
    height: float


# Segments, arcs, and bounds expressed in the requested view-plane XY frame.
@dataclass(frozen=True, slots=True, kw_only=True)
class ProjectedGeometry:
    segments: tuple[ProjectedSegment, ...]
    arcs: tuple[ProjectedArc, ...]
    # Omitted when this output layer is empty. The legacy B0 writer emits null.
    bounds: ProjectionBounds | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionModes:
    outline: ProjectedGeometry
    detail: ProjectedGeometry
    bbox: ProjectedGeometry


# Projection output in the view plane defined by direction and up. For up=[0,1,0], direction=[0,0,1] maps model (x,y) to view (x,y), while direction=[0,0,-1] maps it to (-x,y). To place footprint-local output on a board, use board_point = occurrence_transform * view_to_model * view_point; the axial bottom view_to_model is diag(-1,1) in 2D and is distinct from the physical bottom-side occurrence transform. This frame applies equally to silhouette/detail/outline segments, arcs, and bounds.
@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectedView:
    id: str
    direction: HlrVector3
    up: HlrVector3
    modes: HlrProjectionModes


class HlrProjectionAlgorithm(str, Enum):
    FAST = "fast"


# An orthographic view whose output coordinates lie in its own view plane. Geometer sets Z = normalize(direction), removes the Z component from up and normalizes the remainder as Y, then sets X = Y cross Z. Direction points along positive view depth, from the model toward the observer: greater dot(point, Z) is closer and an outward normal with positive dot(normal, Z) is front-facing. The basis origin is model-coordinate [0,0,0]; projection does not recenter on source bounds.
@dataclass(frozen=True, slots=True, kw_only=True)
class HlrViewSpec:
    id: str
    # Positive view-depth direction from the model toward the observer.
    direction: HlrVector3
    # Preferred positive view Y; its component along direction is removed.
    up: HlrVector3


# Presence-preserving additive options shared by STEP and indexed-mesh HLR operations.
@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionOptionsA0:
    views: tuple[HlrViewSpec, ...] | None = None
    output_outline: bool | None = None
    output_detail: bool | None = None
    output_bbox: bool | None = None
    # Row-major affine transform applied to source points before view projection. Translation is retained and projection remains anchored at [0,0,0]; no source-bounds recentering occurs.
    model_transform: HlrMatrix4x4 | None = None
    strip_root_placement: bool | None = None
    round_digits: int | None = None
    # Fast triangle detail.
    projection_algorithm: HlrProjectionAlgorithm | None = None
    mesh_linear_deflection: float | None = None
    mesh_angular_deflection: float | None = None
    mesh_relative: bool | None = None
    mesh_deflection_mode: HlrMeshDeflectionMode | None = None
    mesh_deflection_coefficient: float | None = None
    # Omission selects Fast Mesh Shadow.
    outline_algorithm: HlrOutlineAlgorithm | None = None
    fast: FastHlrOptionsA0 | None = None


class HlrSourceKind(str, Enum):
    STEP = "step"
    INDEXED_MESH = "indexed_mesh"


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionSource:
    kind: HlrSourceKind
    hash: str


# Timings are nondeterministic and excluded only by explicit conformance projections.
@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionTimings:
    step_read_ms: float
    mesh_ms: float
    hlr_ms: float
    extract_ms: float


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionResultA0:
    schema: Literal["geometry.hlr_projection.result.a0"] = "geometry.hlr_projection.result.a0"
    units: Literal["mm"] = "mm"
    source: HlrProjectionSource
    views: tuple[HlrProjectedView, ...]
    timings: HlrProjectionTimings


# Independent hard work budgets for deterministic triangle clipping.
@dataclass(frozen=True, slots=True, kw_only=True)
class ClippingLimits:
    max_output_triangles: int | None = None
    max_generated_vertices: int | None = None
    max_intersections: int | None = None
    max_edge_plane_tests: int | None = None


IllustrationVector3: TypeAlias = tuple[float, float, float]


# Canonical unit-normal plane returned in fragment metadata.
@dataclass(frozen=True, slots=True, kw_only=True)
class NormalizedHalfSpacePlane:
    normal: IllustrationVector3
    distance_mm: float
    tolerance_mm: float


# Fully resolved clipping values that participate in semantic identity.
@dataclass(frozen=True, slots=True, kw_only=True)
class NormalizedClipping:
    planes: tuple[NormalizedHalfSpacePlane, ...]
    cap_policy: Literal["none"] = "none"
    max_output_triangles: int
    max_generated_vertices: int
    max_intersections: int
    max_edge_plane_tests: int


# Deterministic identity and size summary for the prepared world-space fragment.
@dataclass(frozen=True, slots=True, kw_only=True)
class FragmentMetadata:
    clipping: NormalizedClipping | None = None
    input_triangles: int
    output_triangles: int
    fragment_sha256: str
    linework_geometry_sha256: str
    raw_attachment_sha256: str | None = None


# One world-space half-space. The kept side satisfies dot(normal, point) - distance_mm >= -tolerance_mm.
@dataclass(frozen=True, slots=True, kw_only=True)
class HalfSpacePlane:
    normal: IllustrationVector3
    distance_mm: float
    tolerance_mm: float | None = None


# Optional B0 clipping request. The first generation deliberately creates no section caps.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationClipping:
    planes: tuple[HalfSpacePlane, ...]
    cap_policy: Literal["none"] = "none"
    limits: ClippingLimits | None = None


# Named raw-attachment declaration in the negotiated operation catalog.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentDeclarationA0:
    name: str
    required: bool
    media_types: tuple[str, ...]
    max_bytes: int


# wasm32 attachment-descriptor member offsets.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentOffsetsWasm32A0:
    struct_size: int
    flags: int
    name: int
    name_size: int
    media_type: int
    media_type_size: int
    data: int
    data_size: int
    reserved0: int


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentLayoutWasm32A0:
    size: int
    offsets: IpcAttachmentOffsetsWasm32A0


# 64-bit attachment-descriptor member offsets.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentOffsetsPointer64A0:
    struct_size: int
    flags: int
    name: int
    name_size: int
    media_type: int
    media_type_size: int
    data: int
    data_size: int
    reserved0: int


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentLayoutPointer64A0:
    size: int
    offsets: IpcAttachmentOffsetsPointer64A0


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcAttachmentDescriptorA0:
    wasm32: IpcAttachmentLayoutWasm32A0
    pointer64: IpcAttachmentLayoutPointer64A0


# Successful queue-only cancellation outcome.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcCancelledA0:
    status: Literal["cancelled"] = "cancelled"


# Nonterminal cancellation rejection for an active or unknown request.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcCancelRejectedA0:
    status: Literal["rejected"] = "rejected"
    diagnostic: DiagnosticA0


# Effective executable IPC A0 limits selected by the server.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcEffectiveLimitsA0:
    json_bytes: int
    attachment_count: int
    attachment_name_bytes: int
    attachment_media_type_bytes: int
    attachment_bytes: int
    frame_bytes: int
    queued_requests: int
    queued_bytes: int
    resident_request_bytes: int
    pending_writer_bytes: int


# Bounds shared by the generic C ABI operation catalog.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcGenericAbiLimitsA0:
    operation_id_bytes: int
    request_json_bytes: int
    response_json_bytes: int
    attachment_count: int
    attachment_name_bytes: int
    attachment_media_type_bytes: int
    attachment_bytes: int
    aggregate_attachment_bytes_native: int
    aggregate_attachment_bytes_wasm: int


# Client handshake for executable IPC A0.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcHelloA0:
    client_name: str
    client_version: str
    protocols: tuple[str, ...]
    capabilities: tuple[str, ...] | None = None


class IpcRuntimeDispatchA0(str, Enum):
    LOGICAL_DTO = "logical_dto"
    PACKED_ATTACHMENT = "packed_attachment"


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcPackedProjectionA0:
    kind: Literal["packed_attachment"] = "packed_attachment"
    attachment_name: str
    format: str


# One operation exposed by the negotiated generic transport.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcOperationDeclarationA0:
    identity: str
    request_contract: str
    result_contract: str
    runtime_dispatch: IpcRuntimeDispatchA0
    input_attachments: tuple[IpcAttachmentDeclarationA0, ...]
    output_attachments: tuple[IpcAttachmentDeclarationA0, ...]
    request_projection: IpcPackedProjectionA0 | None = None
    result_projection: IpcPackedProjectionA0 | None = None


# Exact operation catalog embedded into the welcome frame.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcOperationCatalogA0:
    catalog: Literal["wn.geometer.operation_catalog.a0"] = "wn.geometer.operation_catalog.a0"
    generic_abi: Literal["a0"] = "a0"
    release_version: str
    c_abi_generation: int
    operations: tuple[IpcOperationDeclarationA0, ...]
    attachment_descriptor: IpcAttachmentDescriptorA0
    limits: IpcGenericAbiLimitsA0


# Fatal connection-level protocol diagnostic.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcProtocolErrorA0:
    status: Literal["protocol_error"] = "protocol_error"
    diagnostic: DiagnosticA0


# Optional human-readable reason used by cancel and shutdown controls.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcReasonA0:
    reason: str | None = None


IllustrationMatrix4x4: TypeAlias = tuple[
    float, float, float, float, float, float, float, float, float, float, float, float, float, float, float, float
]


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationMaterial:
    # sRGB channels in the inclusive range [0, 1].
    color: IllustrationVector3
    opacity: float | None = None
    name: str | None = None


class ModelRootPlacement(str, Enum):
    STRIP = "strip"
    PRESERVE = "preserve"


# Reusable bounded STEP tessellation controls.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelTessellationOptionsA0:
    linear_deflection_mm: float | None = None
    angular_deflection_rad: float | None = None
    root_placement: ModelRootPlacement | None = None
    max_triangles: int | None = None
    # Return usable faces with warnings when completed meshing has local face failures.
    allow_partial: bool | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelAttachmentIllustrationSourceA0:
    kind: Literal["model"] = "model"
    attachment: Literal["model"] = "model"
    # Applied after root-placement normalization.
    transform: IllustrationMatrix4x4 | None = None
    material_override: MeshIllustrationMaterial | None = None
    tessellation: ModelTessellationOptionsA0 | None = None


IllustrationVector2Mm: TypeAlias = tuple[float, float]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationProfileLineA0:
    kind: Literal["line"] = "line"


class PlanarArcSweep(str, Enum):
    CW = "cw"
    CCW = "ccw"


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationProfileCircularArcA0:
    kind: Literal["circular_arc"] = "circular_arc"
    center_mm: IllustrationVector2Mm
    sweep: PlanarArcSweep


IllustrationProfileSegmentA0: TypeAlias = IllustrationProfileLineA0 | IllustrationProfileCircularArcA0


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationProfileRingA0:
    # Segment i connects point i to point (i + 1) modulo point count.
    points_mm: tuple[IllustrationVector2Mm, ...]
    segments: tuple[IllustrationProfileSegmentA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationProfileRegionA0:
    outer: IllustrationProfileRingA0
    holes: tuple[IllustrationProfileRingA0, ...] | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticExtrusionA0:
    kind: Literal["extrusion"] = "extrusion"
    id: str
    regions: tuple[IllustrationProfileRegionA0, ...]
    z_min_mm: float
    z_max_mm: float
    material: MeshIllustrationMaterial


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticCylinderA0:
    kind: Literal["cylinder"] = "cylinder"
    id: str
    center_mm: IllustrationVector2Mm
    radius_mm: float
    z_min_mm: float
    z_max_mm: float
    material: MeshIllustrationMaterial


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticSphereA0:
    kind: Literal["sphere"] = "sphere"
    id: str
    center_mm: IllustrationVector3
    radius_mm: float
    material: MeshIllustrationMaterial


AnalyticPrimitiveA0: TypeAlias = AnalyticExtrusionA0 | AnalyticCylinderA0 | AnalyticSphereA0


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticDefinitionA0:
    id: str
    primitives: tuple[AnalyticPrimitiveA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticOccurrenceA0:
    id: str
    definition_id: str
    # Omitted means identity. Column-major affine transform; translations are millimeters.
    transform: IllustrationMatrix4x4 | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticSceneA0:
    definitions: tuple[AnalyticDefinitionA0, ...]
    occurrences: tuple[AnalyticOccurrenceA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticIllustrationLimitsA0:
    max_reached_definitions: int | None = None
    max_reached_occurrences: int | None = None
    max_reached_primitives: int | None = None
    max_reached_rings: int | None = None
    max_reached_points: int | None = None
    max_generated_curve_samples: int | None = None
    max_definition_triangles: int | None = None
    max_topology_candidate_pairs: int | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticLoweringOptionsA0:
    linear_deflection_mm: float | None = None
    angular_deflection_rad: float | None = None
    limits: AnalyticIllustrationLimitsA0 | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticIllustrationSourceA0:
    kind: Literal["analytic"] = "analytic"
    scene: AnalyticSceneA0
    lowering: AnalyticLoweringOptionsA0 | None = None


ModelIllustrationSourceA0: TypeAlias = ModelAttachmentIllustrationSourceA0 | AnalyticIllustrationSourceA0


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationView:
    direction: IllustrationVector3
    up: IllustrationVector3
    mirror_x: bool | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationPrepareOptions:
    max_triangles: int | None = None
    weld_tolerance: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationLineworkOptionsA0:
    fast: FastHlrOptionsA0 | None = None
    # Physical outline width applied after prepared source bounds are known.
    outline_width_mm: float | None = None
    # Physical detail width applied after prepared source bounds are known.
    detail_width_mm: float | None = None


class MeshIllustrationShading(str, Enum):
    UNLIT = "unlit"
    FLAT = "flat"
    LAMBERT = "lambert"
    BANDED = "banded"
    TOON = "toon"


# Presence-preserving illustration style. Package defaults apply to absent fields.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationStyleA0:
    shading: MeshIllustrationShading | None = None
    ambient: float | None = None
    key_intensity: float | None = None
    light_direction: IllustrationVector3 | None = None
    bands: int | None = None
    source_colors: bool | None = None
    fallback_color: IllustrationVector3 | None = None
    background: str | None = None
    transparent_background: bool | None = None
    fuse_surfaces: bool | None = None
    layer_coplanar_materials: bool | None = None
    show_hlr_outline: bool | None = None
    show_hlr_detail: bool | None = None
    show_outlines: bool | None = None
    show_creases: bool | None = None
    crease_angle_degrees: float | None = None
    outline_color: str | None = None
    crease_color: str | None = None
    outline_width: float | None = None
    crease_width: float | None = None
    double_sided: bool | None = None
    rim_amount: float | None = None


# Work limits a caller may set; omitted, the illustration's work is not limited.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationWorkLimitsA0:
    # Maximum candidate comparisons in each Fast linework and illustration visibility stage.
    max_visibility_candidate_pairs: int | None = None
    # Maximum drawing commands of the illustration and its Fast linework.
    max_drawing_commands: int | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryRequestA0:
    schema: Literal["geometry.model_illustration_geometry.request.a0"] = (
        "geometry.model_illustration_geometry.request.a0"
    )
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsA0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationSvgOptions:
    coordinate_span: int | None = None
    title: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationRequestA0:
    schema: Literal["geometry.model_illustration.request.a0"] = "geometry.model_illustration.request.a0"
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsA0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None


# Reuses bounded mesh_collection and optional matching visible HLR attachments.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryRequestA0:
    schema: Literal["geometry.mesh_illustration_geometry.request.a0"] = "geometry.mesh_illustration_geometry.request.a0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None


# Native one-shot illustration settings. Meshes arrive in the required mesh_collection attachment governed by geometry.mesh_collection.a0. Reuses existing illustration A0 options and result; does not compute HLR. Optional hlr_projection attachment is geometry.hlr_projection.result.a0: exactly one matching view, millimeters, polyline outline/detail only. Supply visibility-filtered HLR from the same model, placement and transform as the meshes. The renderer mirrors and composes detail then outline over surfaces according to show_hlr_detail/show_hlr_outline; it does not infer visibility from arbitrary supplied segments. Maximum 1,000,000 segments.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationRequestA0:
    schema: Literal["geometry.mesh_illustration.request.a0"] = "geometry.mesh_illustration.request.a0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None


# Stateless STEP tessellation; component placement is retained in either root mode.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelTessellationRequestA0:
    schema: Literal["geometry.model_tessellation.request.a0"] = "geometry.model_tessellation.request.a0"
    linear_deflection_mm: float | None = None
    angular_deflection_rad: float | None = None
    root_placement: ModelRootPlacement | None = None
    max_triangles: int | None = None
    # Return usable faces with warnings when completed meshing has local face failures.
    allow_partial: bool | None = None


# Canonical model source format. Compatibility readers may additionally accept STEP.
class ModelFormat(str, Enum):
    STEP = "step"


# Row-major affine 4x4 matrix. Semantic validation requires final row [0,0,0,1].
Matrix4x4: TypeAlias = tuple[
    float, float, float, float, float, float, float, float, float, float, float, float, float, float, float, float
]


# Presence-preserving patch applied over focused C++ defaults.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelBoundsOptionsA0:
    # Absent preserves the inherited value; canonical default intent is step.
    format: ModelFormat | None = None
    # Absent preserves the inherited transform; canonical default intent is identity.
    model_transform: Matrix4x4 | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyOpenRequestA0:
    schema: Literal["geometry.step_topology.open.request.a0"] = "geometry.step_topology.open.request.a0"


@dataclass(frozen=True, slots=True, kw_only=True)
class SessionReference:
    session_handle: str
    generation: int


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyCloseRequestA0:
    schema: Literal["geometry.step_topology.close.request.a0"] = "geometry.step_topology.close.request.a0"
    session: SessionReference


@dataclass(frozen=True, slots=True, kw_only=True)
class PageRequest:
    cursor: str | None = None
    limit: int


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyInspectRequestA0:
    schema: Literal["geometry.step_topology.inspect.request.a0"] = "geometry.step_topology.inspect.request.a0"
    session: SessionReference
    page: PageRequest
    include_source_entity_evidence: bool
    include_diagnostics: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class TessellationOptions:
    linear_deflection_mm: float
    angular_deflection_rad: float
    relative: bool
    parallel: bool
    source_to_render: tuple[float, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyRenderRequestA0:
    schema: Literal["geometry.step_topology.render.request.a0"] = "geometry.step_topology.render.request.a0"
    session: SessionReference
    tessellation: TessellationOptions


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyResolveHitRequestA0:
    schema: Literal["geometry.step_topology.resolve_hit.request.a0"] = "geometry.step_topology.resolve_hit.request.a0"
    session: SessionReference
    artifact_handle: str
    content_sha256: str
    instance_index: int
    primitive_index: int
    primitive_triangle_index: int
    occurrence_handle: str
    body_handle: str
    face_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class CreateLogicalGroupCommand:
    kind: Literal["create"] = "create"
    authored_id: str
    name: str
    member_handles: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RenameLogicalGroupCommand:
    kind: Literal["rename"] = "rename"
    authored_id: str
    expected_revision: int
    name: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ReplaceLogicalGroupMembersCommand:
    kind: Literal["replace_members"] = "replace_members"
    authored_id: str
    expected_revision: int
    member_handles: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class EraseLogicalGroupCommand:
    kind: Literal["erase"] = "erase"
    authored_id: str
    expected_revision: int


LogicalGroupCommand: TypeAlias = (
    CreateLogicalGroupCommand | RenameLogicalGroupCommand | ReplaceLogicalGroupMembersCommand | EraseLogicalGroupCommand
)


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyLogicalGroupsRequestA0:
    schema: Literal["geometry.step_topology.apply_logical_groups.request.a0"] = (
        "geometry.step_topology.apply_logical_groups.request.a0"
    )
    session: SessionReference
    commands: tuple[LogicalGroupCommand, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class DocumentProbeTarget:
    kind: Literal["document"] = "document"


@dataclass(frozen=True, slots=True, kw_only=True)
class DefinitionProbeTarget:
    kind: Literal["definition"] = "definition"
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class RootOccurrenceProbeTarget:
    kind: Literal["root_occurrence"] = "root_occurrence"
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ComponentOccurrenceProbeTarget:
    kind: Literal["occurrence"] = "occurrence"
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class BodyProbeTarget:
    kind: Literal["body"] = "body"
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class FaceProbeTarget:
    kind: Literal["face"] = "face"
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class LogicalGroupProbeTarget:
    kind: Literal["logical_group"] = "logical_group"
    group_authored_id: str


MetadataProbeTarget: TypeAlias = (
    DocumentProbeTarget
    | DefinitionProbeTarget
    | RootOccurrenceProbeTarget
    | ComponentOccurrenceProbeTarget
    | BodyProbeTarget
    | FaceProbeTarget
    | LogicalGroupProbeTarget
)


@dataclass(frozen=True, slots=True, kw_only=True)
class AttachMetadataProbeCommand:
    kind: Literal["attach"] = "attach"
    authored_id: str
    target: MetadataProbeTarget
    key: str
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ReplaceMetadataProbeCommand:
    kind: Literal["replace"] = "replace"
    authored_id: str
    expected_revision: int
    target: MetadataProbeTarget
    key: str
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class EraseMetadataProbeCommand:
    kind: Literal["erase"] = "erase"
    authored_id: str
    expected_revision: int


MetadataProbeCommand: TypeAlias = AttachMetadataProbeCommand | ReplaceMetadataProbeCommand | EraseMetadataProbeCommand


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyMetadataProbesRequestA0:
    schema: Literal["geometry.step_topology.apply_metadata_probes.request.a0"] = (
        "geometry.step_topology.apply_metadata_probes.request.a0"
    )
    session: SessionReference
    commands: tuple[MetadataProbeCommand, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyCheckpointEditJournalRequestA0:
    schema: Literal["geometry.step_topology.checkpoint_edit_journal.request.a0"] = (
        "geometry.step_topology.checkpoint_edit_journal.request.a0"
    )
    session: SessionReference


class HierarchySourceKind(str, Enum):
    DEFINITION = "definition"
    BODY = "body"


@dataclass(frozen=True, slots=True, kw_only=True)
class CreateHierarchyProductCommand:
    kind: Literal["create_product"] = "create_product"
    authored_id: str
    name: str
    source_kind: HierarchySourceKind
    source_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class CreateHierarchyAssemblyCommand:
    kind: Literal["create_assembly"] = "create_assembly"
    authored_id: str
    name: str


@dataclass(frozen=True, slots=True, kw_only=True)
class CreateHierarchyOccurrenceCommand:
    kind: Literal["create_occurrence"] = "create_occurrence"
    authored_id: str
    child_authored_id: str
    parent_assembly_authored_id: str
    transform: tuple[float, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ReparentHierarchyOccurrenceCommand:
    kind: Literal["reparent_occurrence"] = "reparent_occurrence"
    authored_id: str
    expected_revision: int
    parent_assembly_authored_id: str
    transform: tuple[float, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RenameHierarchyNodeCommand:
    kind: Literal["rename_node"] = "rename_node"
    authored_id: str
    expected_revision: int
    name: str


@dataclass(frozen=True, slots=True, kw_only=True)
class EraseHierarchyOccurrenceCommand:
    kind: Literal["erase_occurrence"] = "erase_occurrence"
    authored_id: str
    expected_revision: int


@dataclass(frozen=True, slots=True, kw_only=True)
class EraseHierarchyNodeCommand:
    kind: Literal["erase_node"] = "erase_node"
    authored_id: str
    expected_revision: int


HierarchyCommand: TypeAlias = (
    CreateHierarchyProductCommand
    | CreateHierarchyAssemblyCommand
    | CreateHierarchyOccurrenceCommand
    | ReparentHierarchyOccurrenceCommand
    | RenameHierarchyNodeCommand
    | EraseHierarchyOccurrenceCommand
    | EraseHierarchyNodeCommand
)


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyHierarchyRequestA0:
    schema: Literal["geometry.step_topology.apply_hierarchy.request.a0"] = (
        "geometry.step_topology.apply_hierarchy.request.a0"
    )
    session: SessionReference
    expected_hierarchy_revision: int
    commands: tuple[HierarchyCommand, ...]


class SaveCarrier(str, Enum):
    XBF = "xbf"
    XML_XCAF = "xml_xcaf"
    STEP_AP242 = "step_ap242"
    JSON_SIDECAR = "json_sidecar"


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologySaveRequestA0:
    schema: Literal["geometry.step_topology.save.request.a0"] = "geometry.step_topology.save.request.a0"
    session: SessionReference
    carrier: SaveCarrier
    include_diagnostics: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class SourceDescriptor:
    format: Literal["step"] = "step"
    sha256: str
    bytes: int
    normalized_length_unit: Literal["millimeter"] = "millimeter"


@dataclass(frozen=True, slots=True, kw_only=True)
class XbfPersistenceArtifact:
    carrier: Literal["xbf"] = "xbf"
    name: Literal["state_artifact"] = "state_artifact"
    media_type: Literal["application/vnd.opencascade.xbf"] = "application/vnd.opencascade.xbf"
    format: Literal["ocaf-xbf-version-12"] = "ocaf-xbf-version-12"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class XmlXcafPersistenceArtifact:
    carrier: Literal["xml_xcaf"] = "xml_xcaf"
    name: Literal["state_artifact"] = "state_artifact"
    media_type: Literal["application/vnd.opencascade.xml-xcaf"] = "application/vnd.opencascade.xml-xcaf"
    format: Literal["ocaf-xml-xcaf-version-12"] = "ocaf-xml-xcaf-version-12"
    bytes: int
    sha256: str


# New AP242 producers use model_step. The legacy application_step token remains decodable in saved descriptors.
class StepAp242MediaType(str, Enum):
    MODEL_STEP = "model/step"
    APPLICATION_STEP = "application/step"


# New AP242 descriptors use model/step; legacy bare application/step remains readable. This candidate does not imply executable save support.
@dataclass(frozen=True, slots=True, kw_only=True)
class StepAp242PersistenceArtifact:
    carrier: Literal["step_ap242"] = "step_ap242"
    name: Literal["state_artifact"] = "state_artifact"
    media_type: StepAp242MediaType
    format: Literal["ap242-managed-model-based-3d-engineering"] = "ap242-managed-model-based-3d-engineering"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class JsonSidecarPersistenceArtifact:
    carrier: Literal["json_sidecar"] = "json_sidecar"
    name: Literal["state_artifact"] = "state_artifact"
    media_type: Literal["application/vnd.wavenumber.geometer.step-topology-sidecar+json"] = (
        "application/vnd.wavenumber.geometer.step-topology-sidecar+json"
    )
    format: Literal["geometer.step_topology_sidecar.a0"] = "geometer.step_topology_sidecar.a0"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class EditJournalPersistenceArtifact:
    carrier: Literal["edit_journal"] = "edit_journal"
    name: Literal["state_artifact"] = "state_artifact"
    media_type: Literal["application/vnd.wavenumber.geometer.step-topology-edit-journal"] = (
        "application/vnd.wavenumber.geometer.step-topology-edit-journal"
    )
    format: Literal["geometer.step_topology_edit_journal.a0"] = "geometer.step_topology_edit_journal.a0"
    bytes: int
    sha256: str


RestoreStateArtifact: TypeAlias = (
    XbfPersistenceArtifact
    | XmlXcafPersistenceArtifact
    | StepAp242PersistenceArtifact
    | JsonSidecarPersistenceArtifact
    | EditJournalPersistenceArtifact
)


@dataclass(frozen=True, slots=True, kw_only=True)
class EditJournalReplayPreconditions:
    source_sha256: str
    source_brep_sha256: str
    target_inventory_sha256: str
    occt_version: str
    transaction_count: int


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyRestoreRequestA0:
    schema: Literal["geometry.step_topology.restore.request.a0"] = "geometry.step_topology.restore.request.a0"
    source: SourceDescriptor
    state_artifact: RestoreStateArtifact
    replay_preconditions: EditJournalReplayPreconditions | None = None
    include_diagnostics: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryProvenance:
    source_artifact_sha256: str
    candidate_artifact_sha256: str
    source_occt_version: str
    candidate_occt_version: str
    source_driver: str
    candidate_driver: str
    source_writer_settings: str
    candidate_writer_settings: str
    command_provenance: str
    measured_wall_time_milliseconds: float


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryTolerances:
    length_mm: float
    area_mm2: float
    volume_mm3: float


class LogicalGroupMemberKind(str, Enum):
    BODY = "body"
    FACE = "face"


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryFingerprint:
    normalized_length_unit: Literal["millimeter"] = "millimeter"
    coordinate_frame: str
    occurrence_context: str
    geometry_kind: str
    area_mm2: float
    volume_mm3: float
    centroid_mm: tuple[float, ...]
    bounds_mm: tuple[float, ...]
    adjacency_sha256: str


class RecoveryLineage(str, Enum):
    NONE = "none"
    SPLIT_FROM_SOURCE = "split_from_source"
    MERGED_FROM_SOURCES = "merged_from_sources"


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryCandidate:
    target_handle: str
    kind: LogicalGroupMemberKind
    authored_target_id: str | None = None
    topology_link_verified: bool
    carrier_locator: str
    carrier_locator_validated: bool
    carrier_record: str
    lineage: RecoveryLineage
    fingerprint: RecoveryFingerprint | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryMemberRequest:
    member_record_id: str
    kind: LogicalGroupMemberKind
    authored_target_id: str
    carrier_locator: str
    source_fingerprint: RecoveryFingerprint | None = None
    candidates: tuple[RecoveryCandidate, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryGroupRequest:
    group_authored_id: str
    provenance: RecoveryProvenance
    tolerances: RecoveryTolerances
    members: tuple[RecoveryMemberRequest, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyAnalyzeRecoveryRequestA0:
    schema: Literal["geometry.step_topology.analyze_recovery.request.a0"] = (
        "geometry.step_topology.analyze_recovery.request.a0"
    )
    groups: tuple[RecoveryGroupRequest, ...]


# Structurally representable request payloads for executable IPC A0. A variant is callable only when the negotiated runtime catalog advertises its operation; structural presence does not imply runtime availability.
IpcRequestValueA0: TypeAlias = (
    ModelIllustrationGeometryRequestA0
    | ModelIllustrationRequestA0
    | MeshIllustrationGeometryRequestA0
    | MeshIllustrationRequestA0
    | ModelTessellationRequestA0
    | ModelBoundsOptionsA0
    | HlrProjectionOptionsA0
    | PackedAttachmentProjectionA0
    | StepTopologyOpenRequestA0
    | StepTopologyCloseRequestA0
    | StepTopologyInspectRequestA0
    | StepTopologyRenderRequestA0
    | StepTopologyResolveHitRequestA0
    | StepTopologyApplyLogicalGroupsRequestA0
    | StepTopologyApplyMetadataProbesRequestA0
    | StepTopologyCheckpointEditJournalRequestA0
    | StepTopologyApplyHierarchyRequestA0
    | StepTopologySaveRequestA0
    | StepTopologyRestoreRequestA0
    | StepTopologyAnalyzeRecoveryRequestA0
)


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcRequestA0:
    operation: str
    request: IpcRequestValueA0


# Final acknowledgment after every accepted request is terminal and flushed.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcShutdownAckA0:
    status: Literal["complete"] = "complete"
    active_request_completed: bool
    rejected_queued_request_count: int


# Server handshake selecting executable IPC A0 and its effective limits.
@dataclass(frozen=True, slots=True, kw_only=True)
class IpcWelcomeA0:
    release_version: str
    c_abi_generation: int
    ipc: Literal["a0"] = "a0"
    catalog_sha256: str
    operation_catalog: IpcOperationCatalogA0
    limits: IpcEffectiveLimitsA0
    capabilities: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryRequestB0:
    schema: Literal["geometry.model_illustration_geometry.request.b0"] = (
        "geometry.model_illustration_geometry.request.b0"
    )
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsA0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None
    clipping: IllustrationClipping | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationRequestB0:
    schema: Literal["geometry.model_illustration.request.b0"] = "geometry.model_illustration.request.b0"
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsA0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None
    clipping: IllustrationClipping | None = None


# Attachment-backed B0 geometry request.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryRequestB0:
    schema: Literal["geometry.mesh_illustration_geometry.request.b0"] = "geometry.mesh_illustration_geometry.request.b0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    clipping: IllustrationClipping | None = None


# Attachment-backed B0 mesh illustration request.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationRequestB0:
    schema: Literal["geometry.mesh_illustration.request.b0"] = "geometry.mesh_illustration.request.b0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    clipping: IllustrationClipping | None = None


# Fast-only HLR request over the governed colored mesh collection.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshHlrProjectionRequestB0:
    schema: Literal["geometry.mesh_hlr_projection.request.b0"] = "geometry.mesh_hlr_projection.request.b0"
    views: tuple[HlrViewSpec, ...] | None = None
    output_outline: bool | None = None
    output_detail: bool | None = None
    output_bbox: bool | None = None
    model_transform: HlrMatrix4x4 | None = None
    round_digits: int | None = None
    fast: FastHlrOptionsA0 | None = None
    clipping: IllustrationClipping | None = None


IpcRequestValueB0: TypeAlias = (
    ModelIllustrationGeometryRequestB0
    | ModelIllustrationRequestB0
    | MeshIllustrationGeometryRequestB0
    | MeshIllustrationRequestB0
    | MeshHlrProjectionRequestB0
)


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcRequestB0:
    operation: str
    request: IpcRequestValueB0


# Linework approximation mode for C0 illustration and HLR operations.
class IllustrationLineModeC0(str, Enum):
    LINES = "lines"
    ARCS = "arcs"
    CURVES = "curves"


# Linework options for C0 model illustration, defaulting to arc-fitted chained paths.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationLineworkOptionsC0:
    fast: FastHlrOptionsA0 | None = None
    # Physical outline width applied after prepared source bounds are known.
    outline_width_mm: float | None = None
    # Physical detail width applied after prepared source bounds are known.
    detail_width_mm: float | None = None
    # Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans.
    line_mode: IllustrationLineModeC0 | None = None
    # Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um).
    arc_tolerance_mm: float | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryRequestC0:
    schema: Literal["geometry.model_illustration_geometry.request.c0"] = (
        "geometry.model_illustration_geometry.request.c0"
    )
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsC0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None
    clipping: IllustrationClipping | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationRequestC0:
    schema: Literal["geometry.model_illustration.request.c0"] = "geometry.model_illustration.request.c0"
    source: ModelIllustrationSourceA0
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    linework: ModelIllustrationLineworkOptionsC0 | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    work_limits: ModelIllustrationWorkLimitsA0 | None = None
    clipping: IllustrationClipping | None = None


# Optional polyline-chaining and curve-fitting controls.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationCurveOptionsC0:
    # Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans.
    line_mode: IllustrationLineModeC0 | None = None
    # Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um).
    arc_tolerance_mm: float | None = None


# Attachment-backed C0 geometry request.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryRequestC0:
    schema: Literal["geometry.mesh_illustration_geometry.request.c0"] = "geometry.mesh_illustration_geometry.request.c0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    clipping: IllustrationClipping | None = None
    curves: IllustrationCurveOptionsC0 | None = None


# Attachment-backed C0 mesh illustration request.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationRequestC0:
    schema: Literal["geometry.mesh_illustration.request.c0"] = "geometry.mesh_illustration.request.c0"
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    clipping: IllustrationClipping | None = None
    curves: IllustrationCurveOptionsC0 | None = None


# Fast HLR request over a colored mesh collection with clipping and default circular-arc fitting.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshHlrProjectionRequestC0:
    schema: Literal["geometry.mesh_hlr_projection.request.c0"] = "geometry.mesh_hlr_projection.request.c0"
    views: tuple[HlrViewSpec, ...] | None = None
    output_outline: bool | None = None
    output_detail: bool | None = None
    output_bbox: bool | None = None
    model_transform: HlrMatrix4x4 | None = None
    round_digits: int | None = None
    fast: FastHlrOptionsA0 | None = None
    clipping: IllustrationClipping | None = None
    curves: IllustrationCurveOptionsC0 | None = None


# STEP HLR projection request emitting arc-fitted outline and detail geometry by default.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelHlrProjectionRequestC0:
    schema: Literal["geometry.model_hlr_projection.request.c0"] = "geometry.model_hlr_projection.request.c0"
    views: tuple[HlrViewSpec, ...] | None = None
    output_outline: bool | None = None
    output_detail: bool | None = None
    output_bbox: bool | None = None
    model_transform: HlrMatrix4x4 | None = None
    strip_root_placement: bool | None = None
    round_digits: int | None = None
    projection_algorithm: HlrProjectionAlgorithm | None = None
    mesh_linear_deflection: float | None = None
    mesh_angular_deflection: float | None = None
    mesh_relative: bool | None = None
    mesh_deflection_mode: HlrMeshDeflectionMode | None = None
    mesh_deflection_coefficient: float | None = None
    outline_algorithm: HlrOutlineAlgorithm | None = None
    fast: FastHlrOptionsA0 | None = None
    curves: IllustrationCurveOptionsC0 | None = None


IpcRequestValueC0: TypeAlias = (
    ModelIllustrationGeometryRequestC0
    | ModelIllustrationRequestC0
    | MeshIllustrationGeometryRequestC0
    | MeshIllustrationRequestC0
    | MeshHlrProjectionRequestC0
    | ModelHlrProjectionRequestC0
)


@dataclass(frozen=True, slots=True, kw_only=True)
class IpcRequestC0:
    operation: str
    request: IpcRequestValueC0


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshCollectionHlrSource:
    kind: Literal["mesh_collection"] = "mesh_collection"
    hash: str


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionResultB0:
    schema: Literal["geometry.hlr_projection.result.b0"] = "geometry.hlr_projection.result.b0"
    units: Literal["mm"] = "mm"
    empty: bool
    source: MeshCollectionHlrSource
    views: tuple[HlrProjectedView, ...]
    timings: HlrProjectionTimings
    fragment: FragmentMetadata


IllustrationPoint2: TypeAlias = tuple[float, float]


# Straight segment connecting consecutive points of a path or ring.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationPathSegmentLineC0:
    kind: Literal["line"] = "line"


# Directed traversal in the +Y-up projected view plane.
class IllustrationArcDirectionC0(str, Enum):
    CW = "cw"
    CCW = "ccw"


# Endpoint/radius-authored circular arc connecting consecutive points of a path or ring.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationPathSegmentCircularArcByRadiusC0:
    kind: Literal["circular_arc_by_radius"] = "circular_arc_by_radius"
    radius: float
    direction: IllustrationArcDirectionC0
    major_arc: bool


# Quadratic (1 control point) or cubic (2 control points) Bezier segment aligned with GeomPathSegmentBezier.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationPathSegmentBezierC0:
    kind: Literal["bezier"] = "bezier"
    control_points: tuple[IllustrationPoint2, ...]


# Segment union aligned with canonical GeomPathSegment2D in projected millimeters.
IllustrationPathSegmentC0: TypeAlias = (
    IllustrationPathSegmentLineC0 | IllustrationPathSegmentCircularArcByRadiusC0 | IllustrationPathSegmentBezierC0
)


# Chained open or closed projected path aligned with GeomPath2D in projected millimeters.
@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectedPathC0:
    points: tuple[IllustrationPoint2, ...]
    segs: tuple[IllustrationPathSegmentC0, ...]


# Flat quadratic or cubic Bezier curve expressed in the view-plane XY frame.
@dataclass(frozen=True, slots=True, kw_only=True)
class ProjectedBezierC0:
    start: IllustrationPoint2
    control_points: tuple[IllustrationPoint2, ...]
    end: IllustrationPoint2


# Projected geometry carrying flat segments/arcs/beziers, chained open/closed paths, and bounds.
@dataclass(frozen=True, slots=True, kw_only=True)
class ProjectedGeometryC0:
    segments: tuple[ProjectedSegment, ...]
    arcs: tuple[ProjectedArc, ...]
    beziers: tuple[ProjectedBezierC0, ...]
    paths: tuple[HlrProjectedPathC0, ...]
    # Omitted when this output layer is empty.
    bounds: ProjectionBounds | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionModesC0:
    outline: ProjectedGeometryC0
    detail: ProjectedGeometryC0
    bbox: ProjectedGeometryC0


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectedViewC0:
    id: str
    direction: HlrVector3
    up: HlrVector3
    modes: HlrProjectionModesC0


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshCollectionHlrSourceC0:
    kind: Literal["mesh_collection"] = "mesh_collection"
    hash: str


@dataclass(frozen=True, slots=True, kw_only=True)
class HlrProjectionResultC0:
    schema: Literal["geometry.hlr_projection.result.c0"] = "geometry.hlr_projection.result.c0"
    units: Literal["mm"] = "mm"
    empty: bool
    source: MeshCollectionHlrSourceC0
    views: tuple[HlrProjectedViewC0, ...]
    timings: HlrProjectionTimings
    fragment: FragmentMetadata


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationMesh:
    id: str
    positions: tuple[float, ...]
    normals: tuple[float, ...] | None = None
    indices: tuple[int, ...] | None = None
    matrix: IllustrationMatrix4x4 | None = None
    materials: tuple[MeshIllustrationMaterial, ...]
    triangle_material_indices: tuple[int, ...] | None = None
    double_sided: bool | None = None


# Serializable one-shot illustration input; reusable prepared scenes are opaque package objects.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationInputA0:
    schema: Literal["geometry.mesh_illustration.input.a0"] = "geometry.mesh_illustration.input.a0"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationRenderStats:
    triangles: int
    surface_draws: int
    layered_surfaces: int
    outlines: int
    details: int
    creases: int
    commands: int


# One-shot SVG result. Canvas rendering returns through the direct package API.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationResultA0:
    schema: Literal["geometry.mesh_illustration.result.a0"] = "geometry.mesh_illustration.result.a0"
    svg: str
    stats: MeshIllustrationRenderStats
    warnings: tuple[str, ...]


# Serializable direct-value B0 illustration input.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationInputB0:
    schema: Literal["geometry.mesh_illustration.input.b0"] = "geometry.mesh_illustration.input.b0"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    clipping: IllustrationClipping | None = None


# B0 SVG illustration result with explicit fragment emptiness and identity.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationResultB0:
    schema: Literal["geometry.mesh_illustration.result.b0"] = "geometry.mesh_illustration.result.b0"
    empty: bool
    svg: str
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


# Serializable direct-value C0 illustration input.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationInputC0:
    schema: Literal["geometry.mesh_illustration.input.c0"] = "geometry.mesh_illustration.input.c0"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    svg: MeshIllustrationSvgOptions | None = None
    clipping: IllustrationClipping | None = None
    curves: IllustrationCurveOptionsC0 | None = None


# C0 SVG illustration result with arc-fitted paths by default and explicit fragment identity.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationResultC0:
    schema: Literal["geometry.mesh_illustration.result.c0"] = "geometry.mesh_illustration.result.c0"
    empty: bool
    svg: str
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryAttachment:
    attachment: Literal["illustration_geometry"] = "illustration_geometry"
    schema: Literal["geometry.mesh_illustration.geometry.a0"] = "geometry.mesh_illustration.geometry.a0"
    byte_length: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryBounds:
    min: IllustrationPoint2
    max: IllustrationPoint2


# Implicitly closed ring. All rings of one layer form one even-odd filled path.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationRing:
    points: tuple[IllustrationPoint2, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryLayer:
    rings: tuple[IllustrationRing, ...]
    # Sanitized CSS color. Color alpha and numeric layer opacity multiply.
    fill: str
    opacity: float


# Draw after all surfaces, in array order. Width is in projected millimeters.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryLine:
    start: IllustrationPoint2
    end: IllustrationPoint2
    color: str
    width: float


# Target-independent paint semantics; SVG fitting/quantization stays in its adapter.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryPresentation:
    fill_rule: Literal["evenodd"] = "evenodd"
    line_cap: Literal["round"] = "round"
    line_join: Literal["round"] = "round"
    background: str
    transparent_background: bool
    # Same-fill seam stroke before target rounding/minimum-pixel rules.
    seam_width: float
    # Existing SVG viewport padding in projected millimeters.
    padding: float


class IllustrationSurfaceKind(str, Enum):
    TRIANGLE = "triangle"
    FUSED = "fused"
    LAYERED = "layered"


# Array order is paint order, including ordered underpaint/inlay layers.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometrySurface:
    kind: IllustrationSurfaceKind
    layers: tuple[IllustrationGeometryLayer, ...]


# Shaded, fused drawing geometry; no SVG/XML/path strings and no original 3D mesh. Coordinates use X=dot(world,right) with mirror_x applied and Y=dot(world,up). right/up are the orthonormal basis derived from view. Origin is world origin. Bounds include valid triangles before culling, exclude supplied HLR, and are [-1,-1]..[1,1] when all triangles skip. Arrays establish painter order: surfaces/layers, then diagnostic raw lines, then HLR detail, then HLR outline. Global limits: 2,000,000 layers and rings, 6,000,000 ring points, 1,000,000 lines. stats.commands counts logical draws, not SVG elements after line chaining.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryA0:
    schema: Literal["geometry.mesh_illustration.geometry.a0"] = "geometry.mesh_illustration.geometry.a0"
    length_unit: Literal["millimeter"] = "millimeter"
    view: MeshIllustrationView
    bounds: IllustrationGeometryBounds
    surfaces: tuple[IllustrationGeometrySurface, ...]
    lines: tuple[IllustrationGeometryLine, ...]
    presentation: IllustrationGeometryPresentation
    stats: MeshIllustrationRenderStats
    warnings: tuple[str, ...]


# Direct value input. Mesh coordinates and matrix translations must be millimeters.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryInputA0:
    schema: Literal["geometry.mesh_illustration_geometry.input.a0"] = "geometry.mesh_illustration_geometry.input.a0"
    length_unit: Literal["millimeter"] = "millimeter"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None


# Small transport result; statistics/warnings must match the geometry attachment.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryResultA0:
    schema: Literal["geometry.mesh_illustration_geometry.result.a0"] = "geometry.mesh_illustration_geometry.result.a0"
    geometry: IllustrationGeometryAttachment
    stats: MeshIllustrationRenderStats
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryAttachmentB0:
    attachment: Literal["illustration_geometry"] = "illustration_geometry"
    schema: Literal["geometry.mesh_illustration.geometry.b0"] = "geometry.mesh_illustration.geometry.b0"
    byte_length: int
    sha256: str


# Renderer-neutral B0 geometry with optional bounds for an empty fragment.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryB0:
    schema: Literal["geometry.mesh_illustration.geometry.b0"] = "geometry.mesh_illustration.geometry.b0"
    length_unit: Literal["millimeter"] = "millimeter"
    empty: bool
    view: MeshIllustrationView
    bounds: IllustrationGeometryBounds | None = None
    surfaces: tuple[IllustrationGeometrySurface, ...]
    lines: tuple[IllustrationGeometryLine, ...]
    presentation: IllustrationGeometryPresentation
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


# Direct-value B0 geometry input.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryInputB0:
    schema: Literal["geometry.mesh_illustration_geometry.input.b0"] = "geometry.mesh_illustration_geometry.input.b0"
    length_unit: Literal["millimeter"] = "millimeter"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    clipping: IllustrationClipping | None = None


# B0 metadata for the renderer-neutral geometry attachment.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryResultB0:
    schema: Literal["geometry.mesh_illustration_geometry.result.b0"] = "geometry.mesh_illustration_geometry.result.b0"
    empty: bool
    geometry: IllustrationGeometryAttachmentB0
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryAttachmentC0:
    attachment: Literal["illustration_geometry"] = "illustration_geometry"
    schema: Literal["geometry.mesh_illustration.geometry.c0"] = "geometry.mesh_illustration.geometry.c0"
    byte_length: int
    sha256: str


# Closed ring in projected millimeters. When segs is omitted, every edge i -> (i+1)%n is a straight line.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationRingC0:
    points: tuple[IllustrationPoint2, ...]
    segs: tuple[IllustrationPathSegmentC0, ...] | None = None


# Filled planar region with CCW outer ring and optional CW hole rings.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationRegionC0:
    outer: IllustrationRingC0
    holes: tuple[IllustrationRingC0, ...] | None = None


# One painted layer within a surface, carrying resolved outer/hole regions.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryLayerC0:
    regions: tuple[IllustrationRegionC0, ...]
    # Sanitized CSS color. Color alpha and numeric layer opacity multiply.
    fill: str
    opacity: float


# Chained open or closed path drawn after all surfaces, in array order. Aligned with GeomPath2D: points.length == segs.length + 1 (closed loops repeat start at end).
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometryPathC0:
    points: tuple[IllustrationPoint2, ...]
    segs: tuple[IllustrationPathSegmentC0, ...]
    color: str
    width: float


# Array order is paint order, including ordered underpaint/inlay layers.
@dataclass(frozen=True, slots=True, kw_only=True)
class IllustrationGeometrySurfaceC0:
    kind: IllustrationSurfaceKind
    layers: tuple[IllustrationGeometryLayerC0, ...]


# Renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryC0:
    schema: Literal["geometry.mesh_illustration.geometry.c0"] = "geometry.mesh_illustration.geometry.c0"
    length_unit: Literal["millimeter"] = "millimeter"
    empty: bool
    view: MeshIllustrationView
    bounds: IllustrationGeometryBounds | None = None
    surfaces: tuple[IllustrationGeometrySurfaceC0, ...]
    paths: tuple[IllustrationGeometryPathC0, ...]
    presentation: IllustrationGeometryPresentation
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


# Direct-value C0 geometry input.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryInputC0:
    schema: Literal["geometry.mesh_illustration_geometry.input.c0"] = "geometry.mesh_illustration_geometry.input.c0"
    length_unit: Literal["millimeter"] = "millimeter"
    meshes: tuple[MeshIllustrationMesh, ...]
    view: MeshIllustrationView
    prepare: MeshIllustrationPrepareOptions | None = None
    style: MeshIllustrationStyleA0 | None = None
    clipping: IllustrationClipping | None = None
    curves: IllustrationCurveOptionsC0 | None = None


# C0 metadata for the renderer-neutral geometry attachment.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshIllustrationGeometryResultC0:
    schema: Literal["geometry.mesh_illustration_geometry.result.c0"] = "geometry.mesh_illustration_geometry.result.c0"
    empty: bool
    geometry: IllustrationGeometryAttachmentC0
    stats: MeshIllustrationRenderStats
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


# Source identity included in a successful model-bounds result.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelBoundsSource:
    format: ModelFormat
    hash: str


# Exactly three finite millimeter coordinates.
Vector3: TypeAlias = tuple[float, float, float]


# Axis-aligned bounds in millimeters.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelBoundsValues:
    min: Vector3
    max: Vector3
    size: Vector3
    center: Vector3


# Nondeterministic timings excluded only by explicit conformance projection.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelBoundsTimings:
    model_read_ms: float
    bounds_ms: float


# Successful model-bounds result matching the compatible public JSON shape.
@dataclass(frozen=True, slots=True, kw_only=True)
class ModelBoundsResultA0:
    schema: Literal["geometry.model_bounds.a0"] = "geometry.model_bounds.a0"
    units: Literal["mm"] = "mm"
    source: ModelBoundsSource
    bounds: ModelBoundsValues
    timings: ModelBoundsTimings


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelHlrProjectionResultC0:
    schema: Literal["geometry.model_hlr_projection.result.c0"] = "geometry.model_hlr_projection.result.c0"
    units: Literal["mm"] = "mm"
    source: HlrProjectionSource
    views: tuple[HlrProjectedViewC0, ...]
    timings: HlrProjectionTimings


@dataclass(frozen=True, slots=True, kw_only=True)
class AnalyticSourceSummaryA0:
    kind: Literal["analytic"] = "analytic"
    definitions: int
    occurrences: int
    primitives: int
    triangles: int


# New producers emit model_step. The legacy application_step spelling remains decodable; output descriptors contain bare canonical tokens, never input parameters.
class ModelAttachmentMediaTypeA0(str, Enum):
    APPLICATION_STEP = "application/step"
    MODEL_STEP = "model/step"


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelAttachmentSourceSummaryA0:
    kind: Literal["model"] = "model"
    media_type: ModelAttachmentMediaTypeA0
    source_sha256: str
    meshes: int
    triangles: int


ModelIllustrationBounds3MmA0: TypeAlias = tuple[float, float, float, float, float, float]

ModelIllustrationSourceSummaryA0: TypeAlias = ModelAttachmentSourceSummaryA0 | AnalyticSourceSummaryA0


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationTimingsA0:
    # Model import+tessellation or analytic validation+lowering.
    source_preparation_ms: float
    linework_ms: float
    # Shading, ordering, fusion, and SVG construction when applicable.
    illustration_ms: float
    # Encoding a returned attachment, zero for the inline SVG operation.
    attachment_encoding_ms: float


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryResultA0:
    schema: Literal["geometry.model_illustration_geometry.result.a0"] = "geometry.model_illustration_geometry.result.a0"
    geometry: IllustrationGeometryAttachment
    # Prepared source bounds [min_x, min_y, min_z, max_x, max_y, max_z].
    bounds_mm: ModelIllustrationBounds3MmA0
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationResultA0:
    schema: Literal["geometry.model_illustration.result.a0"] = "geometry.model_illustration.result.a0"
    svg: str
    # Prepared source bounds [min_x, min_y, min_z, max_x, max_y, max_z].
    bounds_mm: ModelIllustrationBounds3MmA0
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryResultB0:
    schema: Literal["geometry.model_illustration_geometry.result.b0"] = "geometry.model_illustration_geometry.result.b0"
    empty: bool
    geometry: IllustrationGeometryAttachmentB0
    bounds_mm: ModelIllustrationBounds3MmA0 | None = None
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationResultB0:
    schema: Literal["geometry.model_illustration.result.b0"] = "geometry.model_illustration.result.b0"
    empty: bool
    svg: str
    bounds_mm: ModelIllustrationBounds3MmA0 | None = None
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationGeometryResultC0:
    schema: Literal["geometry.model_illustration_geometry.result.c0"] = "geometry.model_illustration_geometry.result.c0"
    empty: bool
    geometry: IllustrationGeometryAttachmentC0
    bounds_mm: ModelIllustrationBounds3MmA0 | None = None
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelIllustrationResultC0:
    schema: Literal["geometry.model_illustration.result.c0"] = "geometry.model_illustration.result.c0"
    empty: bool
    svg: str
    bounds_mm: ModelIllustrationBounds3MmA0 | None = None
    source: ModelIllustrationSourceSummaryA0
    stats: MeshIllustrationRenderStats
    timings: ModelIllustrationTimingsA0
    fragment: FragmentMetadata
    warnings: tuple[str, ...]


# Shared colored indexed meshes. Coordinates and matrix translations are millimeters.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshCollectionA0:
    schema: Literal["geometry.mesh_collection.a0"] = "geometry.mesh_collection.a0"
    length_unit: Literal["millimeter"] = "millimeter"
    meshes: tuple[MeshIllustrationMesh, ...]


# UTF-8 JSON attachment governed by geometry.mesh_collection.a0, not an opaque mesh format.
@dataclass(frozen=True, slots=True, kw_only=True)
class MeshCollectionAttachment:
    attachment: Literal["mesh_collection"] = "mesh_collection"
    schema: Literal["geometry.mesh_collection.a0"] = "geometry.mesh_collection.a0"
    byte_length: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelTessellationResultA0:
    schema: Literal["geometry.model_tessellation.result.a0"] = "geometry.model_tessellation.result.a0"
    mesh_collection: MeshCollectionAttachment
    source_sha256: str
    meshes: int
    triangles: int
    warnings: tuple[str, ...]


# A rejected or failed operation with governed diagnostics.
@dataclass(frozen=True, slots=True, kw_only=True)
class OperationFailureA0:
    operation: str
    ok: Literal[False] = False
    diagnostics: tuple[DiagnosticA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ToolDescriptor:
    name: Literal["geometer"] = "geometer"
    release_version: str
    occt_version: str


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyOpenResultA0:
    schema: Literal["geometry.step_topology.open.result.a0"] = "geometry.step_topology.open.result.a0"
    session: SessionReference
    source: SourceDescriptor
    tool: ToolDescriptor
    evicted_session_handles: tuple[str, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyCloseResultA0:
    schema: Literal["geometry.step_topology.close.result.a0"] = "geometry.step_topology.close.result.a0"
    session_handle: str
    closed: Literal[True] = True


@dataclass(frozen=True, slots=True, kw_only=True)
class InspectionCounts:
    definitions: int
    root_occurrences: int
    component_occurrences: int
    bodies: int
    shells: int
    faces: int
    memberships: int


@dataclass(frozen=True, slots=True, kw_only=True)
class SourceEntityEvidence:
    mapped: bool
    shape_result_round_trip: bool
    model_number: int | None = None
    entity_type: str | None = None
    mapping_method: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class DefinitionSummary:
    handle: str
    name: str
    assembly: bool
    body_count: int
    face_count: int
    source_entity: SourceEntityEvidence | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class RootOccurrenceSummary:
    kind: Literal["root"] = "root"
    handle: str
    definition_handle: str
    name: str
    transform: tuple[float, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class ComponentOccurrenceSummary:
    kind: Literal["component"] = "component"
    handle: str
    definition_handle: str
    parent_occurrence_handle: str
    depth: int
    name: str
    transform: tuple[float, ...]


OccurrenceSummary: TypeAlias = RootOccurrenceSummary | ComponentOccurrenceSummary


@dataclass(frozen=True, slots=True, kw_only=True)
class BodySummary:
    handle: str
    definition_handle: str
    topology_kind: str
    shell_count: int
    face_count: int
    bounds_mm: tuple[float, ...]
    volume_mm3: float
    source_entity: SourceEntityEvidence | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class ShellSummary:
    handle: str
    definition_handle: str
    body_count: int
    face_count: int
    source_entity: SourceEntityEvidence | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class FaceSummary:
    handle: str
    definition_handle: str
    body_count: int
    shell_count: int
    bounds_mm: tuple[float, ...]
    area_mm2: float
    centroid_mm: tuple[float, ...]
    source_entity: SourceEntityEvidence | None = None


class TopologyMembershipKind(str, Enum):
    BODY_SHELL = "body_shell"
    BODY_FACE = "body_face"
    SHELL_FACE = "shell_face"


@dataclass(frozen=True, slots=True, kw_only=True)
class TopologyMembership:
    kind: TopologyMembershipKind
    owner_handle: str
    member_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class TopologyPage:
    definitions: tuple[DefinitionSummary, ...]
    occurrences: tuple[OccurrenceSummary, ...]
    bodies: tuple[BodySummary, ...]
    shells: tuple[ShellSummary, ...]
    faces: tuple[FaceSummary, ...]
    memberships: tuple[TopologyMembership, ...]
    next_cursor: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class TopologyTableAttachmentDescriptor:
    name: Literal["topology_table"] = "topology_table"
    media_type: Literal["application/vnd.wavenumber.geometer.step-topology-table"] = (
        "application/vnd.wavenumber.geometer.step-topology-table"
    )
    format: Literal["wn.geometer.step-topology-table.a0"] = "wn.geometer.step-topology-table.a0"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyInspectResultA0:
    schema: Literal["geometry.step_topology.inspect.result.a0"] = "geometry.step_topology.inspect.result.a0"
    session: SessionReference
    counts: InspectionCounts
    page: TopologyPage
    compact_table: TopologyTableAttachmentDescriptor | None = None
    diagnostics: tuple[DiagnosticA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RenderCounts:
    meshes: int
    instances: int
    primitives: int
    geometry_triangles: int
    instanced_triangles: int


@dataclass(frozen=True, slots=True, kw_only=True)
class RenderArtifactDescriptor:
    artifact_handle: str
    content_sha256: str
    render_artifact_handle: str
    render_content_sha256: str
    binding_layout: Literal["node-primitive-a0"] = "node-primitive-a0"
    geometry_length_unit: Literal["meter"] = "meter"
    source_length_unit: Literal["millimeter"] = "millimeter"
    counts: RenderCounts


@dataclass(frozen=True, slots=True, kw_only=True)
class GlbAttachmentDescriptor:
    name: Literal["glb"] = "glb"
    media_type: Literal["model/gltf-binary"] = "model/gltf-binary"
    format: Literal["glb-2.0"] = "glb-2.0"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class TopologyBindingTableAttachmentDescriptor:
    name: Literal["topology_binding_table"] = "topology_binding_table"
    media_type: Literal["application/vnd.wavenumber.geometer.step-topology-binding-table"] = (
        "application/vnd.wavenumber.geometer.step-topology-binding-table"
    )
    format: Literal["wn.geometer.step-topology-binding-table.a0"] = "wn.geometer.step-topology-binding-table.a0"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyRenderResultA0:
    schema: Literal["geometry.step_topology.render.result.a0"] = "geometry.step_topology.render.result.a0"
    session: SessionReference
    artifact: RenderArtifactDescriptor
    glb: GlbAttachmentDescriptor
    compact_binding_table: TopologyBindingTableAttachmentDescriptor | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyResolveHitResultA0:
    schema: Literal["geometry.step_topology.resolve_hit.result.a0"] = "geometry.step_topology.resolve_hit.result.a0"
    session: SessionReference
    instance_index: int
    primitive_index: int
    triangle_index: int
    occurrence_handle: str
    body_handle: str
    face_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class MutationSessionState:
    session: SessionReference
    edit_journal_revision: int
    accounted_string_bytes: int
    estimated_resident_bytes: int


@dataclass(frozen=True, slots=True, kw_only=True)
class LogicalGroupMember:
    kind: LogicalGroupMemberKind
    target_handle: str


@dataclass(frozen=True, slots=True, kw_only=True)
class LogicalGroup:
    authored_id: str
    revision: int
    name: str
    members: tuple[LogicalGroupMember, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyLogicalGroupsResultA0:
    schema: Literal["geometry.step_topology.apply_logical_groups.result.a0"] = (
        "geometry.step_topology.apply_logical_groups.result.a0"
    )
    state: MutationSessionState
    groups: tuple[LogicalGroup, ...]
    diagnostics: tuple[DiagnosticA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class MetadataProbe:
    authored_id: str
    revision: int
    target: MetadataProbeTarget
    key: str
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyMetadataProbesResultA0:
    schema: Literal["geometry.step_topology.apply_metadata_probes.result.a0"] = (
        "geometry.step_topology.apply_metadata_probes.result.a0"
    )
    state: MutationSessionState
    groups: tuple[LogicalGroup, ...]
    probes: tuple[MetadataProbe, ...]
    diagnostics: tuple[DiagnosticA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class EditJournalAttachmentDescriptor:
    name: Literal["edit_journal"] = "edit_journal"
    media_type: Literal["application/vnd.wavenumber.geometer.step-topology-edit-journal"] = (
        "application/vnd.wavenumber.geometer.step-topology-edit-journal"
    )
    format: Literal["geometer.step_topology_edit_journal.a0"] = "geometer.step_topology_edit_journal.a0"
    bytes: int
    sha256: str


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyCheckpointEditJournalResultA0:
    schema: Literal["geometry.step_topology.checkpoint_edit_journal.result.a0"] = (
        "geometry.step_topology.checkpoint_edit_journal.result.a0"
    )
    state: MutationSessionState
    source_sha256: str
    source_brep_sha256: str
    target_inventory_sha256: str
    occt_version: str
    transaction_count: int
    journal: EditJournalAttachmentDescriptor
    diagnostics: tuple[DiagnosticA0, ...]


class HierarchyNodeKind(str, Enum):
    PRODUCT = "product"
    ASSEMBLY = "assembly"


@dataclass(frozen=True, slots=True, kw_only=True)
class HierarchyNode:
    authored_id: str
    revision: int
    kind: HierarchyNodeKind
    name: str
    source_kind: HierarchySourceKind | None = None
    source_handle: str | None = None


@dataclass(frozen=True, slots=True, kw_only=True)
class HierarchyOccurrence:
    authored_id: str
    revision: int
    child_authored_id: str
    parent_assembly_authored_id: str
    transform: tuple[float, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class HierarchyState:
    hierarchy_revision: int
    source_brep_sha256: str
    nodes: tuple[HierarchyNode, ...]
    occurrences: tuple[HierarchyOccurrence, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyApplyHierarchyResultA0:
    schema: Literal["geometry.step_topology.apply_hierarchy.result.a0"] = (
        "geometry.step_topology.apply_hierarchy.result.a0"
    )
    state: MutationSessionState
    hierarchy: HierarchyState
    diagnostics: tuple[DiagnosticA0, ...]


SavePersistenceArtifact: TypeAlias = (
    XbfPersistenceArtifact | XmlXcafPersistenceArtifact | StepAp242PersistenceArtifact | JsonSidecarPersistenceArtifact
)


class PersistenceCarrier(str, Enum):
    XBF = "xbf"
    XML_XCAF = "xml_xcaf"
    STEP_AP242 = "step_ap242"
    JSON_SIDECAR = "json_sidecar"
    EDIT_JOURNAL = "edit_journal"


class CarrierSupportState(str, Enum):
    SUPPORTED = "supported"
    EXPERIMENTAL = "experimental"
    UNSUPPORTED = "unsupported"


@dataclass(frozen=True, slots=True, kw_only=True)
class CarrierCapabilityNote:
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class CarrierCapability:
    carrier: PersistenceCarrier
    save: CarrierSupportState
    restore: CarrierSupportState
    authored_payload: CarrierSupportState
    topology_links: CarrierSupportState
    notes: tuple[CarrierCapabilityNote, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologySaveResultA0:
    schema: Literal["geometry.step_topology.save.result.a0"] = "geometry.step_topology.save.result.a0"
    state: MutationSessionState
    source_sha256: str
    artifact: SavePersistenceArtifact
    capabilities: tuple[CarrierCapability, ...]
    diagnostics: tuple[DiagnosticA0, ...]


class RecoveryResolutionState(str, Enum):
    RESOLVED = "resolved"
    AMBIGUOUS = "ambiguous"
    UNRESOLVED = "unresolved"
    UNSUPPORTED = "unsupported"


class RecoveryGroupCompleteness(str, Enum):
    FULLY_RECOVERED = "fully_recovered"
    PARTIALLY_RECOVERED = "partially_recovered"
    UNRECOVERED = "unrecovered"
    UNSUPPORTED = "unsupported"


class RecoveryResolutionMethod(str, Enum):
    AUTHORED_ID_TOPOLOGY_LINK = "authored_id_topology_link"
    VALIDATED_CARRIER_LOCATOR = "validated_carrier_locator"
    UNIQUE_GEOMETRY_ADJACENCY_FINGERPRINT = "unique_geometry_adjacency_fingerprint"
    NONE = "none"


class RecoveryTopologyComparison(str, Enum):
    UNCHANGED = "unchanged"
    RELOCATED = "relocated"
    SPLIT = "split"
    MERGED = "merged"
    OTHERWISE_CHANGED = "otherwise_changed"
    NOT_COMPARED = "not_compared"
    UNAVAILABLE = "unavailable"


class RecoveryConfidence(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    NONE = "none"


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryComparedField:
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryCarrierRecord:
    value: str


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryRejectedAlternative:
    target_handle: str
    reason: str


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryEvidence:
    candidate_count: int
    matching_candidate_count: int
    compared_fields: tuple[RecoveryComparedField, ...]
    tolerances: RecoveryTolerances
    carrier_records: tuple[RecoveryCarrierRecord, ...]
    rejected_alternatives: tuple[RecoveryRejectedAlternative, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryMemberResult:
    member_record_id: str
    kind: LogicalGroupMemberKind
    authored_target_id: str
    resolution_state: RecoveryResolutionState
    resolution_method: RecoveryResolutionMethod
    topology_comparison: RecoveryTopologyComparison
    confidence: RecoveryConfidence
    resolved_target_handle: str | None = None
    evidence: RecoveryEvidence


@dataclass(frozen=True, slots=True, kw_only=True)
class RecoveryGroupResult:
    group_authored_id: str
    provenance: RecoveryProvenance
    resolution_state: RecoveryResolutionState
    completeness: RecoveryGroupCompleteness
    resolved_member_count: int
    ambiguous_member_count: int
    unresolved_member_count: int
    unsupported_member_count: int
    members: tuple[RecoveryMemberResult, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyRestoreResultA0:
    schema: Literal["geometry.step_topology.restore.result.a0"] = "geometry.step_topology.restore.result.a0"
    session: SessionReference
    source: SourceDescriptor
    tool: ToolDescriptor
    replayed_transaction_count: int
    evicted_session_handles: tuple[str, ...] | None = None
    recovery: tuple[RecoveryGroupResult, ...]
    diagnostics: tuple[DiagnosticA0, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class StepTopologyAnalyzeRecoveryResultA0:
    schema: Literal["geometry.step_topology.analyze_recovery.result.a0"] = (
        "geometry.step_topology.analyze_recovery.result.a0"
    )
    groups: tuple[RecoveryGroupResult, ...]
    diagnostics: tuple[DiagnosticA0, ...]


# Structurally representable operation results. A result variant may belong to a runtime-unavailable experimental operation and is not an availability claim; the negotiated operation catalog remains authoritative.
OperationResultValueA0: TypeAlias = (
    ModelIllustrationGeometryResultA0
    | ModelIllustrationResultA0
    | MeshIllustrationGeometryResultA0
    | MeshIllustrationResultA0
    | ModelTessellationResultA0
    | ModelBoundsResultA0
    | HlrProjectionResultA0
    | PackedAttachmentProjectionA0
    | StepTopologyOpenResultA0
    | StepTopologyCloseResultA0
    | StepTopologyInspectResultA0
    | StepTopologyRenderResultA0
    | StepTopologyResolveHitResultA0
    | StepTopologyApplyLogicalGroupsResultA0
    | StepTopologyApplyMetadataProbesResultA0
    | StepTopologyCheckpointEditJournalResultA0
    | StepTopologyApplyHierarchyResultA0
    | StepTopologySaveResultA0
    | StepTopologyRestoreResultA0
    | StepTopologyAnalyzeRecoveryResultA0
)


# A completed operation with its operation-specific result.
@dataclass(frozen=True, slots=True, kw_only=True)
class OperationSuccessA0:
    operation: str
    ok: Literal[True] = True
    result: OperationResultValueA0


# Transport-neutral typed outcome shared by the generic C ABI and executable IPC.
OperationOutcomeA0: TypeAlias = OperationSuccessA0 | OperationFailureA0


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationFailureB0:
    operation: str
    ok: Literal[False] = False
    diagnostics: tuple[DiagnosticA0, ...]


OperationResultValueB0: TypeAlias = (
    ModelIllustrationGeometryResultB0
    | ModelIllustrationResultB0
    | MeshIllustrationGeometryResultB0
    | MeshIllustrationResultB0
    | HlrProjectionResultB0
)


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationSuccessB0:
    operation: str
    ok: Literal[True] = True
    result: OperationResultValueB0


OperationOutcomeB0: TypeAlias = OperationSuccessB0 | OperationFailureB0


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationFailureC0:
    operation: str
    ok: Literal[False] = False
    diagnostics: tuple[DiagnosticA0, ...]


OperationResultValueC0: TypeAlias = (
    ModelIllustrationGeometryResultC0
    | ModelIllustrationResultC0
    | MeshIllustrationGeometryResultC0
    | MeshIllustrationResultC0
    | HlrProjectionResultC0
    | ModelHlrProjectionResultC0
)


@dataclass(frozen=True, slots=True, kw_only=True)
class OperationSuccessC0:
    operation: str
    ok: Literal[True] = True
    result: OperationResultValueC0


OperationOutcomeC0: TypeAlias = OperationSuccessC0 | OperationFailureC0

MODEL_TYPES = {
    "Wavenumber.Geometer.Contracts.Common.DiagnosticA0": DiagnosticA0,
    "Wavenumber.Geometer.Contracts.Common.PackedAttachmentProjectionA0": PackedAttachmentProjectionA0,
    "Wavenumber.Geometer.Contracts.Common.PackedAttachmentReferenceA0": PackedAttachmentReferenceA0,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.FastHlrLimitsA0": FastHlrLimitsA0,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.FastHlrOptionsA0": FastHlrOptionsA0,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectedView": HlrProjectedView,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionModes": HlrProjectionModes,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionOptionsA0": HlrProjectionOptionsA0,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionResultA0": HlrProjectionResultA0,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionSource": HlrProjectionSource,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionTimings": HlrProjectionTimings,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrViewSpec": HlrViewSpec,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectedArc": ProjectedArc,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectedGeometry": ProjectedGeometry,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectionBounds": ProjectionBounds,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.ClippingLimits": ClippingLimits,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata": FragmentMetadata,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.HalfSpacePlane": HalfSpacePlane,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping": IllustrationClipping,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.NormalizedClipping": NormalizedClipping,
    "Wavenumber.Geometer.Contracts.IllustrationClippingB0.NormalizedHalfSpacePlane": NormalizedHalfSpacePlane,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentDeclarationA0": IpcAttachmentDeclarationA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentDescriptorA0": IpcAttachmentDescriptorA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentLayoutPointer64A0": IpcAttachmentLayoutPointer64A0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentLayoutWasm32A0": IpcAttachmentLayoutWasm32A0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentOffsetsPointer64A0": IpcAttachmentOffsetsPointer64A0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcAttachmentOffsetsWasm32A0": IpcAttachmentOffsetsWasm32A0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcCancelledA0": IpcCancelledA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcCancelRejectedA0": IpcCancelRejectedA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcEffectiveLimitsA0": IpcEffectiveLimitsA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcGenericAbiLimitsA0": IpcGenericAbiLimitsA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcHelloA0": IpcHelloA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcOperationCatalogA0": IpcOperationCatalogA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcOperationDeclarationA0": IpcOperationDeclarationA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcPackedProjectionA0": IpcPackedProjectionA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcProtocolErrorA0": IpcProtocolErrorA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcReasonA0": IpcReasonA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcRequestA0": IpcRequestA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcShutdownAckA0": IpcShutdownAckA0,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcWelcomeA0": IpcWelcomeA0,
    "Wavenumber.Geometer.Contracts.IpcB0.IpcRequestB0": IpcRequestB0,
    "Wavenumber.Geometer.Contracts.IpcC0.IpcRequestC0": IpcRequestC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionB0.HlrProjectionResultB0": HlrProjectionResultB0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionB0.MeshCollectionHlrSource": MeshCollectionHlrSource,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionB0.MeshHlrProjectionRequestB0": MeshHlrProjectionRequestB0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectedPathC0": HlrProjectedPathC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectedViewC0": HlrProjectedViewC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectionModesC0": HlrProjectionModesC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectionResultC0": HlrProjectionResultC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.MeshCollectionHlrSourceC0": MeshCollectionHlrSourceC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.MeshHlrProjectionRequestC0": MeshHlrProjectionRequestC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.ProjectedBezierC0": ProjectedBezierC0,
    "Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.ProjectedGeometryC0": ProjectedGeometryC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationInputA0": MeshIllustrationInputA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationMaterial": MeshIllustrationMaterial,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationMesh": MeshIllustrationMesh,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions": MeshIllustrationPrepareOptions,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats": MeshIllustrationRenderStats,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationResultA0": MeshIllustrationResultA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0": MeshIllustrationStyleA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationSvgOptions": MeshIllustrationSvgOptions,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView": MeshIllustrationView,
    "Wavenumber.Geometer.Contracts.MeshIllustrationB0.MeshIllustrationInputB0": MeshIllustrationInputB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationB0.MeshIllustrationRequestB0": MeshIllustrationRequestB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationB0.MeshIllustrationResultB0": MeshIllustrationResultB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationInputC0": MeshIllustrationInputC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationRequestC0": MeshIllustrationRequestC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationResultC0": MeshIllustrationResultC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryAttachment": IllustrationGeometryAttachment,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryBounds": IllustrationGeometryBounds,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryLayer": IllustrationGeometryLayer,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryLine": IllustrationGeometryLine,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryPresentation": IllustrationGeometryPresentation,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometrySurface": IllustrationGeometrySurface,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationRing": IllustrationRing,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.MeshIllustrationGeometryA0": MeshIllustrationGeometryA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.MeshIllustrationGeometryInputA0": MeshIllustrationGeometryInputA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.MeshIllustrationGeometryRequestA0": MeshIllustrationGeometryRequestA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.MeshIllustrationGeometryResultA0": MeshIllustrationGeometryResultA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.IllustrationGeometryAttachmentB0": IllustrationGeometryAttachmentB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.MeshIllustrationGeometryB0": MeshIllustrationGeometryB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.MeshIllustrationGeometryInputB0": MeshIllustrationGeometryInputB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.MeshIllustrationGeometryRequestB0": MeshIllustrationGeometryRequestB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.MeshIllustrationGeometryResultB0": MeshIllustrationGeometryResultB0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationCurveOptionsC0": IllustrationCurveOptionsC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationGeometryAttachmentC0": IllustrationGeometryAttachmentC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationGeometryLayerC0": IllustrationGeometryLayerC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationGeometryPathC0": IllustrationGeometryPathC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationGeometrySurfaceC0": IllustrationGeometrySurfaceC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationPathSegmentBezierC0": IllustrationPathSegmentBezierC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationPathSegmentCircularArcByRadiusC0": IllustrationPathSegmentCircularArcByRadiusC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationPathSegmentLineC0": IllustrationPathSegmentLineC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationRegionC0": IllustrationRegionC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationRingC0": IllustrationRingC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryC0": MeshIllustrationGeometryC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryInputC0": MeshIllustrationGeometryInputC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryRequestC0": MeshIllustrationGeometryRequestC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryResultC0": MeshIllustrationGeometryResultC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationOperationA0.MeshIllustrationRequestA0": MeshIllustrationRequestA0,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelBoundsOptionsA0": ModelBoundsOptionsA0,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelBoundsResultA0": ModelBoundsResultA0,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelBoundsSource": ModelBoundsSource,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelBoundsTimings": ModelBoundsTimings,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelBoundsValues": ModelBoundsValues,
    "Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionRequestC0": ModelHlrProjectionRequestC0,
    "Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionResultC0": ModelHlrProjectionResultC0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticCylinderA0": AnalyticCylinderA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticDefinitionA0": AnalyticDefinitionA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticExtrusionA0": AnalyticExtrusionA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticIllustrationLimitsA0": AnalyticIllustrationLimitsA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticIllustrationSourceA0": AnalyticIllustrationSourceA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticLoweringOptionsA0": AnalyticLoweringOptionsA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticOccurrenceA0": AnalyticOccurrenceA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticSceneA0": AnalyticSceneA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticSourceSummaryA0": AnalyticSourceSummaryA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.AnalyticSphereA0": AnalyticSphereA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.IllustrationProfileCircularArcA0": IllustrationProfileCircularArcA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.IllustrationProfileLineA0": IllustrationProfileLineA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.IllustrationProfileRegionA0": IllustrationProfileRegionA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.IllustrationProfileRingA0": IllustrationProfileRingA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelAttachmentIllustrationSourceA0": ModelAttachmentIllustrationSourceA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelAttachmentSourceSummaryA0": ModelAttachmentSourceSummaryA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationGeometryRequestA0": ModelIllustrationGeometryRequestA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationGeometryResultA0": ModelIllustrationGeometryResultA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationLineworkOptionsA0": ModelIllustrationLineworkOptionsA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationRequestA0": ModelIllustrationRequestA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationResultA0": ModelIllustrationResultA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationTimingsA0": ModelIllustrationTimingsA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationWorkLimitsA0": ModelIllustrationWorkLimitsA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationB0.ModelIllustrationGeometryRequestB0": ModelIllustrationGeometryRequestB0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationB0.ModelIllustrationGeometryResultB0": ModelIllustrationGeometryResultB0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationB0.ModelIllustrationRequestB0": ModelIllustrationRequestB0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationB0.ModelIllustrationResultB0": ModelIllustrationResultB0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryRequestC0": ModelIllustrationGeometryRequestC0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryResultC0": ModelIllustrationGeometryResultC0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationLineworkOptionsC0": ModelIllustrationLineworkOptionsC0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationRequestC0": ModelIllustrationRequestC0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationResultC0": ModelIllustrationResultC0,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.MeshCollectionA0": MeshCollectionA0,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.MeshCollectionAttachment": MeshCollectionAttachment,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.ModelTessellationOptionsA0": ModelTessellationOptionsA0,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.ModelTessellationRequestA0": ModelTessellationRequestA0,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.ModelTessellationResultA0": ModelTessellationResultA0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeA0.OperationFailureA0": OperationFailureA0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeA0.OperationSuccessA0": OperationSuccessA0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeB0.OperationFailureB0": OperationFailureB0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeB0.OperationSuccessB0": OperationSuccessB0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeC0.OperationFailureC0": OperationFailureC0,
    "Wavenumber.Geometer.Contracts.OperationOutcomeC0.OperationSuccessC0": OperationSuccessC0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.AttachMetadataProbeCommand": AttachMetadataProbeCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.BodyProbeTarget": BodyProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.BodySummary": BodySummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CarrierCapability": CarrierCapability,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CarrierCapabilityNote": CarrierCapabilityNote,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ComponentOccurrenceProbeTarget": ComponentOccurrenceProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ComponentOccurrenceSummary": ComponentOccurrenceSummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CreateHierarchyAssemblyCommand": CreateHierarchyAssemblyCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CreateHierarchyOccurrenceCommand": CreateHierarchyOccurrenceCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CreateHierarchyProductCommand": CreateHierarchyProductCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CreateLogicalGroupCommand": CreateLogicalGroupCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.DefinitionProbeTarget": DefinitionProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.DefinitionSummary": DefinitionSummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.DocumentProbeTarget": DocumentProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EditJournalAttachmentDescriptor": EditJournalAttachmentDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EditJournalPersistenceArtifact": EditJournalPersistenceArtifact,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EditJournalReplayPreconditions": EditJournalReplayPreconditions,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EraseHierarchyNodeCommand": EraseHierarchyNodeCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EraseHierarchyOccurrenceCommand": EraseHierarchyOccurrenceCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EraseLogicalGroupCommand": EraseLogicalGroupCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.EraseMetadataProbeCommand": EraseMetadataProbeCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.FaceProbeTarget": FaceProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.FaceSummary": FaceSummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.GlbAttachmentDescriptor": GlbAttachmentDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.HierarchyNode": HierarchyNode,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.HierarchyOccurrence": HierarchyOccurrence,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.HierarchyState": HierarchyState,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.InspectionCounts": InspectionCounts,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.JsonSidecarPersistenceArtifact": JsonSidecarPersistenceArtifact,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.LogicalGroup": LogicalGroup,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.LogicalGroupMember": LogicalGroupMember,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.LogicalGroupProbeTarget": LogicalGroupProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.MetadataProbe": MetadataProbe,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.MutationSessionState": MutationSessionState,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.PageRequest": PageRequest,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryCandidate": RecoveryCandidate,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryCarrierRecord": RecoveryCarrierRecord,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryComparedField": RecoveryComparedField,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryEvidence": RecoveryEvidence,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryFingerprint": RecoveryFingerprint,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryGroupRequest": RecoveryGroupRequest,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryGroupResult": RecoveryGroupResult,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryMemberRequest": RecoveryMemberRequest,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryMemberResult": RecoveryMemberResult,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryProvenance": RecoveryProvenance,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryRejectedAlternative": RecoveryRejectedAlternative,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryTolerances": RecoveryTolerances,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RenameHierarchyNodeCommand": RenameHierarchyNodeCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RenameLogicalGroupCommand": RenameLogicalGroupCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RenderArtifactDescriptor": RenderArtifactDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RenderCounts": RenderCounts,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ReparentHierarchyOccurrenceCommand": ReparentHierarchyOccurrenceCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ReplaceLogicalGroupMembersCommand": ReplaceLogicalGroupMembersCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ReplaceMetadataProbeCommand": ReplaceMetadataProbeCommand,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RootOccurrenceProbeTarget": RootOccurrenceProbeTarget,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RootOccurrenceSummary": RootOccurrenceSummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.SessionReference": SessionReference,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ShellSummary": ShellSummary,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.SourceDescriptor": SourceDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.SourceEntityEvidence": SourceEntityEvidence,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepAp242PersistenceArtifact": StepAp242PersistenceArtifact,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyAnalyzeRecoveryRequestA0": StepTopologyAnalyzeRecoveryRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyAnalyzeRecoveryResultA0": StepTopologyAnalyzeRecoveryResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyHierarchyRequestA0": StepTopologyApplyHierarchyRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyHierarchyResultA0": StepTopologyApplyHierarchyResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyLogicalGroupsRequestA0": StepTopologyApplyLogicalGroupsRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyLogicalGroupsResultA0": StepTopologyApplyLogicalGroupsResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyMetadataProbesRequestA0": StepTopologyApplyMetadataProbesRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyApplyMetadataProbesResultA0": StepTopologyApplyMetadataProbesResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyCheckpointEditJournalRequestA0": StepTopologyCheckpointEditJournalRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyCheckpointEditJournalResultA0": StepTopologyCheckpointEditJournalResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyCloseRequestA0": StepTopologyCloseRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyCloseResultA0": StepTopologyCloseResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyInspectRequestA0": StepTopologyInspectRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyInspectResultA0": StepTopologyInspectResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyOpenRequestA0": StepTopologyOpenRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyOpenResultA0": StepTopologyOpenResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyRenderRequestA0": StepTopologyRenderRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyRenderResultA0": StepTopologyRenderResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyResolveHitRequestA0": StepTopologyResolveHitRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyResolveHitResultA0": StepTopologyResolveHitResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyRestoreRequestA0": StepTopologyRestoreRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologyRestoreResultA0": StepTopologyRestoreResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologySaveRequestA0": StepTopologySaveRequestA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepTopologySaveResultA0": StepTopologySaveResultA0,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TessellationOptions": TessellationOptions,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.ToolDescriptor": ToolDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TopologyBindingTableAttachmentDescriptor": TopologyBindingTableAttachmentDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TopologyMembership": TopologyMembership,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TopologyPage": TopologyPage,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TopologyTableAttachmentDescriptor": TopologyTableAttachmentDescriptor,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.XbfPersistenceArtifact": XbfPersistenceArtifact,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.XmlXcafPersistenceArtifact": XmlXcafPersistenceArtifact,
}

ENUM_TYPES = {
    "Wavenumber.Geometer.Contracts.Common.DiagnosticCategory": DiagnosticCategory,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrMeshDeflectionMode": HlrMeshDeflectionMode,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrOutlineAlgorithm": HlrOutlineAlgorithm,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionAlgorithm": HlrProjectionAlgorithm,
    "Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrSourceKind": HlrSourceKind,
    "Wavenumber.Geometer.Contracts.IpcA0.IpcRuntimeDispatchA0": IpcRuntimeDispatchA0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationShading": MeshIllustrationShading,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationSurfaceKind": IllustrationSurfaceKind,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationArcDirectionC0": IllustrationArcDirectionC0,
    "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationLineModeC0": IllustrationLineModeC0,
    "Wavenumber.Geometer.Contracts.ModelBoundsA0.ModelFormat": ModelFormat,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelAttachmentMediaTypeA0": ModelAttachmentMediaTypeA0,
    "Wavenumber.Geometer.Contracts.ModelIllustrationA0.PlanarArcSweep": PlanarArcSweep,
    "Wavenumber.Geometer.Contracts.ModelTessellationA0.ModelRootPlacement": ModelRootPlacement,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.CarrierSupportState": CarrierSupportState,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.HierarchyNodeKind": HierarchyNodeKind,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.HierarchySourceKind": HierarchySourceKind,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.LogicalGroupMemberKind": LogicalGroupMemberKind,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.PersistenceCarrier": PersistenceCarrier,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryConfidence": RecoveryConfidence,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryGroupCompleteness": RecoveryGroupCompleteness,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryLineage": RecoveryLineage,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryResolutionMethod": RecoveryResolutionMethod,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryResolutionState": RecoveryResolutionState,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.RecoveryTopologyComparison": RecoveryTopologyComparison,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.SaveCarrier": SaveCarrier,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.StepAp242MediaType": StepAp242MediaType,
    "Wavenumber.Geometer.Contracts.StepTopologyA0.TopologyMembershipKind": TopologyMembershipKind,
}
