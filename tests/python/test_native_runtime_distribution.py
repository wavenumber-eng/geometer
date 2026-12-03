from __future__ import annotations

import zipfile
from pathlib import Path

import pytest

import occt_lock
import package_release_artifacts
from package_release_artifacts import is_native_runtime_file
from validate_release_artifacts import LICENSE_NAMES, validate_native


ROOT = Path(__file__).resolve().parents[2]
HELPER_NAMES = sorted(
    ["geometer.build-attestation.json", "geometer.exe", *(f"licenses/{name}" for name in LICENSE_NAMES)]
)


def _helper_dist(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, **build: object) -> tuple[Path, list[Path]]:
    native = tmp_path / "static-crt" / "native" / "windows-x64"
    native.mkdir(parents=True)
    (native / "geometer.exe").write_bytes(b"helper fixture; never executed")
    (native / "geometer.build-attestation.json").write_bytes(b'{"fixture": true}\n')
    (native / "geometer_hlr_preview.exe").write_bytes(b"not part of the helper closure")
    licenses = tmp_path / "licenses"
    licenses.mkdir()
    sources = {}
    for name in sorted(LICENSE_NAMES):
        (licenses / name).write_text(f"{name} fixture\n", encoding="utf-8")
        sources[name] = licenses / name
    monkeypatch.setattr(package_release_artifacts, "require_license_sources", lambda platform: sources)
    receipt = {
        "build_provenance_attested": build.pop("attested", True),
        "build": {
            "platform": "windows",
            "arch": "x64",
            "build_type": "Release",
            "occt": {"profile_sha256": package_release_artifacts.helper_occt_profile_sha256("windows-x64")},
            **build,
        },
    }
    validated: list[Path] = []

    def load(executable: Path) -> dict[str, object]:
        validated.append(executable)
        return receipt

    monkeypatch.setattr(package_release_artifacts, "load_and_validate_attestation", load)
    return tmp_path / "static-crt", validated


def test_helper_packager_writes_the_exact_eight_file_closure(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    dist_root, validated = _helper_dist(tmp_path, monkeypatch)
    output = tmp_path / "geometer-helper-2026.11.22-windows-x64.zip"

    files = package_release_artifacts.runtime_files("helper", "windows-x64", dist_root)
    package_release_artifacts.write_archive(output, files)

    assert validated == [dist_root / "native" / "windows-x64" / "geometer.exe"]
    with zipfile.ZipFile(output) as archive:
        assert archive.namelist() == HELPER_NAMES
        assert archive.getinfo("geometer.exe").external_attr >> 16 == 0o755
        assert archive.getinfo("geometer.exe").date_time == package_release_artifacts.FIXED_ZIP_TIME
    assert output.with_suffix(".zip.sha256").read_text(encoding="utf-8").endswith(f"  {output.name}\n")


@pytest.mark.parametrize(
    ("build", "message"),
    [
        ({"attested": False}, "absent/stale or source is dirty"),
        ({"build_type": "Debug"}, "Release build"),
        ({"arch": "arm64"}, "Release build for the selected native host"),
        ({"occt": {"profile_sha256": "dynamic"}}, "static OCCT profile"),
    ],
)
def test_helper_packager_refuses_unqualified_executable(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, build: dict[str, object], message: str
) -> None:
    if build.get("occt") == {"profile_sha256": "dynamic"}:
        profile = occt_lock.profile_for_selector(
            occt_lock.load_lock(), kind="native", platform="windows-x64", msvc_runtime="dynamic"
        )
        build = {"occt": {"profile_sha256": profile["archive"]["profile_sha256"]}}
    dist_root, _ = _helper_dist(tmp_path, monkeypatch, **build)

    with pytest.raises(ValueError, match=message):
        package_release_artifacts.runtime_files("helper", "windows-x64", dist_root)
    with pytest.raises(ValueError, match="--platform is required"):
        package_release_artifacts.runtime_files("helper", None, dist_root)


def _write_native_archive(path: Path, extra_names: tuple[str, ...] = ()) -> None:
    names = {
        "geometer.exe",
        "geometer.build-attestation.json",
        *(f"licenses/{name}" for name in LICENSE_NAMES),
        *extra_names,
    }
    with zipfile.ZipFile(path, "w") as archive:
        for name in sorted(names):
            archive.writestr(name, b"governed test payload")


def test_native_runtime_file_filter_excludes_static_libraries(tmp_path: Path) -> None:
    executable = tmp_path / "geometer.exe"
    static_library = tmp_path / "geometer.lib"
    unix_archive = tmp_path / "libgeometer.a"
    executable.write_bytes(b"exe")
    static_library.write_bytes(b"lib")
    unix_archive.write_bytes(b"archive")

    assert is_native_runtime_file(executable)
    assert not is_native_runtime_file(static_library)
    assert not is_native_runtime_file(unix_archive)


def test_native_runtime_validator_accepts_archive_without_static_library(tmp_path: Path) -> None:
    archive = tmp_path / "native-windows-x64.zip"
    _write_native_archive(archive)

    validate_native(archive)


@pytest.mark.parametrize("library_name", ["geometer.lib", "libgeometer.a"])
def test_native_runtime_validator_rejects_static_library(tmp_path: Path, library_name: str) -> None:
    archive = tmp_path / "native-windows-x64.zip"
    _write_native_archive(archive, (library_name,))

    with pytest.raises(ValueError, match="build-only static libraries"):
        validate_native(archive)


def test_native_build_does_not_copy_static_library_to_dist() -> None:
    cmake = (ROOT / "src/cpp/lib/CMakeLists.txt").read_text(encoding="utf-8")

    assert "Copying geometer_lib to dist/native" not in cmake
    assert '"${GEOMETER_NATIVE_DIST_DIR}/libgeometer.a"' not in cmake


def test_release_workflow_uses_filtered_native_runtime_packager() -> None:
    workflow = (ROOT / ".github/workflows/release-candidate.yml").read_text(encoding="utf-8")
    candidate = (ROOT / "scripts/build_release_candidate.py").read_text(encoding="utf-8")

    assert "scripts/build_release_candidate.py" in workflow
    assert '"package_release_artifacts.py"' in candidate
    assert '"native"' in candidate
    assert "make_archive('out/native-" not in workflow
    assert '"wasm"' in candidate
    assert "out/release-candidate/wasm/wasm-dist.zip" in workflow
    assert "shutil.make_archive('out/wasm-dist'" not in workflow
