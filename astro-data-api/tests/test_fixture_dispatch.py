"""Regression test against the hand-prepared dispatch this feature reproduces.

The Maggie & Stephen dispatch was computed by hand before this service existed.
It is the calibration fixture: if the engine cannot rediscover what a careful
human astrologer found in these two charts, the engine is not ready to write
for anybody. Every expected value below is read off that document.
"""

from datetime import datetime, timezone

import pytest

from observatory.ephemeris import compute_chart
from observatory.synastry import synastry

MAGGIE = dict(birth_datetime="1988-09-15T04:07:00", timezone_name="America/Chicago",
              latitude=41.8781, longitude=-87.6298, name="Maggie")
STEPHEN = dict(birth_datetime="1970-01-16T21:42:00", timezone_name="America/Chicago",
               latitude=30.6944, longitude=-88.0431, name="Stephen")
AS_OF = datetime(2026, 7, 9, tzinfo=timezone.utc)


@pytest.fixture(scope="module")
def maggie():
    return compute_chart(**MAGGIE)


@pytest.fixture(scope="module")
def stephen():
    return compute_chart(**STEPHEN)


@pytest.fixture(scope="module")
def reading(maggie, stephen):
    return synastry(maggie, stephen, name_a="Maggie", name_b="Stephen",
                    kind="beloved", as_of=AS_OF)


# Degree, sign, nakshatra and whole-sign house exactly as printed in the dispatch.
MAGGIE_EXPECTED = {
    "Sun": ("29°02'", "Leo", "U. Phalguni", 1),
    "Moon": ("14°55'", "Libra", "Swati", 3),
    "Mercury": ("25°35'", "Virgo", "Chitra", 2),
    "Venus": ("14°46'", "Cancer", "Pushya", 12),
    "Mars": ("15°08'", "Pisces", "U. Bhadrapada", 8),
    "Jupiter": ("12°17'", "Taurus", "Rohini", 10),
    "Saturn": ("2°26'", "Sagittarius", "Mula", 5),
    "Rahu": ("20°22'", "Aquarius", "P. Bhadrapada", 7),
    "Ketu": ("20°22'", "Leo", "P. Phalguni", 1),
}
STEPHEN_EXPECTED = {
    "Sun": ("3°11'", "Capricorn", "U. Ashadha", 5),
    "Moon": ("3°46'", "Taurus", "Krittika", 9),
    "Mercury": ("24°37'", "Sagittarius", "P. Ashadha", 4),
    "Venus": ("1°20'", "Capricorn", "U. Ashadha", 5),
    "Mars": ("0°49'", "Pisces", "P. Bhadrapada", 7),
    "Jupiter": ("10°48'", "Libra", "Swati", 2),
    "Saturn": ("8°47'", "Aries", "Ashwini", 8),
    "Rahu": ("19°35'", "Aquarius", "Shatabhisha", 6),
    "Ketu": ("19°35'", "Leo", "P. Phalguni", 12),
}


def _dm_to_minutes(dms: str) -> int:
    deg, rest = dms.split("°")
    return int(deg) * 60 + int(rest.rstrip("'"))


@pytest.mark.parametrize("body", sorted(MAGGIE_EXPECTED))
def test_maggie_positions(maggie, body):
    dms, sign, nak, house = MAGGIE_EXPECTED[body]
    p = maggie.positions[body]
    assert p.sign == sign
    assert p.nakshatra == nak
    assert p.house == house
    # The published dispatch rounds to the arcminute; allow one minute of drift.
    assert abs(_dm_to_minutes(p.dms) - _dm_to_minutes(dms)) <= 1


@pytest.mark.parametrize("body", sorted(STEPHEN_EXPECTED))
def test_stephen_positions(stephen, body):
    dms, sign, nak, house = STEPHEN_EXPECTED[body]
    p = stephen.positions[body]
    assert p.sign == sign
    assert p.nakshatra == nak
    assert p.house == house
    assert abs(_dm_to_minutes(p.dms) - _dm_to_minutes(dms)) <= 1


def test_lagnas(maggie, stephen):
    assert (maggie.lagna.sign, maggie.lagna.nakshatra) == ("Leo", "Magha")
    assert abs(_dm_to_minutes(maggie.lagna.dms) - _dm_to_minutes("0°09'")) <= 1
    assert (stephen.lagna.sign, stephen.lagna.nakshatra) == ("Virgo", "U. Phalguni")
    assert abs(_dm_to_minutes(stephen.lagna.dms) - _dm_to_minutes("1°01'")) <= 1


def test_true_nodes_are_what_the_dispatch_used(maggie):
    """The published nodes match the true node, not the mean node.

    The two conventions differ by more than a degree here, which is enough to
    move Rahu from Shatabhisha into P. Bhadrapada. The dispatch's claim that the
    two Rahus stand "less than one degree" apart only holds for true nodes, so
    that is the service default and this test pins it.
    """
    mean = compute_chart(**{**MAGGIE, "node_type": "mean"})
    assert maggie.positions["Rahu"].nakshatra == "P. Bhadrapada"
    assert mean.positions["Rahu"].nakshatra == "Shatabhisha"


