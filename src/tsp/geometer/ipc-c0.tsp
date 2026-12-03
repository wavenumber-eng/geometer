import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./operations/mesh-hlr-projection-c0.tsp";
import "./operations/mesh-illustration-c0.tsp";
import "./operations/mesh-illustration-geometry-c0.tsp";
import "./operations/model-hlr-projection-c0.tsp";
import "./operations/model-illustration-c0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.IpcC0;

union IpcRequestValueC0 {
  model_illustration_geometry: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationGeometryRequestC0,
  model_illustration: Wavenumber.Geometer.Contracts.ModelIllustrationC0.ModelIllustrationRequestC0,
  mesh_illustration_geometry: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryRequestC0,
  mesh_illustration: Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationRequestC0,
  mesh_hlr_projection: Wavenumber.Geometer.Contracts.MeshHlrProjectionC0.MeshHlrProjectionRequestC0,
  model_hlr_projection: Wavenumber.Geometer.Contracts.ModelHlrProjectionC0.ModelHlrProjectionRequestC0,
}

@jsonSchema
@id("urn:wavenumber:schema:geometer:geometer.ipc.request:c0")
@contractIdentity("geometer.ipc.request.c0")
model IpcRequestC0 {
  @minLength(1) @maxLength(128) operation: string;
  request: IpcRequestValueC0;
}
