//! Owning illustration drawing geometry through governed JSON attachments.

#[cfg(feature = "direct-static")]
use crate::GeometerDirectClient;
use crate::contracts::{
    self, HlrProjectionResultA0, HlrProjectionResultB0, IllustrationGeometryLayerC0,
    MeshCollectionA0, MeshIllustrationGeometryA0, MeshIllustrationGeometryB0,
    MeshIllustrationGeometryC0, MeshIllustrationGeometryInputA0, MeshIllustrationGeometryInputB0,
    MeshIllustrationGeometryInputC0, MeshIllustrationGeometryRequestA0,
    MeshIllustrationGeometryRequestB0, MeshIllustrationGeometryRequestC0, OperationOutcomeA0,
    OperationOutcomeB0, OperationOutcomeC0, OperationResultValueA0, OperationResultValueB0,
    OperationResultValueC0, Validate,
};
use crate::illustration::MeshIllustrationHlrC0;
use crate::ipc::Attachment;
use crate::{GeometerClient, GeometerClientError, OperationResponse};
use sha2::{Digest, Sha256};

macro_rules! impl_illustration_geometry_client {
    ($client:ty) => {
        impl $client {
            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_c0`] instead.
            ///
            /// Return ordered shaded millimeter surfaces and lines without generating SVG.
            pub async fn mesh_illustration_geometry(
                &self,
                input: MeshIllustrationGeometryInputB0,
            ) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
                run_illustration_geometry_request(self, input, None).await
            }

            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_with_hlr_c0`] instead.
            ///
            /// Compose visible-only millimeter HLR from the same model/placement/view.
            pub async fn mesh_illustration_geometry_with_hlr(
                &self,
                input: MeshIllustrationGeometryInputB0,
                hlr: HlrProjectionResultB0,
            ) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
                run_illustration_geometry_request(self, input, Some(hlr)).await
            }

            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_c0`] instead.
            ///
            /// Execute the strict A0 compatibility geometry operation.
            pub async fn mesh_illustration_geometry_a0(
                &self,
                input: MeshIllustrationGeometryInputA0,
            ) -> Result<MeshIllustrationGeometryA0, GeometerClientError> {
                run_illustration_geometry_request_a0(self, input, None).await
            }

            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_with_hlr_c0`] instead.
            ///
            /// Execute the strict A0 compatibility geometry composition operation.
            pub async fn mesh_illustration_geometry_with_hlr_a0(
                &self,
                input: MeshIllustrationGeometryInputA0,
                hlr: HlrProjectionResultA0,
            ) -> Result<MeshIllustrationGeometryA0, GeometerClientError> {
                run_illustration_geometry_request_a0(self, input, Some(hlr)).await
            }

            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_c0`] instead.
            ///
            /// Generation-explicit alias for the canonical B0 geometry operation.
            pub async fn mesh_illustration_geometry_b0(
                &self,
                input: MeshIllustrationGeometryInputB0,
            ) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
                run_illustration_geometry_request(self, input, None).await
            }

            /// **Deprecated:** Use [`Self::mesh_illustration_geometry_with_hlr_c0`] instead.
            ///
            /// Generation-explicit alias for canonical B0 geometry composition.
            pub async fn mesh_illustration_geometry_with_hlr_b0(
                &self,
                input: MeshIllustrationGeometryInputB0,
                hlr: HlrProjectionResultB0,
            ) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
                run_illustration_geometry_request(self, input, Some(hlr)).await
            }

            /// Execute the C0 geometry operation (chained arc-fitted paths and regions).
            pub async fn mesh_illustration_geometry_c0(
                &self,
                input: MeshIllustrationGeometryInputC0,
            ) -> Result<MeshIllustrationGeometryC0, GeometerClientError> {
                run_illustration_geometry_request_c0(self, input, None).await
            }

            /// Execute the C0 geometry operation composed with matching C0 or B0 HLR.
            pub async fn mesh_illustration_geometry_with_hlr_c0(
                &self,
                input: MeshIllustrationGeometryInputC0,
                hlr: impl Into<MeshIllustrationHlrC0>,
            ) -> Result<MeshIllustrationGeometryC0, GeometerClientError> {
                run_illustration_geometry_request_c0(self, input, Some(hlr.into())).await
            }
        }
    };
}

impl_illustration_geometry_client!(GeometerClient);
impl_illustration_geometry_client!(crate::runtime::WorkerClient<'_>);
#[cfg(feature = "direct-static")]
impl_illustration_geometry_client!(GeometerDirectClient);

async fn run_illustration_geometry_request<B: crate::backend::OperationBackend>(
    backend: &B,
    input: MeshIllustrationGeometryInputB0,
    hlr: Option<HlrProjectionResultB0>,
) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
    input.validate_at("")?;
    let request = MeshIllustrationGeometryRequestB0 {
        schema: "geometry.mesh_illustration_geometry.request.b0".to_owned(),
        view: input.view,
        prepare: input.prepare,
        style: input.style,
        clipping: input.clipping,
    };
    let collection = MeshCollectionA0 {
        schema: "geometry.mesh_collection.a0".to_owned(),
        length_unit: input.length_unit,
        meshes: input.meshes,
    };
    let mut attachments = vec![Attachment {
        name: "mesh_collection".to_owned(),
        media_type: "application/vnd.wavenumber.geometer.mesh-collection+json".to_owned(),
        data: contracts::encode_json(&collection)?,
    }];
    if let Some(hlr) = hlr {
        attachments.push(Attachment {
            name: "hlr_projection".to_owned(),
            media_type: "application/vnd.wavenumber.geometer.hlr-projection+json".to_owned(),
            data: contracts::encode_json(&hlr)?,
        });
    }
    let response = backend
        .execute_operation(
            "geometry.mesh_illustration_geometry.b0",
            &contracts::encode_json(&request)?,
            attachments,
        )
        .await?;
    crate::backend::contain_protocol_result(backend, decode_response_b0(response)).await
}

fn invalid(message: &str) -> GeometerClientError {
    GeometerClientError::Protocol(format!("mesh_illustration_geometry: {message}"))
}

fn decode_response_b0(
    response: OperationResponse,
) -> Result<MeshIllustrationGeometryB0, GeometerClientError> {
    let success = match response.outcome.into_b0()? {
        OperationOutcomeB0::Failure(failure) => {
            return Err(GeometerClientError::Operation {
                operation: failure.operation,
                diagnostics: failure.diagnostics,
            });
        }
        OperationOutcomeB0::Success(value) => value,
    };
    let OperationResultValueB0::MeshIllustrationGeometry(metadata) = success.result else {
        return Err(invalid("wrong result type"));
    };
    if response.attachments.len() != 1 {
        return Err(invalid("expected one geometry attachment"));
    }
    let attachment = &response.attachments[0];
    if !geometry_attachment_matches(
        attachment,
        metadata.geometry.byte_length as usize,
        &metadata.geometry.sha256,
    ) {
        return Err(invalid("geometry attachment metadata mismatch"));
    }
    let geometry = contracts::decode_mesh_illustration_geometry_b0_json(&attachment.data)
        .map_err(|error| invalid(&format!("invalid geometry: {error}")))?;
    if geometry.stats != metadata.stats
        || geometry.warnings != metadata.warnings
        || geometry.empty != metadata.empty
        || geometry.fragment != metadata.fragment
    {
        return Err(invalid("geometry metadata mismatch"));
    }
    validate_geometry_counts(&geometry)?;
    Ok(geometry)
}

fn geometry_attachment_matches(attachment: &Attachment, byte_length: usize, sha256: &str) -> bool {
    attachment.name == "illustration_geometry"
        && attachment.media_type == "application/vnd.wavenumber.geometer.illustration-geometry+json"
        && attachment.data.len() == byte_length
        && format!("{:x}", Sha256::digest(&attachment.data)) == sha256
}

async fn run_illustration_geometry_request_a0<B: crate::backend::OperationBackend>(
    backend: &B,
    input: MeshIllustrationGeometryInputA0,
    hlr: Option<HlrProjectionResultA0>,
) -> Result<MeshIllustrationGeometryA0, GeometerClientError> {
    input.validate_at("")?;
    let request = MeshIllustrationGeometryRequestA0 {
        schema: "geometry.mesh_illustration_geometry.request.a0".to_owned(),
        view: input.view,
        prepare: input.prepare,
        style: input.style,
    };
    let collection = MeshCollectionA0 {
        schema: "geometry.mesh_collection.a0".to_owned(),
        length_unit: input.length_unit,
        meshes: input.meshes,
    };
    let mut attachments = vec![Attachment {
        name: "mesh_collection".to_owned(),
        media_type: "application/vnd.wavenumber.geometer.mesh-collection+json".to_owned(),
        data: contracts::encode_json(&collection)?,
    }];
    if let Some(hlr) = hlr {
        attachments.push(Attachment {
            name: "hlr_projection".to_owned(),
            media_type: "application/vnd.wavenumber.geometer.hlr-projection+json".to_owned(),
            data: contracts::encode_json(&hlr)?,
        });
    }
    let response = backend
        .execute_operation(
            "geometry.mesh_illustration_geometry.a0",
            &contracts::encode_json(&request)?,
            attachments,
        )
        .await?;
    crate::backend::contain_protocol_result(backend, decode_response_a0(response)).await
}

fn decode_response_a0(
    response: OperationResponse,
) -> Result<MeshIllustrationGeometryA0, GeometerClientError> {
    let success = match response.outcome.into_a0()? {
        OperationOutcomeA0::Failure(failure) => {
            return Err(GeometerClientError::Operation {
                operation: failure.operation,
                diagnostics: failure.diagnostics,
            });
        }
        OperationOutcomeA0::Success(value) => value,
    };
    let OperationResultValueA0::MeshIllustrationGeometry(metadata) = success.result else {
        return Err(invalid("wrong A0 result type"));
    };
    if response.attachments.len() != 1 {
        return Err(invalid("expected one A0 geometry attachment"));
    }
    let attachment = &response.attachments[0];
    if attachment.name != "illustration_geometry"
        || attachment.media_type != "application/vnd.wavenumber.geometer.illustration-geometry+json"
        || attachment.data.len() != metadata.geometry.byte_length as usize
        || format!("{:x}", Sha256::digest(&attachment.data)) != metadata.geometry.sha256
    {
        return Err(invalid("A0 geometry attachment metadata mismatch"));
    }
    let geometry = contracts::decode_mesh_illustration_geometry_a0_json(&attachment.data)
        .map_err(|error| invalid(&format!("invalid A0 geometry: {error}")))?;
    if geometry.stats != metadata.stats || geometry.warnings != metadata.warnings {
        return Err(invalid("A0 geometry statistics/warnings mismatch"));
    }
    Ok(geometry)
}

fn validate_geometry_counts(
    geometry: &MeshIllustrationGeometryB0,
) -> Result<(), GeometerClientError> {
    if geometry
        .bounds
        .as_ref()
        .is_some_and(|bounds| bounds.min.iter().zip(&bounds.max).any(|(a, b)| a > b))
    {
        return Err(invalid("geometry bounds are reversed"));
    }
    let (mut layers, mut rings, mut points) = (0_usize, 0_usize, 0_usize);
    for surface in &geometry.surfaces {
        layers += surface.layers.len();
        for layer in &surface.layers {
            rings += layer.rings.len();
            points += layer
                .rings
                .iter()
                .map(|ring| ring.points.len())
                .sum::<usize>();
            if layers > 2000000 || rings > 2000000 || points > 6000000 {
                return Err(invalid("geometry exceeds aggregate count limit"));
            }
        }
    }
    if layers != geometry.stats.surface_draws as usize
        || layers + geometry.lines.len() != geometry.stats.commands as usize
    {
        return Err(invalid("geometry draw counts mismatch"));
    }
    Ok(())
}

async fn run_illustration_geometry_request_c0<B: crate::backend::OperationBackend>(
    backend: &B,
    input: MeshIllustrationGeometryInputC0,
    hlr: Option<MeshIllustrationHlrC0>,
) -> Result<MeshIllustrationGeometryC0, GeometerClientError> {
    input.validate_at("")?;
    let request = MeshIllustrationGeometryRequestC0 {
        schema: "geometry.mesh_illustration_geometry.request.c0".to_owned(),
        view: input.view,
        prepare: input.prepare,
        style: input.style,
        clipping: input.clipping,
        curves: input.curves,
    };
    let collection = MeshCollectionA0 {
        schema: "geometry.mesh_collection.a0".to_owned(),
        length_unit: input.length_unit,
        meshes: input.meshes,
    };
    let mut attachments = vec![Attachment {
        name: "mesh_collection".to_owned(),
        media_type: "application/vnd.wavenumber.geometer.mesh-collection+json".to_owned(),
        data: contracts::encode_json(&collection)?,
    }];
    if let Some(hlr) = hlr {
        attachments.push(Attachment {
            name: "hlr_projection".to_owned(),
            media_type: "application/vnd.wavenumber.geometer.hlr-projection+json".to_owned(),
            data: hlr.encode_json()?,
        });
    }
    let response = backend
        .execute_operation(
            "geometry.mesh_illustration_geometry.c0",
            &contracts::encode_json(&request)?,
            attachments,
        )
        .await?;
    crate::backend::contain_protocol_result(backend, decode_response_c0(response)).await
}

fn decode_response_c0(
    response: OperationResponse,
) -> Result<MeshIllustrationGeometryC0, GeometerClientError> {
    let success = match response.outcome.into_c0()? {
        OperationOutcomeC0::Failure(failure) => {
            return Err(GeometerClientError::Operation {
                operation: failure.operation,
                diagnostics: failure.diagnostics,
            });
        }
        OperationOutcomeC0::Success(value) => value,
    };
    let OperationResultValueC0::MeshIllustrationGeometry(metadata) = success.result else {
        return Err(invalid("wrong C0 result type"));
    };
    if response.attachments.len() != 1 {
        return Err(invalid("expected one C0 geometry attachment"));
    }
    let attachment = &response.attachments[0];
    if !geometry_attachment_matches(
        attachment,
        metadata.geometry.byte_length as usize,
        &metadata.geometry.sha256,
    ) {
        return Err(invalid("C0 geometry attachment metadata mismatch"));
    }
    let geometry = contracts::decode_mesh_illustration_geometry_c0_json(&attachment.data)
        .map_err(|error| invalid(&format!("invalid C0 geometry: {error}")))?;
    if geometry.stats != metadata.stats
        || geometry.warnings != metadata.warnings
        || geometry.empty != metadata.empty
        || geometry.fragment != metadata.fragment
    {
        return Err(invalid("C0 geometry metadata mismatch"));
    }
    validate_geometry_counts_c0(&geometry)?;
    Ok(geometry)
}

fn count_layer_regions_c0(
    layer: &IllustrationGeometryLayerC0,
) -> Result<(usize, usize), GeometerClientError> {
    let mut rings = 0_usize;
    let mut points = 0_usize;
    for region in &layer.regions {
        if let Some(segs) = &region.outer.segs
            && segs.len() != region.outer.points.len()
        {
            return Err(invalid("C0 geometry ring point/segment count mismatch"));
        }
        rings += 1;
        points += region.outer.points.len();
        if let Some(holes) = &region.holes {
            for hole in holes {
                if let Some(segs) = &hole.segs
                    && segs.len() != hole.points.len()
                {
                    return Err(invalid("C0 geometry ring point/segment count mismatch"));
                }
                points += hole.points.len();
            }
            rings += holes.len();
        }
    }
    Ok((rings, points))
}

fn validate_geometry_bounds_c0(
    geometry: &MeshIllustrationGeometryC0,
) -> Result<(), GeometerClientError> {
    if geometry.empty != geometry.bounds.is_none() {
        return Err(invalid(
            "C0 geometry empty flag contradicts bounds presence",
        ));
    }
    if geometry.empty && (!geometry.surfaces.is_empty() || !geometry.paths.is_empty()) {
        return Err(invalid("C0 empty geometry contains surfaces or paths"));
    }
    if geometry
        .bounds
        .as_ref()
        .is_some_and(|bounds| bounds.min.iter().zip(&bounds.max).any(|(a, b)| a > b))
    {
        return Err(invalid("C0 geometry bounds are reversed"));
    }
    Ok(())
}

fn count_geometry_surfaces_c0(
    geometry: &MeshIllustrationGeometryC0,
) -> Result<usize, GeometerClientError> {
    let (mut layers, mut rings, mut points) = (0_usize, 0_usize, 0_usize);
    for surface in &geometry.surfaces {
        layers += surface.layers.len();
        for layer in &surface.layers {
            let (layer_rings, layer_points) = count_layer_regions_c0(layer)?;
            rings += layer_rings;
            points += layer_points;
            if layers > 2_000_000 || rings > 2_000_000 || points > 6_000_000 {
                return Err(invalid("C0 geometry exceeds aggregate count limit"));
            }
        }
    }
    Ok(layers)
}

pub(crate) fn validate_geometry_counts_c0(
    geometry: &MeshIllustrationGeometryC0,
) -> Result<(), GeometerClientError> {
    validate_geometry_bounds_c0(geometry)?;
    let layers = count_geometry_surfaces_c0(geometry)?;
    if geometry.paths.len() > 1_000_000 {
        return Err(invalid("C0 geometry exceeds path count limit"));
    }
    if geometry
        .paths
        .iter()
        .any(|path| path.points.len() != path.segs.len() + 1)
    {
        return Err(invalid("C0 geometry path point/segment count mismatch"));
    }
    if layers != geometry.stats.surface_draws as usize {
        return Err(invalid("C0 geometry draw counts mismatch"));
    }
    Ok(())
}
