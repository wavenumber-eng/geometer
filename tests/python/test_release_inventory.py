from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any
import zipfile

import pytest

import native_build_attestation as attestation
import occt_lock
from candidate_root import candidate_root_sha256, create_candidate_root
from ci_release_metadata import package_version, release_date, release_tag
from validate_release_artifacts import LICENSE_NAMES, validate_helper
from validate_release_inventory import (
    collect_assets,
    expected_asset_names,
    release_version,
    validate_native_wheel_pair,
)
from release_asset_names import helper_asset_name, validation_asset_name
from verify_release_inventory import verify_release


ROOT = Path(__file__).resolve().parents[2]
TEST_VERSION = package_version()
TEST_TAG = release_tag(TEST_VERSION)


def _profile_sha256(msvc_runtime: str) -> str:
    profile = occt_lock.profile_for_selector(
        occt_lock.load_lock(), kind="native", platform="windows-x64", msvc_runtime=msvc_runtime
    )
    return profile["archive"]["profile_sha256"]


def helper_receipt(executable: bytes, revision: str = "7" * 40) -> dict[str, Any]:
    return {
        "artifact": {"name": "geometer.exe", "sha256": hashlib.sha256(executable).hexdigest()},
        "build": {
            "arch": "x64",
            "build_type": "Release",
            "c_abi_version": 20261122,
            "compiler": {"authority": "cmake_compiler_id_and_version", "id": "MSVC", "version": "19.44.35221.0"},
            "generator": "Ninja",
            "geometer_version": TEST_VERSION,
            "occt": {
                "authority": attestation.OCCT_AUTHORITY,
                "profile_sha256": _profile_sha256("static"),
                "repo": attestation.OCCT_REPO,
                "tag": attestation.OCCT_TAG,
                "version": attestation.OCCT_VERSION,
            },
            "platform": "windows",
            "source": {"authority": attestation.SOURCE_AUTHORITY, "revision": revision, "tree_state": "clean"},
        },
        "producer": {
            "identity": attestation.PRODUCER_IDENTITY,
            "source": attestation.PRODUCER_SOURCE,
            "source_sha256": "c" * 64,
        },
        "schema": attestation.SCHEMA,
    }


def write_helper(path: Path, receipt: dict[str, Any], executable: bytes, extra: tuple[str, ...] = ()) -> Path:
    files = {
        "geometer.exe": executable,
        attestation.SIDECAR_NAME: attestation.canonical_json(receipt),
        **{f"licenses/{name}": b"governed license" for name in sorted(LICENSE_NAMES)},
        **{name: b"unexpected" for name in extra},
    }
    with zipfile.ZipFile(path, "w") as archive:
        for name, payload in sorted(files.items()):
            archive.writestr(name, payload)
    return path


def candidate_value(revision: str = "7" * 40) -> dict[str, object]:
    date_value = release_date(TEST_VERSION)
    return create_candidate_root(
        source_revision=revision,
        release_version=TEST_VERSION,
        release_date=date_value,
        abi_generation=int(date_value.replace("-", "")),
        expected_tag=TEST_TAG,
        occt_lock_sha256="5" * 64,
    )


def write_downloaded_release(root: Path, tag: str) -> tuple[Path, dict[str, object]]:
    entries = []
    for name in sorted(expected_asset_names(tag)):
        payload = name.encode()
        (root / name).write_bytes(payload)
        entries.append(
            {
                "name": name,
                "sha256": hashlib.sha256(payload).hexdigest(),
                "size": len(payload),
            }
        )
    candidate = candidate_value()
    inventory: dict[str, object] = {
        "assets": entries,
        "candidate_root": candidate,
        "candidate_root_sha256": candidate_root_sha256(candidate),
        "release_tag": tag,
        "release_version": release_version(tag),
        "schema": "wn.geometer.release_inventory.b0",
    }
    inventory_path = root / f"geometer-release-inventory-{tag}.json"
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    return inventory_path, inventory


