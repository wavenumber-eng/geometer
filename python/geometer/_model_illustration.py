"""One-pass model and analytic illustration over executable IPC."""

from __future__ import annotations

from dataclasses import dataclass
from hashlib import sha256
from typing import TYPE_CHECKING

from ._generated.contracts.codecs import (
    decode_mesh_illustration_geometry_b0_json,
    decode_mesh_illustration_geometry_c0_json,
)
from ._generated.contracts.models import (
    AnalyticIllustrationSourceA0,
    MeshIllustrationGeometryB0,
    MeshIllustrationGeometryC0,
    ModelAttachmentIllustrationSourceA0,
    ModelIllustrationGeometryRequestB0,
    ModelIllustrationGeometryRequestC0,
    ModelIllustrationGeometryResultB0,
    ModelIllustrationGeometryResultC0,
    ModelIllustrationRequestB0,
    ModelIllustrationRequestC0,
    ModelIllustrationResultB0,
    ModelIllustrationResultC0,
    OperationFailureA0,
    OperationFailureB0,
    OperationFailureC0,
)
from ._illustration_geometry import _validate_geometry_c0
from ._ipc_a0 import Attachment
from ._step_media_type import STEP_MEDIA_TYPE

if TYPE_CHECKING:
    from ._ipc_client import GeometerIpcClient, OperationResponse


@dataclass(frozen=True, slots=True)
class ModelIllustrationGeometry:
    """Governed operation metadata paired with renderer-neutral geometry."""

    metadata: ModelIllustrationGeometryResultB0
    geometry: MeshIllustrationGeometryB0


ModelIllustrationGeometryB0 = ModelIllustrationGeometry


@dataclass(frozen=True, slots=True)
class ModelIllustrationGeometryC0:
    """Governed C0 operation metadata paired with arc-fitted drawing geometry."""

    metadata: ModelIllustrationGeometryResultC0
    geometry: MeshIllustrationGeometryC0


def _attachments(
    source: ModelAttachmentIllustrationSourceA0 | AnalyticIllustrationSourceA0,
    model: bytes | None,
    media_type: str = STEP_MEDIA_TYPE,
) -> tuple[Attachment, ...]:
    if isinstance(source, ModelAttachmentIllustrationSourceA0):
        if model is None:
            raise ValueError("a model illustration source requires STEP model bytes")
        return (Attachment(name="model", media_type=media_type, data=model),)
    if model is not None:
        raise ValueError("an analytic illustration source does not accept model bytes")
    return ()


def model_illustration(
    client: GeometerIpcClient,
    request: ModelIllustrationRequestB0,
    model: bytes | None,
    timeout: float | None,
) -> ModelIllustrationResultB0:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    response = client.execute(
        "geometry.model_illustration.b0",
        request,
        _attachments(request.source, model),
        timeout=timeout,
    )
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    if not isinstance(response.outcome.result, ModelIllustrationResultB0) or response.attachments:
        client._terminate()
        raise GeometerIpcProtocolError("model illustration returned an incompatible response")
    return response.outcome.result


def model_illustration_geometry(
    client: GeometerIpcClient,
    request: ModelIllustrationGeometryRequestB0,
    model: bytes | None,
    timeout: float | None,
) -> ModelIllustrationGeometry:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    response = client.execute(
        "geometry.model_illustration_geometry.b0",
        request,
        _attachments(request.source, model),
        timeout=timeout,
    )
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    try:
        return _decode_geometry(response)
    except Exception as error:
        client._terminate()
        raise GeometerIpcProtocolError(f"invalid model illustration geometry response: {error}") from error


def _decode_geometry(response: OperationResponse) -> ModelIllustrationGeometry:
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise ValueError("unexpected failed response")
    metadata = response.outcome.result
    if not isinstance(metadata, ModelIllustrationGeometryResultB0) or len(response.attachments) != 1:
        raise ValueError("expected one model illustration geometry attachment")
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
    return ModelIllustrationGeometry(metadata=metadata, geometry=geometry)


def model_illustration_c0(
    client: GeometerIpcClient,
    request: ModelIllustrationRequestC0,
    model: bytes | None,
    timeout: float | None,
    *,
    media_type: str = STEP_MEDIA_TYPE,
) -> ModelIllustrationResultC0:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    response = client.execute(
        "geometry.model_illustration.c0",
        request,
        _attachments(request.source, model, media_type),
        timeout=timeout,
    )
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    if not isinstance(response.outcome.result, ModelIllustrationResultC0) or response.attachments:
        client._terminate()
        raise GeometerIpcProtocolError("C0 model illustration returned an incompatible response")
    return response.outcome.result


def model_illustration_geometry_c0(
    client: GeometerIpcClient,
    request: ModelIllustrationGeometryRequestC0,
    model: bytes | None,
    timeout: float | None,
    *,
    media_type: str = STEP_MEDIA_TYPE,
) -> ModelIllustrationGeometryC0:
    from ._ipc_client import GeometerIpcProtocolError, GeometerOperationError

    response = client.execute(
        "geometry.model_illustration_geometry.c0",
        request,
        _attachments(request.source, model, media_type),
        timeout=timeout,
    )
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise GeometerOperationError(response.outcome.operation, response.outcome.diagnostics)
    try:
        return _decode_geometry_c0(response)
    except Exception as error:
        client._terminate()
        raise GeometerIpcProtocolError(f"invalid C0 model illustration geometry response: {error}") from error


def _decode_geometry_c0(response: OperationResponse) -> ModelIllustrationGeometryC0:
    if isinstance(response.outcome, (OperationFailureA0, OperationFailureB0, OperationFailureC0)):
        raise ValueError("unexpected failed response")
    metadata = response.outcome.result
    if not isinstance(metadata, ModelIllustrationGeometryResultC0) or len(response.attachments) != 1:
        raise ValueError("expected one C0 model illustration geometry attachment")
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
    return ModelIllustrationGeometryC0(metadata=metadata, geometry=geometry)
