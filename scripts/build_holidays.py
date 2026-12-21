#!/usr/bin/env python3
"""Generate and verify French metropolitan public-holiday fixtures.

The movable feasts use the Anonymous Gregorian computus for Easter Sunday,
then Easter Monday (+1 day), Ascension (+39 days) and Whit Monday (+50 days).
The generated dates are checked against the independently downloaded Etalab
reference in tests/fixtures/holidays-reference.json; no network is needed for
the normal build or test run.
"""

from __future__ import annotations

import argparse
from datetime import date, timedelta
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
YEARS = (2026, 2027)
OUTPUTS = (
    ROOT / "data" / "holidays.json",
    ROOT / "tests" / "fixtures" / "holidays.json",
)
REFERENCE = ROOT / "tests" / "fixtures" / "holidays-reference.json"


def easter_sunday(year: int) -> date:
    """Return Easter Sunday using the Anonymous Gregorian algorithm."""
    a = year % 19
    b, c = divmod(year, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    month, day = divmod(h + l - 7 * m + 114, 31)
    return date(year, month, day + 1)


def holidays_for_year(year: int) -> list[str]:
    easter = easter_sunday(year)
    values = [
        date(year, 1, 1),
        easter + timedelta(days=1),
        date(year, 5, 1),
        date(year, 5, 8),
        easter + timedelta(days=39),
        easter + timedelta(days=50),
        date(year, 7, 14),
        date(year, 8, 15),
        date(year, 11, 1),
        date(year, 11, 11),
        date(year, 12, 25),
    ]
    return [value.isoformat() for value in sorted(values)]


def expected() -> dict[str, list[str]]:
    return {str(year): holidays_for_year(year) for year in YEARS}


def serialized(values: dict[str, list[str]]) -> str:
    return json.dumps(values, ensure_ascii=False, indent=2) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify outputs and the independent reference without writing")
    args = parser.parse_args()
    values = expected()
    errors: list[str] = []

    reference = json.loads(REFERENCE.read_text(encoding="utf-8"))
    for year, dates in values.items():
        reference_dates = sorted(reference["years"][year])
        if dates != reference_dates:
            errors.append(f"{year}: generated dates differ from Etalab reference: {dates} != {reference_dates}")

    for path in OUTPUTS:
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != serialized(values):
                errors.append(f"stale or missing fixture: {path.relative_to(ROOT)}")
        else:
            path.write_text(serialized(values), encoding="utf-8")

    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print(f"Verified {sum(len(value) for value in values.values())} holidays for {', '.join(values)} against Etalab reference.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
