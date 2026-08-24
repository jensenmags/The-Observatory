// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/writer.ts
// Regenerate with: npm run sync:frameworks

/**
 * The writing step.
 *
 * The model's job here is narrow on purpose: it receives findings that have
 * already been computed, ranked and assigned to a sheath, and it supplies
 * prose. It cannot introduce an astrological claim, because the guard checks
 * what came back against the findings it was given.
 *
 * When the guard rejects a draft the violations are handed back and one repair
 * is attempted. A second failure returns the error rather than shipping prose
 * that broke the doctrine -- the frameworks are only worth having if something
 * actually refuses.
 */

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import {
  dispatchUserPrompt, guardInputFor, systemPrompt, type DispatchPayload,
} from "./compose.ts";
import { guardDispatch, violationsAsFeedback, type Violation } from "./guard.ts";
import { DispatchSchema, type Dispatch } from "./schema.ts";

const MODEL = "claude-opus-5";

export class WriterError extends Error {
  constructor(message: string, readonly violations: Violation[] = []) {
    super(message);
    this.name = "WriterError";
  }
}

let cached: Anthropic | null = null;
function client(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new WriterError(
      "ANTHROPIC_API_KEY is not set, so no reading can be written. The chart " +
        "computation does not need it; only the prose does.",
    );
  }
  cached ??= new Anthropic();
  return cached;
}

export interface WriteDispatchOptions {
  nameA: string;
  nameB: string;
  payload: DispatchPayload;
  occasion?: string;
}

export interface WrittenDispatch {
  dispatch: Dispatch;
  /** Violations that survived as warnings, kept for the audit trail. */
  warnings: Violation[];
  attempts: number;
}

export async function writeDispatch(
  opts: WriteDispatchOptions,
): Promise<WrittenDispatch> {
  const anthropic = client();
  const guardInput = guardInputFor(opts.payload);
  const userPrompt = dispatchUserPrompt(opts);

  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userPrompt },
  ];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await anthropic.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      // The doctrine block is identical on every request and sits ahead of the
      // findings, so it caches cleanly across readings.
      system: [
        {
          type: "text",
          text: systemPrompt("dispatch"),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages,
      output_config: { effort: "high", format: zodOutputFormat(DispatchSchema) },
    });

    const parsed = response.parsed_output;
    if (!parsed) {
      throw new WriterError("The writer returned nothing that matched the dispatch schema.");
    }

    const { ok, violations } = guardDispatch(parsed, guardInput);
    if (ok) {
      return {
        dispatch: parsed,
        warnings: violations.filter((v) => v.severity === "warn"),
        attempts: attempt,
      };
    }

    if (attempt === 2) {
      throw new WriterError(
        "The draft broke the frameworks twice and was not sent.",
        violations,
      );
    }

    messages.push(
      { role: "assistant", content: JSON.stringify(parsed) },
      {
        role: "user",
        content:
          "That draft breaks the doctrine in the following places. Rewrite it " +
          "entirely, keeping what was sound and fixing these:\n\n" +
          violationsAsFeedback(violations) +
          "\n\nUse only the findings you were given, and copy every degree, " +
          "house and date exactly as the evidence prints them.",
      },
    );
  }

  throw new WriterError("Unreachable: the repair loop exhausted without returning.");
}