def test_release_inventory_has_every_platform_product() -> None:
    names = expected_asset_names(TEST_TAG)
    assert len(names) == 23
    helper = helper_asset_name(TEST_VERSION, "windows-x64")
    assert helper == f"geometer-helper-{TEST_VERSION}-windows-x64.zip"
    assert helper in names
    # Promotion verifies exactly four `geometer-sdk-*` attestations; the helper is separate.
    assert sum(name.startswith("geometer-sdk-") and name.endswith(".zip") for name in names) == 4
    assert f"wn_geometer-{TEST_VERSION}-py3-none-win_amd64.whl" in names
    assert f"wn_geometer-{TEST_VERSION}-py3-none-manylinux_2_35_x86_64.whl" in names
    assert f"wn_geometer-{TEST_VERSION}-py3-none-manylinux_2_35_aarch64.whl" in names
    assert f"wn_geometer-{TEST_VERSION}-py3-none-macosx_11_0_arm64.whl" in names
    for platform_name in ("windows-x64", "linux-x64", "linux-arm64", "macos-arm64"):
        archive = f"geometer-sdk-{TEST_VERSION}-{platform_name}.zip"
        assert {archive, f"{archive}.sha256", f"{archive}.provenance.json"}.issubset(names)
    assert not any("illustration-demo" in name for name in names)
    assert validation_asset_name(TEST_TAG) in names


def test_release_inventory_normalizes_date_version() -> None:
    assert release_version("v2001-02-03") == "2001.2.3"
    assert release_version("v2001-02-03-2") == "2001.2.3.2"
    with pytest.raises(ValueError, match="date-version"):
        release_version("2001.2.3")
    with pytest.raises(ValueError, match="date-version"):
        release_version("v2001-02-03-2٢")


def test_release_inventory_rejects_duplicate_basenames(tmp_path: Path) -> None:
    for directory in (tmp_path / "one", tmp_path / "two"):
        directory.mkdir()
        (directory / "same.zip").write_bytes(b"payload")
    with pytest.raises(ValueError, match="duplicate"):
        collect_assets(tmp_path)


def test_release_inventory_requires_wheel_native_byte_identity(tmp_path: Path) -> None:
    native_path = tmp_path / "native.zip"
    wheel_path = tmp_path / "wheel.whl"
    with zipfile.ZipFile(native_path, "w") as archive:
        archive.writestr("geometer.exe", b"native")
        archive.writestr("geometer.build-attestation.json", b"attestation")
    with zipfile.ZipFile(wheel_path, "w") as archive:
        archive.writestr("geometer/native/windows-x64/geometer.exe", b"native")
        archive.writestr("geometer/native/windows-x64/geometer.build-attestation.json", b"attestation")
    validate_native_wheel_pair(native_path, wheel_path)

    with zipfile.ZipFile(wheel_path, "w") as archive:
        archive.writestr("geometer/native/windows-x64/geometer.exe", b"different")
        archive.writestr("geometer/native/windows-x64/geometer.build-attestation.json", b"attestation")
    with pytest.raises(ValueError, match="runtime does not match"):
        validate_native_wheel_pair(native_path, wheel_path)


def test_helper_has_only_static_crt_windows_asset() -> None:
    with pytest.raises(ValueError, match="no helper release asset"):
        helper_asset_name(TEST_VERSION, "macos-arm64")


def test_helper_validator_accepts_exact_static_crt_closure(tmp_path: Path) -> None:
    executable = b"static-crt helper fixture; never executed"
    archive = write_helper(tmp_path / "helper.zip", helper_receipt(executable), executable)

    receipt = validate_helper(
        archive,
        expected_platform="windows-x64",
        expected_version=TEST_VERSION,
        expected_source_revision="7" * 40,
    )
    assert receipt["schema"] == attestation.SCHEMA


