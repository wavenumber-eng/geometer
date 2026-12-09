#pragma once

#include "step_assembly_request.h"

#include <memory>

class STEPControl_Writer;

namespace geometer::step_assembly
{
class PreservedRepresentation;
using PreservedRepresentations = std::map<std::string, std::shared_ptr<PreservedRepresentation>>;

PreservedRepresentations read_preserved_representations(const Request& request);
void attach_preserved_representations(const PreservedRepresentations& sources,
                                      STEPControl_Writer& writer);
} // namespace geometer::step_assembly
