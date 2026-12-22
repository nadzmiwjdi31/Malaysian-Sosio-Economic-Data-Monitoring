"""Official news feeds: headline, publisher, date and link only. Article text is never copied.

Two kinds are supported:
  rss           a standard RSS 2.0 feed
  dosm_releases DOSM publishes no RSS feed; its home page carries an official "Latest Release" list
A feed with "enabled": false is listed with its reason and never requested.
"""
import datetime as dt, html, re, time, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlsplit

from common import now_iso

MAX_BYTES = 5_000_000
MYT = dt.timezone(dt.timedelta(hours=8))
MONTHS = {m: i for i, m in enumerate("January February March April May June July August September October November December".split(), 1)}


def _get(url, retries=3, timeout=45):
    for i in range(retries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "mesid-ingest/0.1"}), timeout=timeout) as r:
                body = r.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise RuntimeError("response too large")
            return body
        except Exception:  # noqa: BLE001 - retried, then reported by fetch()
            if i == retries - 1:
                raise
            time.sleep(1.5 * (i + 1))


def _text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]*>", " ", s or ""))).strip()


def _link(url, host):
    """Only https links on the publisher's own domain are kept."""
    try:
        u = urlsplit((url or "").strip())
    except ValueError:
        return None
    h = u.hostname or ""
    return u.geturl() if u.scheme == "https" and (h == host or h.endswith("." + host)) else None


def parse_rss(body, host):
    if b"<!DOCTYPE" in body or b"<!ENTITY" in body:
        raise ValueError("DTD in feed refused")
    out = []
    for it in ET.fromstring(body).iter("item"):
        title, url = _text(it.findtext("title")), _link(it.findtext("link"), host)
        try:
            when = parsedate_to_datetime(it.findtext("pubDate") or "").astimezone(MYT).date().isoformat()
        except (TypeError, ValueError):
            continue
        if title and url:
            out.append({"title": title, "url": url, "date": when})
    return out


RELEASE = re.compile(r'<div id="latest-release-item-\d+".*?href="([^"]+)".*?</i>\s*([^<]+?)\s*</h5>.*?</i>\s*([^<]+?)\s*</h5>', re.S)


def parse_dosm_releases(body, host, base, today=None):
    """The list shows day and month without a year. It runs newest first, so the year is the latest one
    that keeps every date on or before the item above it (and on or before today)."""
    limit = today or dt.datetime.now(MYT).date()
    out = []
    for href, day, title in RELEASE.findall(body.decode("utf-8", "replace")):
        m = re.fullmatch(r"(\d{1,2}) ([A-Z][a-z]+)", day)
        title, url = _text(title), _link(urljoin(base, href), host)
        if not (m and m[2] in MONTHS and title and url):
            continue
        when = None
        for y in range(limit.year, limit.year - 5, -1):
            try:
                d = dt.date(y, MONTHS[m[2]], int(m[1]))
            except ValueError:
                continue
            if d <= limit:
                when = d
                break
        if when is None:
            continue
        limit = when
        out.append({"title": title, "url": url, "date": when.isoformat()})
    return out


def fetch(entries, previous, log):
    """Return the feeds document. A feed that fails keeps the items and fetch time it had before."""
    old = {f["id"]: f for f in (previous or {}).get("feeds", [])}
    feeds, items = [], []
    for e in entries:
        meta = {k: e[k] for k in ("id", "publisher", "name", "language", "kind", "homepage") if k in e}
        if not e.get("enabled"):
            feeds.append({**meta, "status": "awaiting", "reason": e["reason"]})
            log(f"SKIP feed {e['id']}: {e['reason']}")
            continue
        try:
            body = _get(e["url"])
            got = parse_rss(body, e["host"]) if e["kind"] == "rss" else parse_dosm_releases(body, e["host"], e["url"])
            if not got:
                raise RuntimeError("no usable items")
            got = list({g["url"]: g for g in reversed(got)}.values())[::-1]
            got.sort(key=lambda g: g["date"], reverse=True)
            got = [{**g, "feed": e["id"]} for g in got[: e.get("limit", 40)]]
            feeds.append({**meta, "url": e["url"], "status": "connected", "fetchedAt": now_iso()})
            log(f"OK feed {e['id']}: {len(got)} items, latest {got[0]['date']}")
        except Exception as ex:  # noqa: BLE001 - one feed never affects another
            log(f"ERROR feed {e['id']}: {str(ex)[:160]}")
            got = [i for i in (previous or {}).get("items", []) if i["feed"] == e["id"]]
            was = old.get(e["id"], {}).get("fetchedAt")
            feeds.append({**meta, "url": e["url"], "status": "stale" if got else "awaiting", "reason": "The last fetch failed.", **({"fetchedAt": was} if got and was else {})})
        items += got
    items.sort(key=lambda i: i["date"], reverse=True)
    return {"generatedAt": now_iso(), "feeds": feeds, "items": items}
