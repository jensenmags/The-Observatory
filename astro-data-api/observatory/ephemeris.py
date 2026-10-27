"""Swiss Ephemeris access, sidereal and whole-sign.

One module owns every call into ``swisseph``. Nothing else in the package
imports it, so the ayanamsa, the house system and the node convention are set
in exactly one place and cannot drift apart between endpoints.
"""

from __future__ import annotations

import os
import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import swisseph as swe

from .constants import (
    NAKSHATRA_NAMES, NAKSHATRAS, SIGNS, SIGN_LORDS, TEMPERAMENT,
    nakshatra_index, pada_of, sign_index,
)

EPHE_PATH = os.environ.get(
    "EPHE_PATH", os.path.join(os.path.dirname(os.path.dirname(__file__)), "ephe")
)

_PLANET_IDS = {
    "Sun": swe.SUN, "Moon": swe.MOON, "Mercury": swe.MERCURY, "Venus": swe.VENUS,
    "Mars": swe.MARS, "Jupiter": swe.JUPITER, "Saturn": swe.SATURN,
}

_init_lock = threading.Lock()
_initialised = False


def _ensure_init() -> None:
    """Point Swiss Ephemeris at the data files exactly once per process."""
    global _initialised
    if _initialised:
        return
    with _init_lock:
        if not _initialised:
            swe.set_ephe_path(EPHE_PATH)
            _initialised = True


class ChartError(ValueError):
    """Raised for input the caller can fix: bad timezone, unusable date."""


def julian_day(local_iso: str, tz_name: str) -> tuple[float, datetime]:
    """Convert a naive local birth timestamp plus an IANA zone to a Julian day.

    ``tz_name`` must be an IANA identifier ("America/New_York"), never an
    abbreviation. Abbreviations like "EST" are ambiguous across regions and
    carry no daylight-saving history, and an hour of error moves the rising
    sign, which moves every house, which invalidates the whole reading.
    """
    try:
        zone = ZoneInfo(tz_name)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise ChartError(
            f"Unknown timezone {tz_name!r}. Use an IANA name such as "
            "'America/New_York', not an abbreviation such as 'EST'."
        ) from exc

    try:
        naive = datetime.fromisoformat(local_iso)
    except ValueError as exc:
        raise ChartError(
            f"Could not read {local_iso!r} as a local date-time. "
            "Expected YYYY-MM-DDTHH:MM:SS."
        ) from exc

    if naive.tzinfo is not None:
        raise ChartError(
            "birth_datetime must be the local wall-clock time with no offset; "
            "the timezone is supplied separately."
        )

    local = naive.replace(tzinfo=zone)
    utc = local.astimezone(timezone.utc)
    jd = swe.julday(
        utc.year, utc.month, utc.day,
        utc.hour + utc.minute / 60.0 + utc.second / 3600.0,
    )
    return jd, utc


@dataclass
class Position:
    """One graha, placed."""

    body: str
    longitude: float           # sidereal, 0-360
    sign: str
    sign_index: int
    degree: float              # 0-30 within the sign
    nakshatra: str
    nakshatra_index: int
    pada: int
    retrograde: bool
    speed: float
    house: int | None = None   # whole-sign, 1-12; None without a birth time
    navamsa_sign: str | None = None
    navamsa_sign_index: int | None = None
    vargottama: bool = False
    dignity: str | None = None

    @property
    def dms(self) -> str:
        deg = int(self.degree)
        minutes = int(round((self.degree - deg) * 60))
        if minutes == 60:
            deg, minutes = deg + 1, 0
        return f"{deg}°{minutes:02d}'"

    @property
    def label(self) -> str:
        r = " ℞" if self.retrograde else ""
        return f"{self.body}{r} {self.dms} {self.sign} {self.nakshatra}"


