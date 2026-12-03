# Geometer

Development is maintained in this Appz copy under `cad/geometer/`.
The [public Geometer repository](https://github.com/wavenumber-eng/geometer)
remains the distribution repository. Existing public PyPI wheels, releases and
package interfaces are unchanged. Keep the independent build roots and the
existing OCCT/R2 cache settings when working from Appz.

Geometer is a generic C++ geometry library with an executable, Python package,
and browser WASM interfaces. It provides STEP conversion, hidden-line projection
(HLR), planar geometry, and mesh illustration. Board/domain policy and
application rendering decisions belong to callers, not the geometry kernel.

## Capabilities And Maturity

| Capability | Use and maturity |
| --- | --- |
| STEP bounds, GLB conversion, HLR, planar STEP synthesis | Supported geometry APIs. Model bounds has promoted generated contracts; HLR's generated contracts remain pilots. |
| Clipper2 Boolean/offset, planar batch solve and triangulation | Supported polygonized planar workflows; packed interfaces remain handwritten. |
| Fast vector HLR, colored STEP tessellation and mesh illustration | Browser APIs plus direct C++, native IPC, Rust and Python illustration (with half-space clipping in B0 and arc/cubic curve fitting in C0); see the [STEP-to-SVG guide](docs/design/mesh-illustration-native.md). Demo applications are evaluation tools, not production renderers. |
| Persistent STEP-topology sessions | Experimental native-only subset. Structural declarations do not imply runtime availability. |

See [contracts overview](docs/contracts/README.md) for API maturity.

## Choose An Interface

| Need | Entry point |
| --- | --- |
| Keep one executable running; send bytes and receive structured results | [Persistent executable IPC](docs/design/executable-ipc.md): Python, Node/TypeScript and Rust clients |
| Convenient Python file/model operations | [Python package](docs/design/python-package.md) |
| File conversion or scripting | [CLI commands](docs/design/cli.md) |
| Geometry in a browser or Worker | [WASM](docs/design/wasm.md) and [TypeScript clients](docs/design/typescript-client.md) |
| Embed in native C++ | [STEP](docs/design/step-geometry.md) and [planar APIs](docs/design/planar-geometry.md) |
| Manage byte buffers across a foreign-function boundary | [C ABI](docs/design/c-abi.md) and [generic operations](docs/design/generic-operation-c-abi.md) |

Not every operation is exposed through IPC. Check the executable's negotiated
catalog and the [generated operation reference](docs/generated/contracts/index.html).

## Install And Try

Install the Python distribution (import name: `geometer`):

```sh
python -m pip install wn-geometer
geometer --version
```

Convert a STEP file with the executable-backed Python API:

```python
from pathlib import Path
import geometer

Path("part.glb").write_bytes(geometer.model_to_glb(Path("part.step")))
```

Wheels bundle the native executable and install a `geometer` console command.
For persistent processes, use the [IPC quick start](docs/design/executable-ipc.md).
Pin the package version in your application's dependency lock for repeatability.

Source checkouts provide native artifacts under `dist/native/<platform>/`,
browser WASM under `dist/wasm/browser/`, and the generated ESM package under
`dist/wasm/npm/geometer/`. The ESM artifact is not a claim of npm publication.

## Documentation And Examples

[Browse the generated HTML documentation](docs/generated/contracts/guides.html)
or use the authored Markdown sources below.

- [Interface specifications](docs/design/README.md)
- [TypeSpec contracts and generated reference](docs/contracts/README.md)
- [Examples](examples/README.md)
- [Requirements](docs/geometer/requirements/README.md) and [decisions](docs/geometer/adr/README.md)
- [Developer setup, builds, tests and releases](docs/developer/README.md)
- [Release notes](docs/releases/README.md)

Start with the headless Python example or HLR Lab. The topology example uses
the experimental native topology API.

## Contributing And License

See the developer guide for native/WASM builds and required release checks.
OCCT is generated dependency state under `.deps/`; documentation work does
not require rebuilding it. Releases follow
[date-based versioning](docs/geometer/adr/geometer-adr-006-date_based_versioning_policy.md).

MIT. See [LICENSE](LICENSE).
