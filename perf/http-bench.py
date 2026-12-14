#!/usr/bin/env python3
"""HTTP-level bench for the deployed site (stdlib only).

Discovers the JS/CSS assets from the live index.html, then times repeated
requests (warm edge cache) and records wire sizes for identity/gzip/brotli.
Usage: python3 perf/http-bench.py [outfile.json] [base_url] [runs]
"""
import json
import re
import statistics
import sys
import time
import urllib.request

BASE = sys.argv[2] if len(sys.argv) > 2 else "https://zmk-gui.vercel.app"
OUT = sys.argv[1] if len(sys.argv) > 1 else None
RUNS = int(sys.argv[3]) if len(sys.argv) > 3 else 20
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36"}


def fetch(url, encoding=None, retries=3):
    import urllib.error
    headers = dict(UA)
    if encoding:
        headers["Accept-Encoding"] = encoding
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, headers=headers)
        t0 = time.perf_counter()
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read()
                ttfb = time.perf_counter() - t0  # urlopen returns after headers
                return {
                    "status": r.status,
                    "ms_headers": round(ttfb * 1000, 1),
                    "ms_total": round((time.perf_counter() - t0) * 1000, 1),
                    "bytes": len(body),
                    "content_encoding": r.headers.get("content-encoding"),
                    "cache_control": r.headers.get("cache-control"),
                    "content_type": r.headers.get("content-type"),
                    "etag": r.headers.get("etag"),
                    "age": r.headers.get("age"),
                    "x_vercel_cache": r.headers.get("x-vercel-cache"),
                    "x_vercel_id": r.headers.get("x-vercel-id"),
                }
        except urllib.error.HTTPError as e:
            # Vercel's bot checkpoint answers 403 + retry-after under rapid
            # non-browser traffic. Back off instead of hammering.
            if e.code == 403 and attempt < retries:
                wait = int(e.headers.get("retry-after", "30")) + 5
                print(f"403 from {url} (attempt {attempt+1}); waiting {wait}s", file=sys.stderr)
                time.sleep(wait)
                continue
            raise


def stats(values):
    v = sorted(values)
    return {
        "n": len(v),
        "min": round(v[0], 1),
        "median": round(statistics.median(v), 1),
        "p90": round(v[min(len(v) - 1, int(0.9 * len(v)))], 1),
        "max": round(v[-1], 1),
        "mean": round(statistics.mean(v), 1),
    }


def main():
    html = fetch(BASE + "/")
    req = urllib.request.Request(BASE + "/", headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        page = r.read().decode("utf-8", "replace")
    assets = ["/"] + re.findall(r'(?:src|href)="(/assets/[^"]+)"', page)
    # Font is referenced from CSS (@font-face), not index.html; dig it out.
    css_path = next((a for a in assets if a.endswith(".css")), None)
    if css_path:
        req = urllib.request.Request(BASE + css_path, headers=UA)
        with urllib.request.urlopen(req, timeout=30) as r:
            css = r.read().decode("utf-8", "replace")
        assets += ["/" + m for m in re.findall(r'url\(/([^)]+\.woff2)\)', css)]
    for extra in ("/zmk.svg",):
        if extra not in assets:
            assets.append(extra)
    result = {"base": BASE, "runs": RUNS, "assets": {}}
    for path in assets:
        url = BASE + path
        per_enc = {}
        for enc in (None, "gzip", "br"):
            samples = []
            for _ in range(RUNS):
                samples.append(fetch(url, enc))
                time.sleep(0.3)  # stay under Vercel's bot-checkpoint trigger rate
            per_enc[enc or "identity"] = {
                **samples[0],
                "timing_headers": stats([s["ms_headers"] for s in samples]),
                "timing_total": stats([s["ms_total"] for s in samples]),
            }
        result["assets"][path] = per_enc
        ident = per_enc["identity"]
        print(f"{path:45s} raw={ident['bytes']:7d}B gzip={per_enc['gzip']['bytes']:7d}B "
              f"br={per_enc['br']['bytes']:7d}B total_median={ident['timing_total']['median']:.0f}ms "
              f"cache={ident['x_vercel_cache']} cc={ident['cache_control']}")
    result["assets"]["/"]["note"] = "index.html"
    if OUT:
        with open(OUT, "w") as f:
            json.dump(result, f, indent=2)
        print("wrote", OUT)


if __name__ == "__main__":
    main()
