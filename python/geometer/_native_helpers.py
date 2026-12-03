"""One-shot generated-value APIs, using the maintained executable IPC client."""

from __future__ import annotations

import warnings
from pathlib import Path

from ._generated.contracts.models import (
    HlrProjectionResultB0,
    HlrProjectionResultC0,
    MeshCollectionA0,
    MeshHlrProjectionRequestC0,
    MeshIllustrationInputB0,
    MeshIllustrationInputC0,
    MeshIllustrationGeometryInputB0,
    MeshIllustrationGeometryInputC0,
    MeshIllustrationGeometryB0,
    MeshIllustrationGeometryC0,
    MeshIllustrationResultB0,
    MeshIllustrationResultC0,
    ModelHlrProjectionRequestC0,
    ModelHlrProjectionResultC0,
    ModelTessellationRequestA0,
    ModelIllustrationGeometryRequestB0,
    ModelIllustrationGeometryRequestC0,
    ModelIllustrationRequestB0,
    ModelIllustrationRequestC0,
    ModelIllustrationResultB0,
    ModelIllustrationResultC0,
)
from ._illustration import mesh_illustration as _mesh_illustration_b0
from ._illustration_geometry import mesh_illustration_geometry as _mesh_illustration_geometry_b0
from ._ipc_client import GeometerIpcClient
from ._model_illustration import (
    ModelIllustrationGeometry,
    ModelIllustrationGeometryC0,
    model_illustration as _model_illustration_b0,
    model_illustration_geometry as _model_illustration_geometry_b0,
)
from ._step_media_type import STEP_MEDIA_TYPE
from ._tessellation import ModelTessellation


