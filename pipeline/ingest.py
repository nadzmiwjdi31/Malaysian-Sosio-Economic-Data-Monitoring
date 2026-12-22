#!/usr/bin/env python3
"""MESID ingestion: pulls every configured source, validates, writes public/data/*.json.

usage: python3 pipeline/ingest.py [--only worldbank,opendosm,bnm,files,manual,feeds] [--include-unverified]
Schedule with cron / GitHub Actions (see .github/workflows/site.yml).
Failures in one source never delete previously published data for another.
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from common import now_iso, validate_series
from connectors import worldbank, opendosm, files, manual, feeds

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "data")
LOGS = os.path.join(ROOT, "pipeline", "logs")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="worldbank,opendosm,bnm,files,manual,feeds")
    ap.add_argument("--include-unverified", action="store_true")
    ap.add_argument("--refresh", action="store_true", help="ignore the raw-response cache")
    ap.add_argument("--cache-only", action="store_true", help="build output from cached API responses without network calls")
    a = ap.parse_args()
    only = set(a.only.split(","))
    cfg = json.load(open(os.path.join(ROOT, "pipeline", "sources.json")))
    os.makedirs(OUT, exist_ok=True); os.makedirs(LOGS, exist_ok=True)
    lines = []
    def log(m):
        print(m); lines.append(f"{now_iso()} {m}")

    groups = {}
    if "worldbank" in only: groups["worldbank"] = worldbank.fetch(cfg["worldbank"], log, a.refresh, a.cache_only)
    if "opendosm" in only: groups["opendosm"] = opendosm.fetch(cfg["opendosm"], log, a.include_unverified, a.refresh)
    if "bnm" in only:
        for e in cfg["bnm"]:
            log(f"SKIP {e['id']}: connector not enabled — {e['note']}")
    if "files" in only: groups["files"] = files.fetch(cfg["files"], ROOT, log)
    if "manual" in only: groups["manual"] = manual.fetch(ROOT, log)

    mpath = os.path.join(OUT, "manifest.json")
    manifest = json.load(open(mpath)) if os.path.exists(mpath) else {"files": {}}
    for g, series in groups.items():
        clean = []
        for s in series:
            c, probs = validate_series(s)
            for p in probs: log(f"VALIDATION {s['id']}: {p}")
            if c: clean.append(c)
        if not clean:
            log(f"[{g}] produced no valid series — existing {g}.json left untouched"); continue
        doc = {"group": g, "generatedAt": now_iso(), "series": clean}
        with open(os.path.join(OUT, f"{g}.json"), "w") as f:
            json.dump(doc, f, separators=(",", ":"))
        manifest["files"][g] = {"path": f"{g}.json", "generatedAt": doc["generatedAt"], "series": len(clean)}
        log(f"[{g}] wrote {len(clean)} series")
    if "feeds" in only:
        fpath = os.path.join(OUT, "feeds.json")
        previous = json.load(open(fpath)) if os.path.exists(fpath) else None
        doc = feeds.fetch(cfg["feeds"], previous, log)
        with open(fpath, "w") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
        # kept apart from "files": headlines are not statistical series
        manifest["feeds"] = {"path": "feeds.json", "generatedAt": doc["generatedAt"], "items": len(doc["items"])}
    if groups: manifest["generatedAt"] = now_iso()
    json.dump(manifest, open(mpath, "w"), indent=1)
    open(os.path.join(LOGS, f"ingest-{now_iso().replace(':','')}.log"), "w").write("\n".join(lines))

if __name__ == "__main__":
    main()
