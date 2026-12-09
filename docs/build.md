+++
type = "build_doc"
id = "build"
title = "Geometer Build"
status = "accepted"
+++

# Geometer Build

## Tools And Setup

Canonical platform prerequisites and detailed setup procedures live in
[the developer guide](developer/README.md).

- **Native C++17 builds:** CMake 3.24+, Ninja, a C++17 compiler (MSVC v143 Developer Shell on Windows), Python 3.10+, `uv` 0.13.4+, and the locked OCCT install under `.deps/`.
- **WASM & browser demo builds:** Native prerequisites plus the pinned Node/npm toolchain and managed Emscripten SDK under `.deps/emsdk/`.
- **Contract & docs generation:** Pinned Node `24.22.1` + `npm@11.16.0` (`npm ci`); runtime binaries have zero Node dependency.

## Quick-Start Build Matrix

| Target | Command | Primary Output |
| --- | --- | --- |
| **Native C++17 & CLI** | `cmake --preset default` then `cmake --build build --config Release` | `dist/native/<platform>/geometer(.exe)` + build attestation |
| **Native CTest suite** | `ctest --test-dir build -C Release --output-on-failure` | Production C++ unit & depth/HLR regressions |
| **Static C ABI SDK** | `uv run python scripts/build_static_sdk.py` | `out/sdk-candidate/geometer-sdk-*.zip` + checksum/provenance |
| **Python wheel (`wn-geometer`)** | `uv run --frozen python -m build --installer uv --wheel --outdir out/wheelhouse` (or `uv build`) | Platform wheel bundling native `geometer` executable |
| **Browser & Node WASM** | `python scripts/build_wasm.py` | `dist/wasm/{browser,node-test,planar-browser}/` |
| **Standalone WASM demos** | `python scripts/build_hlr_site.py` & `python scripts/build_illustration_site.py` | `dist/wasm/demos/{hlr,illustration}/index.html` |
| **Standalone Pages docs** | `node scripts/build-pages-site.mjs --out _site --check` | Self-contained static docs site (add `--with-wasm-demos` to bundle live WASM labs) |

## Commands And Invocation

### Native, WASM & Python Wheel

```powershell
cmake --preset default
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure

# Browser + Node WASM targets
python scripts/build_wasm.py

# Python wheel (after native executable is built)
uv run --frozen python -m build --installer uv --wheel --outdir out/wheelhouse
```

### Downstream Workspace Wrapper Helpers

Geometer also ships thin local wrapper scripts (`scripts/appz_build.py`, `scripts/appz_package.py`, and `scripts/appz_release.py`) for downstream workspace integration without touching committed `dist/`:

```powershell
# Isolated native build into out/appz/dist/native/<platform>/ (4 jobs default; --jobs, --with-tests)
python scripts/appz_build.py

# Package the built binary + attestation + release licenses into a deterministic ZIP under out/appz/packages/
python scripts/appz_package.py

# Generate a verified release-pin JSON + SHA-256 sidecar from an existing attested archive
python scripts/appz_release.py --archive FILE.zip --artifact-url HTTPS_URL --output RELEASE.json
```

- **`scripts/appz_build.py`** uses the existing native environment setup, exact locked OCCT consumer, CMake targets, and executable attestation (`--build-dir` and `--dist-root` select explicit paths). Missing locked dependency archives fail closed without a source-build fallback.
- **`scripts/appz_package.py`** requires a clean source attestation and the locked static OCCT profile, refuses existing output paths (`--output FILE.zip`, `--dist-root DIRECTORY`), and never modifies `PATH` or committed `dist/`.
- **`scripts/appz_release.py`** inspects only the archive — checking the 8-file layout, attestation shape, executable digest, clean Release build, and locked static OCCT profile without launching the payload or querying Git — and writes a fresh manifest/checksum pair without uploading or altering public release automation.

## Outputs And Artifacts

- **Committed runtime artifacts:** `dist/native/<platform>/` and `dist/wasm/<target>/` (including `dist/wasm/demos/{hlr,illustration}/`).
- **Release packages & checksums:** Created via `scripts/package_release_artifacts.py`.
- **Ignored local build/cache state:** `build*`, `.deps/`, and `out/` (never committed).

## Release Automation

- **Candidate build (`Build Release Candidate`):** Manual workflow that builds Windows x64, Linux x64, Linux ARM64, macOS ARM64, all platform wheels and static SDKs, and WASM once from its exact `main` revision. Its attested flat `qualified-release` artifact is the sole product input to publication.
- **Windows static-CRT (`/MT`) helper archive:** The Windows lane also builds `geometer-helper-<version>-windows-x64.zip` (`geometer.exe`, build attestation, and nine licenses). `scripts/build_static_crt_helper.py` reuses the `/MT` static SDK CMake graph and writes only under the candidate's `static-crt/` directory so the `/MD` executable in `native-windows-x64.zip` and the wheel stay unchanged. `scripts/package_release_artifacts.py helper` packages it with the same checks as `appz_package.py` (profile digest `windows-x64-msvc-v143-mt-static`). macOS executables are already self-contained and need no separate helper asset.
- **Promotion (`Promote Release Candidate`):** After the matching immutable tag is created, promotion accepts only the successful candidate run ID, verifies the inventory and tag, and publishes those exact existing bytes with no rebuild or repackaging.
- **OCCT dependency cache (R2):** Stores only immutable OCCT archives selected by `dependencies/occt-lock.json` — never product candidates or releases. Missing or mismatched locked OCCT objects fail closed unless an explicit source build is requested (`python scripts/build_occt.py --binary-cache off`, `GEOMETER_OCCT_BINARY=off`, or `python scripts/build_wasm.py --occt-binary-cache off`). Workflow-only and documentation-only changes do not require a package version bump.

See the developer guide's [build and release model](developer/README.md#build-and-release-model) and the [CI strategy](developer/ci-strategy.md) for commands, credentials, retention, and recovery behavior.

## Validation And Signoff

Before release, run `wn-rack` (the repository's stratified verification runner, `uv run --group dev rack run --all`), CTest, Ruff, Pyright, the `uv` lock check, package validation, browser/WASM parity, and the `L99` signoff suite as documented in the [developer guide](developer/README.md) and [test strategy](test-strategy.html).
