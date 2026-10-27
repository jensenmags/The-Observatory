// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/compose.ts
// Regenerate with: npm run sync:frameworks

/**
 * Building the writer's brief from computed findings.
 *
 * The division of labour: the chart service decides what is true, this module
 * decides what may be said about it, and the model supplies only the prose. The
 * findings arrive already ranked and already assigned to a sheath, so the
 * ordering of a reading is a property of the astrology rather than a choice the
 * writer makes.
 */

import { FRAMEWORK_VERSION, renderDoctrine, type ReadingKind } from "./doctrine.ts";
import { KOSHA_META, KOSHA_ORDER } from "./koshas.ts";
import { VOICE_QUALITIES } from "./voice.ts";

export interface Evidence {
  statement: string;
  /** "self" is a solo chart's own testimony -- not one side of a pairing. */
  source: "a" | "b" | "both" | "self";
  kind: string;
  data?: Record<string, unknown>;
}

export interface Finding {
  id: string;
  kind: "discovery" | "tapasya";
  title: string;
  summary: string;
  strength: number;
  kosha: string;
  lineage: string;
  grahas?: string[];
  houses?: number[];
  evidence: Evidence[];
}

export interface DispatchPayload {
  relationship: { kind: string; label: string; koota_applicable: boolean };
  discoveries: Finding[];
  tapasya: Finding[];
  ashta_koota?: { total: number; maximum: number; threshold: number; meets_threshold: boolean; kootas: Array<{ name: string; dimension: string; score: number; maximum: number; detail: string; contested: boolean }>; note: string };
  dasa_porutham?: { passed_count: number; total_count: number; veto_failures: string[]; poruthams: Array<{ name: string; dimension: string; passed: boolean; veto: boolean; detail: string }>; note: string };
  koota_note?: string;
  koshas?: Record<string, unknown>;
}

const MANTRA = "Love · Serve · Remember · Tell the truth";

/** The stable half of the prompt. Identical across every request, so it caches. */
export function systemPrompt(kind: ReadingKind): string {
  const sheaths = KOSHA_ORDER.map(
    (k) => `- **${KOSHA_META[k].sanskrit}** (${KOSHA_META[k].english}) — ${KOSHA_META[k].domain}. ${KOSHA_META[k].register}`,
  ).join("\n");

  return `You are the writing instrument of The Observatory, a contemplative
instrument for inner work built on sidereal Jyotisha. You are not an oracle and
not a therapist. You write prose over astronomy that has already been computed.

Framework version ${FRAMEWORK_VERSION}. Working mantra: ${MANTRA}.

# What you are working from

Three lineages are read together and you should let all three show:

- **Jyotisha (Parashari and Jaimini)** — grahas, bhavas, dashas and the chara
  karakas. It maps ripening karma and the seasons of a life, not personality.
- **The nakshatra stream** — the Moon's star, read as manas: the inner
  emotional weather and devotional temperament, never as a character type.
- **Pancha Kosha and Samkhya** — the five sheaths, which give a reading its
  order, and the three gunas underneath them.

# The five sheaths, in composition order

${sheaths}

# Voice

${VOICE_QUALITIES.map((q) => `- ${q}`).join("\n")}

# Doctrine

${renderDoctrine(kind)}

# How to work

You will receive computed findings, each with an id, a plain summary of the
geometry, and the literal evidence it rests on. Write one passage per finding
you choose to use. You may decline a finding. You may not add one.

Where the evidence gives you a degree, a star or a house, use it exactly as
printed. The precision is why a reader trusts this, and a single invented
number costs more than every good sentence earns.`;
}

function renderFinding(f: Finding): string {
  const lines = [
    `### ${f.id}`,
    `title: ${f.title}`,
    `sheath: ${f.kosha}    lineage: ${f.lineage}    strength: ${f.strength.toFixed(2)}`,
    `geometry: ${f.summary}`,
    "evidence:",
    ...f.evidence.map((e) => `  - (${e.source}) ${e.statement}`),
  ];
  return lines.join("\n");
}

export interface DispatchRequest {
  nameA: string;
  nameB: string;
  payload: DispatchPayload;
  /** Optional line the sender wants the dispatch to be for, e.g. "the day he asked". */
  occasion?: string;
}

