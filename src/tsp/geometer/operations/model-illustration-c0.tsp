import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./hlr-projection-a0.tsp";
import "./illustration-clipping-b0.tsp";
import "./mesh-illustration-a0.tsp";
import "./mesh-illustration-geometry-c0.tsp";
import "./model-illustration-a0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.ModelIllustrationC0 {

/** Linework options for C0 model illustration, defaulting to arc-fitted chained paths. */
model ModelIllustrationLineworkOptionsC0 {
  fast?: Wavenumber.Geometer.Contracts.HlrProjectionA0.FastHlrOptionsA0;
  /** Physical outline width applied after prepared source bounds are known. */
  @minValueExclusive(0) @maxValue(1000)
  outline_width_mm?: float64;
  /** Physical detail width applied after prepared source bounds are known. */
  @minValueExclusive(0) @maxValue(1000)
  detail_width_mm?: float64;
  /** Default "arcs" emits lines + circular arcs; "lines" emits chained straight polylines only; "curves" adds cubic Beziers for smooth non-circular spans. */
  line_mode?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationLineModeC0 = Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationLineModeC0.arcs;
  /** Maximum vertex deviation in millimeters when fitting circular arcs or cubic Beziers (default 0.005 mm = 5 um). */
  @minValue(0.000001) @maxValue(1.0)
  arc_tolerance_mm?: float64 = 0.005;
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_illustration.request:c0")
@contractIdentity("geometry.model_illustration.request.c0")
model ModelIllustrationRequestC0 {
  schema: "geometry.model_illustration.request.c0";
  source: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationSourceA0;
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  linework?: ModelIllustrationLineworkOptionsC0;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  svg?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationSvgOptions;
  work_limits?: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationWorkLimitsA0;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_illustration_geometry.request:c0")
@contractIdentity("geometry.model_illustration_geometry.request.c0")
model ModelIllustrationGeometryRequestC0 {
  schema: "geometry.model_illustration_geometry.request.c0";
  source: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationSourceA0;
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  linework?: ModelIllustrationLineworkOptionsC0;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  work_limits?: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationWorkLimitsA0;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_illustration.result:c0")
@contractIdentity("geometry.model_illustration.result.c0")
model ModelIllustrationResultC0 {
  schema: "geometry.model_illustration.result.c0";
  empty: boolean;
  svg: string;
  bounds_mm?: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationBounds3MmA0;
  source: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationSourceSummaryA0;
  stats: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats;
  timings: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationTimingsA0;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
  @maxItems(256) warnings: string[];
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_illustration_geometry.result:c0")
@contractIdentity("geometry.model_illustration_geometry.result.c0")
model ModelIllustrationGeometryResultC0 {
  schema: "geometry.model_illustration_geometry.result.c0";
  empty: boolean;
  geometry: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationGeometryAttachmentC0;
  bounds_mm?: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationBounds3MmA0;
  source: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationSourceSummaryA0;
  stats: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats;
  timings: Wavenumber.Geometer.Contracts.ModelIllustrationA0.ModelIllustrationTimingsA0;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
  @maxItems(256) warnings: string[];
}
}

namespace Wavenumber.Geometer.Contracts.Operations {

/** STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits SVG with arc-fitted paths by default. */
@operationIdentity("geometry.model_illustration.c0")
@inputAttachment("model", false, "application/step,model/step", 268435456)
op modelIllustrationC0(
  request: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationRequestC0
): Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationResultC0;

/** STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits renderer-neutral C0 geometry with arc-fitted paths and outer/hole regions. */
@operationIdentity("geometry.model_illustration_geometry.c0")
@inputAttachment("model", false, "application/step,model/step", 268435456)
@outputAttachment("illustration_geometry", true, "application/vnd.wavenumber.geometer.illustration-geometry+json", 268435456)
op modelIllustrationGeometryC0(
  request: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryRequestC0
): Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryResultC0;
}
