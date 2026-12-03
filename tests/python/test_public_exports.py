"""Automated public export-completeness, codecs, alias, and deprecation guards."""

from __future__ import annotations

import json
import warnings
from pathlib import Path
from typing import Any, cast

import pytest

import geometer
from geometer import (
    CONTRACT_CATALOG_SHA256,
    NORMALIZED_CATALOG_SHA256,
    ContractError,
    Diagnostic,
    DiagnosticA0,
    DiagnosticCategory,
    FragmentMetadata,
    GeometerClient,
    HlrProjectionOptionsA0,
    HlrProjectionResult,
    HlrProjectionResultC0,
    IllustrationCurveOptions,
    IllustrationCurveOptionsC0,
    IllustrationGeometryAttachmentC0,
    IllustrationGeometryBounds,
    IllustrationGeometryLayerC0,
    IllustrationGeometryPathC0,
    IllustrationGeometryPresentation,
    IllustrationGeometrySurfaceC0,
    IllustrationLineMode,
    IllustrationLineModeC0,
    IllustrationPathSegmentLine,
    IllustrationRegionC0,
    IllustrationRingC0,
    IllustrationSurfaceKind,
    MeshCollection,
    MeshCollectionA0,
    MeshHlrProjectionRequest,
    MeshHlrProjectionRequestB0,
    MeshHlrProjectionRequestC0,
    MeshHlrProjectionResult,
    MeshIllustrationGeometry,
    MeshIllustrationGeometryC0,
    MeshIllustrationGeometryInputB0,
    MeshIllustrationGeometryInputC0,
    MeshIllustrationGeometryResultC0,
    MeshIllustrationInputB0,
    MeshIllustrationInputC0,
    MeshIllustrationMaterial,
    MeshIllustrationMesh,
    MeshIllustrationRenderStats,
    MeshIllustrationView,
    ModelAttachmentIllustrationSource,
    ModelAttachmentIllustrationSourceA0,
    ModelBoundsOptions,
    ModelBoundsOptionsA0,
    ModelBoundsResult,
    ModelBoundsResultA0,
    ModelHlrProjectionRequest,
    ModelHlrProjectionRequestC0,
    ModelIllustrationGeometry,
    ModelIllustrationGeometryB0,
    ModelIllustrationGeometryRequestB0,
    ModelIllustrationGeometryRequestC0,
    ModelIllustrationLineworkOptions,
    ModelIllustrationRequest,
    ModelIllustrationRequestB0,
    ModelIllustrationRequestC0,
    codecs,
    decode_contract_json,
    encode_contract_json,
)
from geometer import _illustration, _illustration_geometry
from geometer._illustration_geometry import _validate_geometry_c0

ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "contracts" / "geometer" / "generated" / "wn_geometer_contract_catalog.a0.json"
SOT23_STEP = ROOT / "tests" / "fixtures" / "step" / "embedded_models" / "SOT-23.STEP"


def _load_catalog() -> dict[str, Any]:
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


def _declaration_dependencies(item: dict[str, Any]) -> set[str]:
    found: set[str] = set()

    def scan(type_spec: dict[str, Any] | None) -> None:
        if not type_spec:
            return
        if type_spec.get("kind") == "reference":
            found.add(type_spec["target"])
        elif type_spec.get("kind") == "array":
            scan(type_spec.get("element"))

    scan(item.get("base"))
    scan(item.get("index_value"))
    for prop in item.get("properties") or ():
        scan(prop.get("type"))
    for variant in item.get("variants") or ():
        scan(variant.get("type"))
    return found


def test_public_all_has_no_duplicates_or_dangling_symbols() -> None:
    for module in (geometer, codecs):
        exported = list(module.__all__)
        assert len(exported) == len(set(exported)), f"duplicate exports in {module.__name__}"
        for name in exported:
            assert hasattr(module, name), f"dangling export {name!r} in {module.__name__}.__all__"


def test_every_runtime_available_operation_has_public_types_and_client_method() -> None:
    catalog = _load_catalog()
    root_by_identity = {
        root["contract_identity"]: root["name"].rsplit(".", 1)[-1] for root in catalog["roots"]
    }
    exported = set(geometer.__all__)

    for operation in catalog["operations"]:
        if not operation["runtime_available"]:
            continue
        identity: str = operation["identity"]
        req_type = root_by_identity[operation["request_contract"]]
        res_type = root_by_identity[operation["result_contract"]]
        assert req_type in exported, f"{identity} request type {req_type} missing from geometer.__all__"
        assert res_type in exported, f"{identity} result type {res_type} missing from geometer.__all__"

        _, base, generation = identity.split(".")
        candidates = (f"{base}_{generation}", base)
        assert any(callable(getattr(GeometerClient, name, None)) for name in candidates), (
            f"{identity} has no public method on GeometerClient (checked {candidates})"
        )
        if generation == "c0":
            c0_name = f"{base}_c0"
            assert callable(getattr(GeometerClient, c0_name, None)), f"missing GeometerClient.{c0_name}"
            assert c0_name in exported, f"missing one-shot helper geometer.{c0_name}"


