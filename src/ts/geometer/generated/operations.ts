// Generated from wn_geometer_contract_catalog.a0.json. Do not edit.

export const NORMALIZED_CONTRACT_CATALOG_SHA256 =
  "916728f02470d7faf11a8fe96e9cb1c40b7e0bfa0de286ef3ee545c40a40f7c6" as const;

export const operationCatalog = {
  "geometry.mesh_hlr_projection.a0": {
    identity: "geometry.mesh_hlr_projection.a0",
    requestContract: "geometry.hlr_projection.options.a0",
    resultContract: "geometry.hlr_projection.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "mesh",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.indexed-triangle-mesh"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation: "Project a synthesized indexed triangle mesh through the Fast HLR backend.",
  },
  "geometry.mesh_hlr_projection.b0": {
    identity: "geometry.mesh_hlr_projection.b0",
    requestContract: "geometry.mesh_hlr_projection.request.b0",
    resultContract: "geometry.hlr_projection.result.b0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation: "Project a colored mesh collection through deterministic clipping and Fast HLR.",
  },
  "geometry.mesh_hlr_projection.c0": {
    identity: "geometry.mesh_hlr_projection.c0",
    requestContract: "geometry.mesh_hlr_projection.request.c0",
    resultContract: "geometry.hlr_projection.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Project a colored mesh collection through clipping, Fast HLR, Fast Mesh Shadow, and default arc fitting.",
  },
  "geometry.mesh_illustration_geometry.a0": {
    identity: "geometry.mesh_illustration_geometry.a0",
    requestContract: "geometry.mesh_illustration_geometry.request.a0",
    resultContract: "geometry.mesh_illustration_geometry.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "Return ordered shaded illustration geometry without generating SVG. Does not compute HLR.",
  },
  "geometry.mesh_illustration_geometry.b0": {
    identity: "geometry.mesh_illustration_geometry.b0",
    requestContract: "geometry.mesh_illustration_geometry.request.b0",
    resultContract: "geometry.mesh_illustration_geometry.result.b0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation: "Return renderer-neutral B0 geometry for a colored mesh collection.",
  },
  "geometry.mesh_illustration_geometry.c0": {
    identity: "geometry.mesh_illustration_geometry.c0",
    requestContract: "geometry.mesh_illustration_geometry.request.c0",
    resultContract: "geometry.mesh_illustration_geometry.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "Return renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions.",
  },
  "geometry.mesh_illustration.a0": {
    identity: "geometry.mesh_illustration.a0",
    requestContract: "geometry.mesh_illustration.request.a0",
    resultContract: "geometry.mesh_illustration.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Render colored meshes to the existing deterministic A0 SVG result without JavaScript.",
  },
  "geometry.mesh_illustration.b0": {
    identity: "geometry.mesh_illustration.b0",
    requestContract: "geometry.mesh_illustration.request.b0",
    resultContract: "geometry.mesh_illustration.result.b0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Render a colored mesh collection with optional deterministic half-space clipping.",
  },
  "geometry.mesh_illustration.c0": {
    identity: "geometry.mesh_illustration.c0",
    requestContract: "geometry.mesh_illustration.request.c0",
    resultContract: "geometry.mesh_illustration.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "hlr_projection",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.hlr-projection+json"],
        max_bytes: 67108864,
      },
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Render a colored mesh collection with optional clipping and default arc-fitted linework.",
  },
  "geometry.model_bounds.a0": {
    identity: "geometry.model_bounds.a0",
    requestContract: "geometry.model_bounds.options.a0",
    resultContract: "geometry.model_bounds.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Compute axis-aligned model bounds from the required raw model attachment. STEP input uses RFC 2045 MIME-value parsing; valid unknown parameters are ignored. New producers use model/step; application/step remains an input compatibility spelling.",
  },
  "geometry.model_hlr_projection.a0": {
    identity: "geometry.model_hlr_projection.a0",
    requestContract: "geometry.hlr_projection.options.a0",
    resultContract: "geometry.hlr_projection.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Project STEP model bytes through Fast HLR. STEP input uses RFC 2045 MIME-value parsing, ignores valid unknown parameters, and retains application/step compatibility; new producers use model/step.",
  },
  "geometry.model_hlr_projection.c0": {
    identity: "geometry.model_hlr_projection.c0",
    requestContract: "geometry.model_hlr_projection.request.c0",
    resultContract: "geometry.model_hlr_projection.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Project a STEP model through Fast HLR, Fast Mesh Shadow, and default arc fitting.",
  },
  "geometry.model_illustration_geometry.a0": {
    identity: "geometry.model_illustration_geometry.a0",
    requestContract: "geometry.model_illustration_geometry.request.a0",
    resultContract: "geometry.model_illustration_geometry.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "Import or lower one source and return renderer-neutral illustration geometry. STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.",
  },
  "geometry.model_illustration_geometry.b0": {
    identity: "geometry.model_illustration_geometry.b0",
    requestContract: "geometry.model_illustration_geometry.request.b0",
    resultContract: "geometry.model_illustration_geometry.result.b0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.",
  },
  "geometry.model_illustration_geometry.c0": {
    identity: "geometry.model_illustration_geometry.c0",
    requestContract: "geometry.model_illustration_geometry.request.c0",
    resultContract: "geometry.model_illustration_geometry.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "illustration_geometry",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.illustration-geometry+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits renderer-neutral C0 geometry with arc-fitted paths and outer/hole regions.",
  },
  "geometry.model_illustration.a0": {
    identity: "geometry.model_illustration.a0",
    requestContract: "geometry.model_illustration.request.a0",
    resultContract: "geometry.model_illustration.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "Import or lower one source and return a complete deterministic SVG illustration. STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.",
  },
  "geometry.model_illustration.b0": {
    identity: "geometry.model_illustration.b0",
    requestContract: "geometry.model_illustration.request.b0",
    resultContract: "geometry.model_illustration.result.b0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.",
  },
  "geometry.model_illustration.c0": {
    identity: "geometry.model_illustration.c0",
    requestContract: "geometry.model_illustration.request.c0",
    resultContract: "geometry.model_illustration.result.c0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: false,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits SVG with arc-fitted paths by default.",
  },
  "geometry.model_tessellation.a0": {
    identity: "geometry.model_tessellation.a0",
    requestContract: "geometry.model_tessellation.request.a0",
    resultContract: "geometry.model_tessellation.result.a0",
    runtimeAvailable: true,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "model",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [
      {
        name: "mesh_collection",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.mesh-collection+json"],
        max_bytes: 268435456,
      },
    ],
    documentation:
      "Tessellate STEP bytes to bounded colored meshes for native GPU and illustration consumers. STEP input uses RFC 2045 MIME-value parsing, ignores valid unknown parameters, and retains application/step compatibility; new producers use model/step.",
  },
  "geometry.step_topology.analyze_recovery.a0": {
    identity: "geometry.step_topology.analyze_recovery.a0",
    requestContract: "geometry.step_topology.analyze_recovery.request.a0",
    resultContract: "geometry.step_topology.analyze_recovery.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.apply_hierarchy.a0": {
    identity: "geometry.step_topology.apply_hierarchy.a0",
    requestContract: "geometry.step_topology.apply_hierarchy.request.a0",
    resultContract: "geometry.step_topology.apply_hierarchy.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.apply_logical_groups.a0": {
    identity: "geometry.step_topology.apply_logical_groups.a0",
    requestContract: "geometry.step_topology.apply_logical_groups.request.a0",
    resultContract: "geometry.step_topology.apply_logical_groups.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.apply_metadata_probes.a0": {
    identity: "geometry.step_topology.apply_metadata_probes.a0",
    requestContract: "geometry.step_topology.apply_metadata_probes.request.a0",
    resultContract: "geometry.step_topology.apply_metadata_probes.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.checkpoint_edit_journal.a0": {
    identity: "geometry.step_topology.checkpoint_edit_journal.a0",
    requestContract: "geometry.step_topology.checkpoint_edit_journal.request.a0",
    resultContract: "geometry.step_topology.checkpoint_edit_journal.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [
      {
        name: "edit_journal",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.step-topology-edit-journal"],
        max_bytes: 67108864,
      },
    ],
    documentation: "",
  },
  "geometry.step_topology.close.a0": {
    identity: "geometry.step_topology.close.a0",
    requestContract: "geometry.step_topology.close.request.a0",
    resultContract: "geometry.step_topology.close.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.inspect.a0": {
    identity: "geometry.step_topology.inspect.a0",
    requestContract: "geometry.step_topology.inspect.request.a0",
    resultContract: "geometry.step_topology.inspect.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [
      {
        name: "topology_table",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.step-topology-table"],
        max_bytes: 134217728,
      },
    ],
    documentation: "",
  },
  "geometry.step_topology.open.a0": {
    identity: "geometry.step_topology.open.a0",
    requestContract: "geometry.step_topology.open.request.a0",
    resultContract: "geometry.step_topology.open.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "step",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
    ],
    outputAttachments: [],
    documentation:
      "STEP input uses RFC 2045 MIME-value parsing; valid unknown parameters are ignored and application/step remains an input compatibility spelling.",
  },
  "geometry.step_topology.render.a0": {
    identity: "geometry.step_topology.render.a0",
    requestContract: "geometry.step_topology.render.request.a0",
    resultContract: "geometry.step_topology.render.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [
      { name: "glb", required: true, media_types: ["model/gltf-binary"], max_bytes: 268435456 },
      {
        name: "topology_binding_table",
        required: false,
        media_types: ["application/vnd.wavenumber.geometer.step-topology-binding-table"],
        max_bytes: 134217728,
      },
    ],
    documentation: "",
  },
  "geometry.step_topology.resolve_hit.a0": {
    identity: "geometry.step_topology.resolve_hit.a0",
    requestContract: "geometry.step_topology.resolve_hit.request.a0",
    resultContract: "geometry.step_topology.resolve_hit.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [],
    documentation: "",
  },
  "geometry.step_topology.restore.a0": {
    identity: "geometry.step_topology.restore.a0",
    requestContract: "geometry.step_topology.restore.request.a0",
    resultContract: "geometry.step_topology.restore.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: true,
    runtimeDispatch: "logical_dto",
    inputAttachments: [
      {
        name: "source",
        required: true,
        media_types: ["application/step", "model/step"],
        max_bytes: 268435456,
      },
      {
        name: "state_artifact",
        required: true,
        media_types: ["application/vnd.wavenumber.geometer.step-topology-edit-journal"],
        max_bytes: 67108864,
      },
    ],
    outputAttachments: [],
    documentation:
      "The STEP source uses RFC 2045 MIME-value parsing and ignores valid unknown parameters; journal descriptor and digest matching remain exact.",
  },
  "geometry.step_topology.save.a0": {
    identity: "geometry.step_topology.save.a0",
    requestContract: "geometry.step_topology.save.request.a0",
    resultContract: "geometry.step_topology.save.result.a0",
    runtimeAvailable: false,
    nativeRuntimeAvailable: false,
    runtimeDispatch: "logical_dto",
    inputAttachments: [],
    outputAttachments: [
      {
        name: "state_artifact",
        required: true,
        media_types: [
          "application/step",
          "application/vnd.opencascade.xbf",
          "application/vnd.opencascade.xml-xcaf",
          "application/vnd.wavenumber.geometer.step-topology-sidecar+json",
          "model/step",
        ],
        max_bytes: 536870912,
      },
    ],
    documentation: "",
  },
} as const;

export type OperationIdentity = keyof typeof operationCatalog;
export type ModelBoundsInputMediaType =
  (typeof operationCatalog)["geometry.model_bounds.a0"]["inputAttachments"][0]["media_types"][number];
