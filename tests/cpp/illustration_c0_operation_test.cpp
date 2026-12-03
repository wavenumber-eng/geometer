#include "geometer/mesh_illustration.h"
#include "geometer/model_illustration.h"
#include "geometer/operation_registry.h"
#include "geometer/operation_transport.h"
#include "illustration_curves.h"

#include <cmath>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace
{
using namespace geometer;
using namespace geometer::contracts;
using namespace geometer::illustration_detail;

constexpr double kPi = 3.14159265358979323846;
constexpr double kTau = 2.0 * kPi;

void require(bool condition, const char* message)
{
    if (!condition)
        throw std::runtime_error(message);
}

Line make_line(double x1, double y1, double x2, double y2, const char* color = "#17252c",
               double width = 0.05)
{
    return {{{{x1, y1}, {x2, y2}}}, color, width, 0.0, 0};
}

std::size_t count_arcs(const std::vector<IllustrationGeometryPathC0>& paths)
{
    std::size_t total = 0;
    for (const auto& path : paths)
        for (const auto& seg : path.segs)
            if (std::holds_alternative<IllustrationPathSegmentCircularArcByRadiusC0>(seg))
                ++total;
    return total;
}

std::size_t count_beziers(const std::vector<IllustrationGeometryPathC0>& paths)
{
    std::size_t total = 0;
    for (const auto& path : paths)
        for (const auto& seg : path.segs)
            if (std::holds_alternative<IllustrationPathSegmentBezierC0>(seg))
                ++total;
    return total;
}

std::size_t count_lines(const std::vector<IllustrationGeometryPathC0>& paths)
{
    std::size_t total = 0;
    for (const auto& path : paths)
        for (const auto& seg : path.segs)
            if (std::holds_alternative<IllustrationPathSegmentLineC0>(seg))
                ++total;
    return total;
}

void fits_tessellated_circle_into_minor_arcs()
{
    constexpr double radius = 2.0;
    constexpr std::size_t count = 36;
    std::vector<Vec2> pts;
    pts.reserve(count);
    for (std::size_t i = 0; i < count; ++i)
    {
        const double angle = kTau * static_cast<double>(i) / static_cast<double>(count);
        pts.push_back({radius * std::cos(angle), radius * std::sin(angle)});
    }
    std::vector<Line> raw;
    raw.reserve(count);
    for (std::size_t i = 0; i < count; ++i)
    {
        const auto& a = pts[i];
        const auto& b = pts[(i + 1) % count];
        raw.push_back(make_line(a[0], a[1], b[0], b[1]));
    }

    const CurveFitOptions arc_opts{true, false, 0.005};
    const auto paths = optimize_lines_to_paths(raw, arc_opts);
    require(paths.size() == 1, "circle should chain into 1 path");
    require(paths[0].points.size() == paths[0].segs.size() + 1,
            "path must satisfy points.size() == segs.size() + 1");
    const auto arcs = count_arcs(paths);
    const auto lines = count_lines(paths);
    require(arcs >= 2 && arcs <= 4, "36-segment circle should fit into 2..4 minor arcs");
    require(lines == 0, "clean 36-segment circle should leave zero straight line segments");

    const std::string d = svg_path_from_curve_path(
        paths[0], [](Vec2 p) { return Vec2{p[0] * 1000.0, -p[1] * 1000.0}; }, 1000.0);
    require(d.find('A') != std::string::npos, "circle SVG path should emit native A arc commands");
    require(!d.empty() && d.back() == 'Z', "closed circle SVG path should close with Z");

    const CurveFitOptions line_opts{false, false, 0.005};
    const auto poly = optimize_lines_to_paths(raw, line_opts);
    require(poly.size() == 1, "lines mode should still chain circle into 1 path");
    require(count_arcs(poly) == 0, "lines mode must emit zero arcs");
    require(count_lines(poly) == count, "lines mode should preserve all 36 circle chords");
}

void preserves_sharp_rectangle_and_collapses_collinear()
{
    const std::vector<Vec2> rect = {
        {0.0, 0.0}, {1.0, 0.0}, {2.0, 0.0}, {2.0, 1.0}, {0.0, 1.0},
    };
    std::vector<Line> raw;
    for (std::size_t i = 0; i < rect.size(); ++i)
    {
        const auto& a = rect[i];
        const auto& b = rect[(i + 1) % rect.size()];
        raw.push_back(make_line(a[0], a[1], b[0], b[1]));
    }
    const auto paths = optimize_lines_to_paths(raw, CurveFitOptions{true, false, 0.005});
    require(paths.size() == 1, "rectangle should chain into 1 path");
    require(count_arcs(paths) == 0, "sharp rectangle must produce zero arcs");
    require(count_lines(paths) == 4, "collinear midpoint on rectangle should collapse to 4 lines");
}

void preserves_rounded_rectangle_straights_and_fillets()
{
    constexpr double r = 0.5;
    std::vector<Vec2> pts;
    pts.push_back({0.0, 0.0});
    pts.push_back({1.0, 0.0});
    for (int step = 1; step <= 8; ++step)
    {
        const double a = -kPi * 0.5 + (kPi * 0.5) * static_cast<double>(step) / 8.0;
        pts.push_back({1.0 + r * std::cos(a), 0.5 + r * std::sin(a)});
    }
    pts.push_back({1.5, 2.0});
    std::vector<Line> raw;
    for (std::size_t i = 0; i + 1 < pts.size(); ++i)
        raw.push_back(make_line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));

    const auto paths = optimize_lines_to_paths(raw, CurveFitOptions{true, false, 0.005});
    require(paths.size() == 1, "rounded corner chain should produce 1 path");
    require(count_arcs(paths) == 1, "8-segment 90 deg fillet should fit into 1 circular arc");
    require(count_lines(paths) == 2, "two straight legs should remain exact lines");

    // Regression: a long straight wall (5.5 mm) tangent to a tiny corner fillet (r = 0.25 mm)
    // must NEVER swallow the straight wall into a giant bulging arc.
    std::vector<Vec2> wall_fillet;
    wall_fillet.push_back({-3.0, 2.75});
    wall_fillet.push_back({-3.0, -2.75});
    for (int step = 1; step <= 8; ++step)
    {
        const double a = kPi + (kPi * 0.5) * static_cast<double>(step) / 8.0;
        wall_fillet.push_back({-2.75 + 0.25 * std::cos(a), -2.75 + 0.25 * std::sin(a)});
    }
    wall_fillet.push_back({2.75, -3.0});
    std::vector<Line> wf_raw;
    for (std::size_t i = 0; i + 1 < wall_fillet.size(); ++i)
        wf_raw.push_back(make_line(wall_fillet[i][0], wall_fillet[i][1], wall_fillet[i + 1][0],
                                   wall_fillet[i + 1][1]));
    const auto wf_paths = optimize_lines_to_paths(wf_raw, CurveFitOptions{true, false, 0.005});
    require(wf_paths.size() == 1, "straight wall + tiny fillet should stay 1 path");
    require(count_lines(wf_paths) == 2,
            "both 5.5 mm straight walls must stay exact lines without bulging");
    require(count_arcs(wf_paths) == 1, "0.25 mm fillet must fit cleanly into 1 arc");
    const auto& fillet_arc =
        std::get<IllustrationPathSegmentCircularArcByRadiusC0>(wf_paths[0].segs[1]);
    require(std::abs(fillet_arc.radius - 0.25) < 0.01,
            "fitted fillet radius must match 0.25 mm, not a giant bulging circle");
}

