#pragma once

#include "step_assembly_request.h"
#include <NCollection_Sequence.hxx>
#include <TDF_Label.hxx>

namespace geometer::step_assembly
{
// XCAFDoc_Editor::Extract copies assembly components and face styles but omits
// higher-usage graphs, which give a specific nested occurrence its own style.
void copy_path_styles(const NCollection_Sequence<TDF_Label>& source_roots,
                      const TDF_Label& destination, const Appearance& override_style);
} // namespace geometer::step_assembly
