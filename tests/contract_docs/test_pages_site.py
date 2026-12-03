from __future__ import annotations

import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[2]
BUILDER = ROOT / "scripts" / "build-pages-site.mjs"
CATALOG_PATH = (
    ROOT / "contracts" / "geometer" / "generated" / "wn_geometer_contract_catalog.a0.json"
)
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


def _assert_algorithm_pages(site_root: Path) -> None:
    landing_path = site_root / "index.html"
    assert landing_path.is_file()
    landing_html = landing_path.read_text(encoding="utf-8")
    for expected_snippet in (
        "STEP Solid",
        "Fast Vector HLR",
        "Analytic 2.5D",
        "Planar Clipper2",
        "TypeSpec Operation Transport",
        "data_models",
        "geom",
        "algorithms/index.html",
    ):
        assert expected_snippet in landing_html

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
        ),
    }
    for rel, snippets in algo_checks.items():
        page_path = site_root / rel
        assert page_path.is_file(), rel
        page_text = page_path.read_text(encoding="utf-8")
        for snippet in snippets:
            assert snippet in page_text, (rel, snippet)
    viz_js_path = site_root / "algorithms" / "geometer-algo-viz.js"
    assert viz_js_path.is_file()
    viz_js_text = viz_js_path.read_text(encoding="utf-8")
    assert "http://" not in viz_js_text and "https://" not in viz_js_text
    demo_models_path = site_root / "algorithms" / "geometer-demo-models.js"
    assert demo_models_path.is_file()
    demo_models_text = demo_models_path.read_text(encoding="utf-8")
    for model_key in ('"ftsh"', '"cap"', '"msop8"', '"sot23"'):
        assert model_key in demo_models_text
    assert "http://" not in demo_models_text and "https://" not in demo_models_text
    assert (site_root / "assets" / "wn-background.jpg").is_file()
    assert (site_root / "assets" / "logo.svg").is_file()
    assert (site_root / "assets" / "watermark.svg").is_file()


def _assert_build_and_guide_pages(site_root: Path) -> None:
    build_page = site_root / "build.html"
    assert build_page.is_file()
    build_html = build_page.read_text(encoding="utf-8")
    for expected in (
        "Quick-Start Build Matrix",
        "cmake --preset default",
        "HLR Lab",
        "STEP Illustration Lab",
        "Planar Ring Solver",
        "guides/docs/build.html",
        "guides/docs/setup.html",
        "guides/docs/architecture.html",
        "guides/docs/test-strategy.html",
    ):
        assert expected in build_html, expected
    for rel in (
        "guides/docs/build.html",
        "guides/docs/setup.html",
        "guides/docs/architecture.html",
        "guides/docs/test-strategy.html",
        "guides/docs/research/operation-transport-performance.html",
        "sources/LICENSE.html",
        "sources/scripts/benchmark_operation_transport.py.html",
    ):
        assert (site_root / rel).is_file(), rel
    transport_perf_html = (
        site_root / "guides" / "docs" / "research" / "operation-transport-performance.html"
    ).read_text(encoding="utf-8")
    assert "benchmark_operation_transport.py.html" in transport_perf_html