def test_every_c0_reachable_type_is_publicly_exported() -> None:
    catalog = _load_catalog()
    declarations = {item["name"]: item for item in catalog["declarations"]}
    c0_roots = [
        root["name"]
        for root in catalog["roots"]
        if root["contract_identity"].endswith(".c0") and not root["contract_identity"].startswith("geometer.")
    ]
    reachable: set[str] = set()

    def visit(name: str) -> None:
        if name in reachable:
            return
        reachable.add(name)
        for dependency in _declaration_dependencies(declarations[name]):
            visit(dependency)

    for root_name in c0_roots:
        visit(root_name)

    exported = set(geometer.__all__)
    missing = sorted(name.rsplit(".", 1)[-1] for name in reachable if name.rsplit(".", 1)[-1] not in exported)
    assert not missing, f"C0-reachable types missing from geometer.__all__: {missing}"


def test_catalog_hash_aliases_default_literals_and_generic_codecs() -> None:
    assert CONTRACT_CATALOG_SHA256 == NORMALIZED_CATALOG_SHA256
    assert len(CONTRACT_CATALOG_SHA256) == 64

    assert ModelIllustrationGeometryB0 is ModelIllustrationGeometry
    assert ModelIllustrationRequest is ModelIllustrationRequestC0
    assert MeshIllustrationGeometry is MeshIllustrationGeometryC0
    assert MeshHlrProjectionRequest is MeshHlrProjectionRequestC0
    assert MeshHlrProjectionResult is HlrProjectionResultC0
    assert ModelHlrProjectionRequest is ModelHlrProjectionRequestC0
    assert IllustrationCurveOptions is IllustrationCurveOptionsC0
    assert IllustrationLineMode is IllustrationLineModeC0
    assert MeshCollection is MeshCollectionA0
    assert ModelBoundsOptions is ModelBoundsOptionsA0
    assert Diagnostic is DiagnosticA0
    assert HlrProjectionResult is not HlrProjectionResultC0
    assert ModelBoundsResult is not ModelBoundsResultA0

    # Zero schema= boilerplate on required Literal fields.
    request = ModelIllustrationRequest(
        source=ModelAttachmentIllustrationSource(),
        view=MeshIllustrationView(direction=(0.0, 0.0, 1.0), up=(0.0, 1.0, 0.0)),
        linework=ModelIllustrationLineworkOptions(line_mode=IllustrationLineMode.ARCS),
    )
    assert request.schema == "geometry.model_illustration.request.c0"
    assert request.source.kind == "model"
    assert IllustrationCurveOptions(line_mode=IllustrationLineMode.ARCS).line_mode is IllustrationLineModeC0.ARCS
    assert ModelHlrProjectionRequest().schema == "geometry.model_hlr_projection.request.c0"
    assert MeshHlrProjectionRequest().schema == "geometry.mesh_hlr_projection.request.c0"
    assert MeshCollection(meshes=()).schema == "geometry.mesh_collection.a0"
    assert IllustrationPathSegmentLine().kind == "line"

    encoded = encode_contract_json(request)
    assert b'"schema":"geometry.model_illustration.request.c0"' in encoded
    decoded = decode_contract_json(ModelIllustrationRequest, encoded)
    assert decoded == request
    assert decode_contract_json(ModelIllustrationRequestC0, encoded.decode("utf-8")) == request
    assert codecs.decode_model_illustration_request_c0_json(encoded) == request

    diag = Diagnostic(
        code="geometer.test.example",
        category=DiagnosticCategory.OPERATION,
        message="example",
        retryable=False,
    )
    assert decode_contract_json(Diagnostic, encode_contract_json(diag)) == diag

    with pytest.raises(ContractError):
        decode_contract_json(ModelHlrProjectionRequest, b"{}")
    with pytest.raises(TypeError):
        encode_contract_json(object())
    with pytest.raises(TypeError):
        decode_contract_json(cast(type[Any], dict), b"{}")


