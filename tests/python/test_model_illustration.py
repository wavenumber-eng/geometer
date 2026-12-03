from __future__ import annotations

from dataclasses import replace
from pathlib import Path

import pytest

import geometer


ROOT = Path(__file__).resolve().parents[2]


def _analytic_source() -> geometer.AnalyticIllustrationSourceA0:
    line = geometer.IllustrationProfileLineA0(kind="line")
    ring = geometer.IllustrationProfileRingA0(
        points_mm=((0.0, 0.0), (8.0, 0.0), (8.0, 5.0), (0.0, 5.0)),
        segments=(line, line, line, line),
    )
    blue = geometer.MeshIllustrationMaterial(color=(0.2, 0.65, 0.85))
    definition = geometer.AnalyticDefinitionA0(
        id="package",
        primitives=(
            geometer.AnalyticExtrusionA0(
                kind="extrusion",
                id="body",
                regions=(geometer.IllustrationProfileRegionA0(outer=ring),),
                z_min_mm=0.0,
                z_max_mm=2.0,
                material=blue,
            ),
            geometer.AnalyticCylinderA0(
                kind="cylinder",
                id="pin",
                center_mm=(2.0, 2.0),
                radius_mm=0.7,
                z_min_mm=2.0,
                z_max_mm=3.0,
                material=geometer.MeshIllustrationMaterial(color=(0.8, 0.8, 0.8)),
            ),
            geometer.AnalyticSphereA0(
                kind="sphere",
                id="marker",
                center_mm=(6.0, 2.5, 2.4),
                radius_mm=0.6,
                material=geometer.MeshIllustrationMaterial(color=(0.9, 0.2, 0.2)),
            ),
        ),
    )
    source = geometer.AnalyticIllustrationSourceA0(
        kind="analytic",
        scene=geometer.AnalyticSceneA0(
            definitions=(definition,),
            occurrences=(
                geometer.AnalyticOccurrenceA0(id="U1", definition_id="package"),
                geometer.AnalyticOccurrenceA0(
                    id="U2",
                    definition_id="package",
                    transform=(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 0, 0, 1),
                ),
            ),
        ),
    )
    return source


def _analytic_request() -> geometer.ModelIllustrationRequestB0:
    return geometer.ModelIllustrationRequestB0(
        schema="geometry.model_illustration.request.b0",
        source=_analytic_source(),
        view=geometer.MeshIllustrationView(direction=(0, 0, -1), up=(0, 1, 0)),
        style=geometer.MeshIllustrationStyleA0(show_hlr_detail=True),
    )


def _analytic_geometry_request() -> geometer.ModelIllustrationGeometryRequestB0:
    return geometer.ModelIllustrationGeometryRequestB0(
        schema="geometry.model_illustration_geometry.request.b0",
        source=_analytic_source(),
        view=geometer.MeshIllustrationView(direction=(0, 0, -1), up=(0, 1, 0)),
        style=geometer.MeshIllustrationStyleA0(show_hlr_detail=True),
    )


def _executable() -> Path:
    executable = geometer.executable_path()
    if not executable.is_file():
        pytest.skip("native Geometer executable is unavailable")
    return executable


def test_analytic_model_illustration_reuses_definitions_for_svg_and_geometry() -> None:
    with geometer.GeometerClient(_executable(), client_name="analytic-illustration-test") as client:
        result = client.model_illustration(_analytic_request())
        response = client.model_illustration_geometry(_analytic_geometry_request())
        geometry = response.geometry

    assert "<svg" in result.svg
    assert isinstance(result.source, geometer.AnalyticSourceSummaryA0)
    assert result.source.definitions == 1
    assert result.source.occurrences == 2
    assert result.source.primitives == 3
    assert result.source.triangles > 0
    assert result.stats.commands == len(geometry.lines) + geometry.stats.surface_draws
    assert result.stats == geometry.stats
    assert response.metadata.source == result.source
    assert response.metadata.stats == geometry.stats


def test_model_illustration_enforces_hidden_line_and_command_limits() -> None:
    request = _analytic_request()
    hidden = replace(
        request,
        linework=geometer.ModelIllustrationLineworkOptionsA0(fast=geometer.FastHlrOptionsA0(include_hidden=True)),
    )
    limited = replace(
        request,
        work_limits=geometer.ModelIllustrationWorkLimitsA0(max_drawing_commands=1),
    )
    with geometer.GeometerClient(_executable(), client_name="illustration-limit-test") as client:
        with pytest.raises(geometer.GeometerOperationError) as hidden_error:
            client.model_illustration(hidden)
        with pytest.raises(geometer.GeometerOperationError) as limit_error:
            client.model_illustration(limited)
    assert hidden_error.value.diagnostics[0].code == "geometer.contract.unsupported_linework_option"
    assert limit_error.value.diagnostics[0].code == "geometer.operation.resource_limit_exceeded"


