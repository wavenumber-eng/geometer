# Vendored Google Draco 1.5.7

- Upstream: https://github.com/google/draco (tag `1.5.7`)
- License: Apache License 2.0 (`LICENSE`)
- Scope: Core C++ mesh/point-cloud encoder and decoder sources only
  (`attributes`, `compression`, `core`, `mesh`, `metadata`, `point_cloud`),
  excluding tests, transcoder/IO, JavaScript/WASM, Maya, and Unity bindings.
- Compiled directly into `geometer_lib` for native builds (`NOT EMSCRIPTEN`),
  honoring `CMAKE_MSVC_RUNTIME_LIBRARY` (`/MD` and `/MT`).
