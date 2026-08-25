// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/guard.ts
// Regenerate with: npm run sync:frameworks

/**
 * Deterministic validation of a finished reading.
 *
 * This is what makes the frameworks real rather than aspirational. A system
 * prompt asks; a guard refuses. Everything a doctrine marks "guard" or
 * "structural" is checked here against the actual generated text and the
 * actual computed findings, so a reading that drifts is caught before a reader
 * ever sees it.
 *
 * The guard is deliberately blunt. It produces false positives, and the right
 * response to a false positive is a regeneration, not a loosened rule -- a
 * reading is cheap and a reader's trust is not.
 */

import { KOSHA_META, koshaRank, type Kosha } from "./koshas.ts";
import { ALWAYS_FORBIDDEN, scanRegisters, type RegisterId } from "./voice.ts";
import type { Dispatch, Passage, Practice, Reading, Teaser } from "./schema.ts";

/** Anything the guard can check: a passage list, optionally a practice. */
type Guardable = Reading | Dispatch | Teaser;

export interface Violation {
  /** The doctrine this breaks. */
  doctrine: string;
  severity: "reject" | "warn";
  message: string;
  /** Where it happened, e.g. "passages[2].body". */
  location: string;
  excerpt?: string;
}

export interface GuardInput {
  /** Ids of every finding the writer was given. */
  validEvidenceIds: string[];
  /** All evidence statements, for the no-new-numbers check. */
  evidenceText: string;
  /** True when the koota grids were withheld for this relationship kind. */
  kootaWithheld?: boolean;
  /** Present when a koota total was supplied to the writer. */
  kootaTotal?: number;
}

export interface GuardResult {
  ok: boolean;
  violations: Violation[];
}

// -- helpers ---------------------------------------------------------------

const ORDINALS: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6,
  seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12,
};

/**
 * Reduce a passage to the astrological quantities it asserts.
 *
 * Only chart-shaped numbers are extracted. Ordinary counting words ("one of
 * you", "two sentences") are not claims about a chart and must not trip the
 * check.
 */
export function extractClaims(text: string): string[] {
  const claims = new Set<string>();

  // 12°17'  |  12°  |  4.12°  |  4.12 degrees
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*(?:°|degrees?\b)\s*(\d+)?\s*'?/gi)) {
    const deg = Number(m[1]);
    claims.add(m[2] ? `deg:${deg}:${Number(m[2])}` : `deg:${deg}`);
  }
  // "seventh house" | "12th house" | "house 7"
  for (const m of text.matchAll(/\b([a-z]+)\s+house\b/gi)) {
    const n = ORDINALS[m[1].toLowerCase()];
    if (n) claims.add(`house:${n}`);
  }
  for (const m of text.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)\s+house\b/gi)) {
    claims.add(`house:${Number(m[1])}`);
  }
  for (const m of text.matchAll(/\bhouse\s+(\d{1,2})\b/gi)) {
    claims.add(`house:${Number(m[1])}`);
  }
  // Four-digit years.
  for (const m of text.matchAll(/\b(1[89]\d{2}|20\d{2})\b/g)) {
    claims.add(`year:${m[1]}`);
  }
  return [...claims];
}

/** The same reduction over the evidence, so the two are comparable. */
function evidenceClaims(evidenceText: string): Set<string> {
  const set = new Set(extractClaims(evidenceText));
  // Evidence prints degrees as 12°17'; a passage may legitimately round to 12°.
  for (const c of [...set]) {
    const m = /^deg:(\d+):(\d+)$/.exec(c);
    if (m) set.add(`deg:${m[1]}`);
  }
  return set;
}

function allProse(reading: Guardable): Array<{ location: string; text: string }> {
  const out: Array<{ location: string; text: string }> = [
    { location: "opening", text: reading.opening },
    { location: "closing", text: reading.closing },
  ];
  // A teaser has no practice by design (doctrine: teaser.no-practice) -- there
  // is nothing to check here for it, which is the point, not an omission.
  if ("practice" in reading) {
    out.push(
      { location: "practice.instruction", text: reading.practice.instruction },
      { location: "practice.occasion", text: reading.practice.occasion },
    );
  }
  const groups: Array<[string, Passage[]]> =
    "passages" in reading
      ? [["passages", reading.passages]]
      : [["discoveries", reading.discoveries], ["tapasya", reading.tapasya]];
  for (const [name, list] of groups) {
    list.forEach((p, i) => {
      out.push({ location: `${name}[${i}].title`, text: p.title });
      out.push({ location: `${name}[${i}].body`, text: p.body });
    });
  }
  return out;
}