def model_illustration(
    request: ModelIllustrationRequestB0,
    model: bytes | None = None,
    *,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelIllustrationResultB0:
    """Illustrate one STEP model or analytic scene with one managed process.

    .. deprecated:: 2026.12.4
        Use :func:`model_illustration_c0` instead.
    """
    warnings.warn(
        "geometer.model_illustration is deprecated and will be removed in a future release; "
        "use geometer.model_illustration_c0 instead.",
        DeprecationWarning,
        stacklevel=2,
    )
    with GeometerIpcClient(executable) as client:
        return _model_illustration_b0(client, request, model, timeout)


def model_illustration_geometry(
    request: ModelIllustrationGeometryRequestB0,
    model: bytes | None = None,
    *,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelIllustrationGeometry:
    """Return renderer-neutral model illustration geometry with one managed process.

    .. deprecated:: 2026.12.4
        Use :func:`model_illustration_geometry_c0` instead.
    """
    warnings.warn(
        "geometer.model_illustration_geometry is deprecated and will be removed in a future release; "
        "use geometer.model_illustration_geometry_c0 instead.",
        DeprecationWarning,
        stacklevel=2,
    )
    with GeometerIpcClient(executable) as client:
        return _model_illustration_geometry_b0(client, request, model, timeout)


def model_tessellation(
    model: bytes,
    options: ModelTessellationRequestA0 | None = None,
    *,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelTessellation:
    """Tessellate STEP bytes with one owned executable process.

    Uses normal package executable discovery unless explicitly overridden.
    For repeated work, use GeometerClient.model_tessellation instead.
    """
    with GeometerIpcClient(executable) as client:
        return client.model_tessellation(model, options, timeout=timeout)


def mesh_illustration_geometry(
    input: MeshIllustrationGeometryInputB0,
    *,
    hlr_projection: HlrProjectionResultB0 | None = None,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> MeshIllustrationGeometryB0:
    """Return owning millimeter drawing geometry with one managed native process.

    No SVG is generated. Prefer the persistent client for repeated work.

    .. deprecated:: 2026.12.4
        Use :func:`mesh_illustration_geometry_c0` instead.
    """
    warnings.warn(
        "geometer.mesh_illustration_geometry is deprecated and will be removed in a future release; "
        "use geometer.mesh_illustration_geometry_c0 instead.",
        DeprecationWarning,
        stacklevel=2,
    )
    with GeometerIpcClient(executable) as client:
        return _mesh_illustration_geometry_b0(client, input, timeout, hlr_projection)


def mesh_illustration(
    input: MeshIllustrationInputB0,
    *,
    hlr_projection: HlrProjectionResultB0 | None = None,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> MeshIllustrationResultB0:
    """Render a generated illustration input to SVG with one owned process.

    Optional HLR must be visible-only polylines from the same millimeter model,
    placement and matching view. Native Geometer handles composition/mirroring.
    fuse_surfaces defaults to true. This does not compute HLR automatically.
    Timeout/error/shutdown behavior is identical to the persistent client;
    timeout is a local operation deadline, not a total process-lifetime limit.

    .. deprecated:: 2026.12.4
        Use :func:`mesh_illustration_c0` instead.
    """
    warnings.warn(
        "geometer.mesh_illustration is deprecated and will be removed in a future release; "
        "use geometer.mesh_illustration_c0 instead.",
        DeprecationWarning,
        stacklevel=2,
    )
    with GeometerIpcClient(executable) as client:
        return _mesh_illustration_b0(client, input, timeout, hlr_projection)


def model_illustration_c0(
    request: ModelIllustrationRequestC0,
    model: bytes | None = None,
    *,
    media_type: str = STEP_MEDIA_TYPE,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelIllustrationResultC0:
    """Illustrate one STEP model or analytic scene with C0 arc-fitted SVG in one managed process."""
    with GeometerIpcClient(executable) as client:
        return client.model_illustration_c0(request, model, media_type=media_type, timeout=timeout)


def model_illustration_geometry_c0(
    request: ModelIllustrationGeometryRequestC0,
    model: bytes | None = None,
    *,
    media_type: str = STEP_MEDIA_TYPE,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelIllustrationGeometryC0:
    """Return C0 renderer-neutral model illustration geometry with one managed process."""
    with GeometerIpcClient(executable) as client:
        return client.model_illustration_geometry_c0(request, model, media_type=media_type, timeout=timeout)


def mesh_illustration_geometry_c0(
    input: MeshIllustrationGeometryInputC0,
    *,
    hlr_projection: HlrProjectionResultC0 | HlrProjectionResultB0 | None = None,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> MeshIllustrationGeometryC0:
    """Return C0 millimeter drawing geometry with one managed native process."""
    with GeometerIpcClient(executable) as client:
        return client.mesh_illustration_geometry_c0(input, hlr_projection=hlr_projection, timeout=timeout)


def mesh_illustration_c0(
    input: MeshIllustrationInputC0,
    *,
    hlr_projection: HlrProjectionResultC0 | HlrProjectionResultB0 | None = None,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> MeshIllustrationResultC0:
    """Render a C0 mesh illustration input to arc-fitted SVG with one owned process."""
    with GeometerIpcClient(executable) as client:
        return client.mesh_illustration_c0(input, hlr_projection=hlr_projection, timeout=timeout)


def model_hlr_projection_c0(
    model: bytes,
    request: ModelHlrProjectionRequestC0 | None = None,
    *,
    media_type: str = STEP_MEDIA_TYPE,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> ModelHlrProjectionResultC0:
    """Project a STEP attachment through the governed C0 HLR operation in one managed process."""
    with GeometerIpcClient(executable) as client:
        return client.model_hlr_projection_c0(model, request, media_type=media_type, timeout=timeout)


def mesh_hlr_projection_c0(
    meshes: MeshCollectionA0,
    request: MeshHlrProjectionRequestC0 | None = None,
    *,
    executable: str | Path | None = None,
    timeout: float | None = None,
) -> HlrProjectionResultC0:
    """Project a colored mesh collection through the governed C0 HLR operation in one managed process."""
    with GeometerIpcClient(executable) as client:
        return client.mesh_hlr_projection_c0(meshes, request, timeout=timeout)
