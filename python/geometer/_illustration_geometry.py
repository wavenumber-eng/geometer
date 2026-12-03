"""Typed illustration drawing geometry over the existing attachment transport."""

from __future__ import annotations

from hashlib import sha256
from typing import TYPE_CHECKING

from ._generated.contracts.codecs import (
    decode_mesh_illustration_geometry_b0_json,
    decode_mesh_illustration_geometry_c0_json,
    encode_hlr_projection_result_b0_json,
    encode_hlr_projection_result_c0_json,
)
from ._generated.contracts.models import (
    HlrProjectionResultB0,
    HlrProjectionResultC0,
    IllustrationGeometryLayerC0,
    MeshIllustrationGeometryB0,
    MeshIllustrationGeometryC0,
    MeshIllustrationGeometryInputB0,
    MeshIllustrationGeometryInputC0,
    MeshIllustrationGeometryRequestB0,
    MeshIllustrationGeometryRequestC0,
    MeshIllustrationGeometryResultB0,
    MeshIllustrationGeometryResultC0,
    ModelIllustrationGeometryResultC0,
    OperationFailureA0,
    OperationFailureB0,
    OperationFailureC0,
)
from ._ipc_a0 import Attachment
from ._illustration_input import _mesh_attachment

if TYPE_CHECKING:
    from ._ipc_client import GeometerIpcClient, OperationResponse


def mesh_illustration_geometry(
    client: GeometerIpcClient,
    input: MeshIllustrationGeometryInputB0,
    timeout: float | None,
    hlr_projection: HlrProjectionResultB0 | None = None,
) -> MeshIllustrationGeometryB0:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    mesh_data = _mesh_attachment(
        input, "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryB0.MeshIllustrationGeometryInputB0"
    )
    request = MeshIllustrationGeometryRequestB0(
        schema="geometry.mesh_illustration_geometry.request.b0",
        view=input.view,
        prepare=input.prepare,
        style=input.style,
        clipping=input.clipping,
    )
    attachments = [
        Attachment(
            name="mesh_collection",
            media_type="application/vnd.wavenumber.geometer.mesh-collection+json",
            data=mesh_data,
        )
    ]
    if hlr_projection is not None:
        attachments.append(
            Attachment(
                name="hlr_projection",
                media_type="application/vnd.wavenumber.geometer.hlr-projection+json",
                data=encode_hlr_projection_result_b0_json(hlr_projection),
            )
        )
    response = client.execute("geometry.mesh_illustration_geometry.b0", request, tuple(attachments), timeout=timeout)
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    try:
        return _decode_response(response)
    except Exception as error:
        client._terminate()
        raise GeometerIpcProtocolError(f"invalid illustration geometry response: {error}") from error


def _decode_response(response: OperationResponse) -> MeshIllustrationGeometryB0:
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise ValueError("unexpected failed response")
    metadata = response.outcome.result
    if not isinstance(metadata, MeshIllustrationGeometryResultB0) or len(response.attachments) != 1:
        raise ValueError("expected an illustration geometry result with one attachment")
    attachment = response.attachments[0]
    if (
        attachment.name != "illustration_geometry"
        or attachment.media_type != "application/vnd.wavenumber.geometer.illustration-geometry+json"
        or len(attachment.data) != metadata.geometry.byte_length
        or sha256(attachment.data).hexdigest() != metadata.geometry.sha256
    ):
        raise ValueError("geometry attachment metadata mismatch")
    geometry = decode_mesh_illustration_geometry_b0_json(attachment.data)
    if geometry.stats != metadata.stats or geometry.warnings != metadata.warnings:
        raise ValueError("geometry statistics/warnings mismatch")
    if geometry.bounds is not None and any(a > b for a, b in zip(geometry.bounds.min, geometry.bounds.max)):
        raise ValueError("geometry bounds are reversed")
    layers = rings = points = 0
    for surface in geometry.surfaces:
        layers += len(surface.layers)
        for layer in surface.layers:
            rings += len(layer.rings)
            points += sum(len(ring.points) for ring in layer.rings)
            if layers > 2000000 or rings > 2000000 or points > 6000000:
                raise ValueError("geometry exceeds aggregate count limit")
    if layers != geometry.stats.surface_draws or layers + len(geometry.lines) != geometry.stats.commands:
        raise ValueError("geometry draw counts mismatch")
    return geometry


