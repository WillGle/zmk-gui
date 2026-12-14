#!/usr/bin/env python3
"""Bundle + build bench for the local production build (stdlib only).

Runs `npm run build` N times (wall time; vite also reports its own build
time), then inventories dist/: raw and gzip-9 sizes per file and totals.
Usage: python3 perf/bundle-bench.py [outfile.json] [build_runs]
Run from the repo root.
"""
import gzip
import json
import os
import pathlib
import resource
import subprocess
import sys
import time

OUT = sys.argv[1] if len(sys.argv) > 1 else None
RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 3
ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    builds = []
    for i in range(RUNS):
        t0 = time.perf_counter()
        r = subprocess.run(["npm", "run", "build"], cwd=ROOT, capture_output=True, text=True)
        wall = time.perf_counter() - t0
        vite_ms = None
        for line in r.stdout.splitlines():
            if "built in" in line:
                try:
                    vite_ms = float(line.split("built in")[1].split("s")[0].strip()) * 1000
                except ValueError:
                    pass
        builds.append({"run": i + 1, "rc": r.returncode, "wall_s": round(wall, 2),
                       "vite_ms": vite_ms,
                       "maxrss_children_mb": round(resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss / 1024, 1)})
        print(f"build {i+1}: wall={wall:.2f}s vite={vite_ms}ms rc={r.returncode}")
        if r.returncode:
            print(r.stdout[-2000:], r.stderr[-2000:])
            sys.exit(1)

    files = []
    for p in sorted((ROOT / "dist").rglob("*")):
        if p.is_file():
            data = p.read_bytes()
            files.append({"path": str(p.relative_to(ROOT)), "bytes": len(data),
                          "gzip9_bytes": len(gzip.compress(data, 9))})
    js_chunks = sorted((f for f in files if f["path"].endswith(".js")),
                       key=lambda f: -f["bytes"])
    js = js_chunks[0] if js_chunks else {}
    css = next((f for f in files if f["path"].endswith(".css")), {})
    images = [f for f in files if f["path"].endswith((".png", ".webp", ".avif"))]
    result = {
        "builds": builds,
        "files": files,
        "totals": {
            "dist_bytes": sum(f["bytes"] for f in files),
            "dist_gzip9_bytes": sum(f["gzip9_bytes"] for f in files),
            "file_count": len(files),
            "js": js, "js_chunks": js_chunks, "css": css,
            "image_bytes": sum(f["bytes"] for f in images),
            "image_count": len(images),
        },
    }
    print(json.dumps(result["totals"], indent=2))
    if OUT:
        with open(OUT, "w") as f:
            json.dump(result, f, indent=2)
        print("wrote", OUT)


if __name__ == "__main__":
    main()
