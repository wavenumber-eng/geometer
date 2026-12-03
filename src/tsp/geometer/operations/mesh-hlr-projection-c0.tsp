import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./hlr-projection-a0.tsp";
import "./illustration-clipping-b0.tsp";
import "./mesh-illustration-geometry-a0.tsp";
import "./mesh-illustration-geometry-c0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.MeshHlrProjectionC0 {

/** Chained open or closed projected path aligned with GeomPath2D in projected millimeters. */
model HlrProjectedPathC0 {
  @minItems(2) @maxItems(6000000)
  points: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2[];
  @minItems(1) @maxItems(6000000)
  segs: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationPathSegmentC0[];
}

/** Flat quadratic or cubic Bezier curve expressed in the view-plane XY frame. */
model ProjectedBezierC0 {
  start: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2;
  @minItems(1) @maxItems(2)
  control_points: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2[];
  end: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2;
}

/** Projected geometry carrying flat segments/arcs/beziers, chained open/closed paths, and bounds. */
model ProjectedGeometryC0 {
  @maxItems(4000000) segments: Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectedSegment[];
  @maxItems(4000000) arcs: Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectedArc[];
  @maxItems(4000000) beziers: ProjectedBezierC0[];
  @maxItems(2000000) paths: HlrProjectedPathC0[];
  /** Omitted when this output layer is empty. */
  bounds?: Wavenumber.Geometer.Contracts.HlrProjectionA0.ProjectionBounds;
}

model HlrProjectionModesC0 {
  outline: ProjectedGeometryC0;
  detail: ProjectedGeometryC0;
  bbox: ProjectedGeometryC0;
}

model HlrProjectedViewC0 {
  @minLength(1) @maxLength(128) id: string;
  direction: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrVector3;
  up: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrVector3;
  modes: HlrProjectionModesC0;
}

/** Fast HLR request over a colored mesh collection with clipping and default circular-arc fitting. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_hlr_projection.request:c0")
@contractIdentity("geometry.mesh_hlr_projection.request.c0")
model MeshHlrProjectionRequestC0 {
  schema: "geometry.mesh_hlr_projection.request.c0";
  @maxItems(64) views?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrViewSpec[];
  output_outline?: boolean = true;
  output_detail?: boolean = true;
  output_bbox?: boolean = true;
  model_transform?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrMatrix4x4;
  @minValue(0) @maxValue(9) round_digits?: uint32 = 3;
  fast?: Wavenumber.Geometer.Contracts.HlrProjectionA0.FastHlrOptionsA0;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
  curves?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationCurveOptionsC0;
}

model MeshCollectionHlrSourceC0 {
  kind: "mesh_collection";
  @minLength(64) @maxLength(64) hash: string;
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.hlr_projection.result:c0")
@contractIdentity("geometry.hlr_projection.result.c0")
model HlrProjectionResultC0 {
  schema: "geometry.hlr_projection.result.c0";
  units: "mm";
  empty: boolean;
  source: MeshCollectionHlrSourceC0;
  @maxItems(64) views: HlrProjectedViewC0[];
  timings: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionTimings;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
}
}

namespace Wavenumber.Geometer.Contracts.Operations {

/** Project a colored mesh collection through clipping, Fast HLR, Fast Mesh Shadow, and default arc fitting. */
@operationIdentity("geometry.mesh_hlr_projection.c0")
@inputAttachment("mesh_collection", true, "application/vnd.wavenumber.geometer.mesh-collection+json", 268435456)
op meshHlrProjectionC0(
  request: Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.MeshHlrProjectionRequestC0
): Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectionResultC0;
}
