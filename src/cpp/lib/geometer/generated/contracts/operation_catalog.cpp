// Generated from wn_geometer_contract_catalog.a0.json. Do not edit.
#include "geometer/operation_registry.h"
#include "geometer/version.h"

#include <string>

namespace geometer
{

const char* operation_catalog_json()
{
    static const std::string catalog =
        std::string("{\"catalog\":\"wn.geometer.operation_catalog.a0\",\"generic_abi\":\"a0\","
                    "\"release_version\":\"") +
        version_string() + "\",\"c_abi_generation\":" + std::to_string(abi_version()) +
        ",\"operations\":[{\"identity\":\"geometry.mesh_hlr_projection.a0\",\"request_contract\":"
        "\"geometry.hlr_projection.options.a0\",\"result_contract\":\"geometry.hlr_projection."
        "result.a0\",\"input_attachments\":[{\"name\":\"mesh\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.indexed-triangle-mesh\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_hlr_"
        "projection.b0\",\"request_contract\":\"geometry.mesh_hlr_projection.request.b0\",\"result_"
        "contract\":\"geometry.hlr_projection.result.b0\",\"input_attachments\":[{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_hlr_"
        "projection.c0\",\"request_contract\":\"geometry.mesh_hlr_projection.request.c0\",\"result_"
        "contract\":\"geometry.hlr_projection.result.c0\",\"input_attachments\":[{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration_geometry.a0\",\"request_contract\":\"geometry.mesh_illustration_geometry."
        "request.a0\",\"result_contract\":\"geometry.mesh_illustration_geometry.result.a0\","
        "\"input_attachments\":[{\"name\":\"hlr_projection\",\"required\":false,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration_geometry.b0\","
        "\"request_contract\":\"geometry.mesh_illustration_geometry.request.b0\",\"result_"
        "contract\":\"geometry.mesh_illustration_geometry.result.b0\",\"input_attachments\":[{"
        "\"name\":\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration_geometry.c0\","
        "\"request_contract\":\"geometry.mesh_illustration_geometry.request.c0\",\"result_"
        "contract\":\"geometry.mesh_illustration_geometry.result.c0\",\"input_attachments\":[{"
        "\"name\":\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration.a0\",\"request_"
        "contract\":\"geometry.mesh_illustration.request.a0\",\"result_contract\":\"geometry.mesh_"
        "illustration.result.a0\",\"input_attachments\":[{\"name\":\"hlr_projection\",\"required\":"
        "false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration.b0\",\"request_contract\":\"geometry.mesh_illustration.request.b0\",\"result_"
        "contract\":\"geometry.mesh_illustration.result.b0\",\"input_attachments\":[{\"name\":"
        "\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration.c0\",\"request_contract\":\"geometry.mesh_illustration.request.c0\",\"result_"
        "contract\":\"geometry.mesh_illustration.result.c0\",\"input_attachments\":[{\"name\":"
        "\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_"
        "bounds.a0\",\"request_contract\":\"geometry.model_bounds.options.a0\",\"result_contract\":"
        "\"geometry.model_bounds.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_hlr_projection.a0\",\"request_contract\":"
        "\"geometry.hlr_projection.options.a0\",\"result_contract\":\"geometry.hlr_projection."
        "result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,\"media_types\":["
        "\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_hlr_projection.c0\",\"request_contract\":"
        "\"geometry.model_hlr_projection.request.c0\",\"result_contract\":\"geometry.model_hlr_"
        "projection.result.c0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.a0\",\"request_"
        "contract\":\"geometry.model_illustration_geometry.request.a0\",\"result_contract\":"
        "\"geometry.model_illustration_geometry.result.a0\",\"input_attachments\":[{\"name\":"
        "\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.b0\","
        "\"request_contract\":\"geometry.model_illustration_geometry.request.b0\",\"result_"
        "contract\":\"geometry.model_illustration_geometry.result.b0\",\"input_attachments\":[{"
        "\"name\":\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.c0\","
        "\"request_contract\":\"geometry.model_illustration_geometry.request.c0\",\"result_"
        "contract\":\"geometry.model_illustration_geometry.result.c0\",\"input_attachments\":[{"
        "\"name\":\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration.a0\",\"request_"
        "contract\":\"geometry.model_illustration.request.a0\",\"result_contract\":\"geometry."
        "model_illustration.result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":"
        "false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration.b0\",\"request_contract\":"
        "\"geometry.model_illustration.request.b0\",\"result_contract\":\"geometry.model_"
        "illustration.result.b0\",\"input_attachments\":[{\"name\":\"model\",\"required\":false,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration.c0\",\"request_contract\":"
        "\"geometry.model_illustration.request.c0\",\"result_contract\":\"geometry.model_"
        "illustration.result.c0\",\"input_attachments\":[{\"name\":\"model\",\"required\":false,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_tessellation.a0\",\"request_contract\":"
        "\"geometry.model_tessellation.request.a0\",\"result_contract\":\"geometry.model_"
        "tessellation.result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"mesh_collection\","
        "\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"}],\"attachment_descriptor\":{\"wasm32\":{\"size\":36,"
        "\"offsets\":{\"struct_size\":0,\"flags\":4,\"name\":8,\"name_size\":12,\"media_type\":16,"
        "\"media_type_size\":20,\"data\":24,\"data_size\":28,\"reserved0\":32}},\"pointer64\":{"
        "\"size\":56,\"offsets\":{\"struct_size\":0,\"flags\":4,\"name\":8,\"name_size\":16,"
        "\"media_type\":24,\"media_type_size\":32,\"data\":40,\"data_size\":48,\"reserved0\":52}}},"
        "\"limits\":{\"operation_id_bytes\":128,\"request_json_bytes\":33554432,\"response_json_"
        "bytes\":33554432,\"attachment_count\":16,\"attachment_name_bytes\":128,\"attachment_media_"
        "type_bytes\":128,\"attachment_bytes\":268435456,\"aggregate_attachment_bytes_native\":"
        "536870912,\"aggregate_attachment_bytes_wasm\":268435456}}";
    return catalog.c_str();
}

