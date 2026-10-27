"""Assembling a chart into the payload a reading is written from.

The shape here matters more than it looks. Everything the language model is
allowed to say has to arrive through this function, and anything absent from
the payload is a thing the model must not assert. Personal identifiers are
deliberately not carried through: the writer needs a chart and a first name,
never a birth certificate.
"""

from __future__ import annotations

from datetime import datetime, timezone

from .constants import SIGNS, SIGN_LORDS, TEMPERAMENT
from .dasha import periods_at, upcoming_changes
from .ephemeris import Chart, lagna_sensitivity, nakshatra_detail
from .jaimini import chara_karakas, spouse_signature
from .koshas import KOSHA_META, kosha_profile


def position_payload(chart: Chart) -> list[dict]:
    rows = []
    if chart.lagna is not None:
        rows.append({
            "body": "Lagna", "degree": chart.lagna.dms,
            "longitude": round(chart.lagna.longitude, 4),
            "sign": chart.lagna.sign, "nakshatra": chart.lagna.nakshatra,
            "pada": chart.lagna.pada, "house": None, "retrograde": False,
            "navamsa_sign": chart.lagna.navamsa_sign,
            "vargottama": chart.lagna.vargottama, "dignity": None,
            "temperament": TEMPERAMENT[chart.lagna.nakshatra],
        })
    for body in ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"]:
        p = chart.positions[body]
        rows.append({
            "body": body, "degree": p.dms, "longitude": round(p.longitude, 4),
            "sign": p.sign, "nakshatra": p.nakshatra, "pada": p.pada,
            "house": p.house, "retrograde": p.retrograde,
            "navamsa_sign": p.navamsa_sign, "vargottama": p.vargottama,
            "dignity": p.dignity, "temperament": TEMPERAMENT[p.nakshatra],
        })
    return rows


def house_payload(chart: Chart) -> list[dict] | None:
    if not chart.has_birth_time:
        return None
    out = []
    for h in range(1, 13):
        sign_idx = (chart.lagna_sign_index + h - 1) % 12
        out.append({
            "house": h, "sign": SIGNS[sign_idx], "lord": SIGN_LORDS[sign_idx],
            "occupants": sorted(b for b, p in chart.positions.items() if p.house == h),
        })
    return out


def chart_context(chart: Chart, *, first_name: str | None = None,
                  as_of: datetime | None = None) -> dict:
    """The complete, PII-reduced payload a reading may be written from."""
    as_of = as_of or datetime.now(timezone.utc)
    moon = chart.positions["Moon"]
    moon_star = nakshatra_detail(moon.nakshatra_index)

    return {
        "identity": {"first_name": first_name},
        "computation": {
            "system": "sidereal",
            "ayanamsa": "Lahiri",
            "ayanamsa_value": round(chart.ayanamsa, 6),
            "houses": "whole-sign",
            "node_type": chart.node_type,
            "ephemeris": "Swiss Ephemeris",
            "julian_day": round(chart.jd, 6),
            "utc": chart.utc.isoformat(),
            "has_birth_time": chart.has_birth_time,
        },
        "lagna": None if chart.lagna is None else {
            "degree": chart.lagna.dms, "sign": chart.lagna.sign,
            "nakshatra": chart.lagna.nakshatra, "pada": chart.lagna.pada,
            "lord": SIGN_LORDS[chart.lagna.sign_index],
            "sensitivity": lagna_sensitivity(chart),
        },
        "positions": position_payload(chart),
        "houses": house_payload(chart),
        "moon": {
            "sign": moon.sign, "degree": moon.dms,
            "nakshatra": moon_star,
            "dispositor": SIGN_LORDS[moon.sign_index],
            "navamsa_sign": moon.navamsa_sign,
        },
        "karakas": [k.to_dict() for k in chara_karakas(chart)],
        "spouse_signature": spouse_signature(chart),
        "koshas": kosha_profile(chart),
        "kosha_reference": KOSHA_META,
        "period": periods_at(moon.longitude, chart.utc, as_of),
        "upcoming": upcoming_changes(moon.longitude, chart.utc, as_of),
        "vargottama": sorted(b for b, p in chart.positions.items() if p.vargottama),
    }
