"""Build and qualify the static-CRT (/MT) Windows helper executable.

The helper reuses the `/MT` static SDK CMake graph, so `geometer_lib` is not
compiled again. It is written only under an explicit distribution root and never
replaces the `/MD` runtime under `dist/native/windows-x64`, which the wheel uses.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

from build_static_sdk import build_layout, native_platform, run, validate_windows_static_runtime
from package_static_sdk import cmake_value
from validate_native import DEFAULT_STEP, validate_build_attestation, validate_cli_outputs


ROOT = Path(__file__).resolve().parents[1]
PLATFORM = "windows-x64"
EXECUTABLE = "geometer.exe"


def helper_native_dir(dist_root: Path) -> Path:
    return dist_root / "native" / PLATFORM


def configure_command(build_dir: Path, preset: str, dist_root: Path) -> list[str]:
    # GEOMETER_NATIVE_DIST_DIR is cached from GEOMETER_DIST_ROOT only on the first
    # configure, and the SDK has already configured this graph, so set both.
    return [
        "cmake",
        "--preset",
        preset,
        "-B",
        str(build_dir),
        f"-DGEOMETER_NATIVE_DIST_PLATFORM={PLATFORM}",
        f"-DGEOMETER_DIST_ROOT={dist_root}",
        f"-DGEOMETER_NATIVE_DIST_DIR={helper_native_dir(dist_root)}",
    ]


def build_helper(dist_root: Path) -> Path:
    """Build the helper and its attestation under dist_root, then qualify them."""

    dist_root = dist_root.resolve()
    native_dir = helper_native_dir(dist_root)
    if native_dir == helper_native_dir((ROOT / "dist").resolve()):
        raise RuntimeError("The static-CRT helper must not replace the /MD runtime in dist/native")
    preset, build_dir = build_layout(PLATFORM)
    run(configure_command(build_dir, preset, dist_root))
    if Path(cmake_value(build_dir, "GEOMETER_NATIVE_DIST_DIR")).resolve() != native_dir:
        raise RuntimeError("The static-CRT helper graph does not write to the requested distribution root")
    run(["cmake", "--build", str(build_dir), "--config", "Release", "--target", "geometer_native_distribution"])
    validate_windows_static_runtime(build_dir)
    executable = native_dir / EXECUTABLE
    validate_build_attestation(executable)
    validate_cli_outputs(executable, DEFAULT_STEP, dist_root / "validation")
    return executable


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist-root", type=Path, required=True, help="Root for native/windows-x64/geometer.exe")
    args = parser.parse_args(argv)
    if native_platform() != PLATFORM:
        parser.error(f"The static-CRT helper is built only on {PLATFORM}, not {native_platform()}")
    try:
        executable = build_helper(args.dist_root)
    except (RuntimeError, subprocess.CalledProcessError) as error:
        print(f"static-CRT helper: {error}", file=sys.stderr)
        return 1
    print(f"Static-CRT helper ready: {executable}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
