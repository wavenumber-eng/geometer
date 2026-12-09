"""Verify native path handling and the file command's structured diagnostics."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile


def main() -> None:
    binary = sys.argv[1]
    with tempfile.TemporaryDirectory(dir=".") as work:
        base = Path(work)
        manifest = base / "épreuve_日本語.json"
        output = base / "受領.step"
        transform = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
        source = {"id": "部品", "step": "破損.step", "strip_root": False}
        (base / source["step"]).write_bytes(b"invalid STEP data")
        request = {
            "schema": "geometer.step_assembly.a0",
            "name": "assembly",
            "protocol": "ap242",
            "definitions": [source, {"id": "ball", "kind": "sphere", "radius_mm": 1}],
            "occurrences": [{"definition": item, "name": item, "transform": transform} for item in ("部品", "ball")],
        }
        for optional, status in ((False, 2), (True, 0)):
            source["optional"] = optional
            manifest.write_text(json.dumps(request, ensure_ascii=False), encoding="utf-8")
            result = subprocess.run([binary, "step-assembly", str(manifest), str(output)], capture_output=True)
            assert result.returncode == status, (result.returncode, result.stderr)
            diagnostics = [json.loads(line) for line in result.stderr.splitlines() if line.startswith(b"{")]
            assert len(diagnostics) == 1, diagnostics
            assert diagnostics[0]["code"] == "step_definition_unreadable"
            assert diagnostics[0]["definition"] == "部品"
        assert b"MANIFOLD_SOLID_BREP" in output.read_bytes()


if __name__ == "__main__":
    main()
