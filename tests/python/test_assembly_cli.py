"""Integration tests for `geometer.step_assembly`, `geometer.glb_assembly`, and `geometer.micro_step`."""

from __future__ import annotations

import json
import os
import platform
import struct
import sys
from pathlib import Path

import pytest

import geometer
from geometer import micro_step

ROOT = Path(__file__).resolve().parents[2]
SOT23_STEP = ROOT / "tests" / "fixtures" / "step" / "embedded_models" / "SOT-23.STEP"


def _executable() -> Path:
    override = os.environ.get("GEOMETER_EXE") or os.environ.get("GEOMETER_EXECUTABLE")
    if override:
        return Path(override)
    machine = platform.machine().lower()
    arch = "arm64" if machine in ("arm64", "aarch64") else "x64"
    os_tag = "windows" if sys.platform == "win32" else "macos" if sys.platform == "darwin" else "linux"
    exe_name = "geometer.exe" if sys.platform == "win32" else "geometer"
    built = ROOT / f"build-native-{os_tag}-{arch}" / "src" / "cpp" / "cli" / exe_name
    if built.is_file():
        return built
    return geometer.executable_path()


def _glb_json(path: Path) -> dict[str, object]:
    data = path.read_bytes()
    assert data[:4] == b"glTF"
    json_len = struct.unpack_from("<I", data, 12)[0]
    assert data[16:20] == b"JSON"
    return json.loads(data[20 : 20 + json_len].decode("utf-8"))


def test_python_micro_step_feeds_step_assembly_preserved_graft_and_scale(tmp_path: Path) -> None:
    exe = _executable()
    board_step = tmp_path / "board.step"
    rect = micro_step.StepRing.from_points([(0.0, 0.0), (20.0, 0.0), (20.0, 12.0), (0.0, 12.0)])
    body = micro_step.StepBody(
        name="substrate",
        color_rgb=(0.12, 0.42, 0.22),
        z0_mm=0.0,
        z1_mm=1.6,
        shapes=(micro_step.StepExtrusionProfile(outer=rect),),
    )
    micro_step.write_micro_step(
        board_step,
        model_name="board",
        bodies=[body],
        schema="ap242",
    )

    out_step = tmp_path / "assembled.step"
    manifest = {
        "schema": "geometer.step_assembly.a0",
        "name": "populated",
        "protocol": "ap242",
        "definitions": [
            {
                "id": "board",
                "step": str(board_step),
                "strip_root": False,
                "preserve_representation": True,
            },
            {
                "id": "part",
                "step": str(SOT23_STEP),
                "strip_root": True,
            },
        ],
        "occurrences": [
            {
                "definition": "board",
                "name": "board",
                "transform": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            },
            {
                "definition": "part",
                "name": "Q1",
                "group": "components",
                "transform": [2, 0, 0, 10, 0, 2, 0, 6, 0, 0, 2, 1.6, 0, 0, 0, 1],
            },
        ],
    }
    res = geometer.step_assembly(manifest, out_step, executable=exe)
    assert res.output_path == out_step
    assert res.diagnostics == ()
    step_text = out_step.read_text(encoding="utf-8", errors="replace")
    assert "ISO-10303-21;" in step_text
    assert "substrate" in step_text


def test_python_glb_assembly_plain_draco_and_diagnostics(tmp_path: Path) -> None:
    exe = _executable()
    bad_step = tmp_path / "broken.step"
    bad_step.write_text("not a step file", encoding="utf-8")

    manifest = {
        "schema": "geometer.glb_assembly.a0",
        "name": "demo",
        "compression": "draco",
        "extras": {"board": "demo", "unit": "m"},
        "definitions": [
            {
                "id": "slab",
                "kind": "textured_slab",
                "uv_frame": {"min_x": 0.0, "max_y": 10.0, "width": 15.0, "height": 10.0},
                "top_texture": {
                    "name": "top",
                    "pixels_per_mm": 8.0,
                    "max_image_side": 256,
                    "background": [0.1, 0.35, 0.15, 1.0],
                    "layers": [
                        {
                            "color": [0.9, 0.7, 0.2, 1.0],
                            "shapes": [{"disk": {"cx": 7.5, "cy": 5.0, "radius": 2.0}}],
                        }
                    ],
                },
                "bottom_texture": {
                    "name": "bottom",
                    "pixels_per_mm": 8.0,
                    "max_image_side": 256,
                    "background": [0.1, 0.35, 0.15, 1.0],
                    "layers": [],
                },
                "sections": [
                    {
                        "edge_color": [0.6, 0.6, 0.4],
                        "slabs": [
                            {
                                "z0_mm": 0.0,
                                "z1_mm": 1.6,
                                "shapes": [
                                    {"outer": {"points": [[0, 0], [15, 0], [15, 10], [0, 10]]}}
                                ],
                            }
                        ],
                    }
                ],
            },
            {"id": "part", "step": str(SOT23_STEP), "strip_root": True},
            {"id": "bad", "step": str(bad_step), "strip_root": True, "optional": True},
        ],
        "occurrences": [
            {
                "definition": "slab",
                "name": "board",
                "transform": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            },
            {
                "definition": "part",
                "name": "U1",
                "group": "components",
                "transform": [1, 0, 0, 7.5, 0, 1, 0, 5.0, 0, 0, 1, 1.6, 0, 0, 0, 1],
                "extras": {"occurrence": "U1", "designator": "U1"},
            },
            {
                "definition": "bad",
                "name": "BAD1",
                "transform": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            },
        ],
    }

    out_glb = tmp_path / "scene.glb"
    res = geometer.glb_assembly(manifest, out_glb, executable=exe)
    assert len(res.diagnostics) == 1
    assert res.diagnostics[0].code == "glb_definition_unreadable"
    assert res.diagnostics[0].definition == "bad"
    doc = _glb_json(out_glb)
    assert doc["extensionsRequired"] == ["KHR_draco_mesh_compression"]
    assert doc["scenes"][0]["extras"] == {"board": "demo", "unit": "m"}  # type: ignore[index]


def test_python_glb_assembly_surfaces_error(tmp_path: Path) -> None:
    exe = _executable()
    with pytest.raises(geometer.GeometerError, match="glb-assembly"):
        geometer.glb_assembly({"schema": "wrong"}, tmp_path / "fail.glb", executable=exe)