@dataclass
class Chart:
    """A whole natal chart. ``has_birth_time`` gates everything angular."""

    name: str | None
    jd: float
    utc: datetime
    latitude: float
    longitude: float
    timezone: str
    has_birth_time: bool
    node_type: str
    ayanamsa: float
    positions: dict[str, Position] = field(default_factory=dict)
    lagna: Position | None = None
    lagna_sign_index: int | None = None

    def sign_of(self, body: str) -> str:
        return self.positions[body].sign

    def house_of(self, body: str) -> int | None:
        return self.positions[body].house

    def lord_of_house(self, house: int) -> str:
        """Ruler of the Nth whole-sign house from the lagna."""
        if self.lagna_sign_index is None:
            raise ChartError("Houses require a birth time.")
        return SIGN_LORDS[(self.lagna_sign_index + house - 1) % 12]

    def house_from_moon(self, body: str) -> int:
        moon = self.positions["Moon"].sign_index
        return (self.positions[body].sign_index - moon) % 12 + 1


def _dignity_of(body: str, longitude: float) -> str | None:
    from .constants import DEBILITATION, EXALTATION, MOOLATRIKONA, SIGN_LORDS

    idx = sign_index(longitude)
    within = longitude % 30.0
    if body in EXALTATION and EXALTATION[body][0] == idx:
        return "exalted"
    if body in DEBILITATION and DEBILITATION[body][0] == idx:
        return "debilitated"
    if body in MOOLATRIKONA:
        mt_sign, lo, hi = MOOLATRIKONA[body]
        if mt_sign == idx and lo <= within <= hi:
            return "moolatrikona"
    if SIGN_LORDS[idx] == body:
        return "own sign"
    return None


