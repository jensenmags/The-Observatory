# The Observatory

A contemplative instrument built on sidereal Vedic astrology, and the sixth of
its six instruments: **the Thread Room** — enter two births and it reads the
charts against each other, what they say to one another, the terrain the two
people will have to work, and one practice.

The organising commitment: **the astronomy is computed, the prose is written,
and the writing may not contain any astrology the computation did not produce.**
A reader trusts "his Jupiter at 10°48' Libra, four degrees from her Moon, both
in Swati" because it was calculated. That trust does not survive the first
invented degree, so a guard checks every finished reading against the computed
findings before anyone sees it.

---

## This project currently exists as two halves

**Live**, at `observatoryportal.com`: a marketing and waitlist site, built
separately in Lovable (TanStack Start, Supabase). It names five instruments —
Sky, Mind, System, Body, Lineage — collects a name, email, and optionally a
birth date/time/place, and promises a Sky Chart later. It computes no
astrology; the birth fields are stored for future use.

**Built here, not yet deployed:** the reading engine — the sixth instrument,
the Thread Room, working end to end. Given two births it computes real
Vedic charts, reads them against each other, and writes a guarded reading.
This repository is that engine, plus a reference front end and everything
needed to deploy it.

The two halves are not yet one codebase. `docs/LOVABLE-TEACH-PROMPT.md` is a
prompt for the live site's Lovable project — paste it in and it briefs Lovable
on this engine and asks it to add a Thread Room route that calls it, reusing
the live site's own Supabase project rather than starting a third one.

**Two things about the live site are unresolved, on purpose — see below
before writing any copy that touches either.**

---

## Two open conflicts

**Lineage.** The live site's decision log removed all Brenda Laurel material
as a hard constraint, replacing it with NYU media ecology (Postman, McLuhan,
Terence Moran). `docs/observatory_canon_hub.html` — the original project
canon, predating that decision — still lists Brenda Laurel & Purple Moon as a
founding influence. These directly contradict each other. Nothing in this
repository resolves it; the teaching prompt asks Lovable to ask the keeper
rather than pick.

**Palette.** The live site uses "Observatory Logbook" — dawn paper, ink,
brass, near-zero border radius, built for daylight reading. This engine's
reference UI uses a different palette entirely — near-black indigo with a
magenta glow, built for a long document read at night (sampled from a
reference image; see the git history for the derivation). Whether the Thread
Room page should match the live site or intentionally register as a distinct
instrument is a real design decision, not a default either codebase should
assume.

---

## What is here

| Directory | What it is |
| --- | --- |
| `astro-data-api/` | The chart service. Python, FastAPI, Swiss Ephemeris. Computes every piece of astrology in the product. Stateless — it stores nothing. |
| `packages/frameworks/` | The contemplative frameworks: the doctrine, the output schema, and the guard that enforces them. One source, shared by everything that writes. |
| `supabase/functions/` | Edge functions. Hold the secrets, orchestrate compute → write → guard. |
| `lovable/` | A standalone front end. Vite + React + TypeScript, ready to deploy on its own if the Thread Room is not being folded into the live site. |
| `site/` | A Next.js reference implementation of the same thing. Useful for local development; not required in production. |
| `docs/` | Deployment, the frameworks in prose, the Lovable teaching prompt, and the original project canon. |

Two front ends exist because they serve different purposes: `lovable/` is a
complete standalone deploy, `site/` is where the pieces were built and is
easier to run end to end locally. They share `packages/frameworks/` and the
same design system. If the Thread Room is folded into the live TanStack Start
site instead (see `docs/LOVABLE-TEACH-PROMPT.md`), neither front end here is
needed in production — only `astro-data-api/`, `packages/frameworks/`, and
the two edge functions under `supabase/functions/`.

---

## The six instruments

The live site documents five. The engine here is a working implementation of
the sixth:

| # | Instrument | What it reads | Status |
| --- | --- | --- | --- |
| 1 | Sky Chart | The natal chart — the weather one was born into | Named on the live site; not yet computed there |
| 2 | Mind Chart | Cognitive and attentional patterns | Named on the live site |
| 3 | System Chart | The environments and structures one moves inside | Named on the live site |
| 4 | Body Chart | Somatic patterns | Named on the live site |
| 5 | Lineage Chart | Inherited patterns, intellectual and familial | Named on the live site |
| 6 | **Thread Room** | A cross-chart reading between two people — not compatibility, the architecture, named | **Built here.** Real computation, guarded writing, calibrated against a hand-prepared reading. |

A seventh page sits in front of all of them: **the Antechamber**, a one-birth
teaser at `lovable/src/pages/Antechamber.tsx` (`/antechamber`, preview at
`/antechamber/preview`). It computes a real chart, features two or three
facts a fixed, deterministic selector picks from it — never a ranking that
could drift — writes a short guarded reading over them, and stops there
deliberately: the schema gives it no `practice` field at all
(`TeaserSchema`), because a threshold does not assign homework. The Supabase
`teaser` edge function backs it; an email left afterward is stored in this
repository's own `antechamber_signups` table (see the migration under
`supabase/migrations/`) rather than guessed into the live site's, since this
repo has no access to that project's schema.

## The three lineages the Thread Room draws on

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

This is the same standard of voice the live site's own decision log already
holds itself to (in-world, patient, no exclamation marks, no growth-marketing
verbs) — the guard is that standard made mechanically checkable rather than a
separate one.

Full detail: [`docs/FRAMEWORKS.md`](docs/FRAMEWORKS.md).

---

## Calibration

The engine was built against a Thread Room reading prepared by hand before any
of this existed. From birth data alone it independently rediscovers **all
six** of that document's discoveries and **all five** of its blind spots, with
every position matching to within one arcminute.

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
  earned. This is also why the live site's optional birth_time field must stay
  optional — and why sending an empty string instead of omitting it would be
  worse than not asking at all.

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

## Two ways to ship the Thread Room

**Fold it into the live site.** Add `dispatch` and `places` as edge functions
on the live site's own Supabase project, and a `/thread-room` route to the
TanStack Start app that calls them. One site, one domain, no second deploy of
a front end. Start with [`docs/LOVABLE-TEACH-PROMPT.md`](docs/LOVABLE-TEACH-PROMPT.md) —
paste it into that project's Lovable chat.

**Ship it standalone.** Deploy `lovable/` (or `site/`) as its own app, either
on a subdomain or as the eventual replacement front end. See
[`docs/DEPLOYING.md`](docs/DEPLOYING.md) for the full path: the chart service
goes on any container host, the edge functions go to Supabase, and Lovable
serves the front end with a domain attached. Either way, Lovable cannot host
the chart service itself — Swiss Ephemeris is a compiled extension with data
files on disk — and the front end must never hold the API keys, which is why
there are three pieces rather than one.

If you have Lovable edit either front end here, paste
[`docs/LOVABLE-BRIEF.md`](docs/LOVABLE-BRIEF.md) into it first. Left to itself
it will cheerfully reimplement the astrology in JavaScript, which would quietly
destroy the only thing here worth having.

---

```
Love · Serve · Remember · Tell the truth
```
