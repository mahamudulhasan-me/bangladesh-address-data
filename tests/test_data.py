import csv
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


class TestData(unittest.TestCase):
    def test_counts(self):
        self.assertEqual(len(load("divisions.json")), 8)
        self.assertEqual(len(load("districts.json")), 64)
        self.assertEqual(len(load("upazilas.json")), 495)
        self.assertEqual(len(load("city_corporations.json")), 12)
        self.assertEqual(len(load("addresses.json")), 507)

    def test_no_duplicate_ids_or_paths(self):
        units = (load("divisions.json") + load("districts.json")
                 + load("upazilas.json") + load("city_corporations.json"))
        self.assertEqual(len({u["id"] for u in units}), len(units))
        self.assertEqual(len({u["path"] for u in units}), len(units))

    def test_bangla_search_anchor(self):
        hits = [u for u in load("upazilas.json") if "গোবিন্দগঞ্জ" in u["name_bn"]]
        self.assertEqual([h["path"] for h in hits], ["rangpur/gaibandha/gobindaganj"])

    def test_csv_parity(self):
        with (ROOT / "data" / "csv" / "addresses.csv").open(encoding="utf-8") as handle:
            self.assertEqual(len(list(csv.DictReader(handle))), 507)


if __name__ == "__main__":
    unittest.main()
