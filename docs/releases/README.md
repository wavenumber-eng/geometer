# Geometer Release Notes

Release history is maintained in [`CHANGELOG.md`](../../CHANGELOG.md) and as
per-release notes under `docs/releases/`. Each file is also published to the
public [Releases](https://wavenumber-eng.github.io/geometer/releases/) page on
GitHub Pages.

## Release Archive

- [2026-12-09](2026-12-09.md) (`2026.12.9` — Native STEP/GLB assembly composers, Draco/PNG texture rasterizer, Micro-STEP writers)
- [2026-12-04](2026-12-04.md) (`2026.12.4` — Complete `C0` client exports, deprecations, unified WASM demos, public Releases docs)
- [2026-12-03](2026-12-03.md) (`2026.12.3` — Yanked; superseded by `2026.12.4`)
- [2026-11-22](2026-11-22.md) (`2026.11.22` — Breaking `20261122` ABI, Fast HLR default, Rust worker pool)
- [2026-09-19](2026-09-19.md) (`2026.9.19` — 3D half-space clipping `B0` illustration family)
- [2026-09-18](2026-09-18.md) (`2026.9.18` — Static native C ABI SDK and unified dispatcher)
- [2026-09-13](2026-09-13.md) (`2026.9.13` — One-pass model illustration and analytic 2.5D sources)
- [2026-09-12](2026-09-12.md) (`2026.9.12` — Expanded IPC envelope and attachment limits)
- [2026-09-11](2026-09-11.md) (`2026.9.11` — Renderer-neutral illustration geometry and Fast HLR speedups)
- [2026-09-10](2026-09-10.md) (`2026.9.10` — Partial STEP tessellation recovery by default)
- [2026-09-07](2026-09-07.md) (`2026.9.7` — `GeometerClient::from_process` and bounded process cleanup)
- [2026-09-06](2026-09-06.md) (`2026.9.6` — Native STEP tessellation and headless mesh illustration)
- [2026-09-04](2026-09-04.md) (`2026.9.4` — Fast Vector HLR and Fast Mesh Shadow outlines)
- [2026-08-21](2026-08-21.md) (`2026.8.21` — Endpoint/radius circular arcs and browser build attestations)
- [2026-08-18](2026-08-18.md) (`2026.8.18`, `2026.8.18.1` — OCCT `V8_0_1` and analytic planar candidate)
- [2026-06-23](2026-06-23.md) (`2026.6.23` — Ubuntu 22.04 / GLIBC 2.35 Linux wheel compatibility)
- [2026-06-10](2026-06-10.md) (`2026.6.10` — OCCT `V8_0_0` and dependency cache support)
- [2026-06-09](2026-06-09.md) (`2026.6.9` — Breaking `geometry.projection.b0` schema and mesh-shadow outlines)
- [2026-06-04](2026-06-04.md) (`2026.6.4` — macOS 11.0 deployment target and static analysis signoff)
- [2026-05-25](2026-05-25.md) (`2026.5.25` — macOS ARM64 wheels and `geometer` console entry point)
- [2026-05-24](2026-05-24.md) (`2026.5.24`, `2026.5.24.2` — Linux x64 wheels and `planar-step` extrusion)
- [2026-05-23](2026-05-23.md) (`2026.5.23` — Breaking CalVer adoption and first `wn-geometer` PyPI wheel)
- [2026-05-16](2026-05-16.md) (`2026.5.16` — Breaking C++ option rename and ~4× HLR projection speedup)
- [2026-05-12](2026-05-12.md) (`v0.1.0` – `v0.1.3` — Initial C++17 STEP, HLR, planar, and WASM releases)

## Release Notes Authoring Guidelines

Every public release requires synchronized notes across three places before
cutting a release candidate (enforced by `scripts/ci_release_metadata.py check-notes`
and L99 release signoff):

1. **Per-release file (`docs/releases/<YYYY-MM-DD>.md`):** Keep the exact
   `YYYY-MM-DD.md` filename matching the UTC release date and include the exact
   version token `` `<version>` `` (for example, `` `2026.12.4` ``).
2. **Structured sections:** Use only the applicable standard headings so the
   public Releases page renders accurate summary badges (the newest non-yanked
   release automatically receives the **Latest** badge):
   - `### Breaking Changes` (or `## Breaking Changes`) — triggers the **Breaking** badge.
   - `### Deprecations` (or `## Deprecations`) — triggers the **Deprecations** badge and should include a migration table or replacement mapping.
   - `### Added` / `### Changed` / `### Fixed` — concise, user-facing highlights.
   - If a release is later yanked on PyPI, place a `> **Yanked ...**` callout at the top — triggers the **Yanked** badge.
3. **Public prose hygiene:** Write for external Geometer users (Python, Rust,
   TypeScript, C++, and CLI callers). Avoid internal repository names,
   private paths, or internal process jargon.
4. **Update `CHANGELOG.md` and `docs/releases/README.md`:** Add the matching
   `## [<version>] - <YYYY-MM-DD>` entry at the top of `CHANGELOG.md` and add
   the new file to the Release Archive list above.