void preserves_s_curve_inflection_without_blending()
{
    std::vector<Vec2> pts;
    // First quarter-circle CCW around (0, 1) from (0, 0) to (1, 1).
    for (int step = 0; step <= 8; ++step)
    {
        const double a = -kPi * 0.5 + (kPi * 0.5) * static_cast<double>(step) / 8.0;
        pts.push_back({std::cos(a), 1.0 + std::sin(a)});
    }
    // Second quarter-circle CW around (2, 1) from (1, 1) to (2, 2).
    for (int step = 1; step <= 8; ++step)
    {
        const double a = kPi - (kPi * 0.5) * static_cast<double>(step) / 8.0;
        pts.push_back({2.0 + std::cos(a), 1.0 + std::sin(a)});
    }
    std::vector<Line> raw;
    for (std::size_t i = 0; i + 1 < pts.size(); ++i)
        raw.push_back(make_line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));

    const auto paths = optimize_lines_to_paths(raw, CurveFitOptions{true, false, 0.005});
    require(paths.size() == 1, "S-curve should stay 1 path");
    require(count_arcs(paths) == 2, "S-curve should produce 2 opposite-direction arcs");
    std::vector<IllustrationArcDirectionC0> dirs;
    for (const auto& seg : paths[0].segs)
        if (const auto* arc = std::get_if<IllustrationPathSegmentCircularArcByRadiusC0>(&seg))
            dirs.push_back(arc->direction);
    require(dirs.size() == 2, "expected exactly 2 fitted arcs in S-curve");
    require(dirs[0] == IllustrationArcDirectionC0::ccw, "first arc must be CCW");
    require(dirs[1] == IllustrationArcDirectionC0::cw, "second arc must be CW");
}

