# The teaching prompt for the live site

This is written to be pasted **as one message** into Lovable's chat, inside your
existing `observatoryportal.com` project (the TanStack Start + Supabase
waitlist site). It briefs Lovable on a second half of the project it has never
seen — the reading engine built separately — and asks it to add a Thread Room
route that calls it.

It does not touch code itself. Nothing here modifies your live site until you
paste this in and Lovable acts on it. Read the two flagged decisions
(lineage, palette) before you paste — Lovable will ask you about them anyway,
but you'll move faster having already decided.

---

## Paste this into Lovable

````
I need to teach you about a second half of this project that was built
separately, in Claude Code, and is not yet part of this repository. Read this
whole message before changing anything — there are two open decisions flagged
near the end that I want you to ask me about, not resolve on your own.

## What this project actually is

The Observatory has six instruments, not five. This site currently documents
five — Sky, Mind, System, Body, Lineage — and collects birth_date/birth_time/
birth_place into observer_applications for a Sky Chart that gets drawn later.
The sixth is the Thread Room: a cross-chart reading between two people. It has
now been built as a working, tested engine, and the goal of this session is to
wire a route on this site to it.

## The engine, in one paragraph

A separate Python service computes real sidereal Vedic astrology — Swiss
Ephemeris, Lahiri ayanamsa, whole-sign houses, nakshatras, Vimshottari dashas,
Jaimini chara karakas, and the classical Ashta Koota / Dasa Porutham
matchmaking grids. Given two births, it returns a ranked list of findings —
things like "his Jupiter at 10°48' Libra stands 4.12° from her Moon, both in
Swati" — each one carrying the literal computed evidence it rests on. Claude
then writes prose over those findings and NOTHING else: a deterministic guard
checks the finished reading against the findings before anyone sees it, and
rejects it if it invents a degree, predicts an outcome, uses clinical or
fear-bait language, or breaks a handful of other rules. Two attempts; if both
fail, the reading is not sent. All of this already works end-to-end and is
covered by 32 Python tests and 17 TypeScript tests.

## THE ONE RULE THAT MATTERS MOST

**Never compute, estimate, or generate an astrological value in this
codebase.** Not a planetary position, not a house number, not a nakshatra, not
a koota score. If a number is not in the engine's response, it does not appear
on the page. This is not a style preference — a generated degree is
indistinguishable from a broken instrument to a reader, and precision is the
entire reason anyone would trust this over a horoscope app. If you are ever
tempted to "just calculate it in JS to unblock the UI," stop and use a
placeholder state instead ("computing..." / mock data clearly labeled as such
in dev only) rather than a plausible-looking fake number.

## Architecture: what goes where

  Browser (this site)
      │  calls a Supabase edge function in THIS project — same one that
      │  already backs the waitlist
      ▼
  Edge function `thread-reading` (new, to be added to this Supabase project)
      │  holds ANTHROPIC_API_KEY and the chart-service token server-side
      │  1. POST to the external chart service → computed findings
      │  2. Claude writes prose over those findings (Anthropic API)
      │  3. a guard checks the result before returning it
      ▼
  External chart service (already deployed separately — I'll give you the URL
  and token once it's live; ask me for these rather than guessing at them)

The chart service is Python with a compiled Swiss Ephemeris extension reading
data files off disk. It cannot run inside a Supabase edge function (Deno) or
inside this app's Nitro server functions — nothing in this stack can host it,
which is exactly why it exists as a separate deployment. Your job is the edge
function that calls it, and the UI, not reimplementing what it does.

## The exact contract of the reading

Request body (POST), matching a Zod schema:

    {
      person_a: {
        first_name: string (1-60 chars)
        birth_date: string  "YYYY-MM-DD"
        birth_time?: string "HH:MM"   // omit entirely if unknown — do not send ""
        latitude: number (-90..90)
        longitude: number (-180..180)
        timezone: string              // IANA name, e.g. "America/Chicago" —
                                       // never an offset, never an abbreviation
        place_label?: string (max 120)
      },
      person_b: { ...same shape... },
      relationship_kind:
        "beloved" | "spouse" | "partner" |
        "child" | "parent" | "sibling" | "friend" | "teacher",
      occasion?: string (max 120)     // e.g. "the day he asked" — optional flavor text
    }

Notes worth knowing before you build the form:
- birth_time is genuinely optional. Without it, houses cannot be computed and
  are withheld rather than guessed — the Moon, nakshatras and dasha timeline
  still work fine. Build a "I don't know the time" checkbox that removes the
  field from the payload entirely rather than sending an empty string.
- latitude/longitude/timezone come from a place lookup, not free text — the
  timezone especially cannot be typed reliably by a user and a wrong one moves
  the whole chart. There's a companion `places` edge function (search-by-city,
  returns lat/lon/timezone) that should be added alongside this one; wire an
  autocomplete to it rather than a free-text place field.
