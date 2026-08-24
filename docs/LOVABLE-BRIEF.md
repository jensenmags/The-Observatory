# Brief for Lovable

If you want Lovable to work *on* this project — changing the design, adding
pages — paste the block below into its chat first. It gives Lovable the
constraints it cannot infer from the code, and which it will otherwise break.

The most important of these is the first: the astrology is computed, never
generated. Lovable is very willing to write a plausible-looking chart in
JavaScript. That would silently destroy the thing that makes this worth having.

---

```
This is The Observatory — a contemplative reading built on sidereal Vedic
astrology (Jyotisha). Please hold to these constraints.

ARCHITECTURE — do not change without asking me
- The front end is Vite + React + TypeScript. It renders; it does not compute.
- ALL astrology comes from a Python chart service running Swiss Ephemeris,
  reached through a Supabase edge function at /functions/v1/dispatch.
- NEVER compute or estimate an astrological value in JavaScript. No planetary
  positions, no house numbers, no degrees, no nakshatras. If a number is not in
  the API response, it does not go on the page. This is not a preference — a
  generated degree is indistinguishable from a broken instrument to a reader,
  and precision is the entire product.
- Secrets (Anthropic key, chart-service token) live only in the edge function.
  Never move an API call into the browser.

DESIGN
- Colours are CSS custom properties in src/index.css, sampled from a reference
  image. Change them there, never inline. Ground #05040A, accent magenta
  #E163AA, text #CFC7E6.
- Typography is Cormorant Garamond (display) and EB Garamond (body). No other
  faces.
- The page is deliberately quiet: no cards with shadows, no gradients on text,
  no animation beyond the fixed background glow, no calls to action competing
  for attention. Nothing here is trying to be clicked.
- Contrast: every text colour must clear WCAG AA on both #05040A and #100C20.
  Check before introducing a new one.

VOICE — in any copy you write
- Plain, specific, unhurried. Second person.
- Never: clinical language (trauma, toxic, attachment style), fear-bait
  (cursed, doomed, warning), manifesting vocabulary (abundance, soulmate,
  the universe wants), engagement mechanics (streaks, daily check-in, unlock),
  prediction ("you will meet..."), or flattery ("old soul").
- A server-side guard rejects generated readings containing any of these. Copy
  you write in the UI should hold to the same standard.

WHAT I MAY ASK FOR
- Layout, responsiveness, new pages, accessibility, print styles, sharing.
- If a change would require new data, tell me — it means a change to the chart
  service, which is Python and lives outside this project.
```

---

## Things Lovable will try to do, that you should refuse

**Compute the chart in JavaScript.** Asked for "make it faster" or "work
offline", the obvious move is a JS ephemeris library. They do not agree with
Swiss Ephemeris to the arcminute, and sidereal calculation with the Lahiri
ayanamsa is where they diverge most. The fixture test in
`astro-data-api/tests/` exists precisely to catch this class of drift.

**Move the Anthropic call into the browser.** It is fewer moving parts and it
publishes your API key.

**Fill gaps with plausible copy.** If a reading is missing a section, the honest
render is to omit it. The guard enforces this server-side; front-end copy should
not undo it by inventing filler.

**Round or reformat degrees.** `10°48'` comes from the API as a string for a
reason. Re-deriving it in the UI reintroduces exactly the drift the guard checks
for.