def _assert_catalog_and_css(site_root: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    coverage_html = (site_root / "reference" / "coverage.html").read_text(encoding="utf-8")
    assert '<div class="table-wrap">' in coverage_html
    assert "<wbr>" in coverage_html

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    site_manifest = json.loads(
        (site_root / "reference" / "site-manifest.a0.json").read_text(encoding="utf-8")
    )
    assert (site_root / "reference" / "index.html").is_file()
    assert (site_root / "reference" / "guides.html").is_file()
    assert (site_root / "reference" / "coverage.html").is_file()
    assert set(site_manifest["contracts"]) == {
        root["contract_identity"] for root in catalog["roots"]
    }
    assert set(site_manifest["operations"]) == {
        operation["identity"] for operation in catalog["operations"]
    }
    for rel in (
        *site_manifest["contracts"].values(),
        *site_manifest["operations"].values(),
        *site_manifest["guides"],
    ):
        assert (site_root / "reference" / rel).is_file(), rel

    for css_name in ("styles.css", "pages.css", "reference-dark.css"):
        css_path = site_root / css_name
        assert css_path.is_file()
        css_text = css_path.read_text(encoding="utf-8")
        if css_name != "reference-dark.css":
            assert 'font-family: "Cousine"' in css_text
        assert "Berkeley Mono" not in css_text
        assert "http://" not in css_text and "https://" not in css_text
        for url in re.findall(r'url\(["\']?([^"\')]+)', css_text):
            asset = (css_path.parent / url).resolve()
            assert _is_contained(site_root, asset), (css_name, url)
            assert asset.is_file(), (css_name, url)
    assert (site_root / "assets" / "fonts" / "Cousine" / "OFL.txt").is_file()
    return catalog, site_manifest


def _assert_html_page_hygiene(site_root: Path, path: Path, text: str) -> None:
    assert "pages.css" in text or "reference-dark.css" in text, (
        f"Missing unified Wavenumber dark stylesheet in {path}"
    )
    assert 'id="top_nav"' in text, f"Missing Wavenumber frosted top header in {path}"
    assert 'id="bottom_nav"' in text, f"Missing Wavenumber frosted bottom footer in {path}"
    assert 'class="wn-watermark"' in text, f"Missing Wavenumber watermark in {path}"
    assert re.search(r"\b(?:href|src)=[\"']file:", text, re.IGNORECASE) is None, path
    assert re.search(r"<[^>]*<wbr>", text) is None, f"Corrupted <wbr> inside HTML tag in {path}"
    assert re.search(r"\d\.<wbr>\d", text) is None, f"Decimal number split by <wbr> in {path}"
    if "guides" in path.relative_to(site_root).parts:
        prose = re.sub(r"<pre\b[^>]*>.*?</pre>", "", text, flags=re.DOTALL | re.IGNORECASE)
        prose = re.sub(r"<code\b[^>]*>.*?</code>", "", prose, flags=re.DOTALL | re.IGNORECASE)
        prose = re.sub(r"<[^>]+>", " ", prose)
        assert "**" not in prose, f"Leaked raw bold Markdown (**) in {path}"
        assert re.search(r"\[[^\]]+\]\([^)]+\)", prose) is None, (
            f"Leaked raw Markdown link in {path}"
        )
        assert re.search(r"(?:^|\n)\s*\+\+\+\s*(?:\n|$)", prose) is None, (
            f"Leaked raw frontmatter fence (+++) in {path}"
        )
    for label, pattern in HYGIENE_PATTERNS:
        assert pattern.search(text) is None, f"{path}: {label}"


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


def _assert_html_links_and_hygiene(
    site_root: Path,
    catalog: dict[str, Any],
    site_manifest: dict[str, Any],
) -> None:
    html_files = sorted(
        p for p in site_root.rglob("*.html") if "demos" not in p.relative_to(site_root).parts
    )
    assert len(html_files) >= len(site_manifest["guides"]) + len(catalog["roots"])
    parsed_cache = {path: _parse_html(path) for path in html_files}

    for path, parsed in parsed_cache.items():
        text = path.read_text(encoding="utf-8")
        _assert_html_page_hygiene(site_root, path, text)
        _assert_html_references(site_root, path, parsed, parsed_cache)

    binary_suffixes = {".ttf", ".woff2", ".svg", ".png", ".jpg", ".webp"}
    for file_path in sorted(p for p in site_root.rglob("*") if p.is_file()):
        if file_path.suffix.lower() in binary_suffixes or file_path.suffix.lower() == ".html":
            continue
        text = file_path.read_text(encoding="utf-8")
        for label, pattern in HYGIENE_PATTERNS:
            assert pattern.search(text) is None, f"{file_path}: {label}"


def test_pages_site_builds_self_contained_with_zero_escaping_or_broken_links(
    tmp_path: Path,
) -> None:
    site_root = (tmp_path / "_site").resolve()
    subprocess.run(
        ["node", str(BUILDER), "--out", str(site_root), "--check"],
        cwd=ROOT,
        check=True,
    )

    assert (site_root / ".nojekyll").is_file()
    _assert_algorithm_pages(site_root)
    _assert_build_and_guide_pages(site_root)
    catalog, site_manifest = _assert_catalog_and_css(site_root)
    _assert_html_links_and_hygiene(site_root, catalog, site_manifest)


def test_pages_site_with_wasm_demos_stages_live_apps(tmp_path: Path) -> None:
    site_root = (tmp_path / "_site_demos").resolve()
    subprocess.run(
        ["node", str(BUILDER), "--out", str(site_root), "--with-wasm-demos", "--check"],
        cwd=ROOT,
        check=True,
    )

    build_html = (site_root / "build.html").read_text(encoding="utf-8")
    landing_html = (site_root / "index.html").read_text(encoding="utf-8")
    for demo_rel in (
        "demos/hlr/index.html",
        "demos/illustration/index.html",
        "demos/planar_ring_solver_demo.html",
    ):
        demo_path = site_root / demo_rel
        assert demo_path.is_file(), demo_rel
        assert demo_path.stat().st_size > 0, demo_rel
        assert f'href="{demo_rel}"' in build_html, (demo_rel, "missing live launch link in build.html")
        assert f'href="{demo_rel}"' in landing_html, (demo_rel, "missing live launch link in index.html")
    assert 'href="../demos/hlr/index.html"' in (site_root / "algorithms" / "fast-hlr.html").read_text(encoding="utf-8")
    assert 'href="../demos/illustration/index.html"' in (site_root / "algorithms" / "toon-illustration.html").read_text(encoding="utf-8")
    assert 'href="../demos/planar_ring_solver_demo.html"' in (site_root / "algorithms" / "planar-geometry.html").read_text(encoding="utf-8")
