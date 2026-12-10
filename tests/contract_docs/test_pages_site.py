from __future__ import annotations

import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[2]
BUILDER = ROOT / "scripts" / "build-pages-site.mjs"
RAW_FORBIDDEN_SUFFIXES = frozenset(
    {".md", ".cpp", ".rs", ".py", ".ts", ".mjs", ".toml", ".tsp", ".yml"}
)
HYGIENE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("private Windows path (drive:/eli)", re.compile(r"[A-Za-z]:[\\/]+eli", re.IGNORECASE)),
    ("private user home path (Users/)", re.compile(r"\bUsers[\\/]")),
    ("private Linux home path (/home/<user>)", re.compile(r"/home/[a-z0-9._-]+", re.IGNORECASE)),
    ("private workspace identifier (wn-hw)", re.compile(r"\bwn-hw\b", re.IGNORECASE)),
    ("internal corpus variable (WN_TEST_CORPUS)", re.compile(r"WN_TEST_CORPUS")),
)
BANNED_PUBLIC_PHRASES: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("pilot_candidate", re.compile(r"\bpilot_candidate\b", re.IGNORECASE)),
    ("pilot candidate", re.compile(r"\bpilot candidate\b", re.IGNORECASE)),
    ("promotion manifest", re.compile(r"\bpromotion manifest\b", re.IGNORECASE)),
    ("Berkeley Mono", re.compile(r"Berkeley Mono", re.IGNORECASE)),
    ("Focused Checks", re.compile(r"Focused Checks", re.IGNORECASE)),
    ("fail-closed", re.compile(r"\bfail-closed\b", re.IGNORECASE)),
    ("fail closed", re.compile(r"\bfail closed\b", re.IGNORECASE)),
    ("load-bearing", re.compile(r"\bload-bearing\b", re.IGNORECASE)),
    (
        "unified Wavenumber dark theme",
        re.compile(r"unified Wavenumber dark theme", re.IGNORECASE),
    ),
    ("sibling appz", re.compile(r"\bsibling\s+appz\b|\bappz\b", re.IGNORECASE)),
    ("ALX teal / ALX", re.compile(r"\bALX\b")),
    ("governed", re.compile(r"\bgoverned\b", re.IGNORECASE)),
    ("data_models", re.compile(r"\bdata_models\b", re.IGNORECASE)),
    ("internal dev", re.compile(r"\binternal dev\b", re.IGNORECASE)),
    ("internal board/project name (MATZ)", re.compile(r"\bMATZ\b")),
    ("internal board name (RT PWR4)", re.compile(r"\bRT\s+PWR4\b", re.IGNORECASE)),
    ("internal board name (Yoshi)", re.compile(r"\bYoshi\b", re.IGNORECASE)),
    ("internal app name (Alexandria)", re.compile(r"\bAlexandria\b", re.IGNORECASE)),
    ("internal board name (Loz Old Man)", re.compile(r"\bLoz\s+Old\s+Man\b", re.IGNORECASE)),
    ("internal board name (PiMX8)", re.compile(r"\bPiMX8\b", re.IGNORECASE)),
    ("internal board name (Super C1)", re.compile(r"\bSuper\s+C1\b", re.IGNORECASE)),
    ("internal board name (FRDM)", re.compile(r"\bFRDM\b")),
    ("internal pipeline name (ACR Toon)", re.compile(r"\bACR\s+Toon\b", re.IGNORECASE)),
)


class _ReferenceExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.references: list[tuple[str, str]] = []
        self.ids: set[str] = set()

    def handle_starttag(
        self,
        tag: str,
        attrs: list[tuple[str, str | None]],
    ) -> None:
        del tag
        for name, value in attrs:
            if not value:
                continue
            if name in {"href", "src"}:
                self.references.append((name, value))
            elif name == "id":
                self.ids.add(value)


def _parse_html(path: Path) -> _ReferenceExtractor:
    parser = _ReferenceExtractor()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def _is_contained(root: Path, candidate: Path) -> bool:
    try:
        candidate.relative_to(root)
    except ValueError:
        return False
    return True


