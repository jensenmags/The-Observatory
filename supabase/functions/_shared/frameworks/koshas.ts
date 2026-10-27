// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/koshas.ts
// Regenerate with: npm run sync:frameworks

/**
 * The Pancha Kosha ordering, mirrored from the chart service.
 *
 * The service assigns every finding a sheath; the site uses that assignment to
 * order a reading and to decide where a practice is allowed to live. Keeping a
 * copy here rather than importing one over the wire means the ordering rules
 * hold even when the service is unreachable, and the shared test fixture keeps
 * the two definitions honest.
 */

export const KOSHA_ORDER = [
  "annamaya",
  "pranamaya",
  "manomaya",
  "vijnanamaya",
  "anandamaya",
] as const;

export type Kosha = (typeof KOSHA_ORDER)[number];

export const KOSHA_META: Record<Kosha, {
  sanskrit: string;
  english: string;
  domain: string;
  /** What kind of statement this sheath permits. Assertion decreases inward. */
  register: string;
  practice: boolean;
}> = {
  annamaya: {
    sanskrit: "Annamaya kosha",
    english: "the sheath made of food",
    domain: "the body, appetite, sleep, illness, the physical room a life happens in",
    register: "Describe plainly. The body is the chart that cannot lie.",
    practice: true,
  },
  pranamaya: {
    sanskrit: "Pranamaya kosha",
    english: "the sheath of vital breath",
    domain: "energy, rhythm, depletion and recovery, the tide a person runs on",
    register: "Describe as rhythm and tide, never as a symptom.",
    practice: true,
  },
  manomaya: {
    sanskrit: "Manomaya kosha",
    english: "the sheath of mind",
    domain: "manas — the feeling mind, reaction, attachment, the Moon's weather",
    register: "Name the pattern once. Do not instruct the reader to watch it.",
    practice: false,
  },
  vijnanamaya: {
    sanskrit: "Vijnanamaya kosha",
    english: "the sheath of discernment",
    domain: "buddhi — judgement, dharma, the capacity to see a thing whole",
    register: "Offer as a question the reader can carry, not as a conclusion.",
    practice: false,
  },
  anandamaya: {
    sanskrit: "Anandamaya kosha",
    english: "the sheath of bliss",
    domain: "the innermost — what is untouched by any of the above",
    register: "Point at it. Never diagnose it, never promise access to it.",
    practice: false,
  },
};

export const KOSHA_PRACTICE_ALLOWED: Kosha[] = KOSHA_ORDER.filter(
  (k) => KOSHA_META[k].practice,
);

export function koshaRank(k: Kosha): number {
  return KOSHA_ORDER.indexOf(k);
}

export function isKosha(value: string): value is Kosha {
  return (KOSHA_ORDER as readonly string[]).includes(value);
}

/** Sort anything carrying a kosha into composition order, outward-in. */
export function byKoshaOrder<T extends { kosha: Kosha }>(items: T[]): T[] {
  return [...items].sort((a, b) => koshaRank(a.kosha) - koshaRank(b.kosha));
}
