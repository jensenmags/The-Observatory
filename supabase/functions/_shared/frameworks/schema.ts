// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/schema.ts
// Regenerate with: npm run sync:frameworks

/**
 * The output contract.
 *
 * The schema is the first line of enforcement: several doctrines are marked
 * "structural" precisely because this shape makes breaking them impossible.
 * A passage cannot exist without evidence ids; a reading cannot carry two
 * practices; a practice has nowhere to put an unbounded duration.
 */

import { z } from "zod";
import { KOSHA_ORDER, KOSHA_PRACTICE_ALLOWED } from "./koshas.ts";

const koshaEnum = z.enum(KOSHA_ORDER);

export const PassageSchema = z.object({
  /** A short title in the Observatory's register, e.g. "Two Moons, one sky". */
  title: z.string().min(3).max(90),
  /** Which sheath this passage speaks in. Determines its position in the reading. */
  kosha: koshaEnum,
  /**
   * Ids of the findings this passage rests on. At least one, always.
   * doctrine: evidence.cite-or-omit
   */
  evidence_ids: z.array(z.string().min(1)).min(1),
  /** The passage itself: two to five sentences of plain prose. */
  body: z.string().min(60).max(1400),
});

export const PracticeSchema = z.object({
  /** The action, stated in one or two sentences. */
  instruction: z.string().min(20).max(600),
  /** When or on what occasion it happens. doctrine: practice.is-an-action */
  occasion: z.string().min(3).max(140),
  /** Which sheath it belongs to. Constrained to the outer two. */
  kosha: z.enum(KOSHA_PRACTICE_ALLOWED as [string, ...string[]]),
  /** When it stops. doctrine: practice.expires */
  expires_after: z.string().min(3).max(120),
});

export const ReadingSchema = z.object({
  /** One or two sentences that place the reader before anything is asked of them. */
  opening: z.string().min(40).max(700),
  passages: z.array(PassageSchema).min(3).max(8),
  /** doctrine: practice.one-only — the schema permits exactly one. */
  practice: PracticeSchema,
  /** A last plain sentence. No summary, no exhortation. */
  closing: z.string().min(20).max(600),
});

export const DispatchSchema = z.object({
  opening: z.string().min(40).max(900),
  /** What the charts say to each other. Ordered outward-in by kosha. */
  discoveries: z.array(PassageSchema).min(3).max(8),
  /** The terrain, named so it cannot ambush anyone. */
  tapasya: z.array(PassageSchema).min(2).max(6),
  practice: PracticeSchema,
  closing: z.string().min(20).max(800),
});

/**
 * A passage sized for the threshold, not the reading. Same shape as
 * PassageSchema -- evidence-bound, kosha-tagged -- with a tighter body so a
 * teaser cannot quietly grow into the thing it is standing in front of.
 */
export const TeaserPassageSchema = PassageSchema.extend({
  body: z.string().min(60).max(420),
});

export const TeaserSchema = z.object({
  /** One sentence that places the reader before anything is asked of them. */
  opening: z.string().min(40).max(500),
  /**
   * A small number of real, evidence-bound facts. No practice: a threshold
   * does not assign homework, only the reading on the other side of it does.
   * doctrine: teaser.no-practice
   */
  passages: z.array(TeaserPassageSchema).min(2).max(3),
  /**
   * The last line. Points at what is not being said yet, without inventing
   * urgency to say it. doctrine: teaser.gestures-at-more
   */
  closing: z.string().min(20).max(400),
});

export type Passage = z.infer<typeof PassageSchema>;
export type Practice = z.infer<typeof PracticeSchema>;
export type Reading = z.infer<typeof ReadingSchema>;
export type Dispatch = z.infer<typeof DispatchSchema>;
export type Teaser = z.infer<typeof TeaserSchema>;
