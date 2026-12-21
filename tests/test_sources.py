import json
import math
import re
import subprocess
import unittest
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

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
            "limitations", "availability", "badge", "accessType", "status", "sources", "checkedAt", "route",
        }
        for option in self.options:
            self.assertTrue(required <= option.keys(), option["id"])
            self.assertIsInstance(option["id"], str)
            self.assertRegex(option["id"], r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
            self.assertIsInstance(option["name"], str)
            self.assertTrue(option["name"].strip())
            self.assertIsInstance(option["address"], str)
            self.assertTrue(option["address"].strip())
            self.assertIsInstance(option["summary"], str)
            self.assertTrue(option["summary"].strip())
            self.assertIsInstance(option["distanceBasis"], str)
            self.assertTrue(option["distanceBasis"].strip())
            self.assertIsInstance(option["distanceMeters"], int)
            self.assertNotIsInstance(option["distanceMeters"], bool)
            self.assertGreaterEqual(option["distanceMeters"], 0)
            self.assertIsInstance(option["location"], dict)
            self.assertTrue({"lat", "lon"} <= option["location"].keys())
            self.assertIsInstance(option["location"]["lat"], (int, float))
            self.assertIsInstance(option["location"]["lon"], (int, float))
            self.assertGreaterEqual(option["location"]["lat"], -90)
            self.assertLessEqual(option["location"]["lat"], 90)
            self.assertGreaterEqual(option["location"]["lon"], -180)
            self.assertLessEqual(option["location"]["lon"], 180)
            self.assertIsInstance(option["limitations"], list)
            self.assertTrue(option["limitations"])
            self.assertTrue(all(isinstance(item, str) and item.strip() for item in option["limitations"]))
            self.assertRegex(option["limitations"][0].lower(), r"ancien|daté|divergen|panneaux|signalisation|actualité|validité|autorisation")
            self.assertIsInstance(option["availability"], str)
            self.assertIn("inconnue", option["availability"].lower())
            self.assertIsInstance(option["badge"], str)
            self.assertTrue(option["badge"].strip())
            self.assertIsInstance(option["accessType"], str)
            self.assertTrue(option["accessType"].strip())
            self.assertIn(option["category"], {"limited-free", "time-rule", "paid-fallback"})
            self.assertIn(option["status"], {"official-confirmed", "official-dated"})
            if option["freeCondition"] is not None:
                self.assertIsInstance(option["freeCondition"], str)
                self.assertTrue(option["freeCondition"].strip())
            if option["category"] == "limited-free":
                self.assertIsInstance(option["freeCondition"], str)
                self.assertTrue(option["freeCondition"].strip())
            self.assertTrue(option["paidCondition"] is None or (isinstance(option["paidCondition"], str) and option["paidCondition"].strip()))
            self.assertIsInstance(option["sources"], list)
            self.assertTrue(option["sources"])
            date.fromisoformat(option["checkedAt"])
            self.assertIsInstance(option["route"], dict)
            self.assertTrue({"provider", "url"} <= option["route"].keys())
            self.assertIsInstance(option["route"]["provider"], str)
            self.assertTrue(option["route"]["provider"].strip())

    def test_station_metadata_is_explicit_and_reproducible(self):
        station = self.data["station"]
        self.assertTrue({"name", "lat", "lon", "source"} <= station.keys())
        self.assertTrue(station["name"].strip())
        self.assertEqual(station["lat"], 48.7954702)
        self.assertEqual(station["lon"], 2.1355157)
        self.assertIn("3497428295", station["source"])
        self.assertIn("6371008.8", self.data["distanceMethod"])
        self.assertIn("boîte englobante", self.data["distanceMethod"])
        date.fromisoformat(self.data["checkedAt"])

    def test_distances_match_station_haversine(self):
        station = self.data["station"]
        for option in self.options:
            expected = haversine(
                station["lat"], station["lon"],
                option["location"]["lat"], option["location"]["lon"],
            )
            self.assertAlmostEqual(option["distanceMeters"], round(expected), delta=1, msg=option["id"])
            self.assertIn("3497428295", option["distanceBasis"])
            self.assertIn("à vol d’oiseau", option["distanceBasis"].lower())
            source_urls = {source["url"] for source in option["sources"]}
            osm_ways = {
                match.group(1)
                for url in source_urls
                if (match := re.search(r"openstreetmap\.org/way/(\d+)", url))
            }
            for way in osm_ways:
                self.assertIn(f"way {way}", option["distanceBasis"], option["id"])
            if option["category"] == "time-rule":
                self.assertIn("boîte englobante du tronçon", option["distanceBasis"].lower())
            elif osm_ways:
                self.assertIn("boîte englobante de l’emprise", option["distanceBasis"].lower())

    def test_location_methods_and_bounding_box_centres_are_reproducible(self):
        for option in self.options:
            location = option["location"]
            self.assertEqual(location.get("method"), "osm-way-bbox-centre", option["id"])
            bounds = location.get("bounds")
            self.assertIsInstance(bounds, dict, option["id"])
            self.assertEqual(set(bounds), {"south", "north", "west", "east"}, option["id"])
            self.assertTrue(all(isinstance(value, (int, float)) and not isinstance(value, bool) for value in bounds.values()), option["id"])
            self.assertLess(bounds["south"], bounds["north"], option["id"])
            self.assertLess(bounds["west"], bounds["east"], option["id"])
            expected_lat = round((bounds["south"] + bounds["north"]) / 2, 7)
            expected_lon = round((bounds["west"] + bounds["east"]) / 2, 7)
            self.assertEqual(location["lat"], expected_lat, option["id"])
            self.assertEqual(location["lon"], expected_lon, option["id"])
            self.assertIn("boîte englobante", option["distanceBasis"].lower(), option["id"])

    def test_every_option_has_dated_https_sources_and_route(self):
        for option in self.options:
            self.assertTrue(option["sources"])
            for source in option["sources"]:
                self.assertIsInstance(source, dict)
                self.assertTrue({"id", "publisher", "title", "url", "documentDate", "checkedAt", "licence", "supports", "reuseDecisionId"} <= source.keys())
                self.assertRegex(source["id"], r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
                self.assertTrue(source["url"].startswith("https://"))
                self.assertIsInstance(source["publisher"], str)
                self.assertTrue(source["publisher"].strip())
                self.assertIsInstance(source["title"], str)
                self.assertTrue(source["title"].strip())
                self.assertTrue(source["documentDate"] is None or (isinstance(source["documentDate"], str) and source["documentDate"].strip()))
                self.assertIsInstance(source["licence"], str)
                self.assertTrue(source["licence"].strip())
                self.assertIsInstance(source["supports"], list)
                self.assertTrue(source["supports"])
                self.assertTrue(all(isinstance(item, str) and item.strip() for item in source["supports"]))
                date.fromisoformat(source["checkedAt"])
            route = option["route"]
            self.assertIsInstance(route["url"], str)
            self.assertTrue(route["url"].startswith("https://"))
            self.assertIn(str(option["location"]["lat"]), route["url"])
            self.assertIn(str(option["location"]["lon"]), route["url"])

    def test_source_ids_and_reuse_decisions_are_explicit_and_resolvable(self):
        decisions = self.data.get("reuseDecisions", [])
        decision_ids = [item.get("id") for item in decisions]
        self.assertEqual(len(decision_ids), len(set(decision_ids)))
        self.assertTrue(decision_ids)
        decision_map = {item["id"]: item for item in decisions}
        for decision in decisions:
            self.assertTrue({"id", "scope", "basis", "decidedAt", "decidedBy", "source"} <= decision.keys(), decision.get("id"))
            self.assertRegex(decision["id"], r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
            self.assertTrue(decision["scope"].strip())
            self.assertTrue(decision["basis"].strip())
            self.assertTrue(decision["decidedBy"].strip())
            date.fromisoformat(decision["decidedAt"])
            self.assertTrue(decision["source"] is None or decision["source"].startswith("https://"))
        source_ids = []
        for option in self.options:
            option_source_ids = set()
            for source in option["sources"]:
                source_ids.append(source["id"])
                self.assertNotIn(source["id"], option_source_ids, source["id"])
                option_source_ids.add(source["id"])
                self.assertIn(source["reuseDecisionId"], decision_map, source["id"])
        for source_id in ("versailles-reglement", "versailles-tarifs"):
            self.assertIn(source_id, source_ids)

    def test_no_arcgis_or_unqualified_fee_records_are_recommendations(self):
        for option in self.options:
            serialized = json.dumps(option, ensure_ascii=False).lower()
            self.assertNotIn("arcgis", serialized, option["id"])
            self.assertNotIn("fee=no", serialized, option["id"])

    def test_paid_fallback_is_never_presented_as_free(self):
        for option in self.options:
            if option["category"] == "paid-fallback":
                self.assertIsNone(option["freeCondition"], option["id"])
                self.assertNotIn("gratuit", option["badge"].lower(), option["id"])
        sceaux = next(option for option in self.options if option["id"] == "parking-sceaux")
        self.assertEqual(sceaux["category"], "paid-fallback")
        self.assertTrue(any("divergen" in item.lower() or "contradic" in item.lower() for item in sceaux["limitations"]))
        self.assertTrue(any("article 3" in item.lower() for item in sceaux["limitations"]))
        self.assertIn("2,20 €", sceaux["paidCondition"])
        self.assertIn("4,80 €", sceaux["paidCondition"])
        self.assertIn("7,60 €", sceaux["paidCondition"])

    def test_unauthorised_operator_content_is_excluded_from_shipped_files(self):
        # Assert the exclusion structurally without embedding the excluded
        # operator's name, domain, address, coordinates, hours or tariffs.
        shipped_paths = [
            "data/parking-options.json", "index.html", "assets/app.js", "assets/rules.js",
            "README.md", "PRODUCT.md", "DESIGN.md", "tests/test_sources.py",
            "specs/001-versailles-chantiers/research.md",
            "specs/001-versailles-chantiers/data-model.md",
        ]
        shipped_text = "\n".join(
            (ROOT / relative).read_text(encoding="utf-8").lower()
            for relative in shipped_paths
        )
        # Structural checks use an allowlist of known public hosts; no excluded
        # operator name, domain, address, coordinates, hours or tariffs are copied.
        allowed_hosts = {
            "paiementenligne.versailles.fr", "www.versailles.fr",
            "www.openstreetmap.org", "www.google.com", "www.data.gouv.fr",
            "www.legifrance.gouv.fr", "www.service-public.fr",
        }
        urls = re.findall(r"https://[a-z0-9.-]+(?::\d+)?(?:/[^\s\"'<>`]*)?", shipped_text)
        hosts = {urlsplit(url.rstrip(".,;:")).hostname for url in urls}
        self.assertTrue(hosts <= allowed_hosts, sorted(hosts - allowed_hosts))
        exclusion_ids = {item["id"] for item in self.data.get("exclusions", [])}
        self.assertIn("underground-operator-excluded", exclusion_ids)
        self.assertNotIn("underground-operator-excluded", {option["id"] for option in self.options})
        decision_ids = {item["id"] for item in self.data.get("reuseDecisions", [])}
        self.assertIn("underground-operator-excluded", decision_ids)
        self.assertNotIn("underground-operator-excluded", {
            source["reuseDecisionId"]
            for option in self.options
            for source in option["sources"]
        })
        excluded = next(item for item in self.data["exclusions"] if item["id"] == "underground-operator-excluded")
        self.assertEqual(excluded.get("sources"), [])
        self.assertNotRegex(excluded["reason"], r"https?://|\d+[,. ]\d+\s*€")

    def test_street_recommendations_use_explicit_segments(self):
        ids = {option["id"] for option in self.options}
        self.assertIn("rue-noailles-673668471", ids)
        self.assertIn("rue-limoges-22696292", ids)
        self.assertNotIn("rue-vergennes", ids)
        exclusions = {item["id"]: item for item in self.data.get("exclusions", [])}
        self.assertEqual(len(exclusions), len(self.data.get("exclusions", [])))
        for exclusion in exclusions.values():
            self.assertIsInstance(exclusion, dict)
            self.assertTrue({"id", "reason"} <= exclusion.keys())
            self.assertRegex(exclusion["id"], r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
            self.assertIsInstance(exclusion["reason"], str)
            self.assertTrue(exclusion["reason"].strip())
            self.assertIsInstance(exclusion.get("sources", []), list)
            self.assertTrue(all(isinstance(url, str) and url.startswith("https://") for url in exclusion.get("sources", [])))
        self.assertIn("rue-vergennes", exclusions)
        self.assertIn("parking:both=no", exclusions["rue-vergennes"]["reason"])
        self.assertIn("tandis que", exclusions["rue-vergennes"]["reason"])

    def test_static_option_html_matches_curated_json(self):
        result = subprocess.run(
            ["python3", str(ROOT / "scripts" / "build_options.py"), "--check"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_options_match_explicit_editorial_list_and_distance_order(self):
        expected = {
            "rue-noailles-673668471", "parking-sceaux",
            "rue-limoges-22696292", "parking-europe",
        }
        self.assertEqual({option["id"] for option in self.options}, expected)
        distances = [option["distanceMeters"] for option in self.options]
        self.assertEqual(distances, sorted(distances))
        self.assertTrue(all(distance >= 0 for distance in distances))

    def test_runtime_payload_stays_below_planned_budget(self):
        paths = [
            "index.html", "assets/styles.css", "assets/app.js", "assets/rules.js",
            "data/parking-options.json", "data/holidays.json",
        ]
        total = sum((ROOT / path).stat().st_size for path in paths)
        self.assertLess(total, 500 * 1024)
        self.assertGreater(total, 0)

    def test_holiday_fixtures_match_reproducible_generator(self):
        fixtures = json.loads((ROOT / "tests" / "fixtures" / "holidays.json").read_text())
        self.assertEqual(set(fixtures), {"2026", "2027"})
        result = subprocess.run(
            ["python3", str(ROOT / "scripts" / "build_holidays.py"), "--check"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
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

    def test_runtime_holiday_fixtures_match_test_fixtures(self):
        runtime = json.loads((ROOT / "data" / "holidays.json").read_text(encoding="utf-8"))
        fixtures = json.loads((ROOT / "tests" / "fixtures" / "holidays.json").read_text(encoding="utf-8"))
        self.assertEqual(runtime, fixtures)


if __name__ == "__main__":
    unittest.main()
