/**
 * POST /functions/v1/dispatch
 *
 * The whole server side of a dispatch, in one function:
 *
 *   1. Validate the two births.
 *   2. Compute — the chart service does every piece of astrology.
 *   3. Write — Claude supplies prose over those computed findings and nothing else.
 *   4. Guard — the result is checked against the findings before it is returned.
 *
 * Steps 3 and 4 use the same code the reference Next.js app uses; it is
 * vendored under _shared/frameworks from packages/frameworks.
 *
 * Secrets (ANTHROPIC_API_KEY, ASTRO_API_TOKEN) are read from the environment
 * and never reach the browser. This is the reason the browser cannot call the
 * chart service or Anthropic directly.
 */

import { z } from "zod";

import { json, preflight } from "../_shared/cors.ts";
import { checkRateLimit, clientKey } from "../_shared/rate-limit.ts";
import { AstroServiceError, synastry } from "../_shared/astro.ts";
import { WriterError, writeDispatch } from "../_shared/frameworks/index.ts";

const RELATIONSHIP_KINDS = [
  "beloved", "spouse", "partner", "child", "parent", "sibling", "friend", "teacher",
] as const;

function isKnownTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const BirthSchema = z.object({
  first_name: z.string().trim().min(1).max(60),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  birth_time: z.string().regex(/^\d{2}:\d{2}$/, "Expected HH:MM").optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().refine(isKnownTimezone, "Unknown IANA timezone"),
  place_label: z.string().max(120).optional(),
});

const RequestSchema = z.object({
  person_a: BirthSchema,
  person_b: BirthSchema,
  relationship_kind: z.enum(RELATIONSHIP_KINDS),
  occasion: z.string().trim().max(120).optional(),
  // Honeypot. Deliberately NOT validated as "must be empty": a schema error
  // would answer with an issues list naming this field, which tells a bot
  // exactly what tripped it. It is accepted, then rejected blandly below.
  website: z.string().max(200).optional(),
});

type Birth = z.infer<typeof BirthSchema>;

/**
 * The chart service takes a local wall-clock timestamp plus a named zone, never
 * an offset: the offset for a 1970 birth is not the offset for a 1988 one, and
 * the zone's own history is what resolves it.
 */
function toServicePayload(b: Birth) {
  return {
    birth_datetime: `${b.birth_date}T${b.birth_time ?? "12:00"}:00`,
    timezone: b.timezone,
    latitude: b.latitude,
    longitude: b.longitude,
    has_birth_time: Boolean(b.birth_time),
    node_type: "true" as const,
    first_name: b.first_name,
  };
}

Deno.serve(async (req: Request) => {
  const pre = preflight(req);
  if (pre) return pre;

  if (req.method !== "POST") {
    return json({ error: "Use POST." }, 405);
  }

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
      {
        error:
          "That is enough dispatches for now. A reading is meant to be sat with " +
          "rather than collected.",
      },
      429,
      { "retry-after": String(limit.retryAfter) },
    );
  }

  try {
    const payload = await synastry({
      person_a: toServicePayload(input.person_a),
      person_b: toServicePayload(input.person_b),
      relationship_kind: input.relationship_kind,
    });

    // deno-lint-ignore no-explicit-any
    const p = payload as any;

    const written = await writeDispatch({
      nameA: input.person_a.first_name,
      nameB: input.person_b.first_name,
      payload: p,
      occasion: input.occasion,
    });

    return json({
      dispatch: written.dispatch,
      findings: p,
      charts: p.charts,
      meta: { attempts: written.attempts, warnings: written.warnings, as_of: p.as_of },
    });
  } catch (err) {
    if (err instanceof AstroServiceError) {
      return json({ error: `The chart service could not be reached. ${err.message}` }, 502);
    }
    if (err instanceof WriterError) {
      // A guard rejection is reported, never papered over: returning prose that
      // broke the doctrine would defeat the point of having a doctrine.
      return json(
        {
          error: err.message,
          violations: err.violations.map((v) => ({
            doctrine: v.doctrine,
            location: v.location,
            message: v.message,
          })),
        },
        502,
      );
    }
    console.error("dispatch failed", err);
    return json({ error: "Something went wrong preparing the dispatch." }, 500);
  }
});
