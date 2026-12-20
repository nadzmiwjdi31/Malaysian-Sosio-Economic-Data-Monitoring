"""World Bank Indicators API connector (https://api.worldbank.org/v2/).

Raw API responses are cached in pipeline/cache/worldbank/ so an interrupted or partially failed
run can be resumed without re-downloading what already succeeded. Use --refresh to bypass the cache.
"""
import json, os
from concurrent.futures import ThreadPoolExecutor
from common import http_json, make_series

CACHE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "cache", "worldbank")


def _get(url, key, refresh, cache_only=False):
    path = os.path.join(CACHE, key + ".json")
    if not refresh and os.path.exists(path):
        return json.load(open(path))
    if cache_only:
        raise RuntimeError('not cached (cache-only run)')
    data = http_json(url, retries=4, timeout=90)
    if isinstance(data, list) and len(data) > 1 and data[1]:
        os.makedirs(CACHE, exist_ok=True)
        json.dump(data, open(path, "w"))
    return data


def fetch(cfg, log, refresh=False, cache_only=False):
    countries = [cfg["country"]] + cfg["compare_countries"]
    base = cfg["source"]["api"]

    def one(ind):
        code = ind["code"]
        iso = countries if ind.get("compare") else [cfg["country"]]
        url = f"{base}country/{';'.join(iso)}/indicator/{code}?format=json&per_page=2000&date=1990:2030"
        try:
            return ind, _get(url, code, refresh, cache_only), None
        except Exception as e:  # noqa: BLE001
            return ind, None, str(e)

    out = []
    with ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(one, cfg["indicators"]))
    for ind, data, err in results:
        code = ind["code"]
        if err:
            log(f"ERROR {code}: {err[:140]}"); continue
        if not isinstance(data, list) or len(data) < 2 or not data[1]:
            msg = data[0] if isinstance(data, list) and data else data
            log(f"NO DATA {code}: {str(msg)[:160]}"); continue
        meta, rows = data[0], data[1]
        by_country = {}
        for r in rows:
            by_country.setdefault(r["countryiso3code"] or r["country"]["id"], []).append({"p": str(r["date"]), "v": r["value"]})
        for c, obs in by_country.items():
            out.append(make_series(
                id=f"WB.{code}.{c}", title=ind["title"], unit=ind["unit"], section=ind["section"],
                frequency="annual", measure=ind["measure"], change_basis=ind["change_basis"],
                status=ind["status"], country=c, observations=obs,
                source={"name": cfg["source"]["name"], "url": f"https://data.worldbank.org/indicator/{code}?locations={c}",
                        "dataset": f"WDI {code}", "originalPublisher": "see World Bank indicator metadata (national statistics offices, IMF, ILO, UN agencies)"},
                source_updated=meta.get("lastupdated"),
                extra={"compare": bool(ind.get("compare")), "code": code}))
    return out
