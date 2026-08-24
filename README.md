# The Observatory

A contemplative instrument built on sidereal Vedic astrology. Enter two births
and it reads the charts against each other — what they say to one another, the
terrain the two people will have to work, and one practice.

The organising commitment: **the astronomy is computed, the prose is written,
and the writing may not contain any astrology the computation did not produce.**
A reader trusts "his Jupiter at 10°48' Libra, four degrees from her Moon, both
in Swati" because it was calculated. That trust does not survive the first
invented degree, so a guard checks every finished reading against the computed
findings before anyone sees it.

---

## What is here

| Directory | What it is |
| --- | --- |
| `astro-data-api/` | The chart service. Python, FastAPI, Swiss Ephemeris. Computes every piece of astrology in the product. Stateless — it stores nothing. |
| `packages/frameworks/` | The contemplative frameworks: the doctrine, the output schema, and the guard that enforces them. One source, shared by everything that writes. |
| `supabase/functions/` | Edge functions. Hold the secrets, orchestrate compute → write → guard. |
| `lovable/` | The front end. Vite + React + TypeScript, ready for Lovable. |
| `site/` | A Next.js reference implementation of the same thing. Useful for local development; not required in production. |
| `docs/` | Deployment, the frameworks in prose, and the original project canon. |

Two front ends exist because they serve different purposes: `lovable/` is what
goes under your domain, `site/` is where the pieces were built and is easier to
run end to end locally. They share `packages/frameworks/` and the same design
system. If you never want to touch Next.js, `site/` can be deleted without
affecting anything.

---

## The three lineages

Readings draw on three traditions at once, and the code keeps them distinct
rather than blending them into generic astrology:

- **Jyotisha — Parashari and Jaimini.** Grahas, bhavas, whole-sign houses,
  Vimshottari dashas, and the chara karakas. Maps ripening karma and the long
  seasons of a life, not a personality type.
- **The nakshatras.** The older lunar stream: twenty-seven star mansions read
  through the Moon as *manas* — inner emotional weather and devotional
  temperament.
- **Pancha Kosha and Samkhya.** The five sheaths of the Taittiriya Upanishad,
  which give every reading its order, and the three gunas underneath.

The classical matchmaking grids — Ashta Koota's thirty-six points and the
ten-parameter Dasa Porutham — are computed for romantic bonds and **deliberately
withheld** for a child, a parent, a sibling or a friend. Scoring a mother and her
son on a betrothal grid would be a category error wearing the costume of rigour.

## The five sheaths give a reading its order

Every finding is assigned a sheath, and readings are composed outward-in:
Annamaya (body) → Pranamaya (breath) → Manomaya (mind) → Vijnanamaya
(discernment) → Anandamaya. Opening at the level of soul and destiny before
touching body and breath is the standard failure of commercial astrology, and
the ordering rule makes it structurally hard.

The same model decides where a practice may live. A practice belongs to the two
outer sheaths — something done, with the body or with rhythm and time. An
instruction aimed at the thinking mind ("notice when you feel anxious", "journal
about the pattern") installs a second observer inside the reader and feeds the
ego the practice exists to quiet. That intuition is a rule the guard actually
checks.

---

## The frameworks are enforced, not requested

Three layers, each doing something the others cannot:

| Layer | What it does |
| --- | --- |
| **Doctrine** | Named, versioned rules, each with its rationale and an honest declaration of how it is enforced — `structural`, `guard`, or `prompt`. A rule marked `prompt` is one nobody has found a way to check yet, and saying so beats implying rigour the system lacks. |
| **Schema** | The output contract. Several rules are unbreakable because the shape makes them so: a passage cannot exist without evidence ids; a reading cannot carry two practices; a practice has nowhere to put an unbounded duration. |
| **Guard** | Deterministic validation of the finished text against the computed findings. Catches invented degrees and houses, forbidden registers, prediction, self-monitoring practices, out-of-order sheaths, and a koota score quoted without the cancellations that answer it. |

A draft that fails the guard is handed its violations and rewritten once. A
second failure returns an error rather than shipping the prose. The frameworks
are only worth having if something actually refuses.

Full detail: [`docs/FRAMEWORKS.md`](docs/FRAMEWORKS.md).

---

## Calibration

The engine was built against a dispatch prepared by hand before any of this
existed. From birth data alone it independently rediscovers **all six** of that
document's discoveries and **all five** of its blind spots, with every position
matching to within one arcminute.

`astro-data-api/tests/test_fixture_dispatch.py` pins this. It is the regression
test that matters: if the engine cannot rediscover what a careful human
astrologer found in two charts, it is not ready to write for anybody.

Two things the calibration surfaced that are worth knowing:

- **The nodes are true, not mean.** The two conventions differ by more than a
  degree for those births — enough to move Rahu into a different nakshatra. The
  original used true nodes, so that is the default, and a test pins it.
- **Birth time dominates everything.** For one of the fixture charts, a
  three-minute error moves the rising sign from Leo to Cancer and renumbers
  every house. The service reports how close a lagna sits to a sign boundary,
  and the document says so plainly rather than projecting confidence it has not
  earned.

---

## Running it locally

```bash
# 1. The chart service
cd astro-data-api
python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python download_ephe.py
.venv/bin/python -m pytest              # 32 tests, including the calibration fixture
.venv/bin/uvicorn server:app --port 8000

# 2. The frameworks
npm install
npm test                                # 17 tests: the guard, exercised

# 3. A front end
cd site && npm run dev                  # Next.js, http://localhost:3000
# or
cd lovable && npm run dev               # Vite, http://localhost:5173 — try /preview
```

`ANTHROPIC_API_KEY` is needed only to write prose. Everything else — the charts,
the findings, the koota screens, the whole `/preview` page — computes without it.

---

## Putting it under your own domain

See **[`docs/DEPLOYING.md`](docs/DEPLOYING.md)**. Short version: the chart
service goes on any container host, the edge functions go to Supabase, and
Lovable serves the front end with your domain attached. Lovable cannot host the
chart service — Swiss Ephemeris is a compiled extension with data files on disk —
and it must not hold the API keys, which is why there are three pieces rather
than one.

If you plan to have Lovable edit the front end, paste
[`docs/LOVABLE-BRIEF.md`](docs/LOVABLE-BRIEF.md) into it first. Left to itself
it will cheerfully reimplement the astrology in JavaScript, which would quietly
destroy the only thing here worth having.

---

```
Love · Serve · Remember · Tell the truth
```
