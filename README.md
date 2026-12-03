# Geometer

Geometer is an open-source C++17 CAD geometry library and CLI powered by Open CASCADE (OCCT) and Clipper2. It provides STEP/XCAF conversion, Fast vector hidden-line removal (HLR), shaded technical illustration with circular-arc and cubic Bézier curve fitting, 2D planar Booleans, stroke offsetting, Constrained Delaunay triangulation, and 2.5D STEP solid synthesis.

Geometer is strictly CAD-agnostic: domain semantics, layer policy, and application styling belong to callers rather than the geometry kernel.

- **Public Documentation:** [wavenumber-eng.github.io/geometer](https://wavenumber-eng.github.io/geometer/)
- **Live Browser Demos:** [HLR Lab](https://wavenumber-eng.github.io/geometer/demos/hlr/) · [STEP Illustration Lab](https://wavenumber-eng.github.io/geometer/demos/illustration/) · [Planar Ring Solver](https://wavenumber-eng.github.io/geometer/demos/planar_ring_solver_demo.html)
- **Releases & Migration Notes:** [Releases](https://wavenumber-eng.github.io/geometer/releases/) · [CHANGELOG](CHANGELOG.md)

## Key Capabilities

| Capability | Summary |
| --- | --- |
| **STEP Bounds, Tessellation & GLB** | Read AP214/AP203 STEP assemblies via OCCT/XCAF, extract exact 3D bounding boxes, tessellate colored millimeter meshes, and export binary glTF (`.glb`). |
| **Fast Vector HLR & Shadow Outlines** | Indexed-mesh hidden-line removal with 27-cell vertex welding, boundary/crease/silhouette classification, exact 1D depth splitting, and Clipper2 projected silhouettes. |
| **Technical Illustration & Curve Fitting** | One-pass SVG and vector drawing geometry with 3D half-space clipping, linear-sRGB toon/banded/Lambert shading, surface fusion, and `lines`, `arcs`, or `curves` (circular arcs + *G*¹ cubic Béziers). |
| **2D Planar Booleans, Offsetting & Triangulation** | Half-edge planar arrangements, Clipper2 stroke offsetting and batch Booleans, zero-Steiner Constrained Delaunay triangulation, and 2.5D STEP extrusion. |

## Install and Quick Start

Install the Python package (`wn-geometer`, import name `geometer`), which bundles the native executable and registers the `geometer` command:

```sh
pip install wn-geometer
geometer --version
```

Convert a STEP file to GLB or project a top-view SVG with arc recovery from the CLI:

```sh
geometer model-to-glb part.step part.glb
geometer model-project-svg part.step part.svg --view top --mode detail --line-mode arcs
```

Or call Geometer directly from Python:

```python
from pathlib import Path
import geometer

Path("part.glb").write_bytes(geometer.model_to_glb(Path("part.step")))

with geometer.GeometerClient() as client:
    tessellated = client.model_tessellation(Path("part.step").read_bytes())
    hlr = client.model_hlr_projection_c0(Path("part.step").read_bytes())
```

## Choose an Interface

| Use Case | Entry Point |
| --- | --- |
| Command-line conversion and batch scripting | [CLI Reference](docs/design/cli.md) |
| Reuse one native process without temporary files | [Persistent Stdio IPC (`geometer serve --stdio`)](docs/design/executable-ipc.md) |
| Python workflows and batch runners | [Python Package (`wn-geometer`)](docs/design/python-package.md) |
| Async Tokio IPC or static FFI in Rust | [Rust Client (`geometer-client`)](docs/design/rust-client.md) |
| Client-side CAD in a browser or Web Worker | [WebAssembly](docs/design/wasm.md) and [TypeScript Client (`@wavenumber/geometer`)](docs/design/typescript-client.md) |
| Native C++ or C ABI integration | [STEP API](docs/design/step-geometry.md), [Planar API](docs/design/planar-geometry.md), and [C ABI](docs/design/c-abi.md) |

## Build from Source

```sh
uv sync --group dev
cmake --preset default
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
```

Source builds emit native binaries under `dist/native/<platform>/`, browser WebAssembly artifacts under `dist/wasm/browser/` and `dist/wasm/planar-browser/`, and the TypeScript ESM package under `dist/wasm/npm/geometer/`.

## Documentation and Examples

- [Hosted Documentation & Core Algorithm Walkthroughs](https://wavenumber-eng.github.io/geometer/)
- [Interface & Design Guides](docs/design/README.md)
- [Native STEP-to-SVG Illustration Guide](docs/design/mesh-illustration-native.md)
- [Examples (Python, Rust, Node, C++, Browser WASM)](examples/README.md)
- [Build Specification](docs/build.md) & [Developer Guide](docs/developer/README.md)
- [Release Notes](docs/releases/README.md) & [Hosted Releases](https://wavenumber-eng.github.io/geometer/releases/)

## License

MIT. See [LICENSE](LICENSE).