def test_c0_geometry_validation_and_hlr_type_check() -> None:
    stats = MeshIllustrationRenderStats(
        triangles=1,
        surface_draws=1,
        layered_surfaces=0,
        outlines=0,
        details=0,
        creases=0,
        commands=1,
    )
    view = MeshIllustrationView(direction=(0.0, 0.0, 1.0), up=(0.0, 1.0, 0.0))
    fragment = FragmentMetadata(
        input_triangles=1,
        output_triangles=1,
        fragment_sha256="0" * 64,
        linework_geometry_sha256="0" * 64,
    )
    metadata = MeshIllustrationGeometryResultC0(
        geometry=IllustrationGeometryAttachmentC0(byte_length=10, sha256="0" * 64),
        stats=stats,
        empty=False,
        fragment=fragment,
        warnings=(),
    )
    presentation = IllustrationGeometryPresentation(
        fill_rule="evenodd",
        line_cap="round",
        line_join="round",
        background="#ffffff",
        transparent_background=False,
        seam_width=0.0,
        padding=0.0,
    )
    bad_ring_geometry = MeshIllustrationGeometryC0(
        view=view,
        presentation=presentation,
        bounds=IllustrationGeometryBounds(min=(0.0, 0.0), max=(1.0, 1.0)),
        empty=False,
        stats=stats,
        fragment=fragment,
        warnings=(),
        surfaces=(
            IllustrationGeometrySurfaceC0(
                kind=IllustrationSurfaceKind.FUSED,
                layers=(
                    IllustrationGeometryLayerC0(
                        fill="#888888",
                        opacity=1.0,
                        regions=(
                            IllustrationRegionC0(
                                outer=IllustrationRingC0(
                                    points=((0.0, 0.0), (1.0, 0.0), (0.0, 1.0)),
                                    segs=(IllustrationPathSegmentLine(),),
                                )
                            ),
                        ),
                    ),
                ),
            ),
        ),
        paths=(),
    )
    with pytest.raises(ValueError, match="ring point/segment"):
        _validate_geometry_c0(bad_ring_geometry, metadata)

    empty_stats = MeshIllustrationRenderStats(
        triangles=0,
        surface_draws=0,
        layered_surfaces=0,
        outlines=0,
        details=0,
        creases=0,
        commands=0,
    )
    empty_meta = MeshIllustrationGeometryResultC0(
        geometry=IllustrationGeometryAttachmentC0(byte_length=10, sha256="0" * 64),
        stats=empty_stats,
        empty=True,
        fragment=fragment,
        warnings=(),
    )
    bad_empty_bounds = MeshIllustrationGeometryC0(
        view=view,
        presentation=presentation,
        bounds=IllustrationGeometryBounds(min=(0.0, 0.0), max=(1.0, 1.0)),
        empty=True,
        stats=empty_stats,
        fragment=fragment,
        warnings=(),
        surfaces=(),
        paths=(),
    )
    with pytest.raises(ValueError, match="empty flag contradicts bounds"):
        _validate_geometry_c0(bad_empty_bounds, empty_meta)

    bad_empty_paths = MeshIllustrationGeometryC0(
        view=view,
        presentation=presentation,
        bounds=None,
        empty=True,
        stats=empty_stats,
        fragment=fragment,
        warnings=(),
        surfaces=(),
        paths=(
            IllustrationGeometryPathC0(
                points=((0.0, 0.0), (1.0, 0.0)),
                segs=(IllustrationPathSegmentLine(),),
                color="#000000",
                width=0.1,
            ),
        ),
    )
    with pytest.raises(ValueError, match="empty geometry contains"):
        _validate_geometry_c0(bad_empty_paths, empty_meta)

    triangle = MeshIllustrationMesh(
        id="m0",
        positions=(0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0),
        indices=(0, 1, 2),
        materials=(MeshIllustrationMaterial(color=(0.5, 0.5, 0.5)),),
    )
    with pytest.raises(TypeError, match="HlrProjectionResultC0 or HlrProjectionResultB0"):
        _illustration.mesh_illustration_c0(
            cast(GeometerClient, object()),
            MeshIllustrationInputC0(meshes=(triangle,), view=view),
            timeout=None,
            hlr_projection=cast(Any, "invalid"),
        )
    with pytest.raises(TypeError, match="HlrProjectionResultC0 or HlrProjectionResultB0"):
        _illustration_geometry.mesh_illustration_geometry_c0(
            cast(GeometerClient, object()),
            MeshIllustrationGeometryInputC0(meshes=(triangle,), view=view),
            timeout=None,
            hlr_projection=cast(Any, "invalid"),
        )