void nests_even_odd_rings_into_outer_and_holes()
{
    // Outer square (CW input to verify CCW normalization), inner hole (CCW input to verify CW
    // normalization), plus tiny inner island (becomes a second outer region).
    const Rings rings = {
        {{0.0, 0.0}, {0.0, 10.0}, {10.0, 10.0}, {10.0, 0.0}},
        {{2.0, 2.0}, {8.0, 2.0}, {8.0, 8.0}, {2.0, 8.0}},
        {{4.0, 4.0}, {6.0, 4.0}, {6.0, 6.0}, {4.0, 6.0}},
    };
    const auto regions = rings_to_regions(rings);
    require(regions.size() == 2, "outer + hole + island should yield 2 planar regions");
    require(regions[0].holes.has_value() && regions[0].holes->size() == 1,
            "outer square should contain 1 hole");
    require(!regions[1].holes.has_value(), "inner island should have no holes");

    auto ring_area = [](const IllustrationRingC0& r)
    {
        double area = 0.0;
        for (std::size_t i = 0; i < r.points.size(); ++i)
        {
            const auto& a = r.points[i];
            const auto& b = r.points[(i + 1) % r.points.size()];
            area += a[0] * b[1] - b[0] * a[1];
        }
        return 0.5 * area;
    };
    require(ring_area(regions[0].outer) > 0.0, "outer ring must be normalized CCW");
    require(ring_area((*regions[0].holes)[0]) < 0.0, "hole ring must be normalized CW");
    require(ring_area(regions[1].outer) > 0.0, "island outer ring must be normalized CCW");
}

