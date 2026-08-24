"""The Thread Room — cross-chart reading between two people.

This module does the whole of the astrology and none of the prose. It emits
**findings**: discrete, ranked, evidence-bearing observations, each one carrying
the literal computed facts it rests on. A language model downstream may arrange
those findings into paragraphs and may not add a single astrological claim of
its own. That division is the point. Precision about degrees is only
trustworthy when the degrees were computed rather than generated.

Three lineages are read together:

* **Parashari** — houses, lords, dashas, cross-chart house overlays.
* **Jaimini** — the chara karakas, and the Darakaraka in particular.
* **The nakshatra stream** — the Moon's star, its gana, nadi, yoni and
  temperament, read as the inner emotional weather rather than personality.

The koota grids are run only where the tradition actually applies them. Ashta
Koota and Dasa Porutham are marriage instruments; running them over a mother
and her son would be a category error dressed as rigour, so relationship kind
gates them explicitly.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone

from .constants import (
    MANGLIK_HOUSES, NAKSHATRAS, NAKSHATRA_NAMES, SIGNS, SIGN_LORDS,
    TEMPERAMENT, nakshatra_index,
)
from .dasha import periods_at
from .ephemeris import Chart, angular_separation
from .jaimini import karaka_map, spouse_signature
from .koshas import classify_finding, kosha_profile
from .kootas import RAJJU_MEANING, RAJJU_OF, ashta_koota, dasa_porutham

ORB_EXACT = 3.0
ORB_CLOSE = 6.0
ORB_WIDE = 10.0

# The mean period of a full revolution of the lunar nodes, in years.
NODAL_PERIOD_YEARS = 18.612958

ROMANTIC_KINDS = {"beloved", "spouse", "partner"}

# Findings the tradition requires a matchmaker to check every time, and which
# therefore must never be squeezed out by ranking. Kuja Dosha is checked in
# every marriage reading whether or not it is the most striking thing in the
# charts; a reading that quietly dropped it because six prettier findings scored
# higher would be omitting the one question the reader's grandmother would ask.
PINNED_ROMANTIC = {"manglik"}

RELATIONSHIP_KINDS = {
    "beloved":  {"label": "a beloved", "koota": True,
                 "focus_houses": [7, 5, 2, 8], "focus_grahas": ["Venus", "Mars", "Moon", "Jupiter"]},
    "spouse":   {"label": "a spouse", "koota": True,
                 "focus_houses": [7, 2, 8, 12], "focus_grahas": ["Venus", "Jupiter", "Saturn", "Moon"]},
    "partner":  {"label": "a partner", "koota": True,
                 "focus_houses": [7, 11, 10], "focus_grahas": ["Venus", "Mercury", "Saturn"]},
    "child":    {"label": "a child", "koota": False,
                 "focus_houses": [5, 9, 4], "focus_grahas": ["Jupiter", "Sun", "Moon"]},
    "parent":   {"label": "a parent", "koota": False,
                 "focus_houses": [4, 9, 10], "focus_grahas": ["Moon", "Sun", "Saturn"]},
    "sibling":  {"label": "a sibling", "koota": False,
                 "focus_houses": [3, 11], "focus_grahas": ["Mars", "Mercury"]},
    "friend":   {"label": "a friend", "koota": False,
                 "focus_houses": [11, 3, 5], "focus_grahas": ["Mercury", "Jupiter", "Venus"]},
    "teacher":  {"label": "a teacher", "koota": False,
                 "focus_houses": [9, 5], "focus_grahas": ["Jupiter", "Ketu", "Sun"]},
}


@dataclass
class Evidence:
    """One atomic, computed, checkable fact."""
    statement: str
    source: str           # "a" | "b" | "both"
    kind: str             # position | house | lord | varga | dasha | koota | derived
    data: dict = field(default_factory=dict)

    def to_dict(self) -> dict:
        return {"statement": self.statement, "source": self.source,
                "kind": self.kind, "data": self.data}


@dataclass
class Finding:
    id: str
    kind: str             # "discovery" | "tapasya"
    title: str
    summary: str          # a plain, unornamented statement of the geometry
    strength: float       # 0-1, used only for ranking
    kosha: str
    lineage: str          # parashari | jaimini | nakshatra | koota | kosha
    evidence: list[Evidence]
    grahas: list[str] = field(default_factory=list)
    houses: list[int] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "id": self.id, "kind": self.kind, "title": self.title,
            "summary": self.summary, "strength": round(self.strength, 3),
            "kosha": self.kosha, "lineage": self.lineage,
            "grahas": self.grahas, "houses": self.houses,
            "evidence": [e.to_dict() for e in self.evidence],
        }


def _pos_phrase(chart: Chart, body: str, who: str) -> str:
    p = chart.positions[body]
    house = f", house {p.house}" if p.house else ""
    retro = " retrograde" if p.retrograde and body not in ("Rahu", "Ketu") else ""
    return f"{who}'s {body}{retro} at {p.dms} {p.sign} in {p.nakshatra}{house}"


def _ev(chart: Chart, body: str, who: str, source: str) -> Evidence:
    p = chart.positions[body]
    return Evidence(
        _pos_phrase(chart, body, who), source, "position",
        {"body": body, "longitude": round(p.longitude, 4), "sign": p.sign,
         "degree": p.dms, "nakshatra": p.nakshatra, "pada": p.pada,
         "house": p.house, "retrograde": p.retrograde,
         "navamsa_sign": p.navamsa_sign, "vargottama": p.vargottama},
    )


def _house_in_other(subject: Chart, other: Chart, body: str) -> int | None:
    """Which of ``other``'s houses ``subject``'s planet falls into."""
    if other.lagna_sign_index is None:
        return None
    return (subject.positions[body].sign_index - other.lagna_sign_index) % 12 + 1


# --------------------------------------------------------------------------
# Discovery detectors
# --------------------------------------------------------------------------

def _d_nodal_axis(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    sep = angular_separation(a.positions["Rahu"].longitude, b.positions["Rahu"].longitude)
    if sep > ORB_WIDE:
        return None
    ev = [_ev(a, "Rahu", na, "a"), _ev(b, "Rahu", nb, "b")]

    years = abs((a.utc - b.utc).total_seconds()) / (365.2425 * 86400)
    turns = years / NODAL_PERIOD_YEARS
    nearest = round(turns)
    cycle_note = ""
    if nearest >= 1 and abs(turns - nearest) < 0.12:
        cycle_note = (
            f" The two births stand {years:.1f} years apart, which is "
            f"{nearest} complete revolution{'s' if nearest > 1 else ''} of the lunar nodes."
        )
        ev.append(Evidence(
            f"{years:.1f} years between the births — {turns:.2f} nodal revolutions",
            "both", "derived", {"years_apart": round(years, 2), "nodal_turns": round(turns, 3)},
        ))

    houses = []
    ha = _house_in_other(b, a, "Rahu")
    hb = _house_in_other(a, b, "Rahu")
    if ha:
        houses.append(ha)
        ev.append(Evidence(f"{nb}'s Rahu falls in {na}'s house {ha}", "b", "house", {"house": ha}))
    if hb:
        houses.append(hb)
        ev.append(Evidence(f"{na}'s Rahu falls in {nb}'s house {hb}", "a", "house", {"house": hb}))

    strength = 0.95 if sep <= ORB_EXACT else (0.8 if sep <= ORB_CLOSE else 0.6)
    return Finding(
        "nodal_axis", "discovery", "The shared nodal axis",
        f"The two Rahus stand {sep:.2f}° apart, in {a.positions['Rahu'].sign} and "
        f"{b.positions['Rahu'].sign}. The same karmic axis runs through both charts.{cycle_note}",
        strength, classify_finding(grahas=["Rahu"]), "parashari", ev,
        grahas=["Rahu", "Ketu"], houses=houses,
    )


def _d_node_on_angle(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    """A node landing on the other person's rising degree, or in their first house."""
    best = None
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        if other.lagna is None:
            continue
        for node in ("Rahu", "Ketu"):
            sep = angular_separation(owner.positions[node].longitude, other.lagna.longitude)
            house = _house_in_other(owner, other, node)
            if sep <= ORB_CLOSE:
                cand = (0.85 if sep <= ORB_EXACT else 0.7, node, owner, other, o_name, x_name, src, sep, house, True)
            elif house == 1:
                cand = (0.45, node, owner, other, o_name, x_name, src, sep, house, False)
            else:
                continue
            if best is None or cand[0] > best[0]:
                best = cand
    if best is None:
        return None
    strength, node, owner, other, o_name, x_name, src, sep, house, on_degree = best

    if on_degree:
        summary = (
            f"{o_name}'s {node} stands {sep:.2f}° from {x_name}'s rising degree "
            f"({other.lagna.dms} {other.lagna.sign}). The axis lands on the doorway itself."
        )
    else:
        summary = (
            f"{o_name}'s {node} sits in {x_name}'s first house — the same sign as the "
            f"lagna, {sep:.1f}° from the rising degree, so it colours the doorway "
            "without standing on it."
        )
    return Finding(
        "node_on_angle", "discovery", "A node on the doorway", summary, strength,
        classify_finding(grahas=[node], houses=[1]), "parashari",
        [_ev(owner, node, o_name, src),
         Evidence(f"{x_name}'s lagna at {other.lagna.dms} {other.lagna.sign} in {other.lagna.nakshatra}",
                  "b" if src == "a" else "a", "position",
                  {"longitude": round(other.lagna.longitude, 4), "sign": other.lagna.sign}),
         Evidence(f"separation {sep:.2f}°", "both", "derived", {"separation": round(sep, 3)})],
        grahas=[node], houses=[1],
    )