def test_legacy_deprecations_and_live_c0_ergonomics() -> None:
    step_bytes = SOT23_STEP.read_bytes()
    view = MeshIllustrationView(direction=(0.0, 0.0, 1.0), up=(0.0, 1.0, 0.0))

    with GeometerClient() as client:
        # model_bounds on GeometerClient emits no deprecation warning.
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            bounds = client.model_bounds(step_bytes, ModelBoundsOptions())
            assert isinstance(bounds, ModelBoundsResultA0)
            assert bounds.bounds.size[0] > 0.0

            tess = client.model_tessellation(step_bytes)
            hlr_c0 = client.mesh_hlr_projection_c0(tess.mesh_collection)
            assert isinstance(hlr_c0, HlrProjectionResultC0)

            svg_c0 = client.model_illustration_c0(
                ModelIllustrationRequest(
                    source=ModelAttachmentIllustrationSource(),
                    view=view,
                ),
                step_bytes,
                media_type="application/step",
            )
            assert "<svg" in svg_c0.svg
            geom_c0 = client.model_illustration_geometry_c0(
                ModelIllustrationGeometryRequestC0(
                    source=ModelAttachmentIllustrationSourceA0(),
                    view=view,
                ),
                step_bytes,
                media_type="application/step",
            )
            assert geom_c0.geometry.stats == svg_c0.stats
        assert not [w for w in caught if issubclass(w.category, DeprecationWarning)]

        # Legacy GeometerClient methods emit exactly one DeprecationWarning each.
        with pytest.warns(DeprecationWarning, match="model_illustration_c0") as rec:
            client.model_illustration(
                ModelIllustrationRequestB0(source=ModelAttachmentIllustrationSourceA0(), view=view),
                step_bytes,
            )
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="model_illustration_geometry_c0") as rec:
            client.model_illustration_geometry(
                ModelIllustrationGeometryRequestB0(source=ModelAttachmentIllustrationSourceA0(), view=view),
                step_bytes,
            )
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="mesh_illustration_c0") as rec:
            client.mesh_illustration(MeshIllustrationInputB0(meshes=tess.mesh_collection.meshes, view=view))
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="mesh_illustration_geometry_c0") as rec:
            client.mesh_illustration_geometry(
                MeshIllustrationGeometryInputB0(meshes=tess.mesh_collection.meshes, view=view)
            )
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="mesh_hlr_projection_c0") as rec:
            client.mesh_hlr_projection(tess.mesh_collection, MeshHlrProjectionRequestB0())
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="mesh_hlr_projection_c0") as rec:
            client.mesh_hlr_projection_b0(tess.mesh_collection, MeshHlrProjectionRequestB0())
        assert len(rec) == 1

        with pytest.warns(DeprecationWarning, match="model_hlr_projection_c0") as rec:
            client.model_hlr_projection(step_bytes, HlrProjectionOptionsA0())
        assert len(rec) == 1

        mesh = tess.mesh_collection.meshes[0]
        assert mesh.indices is not None
        indexed = geometer.IndexedTriangleMesh(
            positions=mesh.positions,
            indices=mesh.indices,
        )
        with pytest.warns(DeprecationWarning, match="mesh_hlr_projection_c0") as rec:
            client.mesh_hlr_projection_a0(indexed, HlrProjectionOptionsA0())
        assert len(rec) == 1

    # One-shot legacy helpers emit exactly ONE DeprecationWarning (not two).
    with pytest.warns(DeprecationWarning, match="model_illustration_c0") as rec:
        geometer.model_illustration(
            ModelIllustrationRequestB0(source=ModelAttachmentIllustrationSourceA0(), view=view),
            step_bytes,
        )
    assert len(rec) == 1

    with pytest.warns(DeprecationWarning, match="model_illustration_geometry_c0") as rec:
        geometer.model_illustration_geometry(
            ModelIllustrationGeometryRequestB0(source=ModelAttachmentIllustrationSourceA0(), view=view),
            step_bytes,
        )
    assert len(rec) == 1

    with pytest.warns(DeprecationWarning, match="mesh_illustration_c0") as rec:
        geometer.mesh_illustration(MeshIllustrationInputB0(meshes=tess.mesh_collection.meshes, view=view))
    assert len(rec) == 1

    with pytest.warns(DeprecationWarning, match="mesh_illustration_geometry_c0") as rec:
        geometer.mesh_illustration_geometry(
            MeshIllustrationGeometryInputB0(meshes=tess.mesh_collection.meshes, view=view)
        )
    assert len(rec) == 1