function passageGroups(reading: Guardable): Array<[string, Passage[]]> {
  return "passages" in reading
    ? [["passages", reading.passages]]
    : [["discoveries", reading.discoveries], ["tapasya", reading.tapasya]];
}

// -- individual checks -----------------------------------------------------

function checkRegisters(reading: Guardable): Violation[] {
  const out: Violation[] = [];
  // The self-monitoring register is scanned everywhere, but it is what the
  // practice doctrine exists to prevent, so a hit there is always a rejection.
  const registers: RegisterId[] = [...ALWAYS_FORBIDDEN, "self-monitoring"];
  for (const { location, text } of allProse(reading)) {
    for (const hit of scanRegisters(text, registers)) {
      out.push({
        doctrine:
          hit.register === "self-monitoring"
            ? "practice.outer-sheaths-only"
            : hit.register === "prediction"
              ? "stance.describe-do-not-predict"
              : hit.register === "clinical"
                ? "stance.no-pathology"
                : "stance.the-witness",
        severity: "reject",
        message: `Uses ${hit.label}: "${hit.match}".`,
        location,
        excerpt: hit.match,
      });
    }
  }
  return out;
}

function checkEvidence(reading: Guardable, input: GuardInput): Violation[] {
  const out: Violation[] = [];
  const valid = new Set(input.validEvidenceIds);
  for (const [name, list] of passageGroups(reading)) {
    list.forEach((p, i) => {
      for (const id of p.evidence_ids) {
        if (!valid.has(id)) {
          out.push({
            doctrine: "evidence.cite-or-omit",
            severity: "reject",
            message:
              `Cites finding "${id}", which was not among the findings supplied. ` +
              "A passage may only rest on computed findings.",
            location: `${name}[${i}].evidence_ids`,
            excerpt: id,
          });
        }
      }
    });
  }
  return out;
}

function checkNoNewNumbers(reading: Guardable, input: GuardInput): Violation[] {
  const known = evidenceClaims(input.evidenceText);
  const out: Violation[] = [];
  for (const { location, text } of allProse(reading)) {
    for (const claim of extractClaims(text)) {
      if (!known.has(claim)) {
        out.push({
          doctrine: "evidence.no-new-numbers",
          severity: "reject",
          message:
            `States ${claim.replace(":", " ")}, which does not appear in the ` +
            "computed evidence. Chart quantities must be copied, not derived.",
          location,
          excerpt: claim,
        });
      }
    }
  }
  return out;
}

function checkKoshaOrder(reading: Guardable): Violation[] {
  const out: Violation[] = [];
  for (const [name, list] of passageGroups(reading)) {
    let previous = -1;
    list.forEach((p, i) => {
      const rank = koshaRank(p.kosha as Kosha);
      if (rank < previous) {
        out.push({
          doctrine: "kosha.compose-outward-in",
          severity: "reject",
          message:
            `Passage is in ${p.kosha} after a passage in a deeper sheath. ` +
            "A reading is composed outward-in.",
          location: `${name}[${i}].kosha`,
        });
      }
      previous = Math.max(previous, rank);
    });
  }
  return out;
}

const ACTION_VERBS = [
  "walk", "sit", "stand", "cook", "eat", "drink", "sleep", "wake", "write",
  "call", "phone", "visit", "put", "place", "light", "carry", "hold", "give",
  "send", "make", "wash", "sweep", "plant", "water", "step", "leave", "return",
  "say", "read", "sing", "play", "swim", "run", "stretch", "breathe", "rest",
  "cut", "fold", "open", "close", "touch", "meet", "share", "exchange", "set",
  "bring", "take", "turn", "lie", "kneel", "bow", "pour", "serve",
];

