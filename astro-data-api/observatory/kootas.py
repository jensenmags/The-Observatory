"""Kundali Milan — the two classical matchmaking grids.

Two systems are implemented side by side because they disagree productively:

* **Ashta Koota** (North Indian, 36 points) weights eight dimensions, with the
  physiological/energetic reading of Nadi carrying the most weight.
* **Dasa Porutham** (Tamil/Kerala, 10 parameters) refuses a single total and
  instead gives veto weight to Rajju (the longevity and protection of the bond)
  and Mahendra (lineage and shared devotion).

Neither is treated here as a verdict. Both are *screens*: they raise flags that
the deeper chart work — Navamsha, Kuja Dosha and its cancellations, the karakas
— then answers or fails to answer. A score is never reported without the
cancellations that bear on it.

Classical sources state these grids for a bride and a groom, and several tables
are asymmetric in that order. This module preserves the asymmetry rather than
quietly symmetrising it, and labels the two sides ``a`` and ``b`` so that the
caller decides what the ordering means. Where a table is genuinely contested
between schools, the result carries ``contested: True``.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from .constants import (
    GANA_SCORE, NAKSHATRAS, NAKSHATRA_NAMES, SIGN_LORDS, SIGNS,
    VARNA_BY_SIGN, VARNA_RANK, VASHYA_SCORE, YONI_ENEMIES, YONI_UNFRIENDLY,
    NATURAL_ENEMIES, NATURAL_FRIENDS, nakshatra_index, sign_index, vashya_group,
)

# --- Rajju: the five bands of the body, and the veto rule -------------------

RAJJU_BANDS = {
    "Pada": ["Ashwini", "Ashlesha", "Magha", "Jyeshtha", "Mula", "Revati"],
    "Uru": ["Bharani", "Pushya", "P. Phalguni", "Anuradha", "P. Ashadha", "U. Bhadrapada"],
    "Nabhi": ["Krittika", "Punarvasu", "U. Phalguni", "Vishakha", "U. Ashadha", "P. Bhadrapada"],
    "Kanta": ["Rohini", "Ardra", "Hasta", "Swati", "Shravana", "Dhanishta"],
    "Siro": ["Mrigashira", "Chitra", "Shatabhisha"],
}
RAJJU_OF = {n: band for band, names in RAJJU_BANDS.items() for n in names}
RAJJU_MEANING = {
    "Pada": "the feet — wandering, and separation by distance",
    "Uru": "the thighs — poverty of means, and wandering",
    "Nabhi": "the navel — difficulty around children",
    "Kanta": "the throat — the health of the partner",
    "Siro": "the head — the longevity of the bond itself",
}

# Vedha: mutually obstructing stars. Chitra is the one star with no counterpart.
VEDHA_PAIRS = [
    ("Ashwini", "Jyeshtha"), ("Bharani", "Anuradha"), ("Krittika", "Vishakha"),
    ("Rohini", "Swati"), ("Mrigashira", "Dhanishta"), ("Ardra", "Shravana"),
    ("Punarvasu", "U. Ashadha"), ("Pushya", "P. Ashadha"), ("Ashlesha", "Mula"),
    ("Magha", "Revati"), ("P. Phalguni", "U. Bhadrapada"),
    ("U. Phalguni", "P. Bhadrapada"), ("Hasta", "Shatabhisha"),
]
VEDHA_OF = {}
for _x, _y in VEDHA_PAIRS:
    VEDHA_OF[_x] = _y
    VEDHA_OF[_y] = _x

MAHENDRA_COUNTS = {4, 7, 10, 13, 16, 19, 22, 25}


@dataclass
class KootaResult:
    name: str
    dimension: str          # what this koota is actually measuring
    score: float
    maximum: float
    detail: str
    contested: bool = False

    def to_dict(self) -> dict:
        return {
            "name": self.name, "dimension": self.dimension,
            "score": self.score, "maximum": self.maximum,
            "detail": self.detail, "contested": self.contested,
        }


@dataclass
class PoruthamResult:
    name: str
    dimension: str
    passed: bool
    veto: bool
    detail: str

    def to_dict(self) -> dict:
        return {
            "name": self.name, "dimension": self.dimension,
            "passed": self.passed, "veto": self.veto, "detail": self.detail,
        }


def _star_count(from_idx: int, to_idx: int) -> int:
    """Inclusive count from one nakshatra to another, 1-27."""
    return ((to_idx - from_idx) % 27) + 1


def _yoni_score(yoni_a: str, yoni_b: str) -> tuple[float, str]:
    if yoni_a == yoni_b:
        return 4.0, f"both {yoni_a.lower()} — the same instinct"
    pair = frozenset({yoni_a, yoni_b})
    if pair in YONI_ENEMIES:
        return 0.0, f"{yoni_a.lower()} and {yoni_b.lower()} are sworn opposites in the grid"
    if pair in YONI_UNFRIENDLY:
        return 1.0, f"{yoni_a.lower()} and {yoni_b.lower()} sit uneasily"
    return 2.0, f"{yoni_a.lower()} and {yoni_b.lower()} — neither drawn nor opposed"


def _graha_maitri(lord_a: str, lord_b: str) -> tuple[float, str]:
    if lord_a == lord_b:
        return 5.0, f"both Moons answer to {lord_a}"
    a_friend = lord_b in NATURAL_FRIENDS.get(lord_a, set())
    b_friend = lord_a in NATURAL_FRIENDS.get(lord_b, set())
    a_enemy = lord_b in NATURAL_ENEMIES.get(lord_a, set())
    b_enemy = lord_a in NATURAL_ENEMIES.get(lord_b, set())
    if a_friend and b_friend:
        return 5.0, f"{lord_a} and {lord_b} are natural friends"
    if a_enemy and b_enemy:
        return 0.0, f"{lord_a} and {lord_b} are natural enemies"
    if (a_friend and not b_enemy) or (b_friend and not a_enemy):
        return 4.0, f"{lord_a} and {lord_b} incline toward each other"
    if a_enemy or b_enemy:
        return 1.0, f"{lord_a} and {lord_b} are unevenly disposed"
    return 3.0, f"{lord_a} and {lord_b} are neutral to each other"


def ashta_koota(moon_a: float, moon_b: float) -> dict:
    """The eight-fold 36-point screen, computed from the two Moons alone."""
    ia, ib = nakshatra_index(moon_a), nakshatra_index(moon_b)
    na, nb = NAKSHATRA_NAMES[ia], NAKSHATRA_NAMES[ib]
    sa, sb = sign_index(moon_a), sign_index(moon_b)
    da, db = NAKSHATRAS[ia], NAKSHATRAS[ib]
    results: list[KootaResult] = []

    # 1 — Varna: spiritual inclination and ego compatibility.
    va, vb = VARNA_BY_SIGN[sa], VARNA_BY_SIGN[sb]
    varna_ok = VARNA_RANK[vb] >= VARNA_RANK[va]
    results.append(KootaResult(
        "Varna", "spiritual inclination and ego compatibility",
        1.0 if varna_ok else 0.0, 1.0,
        f"{va} and {vb}" + ("" if varna_ok else " — the classical order is inverted here"),
        contested=True,
    ))

    # 2 — Vashya: mutual respect, devotion, balance of power.
    ga, gb = vashya_group(moon_a), vashya_group(moon_b)
    v_score = VASHYA_SCORE.get((ga, gb), 0.0)
    results.append(KootaResult(
        "Vashya", "mutual respect, devotion, and the balance of power",
        v_score, 2.0, f"{ga} and {gb}", contested=(ga != gb),
    ))

    # 3 — Tara: karmic destiny, mutual well-being, longevity.
    tara_parts, tara_total = [], 0.0
    for label, frm, to in (("a→b", ia, ib), ("b→a", ib, ia)):
        count = _star_count(frm, to)
        rem = count % 9
        good = rem not in (3, 5, 7)
        tara_total += 1.5 if good else 0.0
        tara_parts.append(f"{label} counts {count} (tara {rem or 9}, {'favourable' if good else 'obstructed'})")
    results.append(KootaResult(
        "Tara", "karmic destiny, mutual well-being, and longevity",
        tara_total, 3.0, "; ".join(tara_parts),
    ))

    # 4 — Yoni: instinctual and intimate harmony.
    y_score, y_detail = _yoni_score(da[6], db[6])
    results.append(KootaResult(
        "Yoni", "physical, instinctual, and intimate harmony", y_score, 4.0, y_detail,
    ))

    # 5 — Graha Maitri: intellectual alignment, friendship of the ruling planets.
    la, lb = SIGN_LORDS[sa], SIGN_LORDS[sb]
    g_score, g_detail = _graha_maitri(la, lb)
    results.append(KootaResult(
        "Graha Maitri", "intellectual alignment and natural friendship", g_score, 5.0, g_detail,
    ))

    # 6 — Gana: temperament archetype.
    gan_a, gan_b = da[4], db[4]
    gscore = GANA_SCORE[(gan_a, gan_b)]
    results.append(KootaResult(
        "Gana", "temperament archetype — divine, human, or fierce",
        gscore, 6.0, f"{gan_a} and {gan_b}", contested=(gan_a != gan_b),
    ))

    # 7 — Bhakoot: emotional connection and the prosperity of a shared household.
    fwd = ((sb - sa) % 12) + 1
    rev = ((sa - sb) % 12) + 1
    axis = tuple(sorted((fwd, rev)))
    bad_axes = {(6, 8): "shadashtaka", (2, 12): "dwirdwadasha", (5, 9): "navapancham"}
    bhakoot_flag = bad_axes.get(axis)
    results.append(KootaResult(
        "Bhakoot", "emotional connection, love, and household prosperity",
        0.0 if bhakoot_flag else 7.0, 7.0,
        f"{SIGNS[sa]} and {SIGNS[sb]} stand {fwd}/{rev}"
        + (f" — {bhakoot_flag}" if bhakoot_flag else " — unobstructed"),
    ))

    # 8 — Nadi: physiological and energetic constitution.
    nadi_a, nadi_b = da[5], db[5]
    same_nadi = nadi_a == nadi_b
    results.append(KootaResult(
        "Nadi", "physiological, energetic, and constitutional balance",
        0.0 if same_nadi else 8.0, 8.0,
        f"both {nadi_a}" if same_nadi else f"{nadi_a} and {nadi_b}",
    ))

    total = sum(r.score for r in results)
    return {
        "system": "Ashta Koota",
        "moon_a": {"nakshatra": na, "sign": SIGNS[sa], "nadi": da[5], "gana": da[4], "yoni": da[6]},
        "moon_b": {"nakshatra": nb, "sign": SIGNS[sb], "nadi": db[5], "gana": db[4], "yoni": db[6]},
        "kootas": [r.to_dict() for r in results],
        "total": round(total, 2),
        "maximum": 36.0,
        "threshold": 18.0,
        "meets_threshold": total >= 18.0,
        "note": (
            "A screen, not a verdict. The classical threshold is 18 of 36. "
            "Low scores are routinely answered by cancellations in the deeper "
            "charts, and high scores do not by themselves describe a life."
        ),
    }


def dasa_porutham(moon_a: float, moon_b: float) -> dict:
    """The ten-parameter South Indian screen, with Rajju and Mahendra as vetoes."""
    ia, ib = nakshatra_index(moon_a), nakshatra_index(moon_b)
    na, nb = NAKSHATRA_NAMES[ia], NAKSHATRA_NAMES[ib]
    sa, sb = sign_index(moon_a), sign_index(moon_b)
    da, db = NAKSHATRAS[ia], NAKSHATRAS[ib]
    out: list[PoruthamResult] = []

    # Dina — health and everyday prosperity.
    count_ab = _star_count(ia, ib)
    dina_ok = (count_ab % 9) not in (3, 5, 7)
    out.append(PoruthamResult("Dina", "day-to-day health and prosperity", dina_ok, False,
                              f"{na} to {nb} counts {count_ab}"))

    # Gana — temperament.
    gana_ok = GANA_SCORE[(da[4], db[4])] >= 5.0
    out.append(PoruthamResult("Gana", "temperament archetype", gana_ok, False,
                              f"{da[4]} and {db[4]}"))

    # Mahendra — lineage, progeny, shared devotion. A veto parameter.
    mah_count = _star_count(ia, ib)
    mah_ok = mah_count in MAHENDRA_COUNTS
    out.append(PoruthamResult("Mahendra", "lineage, progeny, and shared devotion", mah_ok, True,
                              f"{nb} stands {mah_count} from {na}"))

    # Stree Deergha — the long welfare of the woman in the classical framing.
    sd_ok = count_ab > 13
    out.append(PoruthamResult("Stree Deergha", "long-term welfare and security", sd_ok, False,
                              f"separation of {count_ab} stars"))

    # Yoni.
    y_score, y_detail = _yoni_score(da[6], db[6])
    out.append(PoruthamResult("Yoni", "instinctual and intimate harmony", y_score >= 2.0, False, y_detail))

    # Rasi — the Moon signs themselves.
    fwd = ((sb - sa) % 12) + 1
    rasi_ok = fwd not in (2, 6, 8, 12) or fwd == 1
    out.append(PoruthamResult("Rasi", "emotional footing", rasi_ok, False,
                              f"{SIGNS[sb]} stands {fwd} from {SIGNS[sa]}"))

    # Rasyadhipathi — the lords of those signs.
    la, lb = SIGN_LORDS[sa], SIGN_LORDS[sb]
    ra_score, ra_detail = _graha_maitri(la, lb)
    out.append(PoruthamResult("Rasyadhipathi", "the friendship of the ruling planets",
                              ra_score >= 3.0, False, ra_detail))

    # Vashya — mutual attraction and power balance.
    ga, gb = vashya_group(moon_a), vashya_group(moon_b)
    out.append(PoruthamResult("Vashya", "mutual attraction and power balance",
                              VASHYA_SCORE.get((ga, gb), 0.0) >= 1.0, False, f"{ga} and {gb}"))

    # Rajju — the longevity and protection of the bond. The heaviest veto.
    rajju_a, rajju_b = RAJJU_OF[na], RAJJU_OF[nb]
    rajju_ok = rajju_a != rajju_b
    out.append(PoruthamResult(
        "Rajju", "the longevity and protection of the bond itself", rajju_ok, True,
        f"both fall in {rajju_a} rajju — {RAJJU_MEANING[rajju_a]}" if not rajju_ok
        else f"{rajju_a} and {rajju_b} — different bands, the bond is not strained at one point",
    ))

    # Vedha — mutual obstruction between specific stars.
    vedha_ok = VEDHA_OF.get(na) != nb
    out.append(PoruthamResult("Vedha", "mutual obstruction", vedha_ok, False,
                              f"{na} and {nb} do not obstruct each other" if vedha_ok
                              else f"{na} and {nb} are a classical vedha pair"))

    passed = [p for p in out if p.passed]
    vetoes_failed = [p for p in out if p.veto and not p.passed]
    return {
        "system": "Dasa Porutham",
        "poruthams": [p.to_dict() for p in out],
        "passed_count": len(passed),
        "total_count": len(out),
        "veto_failures": [p.name for p in vetoes_failed],
        "note": (
            "The Tamil and Kerala traditions read this as ten separate questions "
            "rather than one total. Rajju and Mahendra carry veto weight; the "
            "remaining eight are read as texture, not as arithmetic."
        ),
    }
