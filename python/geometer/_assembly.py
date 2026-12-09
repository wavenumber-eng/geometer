"""Thin Python wrappers for Geometer native `step-assembly` and `glb-assembly` commands."""

from __future__ import annotations

import json
import subprocess
import tempfile
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from ._errors import GeometerError
from ._paths import executable_path


@dataclass(frozen=True, slots=True)
class AssemblyDiagnostic:
    """Structured diagnostic emitted on stderr when a STEP/GLB definition is unreadable."""

    code: str
    definition: str
    reason: str


@dataclass(frozen=True, slots=True)
class AssemblyResult:
    """Result returned by `step_assembly` and `glb_assembly`."""

    output_path: Path
    diagnostics: tuple[AssemblyDiagnostic, ...]


def _parse_diagnostics(stderr: str) -> tuple[tuple[AssemblyDiagnostic, ...], list[str]]:
    diagnostics: list[AssemblyDiagnostic] = []
    other_lines: list[str] = []
    for raw_line in stderr.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith("{") and line.endswith("}"):
            try:
                parsed = json.loads(line)
            except json.JSONDecodeError:
                other_lines.append(line)
                continue
            if (
                isinstance(parsed, dict)
                and isinstance(parsed.get("code"), str)
                and isinstance(parsed.get("definition"), str)
                and isinstance(parsed.get("reason"), str)
            ):
                diagnostics.append(
                    AssemblyDiagnostic(
                        code=parsed["code"],
                        definition=parsed["definition"],
                        reason=parsed["reason"],
                    )
                )
                continue
        other_lines.append(line)
    return tuple(diagnostics), other_lines


def _run_assembly_command(
    subcommand: str,
    manifest: Mapping[str, Any] | str | Path,
    output_path: str | Path,
    *,
    executable: str | Path | None = None,
    work_dir: str | Path | None = None,
) -> AssemblyResult:
    exe = Path(executable) if executable is not None else executable_path()
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)

    if isinstance(manifest, (str, Path)):
        manifest_path = Path(manifest)
        return _invoke(exe, subcommand, manifest_path, output)

    if work_dir is not None:
        base = Path(work_dir)
        base.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=base,
            prefix=f".{subcommand}-",
            suffix=".manifest.json",
            delete=False,
        ) as handle:
            json.dump(dict(manifest), handle, separators=(",", ":"))
            manifest_path = Path(handle.name)
        try:
            return _invoke(exe, subcommand, manifest_path, output)
        finally:
            manifest_path.unlink(missing_ok=True)

    with tempfile.TemporaryDirectory(prefix=f"geometer-{subcommand}-") as tmp:
        manifest_path = Path(tmp) / f"{subcommand}.manifest.json"
        manifest_path.write_text(json.dumps(dict(manifest), separators=(",", ":")), encoding="utf-8")
        return _invoke(exe, subcommand, manifest_path, output)


def _invoke(exe: Path, subcommand: str, manifest_path: Path, output: Path) -> AssemblyResult:
    completed = subprocess.run(
        [str(exe), subcommand, str(manifest_path), str(output)],
        capture_output=True,
        check=False,
        encoding="utf-8",
        errors="replace",
    )
    diagnostics, other_lines = _parse_diagnostics(completed.stderr)
    if completed.returncode != 0:
        parts = list(other_lines)
        for diag in diagnostics:
            parts.append(f"{diag.code}: {diag.definition} ({diag.reason})")
        detail = "; ".join(parts) if parts else completed.stderr.strip() or completed.stdout.strip()
        raise GeometerError(
            code=completed.returncode,
            message=detail,
            function=f"geometer {subcommand}",
        )
    return AssemblyResult(output_path=output, diagnostics=diagnostics)


def step_assembly(
    manifest: Mapping[str, Any] | str | Path,
    output_path: str | Path,
    *,
    executable: str | Path | None = None,
    work_dir: str | Path | None = None,
) -> AssemblyResult:
    """Assemble STEP models and analytic primitives via `geometer step-assembly`.

    When ``manifest`` is passed as an in-memory mapping containing relative file paths
    (for example ``step`` model paths), pass ``work_dir`` pointing to the directory those
    paths are relative to; otherwise an ephemeral temp directory is used.
    """
    return _run_assembly_command(
        "step-assembly",
        manifest,
        output_path,
        executable=executable,
        work_dir=work_dir,
    )


def glb_assembly(
    manifest: Mapping[str, Any] | str | Path,
    output_path: str | Path,
    *,
    executable: str | Path | None = None,
    work_dir: str | Path | None = None,
) -> AssemblyResult:
    """Assemble a Y-up metres glTF 2.0 GLB scene via `geometer glb-assembly`.

    When ``manifest`` is passed as an in-memory mapping containing relative file paths
    (for example ``step`` or ``png`` paths), pass ``work_dir`` pointing to the directory
    those paths are relative to; otherwise an ephemeral temp directory is used.
    """
    return _run_assembly_command(
        "glb-assembly",
        manifest,
        output_path,
        executable=executable,
        work_dir=work_dir,
    )
