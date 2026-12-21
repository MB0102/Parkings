#!/usr/bin/env python3
"""Generate the static option list from the curated, sourced JSON records."""

from __future__ import annotations

import argparse
from datetime import date
from html import escape
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "parking-options.json"
INDEX = ROOT / "index.html"

STATUS = {
    "limited-free": ("status-limited", "clock"),
    "time-rule": ("status-conditional", "warning"),
    "paid-fallback": ("status-conditional", "warning"),
}
ICONS = {
    "clock": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>',
    "warning": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.8 20h18.4Z"></path><path d="M12 9v5M12 17h.01"></path></svg>',
    "route": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 7-7 2-2 7Z"></path><path d="m13 13 4-4"></path></svg>',
}


MONTHS = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
]


def french_date(value: str) -> str:
    parsed = date.fromisoformat(value)
    return f"{parsed.day} {MONTHS[parsed.month - 1]} {parsed.year}"


def distance(value: int) -> tuple[str, str, str]:
    if value < 1000:
        return str(value), "m", f"Environ {value} mètres à vol d’oiseau"
    label = f"{value / 1000:.2f}".replace(".", ",")
    return label, "km", f"Environ {label} kilomètres à vol d’oiseau"


def render_option(option: dict) -> str:
    option_id = escape(option["id"], quote=True)
    name = escape(option["name"])
    number, unit, distance_label = distance(option["distanceMeters"])
    status_class, icon = STATUS[option["category"]]
    details: list[str] = []
    if option["freeCondition"]:
        label = "Période généralement hors redevance" if option["category"] == "time-rule" else "Condition de gratuité affichée"
        details.append(f'                <p><strong>{label} :</strong> {escape(option["freeCondition"])}</p>')
    if option["paidCondition"]:
        details.append(f'                <p><strong>Payant :</strong> {escape(option["paidCondition"])}</p>')
    limitations = "\n".join(
        f"                  <li>{escape(item)}</li>" for item in option["limitations"]
    )
    sources = "\n".join(
        "                  <li>"
        f'<a href="{escape(source["url"], quote=True)}" rel="external">{escape(source["publisher"])} : {escape(source["title"])}<span class="sr-only"> (site externe)</span></a>'
        f'<span>{escape(source["documentDate"] or "Date non indiquée")} · consulté le {escape(french_date(source["checkedAt"]))}</span>'
        "</li>"
        for source in option["sources"]
    )
    location_note = "centre de boîte englobante du tronçon, pas une place" if option["category"] == "time-rule" else "centre de boîte englobante de l’emprise, pas une place ni une entrée"
    street_note = f" · {location_note}" if option["location"].get("method") == "osm-way-bbox-centre" else ""
    return f'''        <li class="option-item" data-option-id="{option_id}" data-category="{escape(option["category"], quote=True)}">
          <div class="distance-marker" aria-label="{escape(distance_label, quote=True)}"><strong>{number}</strong><span>{unit}</span></div>
          <div class="option-main">
            <div class="option-topline">
              <span class="status {status_class}">{ICONS[icon]}{escape(option["badge"])}</span>
              <span class="option-type">{escape(option["accessType"])}</span>
            </div>
            <h3>{name}</h3>
            <p class="address">{escape(option["address"])}</p>
            <p class="option-summary">{escape(option["summary"])}</p>
            <p class="option-meta">Sources revérifiées le <time datetime="{escape(option["checkedAt"], quote=True)}">{escape(french_date(option["checkedAt"]))}</time></p>
            <details>
              <summary>Conditions, limites et sources</summary>
              <div class="detail-body">
{chr(10).join(details)}
                <ul class="limitation-list">
{limitations}
                </ul>
                <p class="availability">{escape(option["availability"])}</p>
                <ul class="source-links">
{sources}
                </ul>
              </div>
            </details>
            <div class="option-actions">
              <a class="route-link" data-route href="{escape(option["route"]["url"], quote=True)}" rel="external">
                {ICONS["route"]}
                Itinéraire<span class="sr-only"> vers {name} (site externe)</span>
              </a>
              <span class="distance-note">à vol d’oiseau{street_note}</span>
            </div>
          </div>
        </li>'''


CURATED_OPTION_IDS = (
    "rue-noailles-673668471",
    "parking-sceaux",
    "rue-limoges-22696292",
    "parking-europe",
)


def validate_selection(data: dict) -> None:
    """Enforce the explicit, non-exhaustive editorial list and evidence contract."""
    options = data["options"]
    option_ids = [option["id"] for option in options]
    if len(option_ids) != len(set(option_ids)):
        raise ValueError("Curated option IDs must be unique")
    if set(option_ids) != set(CURATED_OPTION_IDS):
        raise ValueError("Options differ from the explicitly reviewed editorial list")
    decision_ids = {item["id"] for item in data.get("reuseDecisions", [])}
    for option in options:
        if option["status"] not in {"official-confirmed", "official-dated"}:
            raise ValueError(f"Unconfirmed option cannot be rendered: {option['id']}")
        if not isinstance(option["distanceMeters"], int) or option["distanceMeters"] < 0:
            raise ValueError(f"Option lacks a non-negative integer distance: {option['id']}")
        if option["location"].get("method") != "osm-way-bbox-centre":
            raise ValueError(f"Option lacks reproducible OSM bounds: {option['id']}")
        if not option["limitations"]:
            raise ValueError(f"Option lacks material limitations: {option['id']}")
        official_sources = [
            source for source in option["sources"]
            if source["publisher"] == "Ville de Versailles"
            and source["documentDate"]
            and source["reuseDecisionId"] in decision_ids
        ]
        if not official_sources:
            raise ValueError(f"Option lacks dated official evidence and reuse decision: {option['id']}")


def render(html: str, data: dict) -> str:
    validate_selection(data)
    options = sorted(data["options"], key=lambda item: item["distanceMeters"])
    generated = "\n".join(render_option(option) for option in options)
    list_html = (
        '<ol class="option-list">\n'
        '        <!-- OPTIONS:START -->\n'
        f'{generated}\n'
        '        <!-- OPTIONS:END -->\n'
        '      </ol>'
    )
    html, list_count = re.subn(
        r'<ol class="option-list">.*?</ol>', lambda _: list_html, html, count=1, flags=re.DOTALL
    )
    html, count_count = re.subn(
        r'<span class="option-count">.*?</span>',
        f'<span class="option-count">{len(options)} options documentées</span>',
        html,
        count=1,
    )
    if list_count != 1 or count_count != 1:
        raise ValueError("Could not locate the option list and count in index.html")
    return html


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail instead of writing when index.html is stale")
    args = parser.parse_args()
    data = json.loads(DATA.read_text(encoding="utf-8"))
    current = INDEX.read_text(encoding="utf-8")
    expected = render(current, data)
    if args.check:
        if current != expected:
            print("index.html is stale; run python3 scripts/build_options.py", file=sys.stderr)
            return 1
        print(f"Option HTML matches {len(data['options'])} curated JSON records.")
        return 0
    INDEX.write_text(expected, encoding="utf-8")
    print(f"Generated {len(data['options'])} static options in index.html.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
