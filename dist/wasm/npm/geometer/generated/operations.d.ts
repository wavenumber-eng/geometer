export declare const NORMALIZED_CONTRACT_CATALOG_SHA256: "916728f02470d7faf11a8fe96e9cb1c40b7e0bfa0de286ef3ee545c40a40f7c6";
export declare const operationCatalog: {
    readonly "geometry.mesh_hlr_projection.a0": {
        readonly identity: "geometry.mesh_hlr_projection.a0";
        readonly requestContract: "geometry.hlr_projection.options.a0";
        readonly resultContract: "geometry.hlr_projection.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "mesh";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.indexed-triangle-mesh"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Project a synthesized indexed triangle mesh through the Fast HLR backend.";
    };
    readonly "geometry.mesh_hlr_projection.b0": {
        readonly identity: "geometry.mesh_hlr_projection.b0";
        readonly requestContract: "geometry.mesh_hlr_projection.request.b0";
        readonly resultContract: "geometry.hlr_projection.result.b0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Project a colored mesh collection through deterministic clipping and Fast HLR.";
    };
    readonly "geometry.mesh_hlr_projection.c0": {
        readonly identity: "geometry.mesh_hlr_projection.c0";
        readonly requestContract: "geometry.mesh_hlr_projection.request.c0";
        readonly resultContract: "geometry.hlr_projection.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Project a colored mesh collection through clipping, Fast HLR, Fast Mesh Shadow, and default arc fitting.";
    };
    readonly "geometry.mesh_illustration_geometry.a0": {
        readonly identity: "geometry.mesh_illustration_geometry.a0";
        readonly requestContract: "geometry.mesh_illustration_geometry.request.a0";
        readonly resultContract: "geometry.mesh_illustration_geometry.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "Return ordered shaded illustration geometry without generating SVG. Does not compute HLR.";
    };
    readonly "geometry.mesh_illustration_geometry.b0": {
        readonly identity: "geometry.mesh_illustration_geometry.b0";
        readonly requestContract: "geometry.mesh_illustration_geometry.request.b0";
        readonly resultContract: "geometry.mesh_illustration_geometry.result.b0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "Return renderer-neutral B0 geometry for a colored mesh collection.";
    };
    readonly "geometry.mesh_illustration_geometry.c0": {
        readonly identity: "geometry.mesh_illustration_geometry.c0";
        readonly requestContract: "geometry.mesh_illustration_geometry.request.c0";
        readonly resultContract: "geometry.mesh_illustration_geometry.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "Return renderer-neutral C0 geometry with chained arc-fitted paths and outer/hole regions.";
    };
    readonly "geometry.mesh_illustration.a0": {
        readonly identity: "geometry.mesh_illustration.a0";
        readonly requestContract: "geometry.mesh_illustration.request.a0";
        readonly resultContract: "geometry.mesh_illustration.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Render colored meshes to the existing deterministic A0 SVG result without JavaScript.";
    };
    readonly "geometry.mesh_illustration.b0": {
        readonly identity: "geometry.mesh_illustration.b0";
        readonly requestContract: "geometry.mesh_illustration.request.b0";
        readonly resultContract: "geometry.mesh_illustration.result.b0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Render a colored mesh collection with optional deterministic half-space clipping.";
    };
    readonly "geometry.mesh_illustration.c0": {
        readonly identity: "geometry.mesh_illustration.c0";
        readonly requestContract: "geometry.mesh_illustration.request.c0";
        readonly resultContract: "geometry.mesh_illustration.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "hlr_projection";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.hlr-projection+json"];
            readonly max_bytes: 67108864;
        }, {
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Render a colored mesh collection with optional clipping and default arc-fitted linework.";
    };
    readonly "geometry.model_bounds.a0": {
        readonly identity: "geometry.model_bounds.a0";
        readonly requestContract: "geometry.model_bounds.options.a0";
        readonly resultContract: "geometry.model_bounds.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Compute axis-aligned model bounds from the required raw model attachment. STEP input uses RFC 2045 MIME-value parsing; valid unknown parameters are ignored. New producers use model/step; application/step remains an input compatibility spelling.";
    };
    readonly "geometry.model_hlr_projection.a0": {
        readonly identity: "geometry.model_hlr_projection.a0";
        readonly requestContract: "geometry.hlr_projection.options.a0";
        readonly resultContract: "geometry.hlr_projection.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Project STEP model bytes through Fast HLR. STEP input uses RFC 2045 MIME-value parsing, ignores valid unknown parameters, and retains application/step compatibility; new producers use model/step.";
    };
    readonly "geometry.model_hlr_projection.c0": {
        readonly identity: "geometry.model_hlr_projection.c0";
        readonly requestContract: "geometry.model_hlr_projection.request.c0";
        readonly resultContract: "geometry.model_hlr_projection.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Project a STEP model through Fast HLR, Fast Mesh Shadow, and default arc fitting.";
    };
    readonly "geometry.model_illustration_geometry.a0": {
        readonly identity: "geometry.model_illustration_geometry.a0";
        readonly requestContract: "geometry.model_illustration_geometry.request.a0";
        readonly resultContract: "geometry.model_illustration_geometry.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "Import or lower one source and return renderer-neutral illustration geometry. STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.";
    };
    readonly "geometry.model_illustration_geometry.b0": {
        readonly identity: "geometry.model_illustration_geometry.b0";
        readonly requestContract: "geometry.model_illustration_geometry.request.b0";
        readonly resultContract: "geometry.model_illustration_geometry.result.b0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.";
    };
    readonly "geometry.model_illustration_geometry.c0": {
        readonly identity: "geometry.model_illustration_geometry.c0";
        readonly requestContract: "geometry.model_illustration_geometry.request.c0";
        readonly resultContract: "geometry.model_illustration_geometry.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "illustration_geometry";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.illustration-geometry+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits renderer-neutral C0 geometry with arc-fitted paths and outer/hole regions.";
    };
    readonly "geometry.model_illustration.a0": {
        readonly identity: "geometry.model_illustration.a0";
        readonly requestContract: "geometry.model_illustration.request.a0";
        readonly resultContract: "geometry.model_illustration.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "Import or lower one source and return a complete deterministic SVG illustration. STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.";
    };
    readonly "geometry.model_illustration.b0": {
        readonly identity: "geometry.model_illustration.b0";
        readonly requestContract: "geometry.model_illustration.request.b0";
        readonly resultContract: "geometry.model_illustration.result.b0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. New source summaries use model/step; application/step remains readable for compatibility.";
    };
    readonly "geometry.model_illustration.c0": {
        readonly identity: "geometry.model_illustration.c0";
        readonly requestContract: "geometry.model_illustration.request.c0";
        readonly resultContract: "geometry.model_illustration.result.c0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: false;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "STEP input uses RFC 2045 MIME-value parsing and ignores valid unknown parameters. Emits SVG with arc-fitted paths by default.";
    };
    readonly "geometry.model_tessellation.a0": {
        readonly identity: "geometry.model_tessellation.a0";
        readonly requestContract: "geometry.model_tessellation.request.a0";
        readonly resultContract: "geometry.model_tessellation.result.a0";
        readonly runtimeAvailable: true;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "model";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [{
            readonly name: "mesh_collection";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.mesh-collection+json"];
            readonly max_bytes: 268435456;
        }];
        readonly documentation: "Tessellate STEP bytes to bounded colored meshes for native GPU and illustration consumers. STEP input uses RFC 2045 MIME-value parsing, ignores valid unknown parameters, and retains application/step compatibility; new producers use model/step.";
    };
    readonly "geometry.step_topology.analyze_recovery.a0": {
        readonly identity: "geometry.step_topology.analyze_recovery.a0";
        readonly requestContract: "geometry.step_topology.analyze_recovery.request.a0";
        readonly resultContract: "geometry.step_topology.analyze_recovery.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.apply_hierarchy.a0": {
        readonly identity: "geometry.step_topology.apply_hierarchy.a0";
        readonly requestContract: "geometry.step_topology.apply_hierarchy.request.a0";
        readonly resultContract: "geometry.step_topology.apply_hierarchy.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.apply_logical_groups.a0": {
        readonly identity: "geometry.step_topology.apply_logical_groups.a0";
        readonly requestContract: "geometry.step_topology.apply_logical_groups.request.a0";
        readonly resultContract: "geometry.step_topology.apply_logical_groups.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.apply_metadata_probes.a0": {
        readonly identity: "geometry.step_topology.apply_metadata_probes.a0";
        readonly requestContract: "geometry.step_topology.apply_metadata_probes.request.a0";
        readonly resultContract: "geometry.step_topology.apply_metadata_probes.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.checkpoint_edit_journal.a0": {
        readonly identity: "geometry.step_topology.checkpoint_edit_journal.a0";
        readonly requestContract: "geometry.step_topology.checkpoint_edit_journal.request.a0";
        readonly resultContract: "geometry.step_topology.checkpoint_edit_journal.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [{
            readonly name: "edit_journal";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.step-topology-edit-journal"];
            readonly max_bytes: 67108864;
        }];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.close.a0": {
        readonly identity: "geometry.step_topology.close.a0";
        readonly requestContract: "geometry.step_topology.close.request.a0";
        readonly resultContract: "geometry.step_topology.close.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.inspect.a0": {
        readonly identity: "geometry.step_topology.inspect.a0";
        readonly requestContract: "geometry.step_topology.inspect.request.a0";
        readonly resultContract: "geometry.step_topology.inspect.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [{
            readonly name: "topology_table";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.step-topology-table"];
            readonly max_bytes: 134217728;
        }];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.open.a0": {
        readonly identity: "geometry.step_topology.open.a0";
        readonly requestContract: "geometry.step_topology.open.request.a0";
        readonly resultContract: "geometry.step_topology.open.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "step";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "STEP input uses RFC 2045 MIME-value parsing; valid unknown parameters are ignored and application/step remains an input compatibility spelling.";
    };
    readonly "geometry.step_topology.render.a0": {
        readonly identity: "geometry.step_topology.render.a0";
        readonly requestContract: "geometry.step_topology.render.request.a0";
        readonly resultContract: "geometry.step_topology.render.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [{
            readonly name: "glb";
            readonly required: true;
            readonly media_types: readonly ["model/gltf-binary"];
            readonly max_bytes: 268435456;
        }, {
            readonly name: "topology_binding_table";
            readonly required: false;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.step-topology-binding-table"];
            readonly max_bytes: 134217728;
        }];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.resolve_hit.a0": {
        readonly identity: "geometry.step_topology.resolve_hit.a0";
        readonly requestContract: "geometry.step_topology.resolve_hit.request.a0";
        readonly resultContract: "geometry.step_topology.resolve_hit.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [];
        readonly documentation: "";
    };
    readonly "geometry.step_topology.restore.a0": {
        readonly identity: "geometry.step_topology.restore.a0";
        readonly requestContract: "geometry.step_topology.restore.request.a0";
        readonly resultContract: "geometry.step_topology.restore.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: true;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [{
            readonly name: "source";
            readonly required: true;
            readonly media_types: readonly ["application/step", "model/step"];
            readonly max_bytes: 268435456;
        }, {
            readonly name: "state_artifact";
            readonly required: true;
            readonly media_types: readonly ["application/vnd.wavenumber.geometer.step-topology-edit-journal"];
            readonly max_bytes: 67108864;
        }];
        readonly outputAttachments: readonly [];
        readonly documentation: "The STEP source uses RFC 2045 MIME-value parsing and ignores valid unknown parameters; journal descriptor and digest matching remain exact.";
    };
    readonly "geometry.step_topology.save.a0": {
        readonly identity: "geometry.step_topology.save.a0";
        readonly requestContract: "geometry.step_topology.save.request.a0";
        readonly resultContract: "geometry.step_topology.save.result.a0";
        readonly runtimeAvailable: false;
        readonly nativeRuntimeAvailable: false;
        readonly runtimeDispatch: "logical_dto";
        readonly inputAttachments: readonly [];
        readonly outputAttachments: readonly [{
            readonly name: "state_artifact";
            readonly required: true;
            readonly media_types: readonly ["application/step", "application/vnd.opencascade.xbf", "application/vnd.opencascade.xml-xcaf", "application/vnd.wavenumber.geometer.step-topology-sidecar+json", "model/step"];
            readonly max_bytes: 536870912;
        }];
        readonly documentation: "";
    };
};
export type OperationIdentity = keyof typeof operationCatalog;
export type ModelBoundsInputMediaType = (typeof operationCatalog)["geometry.model_bounds.a0"]["inputAttachments"][0]["media_types"][number];