void analytic_cylinder_c0_operations_emit_arcs_and_respect_lines_opt_out()
{
    AnalyticCylinderA0 cyl;
    cyl.id = "cap";
    cyl.center_mm = {0.0, 0.0};
    cyl.radius_mm = 3.0;
    cyl.z_min_mm = 0.0;
    cyl.z_max_mm = 5.0;
    cyl.material.color = {0.35, 0.55, 0.75};
    cyl.material.opacity = 1.0;

    AnalyticDefinitionA0 def;
    def.id = "body";
    def.primitives.emplace_back(std::move(cyl));

    AnalyticOccurrenceA0 occ;
    occ.id = "occ0";
    occ.definition_id = "body";

    AnalyticIllustrationSourceA0 source;
    source.scene.definitions.push_back(std::move(def));
    source.scene.occurrences.push_back(std::move(occ));
    AnalyticLoweringOptionsA0 lowering;
    lowering.linear_deflection_mm = 0.02;
    lowering.angular_deflection_rad = 0.2;
    source.lowering = lowering;

    // 1. Model illustration geometry C0 (default = arcs)
    ModelIllustrationGeometryRequestC0 geom_req;
    geom_req.source = source;
    geom_req.view.direction = {0.0, 0.0, 1.0};
    geom_req.view.up = {0.0, 1.0, 0.0};

    std::string req_json;
    ContractError error;
    require(encode_json(geom_req, &req_json, &error), "C0 geometry request should encode");

    OperationExecution geom_exec;
    execute_operation("geometry.model_illustration_geometry.c0",
                      reinterpret_cast<const unsigned char*>(req_json.data()), req_json.size(), {},
                      &geom_exec);
    const auto* geom_success = std::get_if<OperationSuccessC0>(&geom_exec.outcome);
    require(geom_success != nullptr, "model_illustration_geometry.c0 should return C0 success");
    const auto* geom_meta = std::get_if<ModelIllustrationGeometryResultC0>(&geom_success->result);
    require(geom_meta != nullptr && !geom_meta->empty, "cylinder geometry should be non-empty");
    require(geom_exec.attachments.size() == 1, "C0 geometry should emit 1 attachment");

    std::string outcome_json;
    require(encode_operation_outcome(geom_exec.outcome, &outcome_json, &error),
            "C0 outcome should encode");
    std::string validation_msg;
    require(validate_operation_response("geometry.model_illustration_geometry.c0", outcome_json,
                                        geom_exec.attachments,
                                        &validation_msg) == OperationResponseValidationStatus::ok,
            "generic transport must validate C0 geometry outcome");

    MeshIllustrationGeometryC0 decoded_geom;
    const auto& att = geom_exec.attachments.front().data;
    require(decode_json(att.data(), att.size(), &decoded_geom, &error),
            "C0 geometry attachment must decode cleanly under strict contract");
    require(!decoded_geom.surfaces.empty(), "cylinder should produce shaded surfaces");
    require(!decoded_geom.surfaces[0].layers[0].regions.empty(),
            "C0 surface layers should expose regions");
    std::cout << "analytic cylinder: raw_lines=" << decoded_geom.stats.outlines
              << " creases=" << decoded_geom.stats.creases
              << " details=" << decoded_geom.stats.details
              << " c0_paths=" << decoded_geom.paths.size()
              << " c0_arcs=" << count_arcs(decoded_geom.paths)
              << " c0_lines=" << count_lines(decoded_geom.paths) << "\n";
    require(count_arcs(decoded_geom.paths) >= 2,
            "top-down cylinder C0 default must fit circular arcs");
    require(decoded_geom.paths.size() <= 4,
            "top-down cylinder C0 paths should be compactly chained");

    // 2. Model illustration SVG C0 (default = arcs vs line_mode = lines)
    ModelIllustrationRequestC0 svg_req;
    svg_req.source = source;
    svg_req.view.direction = {0.0, 0.0, 1.0};
    svg_req.view.up = {0.0, 1.0, 0.0};

    ModelIllustrationResultC0 svg_arcs;
    Status status;
    require(illustrate_model(svg_req, nullptr, &svg_arcs, &status) == 0,
            "model_illustration.c0 (arcs) should succeed");
    require(svg_arcs.svg.find(" A") != std::string::npos ||
                svg_arcs.svg.find("A") != std::string::npos,
            "C0 SVG default should emit native SVG A arc commands");

    ModelIllustrationLineworkOptionsC0 lines_only;
    lines_only.line_mode = IllustrationLineModeC0::lines;
    svg_req.linework = lines_only;
    ModelIllustrationResultC0 svg_lines;
    require(illustrate_model(svg_req, nullptr, &svg_lines, &status) == 0,
            "model_illustration.c0 (lines) should succeed");
    const auto path_pos = svg_lines.svg.find("class=\"gml");
    require(path_pos != std::string::npos, "lines-mode SVG should still draw linework");
    const auto d_end = svg_lines.svg.find("/>", path_pos);
    const std::string line_element = svg_lines.svg.substr(path_pos, d_end - path_pos);
    require(line_element.find('A') == std::string::npos,
            "line_mode=lines SVG must not emit A arc commands");

    // 3. Same check via C0 geometry with line_mode = lines
    geom_req.linework = lines_only;
    ModelIllustrationGeometryC0 geom_lines_res;
    require(illustrate_model_geometry(geom_req, nullptr, &geom_lines_res, &status) == 0,
            "model_illustration_geometry.c0 (lines) should succeed");
    require(count_arcs(geom_lines_res.geometry.paths) == 0,
            "line_mode=lines C0 geometry must emit zero arcs");
}

