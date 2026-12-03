import "@typespec/json-schema";
import "@wavenumber/wn-geometer-contract-emitter";
import "./illustration-clipping-b0.tsp";
import "./mesh-illustration-a0.tsp";
import "./mesh-illustration-geometry-c0.tsp";

using TypeSpec.JsonSchema;
using Wavenumber.Geometer.ContractMetadata;

namespace Wavenumber.Geometer.Contracts.MeshIllustrationC0 {

/** Serializable direct-value C0 illustration input. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration.input:c0")
@contractIdentity("geometry.mesh_illustration.input.c0")
model MeshIllustrationInputC0 {
  schema: "geometry.mesh_illustration.input.c0";
  @minItems(1) @maxItems(65536)
  meshes: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationMesh[];
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  svg?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationSvgOptions;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
  curves?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationCurveOptionsC0;
}

/** Attachment-backed C0 mesh illustration request. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration.request:c0")
@contractIdentity("geometry.mesh_illustration.request.c0")
model MeshIllustrationRequestC0 {
  schema: "geometry.mesh_illustration.request.c0";
  view: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationView;
  prepare?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationPrepareOptions;
  style?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationStyleA0;
  svg?: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationSvgOptions;
  clipping?: Wavenumber.Geometer.Contracts.IllustrationClippingB0.IllustrationClipping;
  curves?: Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.IllustrationCurveOptionsC0;
}

/** C0 SVG illustration result with arc-fitted paths by default and explicit fragment identity. */
@jsonSchema
@id("urn:wavenumber:schema:geometer:geometry.mesh_illustration.result:c0")
@contractIdentity("geometry.mesh_illustration.result.c0")
model MeshIllustrationResultC0 {
  schema: "geometry.mesh_illustration.result.c0";
  empty: boolean;
  svg: string;
  stats: Wavenumber.Geometer.Contracts.MeshIllustrationA0.MeshIllustrationRenderStats;
  fragment: Wavenumber.Geometer.Contracts.IllustrationClippingB0.FragmentMetadata;
  @maxItems(256) warnings: string[];
}
}

namespace Wavenumber.Geometer.Contracts.Operations {

/** Render a colored mesh collection with optional clipping and default arc-fitted linework. */
@operationIdentity("geometry.mesh_illustration.c0")
@inputAttachment("mesh_collection", true, "application/vnd.wavenumber.geometer.mesh-collection+json", 268435456)
@inputAttachment("hlr_projection", false, "application/vnd.wavenumber.geometer.hlr-projection+json", 67108864)
op meshIllustrationC0(
  request: Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationRequestC0
): Wavenumber.Geometer.Contracts.MeshIllustrationC0.MeshIllustrationResultC0;
}
