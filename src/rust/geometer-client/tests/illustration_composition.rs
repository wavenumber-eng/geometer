//! Native executable composition checks for mirror and HLR linework toggles.
use geometer_client::{
    GeometerClient, GeometerClientError, ModelHlrProjectionRequest, ModelTessellationRequest,
    contracts::*,
};
use std::path::{Path, PathBuf};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

fn executable() -> PathBuf {
    let platform = match (std::env::consts::OS, std::env::consts::ARCH) {
        ("windows", "x86_64") => "windows-x64",
        ("macos", "aarch64") => "macos-arm64",
        ("linux", "aarch64") => "linux-arm64",
        ("linux", "x86_64") => "linux-x64",
        other => panic!("unsupported native test platform: {other:?}"),
    };
    std::env::var_os("GEOMETER_EXECUTABLE")
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            root().join(format!(
                "dist/native/{platform}/geometer{}",
                std::env::consts::EXE_SUFFIX
            ))
        })
}

async fn projection(
    client: &GeometerClient,
    step: &[u8],
    view: &MeshIllustrationView,
) -> HlrProjectionResultA0 {
    let mut options = decode_hlr_projection_options_a0_json(
        br#"{
        "projection_algorithm":"fast", "outline_algorithm":"fast-mesh-shadow",
        "strip_root_placement":true,
        "output_outline":true, "output_detail":true, "output_bbox":false,
        "fast":{"include_hidden":false,"crease_angle_rad":0.4363323129985824}
    }"#,
    )
    .unwrap();
    options.views = Some(vec![HlrViewSpec {
        id: "preview".into(),
        direction: view.direction,
        up: view.up,
    }]);
    client
        .model_hlr_projection(ModelHlrProjectionRequest {
            model: step.to_vec(),
            media_type: "application/step".into(),
            options,
        })
        .await
        .unwrap()
}

#[tokio::test]
async fn native_composition_matches_browser_for_views_mirror_and_line_toggles() {
    let client = GeometerClient::spawn(executable(), "composition-test", "a0")
        .await
        .unwrap();
    let step =
        std::fs::read(root().join("tests/fixtures/step/embedded_models/SOT-23.STEP")).unwrap();
    let meshes = client
        .model_tessellation(ModelTessellationRequest::step(step.clone()))
        .await
        .unwrap()
        .mesh_collection
        .meshes;
    let direction = [0.4, 0.7, 1.0];
    let mut input = MeshIllustrationInputA0 {
        schema: "geometry.mesh_illustration.input.a0".into(),
        meshes,
        view: MeshIllustrationView {
            direction,
            up: [0.0, 1.0, 0.0],
            mirror_x: None,
        },
        style: Some(
            decode_mesh_illustration_style_a0_json(
                br##"{
                "show_outlines":false,"show_creases":false,
                "outline_color":"#17252c","crease_color":"#ab3421",
                "outline_width":0.006,"crease_width":0.0033
            }"##,
            )
            .unwrap(),
        ),
        prepare: None,
        svg: None,
    };
    let hlr = projection(&client, &step, &input.view).await;
    assert!(!hlr.views[0].modes.outline.segments.is_empty());
    assert!(!hlr.views[0].modes.detail.segments.is_empty());
    for (mirror, outline, detail) in [(false, false, false), (true, true, true)] {
        input.view.mirror_x = Some(mirror);
        let style = input.style.as_mut().unwrap();
        style.show_hlr_outline = Some(outline);
        style.show_hlr_detail = Some(detail);
        let result = client
            .mesh_illustration_with_hlr_a0(input.clone(), hlr.clone())
            .await
            .unwrap();
        assert_geometry(&client, &input, &hlr, &result).await;
        assert_eq!(
            result.stats.outlines as usize,
            if outline {
                hlr.views[0].modes.outline.segments.len()
            } else {
                0
            }
        );
        assert_eq!(
            result.stats.details as usize,
            if detail {
                hlr.views[0].modes.detail.segments.len()
            } else {
                0
            }
        );
        assert_eq!(result.stats.creases, 0);
        assert_eq!(
            result,
            client
                .mesh_illustration_with_hlr_a0(input.clone(), hlr.clone())
                .await
                .unwrap()
        );
        if !outline && !detail {
            assert_eq!(
                result,
                client.mesh_illustration_a0(input.clone()).await.unwrap()
            );
        }
    }
    rejects_mismatches(&client, &input, &hlr).await;
    client.close().await.unwrap();
}