def test_step_model_illustration_uses_one_model_attachment() -> None:
    step = (ROOT / "tests/fixtures/step/embedded_models/SOT-23.STEP").read_bytes()
    request = geometer.ModelIllustrationRequestB0(
        schema="geometry.model_illustration.request.b0",
        source=geometer.ModelAttachmentIllustrationSourceA0(kind="model", attachment="model"),
        view=geometer.MeshIllustrationView(direction=(0.4, 0.7, 1), up=(0, 1, 0)),
        style=geometer.MeshIllustrationStyleA0(show_hlr_detail=True),
    )
    with geometer.GeometerClient(_executable(), client_name="step-illustration-test") as client:
        result = client.model_illustration(request, step)
    assert "<svg" in result.svg
    assert isinstance(result.source, geometer.ModelAttachmentSourceSummaryA0)
    assert result.source.source_sha256
    assert result.source.meshes > 0
    assert result.source.triangles > 0


@pytest.mark.parametrize(
    "line_mode",
    [
        geometer.IllustrationLineModeC0.LINES,
        geometer.IllustrationLineModeC0.ARCS,
        geometer.IllustrationLineModeC0.CURVES,
    ],
)
def test_public_c0_model_and_mesh_apis_cover_all_six_operations(
    line_mode: geometer.IllustrationLineModeC0,
) -> None:
    step = (ROOT / "tests/fixtures/step/embedded_models/SOT-23.STEP").read_bytes()
    view = geometer.MeshIllustrationView(direction=(0.4, 0.7, 1.0), up=(0.0, 1.0, 0.0))
    hlr_view = geometer.HlrViewSpec(id="preview", direction=view.direction, up=view.up)
    style = geometer.MeshIllustrationStyleA0(
        show_outlines=False,
        show_creases=False,
        show_hlr_outline=True,
        show_hlr_detail=True,
    )
    curves = geometer.IllustrationCurveOptionsC0(line_mode=line_mode, arc_tolerance_mm=0.005)
    linework = geometer.ModelIllustrationLineworkOptionsC0(line_mode=line_mode, arc_tolerance_mm=0.005)
    source = geometer.ModelAttachmentIllustrationSourceA0(kind="model", attachment="model")

    model_svg_req = geometer.ModelIllustrationRequestC0(
        schema="geometry.model_illustration.request.c0",
        source=source,
        view=view,
        linework=linework,
        style=style,
    )
    model_geom_req = geometer.ModelIllustrationGeometryRequestC0(
        schema="geometry.model_illustration_geometry.request.c0",
        source=source,
        view=view,
        linework=linework,
        style=style,
    )
    model_hlr_req = geometer.ModelHlrProjectionRequestC0(
        schema="geometry.model_hlr_projection.request.c0",
        views=(hlr_view,),
        output_outline=True,
        output_detail=True,
        output_bbox=False,
        fast=geometer.FastHlrOptionsA0(include_hidden=False),
        curves=curves,
    )
    mesh_hlr_req = geometer.MeshHlrProjectionRequestC0(
        schema="geometry.mesh_hlr_projection.request.c0",
        views=(hlr_view,),
        output_outline=True,
        output_detail=True,
        output_bbox=False,
        fast=geometer.FastHlrOptionsA0(include_hidden=False),
        curves=curves,
    )

    with geometer.GeometerClient(_executable(), client_name="c0-public-api-test") as client:
        model_svg = client.model_illustration_c0(model_svg_req, step)
        model_geom = client.model_illustration_geometry_c0(model_geom_req, step)
        model_hlr = client.model_hlr_projection_c0(step, model_hlr_req)

        tessellated = client.model_tessellation(step)
        mesh_hlr = client.mesh_hlr_projection_c0(tessellated.mesh_collection, mesh_hlr_req)

        mesh_svg_input = geometer.MeshIllustrationInputC0(
            schema="geometry.mesh_illustration.input.c0",
            meshes=tessellated.mesh_collection.meshes,
            view=view,
            style=style,
            curves=curves,
        )
        mesh_geom_input = geometer.MeshIllustrationGeometryInputC0(
            schema="geometry.mesh_illustration_geometry.input.c0",
            length_unit="millimeter",
            meshes=tessellated.mesh_collection.meshes,
            view=view,
            style=style,
            curves=curves,
        )
        mesh_svg = client.mesh_illustration_c0(mesh_svg_input, hlr_projection=mesh_hlr)
        mesh_geom = client.mesh_illustration_geometry_c0(mesh_geom_input, hlr_projection=mesh_hlr)

    assert isinstance(model_svg, geometer.ModelIllustrationResultC0)
    assert "<svg" in model_svg.svg
    assert isinstance(model_geom, geometer.ModelIllustrationGeometryC0)
    assert isinstance(model_geom.metadata, geometer.ModelIllustrationGeometryResultC0)
    assert isinstance(model_geom.geometry, geometer.MeshIllustrationGeometryC0)
    assert model_geom.metadata.stats == model_geom.geometry.stats
    assert model_geom.geometry.surfaces
    assert model_geom.geometry.paths
    for surface in model_geom.geometry.surfaces:
        assert isinstance(surface, geometer.IllustrationGeometrySurfaceC0)
        for layer in surface.layers:
            assert isinstance(layer, geometer.IllustrationGeometryLayerC0)
            for region in layer.regions:
                assert isinstance(region, geometer.IllustrationRegionC0)
                assert isinstance(region.outer, geometer.IllustrationRingC0)
    for path in model_geom.geometry.paths:
        assert isinstance(path, geometer.IllustrationGeometryPathC0)
        assert len(path.points) == len(path.segs) + 1
        if line_mode is geometer.IllustrationLineModeC0.LINES:
            assert all(isinstance(seg, geometer.IllustrationPathSegmentLineC0) for seg in path.segs)

    assert isinstance(model_hlr, geometer.ModelHlrProjectionResultC0)
    assert len(model_hlr.views) == 1
    assert isinstance(model_hlr.views[0], geometer.HlrProjectedViewC0)
    assert isinstance(model_hlr.views[0].modes.outline, geometer.ProjectedGeometryC0)
    assert model_hlr.views[0].modes.outline.paths
    assert isinstance(model_hlr.views[0].modes.outline.paths[0], geometer.HlrProjectedPathC0)

    assert isinstance(mesh_hlr, geometer.HlrProjectionResultC0)
    assert isinstance(mesh_hlr.source, geometer.MeshCollectionHlrSourceC0)
    assert len(mesh_hlr.views) == 1
    assert mesh_hlr.views[0].modes.outline.paths

    assert isinstance(mesh_svg, geometer.MeshIllustrationResultC0)
    assert "<svg" in mesh_svg.svg
    assert isinstance(mesh_geom, geometer.MeshIllustrationGeometryC0)
    assert mesh_geom.stats == mesh_svg.stats
    assert mesh_geom.paths
    if line_mode is geometer.IllustrationLineModeC0.LINES:
        assert all(
            isinstance(seg, geometer.IllustrationPathSegmentLineC0)
            for path in mesh_geom.paths
            for seg in path.segs
        )