const char* native_operation_catalog_json()
{
    static const std::string catalog =
        std::string("{\"catalog\":\"wn.geometer.operation_catalog.a0\",\"generic_abi\":\"a0\","
                    "\"release_version\":\"") +
        version_string() + "\",\"c_abi_generation\":" + std::to_string(abi_version()) +
        ",\"operations\":[{\"identity\":\"geometry.mesh_hlr_projection.a0\",\"request_contract\":"
        "\"geometry.hlr_projection.options.a0\",\"result_contract\":\"geometry.hlr_projection."
        "result.a0\",\"input_attachments\":[{\"name\":\"mesh\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.indexed-triangle-mesh\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_hlr_"
        "projection.b0\",\"request_contract\":\"geometry.mesh_hlr_projection.request.b0\",\"result_"
        "contract\":\"geometry.hlr_projection.result.b0\",\"input_attachments\":[{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_hlr_"
        "projection.c0\",\"request_contract\":\"geometry.mesh_hlr_projection.request.c0\",\"result_"
        "contract\":\"geometry.hlr_projection.result.c0\",\"input_attachments\":[{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration_geometry.a0\",\"request_contract\":\"geometry.mesh_illustration_geometry."
        "request.a0\",\"result_contract\":\"geometry.mesh_illustration_geometry.result.a0\","
        "\"input_attachments\":[{\"name\":\"hlr_projection\",\"required\":false,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration_geometry.b0\","
        "\"request_contract\":\"geometry.mesh_illustration_geometry.request.b0\",\"result_"
        "contract\":\"geometry.mesh_illustration_geometry.result.b0\",\"input_attachments\":[{"
        "\"name\":\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration_geometry.c0\","
        "\"request_contract\":\"geometry.mesh_illustration_geometry.request.c0\",\"result_"
        "contract\":\"geometry.mesh_illustration_geometry.result.c0\",\"input_attachments\":[{"
        "\"name\":\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[{\"name\":\"illustration_geometry\",\"required\":true,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_illustration.a0\",\"request_"
        "contract\":\"geometry.mesh_illustration.request.a0\",\"result_contract\":\"geometry.mesh_"
        "illustration.result.a0\",\"input_attachments\":[{\"name\":\"hlr_projection\",\"required\":"
        "false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration.b0\",\"request_contract\":\"geometry.mesh_illustration.request.b0\",\"result_"
        "contract\":\"geometry.mesh_illustration.result.b0\",\"input_attachments\":[{\"name\":"
        "\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.mesh_"
        "illustration.c0\",\"request_contract\":\"geometry.mesh_illustration.request.c0\",\"result_"
        "contract\":\"geometry.mesh_illustration.result.c0\",\"input_attachments\":[{\"name\":"
        "\"hlr_projection\",\"required\":false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.hlr-projection+json\"],\"max_bytes\":67108864},{\"name\":\"mesh_"
        "collection\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_"
        "bounds.a0\",\"request_contract\":\"geometry.model_bounds.options.a0\",\"result_contract\":"
        "\"geometry.model_bounds.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_hlr_projection.a0\",\"request_contract\":"
        "\"geometry.hlr_projection.options.a0\",\"result_contract\":\"geometry.hlr_projection."
        "result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,\"media_types\":["
        "\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_hlr_projection.c0\",\"request_contract\":"
        "\"geometry.model_hlr_projection.request.c0\",\"result_contract\":\"geometry.model_hlr_"
        "projection.result.c0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.a0\",\"request_"
        "contract\":\"geometry.model_illustration_geometry.request.a0\",\"result_contract\":"
        "\"geometry.model_illustration_geometry.result.a0\",\"input_attachments\":[{\"name\":"
        "\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.b0\","
        "\"request_contract\":\"geometry.model_illustration_geometry.request.b0\",\"result_"
        "contract\":\"geometry.model_illustration_geometry.result.b0\",\"input_attachments\":[{"
        "\"name\":\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration_geometry.c0\","
        "\"request_contract\":\"geometry.model_illustration_geometry.request.c0\",\"result_"
        "contract\":\"geometry.model_illustration_geometry.result.c0\",\"input_attachments\":[{"
        "\"name\":\"model\",\"required\":false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"illustration_"
        "geometry\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.illustration-geometry+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.model_illustration.a0\",\"request_"
        "contract\":\"geometry.model_illustration.request.a0\",\"result_contract\":\"geometry."
        "model_illustration.result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":"
        "false,\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration.b0\",\"request_contract\":"
        "\"geometry.model_illustration.request.b0\",\"result_contract\":\"geometry.model_"
        "illustration.result.b0\",\"input_attachments\":[{\"name\":\"model\",\"required\":false,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_illustration.c0\",\"request_contract\":"
        "\"geometry.model_illustration.request.c0\",\"result_contract\":\"geometry.model_"
        "illustration.result.c0\",\"input_attachments\":[{\"name\":\"model\",\"required\":false,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.model_tessellation.a0\",\"request_contract\":"
        "\"geometry.model_tessellation.request.a0\",\"result_contract\":\"geometry.model_"
        "tessellation.result.a0\",\"input_attachments\":[{\"name\":\"model\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[{\"name\":\"mesh_collection\","
        "\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.mesh-collection+json\"],\"max_bytes\":268435456}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.step_topology.apply_logical_groups."
        "a0\",\"request_contract\":\"geometry.step_topology.apply_logical_groups.request.a0\","
        "\"result_contract\":\"geometry.step_topology.apply_logical_groups.result.a0\",\"input_"
        "attachments\":[],\"output_attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{"
        "\"identity\":\"geometry.step_topology.apply_metadata_probes.a0\",\"request_contract\":"
        "\"geometry.step_topology.apply_metadata_probes.request.a0\",\"result_contract\":"
        "\"geometry.step_topology.apply_metadata_probes.result.a0\",\"input_attachments\":[],"
        "\"output_attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry."
        "step_topology.checkpoint_edit_journal.a0\",\"request_contract\":\"geometry.step_topology."
        "checkpoint_edit_journal.request.a0\",\"result_contract\":\"geometry.step_topology."
        "checkpoint_edit_journal.result.a0\",\"input_attachments\":[],\"output_attachments\":[{"
        "\"name\":\"edit_journal\",\"required\":true,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.step-topology-edit-journal\"],\"max_bytes\":67108864}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.step_topology.close.a0\",\"request_"
        "contract\":\"geometry.step_topology.close.request.a0\",\"result_contract\":\"geometry."
        "step_topology.close.result.a0\",\"input_attachments\":[],\"output_attachments\":[],"
        "\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.step_topology.inspect.a0\","
        "\"request_contract\":\"geometry.step_topology.inspect.request.a0\",\"result_contract\":"
        "\"geometry.step_topology.inspect.result.a0\",\"input_attachments\":[],\"output_"
        "attachments\":[{\"name\":\"topology_table\",\"required\":false,\"media_types\":["
        "\"application/"
        "vnd.wavenumber.geometer.step-topology-table\"],\"max_bytes\":134217728}],\"runtime_"
        "dispatch\":\"logical_dto\"},{\"identity\":\"geometry.step_topology.open.a0\",\"request_"
        "contract\":\"geometry.step_topology.open.request.a0\",\"result_contract\":\"geometry.step_"
        "topology.open.result.a0\",\"input_attachments\":[{\"name\":\"step\",\"required\":true,"
        "\"media_types\":[\"application/step\",\"model/"
        "step\"],\"max_bytes\":268435456}],\"output_attachments\":[],\"runtime_dispatch\":"
        "\"logical_dto\"},{\"identity\":\"geometry.step_topology.render.a0\",\"request_contract\":"
        "\"geometry.step_topology.render.request.a0\",\"result_contract\":\"geometry.step_topology."
        "render.result.a0\",\"input_attachments\":[],\"output_attachments\":[{\"name\":\"glb\","
        "\"required\":true,\"media_types\":[\"model/"
        "gltf-binary\"],\"max_bytes\":268435456},{\"name\":\"topology_binding_table\",\"required\":"
        "false,\"media_types\":[\"application/"
        "vnd.wavenumber.geometer.step-topology-binding-table\"],\"max_bytes\":134217728}],"
        "\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry.step_topology.resolve_hit."
        "a0\",\"request_contract\":\"geometry.step_topology.resolve_hit.request.a0\",\"result_"
        "contract\":\"geometry.step_topology.resolve_hit.result.a0\",\"input_attachments\":[],"
        "\"output_attachments\":[],\"runtime_dispatch\":\"logical_dto\"},{\"identity\":\"geometry."
        "step_topology.restore.a0\",\"request_contract\":\"geometry.step_topology.restore.request."
        "a0\",\"result_contract\":\"geometry.step_topology.restore.result.a0\",\"input_"
        "attachments\":[{\"name\":\"source\",\"required\":true,\"media_types\":[\"application/"
        "step\",\"model/"
        "step\"],\"max_bytes\":268435456},{\"name\":\"state_artifact\",\"required\":true,\"media_"
        "types\":[\"application/"
        "vnd.wavenumber.geometer.step-topology-edit-journal\"],\"max_bytes\":67108864}],\"output_"
        "attachments\":[],\"runtime_dispatch\":\"logical_dto\"}],\"attachment_descriptor\":{"
        "\"wasm32\":{\"size\":36,\"offsets\":{\"struct_size\":0,\"flags\":4,\"name\":8,\"name_"
        "size\":12,\"media_type\":16,\"media_type_size\":20,\"data\":24,\"data_size\":28,"
        "\"reserved0\":32}},\"pointer64\":{\"size\":56,\"offsets\":{\"struct_size\":0,\"flags\":4,"
        "\"name\":8,\"name_size\":16,\"media_type\":24,\"media_type_size\":32,\"data\":40,\"data_"
        "size\":48,\"reserved0\":52}}},\"limits\":{\"operation_id_bytes\":128,\"request_json_"
        "bytes\":33554432,\"response_json_bytes\":33554432,\"attachment_count\":16,\"attachment_"
        "name_bytes\":128,\"attachment_media_type_bytes\":128,\"attachment_bytes\":268435456,"
        "\"aggregate_attachment_bytes_native\":536870912,\"aggregate_attachment_bytes_wasm\":"
        "268435456}}";
    return catalog.c_str();
}