def _assert_landing_and_reference_pages(site_root: Path) -> None:
    landing_html = (site_root / "index.html").read_text(encoding="utf-8")
    for snippet in (
        'id="demos"',
        "HLR Lab",
        "STEP Illustration Lab",
        "Planar Ring Solver",
        "STEP Solids &amp; Fast Vector HLR",
        "Technical Illustration, Clipping &amp; Curve Fitting",
        "2D Planar Booleans, Offsetting &amp; Triangulation",
        "CLI, Persistent IPC, Python, Rust &amp; WebAssembly",
        "editorial-row--flip",
        "algorithms/index.html",
        "releases/index.html",
        "cli.html",
        "wasm.html",
        "build.html",
    ):
        assert snippet in landing_html, snippet

    cli_html = (site_root / "cli.html").read_text(encoding="utf-8").replace("<wbr>", "")
    for snippet in (
        "pip install wn-geometer",
        "model-bounds",
        "model-to-glb",
        "model-project-hlr",
        "model-project-svg",
        "mesh-project-hlr",
        "planar-step",
        "init-request",
        "planar-batch-solve",
        "serve --stdio",
        "--line-mode",
        "--arc-tolerance",
        "--return-rings",
        "geometry.model_bounds.a0",
        "geometry.model_hlr_projection.c0",
        "ModelBoundsRequest::step(step_bytes)",
    ):
        assert snippet in cli_html, ("cli.html", snippet)

    wasm_html = (site_root / "wasm.html").read_text(encoding="utf-8").replace("<wbr>", "")
    for snippet in (
        "createGeometerModule",
        "createGeometerPlanarModule",
        "@wavenumber/geometer/wasm",
        "@wavenumber/geometer/worker",
        "@wavenumber/geometer/worker-host",
        "startGeometerWorkerHost(createGeometerModule, self)",
        "client.execute(operationId, requestJson, attachments)",
        "client.capabilities",
        "_geometer_operation_execute",
        "_geometer_planar_batch_solve",
        "HLR Lab",
        "STEP Illustration Lab",
        "Planar Ring Solver",
    ):
        assert snippet in wasm_html, ("wasm.html", snippet)

    build_html = (site_root / "build.html").read_text(encoding="utf-8")
    for snippet in (
        "Quick-Start Build Matrix",
        "cmake --preset default",
        "scripts/build_wasm.py",
        "HLR Lab",
        "STEP Illustration Lab",
        "Planar Ring Solver",
    ):
        assert snippet in build_html, ("build.html", snippet)

    license_html = (site_root / "sources" / "LICENSE.html").read_text(encoding="utf-8")
    assert "Open-Source License" in license_html
    assert 'href="../index.html" aria-current="page"' not in license_html


def _assert_release_pages(site_root: Path) -> None:
    releases_index = site_root / "releases" / "index.html"
    assert releases_index.is_file()
    index_html = releases_index.read_text(encoding="utf-8")
    for snippet in (
        "Release Notes",
        "badge-latest",
        "Latest",
        "badge-breaking",
        "Breaking",
        "badge-deprecated",
        "Deprecations",
        "badge-yanked",
        "Yanked",
        "badge-release",
        "2026.12.4",
        "2026.11.22",
        "2026.6.9",
        "v0.1.0",
    ):
        assert snippet in index_html, ("releases/index.html", snippet)

    release_md_files = sorted((ROOT / "docs" / "releases").glob("20*.md"))
    assert len(release_md_files) >= 20
    for md_path in release_md_files:
        detail_path = site_root / "releases" / f"{md_path.stem}.html"
        assert detail_path.is_file(), f"Missing rendered release page for {md_path.name}"
        detail_html = detail_path.read_text(encoding="utf-8")
        assert "**" not in detail_html, f"Raw ** markdown leaked in {detail_path.name}"
        assert "[<code>" not in detail_html, f"Raw [<code> markdown link leaked in {detail_path.name}"

    rel_1209 = (site_root / "releases" / "2026-12-09.html").read_text(encoding="utf-8").replace("<wbr>", "")
    for snippet in (
        "badge-latest",
        "step-assembly",
        "glb-assembly",
        "geometer-micro-step",
        "2026.12.9",
    ):
        assert snippet in rel_1209, ("releases/2026-12-09.html", snippet)

    rel_1204 = (site_root / "releases" / "2026-12-04.html").read_text(encoding="utf-8").replace("<wbr>", "")
    for snippet in (
        "badge-deprecated",
        "Deprecations",
        "model_illustration_c0",
        "geometer.codecs",
        "2026.12.4",
    ):
        assert snippet in rel_1204, ("releases/2026-12-04.html", snippet)

    rel_1122 = (site_root / "releases" / "2026-11-22.html").read_text(encoding="utf-8")
    assert "badge-breaking" in rel_1122

    rel_1203 = (site_root / "releases" / "2026-12-03.html").read_text(encoding="utf-8")
    assert "badge-yanked" in rel_1203
    assert 'href="2026-12-04.html"' in rel_1203

    rel_0911 = (site_root / "releases" / "2026-09-11.html").read_text(encoding="utf-8")
    assert 'href="../algorithms/toon-illustration.html"' in rel_0911


