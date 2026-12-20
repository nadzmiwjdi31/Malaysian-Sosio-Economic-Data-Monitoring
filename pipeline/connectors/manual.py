"""Manually verified publications: data/manual/*.json. A human must record who verified it and when."""
import glob, json, os
from common import make_series

REQUIRED = ("id", "title", "unit", "section", "frequency", "measure", "source", "observations", "verified_by", "verified_on", "citation")

def fetch(root, log):
    out = []
    for f in sorted(glob.glob(os.path.join(root, "data", "manual", "*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for rec in (d if isinstance(d, list) else [d]):
            miss = [k for k in REQUIRED if not rec.get(k)]
            if miss:
                log(f"REJECT {os.path.basename(f)} {rec.get('id')}: missing {miss}"); continue
            out.append(make_series(id=rec["id"], title=rec["title"], unit=rec["unit"], section=rec["section"],
                                   frequency=rec["frequency"], measure=rec["measure"],
                                   change_basis=rec.get("change_basis", "Level"), status=rec.get("status", "actual"),
                                   source=rec["source"], source_updated=rec.get("source_published"),
                                   observations=[{"p": o["period"], "v": o["value"], **({"s": o["status"]} if "status" in o else {})} for o in rec["observations"]],
                                   notes=f"Manually verified by {rec['verified_by']} on {rec['verified_on']}. {rec['citation']}"))
    return out
