"""Jaimini chara karakas.

Parashara reads houses; Jaimini reads *degrees*. The seven grahas are ranked by
how far they have travelled into their sign, and each rank is handed a role.
The highest degree becomes the Atmakaraka — the planet carrying the soul's own
agenda for this life. The lowest becomes the Darakaraka, the significator of
the spouse: the tradition's claim is that a chart describes the partner before
the partner arrives.
"""

from __future__ import annotations

from dataclasses import dataclass

from .constants import CHARA_KARAKA_GRAHAS, CHARA_KARAKA_NAMES, SIGN_LORDS, SIGNS

KARAKA_MEANING = {
    "atmakaraka": "the soul's own agenda — the lesson no one else can take on",
    "amatyakaraka": "the counsel and the work — how the agenda gets carried",
    "bhratrikaraka": "siblings, courage, the near companions",
    "matrikaraka": "the mother, and the capacity to be nourished",
    "putrakaraka": "children, and what is created and released",
    "gnatikaraka": "obstacle and remedy — what is fought, and what the fight makes",
    "darakaraka": "the significator of the spouse — the shape of the one who arrives",
}


@dataclass
class Karaka:
    role: str
    graha: str
    degree: float
    sign: str
    meaning: str

    def to_dict(self) -> dict:
        return {
            "role": self.role, "graha": self.graha,
            "degree": round(self.degree, 4), "sign": self.sign,
            "meaning": self.meaning,
        }


def chara_karakas(chart) -> list[Karaka]:
    """Rank the seven grahas by degree-within-sign, descending."""
    ranked = sorted(
        (chart.positions[g] for g in CHARA_KARAKA_GRAHAS),
        key=lambda p: p.degree, reverse=True,
    )
    return [
        Karaka(CHARA_KARAKA_NAMES[i], p.body, p.degree, p.sign,
               KARAKA_MEANING[CHARA_KARAKA_NAMES[i]])
        for i, p in enumerate(ranked)
    ]


def karaka_map(chart) -> dict[str, Karaka]:
    return {k.role: k for k in chara_karakas(chart)}


def darakaraka(chart) -> Karaka:
    return karaka_map(chart)["darakaraka"]


def spouse_signature(chart) -> dict:
    """Everything the chart says about the partner, gathered in one place.

    Three independent testimonies are collected — the Darakaraka by degree, the
    lord of the 7th house, and any graha sitting in the 7th — because a claim
    that only one of them supports is a weak claim and should be reported as one.
    """
    dk = darakaraka(chart)
    out: dict = {
        "darakaraka": dk.to_dict(),
        "darakaraka_dispositor": SIGN_LORDS[chart.positions[dk.graha].sign_index],
    }
    if not chart.has_birth_time:
        out["note"] = "Without a birth time only the Darakaraka is available; the 7th house cannot be read."
        out["testimony_count"] = 1
        return out

    seventh_lord = chart.lord_of_house(7)
    seventh_sign = SIGNS[(chart.lagna_sign_index + 6) % 12]
    occupants = [b for b, p in chart.positions.items() if p.house == 7]
    lord_pos = chart.positions[seventh_lord]

    out.update({
        "seventh_sign": seventh_sign,
        "seventh_lord": seventh_lord,
        "seventh_lord_placement": {
            "sign": lord_pos.sign, "house": lord_pos.house,
            "nakshatra": lord_pos.nakshatra, "dignity": lord_pos.dignity,
        },
        "seventh_house_occupants": occupants,
        "darakaraka_is_seventh_lord": dk.graha == seventh_lord,
        "testimony_count": len({dk.graha, seventh_lord} | set(occupants)),
    })
    if dk.graha == seventh_lord:
        out["convergence"] = (
            f"The Darakaraka and the lord of the 7th are the same planet ({dk.graha}). "
            "Two independent methods name one significator."
        )
    return out