@pytest.mark.parametrize(
    ("fault", "message"),
    [
        ("extra", "exactly the executable"),
        ("dynamic-crt", "static OCCT profile"),
        ("dirty", "clean Git source"),
        ("revision", "source revision"),
        ("executable", "archived executable"),
        ("debug", "Release build"),
        ("platform", "platform does not match"),
        ("noncanonical", "canonical"),
    ],
)
def test_helper_validator_rejects_unqualified_closure(tmp_path: Path, fault: str, message: str) -> None:
    executable = b"static-crt helper fixture; never executed"
    receipt = helper_receipt(executable)
    build = receipt["build"]
    extra: tuple[str, ...] = ()
    if fault == "extra":
        extra = ("geometer.lib",)
    elif fault == "dynamic-crt":
        build["occt"]["profile_sha256"] = _profile_sha256("dynamic")
    elif fault == "dirty":
        build["source"]["tree_state"] = "dirty"
    elif fault == "revision":
        build["source"]["revision"] = "8" * 40
    elif fault == "debug":
        build["build_type"] = "Debug"
    elif fault == "platform":
        build["arch"] = "arm64"
    archive = write_helper(
        tmp_path / "helper.zip",
        receipt,
        b"different executable" if fault == "executable" else executable,
        extra,
    )
    if fault == "noncanonical":
        with zipfile.ZipFile(archive) as source:
            files = {name: source.read(name) for name in source.namelist()}
        files[attestation.SIDECAR_NAME] = json.dumps(receipt).encode()
        with zipfile.ZipFile(archive, "w") as rewritten:
            for name, payload in files.items():
                rewritten.writestr(name, payload)

    with pytest.raises(ValueError, match=message):
        validate_helper(
            archive,
            expected_platform="windows-x64",
            expected_version=TEST_VERSION,
            expected_source_revision="7" * 40,
        )


@pytest.mark.parametrize("platform_name", ["windows-x64", "macos-arm64"])
def test_committed_helper_archives_have_the_release_helper_closure(platform_name: str) -> None:
    archive = ROOT / "dist" / "packages" / f"geometer-{platform_name}.zip"
    if not archive.is_file():
        pytest.skip("this checkout does not carry the committed helper archives")
    receipt = validate_helper(archive, expected_platform=platform_name)
    assert receipt["artifact"]["name"] == ("geometer.exe" if platform_name == "windows-x64" else "geometer")


def test_downloaded_release_requires_exact_inventory_bytes(tmp_path: Path) -> None:
    tag = TEST_TAG
    _, inventory = write_downloaded_release(tmp_path, tag)
    verify_release(tmp_path, tag)

    entries = inventory["assets"]
    assert isinstance(entries, list)
    (tmp_path / entries[0]["name"]).write_bytes(b"changed")
    with pytest.raises(ValueError, match="mismatch"):
        verify_release(tmp_path, tag)


def test_downloaded_release_rejects_inconsistent_metadata(tmp_path: Path) -> None:
    tag = TEST_TAG
    inventory_path, inventory = write_downloaded_release(tmp_path, tag)
    inventory["release_version"] = "not-the-current-version"
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    with pytest.raises(ValueError, match="version does not match"):
        verify_release(tmp_path, tag)

    inventory["release_version"] = release_version(tag)
    entries = inventory["assets"]
    assert isinstance(entries, list)
    entries[0]["size"] = True
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    with pytest.raises(ValueError, match="invalid recorded size"):
        verify_release(tmp_path, tag)

    entries[0]["size"] = len(entries[0]["name"])
    entries[0]["sha256"] = "G" * 64
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    with pytest.raises(ValueError, match="invalid recorded SHA-256"):
        verify_release(tmp_path, tag)


def test_downloaded_release_is_bound_to_candidate_source(tmp_path: Path) -> None:
    tag = TEST_TAG
    inventory_path, inventory = write_downloaded_release(tmp_path, tag)
    verify_release(tmp_path, tag, "7" * 40)
    with pytest.raises(ValueError, match="source revision mismatch"):
        verify_release(tmp_path, tag, "8" * 40)

    inventory["candidate_root_sha256"] = "0" * 64
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    with pytest.raises(ValueError, match="candidate-root digest mismatch"):
        verify_release(tmp_path, tag)


def test_downloaded_release_requires_canonical_asset_order(tmp_path: Path) -> None:
    tag = TEST_TAG
    inventory_path, inventory = write_downloaded_release(tmp_path, tag)
    entries = inventory["assets"]
    assert isinstance(entries, list)
    entries.reverse()
    inventory_path.write_text(
        json.dumps(inventory, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    with pytest.raises(ValueError, match="canonical name order"):
        verify_release(tmp_path, tag)
