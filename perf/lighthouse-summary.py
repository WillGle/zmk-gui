#!/usr/bin/env python3
"""Condense Lighthouse JSON reports into one small summary JSON.

Keeps scores, metric audits and the largest network items; drops traces
and screenshots. Usage: python3 perf/lighthouse-summary.py out.json in1.json [in2.json ...]
"""
import json
import statistics
import sys

OUT = sys.argv[1]
paths = sys.argv[2:]
METRICS = ["first-contentful-paint", "largest-contentful-paint", "speed-index",
           "interactive", "total-blocking-time", "cumulative-layout-shift",
           "max-contentful-paint", "bootup-time", "mainthread-work-breakdown",
           "total-byte-weight", "unused-javascript", "render-blocking-resources",
           "dom-size"]

groups = {}
for path in paths:
    d = json.load(open(path))
    label = d.get("configSettings", {}).get("formFactor") or path
    # desktop preset reports formFactor "desktop"; default mobile otherwise
    audits = d["audits"]
    entry = {
        "file": path,
        "score": d["categories"]["performance"]["score"],
        "lighthouseVersion": d.get("lighthouseVersion"),
        "requestedUrl": d.get("finalUrl") or d.get("requestedUrl"),
        "metrics": {k: {"display": audits[k].get("displayValue"),
                        "numeric": audits[k].get("numericValue"),
                        "score": audits[k].get("score")}
                    for k in METRICS if k in audits},
        "unused_js_details": audits.get("unused-javascript", {}).get("details", {}).get("items", []),
        "byte_weight_by_resource": [
            {"url": i.get("url", "").split("/")[-1], "bytes": i.get("totalBytes")}
            for i in audits.get("total-byte-weight", {}).get("details", {}).get("items", [])
        ],
    }
    groups.setdefault(label, []).append(entry)

summary = {"groups": {}}
for label, entries in groups.items():
    def med(key, sub="numeric"):
        vals = [e["metrics"][key][sub] for e in entries if key in e["metrics"] and isinstance(e["metrics"][key][sub], (int, float))]
        return round(statistics.median(vals), 1) if vals else None

    summary["groups"][label] = {
        "runs": len(entries),
        "score_median": round(statistics.median(e["score"] for e in entries), 2),
        "score_min": min(e["score"] for e in entries),
        "lighthouseVersion": entries[0]["lighthouseVersion"],
        "metrics_median": {k: med(k) for k in METRICS},
        "metrics_display_first_run": entries[0]["metrics"],
        "unused_js_details_first_run": entries[0]["unused_js_details"],
        "byte_weight_first_run": entries[0]["byte_weight_by_resource"],
    }
    print(label, "score median", summary["groups"][label]["score_median"],
          "runs", len(entries))

with open(OUT, "w") as f:
    json.dump(summary, f, indent=2)
print("wrote", OUT)
