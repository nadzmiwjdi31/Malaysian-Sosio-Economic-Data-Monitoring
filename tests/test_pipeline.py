import json, os, sys, unittest
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(ROOT, "pipeline"))
from common import make_series, validate_series
from connectors import opendosm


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


class Published(unittest.TestCase):
    def test_every_published_series_is_valid(self):
        for f in ("opendosm.json", "worldbank.json"):
            with open(os.path.join(ROOT, "public", "data", f)) as fh:
                for s in json.load(fh)["series"]:
                    self.assertEqual(validate_series(s)[1], [], s["id"])
                    self.assertTrue(s.get("retrievedAt"), s["id"])


if __name__ == "__main__":
    unittest.main()
