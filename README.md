## The Observatory

**A digital world for inner work.**

The Observatory is a contemplative software product designed to help adults
watch their own patterns clearly enough to quiet the ego over time. It is built
on real sidereal computation, refuses engagement metrics on principle, and is
designed to make itself less necessary as the observer learns to hear their own
inner voice.

---

### What is in this repository

| Path | What it is |
|---|---|
| `astro-data-api/` | The chart service. FastAPI over Swiss Ephemeris: natal charts, Vimshottari periods, and cross-chart synastry. Stateless; stores nothing. |
| `site/` | The Next.js application: intake, the dispatch, and the contemplative frameworks. |
| `site/lib/frameworks/` | The doctrine, schema and guard that govern what a reading may say. |
| `docs/FRAMEWORKS.md` | Why the frameworks are shaped the way they are, and which rules are actually enforced. |
| `docs/observatory_canon_hub.html` | The project canon. |

### The three lineages

Every reading is read through three traditions at once, and the code is
organised so each is visible rather than blended into a general-purpose
"astrology" layer.

**Jyotish — Parashari and Jaimini.** Grahas, bhavas, whole-sign houses,
Vimshottari dashas, and the Jaimini chara karakas. It maps ripening karma
(*prarabdha*) and the seasons a life moves through, not a personality type. The
Darakaraka — the planet at the lowest degree, significator of the spouse — is
computed here, and the tradition's claim is that a chart describes the partner
before the partner arrives.

**The nakshatras.** The older lunar stream: twenty-seven star mansions read
through the Moon as *manas*, the inner emotional heart and devotional
temperament. Gana, nadi, yoni and a fixed temperament vocabulary per star, so
two readings of the same Moon do not invent two different metaphors for it.

**Pancha Kosha and Samkhya.** The five sheaths, which give every reading its
order and decide where a practice is allowed to live, plus the three gunas
underneath them. See `docs/FRAMEWORKS.md` — this is structural, not decorative.

### A dispatch for someone you love

Enter two births and the Observatory reads the charts against each other. It
computes first and writes second: the engine emits ranked, evidence-bearing
findings, and the language model supplies only prose over them. It cannot
introduce an astrological claim, because the guard checks the finished text
against the computed evidence.

What the engine looks for:

- The shared nodal axis, including whole revolutions of the lunar nodes between
  two births
- Luminaries on the other person's rising degree, and shared nakshatras across
  charts
- Jupiter resting on a Moon, weighted by whether it rules the seventh
- Darakaraka fulfilment — whether one chart's spouse-significator describes the
  other person
- Vargottama placements, and both Moons meeting in the navamsa
- Kuja Dosha (manglik) with the tradition's cancellation rules
- Ashta Koota (36 points) and Dasa Porutham (10 parameters, Rajju and Mahendra
  carrying veto weight)
- The tapasya: shared nadi, strained bhakoot axes, submerged Mars, twelfth-house
  overlays, concurrent Saturn seasons

The matchmaking grids are **gated on relationship kind**. They are marriage
instruments, so they run for a beloved, a spouse or a partner, and are withheld
for a child, a parent, a sibling, a friend or a teacher — where the absence of
the grid is itself the correct reading.

### Precision, and where it stops

The service reports its own limits rather than presenting a confident chart
built on a guess:

- **Birth time is the sensitive input.** The rising sign changes roughly every
  two hours, so the service measures how many minutes of birth time separate
  this chart from a different lagna and warns when that is under twenty. For
  the calibration pair, a three-minute error moves the ascendant from Leo to
  Cancer and renumbers every house.
- **No birth time means no houses.** They are withheld, not guessed. The Moon,
  the nakshatras and the dasha timeline remain exact.
- **Node convention is explicit.** True nodes are the default and are what the
  calibration document used; the two conventions differ by enough to change a
  nakshatra.
- **Contested tables say so.** Where classical schools disagree — several koota
  grids do — the result is marked `contested` rather than presented as settled.

### Running it

The chart service:

```bash
cd astro-data-api
python -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python download_ephe.py        # ~2 MB, covers 1800–2399 CE
.venv/bin/python -m pytest               # 32 tests
.venv/bin/uvicorn server:app --port 8000
```

The site:

```bash
cd site
npm install
cp .env.example .env.local               # set ASTRO_API_URL, ANTHROPIC_API_KEY
npm test                                 # 17 tests over the frameworks
npm run dev
```

`ANTHROPIC_API_KEY` is needed only to write prose; charts compute without it.
With the service running, `/dispatch/preview` renders the calibration fixture
against live computation and shows its guard verdict, no key required.

### Calibration

The engine is held against a dispatch prepared by hand before the service
existed. `astro-data-api/tests/test_fixture_dispatch.py` asserts that it
reproduces every position to the arcminute, both lagnas, all six of that
document's discoveries and all five of its blind spots. If the engine cannot
rediscover what a careful human astrologer found in those two charts, it is not
ready to write for anybody.

### Deployment

The chart service ships as a Dockerfile with `railway.json`; the ephemeris files
are fetched at build time so the running service never reaches the network. Set
`SERVICE_TOKEN` on the service and `ASTRO_API_TOKEN` on the site to the same
value. The site is a standard Next.js deployment.

---

### Lineage

1. **Brenda Laurel & Purple Moon** — research-first transmedia world
   architecture, and the design test: *"to exploit them or to love them."*
2. **Ram Dass & Maharaj-ji** — the spiritual spine and the witnessing stance.
3. **Cyan Worlds & Myst** — world-as-portal design, where patient attention is
   rewarded with meaning.

*Built by GGS Media in Jacksonville, FL.*
**Love · Serve · Remember · Tell the Truth**
