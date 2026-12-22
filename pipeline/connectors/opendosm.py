"""OpenDOSM / data.gov.my catalogue connector (https://api.data.gov.my/data-catalogue/).

One catalogue dataset can yield several series: `outputs` picks value columns (optionally filtered by
equality on other columns, e.g. series=growth_yoy) and `split_field` makes one series per category
(sector, state, SITC section ...). Entries are skipped until `verified` is true.
"""
import json, os, re
from common import http_json, make_series

API = "https://api.data.gov.my/data-catalogue/"
CACHE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "cache", "opendosm")


def _load(cid, refresh):
    """Return (rows, date the publisher last updated the dataset, or None if it does not say)."""
    path = os.path.join(CACHE, cid + ".json")
    if not refresh and os.path.exists(path):
        return _unpack(json.load(open(path)))
    doc = http_json(f"{API}?id={cid}&meta=true&limit=200000", retries=3, timeout=120)
    if not isinstance(doc, dict) or not isinstance(doc.get("data"), list):
        raise RuntimeError(f"unexpected response for {cid}: {str(doc)[:120]}")
    os.makedirs(CACHE, exist_ok=True)
    json.dump(doc, open(path, "w"))
    return _unpack(doc)


def _unpack(doc):
    if isinstance(doc, list):  # cache written before the update date was collected
        return doc, None
    updated = str((doc.get("meta") or {}).get("last_updated") or "")[:10]
    return doc["data"], updated if re.match(r"^\d{4}-\d{2}-\d{2}$", updated) else None


def _period(d, freq):
    d = str(d)
    if freq == "annual": return d[:4]
    if freq == "monthly": return d[:7]
    if freq == "quarterly": return f"{d[:4]}-Q{(int(d[5:7]) - 1) // 3 + 1}"
    return d


def _period_end(p):
    """Last month covered by a period, as YYYY-MM."""
    if "-Q" in p: return f"{p[:4]}-{int(p[-1]) * 3:02d}"
    return p[:7] if len(p) >= 7 else p + "-12"


def _plausible(updated, obs):
    """The catalogue's update date is sometimes left behind by new data. A date that falls before the
    end of the latest period cannot be right, so report it as unknown instead of showing it."""
    last = max((o["p"] for o in obs if o["v"] is not None), default=None)
    return updated if updated and last and updated[:7] > _period_end(last) else None


def fetch(entries, log, include_unverified=False, refresh=False):
    out = []
    for e in entries:
        if not e.get("verified") and not include_unverified:
            log(f"SKIP {e['id']}: not verified (set verified:true in sources.json)"); continue
        try:
            rows, updated = _load(e["catalogue_id"], refresh)
        except Exception as ex:  # noqa: BLE001
            log(f"ERROR {e['id']}: {str(ex)[:160]}"); continue
        split, labels = e.get("split_field"), e.get("labels", {})
        for o in e["outputs"]:
            groups = {}
            for r in rows:
                if any(str(r.get(k)) != str(v) for k, v in (o.get("where") or {}).items()):
                    continue
                if split and r.get(split) in (e.get("skip") or []):
                    continue
                v = r.get(o["value_field"])
                groups.setdefault(r.get(split) if split else None, []).append(
                    {"p": _period(r[e["period_field"]], e["frequency"]), "v": float(v) if isinstance(v, (int, float)) else None})
            for g, obs in groups.items():
                lab = labels.get(str(g), str(g)) if split else None
                out.append(make_series(
                    id=o["id"] + (f".{re.sub(r'[^A-Za-z0-9]+', '_', str(g)).strip('_')}" if split else ""), title=o["title"] + (f" — {lab}" if lab else ""), unit=o["unit"],
                    section=o.get("section", e["section"]), frequency=e["frequency"], measure=o["measure"],
                    change_basis=o["change_basis"], status="actual", source=e["source"], source_updated=_plausible(updated, obs), observations=obs,
                    notes=o.get("notes") or e.get("notes"),
                    extra={"dataset": e["catalogue_id"], **({"split": str(g), "splitLabel": lab, "splitField": split} if split else {})}))
    return out
