import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./illustration-clipping-b0.tsp";
import "./mesh-illustration-a0.tsp";
import "./mesh-illustration-geometry-a0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0 {

/** Linework approximation mode for C0 illustration and HLR operations. */
enum IllustrationLineModeC0 {
  /** Chained straight line segments only (no curve fitting). */
  lines: "lines",
  /** Chained straight lines and minor circular arcs (default; native to SVG, DXF, Gerber, SVERC). */
  arcs: "arcs",
  /** Chained straight lines, minor circular arcs, and cubic Bezier curves for non-circular smooth spans. */
  curves: "curves",
}

/** Optional polyline-chaining and curve-fitting controls. */
model IllustrationCurveOptionsC0 {
  /** Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans. */
  line_mode?: IllustrationLineModeC0 = IllustrationLineModeC0.arcs;
  /** Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um). */
  @minValue(0.000001) @maxValue(1.0)
  arc_tolerance_mm?: float64 = 0.005;
}

/** Directed traversal in the +Y-up projected view plane. */
enum IllustrationArcDirectionC0 {
  cw: "cw",
  ccw: "ccw",
}

/** Straight segment connecting consecutive points of a path or ring. */
model IllustrationPathSegmentLineC0 {
  kind: "line";
}

/** Endpoint/radius-authored circular arc connecting consecutive points of a path or ring. */
model IllustrationPathSegmentCircularArcByRadiusC0 {
  kind: "circular_arc_by_radius";
  @minValueExclusive(0) radius: float64;
  direction: IllustrationArcDirectionC0;
  major_arc: boolean;
}

/** Quadratic (1 control point) or cubic (2 control points) Bezier segment aligned with GeomPathSegmentBezier. */
model IllustrationPathSegmentBezierC0 {
  kind: "bezier";
  @minItems(1) @maxItems(2)
  control_points: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2[];
}

/** Segment union aligned with canonical GeomPathSegment2D in projected millimeters. */
@oneOf
union IllustrationPathSegmentC0 {
  line: IllustrationPathSegmentLineC0,
  circular_arc_by_radius: IllustrationPathSegmentCircularArcByRadiusC0,
  bezier: IllustrationPathSegmentBezierC0,
}

/** Closed ring in projected millimeters. When segs is omitted, every edge i -> (i+1)%n is a straight line. */
model IllustrationRingC0 {
  @minItems(3) @maxItems(6000000)
  points: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2[];
  @minItems(3) @maxItems(6000000)
  segs?: IllustrationPathSegmentC0[];
}

/** Filled planar region with CCW outer ring and optional CW hole rings. */
model IllustrationRegionC0 {
  outer: IllustrationRingC0;
  @minItems(1) @maxItems(2000000)
  holes?: IllustrationRingC0[];
}

/** One painted layer within a surface, carrying resolved outer/hole regions. */
model IllustrationGeometryLayerC0 {
  @minItems(1) @maxItems(2000000)
  regions: IllustrationRegionC0[];
  /** Sanitized CSS color. Color alpha and numeric layer opacity multiply. */
  @minLength(1) @maxLength(128) fill: string;
  @minValue(0) @maxValue(1) opacity: float64;
}

/** Array order is paint order, including ordered underpaint/inlay layers. */
model IllustrationGeometrySurfaceC0 {
  kind: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationSurfaceKind;
  @minItems(1) @maxItems(2000000)
  layers: IllustrationGeometryLayerC0[];
}

/**
 * Chained open or closed path drawn after all surfaces, in array order.
 * Aligned with GeomPath2D: points.length == segs.length + 1 (closed loops repeat start at end).
 */
model IllustrationGeometryPathC0 {
  @minItems(2) @maxItems(6000000)
  points: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationPoint2[];
  @minItems(1) @maxItems(6000000)
  segs: IllustrationPathSegmentC0[];
  @minLength(1) @maxLength(128) color: string;
  @minValue(0) width: float64;
}

/** Renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration.geometry:c0")
@contractIdentity("geometry.mesh_illustration.geometry.c0")
model MeshIllustrationGeometryC0 {
  schema: "geometry.mesh_illustration.geometry.c0";
  length_unit: "millimeter";
  empty: boolean;
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  bounds?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryBounds;
  @maxItems(2000000)
  surfaces: IllustrationGeometrySurfaceC0[];
  @maxItems(1000000)
  paths: IllustrationGeometryPathC0[];
  presentation: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryA0.IllustrationGeometryPresentation;
  stats: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
  @maxItems(256) warnings: string[];
}

/** Direct-value C0 geometry input. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration_geometry.input:c0")
@contractIdentity("geometry.mesh_illustration_geometry.input.c0")
model MeshIllustrationGeometryInputC0 {
  schema: "geometry.mesh_illustration_geometry.input.c0";
  length_unit: "millimeter";
  @minItems(1) @maxItems(65536)
  meshes: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationMesh[];
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
  curves?: IllustrationCurveOptionsC0;
}

/** Attachment-backed C0 geometry request. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration_geometry.request:c0")
@contractIdentity("geometry.mesh_illustration_geometry.request.c0")
model MeshIllustrationGeometryRequestC0 {
  schema: "geometry.mesh_illustration_geometry.request.c0";
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
  curves?: IllustrationCurveOptionsC0;
}

model IllustrationGeometryAttachmentC0 {
  attachment: "illustration_geometry";
  schema: "geometry.mesh_illustration.geometry.c0";
  @minValue(1) @maxValue(268435456) byte_length: uint32;
  @minLength(64) @maxLength(64) sha256: string;
}

/** C0 metadata for the renderer-neutral geometry attachment. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration_geometry.result:c0")
@contractIdentity("geometry.mesh_illustration_geometry.result.c0")
model MeshIllustrationGeometryResultC0 {
  schema: "geometry.mesh_illustration_geometry.result.c0";
  empty: boolean;
  geometry: IllustrationGeometryAttachmentC0;
  stats: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
  @maxItems(256) warnings: string[];
}
}

namespace Wavenumber.Geometer.Contracts.Operations {

/** Return renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions. */
@operationIdentity("geometry.mesh_illustration_geometry.c0")
@inputAttachment("mesh_collection", true, "application/vnd.wavenumber.geometer.mesh-collection+json", 268435456)
@inputAttachment("hlr_projection", false, "application/vnd.wavenumber.geometer.hlr-projection+json", 67108864)
@outputAttachment("illustration_geometry", true, "application/vnd.wavenumber.geometer.illustration-geometry+json", 268435456)
op meshIllustrationGeometryC0(
  request: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryRequestC0
): Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryResultC0;
}
