import datetime, json, os, sys, unittest
from unittest import mock
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
from common import make_series, validate_series
from connectors import feeds, opendosm


def series(obs, **kw):
    a = dict(id="x", title="X", unit="%", section="macro", frequency="monthly", measure="m", change_basis="c",
             status="actual", source={"name": "S", "url": "https://s.my"}, observations=obs)
    return make_series(**{**a, **kw})


class Validation(unittest.TestCase):
    def test_bad_values_are_dropped_not_filled(self):
        s, problems = validate_series(series([{"p": "2026-02", "v": 2}, {"p": "2026-01", "v": None}, {"p": "x", "v": 1}, {"p": "2026-02", "v": 3}]))
        self.assertEqual(s["obs"], [{"p": "2026-02", "v": 2}])
        self.assertEqual(len(problems), 2)

    def test_source_required(self):
        self.assertTrue(validate_series(series([{"p": "2026-01", "v": 1}], source={"name": "S"}))[1])


class OpenDosm(unittest.TestCase):
    def test_update_date(self):
        self.assertEqual(opendosm._unpack({"meta": {"last_updated": "2026-12-11 13:00"}, "data": [1]}), ([1], "2026-12-11"))
        self.assertEqual(opendosm._unpack({"meta": {}, "data": [1]}), ([1], None))
        self.assertEqual(opendosm._unpack([1]), ([1], None))

    def test_impossible_update_date_is_unknown(self):
        ok = lambda u, p: opendosm._plausible(u, [{"p": p, "v": 1}])
        self.assertIsNone(ok("2026-11-27", "2026-11"))
        self.assertEqual(ok("2026-12-18", "2026-11"), "2026-12-18")
        self.assertEqual(ok("2026-11-18", "2026-Q3"), "2026-11-18")
        self.assertIsNone(ok("2025-12-31", "2025"))

    def test_quarter(self):
        self.assertEqual(opendosm._period("2026-07-01", "quarterly"), "2026-Q3")


RSS = """<?xml version="1.0"?><rss><channel>
<item><title>GDP &amp;amp; &lt;b&gt;jobs&lt;/b&gt;</title><link>https://www.mof.gov.my/a</link><pubDate>Tue, 22 Dec 2026 23:30:00 +0000</pubDate></item>
<item><title>Elsewhere</title><link>https://evilmof.gov.my/a</link><pubDate>Tue, 22 Dec 2026 13:00:00 +0800</pubDate></item>
<item><title>Script</title><link>javascript:alert(1)</link><pubDate>Tue, 22 Dec 2026 13:00:00 +0800</pubDate></item>
<item><title>No date</title><link>https://www.mof.gov.my/b</link></item></channel></rss>""".encode()


class Feeds(unittest.TestCase):
    ENTRY = {"id": "m", "publisher": "M", "name": "M", "language": "en", "kind": "rss", "enabled": True, "host": "mof.gov.my", "homepage": "https://mof.gov.my", "url": "https://mof.gov.my/f"}

    def test_rss_keeps_only_dated_publisher_links(self):
        # 23:30 UTC is already the next day in Malaysia
        self.assertEqual(feeds.parse_rss(RSS, "mof.gov.my"), [{"title": "GDP & jobs", "url": "https://www.mof.gov.my/a", "date": "2026-12-23"}])

    def test_dtd_refused(self):
        with self.assertRaises(ValueError):
            feeds.parse_rss(b"<!DOCTYPE x><rss/>", "mof.gov.my")

    def test_dosm_year_follows_list_order(self):
        row = '<div id="latest-release-item-{0}"><a href="/r/{0}"><h5><i></i> {1} </h5><h5><i></i> T{0} </h5></a></div>'
        body = "".join(row.format(i, d) for i, d in enumerate(["4 January", "30 December", "2 January", "31 December"])).encode()
        got = feeds.parse_dosm_releases(body, "dosm.gov.my", "https://www.dosm.gov.my/", datetime.date(2027, 1, 5))
        self.assertEqual([g["date"] for g in got], ["2027-01-04", "2026-12-30", "2026-01-02", "2025-12-31"])

    def test_failure_keeps_previous_items(self):
        prev = {"feeds": [{"id": "m", "fetchedAt": "2026-12-01T00:00:00Z"}], "items": [{"feed": "m", "title": "t", "url": "u", "date": "2026-12-01"}]}
        with mock.patch.object(feeds, "_get", side_effect=OSError("down")):
            doc = feeds.fetch([self.ENTRY], prev, lambda m: None)
        self.assertEqual((doc["items"], doc["feeds"][0]["status"], doc["feeds"][0]["fetchedAt"]), (prev["items"], "stale", "2026-12-01T00:00:00Z"))


class Published(unittest.TestCase):
    def test_every_published_series_is_valid(self):
        for f in ("opendosm.json", "worldbank.json"):
            with open(os.path.join(ROOT, "public", "data", f)) as fh:
                for s in json.load(fh)["series"]:
                    self.assertEqual(validate_series(s)[1], [], s["id"])
                    self.assertTrue(s.get("retrievedAt"), s["id"])

    def test_published_headlines_are_linked_and_dated(self):
        with open(os.path.join(ROOT, "public", "data", "feeds.json")) as fh:
            doc = json.load(fh)
        ids = {f["id"] for f in doc["feeds"]}
        for i in doc["items"]:
            self.assertIn(i["feed"], ids)
            self.assertRegex(i["url"], r"^https://")
            self.assertRegex(i["date"], r"^\d{4}-\d{2}-\d{2}$")


if __name__ == "__main__":
    unittest.main()
