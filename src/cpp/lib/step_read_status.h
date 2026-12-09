#pragma once

#include <istream>

class STEPCAFControl_Reader;

namespace geometer
{
enum class StepReadStatus
{
    ok,
    invalid_model,
    reader_failure
};
StepReadStatus read_step_stream(STEPCAFControl_Reader& reader, const char* name,
                                std::istream& input);
} // namespace geometer
