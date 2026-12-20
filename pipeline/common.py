"""Shared helpers: HTTP, series record construction and validation.

Every observation that reaches the dashboard passes through `validate_series`.
Nothing is ever interpolated, back-filled or estimated by this pipeline.
"""
import json, math, re, time, urllib.request, urllib.error, datetime as dt

ALLOWED_STATUS = {"actual", "estimate", "projected"}
ALLOWED_FREQ = {"annual", "quarterly", "monthly", "daily", "irregular"}
PERIOD_RE = re.compile(r"^\d{4}(-Q[1-4]|-\d{2}(-\d{2})?)?$")


def now_iso():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def http_json(url, headers=None, retries=3, timeout=45):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "mesid-ingest/0.1", **(headers or {})})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001 - logged and retried
            last = e
            time.sleep(1.5 * (i + 1))
    raise RuntimeError(f"GET {url} failed after {retries} attempts: {last}")


def make_series(*, id, title, unit, section, frequency, measure, change_basis, status, source, country="MYS",
                observations, source_updated=None, notes=None, extra=None):
    s = {
        "id": id, "title": title, "unit": unit, "section": section, "country": country,
        "frequency": frequency, "measure": measure, "changeBasis": change_basis, "status": status,
        "source": source, "retrievedAt": now_iso(), "sourceUpdated": source_updated,
        "notes": notes, "obs": observations,
    }
    if extra:
        s.update(extra)
    return s


def validate_series(s):
    """Return (clean_series | None, [problems])."""
    problems = []
    for k in ("id", "title", "unit", "frequency", "source"):
        if not s.get(k):
            problems.append(f"missing {k}")
    src = s.get("source") or {}
    if not src.get("name") or not str(src.get("url", "")).startswith("http"):
        problems.append("source needs name and an http(s) url")
    if s.get("frequency") not in ALLOWED_FREQ:
        problems.append(f"bad frequency {s.get('frequency')}")
    if s.get("status") not in ALLOWED_STATUS:
        problems.append(f"bad status {s.get('status')}")
    seen, clean = set(), []
    for o in s.get("obs", []):
        p, v = o.get("p"), o.get("v")
        if not isinstance(p, str) or not PERIOD_RE.match(p):
            problems.append(f"bad period {p!r}"); continue
        if v is None:
            continue  # missing stays missing: never fabricated
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
            problems.append(f"non-numeric value at {p}"); continue
        if p in seen:
            problems.append(f"duplicate period {p}"); continue
        seen.add(p)
        st = o.get("s", s.get("status"))
        if st not in ALLOWED_STATUS:
            problems.append(f"bad obs status at {p}"); continue
        clean.append({"p": p, "v": v, **({"s": st} if st != s.get("status") else {})})
    clean.sort(key=lambda o: o["p"])
    if problems and not clean:
        return None, problems
    if not clean:
        return None, problems + ["no observations"]
    s = dict(s, obs=clean)
    return s, problems
