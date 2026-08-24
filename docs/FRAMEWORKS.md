# The contemplative frameworks

The frameworks are what decide whether a reading is worth handing to somebody.
This document describes what they are, why they are shaped this way, and — most
importantly — which of them are actually enforced rather than merely requested.

Code: [`site/lib/frameworks/`](../site/lib/frameworks/).
Version: `2.0.0` (`FRAMEWORK_VERSION` in `doctrine.ts`).

---

## The problem with the previous design

V1 carried the frameworks as five prose bullets inside one system prompt:

> the assignment is an action · no self-monitoring · no pathologising ·
> it expires · name the actual astrology

Every one of those is right. The trouble is that a bullet in a prompt is a
*wish*. It has three failure modes, all silent:

1. **It cannot be tested.** There is no way to assert that a rule holds, so
   nothing tells you when a model quietly stops obeying it.
2. **It cannot vary.** A dispatch for two people needs rules a solo reading
   does not. One prose blob forces you to fork the whole prompt.
3. **Nothing checks the output.** The model is asked not to invent a degree.
   Whether it invented one is never established.

The third is the serious one. The entire value of this product is that
"4.12°, both in Swati" was *computed*. That claim survives exactly as long as
no reading ever invents a number, and hoping is not a mechanism.

## Three layers

### 1. Doctrine — `doctrine.ts`

Each rule is an object: an id, the instruction the writer receives, the
rationale, and a declared enforcement level.

```ts
{
  id: "practice.outer-sheaths-only",
  title: "A practice lives in the outer sheaths",
  instruction: "The practice must belong to annamaya or pranamaya...",
  rationale: "An instruction to observe your own feelings installs a second
              observer inside the reader...",
  enforcement: "guard",
}
```

Two details carry weight.

**The rationale ships with the rule.** It goes into the prompt, not just the
docs. A bare prohibition gets paraphrased away under pressure; a rule that
explains itself survives.

**Enforcement is declared honestly**, as one of three values:

| Level | Meaning |
|---|---|
| `structural` | The output schema makes breaking it impossible |
| `guard` | A deterministic check rejects violations after generation |
| `prompt` | Stated to the writer; not mechanically verifiable |

A rule marked `prompt` is not unimportant. It is one we have not found a way to
check, and saying so beats implying a rigour the system does not have. Today:
9 enforced, 5 prompt-only.

### 2. Schema — `schema.ts`

Several rules are `structural` because this shape makes them unbreakable:

- A passage **cannot exist without `evidence_ids`** (`min(1)`).
- A reading carries **exactly one** `practice` — not an array.
- A practice has **nowhere to put** an unbounded duration; `expires_after` is
  required.
- A practice's `kosha` is typed to the outer two sheaths only.

### 3. Guard — `guard.ts`

Deterministic validation of the finished text against the computed findings.

| Check | Catches |
|---|---|
| Register scan | Clinical language, fear-bait, manifesting, engagement hooks, prediction, flattery |
| Evidence binding | A citation to a finding that was never supplied |
| No new numbers | A degree, house or year that does not appear in the evidence |
| Kosha order | A passage delivered out of composition order |
| Practice shape | No physical action, wrong sheath, or never ends |
| Koota use | Quoting a score as a verdict, or referencing grids that were withheld |

**No new numbers** is the load-bearing one. Both the prose and the evidence are
reduced to the astrological quantities they assert — `deg:10:48`, `house:7`,
`year:1988` — and anything in the prose absent from the evidence is a rejection.
Ordinary counting words ("one of you", "two sentences") are not chart claims and
do not trip it. A passage may round `10°48'` down to `10°`; it may not say
`11°52'`.

A rejected draft is returned to the model with the violations, and one repair is
attempted. A second failure returns an error rather than shipping. **The
frameworks are only worth having if something actually refuses.**

---

## Pancha Kosha as structure, not decoration

The five sheaths of the Taittiriya Upanishad — Annamaya (food/body), Pranamaya
(breath), Manomaya (mind), Vijnanamaya (discernment), Anandamaya (bliss) — do
three structural jobs here.

**They order the reading.** Every finding is assigned a sheath by the chart
service, and readings are composed outward-in. Opening at the level of soul and
destiny before touching body and breath is the standard failure of commercial
astrology; this ordering makes it structurally hard.

This is not cosmetic. When the calibration fixture was first written in the
order of the source document, the guard refused it — three passages were out of
sequence. Reordering moved the body (Mars, how anger travels) and the breath
(shared nadi, how two people deplete) *ahead* of the mind and the
twelfth-house material. The reading is better for it, and the discipline, not
the author, is what noticed.

**They decide where a practice may live.** A practice is only ever given in the
outer two sheaths: something done with the body, or with breath, rhythm and
time. A practice aimed at Manomaya — "notice when you feel anxious", "journal
about the pattern" — installs a second observer inside the reader and feeds the
very ego the practice exists to quiet.

This converts a matter of taste into a checkable rule, which is the single
biggest gain in the rewrite. "Walk the same block on Friday at dusk" passes.
"Reflect on how you felt" does not, and now fails automatically.

**They govern how much may be claimed.** Assertion decreases inward, because
that is the direction in which anyone's ability to know anything decreases.
Body and breath are described plainly; discernment is offered as a question;
bliss is pointed at and never diagnosed.

## Screens are not verdicts

Ashta Koota and Dasa Porutham are marriage instruments and are treated as
*first filters* that the deeper chart work then answers.

Two rules are enforced:

- A koota total may not be quoted without the cancellations or deeper testimony
  that answer it. Naming the instrument ("the old screen") does not count.
- If the grids were withheld for the relationship kind, the reading may not
  mention matchmaking at all.

The second matters more than it looks. Running a betrothal grid over a mother
and her son is a category error wearing the costume of rigour, so the grids are
gated on relationship kind at the service. **The absence of the grid is itself
the correct reading**, and the dispatch says so.

The calibration pair score 10.5 of 36 — well under the classical threshold of
18 — while the deeper charts answer nearly every flag the screen raises. A
product that reported the number alone would be actively harmful, and has been,
to real couples.

## What is deliberately not enforced

Named here so nobody mistakes the list for complete:

- **`stance.plain-difficulty`** — "say the hard thing once". Detecting whether a
  difficulty was restated for emphasis needs semantics the guard does not have.
- **`evidence.strength-honesty`** — reporting a single-testimony finding at
  lower confidence. The finding carries a strength score; whether the prose
  honoured it is not checkable.
- **`kosha.speak-in-register`** — whether a Vijnanamaya passage was offered as a
  question rather than a conclusion.
- **`dispatch.both-are-present`** — whether a line would be a betrayal if read
  aloud with both people in the room.
- **`dispatch.tapasya-is-work-not-fault`** — whether a blind spot was written as
  shared work or as one person's flaw.

These are the frontier. Each would need an evaluator rather than a regex.

## Running the checks

```bash
cd site && npm test        # 17 tests over the guard
```

The suite asserts both directions: that a clean dispatch passes, and that each
doctrine actually rejects the thing it forbids. `/dispatch/preview` renders the
calibration fixture with its guard verdict shown at the top, against live
computation and without an API key.
