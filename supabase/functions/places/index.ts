/**
 * GET /functions/v1/places?q=chicago
 *
 * Birthplace lookup. The dataset is ~7,300 cities with an IANA zone each; it
 * stays on the server so a visitor does not download two megabytes in order to
 * type into a box.
 *
 * The zone matters far more than the coordinates. A wrong zone moves the birth
 * moment by whole hours, which moves the rising sign, which renumbers every
 * house. Wrong coordinates by a few kilometres move the ascendant by a few
 * arcminutes and usually change nothing.
 */

import cityTimezones from "npm:city-timezones@1.3.4";

import { json, preflight } from "../_shared/cors.ts";

interface RawCity {
  city: string;
  city_ascii?: string;
  lat: number;
  lng: number;
  pop?: number;
  country: string;
  province?: string;
  state_ansi?: string;
  timezone: string;
}

Deno.serve((req: Request) => {
  const pre = preflight(req);
  if (pre) return pre;

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return json({ places: [] });

  const needle = q.toLowerCase();
  const raw = cityTimezones.cityMapping as RawCity[];

  const scored: Array<{ c: RawCity; rank: number }> = [];
  for (const c of raw) {
    const name = (c.city_ascii ?? c.city).toLowerCase();
    const rank = name === needle ? 0 : name.startsWith(needle) ? 1 : name.includes(needle) ? 2 : -1;
    if (rank >= 0) scored.push({ c, rank });
  }

  // Ordered by population, because someone typing "Springfield" usually means
  // the large one — and the alternatives stay visible directly beneath it
  // rather than being guessed at silently.
  scored.sort((a, b) => a.rank - b.rank || (b.c.pop ?? 0) - (a.c.pop ?? 0));

  return json({
    places: scored.slice(0, 8).map(({ c }) => ({
      city: c.city,
      region: c.state_ansi ?? c.province ?? null,
      country: c.country,
      latitude: c.lat,
      longitude: c.lng,
      timezone: c.timezone,
      population: typeof c.pop === "number" ? Math.round(c.pop) : null,
    })),
  });
});
