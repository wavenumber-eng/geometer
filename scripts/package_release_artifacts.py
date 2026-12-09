"""Create deterministic, license-complete Geometer release archives."""

from __future__ import annotations

import argparse
import hashlib
import zipfile
from pathlib import Path
from typing import Any

import occt_lock
from native_build_attestation import load_and_validate_attestation, sidecar_path
from release_licenses import release_license_sources


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
FIXED_ZIP_TIME = (1980, 1, 1, 0, 0, 0)


def is_native_runtime_file(path: Path) -> bool:
    """Return whether a native dist file belongs in a runtime archive."""

    return path.is_file() and path.suffix.lower() not in {".a", ".lib"}


def require_license_sources(platform: str | None) -> dict[str, Path]:
    sources = release_license_sources(ROOT, platform)
    missing = [str(path) for path in sources.values() if not path.is_file()]
    if missing:
        raise FileNotFoundError("Missing release license sources: " + ", ".join(missing))
    return sources


def helper_executable_name(platform: str) -> str:
    return "geometer.exe" if platform.startswith("windows-") else "geometer"


def helper_occt_profile_sha256(platform: str) -> str:
    """Return the locked static OCCT profile a helper must record.

    Windows helpers use the static-CRT (`/MT`) profile; other platforms have one
    static profile.
    """

    profile = occt_lock.profile_for_selector(
        occt_lock.load_lock(),
        kind="native",
        platform=platform,
        msvc_runtime="static" if platform.startswith("windows-") else "none",
    )
    return profile["archive"]["profile_sha256"]


def qualify_helper(executable: Path, platform: str) -> dict[str, Any]:
    """Admit a current, clean Release helper built on the platform's static OCCT profile."""

    receipt = load_and_validate_attestation(executable)
    if receipt is None or not receipt["build_provenance_attested"]:
        raise ValueError("Helper receipt is absent/stale or source is dirty; commit and rebuild Geometer first")
    build = receipt["build"]
    if f"{build['platform']}-{build['arch']}" != platform or build["build_type"] != "Release":
        raise ValueError("Helper must be a Release build for the selected native host")
    if build["occt"]["profile_sha256"] != helper_occt_profile_sha256(platform):
        raise ValueError("Helper does not use the selected static OCCT profile")
    return receipt


def helper_files(executable: Path, platform: str) -> list[tuple[Path, str]]:
    """Return the exact helper closure: executable, its attestation and its license notices."""

    attestation = sidecar_path(executable)
    files = [(executable, executable.name), (attestation, attestation.name)]
    files.extend((path, f"licenses/{name}") for name, path in require_license_sources(platform).items())
    return sorted(files, key=lambda item: item[1])


def runtime_files(kind: str, platform: str | None, dist_root: Path = DIST) -> list[tuple[Path, str]]:
    if kind == "helper":
        if not platform:
            raise ValueError("--platform is required for a helper archive")
        executable = dist_root / "native" / platform / helper_executable_name(platform)
        qualify_helper(executable, platform)
        return helper_files(executable, platform)
    if kind == "native":
        if not platform:
            raise ValueError("--platform is required for a native archive")
        source = dist_root / "native" / platform
        if not source.is_dir():
            raise FileNotFoundError(f"Missing native distribution directory: {source}")
        files = [
            (path, path.relative_to(source).as_posix())
            for path in source.rglob("*")
            if is_native_runtime_file(path)
        ]
    else:
        files = []
        for relative in ("browser", "node-test", "planar-browser", "npm/geometer"):
            source = dist_root / "wasm" / relative
            if not source.is_dir():
                raise FileNotFoundError(f"Missing WASM distribution directory: {source}")
            files.extend(
                (path, path.relative_to(dist_root / "wasm").as_posix()) for path in source.rglob("*") if path.is_file()
            )
    for name, source in require_license_sources(platform).items():
        files.append((source, f"licenses/{name}"))
    return sorted(files, key=lambda item: item[1])


def write_archive(output: Path, files: list[tuple[Path, str]]) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for source, name in files:
            info = zipfile.ZipInfo(name, FIXED_ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = (0o755 if name in {"geometer", "geometer.exe"} else 0o644) << 16
            archive.writestr(info, source.read_bytes())
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    checksum = output.with_suffix(output.suffix + ".sha256")
    checksum.write_text(f"{digest}  {output.name}\n", encoding="utf-8", newline="\n")
    print(f"{output}: sha256={digest}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kind", choices=("native", "wasm", "helper"))
    parser.add_argument("--platform")
    parser.add_argument("--dist-root", type=Path, default=DIST)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    write_archive(args.output.resolve(), runtime_files(args.kind, args.platform, args.dist_root.resolve()))


if __name__ == "__main__":
    main()
