"""Unit tests for the pure-Python geometer.micro_step AP242/AP214 STEP writer."""

from __future__ import annotations

from pathlib import Path

import pytest

from geometer import micro_step
from geometer.micro_step import (
    StepAnnulus,
    StepArcSegment,
    StepBody,
    StepDisk,
    StepExtrusionProfile,
    StepRing,
    build_micro_step,
    parse_hex_color,
    write_micro_step,
)


def test_build_micro_step_ap242_ap214_transparency_and_instancing() -> None:
    plate = StepRing(
        points=((0.0, 0.0), (20.0, 0.0), (20.0, 10.0), (0.0, 10.0)),
        segs=(None, None, None, None),
    )
    hole = StepRing(
        points=((6.0, 5.0), (4.0, 5.0)),
        segs=(StepArcSegment((5.0, 5.0), True), StepArcSegment((5.0, 5.0), True)),
    )
    substrate = StepBody(
        name="substrate",
        color_rgb=(0.16, 0.42, 0.22),
        z0_mm=-1.6,
        z1_mm=0.0,
        shapes=(StepExtrusionProfile(outer=plate, holes=(hole,)),),
    )
    mask = StepBody(
        name="mask",
        color_rgb=parse_hex_color("#245DA5", (0.0, 0.0, 0.0)),
        z0_mm=0.0,
        z1_mm=0.015,
        shapes=(
            StepDisk(2.0, 2.0, 0.5),
            StepDisk(8.0, 2.0, 0.5),
            StepAnnulus(15.0, 5.0, 1.0, 0.4),
        ),
        opacity=0.65,
    )

    ap242, stats242 = build_micro_step(model_name="board", bodies=(substrate, mask), schema="ap242")
    assert "AP242_MANAGED_MODEL_BASED_3D_ENGINEERING_MIM_LF" in ap242
    assert "SURFACE_STYLE_TRANSPARENT(0.35)" in ap242
    assert "NEXT_ASSEMBLY_USAGE_OCCURRENCE" in ap242
    assert stats242.prototype_count == 1
    assert stats242.instance_count == 2

    ap214, stats214 = build_micro_step(model_name="board", bodies=(substrate, mask), schema="ap214")
    assert "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }" in ap214
    assert "SURFACE_STYLE_TRANSPARENT(0.35)" in ap214
    assert stats214.schema == "ap214"


def test_write_micro_step_and_reject_flat_extrusion(tmp_path: Path) -> None:
    out = tmp_path / "out" / "disk.step"
    disk = StepBody(
        name="disk",
        color_rgb=(0.8, 0.5, 0.2),
        z0_mm=0.0,
        z1_mm=1.0,
        shapes=(StepDisk(0.0, 0.0, 2.0),),
    )
    stats = write_micro_step(out, model_name="disk", bodies=(disk,))
    assert out.is_file()
    assert stats.byte_length == out.stat().st_size

    flat = StepBody(
        name="flat",
        color_rgb=(0.5, 0.5, 0.5),
        z0_mm=1.0,
        z1_mm=1.0,
        shapes=(StepDisk(0.0, 0.0, 1.0),),
    )
    with pytest.raises(ValueError, match="z1 > z0"):
        build_micro_step(model_name="flat", bodies=(flat,))
    with pytest.raises(ValueError, match="Unsupported STEP schema"):
        build_micro_step(model_name="disk", bodies=(disk,), schema="ap203")  # type: ignore[arg-type]

    escaped_body = StepBody(
        name=r"part\A'1",
        color_rgb=(0.5, 0.5, 0.5),
        z0_mm=0.0,
        z1_mm=1.0,
        shapes=(StepDisk(0.0, 0.0, 1.0),),
    )
    escaped_step, _ = build_micro_step(model_name=r"model\root", bodies=(escaped_body,))
    assert r"'part\\A''1'" in escaped_step
    assert r"'model\\root'" in escaped_step
    assert hasattr(micro_step, "build_micro_step")
