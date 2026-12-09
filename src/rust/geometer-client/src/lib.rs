//! Generated Geometer contracts with executable and static native clients.

pub mod assembly;
mod backend;
pub mod client;
mod client_lifecycle;
#[cfg(feature = "direct-static")]
mod direct;
// The generator emits one nested check per optional field; with the 1.89
// minimum Rust version clippy would collapse them into let-chains.
#[allow(
    clippy::collapsible_if,
    reason = "generated validators keep the generator's nested-check shape"
)]
pub mod generated;
mod hlr;
mod illustration;
mod illustration_geometry;
pub mod indexed_mesh_packet_a0;
pub mod ipc;
mod model_bounds;
mod model_illustration;
mod operation_validation;
mod process;
pub mod runtime;
mod session_validation;
mod step_media_type;
mod tessellation;

pub use assembly::{AssemblyDiagnostic, AssemblyOutput, run_glb_assembly, run_step_assembly};
pub use client::{
    GeometerClient, GeometerClientError, OperationCall, OperationOutcome, OperationResponse,
    Welcome,
};
#[cfg(feature = "direct-static")]
pub use direct::GeometerDirectClient;
pub use generated::contracts;
pub use generated::contracts::NORMALIZED_CATALOG_SHA256;
#[cfg(feature = "direct-static")]
pub use geometer_sys::serve_stdio;
pub use hlr::{MeshHlrProjectionRequestA0, ModelHlrProjectionRequest};
pub use illustration::MeshIllustrationHlrC0;
pub use indexed_mesh_packet_a0::{
    INDEXED_TRIANGLE_MESH_MEDIA_TYPE, INDEXED_TRIANGLE_MESH_PACKET_FORMAT, IndexedMeshPacketError,
    IndexedTriangleMeshA0, encode_indexed_triangle_mesh_a0_packet,
};
pub use model_bounds::ModelBoundsRequest;
pub use model_illustration::{
    ModelIllustrationGeometry, ModelIllustrationGeometryB0, ModelIllustrationGeometryC0,
};
pub use process::{
    GeometerClientOptions, GeometerProcess, GeometerProcessController, GeometerProcessExit,
};
pub use tessellation::{ModelTessellation, ModelTessellationRequest};

// Clean collision-free unversioned aliases for the current C0 contracts.
// Colliding names (`ModelIllustrationGeometry`, `ModelHlrProjectionRequest`) keep their
// existing definitions at the crate root.
pub use generated::contracts::{
    HlrProjectedPathC0 as HlrProjectedPath, HlrProjectedViewC0 as HlrProjectedView,
    HlrProjectionModesC0 as HlrProjectionModes, HlrProjectionResultC0 as HlrProjectionResult,
    IllustrationArcDirectionC0 as IllustrationArcDirection,
    IllustrationCurveOptionsC0 as IllustrationCurveOptions,
    IllustrationGeometryAttachmentC0 as IllustrationGeometryAttachment,
    IllustrationGeometryLayerC0 as IllustrationGeometryLayer,
    IllustrationGeometryPathC0 as IllustrationGeometryPath,
    IllustrationGeometrySurfaceC0 as IllustrationGeometrySurface,
    IllustrationLineModeC0 as IllustrationLineMode,
    IllustrationPathSegmentBezierC0 as IllustrationPathSegmentBezier,
    IllustrationPathSegmentC0 as IllustrationPathSegment,
    IllustrationPathSegmentCircularArcByRadiusC0 as IllustrationPathSegmentCircularArcByRadius,
    IllustrationPathSegmentLineC0 as IllustrationPathSegmentLine,
    IllustrationRegionC0 as IllustrationRegion, IllustrationRingC0 as IllustrationRing,
    MeshCollectionHlrSourceC0 as MeshCollectionHlrSource,
    MeshHlrProjectionRequestC0 as MeshHlrProjectionRequest,
    MeshIllustrationGeometryC0 as MeshIllustrationGeometry,
    MeshIllustrationGeometryInputC0 as MeshIllustrationGeometryInput,
    MeshIllustrationGeometryRequestC0 as MeshIllustrationGeometryRequest,
    MeshIllustrationGeometryResultC0 as MeshIllustrationGeometryResult,
    MeshIllustrationInputC0 as MeshIllustrationInput,
    MeshIllustrationRequestC0 as MeshIllustrationRequest,
    MeshIllustrationResultC0 as MeshIllustrationResult,
    ModelHlrProjectionResultC0 as ModelHlrProjectionResult,
    ModelIllustrationGeometryRequestC0 as ModelIllustrationGeometryRequest,
    ModelIllustrationGeometryResultC0 as ModelIllustrationGeometryResult,
    ModelIllustrationLineworkOptionsC0 as ModelIllustrationLineworkOptions,
    ModelIllustrationRequestC0 as ModelIllustrationRequest,
    ModelIllustrationResultC0 as ModelIllustrationResult, ProjectedBezierC0 as ProjectedBezier,
    ProjectedGeometryC0 as ProjectedGeometry,
};

pub const IPC_IDENTITY: &str = "a0";
