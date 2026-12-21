import json
import math
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "parking-options.json"


def haversine(lat1, lon1, lat2, lon2):
    radius = 6371008.8
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = phi2 - phi1
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


class SourceDataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(DATA.read_text(encoding="utf-8"))
        cls.options = cls.data["options"]

    def test_unique_ids_and_supported_categories(self):
        ids = [option["id"] for option in self.options]
        self.assertEqual(len(ids), len(set(ids)))
        for option in self.options:
            self.assertIn(option["category"], {"limited-free", "time-rule", "paid-fallback"})
            self.assertIn(option["status"], {"official-confirmed", "official-dated"})

    def test_required_fields_and_location_bounds(self):
        required = {
            "id", "name", "category", "address", "location", "distanceMeters",
            "distanceBasis", "summary", "freeCondition", "paidCondition",
            "limitations", "availability", "status", "sources", "checkedAt", "route",
        }
        for option in self.options:
            self.assertTrue(required <= option.keys(), option["id"])
            self.assertGreaterEqual(option["location"]["lat"], -90)
            self.assertLessEqual(option["location"]["lat"], 90)
            self.assertGreaterEqual(option["location"]["lon"], -180)
            self.assertLessEqual(option["location"]["lon"], 180)
            self.assertIsInstance(option["limitations"], list)
            self.assertTrue(option["limitations"])
            self.assertIn("inconnue", option["availability"].lower())
            date.fromisoformat(option["checkedAt"])

    def test_distances_match_station_haversine(self):
        station = self.data["station"]
        for option in self.options:
            expected = haversine(
                station["lat"], station["lon"],
                option["location"]["lat"], option["location"]["lon"],
            )
            self.assertAlmostEqual(option["distanceMeters"], round(expected), delta=1, msg=option["id"])
            self.assertIn("à vol d’oiseau", option["distanceBasis"].lower())

    def test_every_option_has_dated_https_sources_and_route(self):
        for option in self.options:
            self.assertTrue(option["sources"])
            for source in option["sources"]:
                self.assertTrue(source["url"].startswith("https://"))
                self.assertTrue(source["publisher"])
                self.assertTrue(source["title"])
                self.assertTrue(source["licence"])
                self.assertTrue(source["supports"])
                date.fromisoformat(source["checkedAt"])
            route = option["route"]
            self.assertTrue(route["url"].startswith("https://"))
            self.assertIn(str(option["location"]["lat"]), route["url"])
            self.assertIn(str(option["location"]["lon"]), route["url"])

    def test_no_unresolved_or_arcgis_records_are_recommendations(self):
        for option in self.options:
            serialized = json.dumps(option, ensure_ascii=False).lower()
            self.assertNotIn("unresolved-excluded", serialized, option["id"])
            self.assertNotIn("arcgis", serialized, option["id"])
            self.assertNotIn("fee=no", serialized, option["id"])

    def test_paid_fallback_is_never_presented_as_free(self):
        for option in self.options:
            if option["category"] == "paid-fallback":
                self.assertIsNone(option["freeCondition"], option["id"])
                self.assertNotIn("gratuit", option["badge"].lower(), option["id"])
        sceaux = next(option for option in self.options if option["id"] == "parking-sceaux")
        self.assertEqual(sceaux["category"], "paid-fallback")
        self.assertTrue(any("contradic" in item.lower() for item in sceaux["limitations"]))

    def test_street_recommendations_use_explicit_segments(self):
        ids = {option["id"] for option in self.options}
        self.assertIn("rue-noailles-673668471", ids)
        self.assertIn("rue-limoges-22696292", ids)
        self.assertNotIn("rue-vergennes", ids)
        exclusions = {item["id"]: item for item in self.data.get("exclusions", [])}
        self.assertIn("rue-vergennes", exclusions)
        self.assertIn("parking:both=no", exclusions["rue-vergennes"]["reason"])
        self.assertIn("tandis que", exclusions["rue-vergennes"]["reason"])

    def test_static_option_html_matches_curated_json(self):
        import subprocess
        result = subprocess.run(
            ["python3", str(ROOT / "scripts" / "build_options.py"), "--check"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_holiday_fixtures_have_eleven_unique_valid_dates(self):
        fixtures = json.loads((ROOT / "tests" / "fixtures" / "holidays.json").read_text())
        self.assertEqual(set(fixtures), {"2026", "2027"})
        for year, values in fixtures.items():
            self.assertEqual(len(values), 11)
            self.assertEqual(len(values), len(set(values)))
            for value in values:
                self.assertEqual(date.fromisoformat(value).year, int(year))
        self.assertIn("2026-04-06", fixtures["2026"])
        self.assertIn("2026-05-14", fixtures["2026"])
        self.assertIn("2026-05-25", fixtures["2026"])
        self.assertIn("2027-03-29", fixtures["2027"])
        self.assertIn("2027-05-06", fixtures["2027"])
        self.assertIn("2027-05-17", fixtures["2027"])


if __name__ == "__main__":
    unittest.main()
