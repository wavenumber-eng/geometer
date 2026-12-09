use geometer_micro_step::{
    MicroStepBuildOptions, StepAnnulus, StepArcSegment, StepBody, StepDisk, StepExtrusionProfile,
    StepRing, StepSchema, StepShape2D, build_micro_step, parse_hex_color,
};

#[test]
fn emits_ap242_and_ap214_with_transparency_and_instancing() {
    let plate = StepRing::polygon(vec![[0.0, 0.0], [20.0, 0.0], [20.0, 10.0], [0.0, 10.0]])
        .expect("valid rectangle");
    let hole = StepRing::new(
        vec![[6.0, 5.0], [4.0, 5.0]],
        vec![
            Some(StepArcSegment::new([5.0, 5.0], true)),
            Some(StepArcSegment::new([5.0, 5.0], true)),
        ],
    )
    .expect("valid circular hole");
    let substrate = StepBody::leaf(
        "substrate",
        [0.16, 0.42, 0.22],
        -1.6,
        0.0,
        vec![StepShape2D::Profile(StepExtrusionProfile {
            outer: plate,
            holes: vec![hole],
        })],
    );
    let mask = StepBody::leaf(
        "mask",
        parse_hex_color(Some("#245DA5"), [0.0; 3]),
        0.0,
        0.015,
        vec![
            StepShape2D::Disk(StepDisk {
                cx: 2.0,
                cy: 2.0,
                radius: 0.5,
            }),
            StepShape2D::Disk(StepDisk {
                cx: 8.0,
                cy: 2.0,
                radius: 0.5,
            }),
            StepShape2D::Annulus(StepAnnulus {
                cx: 15.0,
                cy: 5.0,
                outer_radius: 1.0,
                inner_radius: 0.4,
            }),
        ],
    )
    .with_opacity(0.65);

    let (ap242, stats242) = build_micro_step(
        "board",
        &[substrate.clone(), mask.clone()],
        MicroStepBuildOptions::default(),
    )
    .expect("AP242 build");
    assert!(ap242.contains("AP242_MANAGED_MODEL_BASED_3D_ENGINEERING_MIM_LF"));
    assert!(ap242.contains("SURFACE_STYLE_TRANSPARENT(0.35)"));
    assert!(ap242.contains("NEXT_ASSEMBLY_USAGE_OCCURRENCE"));
    assert_eq!(stats242.prototype_count, 1);
    assert_eq!(stats242.instance_count, 2);

    let (ap214, stats214) = build_micro_step(
        "board",
        &[substrate, mask],
        MicroStepBuildOptions {
            schema: StepSchema::Ap214,
            ..Default::default()
        },
    )
    .expect("AP214 build");
    assert!(ap214.contains("AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }"));
    assert!(ap214.contains("SURFACE_STYLE_TRANSPARENT(0.35)"));
    assert_eq!(stats214.schema, StepSchema::Ap214);
}

#[test]
fn rejects_non_positive_thickness() {
    let body = StepBody::leaf(
        "flat",
        [0.5, 0.5, 0.5],
        1.0,
        1.0,
        vec![StepShape2D::Disk(StepDisk {
            cx: 0.0,
            cy: 0.0,
            radius: 1.0,
        })],
    );
    let err = build_micro_step("flat", &[body], MicroStepBuildOptions::default())
        .expect_err("flat extrusion should fail");
    assert!(err.to_string().contains("z1 > z0"));
}

#[test]
fn parse_hex_color_handles_non_ascii_without_panicking() {
    let fallback = [0.25, 0.5, 0.75];
    assert_eq!(parse_hex_color(Some("€"), fallback), fallback);
    assert_eq!(parse_hex_color(Some("€€"), fallback), fallback);
    assert_eq!(parse_hex_color(Some("#€€"), fallback), fallback);
    assert_eq!(
        parse_hex_color(Some("#f08"), fallback),
        [1.0, 0.0, 136.0 / 255.0]
    );
}

#[test]
fn escapes_backslashes_and_apostrophes_in_step_strings() {
    let body = StepBody::leaf(
        r"part\A'1",
        [0.5, 0.5, 0.5],
        0.0,
        1.0,
        vec![StepShape2D::Disk(StepDisk {
            cx: 0.0,
            cy: 0.0,
            radius: 1.0,
        })],
    );
    let (step, _) = build_micro_step(r"model\root", &[body], MicroStepBuildOptions::default())
        .expect("build with backslash");
    assert!(step.contains(r"'part\\A''1'"), "missing escaped body name");
    assert!(
        step.contains(r"'model\\root'"),
        "missing escaped model name"
    );
}