def mesh_illustration_geometry_c0(
    client: GeometerIpcClient,
    input: MeshIllustrationGeometryInputC0,
    timeout: float | None,
    hlr_projection: HlrProjectionResultC0 | HlrProjectionResultB0 | None = None,
) -> MeshIllustrationGeometryC0:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    mesh_data = _mesh_attachment(
        input, "Wavenumber.Geometer.Contracts.MeshIllustrationGeometryC0.MeshIllustrationGeometryInputC0"
    )
    request = MeshIllustrationGeometryRequestC0(
        schema="geometry.mesh_illustration_geometry.request.c0",
        view=input.view,
        prepare=input.prepare,
        style=input.style,
        clipping=input.clipping,
        curves=input.curves,
    )
    attachments = [
        Attachment(
            name="mesh_collection",
            media_type="application/vnd.wavenumber.geometer.mesh-collection+json",
            data=mesh_data,
        )
    ]
    if hlr_projection is not None:
        if isinstance(hlr_projection, HlrProjectionResultC0):
            hlr_data = encode_hlr_projection_result_c0_json(hlr_projection)
        elif isinstance(hlr_projection, HlrProjectionResultB0):
            hlr_data = encode_hlr_projection_result_b0_json(hlr_projection)
        else:
            raise TypeError(
                "hlr_projection must be HlrProjectionResultC0 or HlrProjectionResultB0, "
                f"got {type(hlr_projection).__name__}"
            )
        attachments.append(
            Attachment(
                name="hlr_projection",
                media_type="application/vnd.wavenumber.geometer.hlr-projection+json",
                data=hlr_data,
            )
        )
    response = client.execute("geometry.mesh_illustration_geometry.c0", request, tuple(attachments), timeout=timeout)
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    try:
        return _decode_response_c0(response)
    except Exception as error:
        client._terminate()
        raise GeometerIpcProtocolError(f"invalid C0 illustration geometry response: {error}") from error


def _decode_response_c0(response: OperationResponse) -> MeshIllustrationGeometryC0:
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise ValueError("unexpected failed response")
    metadata = response.outcome.result
    if not isinstance(metadata, MeshIllustrationGeometryResultC0) or len(response.attachments) != 1:
        raise ValueError("expected a C0 illustration geometry result with one attachment")
    attachment = response.attachments[0]
    if (
        attachment.name != "illustration_geometry"
        or attachment.media_type != "application/vnd.wavenumber.geometer.illustration-geometry+json"
        or len(attachment.data) != metadata.geometry.byte_length
        or sha256(attachment.data).hexdigest() != metadata.geometry.sha256
    ):
        raise ValueError("C0 geometry attachment metadata mismatch")
    geometry = decode_mesh_illustration_geometry_c0_json(attachment.data)
    _validate_geometry_c0(geometry, metadata)
    return geometry


def _count_layer_regions_c0(layer: IllustrationGeometryLayerC0) -> tuple[int, int]:
    rings = 0
    points = 0
    for region in layer.regions:
        region_rings = (region.outer, *(region.holes or ()))
        rings += len(region_rings)
        for ring in region_rings:
            points += len(ring.points)
            if ring.segs is not None and len(ring.segs) != len(ring.points):
                raise ValueError("C0 geometry ring point/segment count mismatch")
    return rings, points


def _validate_geometry_c0(
    geometry: MeshIllustrationGeometryC0,
    metadata: MeshIllustrationGeometryResultC0 | ModelIllustrationGeometryResultC0,
) -> None:
    if (
        geometry.stats != metadata.stats
        or geometry.warnings != metadata.warnings
        or geometry.empty != metadata.empty
        or geometry.fragment != metadata.fragment
    ):
        raise ValueError("C0 geometry metadata mismatch")
    if geometry.empty != (geometry.bounds is None):
        raise ValueError("C0 geometry empty flag contradicts bounds presence")
    if geometry.empty and (geometry.surfaces or geometry.paths):
        raise ValueError("C0 empty geometry contains surfaces or paths")
    if geometry.bounds is not None and any(a > b for a, b in zip(geometry.bounds.min, geometry.bounds.max)):
        raise ValueError("C0 geometry bounds are reversed")
    layers = rings = points = 0
    for surface in geometry.surfaces:
        layers += len(surface.layers)
        for layer in surface.layers:
            layer_rings, layer_points = _count_layer_regions_c0(layer)
            rings += layer_rings
            points += layer_points
            if layers > 2_000_000 or rings > 2_000_000 or points > 6_000_000:
                raise ValueError("C0 geometry exceeds aggregate count limit")
    if len(geometry.paths) > 1_000_000:
        raise ValueError("C0 geometry exceeds path count limit")
    if any(len(path.points) != len(path.segs) + 1 for path in geometry.paths):
        raise ValueError("C0 geometry path point/segment count mismatch")
    if layers != geometry.stats.surface_draws:
        raise ValueError("C0 geometry draw counts mismatch")