void real_step_model_c0_shrinks_linework_and_fits_arcs()
{
    const std::string step_path =
        std::string(GEOMETER_TEST_SOURCE_DIR) + "/tests/fixtures/step/embedded_models/SOT-23.STEP";
    std::ifstream file(step_path, std::ios::binary);
    require(file.good(), "SOT-23.STEP fixture should open");
    const std::vector<unsigned char> bytes((std::istreambuf_iterator<char>(file)),
                                           std::istreambuf_iterator<char>());
    require(!bytes.empty(), "SOT-23.STEP fixture should be non-empty");

    ModelAttachmentIllustrationSourceA0 model_src;
    ModelIllustrationGeometryRequestC0 req_c0;
    req_c0.source = model_src;
    req_c0.view.direction = {0.0, 0.0, 1.0};
    req_c0.view.up = {0.0, 1.0, 0.0};
    MeshIllustrationStyleA0 style;
    style.show_hlr_outline = true;
    style.show_hlr_detail = true;
    req_c0.style = style;

    ModelIllustrationGeometryRequestB0 req_b0;
    req_b0.source = model_src;
    req_b0.view = req_c0.view;
    req_b0.style = style;

    const ModelIllustrationAttachmentView attachment{bytes.data(), bytes.size(), "model/step"};
    ModelIllustrationGeometryB0 res_b0;
    ModelIllustrationGeometryC0 res_c0;
    Status status;
    require(illustrate_model_geometry(req_b0, &attachment, &res_b0, &status) == 0,
            "B0 SOT-23 illustration should succeed");
    require(illustrate_model_geometry(req_c0, &attachment, &res_c0, &status) == 0,
            "C0 SOT-23 illustration should succeed");
    require(!res_c0.geometry.paths.empty(), "C0 SOT-23 should emit chained paths");
    require(res_c0.geometry.paths.size() < res_b0.geometry.lines.size(),
            "C0 chained paths should be strictly fewer than raw B0 line segments");

    std::size_t c0_segs = 0;
    for (const auto& p : res_c0.geometry.paths)
        c0_segs += p.segs.size();
    std::cout << "SOT-23.STEP: B0 lines=" << res_b0.geometry.lines.size()
              << " -> C0 paths=" << res_c0.geometry.paths.size() << " (segs=" << c0_segs
              << ", arcs=" << count_arcs(res_c0.geometry.paths) << ")\n";

    // Also verify standalone model_hlr_projection.c0 fits arcs on BOTH Fast Mesh Shadow outline
    // and Fast HLR detail!
    ModelHlrProjectionRequestC0 hlr_req;
    hlr_req.views = std::vector<HlrViewSpec>{{"top", {0.0, 0.0, 1.0}, {0.0, 1.0, 0.0}}};
    hlr_req.output_outline = true;
    hlr_req.output_detail = true;
    hlr_req.output_bbox = false;
    std::string hlr_req_json;
    ContractError error;
    require(encode_json(hlr_req, &hlr_req_json, &error), "model_hlr_projection.c0 should encode");
    std::vector<OperationAttachmentView> model_atts = {
        {"model", "model/step", bytes.data(), bytes.size()}};
    OperationExecution hlr_exec;
    execute_operation("geometry.model_hlr_projection.c0",
                      reinterpret_cast<const unsigned char*>(hlr_req_json.data()),
                      hlr_req_json.size(), model_atts, &hlr_exec);
    const auto* hlr_ok = std::get_if<OperationSuccessC0>(&hlr_exec.outcome);
    require(hlr_ok != nullptr, "model_hlr_projection.c0 should return C0 success");
    const auto* hlr_res = std::get_if<ModelHlrProjectionResultC0>(&hlr_ok->result);
    require(hlr_res != nullptr && hlr_res->views.size() == 1,
            "model_hlr_projection.c0 should return 1 projected view");
    const auto& modes = hlr_res->views.front().modes;
    std::cout << "SOT-23.STEP model_hlr_projection.c0: outline(segs="
              << modes.outline.segments.size() << ", arcs=" << modes.outline.arcs.size()
              << ", paths=" << modes.outline.paths.size()
              << "), detail(segs=" << modes.detail.segments.size()
              << ", arcs=" << modes.detail.arcs.size() << ", paths=" << modes.detail.paths.size()
              << ")\n";
    require(!modes.outline.arcs.empty(),
            "model_hlr_projection.c0 must fit arcs on Fast Mesh Shadow outline");
    require(!modes.detail.arcs.empty(), "model_hlr_projection.c0 must fit arcs on Fast HLR detail");
    require(!modes.outline.paths.empty(),
            "model_hlr_projection.c0 must emit chained outline paths");
    require(!modes.detail.paths.empty(), "model_hlr_projection.c0 must emit chained detail paths");

    // Verify standalone model_hlr_projection.c0 with line_mode="lines" emits chained polylines
    // only (zero arcs, non-empty chained paths with all-line segments).
    IllustrationCurveOptionsC0 lines_curves;
    lines_curves.line_mode = IllustrationLineModeC0::lines;
    hlr_req.curves = lines_curves;
    hlr_req_json.clear();
    require(encode_json(hlr_req, &hlr_req_json, &error),
            "model_hlr_projection.c0 (lines) should encode");
    OperationExecution hlr_lines_exec;
    execute_operation("geometry.model_hlr_projection.c0",
                      reinterpret_cast<const unsigned char*>(hlr_req_json.data()),
                      hlr_req_json.size(), model_atts, &hlr_lines_exec);
    const auto* hlr_lines_ok = std::get_if<OperationSuccessC0>(&hlr_lines_exec.outcome);
    require(hlr_lines_ok != nullptr, "model_hlr_projection.c0 (lines) should return C0 success");
    const auto* hlr_lines_res = std::get_if<ModelHlrProjectionResultC0>(&hlr_lines_ok->result);
    require(hlr_lines_res != nullptr && hlr_lines_res->views.size() == 1,
            "model_hlr_projection.c0 (lines) should return 1 view");
    const auto& line_modes = hlr_lines_res->views.front().modes;
    require(line_modes.outline.arcs.empty() && line_modes.detail.arcs.empty(),
            "line_mode=lines standalone HLR must emit zero arcs");
    require(!line_modes.outline.paths.empty() && !line_modes.detail.paths.empty(),
            "line_mode=lines standalone HLR must still emit chained polylines");
    for (const auto& p : line_modes.outline.paths)
        for (const auto& seg : p.segs)
            require(std::holds_alternative<IllustrationPathSegmentLineC0>(seg),
                    "line_mode=lines outline paths must only contain line segments");
    for (const auto& p : line_modes.detail.paths)
        for (const auto& seg : p.segs)
            require(std::holds_alternative<IllustrationPathSegmentLineC0>(seg),
                    "line_mode=lines detail paths must only contain line segments");
}

