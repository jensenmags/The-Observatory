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
import type { ZodType } from "zod";

import {
  dispatchUserPrompt, guardInputFor, guardInputForTeaser, systemPrompt,
  teaserUserPrompt, type DispatchPayload, type Finding,
} from "./compose.ts";
import {
  guardDispatch, guardTeaser, violationsAsFeedback,
  type GuardInput, type GuardResult, type Violation,
} from "./guard.ts";
import { DispatchSchema, TeaserSchema, type Dispatch, type Teaser } from "./schema.ts";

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

interface WrittenResult<T> {
  result: T;
  warnings: Violation[];
  attempts: number;
}

/**
 * The write-then-guard loop, shared by every reading kind. Draft, check,
 * and on a first failure hand the violations back and ask once more; a
 * second failure is reported rather than shipped.
 */
async function runWriter<T>(opts: {
  kind: "dispatch" | "teaser";
  userPrompt: string;
  schema: ZodType<T>;
  guardInput: GuardInput;
  guard: (draft: T, input: GuardInput) => GuardResult;
  emptyMessage: string;
}): Promise<WrittenResult<T>> {
  const anthropic = client();
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: opts.userPrompt },
  ];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await anthropic.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      // The doctrine block is identical on every request of this kind and
      // sits ahead of the findings, so it caches cleanly across readings.
      system: [
        {
          type: "text",
          text: systemPrompt(opts.kind),
          cache_control: { type: "ephemeral" },
        },
      ],
      messages,
      output_config: { effort: "high", format: zodOutputFormat(opts.schema) },
    });

    const parsed = response.parsed_output;
    if (!parsed) {
      throw new WriterError(opts.emptyMessage);
    }

    const { ok, violations } = opts.guard(parsed, opts.guardInput);
    if (ok) {
      return {
        result: parsed,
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
  const written = await runWriter({
    kind: "dispatch",
    userPrompt: dispatchUserPrompt(opts),
    schema: DispatchSchema,
    guardInput: guardInputFor(opts.payload),
    guard: guardDispatch,
    emptyMessage: "The writer returned nothing that matched the dispatch schema.",
  });
  return { dispatch: written.result, warnings: written.warnings, attempts: written.attempts };
}

export interface WriteTeaserOptions {
  firstName: string;
  findings: Finding[];
}

export interface WrittenTeaser {
  teaser: Teaser;
  warnings: Violation[];
  attempts: number;
}

export async function writeTeaser(opts: WriteTeaserOptions): Promise<WrittenTeaser> {
  const written = await runWriter({
    kind: "teaser",
    userPrompt: teaserUserPrompt(opts),
    schema: TeaserSchema,
    guardInput: guardInputForTeaser(opts.findings),
    guard: guardTeaser,
    emptyMessage: "The writer returned nothing that matched the teaser schema.",
  });
  return { teaser: written.result, warnings: written.warnings, attempts: written.attempts };
}
