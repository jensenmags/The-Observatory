# The chart service

Sidereal Jyotisha over Swiss Ephemeris. Stateless: birth data arrives,
positions leave, nothing is written down.

It is a separate deployment from the site because `pyswisseph` is a compiled
extension that needs its data files on disk, and because keeping the
computation behind one door means every reading in the product is calibrated
against the same instrument.

## Conventions

| | |
|---|---|
| Zodiac | Sidereal |
| Ayanamsa | Lahiri |
| Houses | Whole-sign |
| Nodes | True by default (`mean` available per request) |
| Ephemeris | Swiss Ephemeris, 1800–2399 CE |

Birth times are always a **local wall-clock time plus an IANA zone name**, never
a UTC offset. A birth in Chicago in 1988 and one in 1968 do not share an offset,
and any design that stores `UTC-5` instead of `America/Chicago` has already lost.

## Endpoints

| Method | Path | Returns |
|---|---|---|
| `GET` | `/health` | Status and whether the ephemeris files are present |
| `POST` | `/vedic/natal` | Positions, nakshatras, padas, houses, dignities, D9 |
| `POST` | `/vedic/period` | Vimshottari maha/antar/pratyantardasha and upcoming changes |
| `POST` | `/vedic/chart-context` | Everything a single-person reading may be written from |
| `POST` | `/vedic/synastry` | Ranked, evidence-bearing cross-chart findings |

Set `SERVICE_TOKEN` to require an `x-observatory-token` header. Absent
configuration leaves the service open, which is fine locally and must not be how
it is deployed.

## Modules

| File | Responsibility |
|---|---|
| `constants.py` | Canonical reference data: signs, 27 nakshatras, Vimshottari proportions, koota tables |
| `ephemeris.py` | The only module that touches `swisseph`. Charts, D9, lagna sensitivity |
| `dasha.py` | Vimshottari periods |
| `jaimini.py` | Chara karakas; the Darakaraka and the gathered spouse signature |
| `koshas.py` | Pancha Kosha weighting, guna balance, and finding classification |
| `kootas.py` | Ashta Koota (36 points) and Dasa Porutham (10 parameters) |
| `synastry.py` | The Thread Room: 11 discovery detectors, 9 tapasya detectors |
| `reading.py` | Assembles a chart into the payload a reading is written from |

## Findings

`synastry.py` emits **findings**, not prose. Each carries an id, a plain
statement of the geometry, a strength for ranking, the sheath it should be
spoken in, and the literal evidence it rests on:

```json
{
  "id": "jupiter_blessing",
  "kind": "discovery",
  "strength": 0.83,
  "kosha": "vijnanamaya",
  "lineage": "parashari",
  "summary": "Stephen's Jupiter at 10°48' Libra stands 4.12° from Maggie's Moon…",
  "evidence": [
    { "source": "b", "kind": "position",
      "statement": "Stephen's Jupiter at 10°48' Libra in Swati, house 2" },
    { "source": "both", "kind": "derived",
      "statement": "separation 4.12°",
      "data": { "separation": 4.116, "jupiter_rules_seventh": true } }
  ]
}
```

The site's guard checks generated prose against exactly this. Precision about
degrees is only trustworthy when the degrees were computed rather than
generated.

Findings the tradition requires a matchmaker to check every time — currently
Kuja Dosha — are **pinned**: they are additional to the ranked findings rather
than competing with them, so a mandatory check is never squeezed out by six
prettier results.

## Tests

```bash
.venv/bin/python -m pytest      # 32 tests
```

`tests/test_fixture_dispatch.py` is the calibration fixture: a dispatch prepared
by hand before this service existed. It pins every position to the arcminute,
both lagnas, the true-node convention, all six published discoveries and all
five published blind spots.