def test_all_six_published_discoveries_are_rediscovered(reading):
    found = {d["id"] for d in reading["discoveries"]}
    for expected in (
        "nodal_axis",            # 01 — one nodal cycle apart
        "luminary_on_lagna",     # 02 — her Sun on his rising, in U. Phalguni
        "jupiter_blessing",      # 03 — his Jupiter on her Moon
        "darakaraka_match",      # 04 — her Darakaraka is Saturn
        "vargottama",            # 05 — his steadiness is structural
        "navamsa_moon_union",    # 06 — two Moons, one sky
    ):
        assert expected in found, f"{expected} missing from {sorted(found)}"


def test_all_five_published_blind_spots_are_rediscovered(reading):
    found = {t["id"] for t in reading["tapasya"]}
    for expected in (
        "moon_temperament",   # I   — the blade and the breeze
        "submerged_mars",     # II  — anger moves underwater
        "twelfth_overlay",    # III — a twelfth-house romance
        "shared_nadi",        # IV  — one tide, two boats
        "shared_saturn",      # V   — two Saturns, no recess
    ):
        assert expected in found, f"{expected} missing from {sorted(found)}"


def test_nodal_separation_is_under_one_degree(reading):
    nodal = next(d for d in reading["discoveries"] if d["id"] == "nodal_axis")
    turns = next(e for e in nodal["evidence"] if e["kind"] == "derived")
    assert turns["data"]["nodal_turns"] == pytest.approx(1.0, abs=0.05)


def test_darakaraka_is_saturn_and_also_the_seventh_lord(maggie):
    from observatory.jaimini import spouse_signature
    sig = spouse_signature(maggie)
    assert sig["darakaraka"]["graha"] == "Saturn"
    assert sig["seventh_lord"] == "Saturn"
    assert sig["darakaraka_is_seventh_lord"] is True
    assert maggie.positions["Saturn"].house == 5   # "partnership entering through romance"


def test_stephens_sun_and_venus_are_vargottama(stephen):
    assert stephen.positions["Sun"].vargottama
    assert stephen.positions["Venus"].vargottama
    assert stephen.positions["Sun"].navamsa_sign == "Capricorn"
    assert stephen.positions["Venus"].navamsa_sign == "Capricorn"


def test_both_are_manglik_and_cancel(reading):
    manglik = next((d for d in reading["discoveries"] if d["id"] == "manglik"), None)
    assert manglik is not None, "expected a cancelled Kuja dosha finding"
    assert manglik["kind"] == "discovery"      # cancelled, so not terrain
    assert "cancel" in manglik["summary"]


def test_both_are_in_saturn_mahadasha_in_2026(maggie, stephen):
    from observatory.dasha import periods_at
    for chart in (maggie, stephen):
        p = periods_at(chart.positions["Moon"].longitude, chart.utc, AS_OF)
        assert p["mahadasha"]["lord"] == "Saturn"


def test_koota_screen_scores_low_and_says_so(reading):
    ak = reading["ashta_koota"]
    assert ak["total"] < 18.0
    assert ak["meets_threshold"] is False
    scored = {k["name"]: k["score"] for k in ak["kootas"]}
    assert scored["Nadi"] == 0.0        # same nadi
    assert scored["Bhakoot"] == 0.0     # 6/8 axis
    assert scored["Graha Maitri"] == 5.0  # both Moons ruled by Venus


def test_dasa_porutham_passes_both_vetoes(reading):
    dp = reading["dasa_porutham"]
    assert dp["veto_failures"] == []


def test_every_finding_carries_checkable_evidence(reading):
    for finding in reading["discoveries"] + reading["tapasya"]:
        assert finding["evidence"], f"{finding['id']} asserts without evidence"
        for e in finding["evidence"]:
            assert e["statement"].strip()
            assert e["source"] in ("a", "b", "both")


def test_koota_grids_are_withheld_for_non_romantic_bonds(maggie, stephen):
    """Running a betrothal screen over a parent and child would be a category
    error dressed as rigour."""
    result = synastry(maggie, stephen, name_a="Maggie", name_b="Stephen",
                      kind="child", as_of=AS_OF)
    assert "ashta_koota" not in result
    assert "dasa_porutham" not in result
    assert "koota_note" in result


def test_no_birth_time_withholds_houses_rather_than_guessing():
    chart = compute_chart(**{**MAGGIE, "has_birth_time": False})
    assert chart.lagna is None
    assert all(p.house is None for p in chart.positions.values())
    from observatory.jaimini import spouse_signature
    sig = spouse_signature(chart)
    assert "seventh_lord" not in sig
    assert sig["testimony_count"] == 1