def test_public_c0_one_shot_helpers_match_persistent_client() -> None:
    executable = _executable()
    step = (ROOT / "tests/fixtures/step/embedded_models/SOT-23.STEP").read_bytes()
    view = geometer.MeshIllustrationView(direction=(0.4, 0.7, 1.0), up=(0.0, 1.0, 0.0))
    hlr_view = geometer.HlrViewSpec(id="preview", direction=view.direction, up=view.up)
    source = geometer.ModelAttachmentIllustrationSourceA0(kind="model", attachment="model")
    style = geometer.MeshIllustrationStyleA0(show_hlr_outline=True, show_hlr_detail=True)

    model_svg_req = geometer.ModelIllustrationRequestC0(
        schema="geometry.model_illustration.request.c0",
        source=source,
        view=view,
        style=style,
    )
    model_geom_req = geometer.ModelIllustrationGeometryRequestC0(
        schema="geometry.model_illustration_geometry.request.c0",
        source=source,
        view=view,
        style=style,
    )
    model_hlr_req = geometer.ModelHlrProjectionRequestC0(
        schema="geometry.model_hlr_projection.request.c0",
        views=(hlr_view,),
        output_outline=True,
        output_detail=True,
        output_bbox=False,
        fast=geometer.FastHlrOptionsA0(include_hidden=False),
    )
    mesh_hlr_req = geometer.MeshHlrProjectionRequestC0(
        schema="geometry.mesh_hlr_projection.request.c0",
        views=(hlr_view,),
        output_outline=True,
        output_detail=True,
        output_bbox=False,
        fast=geometer.FastHlrOptionsA0(include_hidden=False),
    )

    with geometer.GeometerClient(executable, client_name="c0-oneshot-parity") as client:
        tessellated = client.model_tessellation(step)
        expected_model_svg = client.model_illustration_c0(model_svg_req, step)
        expected_model_geom = client.model_illustration_geometry_c0(model_geom_req, step)
        expected_model_hlr = client.model_hlr_projection_c0(step, model_hlr_req)
        expected_mesh_hlr = client.mesh_hlr_projection_c0(tessellated.mesh_collection, mesh_hlr_req)
        mesh_svg_input = geometer.MeshIllustrationInputC0(
            schema="geometry.mesh_illustration.input.c0",
            meshes=tessellated.mesh_collection.meshes,
            view=view,
            style=style,
        )
        mesh_geom_input = geometer.MeshIllustrationGeometryInputC0(
            schema="geometry.mesh_illustration_geometry.input.c0",
            length_unit="millimeter",
            meshes=tessellated.mesh_collection.meshes,
            view=view,
            style=style,
        )
        expected_mesh_svg = client.mesh_illustration_c0(mesh_svg_input, hlr_projection=expected_mesh_hlr)
        expected_mesh_geom = client.mesh_illustration_geometry_c0(mesh_geom_input, hlr_projection=expected_mesh_hlr)

    assert geometer.model_illustration_c0(model_svg_req, step, executable=executable).svg == expected_model_svg.svg
    assert (
        geometer.model_illustration_geometry_c0(model_geom_req, step, executable=executable).geometry
        == expected_model_geom.geometry
    )
    assert (
        geometer.model_hlr_projection_c0(step, model_hlr_req, executable=executable).views
        == expected_model_hlr.views
    )
    assert (
        geometer.mesh_hlr_projection_c0(tessellated.mesh_collection, mesh_hlr_req, executable=executable).views
        == expected_mesh_hlr.views
    )
    assert (
        geometer.mesh_illustration_c0(mesh_svg_input, hlr_projection=expected_mesh_hlr, executable=executable)
        == expected_mesh_svg
    )
    assert (
        geometer.mesh_illustration_geometry_c0(
            mesh_geom_input, hlr_projection=expected_mesh_hlr, executable=executable
        )
        == expected_mesh_geom
    )


