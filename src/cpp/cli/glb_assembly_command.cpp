#include "glb_assembly_command.h"
#include "geometer/glb_assembly.h"

#include <rapidjson/stringbuffer.h>
#include <rapidjson/writer.h>

#include <cstdio>
#include <filesystem>
#include <memory>
#include <stdexcept>
#include <utility>

#ifdef _WIN32
#include <windows.h>

#include <shellapi.h>
#endif

namespace
{
std::pair<std::filesystem::path, std::filesystem::path> paths(char* argv[])
{
#ifdef _WIN32
    int count = 0;
    std::unique_ptr<wchar_t*, decltype(&LocalFree)> args(
        CommandLineToArgvW(GetCommandLineW(), &count), LocalFree);
    if (!args || count != 4)
        throw std::runtime_error("cannot read GLB assembly paths");
    return {args.get()[2], args.get()[3]};
#else
    return {std::filesystem::path(argv[2]), std::filesystem::path(argv[3])};
#endif
}

void diagnostic(const geometer::GlbDefinitionError& error)
{
    rapidjson::StringBuffer json;
    rapidjson::Writer<rapidjson::StringBuffer> writer(json);
    writer.StartObject();
    writer.Key("code");
    writer.String("glb_definition_unreadable");
    writer.Key("definition");
    writer.String(error.id.c_str());
    writer.Key("reason");
    writer.String(error.reason.c_str());
    writer.EndObject();
    std::fprintf(stderr, "%s\n", json.GetString());
}
} // namespace

int glb_assembly_command(int argc, char* argv[])
{
    if (argc != 4)
    {
        std::fprintf(stderr, "glb-assembly requires a manifest and output GLB path.\n");
        return 1;
    }
    try
    {
        const auto [manifest, output] = paths(argv);
        std::string reason;
        std::vector<geometer::GlbDefinitionError> rejected;
        const bool ok = geometer::write_glb_assembly(manifest, output, reason, &rejected);
        for (const auto& model : rejected)
            diagnostic(model);
        if (ok)
            return 0;
        std::fprintf(stderr, "glb-assembly: %s\n", reason.c_str());
        return !rejected.empty() && !rejected.back().optional ? 2 : 1;
    }
    catch (const std::exception& error)
    {
        std::fprintf(stderr, "glb-assembly: %s\n", error.what());
        return 1;
    }
}
