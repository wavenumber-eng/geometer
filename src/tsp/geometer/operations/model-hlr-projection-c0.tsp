import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./hlr-projection-a0.tsp";
import "./mesh-hlr-projection-c0.tsp";
import "./mesh-illustration-geometry-c0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.ModelHlrProjectionC0 {

/** STEP HLR projection request emitting arc-fitted outline and detail geometry by default. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_hlr_projection.request:c0")
@contractIdentity("geometry.model_hlr_projection.request.c0")
model ModelHlrProjectionRequestC0 {
  schema: "geometry.model_hlr_projection.request.c0";
  @maxItems(64) views?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrViewSpec[];
  output_outline?: boolean = true;
  output_detail?: boolean = true;
  output_bbox?: boolean = true;
  model_transform?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrMatrix4x4;
  strip_root_placement?: boolean = false;
  @minValue(0) @maxValue(9) round_digits?: uint32 = 3;
  projection_algorithm?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionAlgorithm = Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionAlgorithm.fast;
  @minValue(0) mesh_linear_deflection?: float64 = 0.01;
  @minValue(0) @maxValue(3.141592653589793)
  mesh_angular_deflection?: float64 = 0.5;
  mesh_relative?: boolean = false;
  mesh_deflection_mode?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrMeshDeflectionMode = Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrMeshDeflectionMode.bbox_relative;
  @minValue(0) mesh_deflection_coefficient?: float64 = 0.004;
  outline_algorithm?: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrOutlineAlgorithm = Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrOutlineAlgorithm.fast_mesh_shadow;
  fast?: Wavenumber.Geometer.Contracts.HlrProjectionA0.FastHlrOptionsA0;
  curves?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationCurveOptionsC0;
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.model_hlr_projection.result:c0")
@contractIdentity("geometry.model_hlr_projection.result.c0")
model ModelHlrProjectionResultC0 {
  schema: "geometry.model_hlr_projection.result.c0";
  units: "mm";
  source: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionSource;
  @maxItems(64) views: Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectedViewC0[];
  timings: Wavenumber.Geometer.Contracts.HlrProjectionA0.HlrProjectionTimings;
}
}

namespace Wavenumber.Geometer.Contracts.Operations {

/** Project a STEP model through Fast HLR, Fast Mesh Shadow, and default arc fitting. */
@operationIdentity("geometry.model_hlr_projection.c0")
@inputAttachment("model", true, "application/step,model/step", 268435456)
op modelHlrProjectionC0(
  request: Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionRequestC0
): Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionResultC0;
}
