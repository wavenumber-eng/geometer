// Generated from wn_geometer_contract_catalog.a0.json. Do not edit.

#![allow(
    clippy::too_many_lines,
    reason = "generated dispatch enumerates governed contracts"
)]

use super::contracts;

/// Decode using the negotiated operation's exact contract, not union trial order.
pub fn decode_logical_request(
    contract: &str,
    data: &[u8],
) -> Result<contracts::IpcRequestValueA0, contracts::ContractError> {
    match contract {
        "geometry.model_illustration_geometry.request.a0" => {
            Ok(contracts::IpcRequestValueA0::ModelIllustrationGeometry(
                contracts::decode_json::<contracts::ModelIllustrationGeometryRequestA0>(data)?,
            ))
        }
        "geometry.model_illustration.request.a0" => {
            Ok(contracts::IpcRequestValueA0::ModelIllustration(
                contracts::decode_json::<contracts::ModelIllustrationRequestA0>(data)?,
            ))
        }
        "geometry.mesh_illustration_geometry.request.a0" => {
            Ok(contracts::IpcRequestValueA0::MeshIllustrationGeometry(
                contracts::decode_json::<contracts::MeshIllustrationGeometryRequestA0>(data)?,
            ))
        }
        "geometry.mesh_illustration.request.a0" => {
            Ok(contracts::IpcRequestValueA0::MeshIllustration(
                contracts::decode_json::<contracts::MeshIllustrationRequestA0>(data)?,
            ))
        }
        "geometry.model_tessellation.request.a0" => {
            Ok(contracts::IpcRequestValueA0::ModelTessellation(
                contracts::decode_json::<contracts::ModelTessellationRequestA0>(data)?,
            ))
        }
        "geometry.model_bounds.options.a0" => Ok(contracts::IpcRequestValueA0::LogicalDto(
            contracts::decode_json::<contracts::ModelBoundsOptionsA0>(data)?,
        )),
        "geometry.hlr_projection.options.a0" => Ok(contracts::IpcRequestValueA0::HlrProjection(
            contracts::decode_json::<contracts::HlrProjectionOptionsA0>(data)?,
        )),
        "geometry.step_topology.open.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyOpen(
                contracts::decode_json::<contracts::StepTopologyOpenRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.close.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyClose(
                contracts::decode_json::<contracts::StepTopologyCloseRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.inspect.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyInspect(
                contracts::decode_json::<contracts::StepTopologyInspectRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.render.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyRender(
                contracts::decode_json::<contracts::StepTopologyRenderRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.resolve_hit.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyResolveHit(
                contracts::decode_json::<contracts::StepTopologyResolveHitRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.apply_logical_groups.request.a0" => Ok(
            contracts::IpcRequestValueA0::StepTopologyApplyLogicalGroups(contracts::decode_json::<
                contracts::StepTopologyApplyLogicalGroupsRequestA0,
            >(data)?),
        ),
        "geometry.step_topology.apply_metadata_probes.request.a0" => Ok(
            contracts::IpcRequestValueA0::StepTopologyApplyMetadataProbes(
                contracts::decode_json::<contracts::StepTopologyApplyMetadataProbesRequestA0>(
                    data,
                )?,
            ),
        ),
        "geometry.step_topology.checkpoint_edit_journal.request.a0" => Ok(
            contracts::IpcRequestValueA0::StepTopologyCheckpointEditJournal(
                contracts::decode_json::<contracts::StepTopologyCheckpointEditJournalRequestA0>(
                    data,
                )?,
            ),
        ),
        "geometry.step_topology.apply_hierarchy.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyApplyHierarchy(
                contracts::decode_json::<contracts::StepTopologyApplyHierarchyRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.save.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologySave(
                contracts::decode_json::<contracts::StepTopologySaveRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.restore.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyRestore(
                contracts::decode_json::<contracts::StepTopologyRestoreRequestA0>(data)?,
            ))
        }
        "geometry.step_topology.analyze_recovery.request.a0" => {
            Ok(contracts::IpcRequestValueA0::StepTopologyAnalyzeRecovery(
                contracts::decode_json::<contracts::StepTopologyAnalyzeRecoveryRequestA0>(data)?,
            ))
        }
        _ => Err(contracts::ContractError::Validation {
            path: "/request".to_owned(),
            message: format!("no generated logical request codec for {contract}"),
        }),
    }
}
pub fn decode_logical_request_b0(
    contract: &str,
    data: &[u8],
) -> Result<contracts::IpcRequestValueB0, contracts::ContractError> {
    match contract {
        "geometry.model_illustration_geometry.request.b0" => {
            Ok(contracts::IpcRequestValueB0::ModelIllustrationGeometry(
                contracts::decode_json::<contracts::ModelIllustrationGeometryRequestB0>(data)?,
            ))
        }
        "geometry.model_illustration.request.b0" => {
            Ok(contracts::IpcRequestValueB0::ModelIllustration(
                contracts::decode_json::<contracts::ModelIllustrationRequestB0>(data)?,
            ))
        }
        "geometry.mesh_illustration_geometry.request.b0" => {
            Ok(contracts::IpcRequestValueB0::MeshIllustrationGeometry(
                contracts::decode_json::<contracts::MeshIllustrationGeometryRequestB0>(data)?,
            ))
        }
        "geometry.mesh_illustration.request.b0" => {
            Ok(contracts::IpcRequestValueB0::MeshIllustration(
                contracts::decode_json::<contracts::MeshIllustrationRequestB0>(data)?,
            ))
        }
        "geometry.mesh_hlr_projection.request.b0" => {
            Ok(contracts::IpcRequestValueB0::MeshHlrProjection(
                contracts::decode_json::<contracts::MeshHlrProjectionRequestB0>(data)?,
            ))
        }
        _ => Err(contracts::ContractError::Validation {
            path: "/request".to_owned(),
            message: format!("no generated B0 logical request codec for {contract}"),
        }),
    }
}
pub fn decode_logical_request_c0(
    contract: &str,
    data: &[u8],
) -> Result<contracts::IpcRequestValueC0, contracts::ContractError> {
    match contract {
        "geometry.model_illustration_geometry.request.c0" => {
            Ok(contracts::IpcRequestValueC0::ModelIllustrationGeometry(
                contracts::decode_json::<contracts::ModelIllustrationGeometryRequestC0>(data)?,
            ))
        }
        "geometry.model_illustration.request.c0" => {
            Ok(contracts::IpcRequestValueC0::ModelIllustration(
                contracts::decode_json::<contracts::ModelIllustrationRequestC0>(data)?,
            ))
        }
        "geometry.mesh_illustration_geometry.request.c0" => {
            Ok(contracts::IpcRequestValueC0::MeshIllustrationGeometry(
                contracts::decode_json::<contracts::MeshIllustrationGeometryRequestC0>(data)?,
            ))
        }
        "geometry.mesh_illustration.request.c0" => {
            Ok(contracts::IpcRequestValueC0::MeshIllustration(
                contracts::decode_json::<contracts::MeshIllustrationRequestC0>(data)?,
            ))
        }
        "geometry.mesh_hlr_projection.request.c0" => {
            Ok(contracts::IpcRequestValueC0::MeshHlrProjection(
                contracts::decode_json::<contracts::MeshHlrProjectionRequestC0>(data)?,
            ))
        }
        "geometry.model_hlr_projection.request.c0" => {
            Ok(contracts::IpcRequestValueC0::ModelHlrProjection(
                contracts::decode_json::<contracts::ModelHlrProjectionRequestC0>(data)?,
            ))
        }
        _ => Err(contracts::ContractError::Validation {
            path: "/request".to_owned(),
            message: format!("no generated C0 logical request codec for {contract}"),
        }),
    }
}

pub fn logical_request_contract(value: &contracts::IpcRequestValueA0) -> Option<&'static str> {
    match value {
        contracts::IpcRequestValueA0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.request.a0")
        }
        contracts::IpcRequestValueA0::ModelIllustration(_) => {
            Some("geometry.model_illustration.request.a0")
        }
        contracts::IpcRequestValueA0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.request.a0")
        }
        contracts::IpcRequestValueA0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.request.a0")
        }
        contracts::IpcRequestValueA0::ModelTessellation(_) => {
            Some("geometry.model_tessellation.request.a0")
        }
        contracts::IpcRequestValueA0::LogicalDto(_) => Some("geometry.model_bounds.options.a0"),
        contracts::IpcRequestValueA0::HlrProjection(_) => {
            Some("geometry.hlr_projection.options.a0")
        }
        contracts::IpcRequestValueA0::PackedAttachment(_) => None,
        contracts::IpcRequestValueA0::StepTopologyOpen(_) => {
            Some("geometry.step_topology.open.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyClose(_) => {
            Some("geometry.step_topology.close.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyInspect(_) => {
            Some("geometry.step_topology.inspect.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyRender(_) => {
            Some("geometry.step_topology.render.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyResolveHit(_) => {
            Some("geometry.step_topology.resolve_hit.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyApplyLogicalGroups(_) => {
            Some("geometry.step_topology.apply_logical_groups.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyApplyMetadataProbes(_) => {
            Some("geometry.step_topology.apply_metadata_probes.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyCheckpointEditJournal(_) => {
            Some("geometry.step_topology.checkpoint_edit_journal.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyApplyHierarchy(_) => {
            Some("geometry.step_topology.apply_hierarchy.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologySave(_) => {
            Some("geometry.step_topology.save.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyRestore(_) => {
            Some("geometry.step_topology.restore.request.a0")
        }
        contracts::IpcRequestValueA0::StepTopologyAnalyzeRecovery(_) => {
            Some("geometry.step_topology.analyze_recovery.request.a0")
        }
    }
}

pub fn logical_result_contract(value: &contracts::OperationResultValueA0) -> Option<&'static str> {
    match value {
        contracts::OperationResultValueA0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.result.a0")
        }
        contracts::OperationResultValueA0::ModelIllustration(_) => {
            Some("geometry.model_illustration.result.a0")
        }
        contracts::OperationResultValueA0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.result.a0")
        }
        contracts::OperationResultValueA0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.result.a0")
        }
        contracts::OperationResultValueA0::ModelTessellation(_) => {
            Some("geometry.model_tessellation.result.a0")
        }
        contracts::OperationResultValueA0::ModelBounds(_) => Some("geometry.model_bounds.a0"),
        contracts::OperationResultValueA0::HlrProjection(_) => {
            Some("geometry.hlr_projection.result.a0")
        }
        contracts::OperationResultValueA0::PackedAttachment(_) => None,
        contracts::OperationResultValueA0::StepTopologyOpen(_) => {
            Some("geometry.step_topology.open.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyClose(_) => {
            Some("geometry.step_topology.close.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyInspect(_) => {
            Some("geometry.step_topology.inspect.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyRender(_) => {
            Some("geometry.step_topology.render.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyResolveHit(_) => {
            Some("geometry.step_topology.resolve_hit.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyApplyLogicalGroups(_) => {
            Some("geometry.step_topology.apply_logical_groups.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyApplyMetadataProbes(_) => {
            Some("geometry.step_topology.apply_metadata_probes.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyCheckpointEditJournal(_) => {
            Some("geometry.step_topology.checkpoint_edit_journal.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyApplyHierarchy(_) => {
            Some("geometry.step_topology.apply_hierarchy.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologySave(_) => {
            Some("geometry.step_topology.save.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyRestore(_) => {
            Some("geometry.step_topology.restore.result.a0")
        }
        contracts::OperationResultValueA0::StepTopologyAnalyzeRecovery(_) => {
            Some("geometry.step_topology.analyze_recovery.result.a0")
        }
    }
}

pub fn logical_request_contract_b0(value: &contracts::IpcRequestValueB0) -> Option<&'static str> {
    match value {
        contracts::IpcRequestValueB0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.request.b0")
        }
        contracts::IpcRequestValueB0::ModelIllustration(_) => {
            Some("geometry.model_illustration.request.b0")
        }
        contracts::IpcRequestValueB0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.request.b0")
        }
        contracts::IpcRequestValueB0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.request.b0")
        }
        contracts::IpcRequestValueB0::MeshHlrProjection(_) => {
            Some("geometry.mesh_hlr_projection.request.b0")
        }
    }
}

pub fn logical_result_contract_b0(
    value: &contracts::OperationResultValueB0,
) -> Option<&'static str> {
    match value {
        contracts::OperationResultValueB0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.result.b0")
        }
        contracts::OperationResultValueB0::ModelIllustration(_) => {
            Some("geometry.model_illustration.result.b0")
        }
        contracts::OperationResultValueB0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.result.b0")
        }
        contracts::OperationResultValueB0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.result.b0")
        }
        contracts::OperationResultValueB0::MeshHlrProjection(_) => {
            Some("geometry.hlr_projection.result.b0")
        }
    }
}

pub fn logical_request_contract_c0(value: &contracts::IpcRequestValueC0) -> Option<&'static str> {
    match value {
        contracts::IpcRequestValueC0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.request.c0")
        }
        contracts::IpcRequestValueC0::ModelIllustration(_) => {
            Some("geometry.model_illustration.request.c0")
        }
        contracts::IpcRequestValueC0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.request.c0")
        }
        contracts::IpcRequestValueC0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.request.c0")
        }
        contracts::IpcRequestValueC0::MeshHlrProjection(_) => {
            Some("geometry.mesh_hlr_projection.request.c0")
        }
        contracts::IpcRequestValueC0::ModelHlrProjection(_) => {
            Some("geometry.model_hlr_projection.request.c0")
        }
    }
}

pub fn logical_result_contract_c0(
    value: &contracts::OperationResultValueC0,
) -> Option<&'static str> {
    match value {
        contracts::OperationResultValueC0::ModelIllustrationGeometry(_) => {
            Some("geometry.model_illustration_geometry.result.c0")
        }
        contracts::OperationResultValueC0::ModelIllustration(_) => {
            Some("geometry.model_illustration.result.c0")
        }
        contracts::OperationResultValueC0::MeshIllustrationGeometry(_) => {
            Some("geometry.mesh_illustration_geometry.result.c0")
        }
        contracts::OperationResultValueC0::MeshIllustration(_) => {
            Some("geometry.mesh_illustration.result.c0")
        }
        contracts::OperationResultValueC0::MeshHlrProjection(_) => {
            Some("geometry.hlr_projection.result.c0")
        }
        contracts::OperationResultValueC0::ModelHlrProjection(_) => {
            Some("geometry.model_hlr_projection.result.c0")
        }
    }
}