- relationship_kind gates the matchmaking grids: they run only for
  beloved/spouse/partner and are deliberately withheld — not zeroed, just
  absent from the response — for every other kind. Don't add UI that expects
  them for a parent/child reading.
- This form needs a SECOND person's birth info that observer_applications does
  not currently collect. Add relationship_kind as a new field too. Whether
  this becomes a new table, new columns, or stays request-only (nothing is
  persisted by the engine itself — it's stateless) is your call given the
  existing schema; I'd lean toward not persisting the two births at all unless
  there's a reason to.

Response, on success:

    {
      dispatch: {
        opening: string,
        discoveries: Array<{ title, kosha, evidence_ids, body }>,
        tapasya: Array<{ title, kosha, evidence_ids, body }>,   // the "blind spots"
        practice: { instruction, occasion, kosha, expires_after },
        closing: string
      },
      charts: { a: {...}, b: {...} },   // full computed positions, for a chart table
      findings: { ashta_koota?, dasa_porutham?, koota_note?, ... },
      meta: { attempts, as_of, warnings }
    }

On failure the guard rejected the draft (HTTP 502) or the input was bad
(422) — surface `error` and, if present, `violations` (each with `doctrine`,
`location`, `message`) somewhere a developer can see them; a guard rejection
is not a bug to hide, it's the safety mechanism working.

## Voice — hold this site's existing standard, it already matches

This site's voice rules (in-world, patient, no exclamation marks, no growth
verbs) are the same standard the engine's own writing is held to, checked by
the guard. Specifically forbidden in generated readings, and worth holding to
in any copy you write around them: clinical language (trauma, toxic,
attachment style, red flag), fear-bait (cursed, doomed, warning), manifesting
vocabulary (abundance, soulmate, the universe wants), engagement mechanics
(streaks, unlock, don't miss — already your hard rule), flat prediction ("you
will meet..."), and flattery ("old soul", "rare gift"). Call the page "Thread
Room" or "the reading," never "your compatibility score" or "your match."

## Composition order — body before soul

Every finding carries a "kosha" (annamaya/pranamaya/manomaya/vijnanamaya/
anandamaya — body, breath, mind, discernment, the innermost). The engine
already orders discoveries outward-in before sending them; render them in the
order they arrive rather than re-sorting, and don't collapse the kosha label —
it's doing real work, not decoration.

## Two decisions I want you to ask me about, not make

1. **Lineage.** This site's decision changelog removed all Brenda Laurel
   material and replaced it with NYU media ecology (Postman/McLuhan/Moran) as
   a hard constraint. A separate canon document from earlier in this project
   still lists Brenda Laurel as a founding influence. These conflict. Ask me
   which stands before writing any new "why this exists" copy for the Thread
   Room page — don't silently pick one or blend both.

2. **Palette.** This site uses "Observatory Logbook" — dawn paper, ink, brass,
   near-zero border radius. The engine's own reference UI uses a different
   palette entirely — near-black indigo with a magenta glow, built for reading
   a long document at night. Ask me whether the Thread Room page should match
   this site's existing daylight palette (my instinct: yes, for one coherent
   site) or intentionally break from it as a distinct "instrument" register.
   Don't guess; the reading is long and gets this wrong in either direction if
   assumed.

## What I'd like from you today

1. Ask me for the chart-service URL and token, and confirm the Supabase
   project's env var names so I can set ANTHROPIC_API_KEY, ASTRO_API_URL,
   ASTRO_API_TOKEN as function secrets.
2. Add `places` and `thread-reading` edge functions to this Supabase project
   with the contract above. I can hand you the working Deno source for both if
   you want a starting point rather than building from spec.
3. Add a `/thread-room` route matching this site's existing route conventions,
   with a form for two births (reusing the birth_date/time/place pattern
   already in WaitlistForm.tsx) plus relationship_kind, and a result view that
   renders the dispatch response — chart tables, then discoveries in the order
   given, then tapasya, then the one practice, then closing.
4. Stop and ask me about the two flagged decisions before writing lineage copy
   or finalizing the palette.

Ask me anything before you start that you need answered to do this well.
````

---

## If you'd rather hand Lovable working code instead of a spec

The Deno source for both edge functions already exists and is tested — see
`supabase/functions/dispatch/index.ts`, `supabase/functions/places/index.ts`,
and `supabase/functions/_shared/` in the Claude Code repository. Point 2 above
invites Lovable to ask for it; if you'd rather skip that round-trip, attach
those files to the same message.

The one adjustment worth making before handing them over: rename
`dispatch` → `thread-reading` for consistency with the instrument's actual
name on this site, in both the folder and the `title`/error copy inside
`index.ts`. Cosmetic, but "dispatch" means nothing to a visitor and "Thread
Room" already does.