void rejects_regular_12gon_and_recovers_fine_large_arc()
{
    // 1. Intentional regular 12-gon (R = 50 mm, 30 deg chords, 1.704 mm chord bulge) MUST stay
    // lines.
    std::vector<Line> dodecagon;
    constexpr int kSides = 12;
    constexpr double kPolyR = 50.0;
    for (int i = 0; i < kSides; ++i)
    {
        const double a0 = (2.0 * kPi * i) / kSides;
        const double a1 = (2.0 * kPi * ((i + 1) % kSides)) / kSides;
        dodecagon.push_back(make_line(kPolyR * std::cos(a0), kPolyR * std::sin(a0),
                                      kPolyR * std::cos(a1), kPolyR * std::sin(a1)));
    }
    const auto poly_paths = optimize_lines_to_paths(dodecagon, CurveFitOptions{true, false, 0.005});
    require(poly_paths.size() == 1, "12-gon should chain into 1 closed path");
    require(count_arcs(poly_paths) == 0,
            "intentional regular 12-gon with 1.7 mm sagitta must not be curved into arcs");

    // 2. Finely tessellated large-radius arc (R = 25 mm, 2 deg chords over 90 deg = 45 chords):
    // 4 chords = 8 deg < 15 deg min sweep, so lookahead must NOT abort prematurely.
    std::vector<Line> fine_arc;
    constexpr int kFineSegs = 45;
    constexpr double kFineR = 25.0;
    for (int i = 0; i < kFineSegs; ++i)
    {
        const double a0 = (0.5 * kPi * i) / kFineSegs;
        const double a1 = (0.5 * kPi * (i + 1)) / kFineSegs;
        fine_arc.push_back(make_line(kFineR * std::cos(a0), kFineR * std::sin(a0),
                                     kFineR * std::cos(a1), kFineR * std::sin(a1)));
    }
    const auto fine_paths = optimize_lines_to_paths(fine_arc, CurveFitOptions{true, false, 0.005});
    require(fine_paths.size() == 1, "fine 90-deg arc should chain into 1 path");
    require(count_arcs(fine_paths) == 1 && count_lines(fine_paths) == 0,
            "finely tessellated R=25 mm 90-deg arc must fit into 1 circular arc with 0 lines");
    const auto* fitted =
        std::get_if<IllustrationPathSegmentCircularArcByRadiusC0>(&fine_paths[0].segs[0]);
    require(fitted != nullptr && std::abs(fitted->radius - kFineR) < 0.01,
            "fitted fine arc radius should match 25.0 mm");
}