const char* normalized_contract_catalog_sha256()
{
    return "916728f02470d7faf11a8fe96e9cb1c40b7e0bfa0de286ef3ee545c40a40f7c6";
}

namespace
{

struct OperationAttachmentDecl
{
    const char* operation_id;
    const char* attachment_name;
    const char* media_type;
};

struct OperationAttachmentSpec
{
    const char* operation_id;
    const char* attachment_name;
    std::size_t max_bytes;
    const char* primary_media_type;
};

constexpr OperationAttachmentDecl kOutputAttachmentDecls[] = {
    {"geometry.mesh_illustration_geometry.a0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.mesh_illustration_geometry.b0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.mesh_illustration_geometry.c0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.a0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.b0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.c0", "illustration_geometry",
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_tessellation.a0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.step_topology.checkpoint_edit_journal.a0", "edit_journal",
     "application/vnd.wavenumber.geometer.step-topology-edit-journal"},
    {"geometry.step_topology.inspect.a0", "topology_table",
     "application/vnd.wavenumber.geometer.step-topology-table"},
    {"geometry.step_topology.render.a0", "glb", "model/gltf-binary"},
    {"geometry.step_topology.render.a0", "topology_binding_table",
     "application/vnd.wavenumber.geometer.step-topology-binding-table"},
};

constexpr OperationAttachmentDecl kInputAttachmentDecls[] = {
    {"geometry.mesh_hlr_projection.a0", "mesh",
     "application/vnd.wavenumber.geometer.indexed-triangle-mesh"},
    {"geometry.mesh_hlr_projection.b0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_hlr_projection.c0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.a0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.a0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.b0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.b0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.c0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.c0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.a0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.a0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.b0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.b0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.c0", "hlr_projection",
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.c0", "mesh_collection",
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.model_bounds.a0", "model", "application/step"},
    {"geometry.model_bounds.a0", "model", "model/step"},
    {"geometry.model_hlr_projection.a0", "model", "application/step"},
    {"geometry.model_hlr_projection.a0", "model", "model/step"},
    {"geometry.model_hlr_projection.c0", "model", "application/step"},
    {"geometry.model_hlr_projection.c0", "model", "model/step"},
    {"geometry.model_illustration_geometry.a0", "model", "application/step"},
    {"geometry.model_illustration_geometry.a0", "model", "model/step"},
    {"geometry.model_illustration_geometry.b0", "model", "application/step"},
    {"geometry.model_illustration_geometry.b0", "model", "model/step"},
    {"geometry.model_illustration_geometry.c0", "model", "application/step"},
    {"geometry.model_illustration_geometry.c0", "model", "model/step"},
    {"geometry.model_illustration.a0", "model", "application/step"},
    {"geometry.model_illustration.a0", "model", "model/step"},
    {"geometry.model_illustration.b0", "model", "application/step"},
    {"geometry.model_illustration.b0", "model", "model/step"},
    {"geometry.model_illustration.c0", "model", "application/step"},
    {"geometry.model_illustration.c0", "model", "model/step"},
    {"geometry.model_tessellation.a0", "model", "application/step"},
    {"geometry.model_tessellation.a0", "model", "model/step"},
    {"geometry.step_topology.open.a0", "step", "application/step"},
    {"geometry.step_topology.open.a0", "step", "model/step"},
    {"geometry.step_topology.restore.a0", "source", "application/step"},
    {"geometry.step_topology.restore.a0", "source", "model/step"},
    {"geometry.step_topology.restore.a0", "state_artifact",
     "application/vnd.wavenumber.geometer.step-topology-edit-journal"},
};

constexpr OperationAttachmentSpec kInputAttachmentSpecs[] = {
    {"geometry.mesh_hlr_projection.a0", "mesh", 268435456U,
     "application/vnd.wavenumber.geometer.indexed-triangle-mesh"},
    {"geometry.mesh_hlr_projection.b0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_hlr_projection.c0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.a0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.a0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.b0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.b0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration_geometry.c0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration_geometry.c0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.a0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.a0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.b0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.b0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.mesh_illustration.c0", "hlr_projection", 67108864U,
     "application/vnd.wavenumber.geometer.hlr-projection+json"},
    {"geometry.mesh_illustration.c0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.model_bounds.a0", "model", 268435456U, "application/step"},
    {"geometry.model_hlr_projection.a0", "model", 268435456U, "application/step"},
    {"geometry.model_hlr_projection.c0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration_geometry.a0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration_geometry.b0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration_geometry.c0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration.a0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration.b0", "model", 268435456U, "application/step"},
    {"geometry.model_illustration.c0", "model", 268435456U, "application/step"},
    {"geometry.model_tessellation.a0", "model", 268435456U, "application/step"},
    {"geometry.step_topology.open.a0", "step", 268435456U, "application/step"},
    {"geometry.step_topology.restore.a0", "source", 268435456U, "application/step"},
    {"geometry.step_topology.restore.a0", "state_artifact", 67108864U,
     "application/vnd.wavenumber.geometer.step-topology-edit-journal"},
};

constexpr OperationAttachmentSpec kOutputAttachmentSpecs[] = {
    {"geometry.mesh_illustration_geometry.a0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.mesh_illustration_geometry.b0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.mesh_illustration_geometry.c0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.a0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.b0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_illustration_geometry.c0", "illustration_geometry", 268435456U,
     "application/vnd.wavenumber.geometer.illustration-geometry+json"},
    {"geometry.model_tessellation.a0", "mesh_collection", 268435456U,
     "application/vnd.wavenumber.geometer.mesh-collection+json"},
    {"geometry.step_topology.checkpoint_edit_journal.a0", "edit_journal", 67108864U,
     "application/vnd.wavenumber.geometer.step-topology-edit-journal"},
    {"geometry.step_topology.inspect.a0", "topology_table", 134217728U,
     "application/vnd.wavenumber.geometer.step-topology-table"},
    {"geometry.step_topology.render.a0", "glb", 268435456U, "model/gltf-binary"},
    {"geometry.step_topology.render.a0", "topology_binding_table", 134217728U,
     "application/vnd.wavenumber.geometer.step-topology-binding-table"},
};

} // namespace

bool operation_output_attachment_declared(const std::string& operation_id,
                                          const std::string& attachment_name,
                                          const std::string& media_type)
{
    for (const auto& decl : kOutputAttachmentDecls)
    {
        if (operation_id == decl.operation_id && attachment_name == decl.attachment_name &&
            media_type == decl.media_type)
            return true;
    }
    return false;
}

bool operation_input_attachment_declared(const std::string& operation_id,
                                         const std::string& attachment_name,
                                         const std::string& media_type)
{
    for (const auto& decl : kInputAttachmentDecls)
    {
        if (operation_id == decl.operation_id && attachment_name == decl.attachment_name &&
            media_type == decl.media_type)
            return true;
    }
    return false;
}

std::size_t operation_input_attachment_max_bytes(const std::string& operation_id,
                                                 const std::string& attachment_name)
{
    for (const auto& spec : kInputAttachmentSpecs)
    {
        if (operation_id == spec.operation_id && attachment_name == spec.attachment_name)
            return spec.max_bytes;
    }
    return 0U;
}

const char* operation_input_attachment_primary_media_type(const std::string& operation_id,
                                                          const std::string& attachment_name)
{
    for (const auto& spec : kInputAttachmentSpecs)
    {
        if (operation_id == spec.operation_id && attachment_name == spec.attachment_name)
            return spec.primary_media_type;
    }
    return nullptr;
}

std::size_t operation_output_attachment_max_bytes(const std::string& operation_id,
                                                  const std::string& attachment_name)
{
    for (const auto& spec : kOutputAttachmentSpecs)
    {
        if (operation_id == spec.operation_id && attachment_name == spec.attachment_name)
            return spec.max_bytes;
    }
    return 0U;
}

const char* operation_output_attachment_primary_media_type(const std::string& operation_id,
                                                           const std::string& attachment_name)
{
    for (const auto& spec : kOutputAttachmentSpecs)
    {
        if (operation_id == spec.operation_id && attachment_name == spec.attachment_name)
            return spec.primary_media_type;
    }
    return nullptr;
}

const char* operation_request_contract(const std::string& operation_id)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return "geometry.hlr_projection.options.a0";
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return "geometry.mesh_hlr_projection.request.b0";
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return "geometry.mesh_hlr_projection.request.c0";
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return "geometry.mesh_illustration_geometry.request.a0";
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return "geometry.mesh_illustration_geometry.request.b0";
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return "geometry.mesh_illustration_geometry.request.c0";
    if (operation_id == "geometry.mesh_illustration.a0")
        return "geometry.mesh_illustration.request.a0";
    if (operation_id == "geometry.mesh_illustration.b0")
        return "geometry.mesh_illustration.request.b0";
    if (operation_id == "geometry.mesh_illustration.c0")
        return "geometry.mesh_illustration.request.c0";
    if (operation_id == "geometry.model_bounds.a0")
        return "geometry.model_bounds.options.a0";
    if (operation_id == "geometry.model_hlr_projection.a0")
        return "geometry.hlr_projection.options.a0";
    if (operation_id == "geometry.model_hlr_projection.c0")
        return "geometry.model_hlr_projection.request.c0";
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return "geometry.model_illustration_geometry.request.a0";
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return "geometry.model_illustration_geometry.request.b0";
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return "geometry.model_illustration_geometry.request.c0";
    if (operation_id == "geometry.model_illustration.a0")
        return "geometry.model_illustration.request.a0";
    if (operation_id == "geometry.model_illustration.b0")
        return "geometry.model_illustration.request.b0";
    if (operation_id == "geometry.model_illustration.c0")
        return "geometry.model_illustration.request.c0";
    if (operation_id == "geometry.model_tessellation.a0")
        return "geometry.model_tessellation.request.a0";
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return "geometry.step_topology.apply_logical_groups.request.a0";
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return "geometry.step_topology.apply_metadata_probes.request.a0";
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return "geometry.step_topology.checkpoint_edit_journal.request.a0";
    if (operation_id == "geometry.step_topology.close.a0")
        return "geometry.step_topology.close.request.a0";
    if (operation_id == "geometry.step_topology.inspect.a0")
        return "geometry.step_topology.inspect.request.a0";
    if (operation_id == "geometry.step_topology.open.a0")
        return "geometry.step_topology.open.request.a0";
    if (operation_id == "geometry.step_topology.render.a0")
        return "geometry.step_topology.render.request.a0";
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return "geometry.step_topology.resolve_hit.request.a0";
    if (operation_id == "geometry.step_topology.restore.a0")
        return "geometry.step_topology.restore.request.a0";
    return nullptr;
}