async fn assert_geometry(
    client: &GeometerClient,
    input: &MeshIllustrationInputA0,
    hlr: &HlrProjectionResultA0,
    result: &MeshIllustrationResultA0,
) {
    let geometry_input = MeshIllustrationGeometryInputA0 {
        schema: "geometry.mesh_illustration_geometry.input.a0".into(),
        length_unit: "millimeter".into(),
        meshes: input.meshes.clone(),
        view: input.view.clone(),
        prepare: input.prepare.clone(),
        style: input.style.clone(),
    };
    let geometry = client
        .mesh_illustration_geometry_with_hlr_a0(geometry_input.clone(), hlr.clone())
        .await
        .unwrap();
    assert_eq!(geometry.stats, result.stats);
    assert_eq!(geometry.warnings, result.warnings);
    assert_eq!(geometry.view, input.view);
    assert_eq!(
        geometry.lines.len(),
        (result.stats.outlines + result.stats.details) as usize
    );
    assert!(
        !serde_json::to_value(&geometry)
            .unwrap()
            .as_object()
            .unwrap()
            .contains_key("svg")
    );
    if result.stats.outlines == 0 && result.stats.details == 0 {
        assert_eq!(
            geometry,
            client
                .mesh_illustration_geometry_a0(geometry_input)
                .await
                .unwrap()
        );
    }
}

async fn rejects_mismatches(
    client: &GeometerClient,
    input: &MeshIllustrationInputA0,
    hlr: &HlrProjectionResultA0,
) {
    let mut wrong = hlr.clone();
    wrong.views[0].direction = [1.0, 0.0, 0.0];
    assert!(matches!(
        client
            .mesh_illustration_with_hlr_a0(input.clone(), wrong)
            .await,
        Err(GeometerClientError::Operation { .. })
    ));
    let mut wrong = hlr.clone();
    wrong.views.push(wrong.views[0].clone());
    assert!(matches!(
        client
            .mesh_illustration_with_hlr_a0(input.clone(), wrong)
            .await,
        Err(GeometerClientError::Operation { .. })
    ));
    let mut wrong = hlr.clone();
    wrong.views[0].modes.detail.arcs.push(ProjectedArc {
        start: [0.0, 0.0],
        end: [1.0, 1.0],
        center: [0.0, 1.0],
        radius: 1.0,
        extent_rad: 1.57,
        ccw: true,
        full_circle: false,
    });
    assert!(matches!(
        client
            .mesh_illustration_with_hlr_a0(input.clone(), wrong)
            .await,
        Err(GeometerClientError::Operation { .. })
    ));
    let mut wrong = hlr.clone();
    wrong.units = "meters".into();
    assert!(matches!(
        client
            .mesh_illustration_with_hlr_a0(input.clone(), wrong)
            .await,
        Err(GeometerClientError::Contract(_))
    ));
    assert!(
        client
            .mesh_illustration_with_hlr_a0(input.clone(), hlr.clone())
            .await
            .is_ok()
    );
}

#[tokio::test]
async fn mesh_illustration_c0_and_geometry_c0_support_all_line_modes_and_hlr() {
    let client = GeometerClient::spawn(executable(), "c0-mesh-illustration-test", "a0")
        .await
        .unwrap();
    let step =
        std::fs::read(root().join("tests/fixtures/step/embedded_models/SOT-23.STEP")).unwrap();
    let collection = client
        .model_tessellation(ModelTessellationRequest::step(step))
        .await
        .unwrap()
        .mesh_collection;
    let view = MeshIllustrationView {
        direction: [0.4, 0.7, 1.0],
        up: [0.0, 1.0, 0.0],
        mirror_x: None,
    };
    let style = decode_mesh_illustration_style_a0_json(
        br##"{
            "show_outlines":false,"show_creases":false,
            "show_hlr_outline":true,"show_hlr_detail":true
        }"##,
    )
    .unwrap();

    for line_mode in [
        IllustrationLineModeC0::Lines,
        IllustrationLineModeC0::Arcs,
        IllustrationLineModeC0::Curves,
    ] {
        assert_mesh_c0_line_mode(&client, &collection, &view, &style, line_mode).await;
    }
    client.close().await.unwrap();
}