void fits_oblique_ellipse_with_cubic_beziers_only_in_curves_mode()
{
    // Highly eccentric projected ellipse (a = 6 mm, b = 1.5 mm, 64 segments) cannot fit cleanly
    // into pure circular arcs at 5 um, so curves mode should fit G1 cubic Beziers while lines
    // and arcs modes never emit Beziers.
    std::vector<Line> ellipse;
    constexpr int kSegs = 64;
    constexpr double kA = 6.0;
    constexpr double kB = 1.5;
    for (int i = 0; i < kSegs; ++i)
    {
        const double t0 = (2.0 * kPi * i) / kSegs;
        const double t1 = (2.0 * kPi * ((i + 1) % kSegs)) / kSegs;
        ellipse.push_back(
            make_line(kA * std::cos(t0), kB * std::sin(t0), kA * std::cos(t1), kB * std::sin(t1)));
    }

    const auto lines_paths = optimize_lines_to_paths(ellipse, CurveFitOptions{false, false, 0.005});
    require(count_arcs(lines_paths) == 0 && count_beziers(lines_paths) == 0,
            "lines mode must emit zero arcs and zero beziers");

    const auto arcs_paths = optimize_lines_to_paths(ellipse, CurveFitOptions{true, false, 0.005});
    require(count_beziers(arcs_paths) == 0, "arcs mode must never emit beziers");

    const auto curves_paths = optimize_lines_to_paths(ellipse, CurveFitOptions{true, true, 0.005});
    require(curves_paths.size() == 1, "ellipse should chain into 1 closed path");
    require(count_beziers(curves_paths) >= 2,
            "curves mode should fit cubic Beziers on non-circular eccentric ellipse");
    require(curves_paths[0].segs.size() < kSegs / 2,
            "curves mode should strongly compress the 64-segment ellipse");

    const std::string svg_d = svg_path_from_curve_path(
        curves_paths[0], [](Vec2 p) -> Vec2 { return {p[0] * 100.0, -p[1] * 100.0}; }, 100.0);
    require(svg_d.find('C') != std::string::npos,
            "SVG path emitter must emit native cubic C commands for bezier segments");
}

} // namespace

int main()
{
    try
    {
        fits_tessellated_circle_into_minor_arcs();
        preserves_sharp_rectangle_and_collapses_collinear();
        preserves_rounded_rectangle_straights_and_fillets();
        preserves_s_curve_inflection_without_blending();
        rejects_regular_12gon_and_recovers_fine_large_arc();
        fits_oblique_ellipse_with_cubic_beziers_only_in_curves_mode();
        nests_even_odd_rings_into_outer_and_holes();
        analytic_cylinder_c0_operations_emit_arcs_and_respect_lines_opt_out();
        real_step_model_c0_shrinks_linework_and_fits_arcs();
        std::cout << "PASS: geometer_illustration_c0_operation_test\n";
        return 0;
    }
    catch (const std::exception& error)
    {
        std::cerr << "FAIL: " << error.what() << "\n";
        return 1;
    }
}