bool operation_request_projection(const std::string& operation_id, const char** attachment_name,
                                  const char** format)
{
    if (attachment_name == nullptr || format == nullptr)
        return false;
    *attachment_name = nullptr;
    *format = nullptr;
    return false;
}

const char* operation_result_contract(const std::string& operation_id)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return "geometry.hlr_projection.result.a0";
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return "geometry.hlr_projection.result.b0";
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return "geometry.hlr_projection.result.c0";
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return "geometry.mesh_illustration_geometry.result.a0";
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return "geometry.mesh_illustration_geometry.result.b0";
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return "geometry.mesh_illustration_geometry.result.c0";
    if (operation_id == "geometry.mesh_illustration.a0")
        return "geometry.mesh_illustration.result.a0";
    if (operation_id == "geometry.mesh_illustration.b0")
        return "geometry.mesh_illustration.result.b0";
    if (operation_id == "geometry.mesh_illustration.c0")
        return "geometry.mesh_illustration.result.c0";
    if (operation_id == "geometry.model_bounds.a0")
        return "geometry.model_bounds.a0";
    if (operation_id == "geometry.model_hlr_projection.a0")
        return "geometry.hlr_projection.result.a0";
    if (operation_id == "geometry.model_hlr_projection.c0")
        return "geometry.model_hlr_projection.result.c0";
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return "geometry.model_illustration_geometry.result.a0";
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return "geometry.model_illustration_geometry.result.b0";
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return "geometry.model_illustration_geometry.result.c0";
    if (operation_id == "geometry.model_illustration.a0")
        return "geometry.model_illustration.result.a0";
    if (operation_id == "geometry.model_illustration.b0")
        return "geometry.model_illustration.result.b0";
    if (operation_id == "geometry.model_illustration.c0")
        return "geometry.model_illustration.result.c0";
    if (operation_id == "geometry.model_tessellation.a0")
        return "geometry.model_tessellation.result.a0";
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return "geometry.step_topology.apply_logical_groups.result.a0";
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return "geometry.step_topology.apply_metadata_probes.result.a0";
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return "geometry.step_topology.checkpoint_edit_journal.result.a0";
    if (operation_id == "geometry.step_topology.close.a0")
        return "geometry.step_topology.close.result.a0";
    if (operation_id == "geometry.step_topology.inspect.a0")
        return "geometry.step_topology.inspect.result.a0";
    if (operation_id == "geometry.step_topology.open.a0")
        return "geometry.step_topology.open.result.a0";
    if (operation_id == "geometry.step_topology.render.a0")
        return "geometry.step_topology.render.result.a0";
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return "geometry.step_topology.resolve_hit.result.a0";
    if (operation_id == "geometry.step_topology.restore.a0")
        return "geometry.step_topology.restore.result.a0";
    return nullptr;
}