async fn mesh_hlr_c0(
    client: &GeometerClient,
    collection: &MeshCollectionA0,
    view: &MeshIllustrationView,
    curves: Option<IllustrationCurveOptionsC0>,
) -> HlrProjectionResultC0 {
    let hlr = client
        .mesh_hlr_projection_c0(
            collection.clone(),
            MeshHlrProjectionRequestC0 {
                schema: "geometry.mesh_hlr_projection.request.c0".into(),
                views: Some(vec![HlrViewSpec {
                    id: "preview".into(),
                    direction: view.direction,
                    up: view.up,
                }]),
                output_outline: Some(true),
                output_detail: Some(true),
                output_bbox: Some(false),
                model_transform: None,
                round_digits: None,
                fast: Some(
                    decode_json::<FastHlrOptionsA0>(br#"{"include_hidden":false}"#).unwrap(),
                ),
                clipping: None,
                curves,
            },
        )
        .await
        .unwrap();
    assert_eq!(hlr.views.len(), 1);
    assert!(!hlr.views[0].modes.outline.paths.is_empty());
    hlr
}

async fn assert_mesh_c0_line_mode(
    client: &GeometerClient,
    collection: &MeshCollectionA0,
    view: &MeshIllustrationView,
    style: &MeshIllustrationStyleA0,
    line_mode: IllustrationLineModeC0,
) {
    let curves = Some(IllustrationCurveOptionsC0 {
        line_mode: Some(line_mode.clone()),
        arc_tolerance_mm: Some(0.005),
    });
    let hlr = mesh_hlr_c0(client, collection, view, curves.clone()).await;

    let svg_input = MeshIllustrationInputC0 {
        schema: "geometry.mesh_illustration.input.c0".into(),
        meshes: collection.meshes.clone(),
        view: view.clone(),
        prepare: None,
        style: Some(style.clone()),
        svg: None,
        clipping: None,
        curves: curves.clone(),
    };
    let geom_input = MeshIllustrationGeometryInputC0 {
        schema: "geometry.mesh_illustration_geometry.input.c0".into(),
        length_unit: "millimeter".into(),
        meshes: collection.meshes.clone(),
        view: view.clone(),
        prepare: None,
        style: Some(style.clone()),
        clipping: None,
        curves,
    };

    let standalone_svg = client
        .mesh_illustration_c0(svg_input.clone())
        .await
        .unwrap();
    assert!(standalone_svg.svg.contains("<svg"));
    let standalone_geom = client
        .mesh_illustration_geometry_c0(geom_input.clone())
        .await
        .unwrap();
    assert_eq!(standalone_geom.stats, standalone_svg.stats);

    let composed_svg = client
        .mesh_illustration_with_hlr_c0(svg_input, hlr.clone())
        .await
        .unwrap();
    assert!(composed_svg.svg.contains("<svg"));
    let composed_geom = client
        .mesh_illustration_geometry_with_hlr_c0(geom_input, hlr)
        .await
        .unwrap();
    assert_eq!(composed_geom.stats, composed_svg.stats);
    assert!(!composed_geom.surfaces.is_empty());
    assert!(!composed_geom.paths.is_empty());
    if line_mode == IllustrationLineModeC0::Lines {
        assert!(composed_geom.paths.iter().all(|path| {
            path.segs
                .iter()
                .all(|seg| matches!(seg, IllustrationPathSegmentC0::Line(_)))
        }));
    }
}

#[tokio::test]
async fn model_illustration_c0_and_hlr_c0_round_trip() {
    let client = GeometerClient::spawn(executable(), "c0-model-parity-test", "a0")
        .await
        .unwrap();
    let step =
        std::fs::read(root().join("tests/fixtures/step/embedded_models/SOT-23.STEP")).unwrap();
    let view = MeshIllustrationView {
        direction: [0.4, 0.7, 1.0],
        up: [0.0, 1.0, 0.0],
        mirror_x: None,
    };
    let source = ModelIllustrationSourceA0::ModelSource(ModelAttachmentIllustrationSourceA0 {
        kind: "model".into(),
        attachment: "model".into(),
        transform: None,
        material_override: None,
        tessellation: None,
    });

    assert_model_illustration_c0(&client, &source, &view, &step).await;
    assert_model_hlr_c0(&client, &view, &step).await;
    assert_mesh_c0_with_b0_hlr(&client, &view, &step).await;
    client.close().await.unwrap();

    assert_worker_client_c0(source, view, step);
}

async fn assert_model_illustration_c0(
    client: &GeometerClient,
    source: &ModelIllustrationSourceA0,
    view: &MeshIllustrationView,
    step: &[u8],
) {
    let svg_c0 = client
        .model_illustration_c0(
            geometer_client::ModelIllustrationRequest {
                schema: "geometry.model_illustration.request.c0".into(),
                source: source.clone(),
                view: view.clone(),
                prepare: None,
                linework: None,
                style: None,
                svg: None,
                work_limits: None,
                clipping: None,
            },
            Some(step.to_vec()),
        )
        .await
        .unwrap();
    assert!(svg_c0.svg.contains("<svg"));

    let geom_c0 = client
        .model_illustration_geometry_c0(
            geometer_client::ModelIllustrationGeometryRequest {
                schema: "geometry.model_illustration_geometry.request.c0".into(),
                source: source.clone(),
                view: view.clone(),
                prepare: None,
                linework: None,
                style: None,
                work_limits: None,
                clipping: None,
            },
            Some(step.to_vec()),
        )
        .await
        .unwrap();
    assert_eq!(geom_c0.geometry.stats, svg_c0.stats);
    let round_tripped: geometer_client::ModelIllustrationGeometryC0 =
        serde_json::from_slice(&serde_json::to_vec(&geom_c0).unwrap()).unwrap();
    assert_eq!(round_tripped.metadata.geometry, geom_c0.metadata.geometry);
    assert_eq!(round_tripped.metadata.stats, geom_c0.metadata.stats);
    assert_eq!(round_tripped.geometry.stats, geom_c0.geometry.stats);
    assert_eq!(
        round_tripped.geometry.surfaces.len(),
        geom_c0.geometry.surfaces.len()
    );
    assert_eq!(
        round_tripped.geometry.paths.len(),
        geom_c0.geometry.paths.len()
    );
}

fn empty_model_hlr_c0_request(schema: &str) -> ModelHlrProjectionRequestC0 {
    ModelHlrProjectionRequestC0 {
        schema: schema.into(),
        views: None,
        output_outline: None,
        output_detail: None,
        output_bbox: None,
        model_transform: None,
        strip_root_placement: None,
        round_digits: None,
        projection_algorithm: None,
        mesh_linear_deflection: None,
        mesh_angular_deflection: None,
        mesh_relative: None,
        mesh_deflection_mode: None,
        mesh_deflection_coefficient: None,
        outline_algorithm: None,
        fast: None,
        curves: None,
    }
}

async fn assert_model_hlr_c0(client: &GeometerClient, view: &MeshIllustrationView, step: &[u8]) {
    let mut request = empty_model_hlr_c0_request("geometry.model_hlr_projection.request.c0");
    request.views = Some(vec![HlrViewSpec {
        id: "preview".into(),
        direction: view.direction,
        up: view.up,
    }]);
    request.output_outline = Some(true);
    request.output_detail = Some(true);
    request.output_bbox = Some(false);
    request.fast = Some(decode_json::<FastHlrOptionsA0>(br#"{"include_hidden":false}"#).unwrap());
    request.curves = Some(geometer_client::IllustrationCurveOptions {
        line_mode: Some(geometer_client::IllustrationLineMode::Arcs),
        arc_tolerance_mm: Some(0.005),
    });
    let hlr_model_c0 = client
        .model_hlr_projection_c0(step.to_vec(), "model/step".into(), request)
        .await
        .unwrap();
    assert_eq!(hlr_model_c0.views.len(), 1);
    assert!(!hlr_model_c0.views[0].modes.outline.paths.is_empty());

    let bad_schema = client
        .model_hlr_projection_c0(
            step.to_vec(),
            "model/step".into(),
            empty_model_hlr_c0_request("geometry.wrong.schema"),
        )
        .await;
    assert!(matches!(bad_schema, Err(GeometerClientError::Contract(_))));

    let invalid_step_err = client
        .model_hlr_projection_c0(
            b"not-a-step-file".to_vec(),
            "model/step".into(),
            empty_model_hlr_c0_request("geometry.model_hlr_projection.request.c0"),
        )
        .await
        .unwrap_err();
    match &invalid_step_err {
        GeometerClientError::Operation { diagnostics, .. } => {
            assert!(!diagnostics.is_empty());
            let displayed = invalid_step_err.to_string();
            assert!(displayed.contains(&diagnostics[0].code));
            assert!(displayed.contains(&diagnostics[0].message));
        }
        other => panic!("expected Operation error, got {other:?}"),
    }
}

async fn assert_mesh_c0_with_b0_hlr(
    client: &GeometerClient,
    view: &MeshIllustrationView,
    step: &[u8],
) {
    let collection = client
        .model_tessellation(ModelTessellationRequest::step(step.to_vec()))
        .await
        .unwrap()
        .mesh_collection;
    let hlr_b0 = client
        .mesh_hlr_projection_b0(
            collection.clone(),
            MeshHlrProjectionRequestB0 {
                schema: "geometry.mesh_hlr_projection.request.b0".into(),
                views: Some(vec![HlrViewSpec {
                    id: "preview".into(),
                    direction: view.direction,
                    up: view.up,
                }]),
                output_outline: Some(true),
                output_detail: Some(true),
                output_bbox: Some(false),
                model_transform: None,
                round_digits: None,
                fast: Some(
                    decode_json::<FastHlrOptionsA0>(br#"{"include_hidden":false}"#).unwrap(),
                ),
                clipping: None,
            },
        )
        .await
        .unwrap();
    let style = decode_mesh_illustration_style_a0_json(
        br##"{
            "show_outlines":false,"show_creases":false,
            "show_hlr_outline":true,"show_hlr_detail":true
        }"##,
    )
    .unwrap();
    let svg_with_b0 = client
        .mesh_illustration_with_hlr_c0(
            MeshIllustrationInputC0 {
                schema: "geometry.mesh_illustration.input.c0".into(),
                meshes: collection.meshes.clone(),
                view: view.clone(),
                prepare: None,
                style: Some(style.clone()),
                svg: None,
                clipping: None,
                curves: None,
            },
            hlr_b0.clone(),
        )
        .await
        .unwrap();
    assert!(svg_with_b0.svg.contains("<svg"));
    let geom_with_b0 = client
        .mesh_illustration_geometry_with_hlr_c0(
            MeshIllustrationGeometryInputC0 {
                schema: "geometry.mesh_illustration_geometry.input.c0".into(),
                length_unit: "millimeter".into(),
                meshes: collection.meshes,
                view: view.clone(),
                prepare: None,
                style: Some(style),
                clipping: None,
                curves: None,
            },
            hlr_b0,
        )
        .await
        .unwrap();
    assert_eq!(geom_with_b0.stats, svg_with_b0.stats);
}

fn assert_worker_client_c0(
    source: ModelIllustrationSourceA0,
    view: MeshIllustrationView,
    step: Vec<u8>,
) {
    let runtime = geometer_client::runtime::GeometerRuntime::new(
        geometer_client::runtime::RuntimeConfig::new(geometer_client::runtime::Transport::Process(
            geometer_client::runtime::ExecutableSource::Explicit(executable()),
        )),
    )
    .unwrap();
    let lease = runtime.lease(|| ()).unwrap();
    let worker_svg = lease
        .worker()
        .run("model_illustration_c0", |worker_client| async move {
            worker_client
                .model_illustration_c0(
                    geometer_client::ModelIllustrationRequest {
                        schema: "geometry.model_illustration.request.c0".into(),
                        source,
                        view,
                        prepare: None,
                        linework: None,
                        style: None,
                        svg: None,
                        work_limits: None,
                        clipping: None,
                    },
                    Some(step),
                )
                .await
        })
        .unwrap();
    assert!(worker_svg.svg.contains("<svg"));
    drop(lease);
    runtime.finish().unwrap();
}
