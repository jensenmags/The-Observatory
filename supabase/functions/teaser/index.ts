/**
 * POST /functions/v1/teaser
 *
 * The Antechamber's reading. One birth in, a small guarded reading out:
 *
 *   1. Validate the birth.
 *   2. Compute — the chart service produces the full chart context.
 *   3. Select — a fixed, deterministic pick of 2-3 real facts from it
 *      (packages/frameworks/teaser.ts). No astrology is computed here;
 *      only which already-true facts to feature.
 *   4. Write — Claude supplies short prose over those facts and nothing else.
 *   5. Guard — checked against the same doctrine as a full reading, sized
 *      for a threshold: no practice, no invented numbers, no forbidden
 *      register, correct sheath order.
 *
 * Birth data is never persisted. An email is stored only if one is given,
 * and only in this repository's own signup table -- see the migration under
 * supabase/migrations/ for why it is not written into any other project's.
 */

import { z } from "zod";

import { json, preflight } from "../_shared/cors.ts";
import { checkRateLimit, clientKey } from "../_shared/rate-limit.ts";
import { AstroServiceError, chartContext } from "../_shared/astro.ts";
import { recordSignup } from "../_shared/db.ts";
import {
  buildTeaserFindings, WriterError, writeTeaser,
  type ChartContextSlice,
} from "../_shared/frameworks/index.ts";

function isKnownTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const RequestSchema = z.object({
  first_name: z.string().trim().min(1).max(60),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  birth_time: z.string().regex(/^\d{2}:\d{2}$/, "Expected HH:MM").optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().refine(isKnownTimezone, "Unknown IANA timezone"),
  place_label: z.string().max(120).optional(),
  /** "Your birth data is never stored. An email is stored only if you type one." */
  email: z.string().trim().email().max(200).optional(),
  // Honeypot. Deliberately not validated as "must be empty" -- see dispatch's
  // request schema for why a rejection here must not name the field.
  website: z.string().max(200).optional(),
});

Deno.serve(async (req: Request) => {
  const pre = preflight(req);
  if (pre) return pre;

  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const parsed = RequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json(
      { error: "Those birth details could not be read.", issues: parsed.error.issues },
      422,
    );
  }
  const input = parsed.data;

  if (input.website) return json({ error: "Rejected." }, 400);

  const limit = checkRateLimit(clientKey(req));
  if (!limit.allowed) {
    return json(
      { error: "That is enough for now. Come back and read the sky again later." },
      429,
      { "retry-after": String(limit.retryAfter) },
    );
  }

  try {
    const ctx = await chartContext({
      birth_datetime: `${input.birth_date}T${input.birth_time ?? "12:00"}:00`,
      timezone: input.timezone,
      latitude: input.latitude,
      longitude: input.longitude,
      has_birth_time: Boolean(input.birth_time),
      node_type: "true",
      first_name: input.first_name,
    });

    // deno-lint-ignore no-explicit-any
    const slice = ctx as any as ChartContextSlice;
    const findings = buildTeaserFindings(slice, input.first_name);

    const written = await writeTeaser({ firstName: input.first_name, findings });

    if (input.email) {
      // Never let a signup-capture failure fail the reading itself.
      await recordSignup({
        first_name: input.first_name,
        email: input.email,
        birth_date: input.birth_date,
        birth_time: input.birth_time,
        birth_place: input.place_label,
      }).catch((err) => console.error("signup capture failed:", err));
    }

    return json({
      teaser: written.teaser,
      chart: ctx,
      meta: { attempts: written.attempts, warnings: written.warnings },
    });
  } catch (err) {
    if (err instanceof AstroServiceError) {
      return json({ error: `The chart service could not be reached. ${err.message}` }, 502);
    }
    if (err instanceof WriterError) {
      return json(
        {
          error: err.message,
          violations: err.violations.map((v) => ({
            doctrine: v.doctrine, location: v.location, message: v.message,
          })),
        },
        502,
      );
    }
    console.error("teaser failed", err);
    return json({ error: "Something went wrong reading the sky." }, 500);
  }
});
