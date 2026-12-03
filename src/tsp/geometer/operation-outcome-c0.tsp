import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./common.tsp";
import "./operations/mesh-hlr-projection-c0.tsp";
import "./operations/mesh-illustration-c0.tsp";
import "./operations/mesh-illustration-geometry-c0.tsp";
import "./operations/model-hlr-projection-c0.tsp";
import "./operations/model-illustration-c0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.OperationOutcomeC0;

@oneOf
union OperationResultValueC0 {
  model_illustration_geometry: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryResultC0,
  model_illustration: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationResultC0,
  mesh_illustration_geometry: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryResultC0,
  mesh_illustration: Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationResultC0,
  mesh_hlr_projection: Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.HlrProjectionResultC0,
  model_hlr_projection: Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionResultC0,
}

model OperationSuccessC0 {
  @minLength(1) @maxLength(128) operation: string;
  ok: true;
  result: OperationResultValueC0;
}

model OperationFailureC0 {
  @minLength(1) @maxLength(128) operation: string;
  ok: false;
  @minItems(1) diagnostics: Wavenumber.Geometer.Contracts.Common.DiagnosticA0[];
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometer.operation.outcome:c0")
@contractIdentity("geometer.operation.outcome.c0")
@oneOf
union OperationOutcomeC0 {
  success: OperationSuccessC0,
  failure: OperationFailureC0,
}