function checkPractice(practice: Practice): Violation[] {
  const out: Violation[] = [];
  const text = `${practice.instruction} ${practice.occasion}`.toLowerCase();

  const hasAction = ACTION_VERBS.some((v) =>
    new RegExp(`\\b${v}(?:s|es|ing)?\\b`).test(text),
  );
  if (!hasAction) {
    out.push({
      doctrine: "practice.is-an-action",
      severity: "reject",
      message:
        "The practice names no physical action. A practice must be something " +
        "the reader can do or fail to do, in a place, at a time.",
      location: "practice.instruction",
    });
  }

  if (!KOSHA_META[practice.kosha as Kosha]?.practice) {
    out.push({
      doctrine: "practice.outer-sheaths-only",
      severity: "reject",
      message:
        `A practice may not live in ${practice.kosha}. Practices belong to the ` +
        "body and the breath, never to the thinking mind.",
      location: "practice.kosha",
    });
  }

  if (/\b(?:forever|always|for life|indefinitely|every day from now)\b/i.test(
    practice.expires_after,
  )) {
    out.push({
      doctrine: "practice.expires",
      severity: "reject",
      message:
        "The practice does not end. An open-ended practice becomes an identity " +
        "and then a dependency.",
      location: "practice.expires_after",
      excerpt: practice.expires_after,
    });
  }
  return out;
}

const KOOTA_VOCABULARY =
  /\b(?:koota|kuta|guna(?:s)?\s+(?:score|match)|ashta\s*koota|porutham|manglik|kuja\s+dosha|nadi\s+dosha|bhakoot|compatibility\s+score|36\s+points?|out\s+of\s+36)\b/i;

function checkKootaUse(reading: Dispatch, input: GuardInput): Violation[] {
  const out: Violation[] = [];
  const joined = allProse(reading).map((p) => p.text).join("\n");

  if (input.kootaWithheld && KOOTA_VOCABULARY.test(joined)) {
    const m = KOOTA_VOCABULARY.exec(joined);
    out.push({
      doctrine: "dispatch.no-instrument-out-of-place",
      severity: "reject",
      message:
        "Refers to matchmaking instruments that were deliberately withheld for " +
        "this relationship. Their absence is the correct reading.",
      location: "dispatch",
      excerpt: m?.[0],
    });
  }

  // If the total is quoted, the answer to it has to be quoted alongside.
  const totalPattern =
    input.kootaTotal === undefined
      ? null
      : new RegExp(
          `\\b${String(input.kootaTotal).replace(".", "\\.")}\\s*(?:/|of|out\\s+of)\\s*36\\b`,
          "i",
        );
  if (totalPattern?.test(joined)) {
    // Naming the instrument ("the old screen", "the first filter") is not the
    // same as reporting what answers it, so those words do not count here.
    const answersIt =
      /\b(?:cancel(?:s|led|lation)?s?|answer(?:s|ed)?|navamsha|navamsa|vargottama|darakaraka|deeper\s+chart)\b/i
        .test(joined);
    if (!answersIt) {
      out.push({
        doctrine: "dispatch.screens-are-not-verdicts",
        severity: "reject",
        message:
          "Quotes a koota total without the cancellations or deeper testimony " +
          "that answer it. A screen reported alone reads as a verdict.",
        location: "dispatch",
      });
    }
  }
  return out;
}

// -- entry points ----------------------------------------------------------

export function guardReading(reading: Reading, input: GuardInput): GuardResult {
  const violations = [
    ...checkRegisters(reading),
    ...checkEvidence(reading, input),
    ...checkNoNewNumbers(reading, input),
    ...checkKoshaOrder(reading),
    ...checkPractice(reading.practice),
  ];
  return { ok: !violations.some((v) => v.severity === "reject"), violations };
}

export function guardDispatch(dispatch: Dispatch, input: GuardInput): GuardResult {
  const violations = [
    ...checkRegisters(dispatch),
    ...checkEvidence(dispatch, input),
    ...checkNoNewNumbers(dispatch, input),
    ...checkKoshaOrder(dispatch),
    ...checkPractice(dispatch.practice),
    ...checkKootaUse(dispatch, input),
  ];
  return { ok: !violations.some((v) => v.severity === "reject"), violations };
}

/**
 * The threshold gets the shared checks -- evidence binding, no invented
 * numbers, forbidden registers, kosha ordering -- and neither of the two that
 * do not apply to it: there is no practice to check, and no koota grid to
 * misuse in a single-chart reading.
 */
export function guardTeaser(teaser: Teaser, input: GuardInput): GuardResult {
  const violations = [
    ...checkRegisters(teaser),
    ...checkEvidence(teaser, input),
    ...checkNoNewNumbers(teaser, input),
    ...checkKoshaOrder(teaser),
  ];
  return { ok: !violations.some((v) => v.severity === "reject"), violations };
}

/** A short, writer-facing summary used to ask for a corrected draft. */
export function violationsAsFeedback(violations: Violation[]): string {
  return violations
    .map((v) => `- [${v.doctrine}] ${v.location}: ${v.message}`)
    .join("\n");
}