def _assert_algorithm_pages(site_root: Path) -> None:
    algo_checks = {
        "algorithms/index.html": ("Interactive 3D", "geometer-algo-viz.js", "mesh-shadow-outline.html"),
        "algorithms/mesh-shadow-outline.html": (
            "fast_mesh_shadow_outline.cpp",
            "patch_paths",
            "charge_union_pairs",
            "Clipper2",
        ),
        "algorithms/fast-hlr.html": (
            "weld_indexed_vertices",
            "edge_is_silhouette",
            "clip_segment_to_triangle",
            "hidden_subinterval",
            "coplanar_continuation_interval",
            "reconstruct_collinear_fragments",
        ),
        "algorithms/toon-illustration.html": (
            "prepare_illustration_fragment",
            "cull_hidden_triangles",
            "Kosaraju",
            "srgb_to_linear",
            "mobility_intervals",
            "layer_coplanar_materials",
            "ref-list",
        ),
        "algorithms/curve-fitting.html": (
            "illustration_curves.cpp",
            "collapse_collinear",
            "test_arc_span",
            "solve_schneider_cubic",
            "data-geometer-curve-lab",
            "ref-list",
        ),
        "algorithms/planar-geometry.html": (
            "planar_contours.cpp",
            "planar_solve.cpp",
            "planar_triangulate.cpp",
            "data-geometer-planar-lab",
            "ref-list",
            'href="../cli.html"',
        ),
    }
    for rel, snippets in algo_checks.items():
        page_path = site_root / rel
        assert page_path.is_file(), rel
        page_text = page_path.read_text(encoding="utf-8")
        for snippet in snippets:
            assert snippet in page_text, (rel, snippet)

    viz_js_text = (site_root / "algorithms" / "geometer-algo-viz.js").read_text(encoding="utf-8")
    assert "http://" not in viz_js_text and "https://" not in viz_js_text
    assert "Clip B0:" not in viz_js_text
    demo_models_text = (site_root / "algorithms" / "geometer-demo-models.js").read_text(
        encoding="utf-8"
    )
    for model_key in ('"ftsh"', '"cap"', '"msop8"', '"sot23"'):
        assert model_key in demo_models_text
    assert "http://" not in demo_models_text and "https://" not in demo_models_text


def _assert_css_and_removed_reference_dump(site_root: Path) -> None:
    assert not (site_root / "reference").exists()
    assert not (site_root / "reference" / "index.html").exists()
    assert not (site_root / "reference" / "coverage.html").exists()
    assert not (site_root / "reference-dark.css").exists()

    css_path = site_root / "pages.css"
    assert css_path.is_file()
    css_text = css_path.read_text(encoding="utf-8")
    assert 'font-family: "Cousine"' in css_text
    assert "Berkeley Mono" not in css_text
    assert "http://" not in css_text and "https://" not in css_text
    for url in re.findall(r'url\(["\']?([^"\')]+)', css_text):
        asset = (css_path.parent / url).resolve()
        assert _is_contained(site_root, asset), url
        assert asset.is_file(), url
    assert (site_root / "assets" / "fonts" / "Cousine" / "OFL.txt").is_file()
    assert (site_root / "assets" / "wn-background.jpg").is_file()
    assert (site_root / "assets" / "logo.svg").is_file()
    assert (site_root / "assets" / "watermark.svg").is_file()
    assert (site_root / "sources" / "LICENSE.html").is_file()


def _assert_html_page_hygiene(path: Path, text: str) -> None:
    assert "pages.css" in text, f"Missing pages.css in {path}"
    assert 'rel="icon"' in text, f"Missing favicon link in {path}"
    assert 'id="top_nav"' in text, f"Missing top header in {path}"
    assert 'id="bottom_nav"' in text, f"Missing footer in {path}"
    assert 'class="wn-watermark"' in text, f"Missing watermark in {path}"
    assert re.search(r"\b(?:href|src)=[\"']file:", text, re.IGNORECASE) is None, path
    assert re.search(r"<[^>]*<wbr>", text) is None, f"Corrupted <wbr> inside HTML tag in {path}"
    assert re.search(r"\d\.<wbr>\d", text) is None, f"Decimal number split by <wbr> in {path}"
    for label, pattern in HYGIENE_PATTERNS:
        assert pattern.search(text) is None, f"{path}: {label}"
    for label, pattern in BANNED_PUBLIC_PHRASES:
        assert pattern.search(text) is None, f"{path}: banned public jargon ({label})"


