"""Vimshottari dasha.

The Moon's position inside its nakshatra fixes both the starting lord and how
much of that first period had already elapsed at birth. Everything after that
is proportional arithmetic on a 120-year cycle.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from .constants import (
    NAKSHATRA_ARC, SIDEREAL_YEAR_DAYS, VIMSHOTTARI_ORDER,
    VIMSHOTTARI_TOTAL, VIMSHOTTARI_YEARS, nakshatra_index,
)


@dataclass
class Period:
    level: str          # "mahadasha" | "antardasha" | "pratyantardasha"
    lord: str
    start: datetime
    end: datetime

    @property
    def years(self) -> float:
        return (self.end - self.start).total_seconds() / (SIDEREAL_YEAR_DAYS * 86400)

    def contains(self, when: datetime) -> bool:
        return self.start <= when < self.end

    def elapsed_fraction(self, when: datetime) -> float:
        span = (self.end - self.start).total_seconds()
        if span <= 0:
            return 0.0
        return min(1.0, max(0.0, (when - self.start).total_seconds() / span))

    def to_dict(self) -> dict:
        return {
            "level": self.level,
            "lord": self.lord,
            "start": self.start.isoformat(),
            "end": self.end.isoformat(),
            "years": round(self.years, 4),
        }


def _sequence_from(lord: str) -> list[str]:
    i = VIMSHOTTARI_ORDER.index(lord)
    return VIMSHOTTARI_ORDER[i:] + VIMSHOTTARI_ORDER[:i]


def _years_to_delta(years: float) -> timedelta:
    return timedelta(days=years * SIDEREAL_YEAR_DAYS)


def mahadasha_timeline(moon_longitude: float, birth_utc: datetime,
                       cycles: int = 2) -> list[Period]:
    """Full mahadasha sequence, covering ``cycles`` x 120 years from birth.

    The first period is partial: it began before birth and only its balance is
    lived. Its notional start is kept so that elapsed fractions stay honest.
    """
    n_idx = nakshatra_index(moon_longitude)
    start_lord = VIMSHOTTARI_ORDER[n_idx % 9]

    travelled = (moon_longitude % NAKSHATRA_ARC) / NAKSHATRA_ARC
    full_years = VIMSHOTTARI_YEARS[start_lord]
    balance_years = full_years * (1.0 - travelled)

    first = Period(
        "mahadasha", start_lord,
        birth_utc - _years_to_delta(full_years - balance_years),
        birth_utc + _years_to_delta(balance_years),
    )
    periods = [first]
    cursor = first.end

    order = _sequence_from(start_lord)
    for step in range(1, cycles * len(order) + 1):
        lord = order[step % len(order)]
        span = _years_to_delta(VIMSHOTTARI_YEARS[lord])
        periods.append(Period("mahadasha", lord, cursor, cursor + span))
        cursor = cursor + span
    return periods


def _subdivide(parent: Period, level: str) -> list[Period]:
    """Split a period into its nine sub-periods, in Vimshottari proportion."""
    span = parent.end - parent.start
    out: list[Period] = []
    cursor = parent.start
    for lord in _sequence_from(parent.lord):
        share = VIMSHOTTARI_YEARS[lord] / VIMSHOTTARI_TOTAL
        sub_span = timedelta(seconds=span.total_seconds() * share)
        out.append(Period(level, lord, cursor, cursor + sub_span))
        cursor = cursor + sub_span
    return out


def periods_at(moon_longitude: float, birth_utc: datetime,
               when: datetime | None = None, depth: int = 3) -> dict:
    """The mahadasha / antardasha / pratyantardasha running at ``when``."""
    when = when or datetime.now(timezone.utc)
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)

    timeline = mahadasha_timeline(moon_longitude, birth_utc)
    maha = next((p for p in timeline if p.contains(when)), None)
    if maha is None:
        maha = timeline[-1]

    result: dict = {"mahadasha": maha.to_dict()}
    result["mahadasha"]["elapsed"] = round(maha.elapsed_fraction(when), 4)

    if depth >= 2:
        antars = _subdivide(maha, "antardasha")
        antar = next((p for p in antars if p.contains(when)), antars[-1])
        result["antardasha"] = antar.to_dict()
        result["antardasha"]["elapsed"] = round(antar.elapsed_fraction(when), 4)
        if depth >= 3:
            pratys = _subdivide(antar, "pratyantardasha")
            praty = next((p for p in pratys if p.contains(when)), pratys[-1])
            result["pratyantardasha"] = praty.to_dict()

    result["as_of"] = when.isoformat()
    return result


def upcoming_changes(moon_longitude: float, birth_utc: datetime,
                     when: datetime | None = None, count: int = 3) -> list[dict]:
    """The next few period boundaries — the dates a reading may legitimately name."""
    when = when or datetime.now(timezone.utc)
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)

    timeline = mahadasha_timeline(moon_longitude, birth_utc)
    maha = next((p for p in timeline if p.contains(when)), timeline[-1])
    boundaries: list[dict] = []

    for antar in _subdivide(maha, "antardasha"):
        if antar.start > when:
            boundaries.append({
                "level": "antardasha", "lord": antar.lord,
                "begins": antar.start.isoformat(),
            })
    for m in timeline:
        if m.start > when:
            boundaries.append({
                "level": "mahadasha", "lord": m.lord,
                "begins": m.start.isoformat(),
            })
    boundaries.sort(key=lambda b: b["begins"])
    return boundaries[:count]