def navamsa_sign_index(longitude: float) -> int:
    """D9 sign, by the standard continuous rule.

    The navamsa divisions of the zodiac run continuously from Aries, so the
    sign is simply the 1/9-of-a-sign division counted from 0 Aries. This is
    equivalent to the movable/fixed/dual starting-point rule and avoids
    restating it.
    """
    return int((longitude % 360.0) // (30.0 / 9.0)) % 12


def _build_position(body: str, longitude: float, speed: float,
                    lagna_sign_index: int | None) -> Position:
    idx = sign_index(longitude)
    n_idx = nakshatra_index(longitude)
    nav = navamsa_sign_index(longitude)
    house = None if lagna_sign_index is None else (idx - lagna_sign_index) % 12 + 1
    return Position(
        body=body,
        longitude=longitude,
        sign=SIGNS[idx],
        sign_index=idx,
        degree=longitude % 30.0,
        nakshatra=NAKSHATRA_NAMES[n_idx],
        nakshatra_index=n_idx,
        pada=pada_of(longitude),
        retrograde=speed < 0,
        speed=speed,
        house=house,
        navamsa_sign=SIGNS[nav],
        navamsa_sign_index=nav,
        vargottama=(nav == idx),
        dignity=_dignity_of(body, longitude),
    )


def compute_chart(
    *,
    birth_datetime: str,
    timezone_name: str,
    latitude: float,
    longitude: float,
    has_birth_time: bool = True,
    node_type: str = "true",
    name: str | None = None,
) -> Chart:
    """Compute a full sidereal (Lahiri) whole-sign chart.

    ``node_type`` selects the lunar node convention. "true" follows the
    osculating node and is the default because it is what most Vedic software
    now reports; "mean" follows the smoothed node. The two differ by up to
    about 1.5 degrees, which is enough to change a nakshatra, so the choice is
    recorded on the chart and echoed in every response.
    """
    _ensure_init()

    if node_type not in ("true", "mean"):
        raise ChartError("node_type must be 'true' or 'mean'.")
    if not -90.0 <= latitude <= 90.0:
        raise ChartError("latitude must be between -90 and 90.")
    if not -180.0 <= longitude <= 180.0:
        raise ChartError("longitude must be between -180 and 180.")

    jd, utc = julian_day(birth_datetime, timezone_name)
    swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
    flags = swe.FLG_SWIEPH | swe.FLG_SIDEREAL | swe.FLG_SPEED

    lagna_sign = None
    lagna_pos = None
    if has_birth_time:
        # Whole-sign houses: the rising *sign* becomes the first house entire,
        # so only the ascendant degree is needed, not the cusp array.
        _, ascmc = swe.houses_ex(jd, latitude, longitude, b"W", swe.FLG_SIDEREAL)
        asc = ascmc[0] % 360.0
        lagna_sign = sign_index(asc)
        lagna_pos = _build_position("Lagna", asc, 0.0, lagna_sign)

    chart = Chart(
        name=name,
        jd=jd,
        utc=utc,
        latitude=latitude,
        longitude=longitude,
        timezone=timezone_name,
        has_birth_time=has_birth_time,
        node_type=node_type,
        ayanamsa=swe.get_ayanamsa_ut(jd),
        lagna=lagna_pos,
        lagna_sign_index=lagna_sign,
    )

    for body, pid in _PLANET_IDS.items():
        vals, _ = swe.calc_ut(jd, pid, flags)
        chart.positions[body] = _build_position(body, vals[0] % 360.0, vals[3], lagna_sign)

    node_id = swe.TRUE_NODE if node_type == "true" else swe.MEAN_NODE
    vals, _ = swe.calc_ut(jd, node_id, flags)
    rahu_lon = vals[0] % 360.0
    # The nodes are always retrograde in the sense that matters to a reader;
    # the true node's brief direct wobble is not a chart event, so both nodes
    # are reported retrograde rather than exposing an artefact of the model.
    chart.positions["Rahu"] = _build_position("Rahu", rahu_lon, -1.0, lagna_sign)
    chart.positions["Ketu"] = _build_position("Ketu", (rahu_lon + 180.0) % 360.0, -1.0, lagna_sign)

    return chart


def ascendant_at(jd: float, latitude: float, longitude: float) -> float:
    """The sidereal ascendant at an arbitrary moment, for sensitivity checks."""
    _ensure_init()
    swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
    _, ascmc = swe.houses_ex(jd, latitude, longitude, b"W", swe.FLG_SIDEREAL)
    return ascmc[0] % 360.0


def lagna_sensitivity(chart: Chart) -> dict | None:
    """How close the rising sign is to changing, expressed in minutes of birth time.

    The ascendant crosses a sign boundary roughly every two hours, but the rate
    varies a great deal with latitude and season, so it is measured here rather
    than assumed. This matters more than any other precision in the chart: a
    birth time wrong by a few minutes can move the lagna into the previous sign,
    which renumbers every house and invalidates most of a reading. A reader who
    is unsure of their birth time deserves to be told when they are near an
    edge, rather than handed a confident chart built on a guess.
    """
    if chart.lagna is None:
        return None

    minute = 1.0 / 1440.0
    later = ascendant_at(chart.jd + minute, chart.latitude, chart.longitude)
    rate = (later - chart.lagna.longitude) % 360.0   # degrees per minute, forward
    if rate <= 0 or rate > 1.0:
        rate = 0.25   # implausible reading near a pole; fall back to a typical rate

    within = chart.lagna.degree
    to_next = 30.0 - within
    return {
        "degrees_into_sign": round(within, 4),
        "degrees_to_next_sign": round(to_next, 4),
        "minutes_since_sign_change": int(within / rate),
        "minutes_until_sign_change": int(to_next / rate),
        "near_boundary": min(within, to_next) / rate <= 20.0,
        "note": (
            "The rising sign changes within 20 minutes of this birth time. If the "
            "time is uncertain by more than a few minutes, treat every house "
            "placement as provisional."
            if min(within, to_next) / rate <= 20.0
            else "The rising sign is stable against a small error in the birth time."
        ),
    }


def nakshatra_detail(index: int) -> dict:
    name, lord, deity, symbol, gana, nadi, yoni, yoni_sex = NAKSHATRAS[index]
    return {
        "name": name, "lord": lord, "deity": deity, "symbol": symbol,
        "gana": gana, "nadi": nadi, "yoni": yoni, "yoni_sex": yoni_sex,
        "temperament": TEMPERAMENT[name],
    }


def angular_separation(a: float, b: float) -> float:
    """Shortest arc between two longitudes, 0-180."""
    d = abs(a - b) % 360.0
    return d if d <= 180.0 else 360.0 - d
