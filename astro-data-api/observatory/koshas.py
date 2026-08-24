"""Pancha Kosha and Samkhya — the layer that organises everything else.

The Taittiriya Upanishad describes the human being as five concentric sheaths:
Annamaya (the body made of food), Pranamaya (vital breath), Manomaya (the
thinking and feeling mind), Vijnanamaya (discernment), Anandamaya (bliss). The
practice is not to *identify* a sheath but to move through it inward.

In the Observatory this is not decoration. It does three structural jobs:

1. **Order.** Every finding in a reading is assigned a sheath, and readings are
   composed outward-in. A reading that opens at Anandamaya — soul, fate,
   destiny — before it has touched body and breath is the standard failure of
   commercial astrology, and the ordering rule makes it structurally hard.

2. **Where a practice may live.** An assignment is only ever given in the two
   outer sheaths: something done with the body, or with breath, rhythm and
   time. An assignment aimed at Manomaya — "notice when you feel anxious",
   "journal about the pattern" — installs a self-monitoring loop and feeds the
   very ego the practice is meant to quiet. The kosha model turns that
   intuition into a rule a validator can actually check.

3. **What may be claimed.** The inner sheaths permit less assertion, not more.
   Body and breath can be described plainly; discernment is offered as a
   question; bliss is never diagnosed at all, only pointed at.
"""

from __future__ import annotations

from dataclasses import dataclass

from .constants import BENEFICS, SIGNS

KOSHAS = ["annamaya", "pranamaya", "manomaya", "vijnanamaya", "anandamaya"]

KOSHA_META = {
    "annamaya": {
        "sanskrit": "Annamaya kosha",
        "english": "the sheath made of food",
        "domain": "the body, appetite, sleep, illness, the physical room a life happens in",
        "voice": "Describe plainly. The body is the chart that cannot lie.",
        "may_carry_practice": True,
    },
    "pranamaya": {
        "sanskrit": "Pranamaya kosha",
        "english": "the sheath of vital breath",
        "domain": "energy, rhythm, depletion and recovery, the tide a person runs on",
        "voice": "Describe as rhythm and tide, never as a symptom.",
        "may_carry_practice": True,
    },
    "manomaya": {
        "sanskrit": "Manomaya kosha",
        "english": "the sheath of mind",
        "domain": "manas — the feeling mind, reaction, attachment, the Moon's weather",
        "voice": "Name the pattern once. Do not instruct the reader to watch it.",
        "may_carry_practice": False,
    },
    "vijnanamaya": {
        "sanskrit": "Vijnanamaya kosha",
        "english": "the sheath of discernment",
        "domain": "buddhi — judgement, dharma, the capacity to see a thing whole",
        "voice": "Offer as a question the reader can carry, not a conclusion.",
        "may_carry_practice": False,
    },
    "anandamaya": {
        "sanskrit": "Anandamaya kosha",
        "english": "the sheath of bliss",
        "domain": "the innermost — what is untouched by any of the above",
        "voice": "Point at it. Never diagnose it, never promise access to it.",
        "may_carry_practice": False,
    },
}

# Which sheath a graha's testimony most naturally belongs to. A planet speaks in
# more than one register; this is the register it speaks in *first*.
GRAHA_KOSHA = {
    "Mars": "annamaya",     # heat, drive, injury, the body's assertion
    "Sun": "annamaya",      # vitality, the constitution itself
    "Venus": "pranamaya",   # taste, pleasure, the replenishing tide
    "Moon": "manomaya",     # manas outright
    "Mercury": "manomaya",  # the discursive, comparing mind
    "Jupiter": "vijnanamaya",
    "Saturn": "vijnanamaya",  # the discernment that arrives through limit
    "Ketu": "anandamaya",   # dissolution, the sheath that drops
    "Rahu": "manomaya",     # appetite mistaken for self
}

# Houses grouped by the classical aims of life, then mapped inward.
HOUSE_KOSHA = {
    1: "annamaya", 6: "annamaya", 2: "annamaya",
    3: "pranamaya", 11: "pranamaya", 10: "pranamaya",
    4: "manomaya", 7: "manomaya", 5: "manomaya",
    9: "vijnanamaya", 8: "vijnanamaya",
    12: "anandamaya",
}

# Samkhya's three gunas, as the tradition attributes them to the grahas.
GUNA_OF = {
    "Sun": "sattva", "Moon": "sattva", "Jupiter": "sattva",
    "Mercury": "rajas", "Venus": "rajas",
    "Mars": "tamas", "Saturn": "tamas", "Rahu": "tamas", "Ketu": "tamas",
}
GUNA_MEANING = {
    "sattva": "clarity — the quality that sees",
    "rajas": "motion — the quality that reaches",
    "tamas": "weight — the quality that holds and hides",
}

