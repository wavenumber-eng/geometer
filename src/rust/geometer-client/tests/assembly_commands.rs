use std::fs;
use std::path::PathBuf;

use geometer_client::{run_glb_assembly, run_step_assembly};

fn executable() -> PathBuf {
    if let Ok(path) = std::env::var("GEOMETER_EXECUTABLE") {
        return PathBuf::from(path);
    }
    let platform = match (std::env::consts::OS, std::env::consts::ARCH) {
        ("windows", "x86_64") => "windows-x64",
        ("macos", "aarch64") => "macos-arm64",
        ("linux", "aarch64") => "linux-arm64",
        ("linux", "x86_64") => "linux-x64",
        other => panic!("unsupported native test platform: {other:?}"),
    };
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..")
        .join("..");
    let built = root.join(format!(
        "build-native-{platform}/src/cpp/cli/geometer{}",
        std::env::consts::EXE_SUFFIX
    ));
    if built.is_file() {
        return built;
    }
    root.join(format!(
        "dist/native/{platform}/geometer{}",
        std::env::consts::EXE_SUFFIX
    ))
}

#[test]
fn runs_step_and_glb_assembly_commands() {
    let exe = executable();
    assert!(
        exe.is_file(),
        "missing geometer executable at {}",
        exe.display()
    );

    let dir = std::env::temp_dir().join(format!(
        "geometer-client-assembly-test-{}",
        std::process::id()
    ));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).expect("create temp dir");

    let step_manifest = dir.join("step.json");
    let step_out = dir.join("out.step");
    fs::write(
        &step_manifest,
        r#"{
            "schema": "geometer.step_assembly.a0",
            "name": "client_test",
            "protocol": "ap242",
            "definitions": [{"id": "ball", "kind": "sphere", "radius_mm": 1.5}],
            "occurrences": [{"definition": "ball", "name": "B1",
                             "transform": [2,0,0,0, 0,2,0,0, 0,0,2,0, 0,0,0,1]}]
        }"#,
    )
    .expect("write step manifest");
    let step_res = run_step_assembly(&exe, &step_manifest, &step_out).expect("step-assembly");
    assert!(step_res.diagnostics.is_empty());
    let step_bytes = fs::read(&step_out).expect("read step");
    assert!(step_bytes.starts_with(b"ISO-10303-21;"));

    let glb_manifest = dir.join("glb.json");
    let glb_out = dir.join("out.glb");
    fs::write(
        &glb_manifest,
        r#"{
            "schema": "geometer.glb_assembly.a0",
            "name": "client_glb",
            "compression": "draco",
            "extras": {"origin": "rust_test"},
            "definitions": [{
                "id": "slab",
                "kind": "extrusion",
                "z0_mm": 0.0,
                "z1_mm": 1.6,
                "color": [0.1, 0.5, 0.2],
                "shapes": [{"outer": {"points": [[0,0],[10,0],[10,8],[0,8]]}}]
            }],
            "occurrences": [{
                "definition": "slab",
                "name": "board",
                "transform": [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
                "extras": {"occurrence": "board"}
            }]
        }"#,
    )
    .expect("write glb manifest");
    let glb_res = run_glb_assembly(&exe, &glb_manifest, &glb_out).expect("glb-assembly");
    assert!(glb_res.diagnostics.is_empty());
    let glb_bytes = fs::read(&glb_out).expect("read glb");
    assert!(glb_bytes.starts_with(b"glTF"));

    let _ = fs::remove_dir_all(&dir);
}