def _d_luminary_on_lagna(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    best = None
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        if other.lagna is None:
            continue
        for lum in ("Sun", "Moon"):
            p = owner.positions[lum]
            sep = angular_separation(p.longitude, other.lagna.longitude)
            if sep > ORB_CLOSE:
                continue
            same_star = p.nakshatra == other.lagna.nakshatra
            s = (0.9 if sep <= ORB_EXACT else 0.75) + (0.05 if same_star else 0.0)
            cand = (s, lum, owner, other, o_name, x_name, src, sep, same_star)
            if best is None or cand[0] > best[0]:
                best = cand
    if best is None:
        return None
    s, lum, owner, other, o_name, x_name, src, sep, same_star = best
    star = other.lagna.nakshatra
    extra = (
        f" Both fall in {star} — {TEMPERAMENT[star]}."
        if same_star else ""
    )
    return Finding(
        "luminary_on_lagna", "discovery",
        f"{o_name}'s {lum} on {x_name}'s rising degree",
        f"{o_name}'s {lum} at {owner.positions[lum].dms} {owner.positions[lum].sign} stands "
        f"{sep:.2f}° from {x_name}'s lagna at {other.lagna.dms} {other.lagna.sign}.{extra}",
        s, classify_finding(grahas=[lum], houses=[1]), "parashari",
        [_ev(owner, lum, o_name, src),
         Evidence(f"{x_name}'s lagna at {other.lagna.dms} {other.lagna.sign} in {star}",
                  "b" if src == "a" else "a", "position",
                  {"longitude": round(other.lagna.longitude, 4), "nakshatra": star}),
         Evidence(f"separation {sep:.2f}°" + (f", same nakshatra ({star})" if same_star else ""),
                  "both", "derived", {"separation": round(sep, 3), "same_nakshatra": same_star})],
        grahas=[lum], houses=[1],
    )


def _d_jupiter_blessing(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    best = None
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        jup = owner.positions["Jupiter"]
        for target in ("Moon", "Venus", "Sun"):
            tp = other.positions[target]
            sep = angular_separation(jup.longitude, tp.longitude)
            if sep > ORB_CLOSE:
                continue
            s = 0.85 if sep <= ORB_EXACT else 0.7
            if jup.nakshatra == tp.nakshatra:
                s += 0.05
            rules_seventh = owner.has_birth_time and owner.lord_of_house(7) == "Jupiter"
            if rules_seventh:
                s += 0.08
            cand = (s, owner, other, o_name, x_name, src, target, sep, rules_seventh)
            if best is None or cand[0] > best[0]:
                best = cand
    if best is None:
        return None
    s, owner, other, o_name, x_name, src, target, sep, rules_seventh = best
    jup, tp = owner.positions["Jupiter"], other.positions[target]
    same_star = jup.nakshatra == tp.nakshatra
    note = ""
    if rules_seventh:
        note = (f" Jupiter is not a bystander in {o_name}'s chart: it rules the seventh house, "
                "the house of the partner.")
    return Finding(
        "jupiter_blessing", "discovery", f"{o_name}'s Jupiter rests on {x_name}'s {target}",
        f"{o_name}'s Jupiter at {jup.dms} {jup.sign} stands {sep:.2f}° from {x_name}'s "
        f"{target} at {tp.dms} {tp.sign}"
        + (f", both in {jup.nakshatra}" if same_star else "") + f".{note}",
        min(s, 0.95), classify_finding(grahas=["Jupiter", target]), "parashari",
        [_ev(owner, "Jupiter", o_name, src),
         _ev(other, target, x_name, "b" if src == "a" else "a"),
         Evidence(f"separation {sep:.2f}°", "both", "derived",
                  {"separation": round(sep, 3), "same_nakshatra": same_star,
                   "jupiter_rules_seventh": rules_seventh})],
        grahas=["Jupiter", target],
    )


def _d_darakaraka(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    """Does one chart's spouse-significator describe the other person?"""
    if ctx["kind"] not in ROMANTIC_KINDS:
        return None
    best = None
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        sig = spouse_signature(owner)
        dk = sig["darakaraka"]["graha"]
        dk_sign_idx = owner.positions[dk].sign_index
        owned = {i for i, lord in enumerate(SIGN_LORDS) if lord == dk}

        hits: list[Evidence] = []
        for body in ("Sun", "Moon", "Venus", "Saturn"):
            op = other.positions[body]
            if op.sign_index in owned:
                hits.append(Evidence(
                    f"{x_name}'s {body} sits in {op.sign}, a sign ruled by {dk}",
                    "b" if src == "a" else "a", "lord",
                    {"body": body, "sign": op.sign, "ruled_by": dk}))
            elif op.sign_index == dk_sign_idx:
                hits.append(Evidence(
                    f"{x_name}'s {body} occupies {op.sign}, the same sign {o_name}'s Darakaraka holds",
                    "b" if src == "a" else "a", "position", {"body": body, "sign": op.sign}))
        if other.lagna is not None and other.lagna.sign_index in owned:
            hits.append(Evidence(
                f"{x_name}'s lagna rises in {other.lagna.sign}, ruled by {dk}",
                "b" if src == "a" else "a", "lord", {"sign": other.lagna.sign, "ruled_by": dk}))
        if not hits:
            continue
        s = 0.55 + 0.1 * min(len(hits), 3)
        if sig.get("darakaraka_is_seventh_lord"):
            s += 0.12
        cand = (s, owner, o_name, x_name, src, sig, dk, hits)
        if best is None or cand[0] > best[0]:
            best = cand
    if best is None:
        return None
    s, owner, o_name, x_name, src, sig, dk, hits = best
    dkp = owner.positions[dk]
    conv = sig.get("convergence", "")
    ev = [Evidence(
        f"{o_name}'s Darakaraka is {dk}, holding the lowest degree in the chart "
        f"at {dkp.dms} {dkp.sign}"
        + (f", house {dkp.house}" if dkp.house else ""),
        src, "derived",
        {"darakaraka": dk, "degree": dkp.dms, "sign": dkp.sign, "house": dkp.house})]
    if sig.get("seventh_lord"):
        ev.append(Evidence(
            f"{o_name}'s seventh lord is {sig['seventh_lord']}", src, "lord",
            {"seventh_lord": sig["seventh_lord"],
             "same_as_darakaraka": sig.get("darakaraka_is_seventh_lord", False)}))
    ev.extend(hits)
    return Finding(
        "darakaraka_match", "discovery", f"{o_name}'s spouse-significator is {dk}",
        f"In the Jaimini scheme the planet at the lowest degree becomes the Darakaraka, the "
        f"significator of the spouse. In {o_name}'s chart that is {dk} at {dkp.dms} {dkp.sign}. "
        + (conv + " " if conv else "")
        + f"{len(hits)} independent placement{'s' if len(hits) != 1 else ''} in {x_name}'s chart "
        f"answer{'s' if len(hits) == 1 else ''} to it.",
        min(s, 0.95), classify_finding(grahas=[dk], houses=[7]), "jaimini", ev,
        grahas=[dk], houses=[7],
    )


def _d_vargottama(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    """Planets holding the same sign in the birth chart and the D9."""
    rows, ev = [], []
    weighty = {"Sun", "Moon", "Venus", "Jupiter", "Saturn"}
    for chart, who, src in ((a, na, "a"), (b, nb, "b")):
        vg = [bd for bd, p in chart.positions.items() if p.vargottama and bd in weighty]
        if not vg:
            continue
        rows.append((who, vg))
        for bd in vg:
            p = chart.positions[bd]
            ev.append(Evidence(
                f"{who}'s {bd} holds {p.sign} in the birth chart and {p.navamsa_sign} in the navamsa",
                src, "varga",
                {"body": bd, "sign": p.sign, "navamsa": p.navamsa_sign, "vargottama": True}))
    if not rows:
        return None
    parts = [f"{who}'s {', '.join(v)}" for who, v in rows]

    bodies = [e.data["body"] for e in ev]
    strength = 0.55 + 0.12 * len(bodies)
    signs = [e.data["sign"] for e in ev]
    if len(signs) > 1 and len(set(signs)) < len(signs):
        strength += 0.10   # several planets holding one sign in both charts
    relevant = set(RELATIONSHIP_KINDS[ctx["kind"]]["focus_grahas"])
    if relevant.intersection(bodies):
        strength += 0.10   # it is the significators of *this* bond that hold
    return Finding(
        "vargottama", "discovery", "What holds its shape in the ninth harmonic",
        "In the navamsa — the ninth harmonic chart the tradition reads for marriage and for the "
        "inner soul — most planets change sign. These do not: " + "; ".join(parts) + ". "
        "The surface and the core agree; what is shown is what is there.",
        min(strength, 0.9), "vijnanamaya", "parashari", ev,
        grahas=sorted({e.data["body"] for e in ev}),
    )


def _d_navamsa_moon(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ma, mb = a.positions["Moon"], b.positions["Moon"]
    if ma.navamsa_sign_index != mb.navamsa_sign_index:
        return None
    lord_a, lord_b = SIGN_LORDS[ma.sign_index], SIGN_LORDS[mb.sign_index]
    ev = [
        Evidence(f"{na}'s Moon at {ma.dms} {ma.sign} falls in {ma.navamsa_sign} in the navamsa",
                 "a", "varga", {"sign": ma.sign, "navamsa": ma.navamsa_sign}),
        Evidence(f"{nb}'s Moon at {mb.dms} {mb.sign} falls in {mb.navamsa_sign} in the navamsa",
                 "b", "varga", {"sign": mb.sign, "navamsa": mb.navamsa_sign}),
    ]
    extra = ""
    if lord_a == lord_b:
        extra = f" In the birth charts both Moons answer to {lord_a}."
        ev.append(Evidence(
            f"both Moon signs are ruled by {lord_a} ({ma.sign} and {mb.sign})",
            "both", "lord", {"lord": lord_a}))
    return Finding(
        "navamsa_moon_union", "discovery", "Two Moons, one sky",
        f"In the navamsa both Moons land in {ma.navamsa_sign}. In the chart the tradition "
        f"reserves for marriage and for the inner soul, the two hearts occupy one sign.{extra}",
        0.88, "manomaya", "parashari", ev, grahas=["Moon"],
    )


def _d_moon_dispositor(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ma, mb = a.positions["Moon"], b.positions["Moon"]
    lord_a, lord_b = SIGN_LORDS[ma.sign_index], SIGN_LORDS[mb.sign_index]
    if lord_a != lord_b or ma.navamsa_sign_index == mb.navamsa_sign_index:
        return None  # the navamsa finding already carries this
    return Finding(
        "moon_dispositor", "discovery", f"Both Moons answer to {lord_a}",
        f"{na}'s Moon rides in {ma.sign} and {nb}'s in {mb.sign}. Different signs, one ruler: "
        f"{lord_a}. The inner weather in both charts is governed by the same planet.",
        0.7, "manomaya", "nakshatra",
        [_ev(a, "Moon", na, "a"), _ev(b, "Moon", nb, "b"),
         Evidence(f"{ma.sign} and {mb.sign} are both ruled by {lord_a}", "both", "lord",
                  {"lord": lord_a})],
        grahas=["Moon", lord_a],
    )


def _d_manglik(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    if ctx["kind"] not in ROMANTIC_KINDS or not (a.has_birth_time and b.has_birth_time):
        return None
    ev, flags = [], {}
    for chart, who, src in ((a, na, "a"), (b, nb, "b")):
        mars = chart.positions["Mars"]
        from_lagna = mars.house in MANGLIK_HOUSES
        from_moon = chart.house_from_moon("Mars") in MANGLIK_HOUSES
        flags[src] = from_lagna or from_moon
        ev.append(Evidence(
            f"{who}'s Mars at {mars.dms} {mars.sign} sits in house {mars.house} from the lagna "
            f"and house {chart.house_from_moon('Mars')} from the Moon — "
            + ("a manglik placement" if flags[src] else "not a manglik placement"),
            src, "house",
            {"house_from_lagna": mars.house, "house_from_moon": chart.house_from_moon("Mars"),
             "manglik": flags[src]}))

    if not any(flags.values()):
        return None
    both = all(flags.values())
    same_sign = a.positions["Mars"].sign_index == b.positions["Mars"].sign_index
    if same_sign:
        ev.append(Evidence(
            f"both Mars stand in {a.positions['Mars'].sign}", "both", "position",
            {"sign": a.positions["Mars"].sign}))

    if both:
        summary = (
            "Both charts carry Mars in a manglik house. By the tradition's own rule two mangliks "
            "cancel each other: the same heat is present on both sides, so neither is met by "
            "someone unprepared for it."
            + (f" Both Mars stand in {a.positions['Mars'].sign}." if same_sign else "")
        )
        strength = 0.8
    else:
        who = na if flags["a"] else nb
        summary = (
            f"{who}'s Mars occupies a manglik house; the other chart does not answer it with the "
            "same placement. The classical remedies turn on this, and the tradition treats an "
            "uncancelled flag as work to be named rather than a verdict."
        )
        strength = 0.6
    return Finding(
        "manglik", "discovery" if both else "tapasya", "Kuja dosha, and whether it cancels",
        summary, strength, classify_finding(grahas=["Mars"], houses=[7]), "parashari", ev,
        grahas=["Mars"], houses=[7],
    )


def _d_cross_overlay(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> list[Finding]:
    """Where one person's planets land in the other's houses."""
    if not (a.has_birth_time and b.has_birth_time):
        return []
    focus = set(RELATIONSHIP_KINDS[ctx["kind"]]["focus_houses"])
    out: list[Finding] = []
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        for body in ("Sun", "Moon", "Venus", "Jupiter", "Saturn"):
            h = _house_in_other(owner, other, body)
            if h not in focus:
                continue
            p = owner.positions[body]
            out.append(Finding(
                f"overlay_{src}_{body.lower()}_{h}", "discovery",
                f"{o_name}'s {body} in {x_name}'s {_ordinal(h)} house",
                f"{o_name}'s {body} at {p.dms} {p.sign} falls into {x_name}'s {_ordinal(h)} house.",
                0.4 + (0.15 if h == 7 else 0.0),
                classify_finding(grahas=[body], houses=[h]), "parashari",
                [_ev(owner, body, o_name, src),
                 Evidence(f"{x_name}'s lagna rises in {other.lagna.sign}, placing that "
                          f"{p.sign} planet in the {_ordinal(h)} house",
                          "b" if src == "a" else "a", "house",
                          {"house": h, "lagna": other.lagna.sign})],
                grahas=[body], houses=[h],
            ))
    out.sort(key=lambda f: f.strength, reverse=True)
    return out[:3]


def _d_shared_dasha(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    when = ctx["as_of"]
    pa = periods_at(a.positions["Moon"].longitude, a.utc, when)
    pb = periods_at(b.positions["Moon"].longitude, b.utc, when)
    la, lb = pa["mahadasha"]["lord"], pb["mahadasha"]["lord"]
    ev = [
        Evidence(f"{na} is in {la} mahadasha, {pa['mahadasha']['elapsed']:.0%} elapsed, "
                 f"running to {pa['mahadasha']['end'][:10]}", "a", "dasha", pa["mahadasha"]),
        Evidence(f"{nb} is in {lb} mahadasha, {pb['mahadasha']['elapsed']:.0%} elapsed, "
                 f"running to {pb['mahadasha']['end'][:10]}", "b", "dasha", pb["mahadasha"]),
    ]
    if la == lb == "Saturn":
        return None  # the "two Saturns" tapasya carries this, and says more with it
    if la != lb:
        return Finding(
            "dasha_context", "discovery", "The seasons each of you is standing in",
            f"{na} is inside a {la} mahadasha and {nb} inside a {lb} one. Different long "
            "seasons, running concurrently.",
            0.35, "vijnanamaya", "parashari", ev, grahas=[la, lb],
        )
    return Finding(
        "shared_dasha", "discovery", f"Both inside a {la} mahadasha",
        f"Both of you are living inside a {la} mahadasha at the same time — {na}'s "
        f"{pa['mahadasha']['elapsed']:.0%} through, {nb}'s {pb['mahadasha']['elapsed']:.0%} through. "
        "The same planet is setting the terms of both lives at once.",
        0.75, "vijnanamaya", "parashari", ev, grahas=[la],
    )


def _d_nakshatra_twins(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    """Cross-chart planets sharing a star, beyond those already reported."""
    seen = {("Jupiter", "Moon"), ("Jupiter", "Venus"), ("Jupiter", "Sun")}
    pairs, ev = [], []
    for ba, pa_ in a.positions.items():
        for bb, pb_ in b.positions.items():
            if (ba, bb) in seen or ba in ("Rahu", "Ketu") or bb in ("Rahu", "Ketu"):
                continue
            if pa_.nakshatra_index == pb_.nakshatra_index:
                pairs.append((ba, bb, pa_.nakshatra))
                ev.append(Evidence(
                    f"{na}'s {ba} at {pa_.dms} {pa_.sign} and {nb}'s {bb} at {pb_.dms} "
                    f"{pb_.sign} both fall in {pa_.nakshatra}",
                    "both", "position",
                    {"a_body": ba, "b_body": bb, "nakshatra": pa_.nakshatra}))
    if not pairs:
        return None
    stars = sorted({p[2] for p in pairs})
    return Finding(
        "nakshatra_contacts", "discovery", "Where the two charts share a star",
        f"{len(pairs)} cross-chart contact{'s' if len(pairs) != 1 else ''} fall in the same "
        f"nakshatra: {', '.join(stars)}. "
        + " ".join(f"{s} is {TEMPERAMENT[s]}." for s in stars[:2]),
        min(0.35 + 0.08 * len(pairs), 0.7), "manomaya", "nakshatra", ev[:6],
        grahas=sorted({p[0] for p in pairs} | {p[1] for p in pairs}),
    )


# --------------------------------------------------------------------------
# Tapasya detectors — terrain, named so it cannot ambush anyone
# --------------------------------------------------------------------------

def _t_moon_temperament(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ia = a.positions["Moon"].nakshatra_index
    ib = b.positions["Moon"].nakshatra_index
    if ia == ib:
        return None
    sa, sb = NAKSHATRA_NAMES[ia], NAKSHATRA_NAMES[ib]
    gana_a, gana_b = NAKSHATRAS[ia][4], NAKSHATRAS[ib][4]
    strength = 0.6 if gana_a != gana_b else 0.45
    return Finding(
        "moon_temperament", "tapasya", "Two different weathers",
        f"{nb}'s Moon lives in {sb} — {TEMPERAMENT[sb]}. {na}'s lives in {sa} — "
        f"{TEMPERAMENT[sa]}. "
        + (f"The ganas differ, {gana_a} and {gana_b}: the two of you meet a difficult moment "
           "with different instincts before either of you has decided anything."
           if gana_a != gana_b else
           "Same gana, so the instincts agree; the difference is in tempo, not in kind."),
        strength, "manomaya", "nakshatra",
        [Evidence(f"{na}'s Moon at {a.positions['Moon'].dms} {a.positions['Moon'].sign} "
                  f"in {sa} ({gana_a} gana)", "a", "position",
                  {"nakshatra": sa, "gana": gana_a, "temperament": TEMPERAMENT[sa]}),
         Evidence(f"{nb}'s Moon at {b.positions['Moon'].dms} {b.positions['Moon'].sign} "
                  f"in {sb} ({gana_b} gana)", "b", "position",
                  {"nakshatra": sb, "gana": gana_b, "temperament": TEMPERAMENT[sb]})],
        grahas=["Moon"],
    )


def _t_submerged_mars(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    water = {3, 7, 11}  # Cancer, Scorpio, Pisces
    hidden_houses = {4, 8, 12}
    ev, hits = [], 0
    for chart, who, src in ((a, na, "a"), (b, nb, "b")):
        m = chart.positions["Mars"]
        conditions = []
        if m.sign_index in water:
            conditions.append(f"a water sign ({m.sign})")
        if m.house in hidden_houses:
            conditions.append(f"the {_ordinal(m.house)} house")
        if m.retrograde:
            conditions.append("retrograde motion")
        if not conditions:
            continue
        hits += 1
        ev.append(Evidence(
            f"{who}'s Mars at {m.dms} {m.sign}"
            + (f", house {m.house}" if m.house else "")
            + (" retrograde" if m.retrograde else "")
            + " — " + ", ".join(conditions),
            src, "position",
            {"sign": m.sign, "house": m.house, "retrograde": m.retrograde,
             "conditions": conditions}))
    if hits < 2:
        return None
    return Finding(
        "submerged_mars", "tapasya", "Anger that travels underwater",
        "Mars in both charts is placed where assertion does not announce itself. In this pair "
        "anger tends not to arrive as anger. It submerges, pools, and surfaces later as "
        "withdrawal or as flood. Neither of you will naturally open the hard conversation, "
        "which is precisely why it has to be scheduled rather than waited for.",
        0.7, "annamaya", "parashari", ev, grahas=["Mars"],
    )


def _t_twelfth_overlay(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    if not (a.has_birth_time and b.has_birth_time):
        return None
    for owner, other, o_name, x_name, src in ((a, b, na, nb, "a"), (b, a, nb, na, "b")):
        for body in ("Sun", "Moon", "Venus"):
            if _house_in_other(owner, other, body) != 12:
                continue
            p = owner.positions[body]
            ev = [Evidence(
                f"{o_name}'s {body} at {p.dms} {p.sign} falls in {x_name}'s twelfth house",
                src, "house", {"body": body, "house": 12})]
            twelfth_lord = owner.lord_of_house(12)
            ev.append(Evidence(
                f"{o_name}'s own twelfth house is ruled by {twelfth_lord}", src, "lord",
                {"twelfth_lord": twelfth_lord}))
            return Finding(
                "twelfth_overlay", "tapasya", "A twelfth-house love",
                f"{o_name}'s {body} lands in {x_name}'s twelfth house — the house of retreat, "
                "of what happens away from the world, of sanctuary and of loss. A bond with this "
                "contact is genuinely built for distance and for the protected visit, and often "
                "thrives there. The work is not to distrust the sanctuary. It is to keep the "
                "sanctuary from becoming the whole of the relationship: let ordinary daylight "
                "hours — calendars, errands, money, tiredness — carry some of the weight the "
                "beautiful hours have been carrying alone.",
                0.65, "anandamaya", "parashari", ev, grahas=[body], houses=[12])
    return None


def _t_shared_nadi(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ia, ib = a.positions["Moon"].nakshatra_index, b.positions["Moon"].nakshatra_index
    nadi_a, nadi_b = NAKSHATRAS[ia][5], NAKSHATRAS[ib][5]
    if nadi_a != nadi_b:
        return None
    return Finding(
        "shared_nadi", "tapasya", "One tide, two boats",
        f"Both birth stars fall in {nadi_a} nadi — {NAKSHATRA_NAMES[ia]} and "
        f"{NAKSHATRA_NAMES[ib]}. Nadi is the constitutional layer, the one the tradition weights "
        "most heavily and the one closest to the Ayurvedic reading of the body. Read plainly, it "
        "means the two of you deplete on the same tide. When one is empty the other tends to be "
        "empty too, and there is no natural counterweight inside the pair. Rest has to be "
        "deliberate, sometimes taken separately, and never read as a withdrawal of love.",
        0.75, "pranamaya", "koota",
        [Evidence(f"{na}'s Moon in {NAKSHATRA_NAMES[ia]} — {nadi_a} nadi", "a", "koota",
                  {"nakshatra": NAKSHATRA_NAMES[ia], "nadi": nadi_a}),
         Evidence(f"{nb}'s Moon in {NAKSHATRA_NAMES[ib]} — {nadi_b} nadi", "b", "koota",
                  {"nakshatra": NAKSHATRA_NAMES[ib], "nadi": nadi_b}),
         Evidence("Nadi koota scores 0 of 8 when both fall in the same nadi", "both", "koota",
                  {"score": 0.0, "maximum": 8.0})],
        grahas=["Moon"],
    )


def _t_rajju(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    if ctx["kind"] not in ROMANTIC_KINDS:
        return None
    sa = NAKSHATRA_NAMES[a.positions["Moon"].nakshatra_index]
    sb = NAKSHATRA_NAMES[b.positions["Moon"].nakshatra_index]
    if RAJJU_OF[sa] != RAJJU_OF[sb]:
        return None
    band = RAJJU_OF[sa]
    return Finding(
        "rajju", "tapasya", f"Both stars in {band} rajju",
        f"In the South Indian screen both Moons fall in {band} rajju — {RAJJU_MEANING[band]}. "
        "Rajju carries veto weight in that tradition precisely because a bond strained at a "
        "single point is strained repeatedly at that same point. Named here so it is a known "
        "feature of the terrain rather than a recurring surprise.",
        0.6, "pranamaya", "koota",
        [Evidence(f"{na}'s Moon in {sa} — {band} rajju", "a", "koota", {"rajju": band}),
         Evidence(f"{nb}'s Moon in {sb} — {band} rajju", "b", "koota", {"rajju": band})],
        grahas=["Moon"],
    )


def _t_bhakoot(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    sa, sb = a.positions["Moon"].sign_index, b.positions["Moon"].sign_index
    fwd, rev = ((sb - sa) % 12) + 1, ((sa - sb) % 12) + 1
    axis = tuple(sorted((fwd, rev)))
    names = {(6, 8): "shadashtaka — the six-eight axis",
             (2, 12): "dwirdwadasha — the two-twelve axis",
             (5, 9): "navapancham — the five-nine axis"}
    if axis not in names:
        return None
    return Finding(
        "bhakoot", "tapasya", "The Moon signs stand on a strained axis",
        f"{na}'s Moon rides in {SIGNS[sa]} and {nb}'s in {SIGNS[sb]}: {fwd} and {rev} from each "
        f"other, the {names[axis]}. Bhakoot is the koota that speaks to the running of a shared "
        "household rather than to attraction, and it scores nothing here. In practice this shows "
        "up in logistics and in resources far more than in feeling — the two of you can be close "
        "and still find the ordinary arrangements harder than they look from outside.",
        0.6, "annamaya", "koota",
        [Evidence(f"{na}'s Moon in {SIGNS[sa]}, {nb}'s in {SIGNS[sb]} — {fwd}/{rev}",
                  "both", "koota", {"forward": fwd, "reverse": rev, "axis": names[axis]}),
         Evidence("Bhakoot koota scores 0 of 7 on this axis", "both", "koota",
                  {"score": 0.0, "maximum": 7.0})],
        grahas=["Moon"],
    )


def _t_shared_saturn(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    when = ctx["as_of"]
    pa = periods_at(a.positions["Moon"].longitude, a.utc, when)
    pb = periods_at(b.positions["Moon"].longitude, b.utc, when)
    if pa["mahadasha"]["lord"] != "Saturn" or pb["mahadasha"]["lord"] != "Saturn":
        return None
    ev = [
        Evidence(f"{na} is in Saturn mahadasha until {pa['mahadasha']['end'][:10]}",
                 "a", "dasha", pa["mahadasha"]),
        Evidence(f"{nb} is in Saturn mahadasha until {pb['mahadasha']['end'][:10]}",
                 "b", "dasha", pb["mahadasha"]),
    ]
    for chart, who, src in ((a, na, "a"), (b, nb, "b")):
        s = chart.positions["Saturn"]
        ev.append(Evidence(
            f"{who}'s Saturn at {s.dms} {s.sign}"
            + (f", house {s.house}" if s.house else "")
            + (f", {s.dignity}" if s.dignity else ""),
            src, "position", {"sign": s.sign, "house": s.house, "dignity": s.dignity}))
    return Finding(
        "shared_saturn", "tapasya", "Two Saturns, no recess",
        "Both of you are inside a Saturn mahadasha at the same time. Saturn's long season "
        "rewards duty and postpones ease, and two people running it together can build "
        "something genuinely beautiful and forget to live inside it. Delight is not decoration "
        "in this configuration. It is the corrective, and correctives get scheduled.",
        0.7, "vijnanamaya", "parashari", ev, grahas=["Saturn"],
    )


def _t_same_kosha(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ka, kb = ctx["kosha_a"], ctx["kosha_b"]
    if ka["emphasis"] != kb["emphasis"]:
        return None
    from .koshas import KOSHA_META
    k = ka["emphasis"]
    meta = KOSHA_META[k]
    return Finding(
        "same_kosha", "tapasya", f"Both charts weighted toward {meta['sanskrit']}",
        f"Both charts put their weight in the same sheath — {meta['sanskrit']}, "
        f"{meta['english']}: {meta['domain']}. Two people living most intensely in the same "
        "layer see it with unusual sympathy and cannot easily see past it for each other. "
        "Whatever that sheath does not cover will need to be tended on purpose, because "
        "neither of you will be the one who notices it first.",
        0.5, k, "kosha",
        [Evidence(f"{na}'s chart weights {k} most heavily", "a", "derived",
                  {"emphasis": k, "sheaths": ka["sheaths"][:2]}),
         Evidence(f"{nb}'s chart weights {k} most heavily", "b", "derived",
                  {"emphasis": k, "sheaths": kb["sheaths"][:2]})],
    )


def _t_debilitated_key(a: Chart, b: Chart, na: str, nb: str, ctx: dict) -> Finding | None:
    ev = []
    for chart, who, src in ((a, na, "a"), (b, nb, "b")):
        keys = {"Moon", "Venus"}
        if chart.has_birth_time:
            keys.add(chart.lord_of_house(7))
        for body in sorted(keys):
            p = chart.positions[body]
            if p.dignity == "debilitated":
                role = " (the lord of the seventh)" if chart.has_birth_time and body == chart.lord_of_house(7) else ""
                ev.append(Evidence(
                    f"{who}'s {body}{role} is debilitated at {p.dms} {p.sign}"
                    + (f", house {p.house}" if p.house else ""),
                    src, "position", {"body": body, "sign": p.sign, "house": p.house,
                                      "dignity": "debilitated"}))
    if not ev:
        return None
    return Finding(
        "debilitated_key", "tapasya", "A planet working from its hardest ground",
        "One of the planets that carries this bond is placed in the sign it finds hardest. "
        "Debilitation in the tradition is not damage; it is a planet asked to do its work "
        "without the usual footing, which tends to mean the capacity is real but arrives late, "
        "effortfully, and with less confidence than it deserves. Expect it to need saying out "
        "loud more often than it should have to.",
        0.5, "vijnanamaya", "parashari", ev,
        grahas=sorted({e.data["body"] for e in ev}),
    )


def _ordinal(n: int) -> str:
    words = {1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
             7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth"}
    return words.get(n, str(n))


DISCOVERY_DETECTORS = [
    _d_nodal_axis, _d_node_on_angle, _d_luminary_on_lagna, _d_jupiter_blessing,
    _d_darakaraka, _d_vargottama, _d_navamsa_moon, _d_moon_dispositor,
    _d_manglik, _d_shared_dasha, _d_nakshatra_twins,
]
TAPASYA_DETECTORS = [
    _t_moon_temperament, _t_submerged_mars, _t_twelfth_overlay, _t_shared_nadi,
    _t_rajju, _t_bhakoot, _t_shared_saturn, _t_same_kosha, _t_debilitated_key,
]


def synastry(a: Chart, b: Chart, *, name_a: str = "A", name_b: str = "B",
             kind: str = "beloved", as_of: datetime | None = None,
             max_discoveries: int = 6, max_tapasya: int = 5) -> dict:
    """Read two charts against each other and return ranked, evidenced findings."""
    if kind not in RELATIONSHIP_KINDS:
        raise ValueError(f"Unknown relationship kind {kind!r}. "
                         f"Expected one of: {', '.join(sorted(RELATIONSHIP_KINDS))}.")
    as_of = as_of or datetime.now(timezone.utc)
    if as_of.tzinfo is None:
        as_of = as_of.replace(tzinfo=timezone.utc)

    ctx = {
        "kind": kind, "as_of": as_of,
        "kosha_a": kosha_profile(a), "kosha_b": kosha_profile(b),
    }

    raw: list[Finding] = []
    for det in DISCOVERY_DETECTORS:
        f = det(a, b, name_a, name_b, ctx)
        if f is not None:
            raw.append(f)
    raw.extend(_d_cross_overlay(a, b, name_a, name_b, ctx))

    # A detector may downgrade its own finding to tapasya -- an uncancelled Kuja
    # dosha is terrain, not a discovery -- so the split happens on what came back.
    tapasya = [f for f in raw if f.kind == "tapasya"]
    discoveries = [f for f in raw if f.kind == "discovery"]

    for det in TAPASYA_DETECTORS:
        f = det(a, b, name_a, name_b, ctx)
        if f is not None:
            tapasya.append(f)

    pinned = PINNED_ROMANTIC if kind in ROMANTIC_KINDS else set()

    def _take(findings: list[Finding], limit: int) -> list[Finding]:
        """Highest-ranked findings, plus any mandatory check that fired.

        A pinned finding is additional to the ranked ones rather than competing
        with them: the limit governs how much a reading chooses to say, and the
        mandatory checks are not the reading's choice to make.
        """
        findings.sort(key=lambda f: f.strength, reverse=True)
        must = [f for f in findings if f.id in pinned]
        rest = [f for f in findings if f.id not in pinned]
        return must + rest[:limit]

    discoveries = _take(discoveries, max_discoveries)
    tapasya = _take(tapasya, max_tapasya)

    # Composition order: outward-in through the sheaths, then by strength.
    from .koshas import kosha_rank
    discoveries.sort(key=lambda f: (kosha_rank(f.kosha), -f.strength))

    out: dict = {
        "relationship": {
            "kind": kind, "label": RELATIONSHIP_KINDS[kind]["label"],
            "koota_applicable": RELATIONSHIP_KINDS[kind]["koota"],
        },
        "as_of": as_of.isoformat(),
        "discoveries": [f.to_dict() for f in discoveries],
        "tapasya": [f.to_dict() for f in tapasya],
        "koshas": {"a": ctx["kosha_a"], "b": ctx["kosha_b"]},
    }

    if RELATIONSHIP_KINDS[kind]["koota"]:
        moon_a = a.positions["Moon"].longitude
        moon_b = b.positions["Moon"].longitude
        out["ashta_koota"] = ashta_koota(moon_a, moon_b)
        out["dasa_porutham"] = dasa_porutham(moon_a, moon_b)
    else:
        out["koota_note"] = (
            "Ashta Koota and Dasa Porutham are marriage instruments. They are not run for "
            f"{RELATIONSHIP_KINDS[kind]['label']}, because a score built to screen a betrothal "
            "says nothing meaningful about this bond and would only lend a number false weight."
        )

    out["karakas"] = {
        "a": [k.to_dict() for k in karaka_map(a).values()],
        "b": [k.to_dict() for k in karaka_map(b).values()],
    }
    return out