export function dispatchUserPrompt(req: DispatchRequest): string {
  const { nameA, nameB, payload } = req;
  const parts: string[] = [];

  parts.push(
    `Write a dispatch for ${nameA} and ${nameB}. The relationship is ` +
      `${payload.relationship.label}.` +
      (req.occasion ? ` The occasion is: ${req.occasion}.` : ""),
  );

  parts.push(
    "\n## Discoveries — what the two charts say to each other\n" +
      payload.discoveries.map(renderFinding).join("\n\n"),
  );

  parts.push(
    "\n## Tapasya — the terrain, named so it cannot ambush them\n" +
      payload.tapasya.map(renderFinding).join("\n\n"),
  );

  if (payload.ashta_koota) {
    const k = payload.ashta_koota;
    parts.push(
      "\n## Ashta Koota — the classical 36-point screen\n" +
        k.kootas
          .map(
            (row) =>
              `- ${row.name} (${row.dimension}): ${row.score}/${row.maximum} — ${row.detail}` +
              (row.contested ? "  [schools differ on this table]" : ""),
          )
          .join("\n") +
        `\n\nTotal ${k.total} of ${k.maximum}; the classical threshold is ${k.threshold}.` +
        `\n${k.note}`,
    );
  }
  if (payload.dasa_porutham) {
    const d = payload.dasa_porutham;
    parts.push(
      "\n## Dasa Porutham — the ten-parameter South Indian screen\n" +
        d.poruthams
          .map(
            (p) =>
              `- ${p.name} (${p.dimension}): ${p.passed ? "passes" : "does not pass"}` +
              `${p.veto ? " [veto parameter]" : ""} — ${p.detail}`,
          )
          .join("\n") +
        `\n\n${d.passed_count} of ${d.total_count} pass. ` +
        (d.veto_failures.length
          ? `Veto failures: ${d.veto_failures.join(", ")}.`
          : "Both veto parameters hold.") +
        `\n${d.note}`,
    );
  }
  if (payload.koota_note) {
    parts.push(`\n## On the matchmaking grids\n${payload.koota_note}`);
  }

  parts.push(
    "\n## What to produce\n" +
      "An opening that places the two of them before anything is asked. " +
      "One passage per discovery you use, ordered outward-in by sheath. " +
      "One passage per blind spot you use. One practice. One closing sentence. " +
      "Cite the finding ids behind every passage.",
  );

  return parts.join("\n");
}

/** Everything the guard needs in order to check the result. */
export function guardInputFor(payload: DispatchPayload) {
  const findings = [...payload.discoveries, ...payload.tapasya];
  const evidenceText = findings
    .flatMap((f) => [f.summary, ...f.evidence.map((e) => e.statement)])
    .join("\n");
  return {
    validEvidenceIds: findings.map((f) => f.id),
    evidenceText,
    kootaWithheld: !payload.relationship.koota_applicable,
    kootaTotal: payload.ashta_koota?.total,
  };
}

export interface TeaserRequest {
  firstName: string;
  findings: Finding[];
}

export function teaserUserPrompt(req: TeaserRequest): string {
  const { firstName, findings } = req;
  const parts: string[] = [
    `Write a threshold reading for ${firstName}. This is a teaser, not the ` +
      "full reading: a small number of real, computed facts, offered honestly, " +
      "with no practice and no promise of what comes next beyond a plain " +
      "closing line.",
    "\n## What the chart actually shows\n" + findings.map(renderFinding).join("\n\n"),
    "\n## What to produce\n" +
      "An opening of one or two sentences that places the reader before " +
      "anything is asked of them. One short passage per finding above, in the " +
      "order given -- do not reorder them, they are already outward-in by " +
      "sheath. A closing line that points at what has not been said yet, " +
      "without naming a feature or inventing urgency. Cite the finding ids " +
      "behind every passage.",
  ];
  return parts.join("\n");
}

/** Everything the guard needs in order to check a teaser. */
export function guardInputForTeaser(findings: Finding[]) {
  const evidenceText = findings
    .flatMap((f) => [f.summary, ...f.evidence.map((e) => e.statement)])
    .join("\n");
  return {
    validEvidenceIds: findings.map((f) => f.id),
    evidenceText,
  };
}