# The moksha trikona: the houses concerned with release rather than acquisition.
MOKSHA_HOUSES = {4, 8, 12}
DHARMA_HOUSES = {1, 5, 9}
ARTHA_HOUSES = {2, 6, 10}
KAMA_HOUSES = {3, 7, 11}

PURUSHARTHA_OF = {}
for _h in range(1, 13):
    if _h in DHARMA_HOUSES:
        PURUSHARTHA_OF[_h] = "dharma"
    elif _h in ARTHA_HOUSES:
        PURUSHARTHA_OF[_h] = "artha"
    elif _h in KAMA_HOUSES:
        PURUSHARTHA_OF[_h] = "kama"
    else:
        PURUSHARTHA_OF[_h] = "moksha"


def kosha_rank(kosha: str) -> int:
    """Outer sheaths sort first; a reading is composed in this order."""
    return KOSHAS.index(kosha)


def may_carry_practice(kosha: str) -> bool:
    return bool(KOSHA_META[kosha]["may_carry_practice"])


@dataclass
class KoshaWeight:
    kosha: str
    weight: float
    contributors: list[str]

    def to_dict(self) -> dict:
        return {
            "kosha": self.kosha,
            "sanskrit": KOSHA_META[self.kosha]["sanskrit"],
            "english": KOSHA_META[self.kosha]["english"],
            "domain": KOSHA_META[self.kosha]["domain"],
            "weight": round(self.weight, 3),
            "contributors": self.contributors,
        }


def kosha_profile(chart) -> dict:
    """Which sheath this chart is loudest in, and the guna balance underneath.

    Weighting is deliberately coarse. It exists to choose an *emphasis* for a
    reading, not to produce a number anybody should take seriously, and the
    response says so.
    """
    weights = {k: 0.0 for k in KOSHAS}
    contributors: dict[str, list[str]] = {k: [] for k in KOSHAS}

    for body, pos in chart.positions.items():
        base = GRAHA_KOSHA[body]
        w = 1.0
        # A graha in its own or exalted sign speaks louder; debilitated, softer.
        if pos.dignity in ("exalted", "moolatrikona"):
            w += 0.5
        elif pos.dignity == "own sign":
            w += 0.25
        elif pos.dignity == "debilitated":
            w -= 0.25
        weights[base] += w
        contributors[base].append(f"{body} in {pos.sign}")

        # Its house adds a second, lighter vote.
        if pos.house is not None:
            hk = HOUSE_KOSHA[pos.house]
            weights[hk] += 0.5
            contributors[hk].append(f"{body} in house {pos.house}")

    if chart.lagna is not None:
        weights["annamaya"] += 1.0
        contributors["annamaya"].append(f"Lagna in {chart.lagna.sign}")

    total = sum(weights.values()) or 1.0
    ranked = sorted(
        (KoshaWeight(k, weights[k] / total, contributors[k][:4]) for k in KOSHAS),
        key=lambda kw: kw.weight, reverse=True,
    )

    gunas = {"sattva": 0.0, "rajas": 0.0, "tamas": 0.0}
    for body, pos in chart.positions.items():
        g = GUNA_OF[body]
        gunas[g] += 1.5 if pos.dignity in ("exalted", "moolatrikona", "own sign") else 1.0
    g_total = sum(gunas.values()) or 1.0

    purushartha = {"dharma": 0, "artha": 0, "kama": 0, "moksha": 0}
    if chart.has_birth_time:
        for body, pos in chart.positions.items():
            if pos.house:
                purushartha[PURUSHARTHA_OF[pos.house]] += 1

    return {
        "sheaths": [kw.to_dict() for kw in ranked],
        "emphasis": ranked[0].kosha,
        "gunas": {
            g: {"share": round(v / g_total, 3), "meaning": GUNA_MEANING[g]}
            for g, v in gunas.items()
        },
        "dominant_guna": max(gunas, key=lambda g: gunas[g]),
        "purushartha": purushartha if chart.has_birth_time else None,
        "note": (
            "The sheath weighting chooses an emphasis for a reading. It is a "
            "coarse instrument and is not a measurement of a person."
        ),
    }


def classify_finding(*, grahas: list[str] | None = None,
                     houses: list[int] | None = None,
                     override: str | None = None) -> str:
    """Assign a finding to the sheath it should be spoken in.

    The innermost sheath touched by the finding wins, because a finding that
    reaches the soul-level should not be delivered as though it were about
    appetite. The one exception is an explicit override for findings whose
    subject the graha table cannot see (shared rhythm, shared depletion).
    """
    if override:
        return override
    candidates: list[str] = []
    for g in grahas or []:
        if g in GRAHA_KOSHA:
            candidates.append(GRAHA_KOSHA[g])
    for h in houses or []:
        if h in HOUSE_KOSHA:
            candidates.append(HOUSE_KOSHA[h])
    if not candidates:
        return "manomaya"
    return max(candidates, key=kosha_rank)
