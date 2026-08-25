// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/teaser.ts
// Regenerate with: npm run sync:frameworks

/**
 * Selecting what a threshold reading gets to say.
 *
 * This module computes nothing. It receives the same chart-context payload a
 * full reading would, and picks two or three of its facts to feature -- a
 * presentation decision, not an astrological one. Every value handed to the
 * writer is copied verbatim from what the chart service already produced.
 *
 * The selection is deterministic and small on purpose. A teaser that grew a
 * ranking heuristic to pick its "best" facts would start behaving like a
 * second reading engine; this one just walks a fixed, ordered list of
 * candidates and takes the first few that exist for this chart.
 */

import type { Evidence, Finding } from "./compose.ts";

/** The slice of `/vedic/chart-context` a teaser is allowed to read from. */
export interface ChartContextSlice {
  lagna: {
    degree: string;
    sign: string;
    nakshatra: string;
  } | null;
  moon: {
    sign: string;
    degree: string;
    nakshatra: { name: string; temperament: string };
    dispositor: string;
  };
  karakas: Array<{
    role: string;
    graha: string;
    degree: number;
    sign: string;
    meaning: string;
  }>;
  period: {
    mahadasha: { lord: string; elapsed: number; end: string };
  };
}

function ev(statement: string, data: Record<string, unknown>): Evidence {
  return { statement, source: "self", kind: "position", data };
}

/**
 * Up to three real facts, already ordered outward-in by sheath. The writer is
 * told not to reorder them; this function is what makes that order true.
 */
export function buildTeaserFindings(ctx: ChartContextSlice, firstName: string): Finding[] {
  const findings: Finding[] = [];

  if (ctx.lagna) {
    const { degree, sign, nakshatra } = ctx.lagna;
    findings.push({
      id: "lagna",
      kind: "discovery",
      title: "The rising degree",
      summary: `${firstName}'s lagna rises at ${degree} ${sign}, in ${nakshatra}.`,
      strength: 0.9,
      kosha: "annamaya",   // house 1 -- the body the soul arrived in
      lineage: "parashari",
      evidence: [ev(
        `lagna at ${degree} ${sign} in ${nakshatra}`,
        { degree, sign, nakshatra },
      )],
    });
  }

  // The Moon is always available, birth time or not, and is the tradition's
  // own anchor for temperament -- it goes in even when the lagna cannot.
  const moon = ctx.moon;
  findings.push({
    id: "moon",
    kind: "discovery",
    title: "The Moon's star",
    summary:
      `${firstName}'s Moon sits at ${moon.degree} ${moon.sign}, in ` +
      `${moon.nakshatra.name} -- ${moon.nakshatra.temperament}.`,
    strength: 0.85,
    kosha: "manomaya",   // the Moon speaks in manas, outright
    lineage: "nakshatra",
    evidence: [ev(
      `Moon at ${moon.degree} ${moon.sign} in ${moon.nakshatra.name}: ${moon.nakshatra.temperament}`,
      { sign: moon.sign, nakshatra: moon.nakshatra.name, temperament: moon.nakshatra.temperament },
    )],
  });

  if (findings.length < 3) {
    const atma = ctx.karakas.find((k) => k.role === "atmakaraka");
    if (atma) {
      findings.push({
        id: "atmakaraka",
        kind: "discovery",
        title: "The soul's own agenda",
        summary:
          `${firstName}'s Atmakaraka is ${atma.graha}, holding the highest ` +
          `degree in the chart at ${atma.degree.toFixed(2)}° ${atma.sign}.`,
        strength: 0.7,
        kosha: "vijnanamaya",   // the Atmakaraka is discernment's own agenda
        lineage: "jaimini",
        evidence: [ev(
          `Atmakaraka ${atma.graha} at ${atma.degree.toFixed(2)}° ${atma.sign} -- the highest degree among the seven`,
          { graha: atma.graha, degree: atma.degree, sign: atma.sign },
        )],
      });
    }
  }

  if (findings.length < 3) {
    const maha = ctx.period.mahadasha;
    findings.push({
      id: "mahadasha",
      kind: "discovery",
      title: "The season underway",
      summary:
        `${firstName} is living inside a ${maha.lord} mahadasha, ` +
        `${(maha.elapsed * 100).toFixed(0)}% elapsed.`,
      strength: 0.6,
      kosha: "vijnanamaya",
      lineage: "parashari",
      evidence: [ev(
        `${maha.lord} mahadasha, ${(maha.elapsed * 100).toFixed(0)}% elapsed, running to ${maha.end.slice(0, 10)}`,
        { lord: maha.lord, elapsed: maha.elapsed, end: maha.end },
      )],
    });
  }

  return findings.slice(0, 3);
}
