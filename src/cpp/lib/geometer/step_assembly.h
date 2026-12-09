#pragma once

#include <filesystem>
#include <string>
#include <vector>

namespace geometer
{
struct StepDefinitionError
{
    std::string id;
    std::string reason;
    bool optional;
};
// Assemble STEP definitions and analytic primitives at manifest-specified rigid locations.
bool write_step_assembly(const std::filesystem::path& manifest, const std::filesystem::path& output,
                         std::string& error, std::vector<StepDefinitionError>* rejected = nullptr);
} // namespace geometer