def _assert_html_references(
    site_root: Path,
    path: Path,
    parsed: _ReferenceExtractor,
    parsed_cache: dict[Path, _ReferenceExtractor],
) -> None:
    for attr, ref in parsed.references:
        split = urlsplit(ref)
        if split.scheme or split.netloc:
            assert attr == "href", (path, ref)
            assert split.scheme in {"http", "https", "mailto", "data"}, (path, ref)
            continue

        assert not split.path.startswith("/"), f"Root-relative link in {path}: {ref}"
        target = (path.parent / unquote(split.path)).resolve() if split.path else path
        assert _is_contained(site_root, target), f"Escaping link in {path}: {ref}"
        assert target.is_file(), f"Broken local link in {path}: {ref}"
        if attr == "href" and split.path:
            assert target.suffix.lower() not in RAW_FORBIDDEN_SUFFIXES, (
                f"Link targets unstyled raw file in {path}: {ref}"
            )

        if split.fragment and target.suffix == ".html":
            fragment = unquote(split.fragment)
            assert fragment in parsed_cache[target].ids, (
                f"Broken anchor #{fragment} in {path}: {ref}"
            )


def _assert_all_html_links_and_hygiene(site_root: Path) -> None:
    html_files = sorted(
        p for p in site_root.rglob("*.html") if "demos" not in p.relative_to(site_root).parts
    )
    release_md_count = len(list((ROOT / "docs" / "releases").glob("20*.md")))
    expected_html_count = 12 + release_md_count
    assert len(html_files) == expected_html_count, [
        str(p.relative_to(site_root)) for p in html_files
    ]
    parsed_cache = {path: _parse_html(path) for path in html_files}

    for path, parsed in parsed_cache.items():
        text = path.read_text(encoding="utf-8")
        _assert_html_page_hygiene(path, text)
        _assert_html_references(site_root, path, parsed, parsed_cache)

    binary_suffixes = {".ttf", ".woff2", ".svg", ".png", ".jpg", ".webp", ".ico"}
    for file_path in sorted(p for p in site_root.rglob("*") if p.is_file()):
        if (
            "demos" in file_path.relative_to(site_root).parts
            or file_path.suffix.lower() in binary_suffixes
            or file_path.suffix.lower() == ".html"
        ):
            continue
        text = file_path.read_text(encoding="utf-8")
        for label, pattern in HYGIENE_PATTERNS:
            assert pattern.search(text) is None, f"{file_path}: {label}"


def test_pages_site_builds_clean_public_site(tmp_path: Path) -> None:
    site_root = (tmp_path / "_site").resolve()
    subprocess.run(
        ["node", str(BUILDER), "--out", str(site_root), "--check"],
        cwd=ROOT,
        check=True,
    )

    assert (site_root / ".nojekyll").is_file()
    assert (site_root / "favicon.ico").is_file()
    assert (site_root / "favicon.ico").stat().st_size > 0
    _assert_landing_and_reference_pages(site_root)
    _assert_release_pages(site_root)
    _assert_algorithm_pages(site_root)
    _assert_css_and_removed_reference_dump(site_root)
    _assert_all_html_links_and_hygiene(site_root)


def test_pages_site_with_wasm_demos_stages_live_apps(tmp_path: Path) -> None:
    site_root = (tmp_path / "_site_demos").resolve()
    subprocess.run(
        ["node", str(BUILDER), "--out", str(site_root), "--with-wasm-demos", "--check"],
        cwd=ROOT,
        check=True,
    )

    build_html = (site_root / "build.html").read_text(encoding="utf-8")
    landing_html = (site_root / "index.html").read_text(encoding="utf-8")
    wasm_html = (site_root / "wasm.html").read_text(encoding="utf-8")
    for demo_rel in (
        "demos/hlr/index.html",
        "demos/illustration/index.html",
        "demos/planar_ring_solver_demo.html",
    ):
        demo_path = site_root / demo_rel
        assert demo_path.is_file(), demo_rel
        assert demo_path.stat().st_size > 0, demo_rel
        assert f'href="{demo_rel}"' in build_html, (demo_rel, "missing live launch link in build.html")
        assert f'href="{demo_rel}"' in landing_html, (
            demo_rel,
            "missing live launch link in index.html",
        )
        assert f'href="{demo_rel}"' in wasm_html, (demo_rel, "missing live launch link in wasm.html")
    assert 'href="../demos/hlr/index.html"' in (site_root / "algorithms" / "fast-hlr.html").read_text(
        encoding="utf-8"
    )
    assert 'href="../demos/illustration/index.html"' in (
        site_root / "algorithms" / "toon-illustration.html"
    ).read_text(encoding="utf-8")
    assert 'href="../demos/planar_ring_solver_demo.html"' in (
        site_root / "algorithms" / "planar-geometry.html"
    ).read_text(encoding="utf-8")
