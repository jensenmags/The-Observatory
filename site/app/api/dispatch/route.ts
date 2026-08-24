import { NextResponse } from "next/server";

import { AstroServiceError, synastry } from "@/lib/astro";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { DispatchRequestSchema, toServicePayload } from "@/lib/validation";
import { WriterError, writeDispatch } from "@observatory/frameworks";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  const parsed = DispatchRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Those birth details could not be read.", issues: parsed.error.issues },
      { status: 422 },
    );
  }
  const input = parsed.data;

  // Honeypot. A person never sees this field, so anything in it is a bot.
  if (input.website) {
    return NextResponse.json({ error: "Rejected." }, { status: 400 });
  }

  const limit = checkRateLimit(clientKey(request.headers));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "That is enough dispatches for now. A reading is meant to be sat " +
          "with rather than collected.",
      },
      { status: 429, headers: { "retry-after": String(limit.retryAfter) } },
    );
  }

  try {
    // Step one: compute. This is the part that must be right.
    const payload = await synastry({
      person_a: toServicePayload(input.person_a),
      person_b: toServicePayload(input.person_b),
      relationship_kind: input.relationship_kind,
    });

    // Step two: write. Only ever prose over what step one found.
    const written = await writeDispatch({
      nameA: input.person_a.first_name,
      nameB: input.person_b.first_name,
      payload,
      occasion: input.occasion,
    });

    return NextResponse.json({
      dispatch: written.dispatch,
      findings: payload,
      charts: payload.charts,
      meta: {
        attempts: written.attempts,
        warnings: written.warnings,
        as_of: payload.as_of,
      },
    });
  } catch (err) {
    if (err instanceof AstroServiceError) {
      return NextResponse.json(
        { error: `The chart service could not be reached. ${err.message}` },
        { status: 502 },
      );
    }
    if (err instanceof WriterError) {
      // A guard rejection is reported rather than swallowed: shipping prose
      // that broke the doctrine would defeat the purpose of having one.
      return NextResponse.json(
        {
          error: err.message,
          violations: err.violations.map((v) => ({
            doctrine: v.doctrine,
            location: v.location,
            message: v.message,
          })),
        },
        { status: 502 },
      );
    }
    console.error("dispatch failed", err);
    return NextResponse.json(
      { error: "Something went wrong preparing the dispatch." },
      { status: 500 },
    );
  }
}
