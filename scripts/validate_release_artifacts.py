"""Fail-closed validation for public Geometer release artifacts."""

from __future__ import annotations

import argparse
import glob
import hashlib
import json
import re
import zipfile
from pathlib import Path
from typing import Any

import native_build_attestation as attestation
from package_release_artifacts import helper_executable_name, helper_occt_profile_sha256
from validate_static_sdk import validate_archive as validate_static_sdk_archive


LICENSE_NAMES = {
    "WN_GEOMETER_LICENSE.txt",
    "THIRD_PARTY_NOTICES.md",
    "CLIPPER2_LICENSE.txt",
    "DRACO_LICENSE.txt",
    "EARCUT_LICENSE.txt",
    "LODEPNG_LICENSE.txt",
    "RAPIDJSON_LICENSE.txt",
    "OCCT_LICENSE_LGPL_21.txt",
    "OCCT_LGPL_EXCEPTION.txt",
}


def require_archive_licenses(names: set[str], prefix: str = "licenses/") -> None:
    missing = {prefix + name for name in LICENSE_NAMES} - names
    if missing:
        raise ValueError("release artifact is missing licenses: " + ", ".join(sorted(missing)))


def validate_native(path: Path) -> None:
    with zipfile.ZipFile(path) as archive:
        names = set(archive.namelist())
    require_archive_licenses(names)
    if not ({"geometer", "geometer.exe"} & names):
        raise ValueError("native archive is missing the Geometer executable")
    if "geometer.build-attestation.json" not in names:
        raise ValueError("native archive is missing its executable build attestation")
    native_libraries = {name for name in names if Path(name).suffix.lower() in {".a", ".lib"}}
    if native_libraries:
        raise ValueError(
            "native runtime archive contains build-only static libraries: "
            + ", ".join(sorted(native_libraries))
        )


def _helper_closure(path: Path) -> tuple[str, str, bytes]:
    """Return the executable name, its SHA-256 and the raw attestation of an exact helper closure."""

    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        executables = sorted({"geometer", "geometer.exe"} & set(names))
        licenses = {f"licenses/{name}" for name in LICENSE_NAMES}
        if (
            len(executables) != 1
            or len(names) != len(set(names))
            or set(names) != {executables[0], attestation.SIDECAR_NAME, *licenses}
        ):
            raise ValueError(
                f"helper archive must contain exactly the executable, its attestation and {len(LICENSE_NAMES)} licenses"
            )
        executable = executables[0]
        digest = hashlib.sha256(archive.read(executable)).hexdigest()
        return executable, digest, archive.read(attestation.SIDECAR_NAME)


def validate_helper(
    path: Path,
    *,
    expected_platform: str | None = None,
    expected_version: str | None = None,
    expected_source_revision: str | None = None,
) -> dict[str, Any]:
    """Check the exact helper closure and its own attestation without running it."""

    executable, executable_sha256, raw = _helper_closure(path)
    try:
        receipt = json.loads(raw)
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError("helper attestation is not JSON") from error
    if not isinstance(receipt, dict):
        raise ValueError("helper attestation root must be an object")
    try:
        # Reuse the schema-a1 shape check; the helper is never launched here.
        attestation._validate_shape(receipt)
    except attestation.BuildAttestationError as error:
        raise ValueError(f"helper attestation is invalid: {error}") from error
    if raw != attestation.canonical_json(receipt):
        raise ValueError("helper attestation is not canonical deterministic JSON")
    build, source, occt = receipt["build"], receipt["build"]["source"], receipt["build"]["occt"]
    platform = f"{build['platform']}-{build['arch']}"
    if expected_platform is not None and platform != expected_platform:
        raise ValueError("helper attestation platform does not match the release asset")
    if executable != helper_executable_name(platform):
        raise ValueError("helper executable name does not match its attested platform")
    if receipt["artifact"] != {"name": executable, "sha256": executable_sha256}:
        raise ValueError("helper attestation does not describe the archived executable")
    if build["build_type"] != "Release":
        raise ValueError("helper attestation is not a Release build")
    if source["authority"] != attestation.SOURCE_AUTHORITY or source["tree_state"] != "clean":
        raise ValueError("helper attestation does not record a clean Git source")
    if expected_source_revision is not None and source["revision"] != expected_source_revision:
        raise ValueError("helper attestation source revision does not match the candidate")
    if expected_version is not None and build["geometer_version"] != expected_version:
        raise ValueError("helper attestation version does not match the release")
    profile_sha256 = helper_occt_profile_sha256(platform)
    if occt["authority"] != attestation.OCCT_AUTHORITY or occt["profile_sha256"] != profile_sha256:
        raise ValueError("helper attestation does not use the governed static OCCT profile")
    return receipt


def validate_wasm(path: Path) -> None:
    with zipfile.ZipFile(path) as archive:
        names = set(archive.namelist())
        package = archive.read("node-test/package.json")
    require_archive_licenses(names)
    required = {
        "browser/geometer.js",
        "browser/geometer.wasm",
        "node-test/geometer-node-test.js",
        "node-test/geometer-node-test.wasm",
        "node-test/package.json",
        "planar-browser/geometer-planar-browser.js",
        "planar-browser/geometer-planar-browser.wasm",
        "npm/geometer/package.json",
    }
    missing = required - names
    if missing:
        raise ValueError("WASM archive is missing runtime files: " + ", ".join(sorted(missing)))
    if any(name.startswith("demos/") for name in names):
        raise ValueError("WASM runtime archive must not contain deferred demo artifacts")
    if package != b'{"private":true,"type":"commonjs"}\n':
        raise ValueError("Node CLI package boundary is not canonical CommonJS JSON")


def validate_wheel(path: Path) -> None:
    with zipfile.ZipFile(path) as archive:
        names = set(archive.namelist())
    license_prefixes = {name.rsplit("/", 1)[0] + "/" for name in names if name.endswith("THIRD_PARTY_NOTICES.md")}
    if len(license_prefixes) != 1:
        raise ValueError("wheel must contain exactly one third-party notice bundle")
    require_archive_licenses(names, next(iter(license_prefixes)))
    if not any(name.endswith(("/geometer", "/geometer.exe")) and "/native/" in name for name in names):
        raise ValueError("wheel is missing the bundled native executable")
    if not any(name.endswith("/geometer.build-attestation.json") for name in names):
        raise ValueError("wheel is missing the native build attestation")
    if "linux" in path.name and re.search(r"-manylinux_2_35_(x86_64|aarch64)\.whl$", path.name) is None:
        raise ValueError("Linux wheel does not carry the governed manylinux_2_35 platform tag")


def validate_sdk(
    path: Path,
    *,
    expected_release_tag: str | None = None,
    expected_source_revision: str | None = None,
) -> None:
    validate_static_sdk_archive(
        path,
        expected_release_tag=expected_release_tag,
        expected_source_revision=expected_source_revision,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("helper", "native", "sdk", "wasm", "wheel"))
    parser.add_argument("artifacts", nargs="+")
    args = parser.parse_args()
    validator = {
        "helper": validate_helper,
        "native": validate_native,
        "sdk": validate_sdk,
        "wasm": validate_wasm,
        "wheel": validate_wheel,
    }[args.kind]
    expanded = [Path(match) for pattern in args.artifacts for match in (glob.glob(pattern) or [pattern])]
    for artifact in expanded:
        validator(artifact.resolve())
        print(f"validated {args.kind} release artifact: {artifact}")


if __name__ == "__main__":
    main()
