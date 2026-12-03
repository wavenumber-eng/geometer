# Geometer Agent Guide

Geometer is a focused C++17 geometry library and CLI built on OpenCASCADE
Technology (OCCT). It provides generic CAD/kernel operations for STEP conversion,
hidden-line projection, planar contouring, mesh illustration, browser WASM
workflows, and executable-backed Rust/Python tooling.

For build setup, dependency policy, tests, and troubleshooting, read
[docs/developer/README.md](docs/developer/README.md). Treat that file as the
canonical developer build guide.

For the current C++, C ABI, Python, WASM, CLI, JSON, and binary format surface,
start at [docs/design/README.md](docs/design/README.md).

## Working Rules

- Keep `geometer` generic. Do not add Altium-specific, board-specific, or
  visualizer-specific policy to the core library.
- Keep implementation modules small and responsibility-focused. Do not grow a
  catch-all `geometer.cpp`.
- Prefer direct C++ value APIs in `src/cpp/lib/`, with stable C ABI wrappers for
  WASM and possible future non-C++ bindings. The public Python package currently
  uses the executable-backed CLI path.
- `.deps/` is generated local dependency state and must not be committed.
- OCCT may be restored from the optional Wavenumber R2 binary dependency cache,
  but it still lands under `.deps/` and remains generated state. Do not commit
  OCCT archives, `.deps/`, `.env`, or R2 credentials.
- `dist/` contains distributable outputs by current project policy. Prefer
  grouped paths (`dist/native/<platform>/`, `dist/wasm/<target>/`) for all
  consumers. Do not recreate root-level `dist/geometer*` artifacts.
- Plans are temporary working notes only. Do not persist completed plans in the
  repo; once work ships, the docs of record are updated code, ADRs,
  requirements, and design docs.
- Versioned releases use ADR 006 date versions: release tags use
  `vYYYY-MM-DD`, CMake/PyPI use `YYYY.M.D`, and the C ABI generation uses
  `YYYYMMDD`.
- GitHub workflow edits must use Node 24-capable action majors where available
  (for example `actions/cache@v5`, `actions/setup-node@v6`,
  `actions/upload-artifact@v7`, and `actions/download-artifact@v8`). Do not
  reintroduce Node 20-backed action majors. For legacy JavaScript actions that
  do not publish a Node 24-capable major, keep
  `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` enabled in the workflow until the action
  can be replaced or upgraded.
- Use CMake for proper native builds and CTest for registered tests.
- Rack strata are the test index of record. `tests/python` is an enabled Python
  unit stratum; keep new Python tests represented in `tests/python/STRATUM.toml`.
- The default native preset uses Ninja.
- CMake presets must set `CMAKE_EXPORT_COMPILE_COMMANDS=ON`.
- Format touched C++ files with `clang-format`.
- Keep `.clang-format`, `.clang-tidy`, `.gitattributes`, and
  `tool.wn_dev_std` aligned with the Wavenumber `python-native-wasm` profile.
- Run Ruff, Pyright, uv lock checks, clang-format checks, native validation,
  package validation, and the L99 release gate before tagging a release.

## Release Export Audit & Release Notes

Every PR that adds or promotes a governed operation or prepares a release MUST
audit all public bindings and release notes before merge:

- **Python (`wn-geometer`):** Verify `geometer.__all__`, `GeometerClient`,
  top-level one-shot helpers in `_native_helpers.py`, `geometer.codecs`, and
  unversioned aliases cover every `runtime_available` operation and transitively
  reachable current-generation contract type (enforced by
  `tests/python/test_public_exports.py`).
- **Rust (`geometer-client`):** Verify `GeometerClient`, `WorkerClient`,
  `GeometerDirectClient` (under `direct-static`), crate-root re-exports, and
  shared protocol/geometry validation match the contract catalog, with live
  integration tests and `-D warnings` clean.
- **TypeScript (`@wavenumber/geometer`):** Verify `wasm.ts`, `worker.ts`,
  `worker-host.ts`, and `ipc-client-a0.ts` decode/encode every active contract
  generation and that `dist/wasm/npm/geometer` is rebuilt and current
  (`node scripts/build-typescript-package.mjs --check`).
- **Release Notes:** Update `CHANGELOG.md`, `docs/releases/<YYYY-MM-DD>.md`
  (using applicable `Breaking Changes`, `Deprecations`, `Added`, `Changed`, and
  `Fixed` headings), and `docs/releases/README.md` with all new operations,
  breaking/deprecating changes, and migration notes before cutting a release tag.

## Build Shortcuts

Native:

```powershell
uv sync --group dev
cmake --preset default
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
uv run --group dev rack run --all
uv run pytest tests\L99_release -q
```

WASM:

```powershell
python scripts\build_wasm.py
```

This builds both the Node CLI WASM output and the browser-oriented modular C ABI
output.

Manual OCCT rebuild:

```powershell
python scripts\build_occt.py --clean
python scripts\build_occt.py --binary-cache off
```

`build_occt.py` cleans/builds the current native platform under
`.deps/native/<platform>/` by default. Use `--clean-source` only when refreshing
the shared OCCT source checkout too.

Locked OCCT dependency objects:

```powershell
python scripts\build_occt.py --print-binary-cache-key
python scripts\build_wasm.py --print-occt-binary-cache-key
```

Set R2 credentials in shell environment variables or a temporary local `.env`
only. Remove or move root `.env` before release signoff. Normal CI consumes only
the exact objects in `dependencies/occt-lock.json`; the manual `OCCT Dependency
Producer` workflow source-builds and conditionally publishes new candidates.