bool operation_result_projection(const std::string& operation_id, const char** attachment_name,
                                 const char** format)
{
    if (attachment_name == nullptr || format == nullptr)
        return false;
    *attachment_name = nullptr;
    *format = nullptr;
    return false;
}

bool operation_logical_result_matches(const std::string& operation_id,
                                      const contracts::OperationResultValueA0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionResultA0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultA0>(result);
    if (operation_id == "geometry.mesh_illustration.a0")
        return std::holds_alternative<contracts::MeshIllustrationResultA0>(result);
    if (operation_id == "geometry.model_bounds.a0")
        return std::holds_alternative<contracts::ModelBoundsResultA0>(result);
    if (operation_id == "geometry.model_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionResultA0>(result);
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultA0>(result);
    if (operation_id == "geometry.model_illustration.a0")
        return std::holds_alternative<contracts::ModelIllustrationResultA0>(result);
    if (operation_id == "geometry.model_tessellation.a0")
        return std::holds_alternative<contracts::ModelTessellationResultA0>(result);
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return std::holds_alternative<contracts::StepTopologyApplyLogicalGroupsResultA0>(result);
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return std::holds_alternative<contracts::StepTopologyApplyMetadataProbesResultA0>(result);
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return std::holds_alternative<contracts::StepTopologyCheckpointEditJournalResultA0>(result);
    if (operation_id == "geometry.step_topology.close.a0")
        return std::holds_alternative<contracts::StepTopologyCloseResultA0>(result);
    if (operation_id == "geometry.step_topology.inspect.a0")
        return std::holds_alternative<contracts::StepTopologyInspectResultA0>(result);
    if (operation_id == "geometry.step_topology.open.a0")
        return std::holds_alternative<contracts::StepTopologyOpenResultA0>(result);
    if (operation_id == "geometry.step_topology.render.a0")
        return std::holds_alternative<contracts::StepTopologyRenderResultA0>(result);
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return std::holds_alternative<contracts::StepTopologyResolveHitResultA0>(result);
    if (operation_id == "geometry.step_topology.restore.a0")
        return std::holds_alternative<contracts::StepTopologyRestoreResultA0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

bool operation_logical_result_matches(const std::string& operation_id,
                                      const contracts::OperationResultValueB0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return std::holds_alternative<contracts::HlrProjectionResultB0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultB0>(result);
    if (operation_id == "geometry.mesh_illustration.b0")
        return std::holds_alternative<contracts::MeshIllustrationResultB0>(result);
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultB0>(result);
    if (operation_id == "geometry.model_illustration.b0")
        return std::holds_alternative<contracts::ModelIllustrationResultB0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

bool operation_logical_result_matches(const std::string& operation_id,
                                      const contracts::OperationResultValueC0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return std::holds_alternative<contracts::HlrProjectionResultC0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultC0>(result);
    if (operation_id == "geometry.mesh_illustration.c0")
        return std::holds_alternative<contracts::MeshIllustrationResultC0>(result);
    if (operation_id == "geometry.model_hlr_projection.c0")
        return std::holds_alternative<contracts::ModelHlrProjectionResultC0>(result);
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultC0>(result);
    if (operation_id == "geometry.model_illustration.c0")
        return std::holds_alternative<contracts::ModelIllustrationResultC0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

bool operation_request_value_matches(const std::string& operation_id,
                                     const contracts::IpcRequestValueA0& request)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionOptionsA0>(request);
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryRequestA0>(request);
    if (operation_id == "geometry.mesh_illustration.a0")
        return std::holds_alternative<contracts::MeshIllustrationRequestA0>(request);
    if (operation_id == "geometry.model_bounds.a0")
        return std::holds_alternative<contracts::ModelBoundsOptionsA0>(request);
    if (operation_id == "geometry.model_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionOptionsA0>(request);
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryRequestA0>(request);
    if (operation_id == "geometry.model_illustration.a0")
        return std::holds_alternative<contracts::ModelIllustrationRequestA0>(request);
    if (operation_id == "geometry.model_tessellation.a0")
        return std::holds_alternative<contracts::ModelTessellationRequestA0>(request);
    if (operation_id == "geometry.step_topology.analyze_recovery.a0")
        return std::holds_alternative<contracts::StepTopologyAnalyzeRecoveryRequestA0>(request);
    if (operation_id == "geometry.step_topology.apply_hierarchy.a0")
        return std::holds_alternative<contracts::StepTopologyApplyHierarchyRequestA0>(request);
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return std::holds_alternative<contracts::StepTopologyApplyLogicalGroupsRequestA0>(request);
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return std::holds_alternative<contracts::StepTopologyApplyMetadataProbesRequestA0>(request);
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return std::holds_alternative<contracts::StepTopologyCheckpointEditJournalRequestA0>(
            request);
    if (operation_id == "geometry.step_topology.close.a0")
        return std::holds_alternative<contracts::StepTopologyCloseRequestA0>(request);
    if (operation_id == "geometry.step_topology.inspect.a0")
        return std::holds_alternative<contracts::StepTopologyInspectRequestA0>(request);
    if (operation_id == "geometry.step_topology.open.a0")
        return std::holds_alternative<contracts::StepTopologyOpenRequestA0>(request);
    if (operation_id == "geometry.step_topology.render.a0")
        return std::holds_alternative<contracts::StepTopologyRenderRequestA0>(request);
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return std::holds_alternative<contracts::StepTopologyResolveHitRequestA0>(request);
    if (operation_id == "geometry.step_topology.restore.a0")
        return std::holds_alternative<contracts::StepTopologyRestoreRequestA0>(request);
    if (operation_id == "geometry.step_topology.save.a0")
        return std::holds_alternative<contracts::StepTopologySaveRequestA0>(request);
    (void)operation_id;
    (void)request;
    return false;
}

bool operation_request_value_matches(const std::string& operation_id,
                                     const contracts::IpcRequestValueB0& request)
{
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return std::holds_alternative<contracts::MeshHlrProjectionRequestB0>(request);
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryRequestB0>(request);
    if (operation_id == "geometry.mesh_illustration.b0")
        return std::holds_alternative<contracts::MeshIllustrationRequestB0>(request);
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryRequestB0>(request);
    if (operation_id == "geometry.model_illustration.b0")
        return std::holds_alternative<contracts::ModelIllustrationRequestB0>(request);
    (void)operation_id;
    (void)request;
    return false;
}

bool operation_request_value_matches(const std::string& operation_id,
                                     const contracts::IpcRequestValueC0& request)
{
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return std::holds_alternative<contracts::MeshHlrProjectionRequestC0>(request);
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryRequestC0>(request);
    if (operation_id == "geometry.mesh_illustration.c0")
        return std::holds_alternative<contracts::MeshIllustrationRequestC0>(request);
    if (operation_id == "geometry.model_hlr_projection.c0")
        return std::holds_alternative<contracts::ModelHlrProjectionRequestC0>(request);
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryRequestC0>(request);
    if (operation_id == "geometry.model_illustration.c0")
        return std::holds_alternative<contracts::ModelIllustrationRequestC0>(request);
    (void)operation_id;
    (void)request;
    return false;
}

bool operation_result_value_matches(const std::string& operation_id,
                                    const contracts::OperationResultValueA0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionResultA0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultA0>(result);
    if (operation_id == "geometry.mesh_illustration.a0")
        return std::holds_alternative<contracts::MeshIllustrationResultA0>(result);
    if (operation_id == "geometry.model_bounds.a0")
        return std::holds_alternative<contracts::ModelBoundsResultA0>(result);
    if (operation_id == "geometry.model_hlr_projection.a0")
        return std::holds_alternative<contracts::HlrProjectionResultA0>(result);
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultA0>(result);
    if (operation_id == "geometry.model_illustration.a0")
        return std::holds_alternative<contracts::ModelIllustrationResultA0>(result);
    if (operation_id == "geometry.model_tessellation.a0")
        return std::holds_alternative<contracts::ModelTessellationResultA0>(result);
    if (operation_id == "geometry.step_topology.analyze_recovery.a0")
        return std::holds_alternative<contracts::StepTopologyAnalyzeRecoveryResultA0>(result);
    if (operation_id == "geometry.step_topology.apply_hierarchy.a0")
        return std::holds_alternative<contracts::StepTopologyApplyHierarchyResultA0>(result);
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return std::holds_alternative<contracts::StepTopologyApplyLogicalGroupsResultA0>(result);
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return std::holds_alternative<contracts::StepTopologyApplyMetadataProbesResultA0>(result);
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return std::holds_alternative<contracts::StepTopologyCheckpointEditJournalResultA0>(result);
    if (operation_id == "geometry.step_topology.close.a0")
        return std::holds_alternative<contracts::StepTopologyCloseResultA0>(result);
    if (operation_id == "geometry.step_topology.inspect.a0")
        return std::holds_alternative<contracts::StepTopologyInspectResultA0>(result);
    if (operation_id == "geometry.step_topology.open.a0")
        return std::holds_alternative<contracts::StepTopologyOpenResultA0>(result);
    if (operation_id == "geometry.step_topology.render.a0")
        return std::holds_alternative<contracts::StepTopologyRenderResultA0>(result);
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return std::holds_alternative<contracts::StepTopologyResolveHitResultA0>(result);
    if (operation_id == "geometry.step_topology.restore.a0")
        return std::holds_alternative<contracts::StepTopologyRestoreResultA0>(result);
    if (operation_id == "geometry.step_topology.save.a0")
        return std::holds_alternative<contracts::StepTopologySaveResultA0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

bool operation_result_value_matches(const std::string& operation_id,
                                    const contracts::OperationResultValueB0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return std::holds_alternative<contracts::HlrProjectionResultB0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultB0>(result);
    if (operation_id == "geometry.mesh_illustration.b0")
        return std::holds_alternative<contracts::MeshIllustrationResultB0>(result);
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultB0>(result);
    if (operation_id == "geometry.model_illustration.b0")
        return std::holds_alternative<contracts::ModelIllustrationResultB0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

bool operation_result_value_matches(const std::string& operation_id,
                                    const contracts::OperationResultValueC0& result)
{
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return std::holds_alternative<contracts::HlrProjectionResultC0>(result);
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return std::holds_alternative<contracts::MeshIllustrationGeometryResultC0>(result);
    if (operation_id == "geometry.mesh_illustration.c0")
        return std::holds_alternative<contracts::MeshIllustrationResultC0>(result);
    if (operation_id == "geometry.model_hlr_projection.c0")
        return std::holds_alternative<contracts::ModelHlrProjectionResultC0>(result);
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return std::holds_alternative<contracts::ModelIllustrationGeometryResultC0>(result);
    if (operation_id == "geometry.model_illustration.c0")
        return std::holds_alternative<contracts::ModelIllustrationResultC0>(result);
    (void)operation_id;
    (void)result;
    return false;
}

std::size_t operation_required_output_attachment_count(const std::string& operation_id)
{
    if (operation_id == "geometry.mesh_hlr_projection.a0")
        return 0U;
    if (operation_id == "geometry.mesh_hlr_projection.b0")
        return 0U;
    if (operation_id == "geometry.mesh_hlr_projection.c0")
        return 0U;
    if (operation_id == "geometry.mesh_illustration_geometry.a0")
        return 1U;
    if (operation_id == "geometry.mesh_illustration_geometry.b0")
        return 1U;
    if (operation_id == "geometry.mesh_illustration_geometry.c0")
        return 1U;
    if (operation_id == "geometry.mesh_illustration.a0")
        return 0U;
    if (operation_id == "geometry.mesh_illustration.b0")
        return 0U;
    if (operation_id == "geometry.mesh_illustration.c0")
        return 0U;
    if (operation_id == "geometry.model_bounds.a0")
        return 0U;
    if (operation_id == "geometry.model_hlr_projection.a0")
        return 0U;
    if (operation_id == "geometry.model_hlr_projection.c0")
        return 0U;
    if (operation_id == "geometry.model_illustration_geometry.a0")
        return 1U;
    if (operation_id == "geometry.model_illustration_geometry.b0")
        return 1U;
    if (operation_id == "geometry.model_illustration_geometry.c0")
        return 1U;
    if (operation_id == "geometry.model_illustration.a0")
        return 0U;
    if (operation_id == "geometry.model_illustration.b0")
        return 0U;
    if (operation_id == "geometry.model_illustration.c0")
        return 0U;
    if (operation_id == "geometry.model_tessellation.a0")
        return 1U;
    if (operation_id == "geometry.step_topology.apply_logical_groups.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.apply_metadata_probes.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0")
        return 1U;
    if (operation_id == "geometry.step_topology.close.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.inspect.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.open.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.render.a0")
        return 1U;
    if (operation_id == "geometry.step_topology.resolve_hit.a0")
        return 0U;
    if (operation_id == "geometry.step_topology.restore.a0")
        return 0U;
    return 0;
}

const char* operation_required_output_attachment_name(const std::string& operation_id,
                                                      std::size_t index)
{
    if (operation_id == "geometry.mesh_illustration_geometry.a0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.mesh_illustration_geometry.b0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.mesh_illustration_geometry.c0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.model_illustration_geometry.a0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.model_illustration_geometry.b0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.model_illustration_geometry.c0" && index == 0U)
        return "illustration_geometry";
    if (operation_id == "geometry.model_tessellation.a0" && index == 0U)
        return "mesh_collection";
    if (operation_id == "geometry.step_topology.checkpoint_edit_journal.a0" && index == 0U)
        return "edit_journal";
    if (operation_id == "geometry.step_topology.render.a0" && index == 0U)
        return "glb";
    (void)operation_id;
    (void)index;
    return nullptr;
}

} // namespace geometer