def test_public_c0_symbols_are_exported_in_all() -> None:
    expected = {
        "IllustrationLineModeC0",
        "IllustrationCurveOptionsC0",
        "IllustrationArcDirectionC0",
        "IllustrationPathSegmentLineC0",
        "IllustrationPathSegmentCircularArcByRadiusC0",
        "IllustrationPathSegmentBezierC0",
        "IllustrationPathSegmentC0",
        "IllustrationRingC0",
        "IllustrationRegionC0",
        "IllustrationGeometryLayerC0",
        "IllustrationGeometrySurfaceC0",
        "IllustrationGeometryPathC0",
        "IllustrationGeometryAttachmentC0",
        "MeshIllustrationGeometryC0",
        "MeshIllustrationGeometryInputC0",
        "MeshIllustrationGeometryRequestC0",
        "MeshIllustrationGeometryResultC0",
        "MeshIllustrationInputC0",
        "MeshIllustrationRequestC0",
        "MeshIllustrationResultC0",
        "ModelIllustrationLineworkOptionsC0",
        "ModelIllustrationRequestC0",
        "ModelIllustrationResultC0",
        "ModelIllustrationGeometryRequestC0",
        "ModelIllustrationGeometryResultC0",
        "ModelIllustrationGeometryC0",
        "HlrProjectedPathC0",
        "HlrProjectedViewC0",
        "HlrProjectionModesC0",
        "ProjectedBezierC0",
        "ProjectedGeometryC0",
        "MeshCollectionHlrSourceC0",
        "HlrProjectionResultC0",
        "ModelHlrProjectionRequestC0",
        "ModelHlrProjectionResultC0",
        "MeshHlrProjectionRequestC0",
        "model_illustration_geometry_c0",
        "model_illustration_c0",
        "mesh_illustration_geometry_c0",
        "mesh_illustration_c0",
        "model_hlr_projection_c0",
        "mesh_hlr_projection_c0",
    }
    assert expected <= set(geometer.__all__)
    for name in expected:
        assert hasattr(geometer, name)
