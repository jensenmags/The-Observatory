// GENERATED FILE — DO NOT EDIT.
// Source: packages/frameworks/voice.ts
// Regenerate with: npm run sync:frameworks

/**
 * The Observatory's voice, expressed as machine-checkable constraints.
 *
 * The V1 brief carried these as five prose bullets in a system prompt. Prose in
 * a prompt is a wish; a model drifts from it under pressure and nothing
 * notices. Everything here is instead a named register with a matching
 * detector, so the same rule that is described to the writer is enforced on
 * what the writer produced.
 *
 * Each register carries its own rationale. Those strings are not decoration --
 * they are handed to the model as the reason for the rule, because a rule with
 * a reason survives paraphrase and a bare prohibition does not.
 */

export type RegisterId =
  | "clinical"
  | "fear-bait"
  | "manifesting"
  | "engagement"
  | "prediction"
  | "self-monitoring"
  | "flattery";

export interface ForbiddenRegister {
  id: RegisterId;
  label: string;
  /** Why this register is refused. Shown to the writer, not just enforced. */
  rationale: string;
  /** Word-boundary matched, case-insensitive. */
  patterns: RegExp[];
  /** Phrases that look like a hit but are legitimate in context. */
  exceptions?: RegExp[];
}

const w = (...words: string[]) =>
  words.map((s) => new RegExp(`\\b${s.replace(/\s+/g, "\\s+")}\\b`, "i"));

export const FORBIDDEN_REGISTERS: ForbiddenRegister[] = [
  {
    id: "clinical",
    label: "clinical and pathologising language",
    rationale:
      "A chart is not a diagnosis and the writer is not a clinician. Borrowing " +
      "clinical vocabulary lends a reading an authority it has not earned and " +
      "hands the reader a label to carry around instead of a pattern to watch.",
    patterns: w(
      "trauma", "traumatis(?:ed|ing)", "traumatized", "toxic", "narcissist(?:ic)?",
      "gaslighting", "codependent", "co-dependent", "dysfunctional", "disorder",
      "diagnos(?:is|e|ed)", "pathology", "pathological", "red flags?",
      "emotionally unavailable", "attachment style", "triggered by",
    ),
  },
  {
    id: "fear-bait",
    label: "fear-bait",
    rationale:
      "Commercial astrology sells alarm because alarm is engaging. The " +
      "Observatory names difficulty plainly and never dramatises it. Terrain " +
      "is described so it stops being able to ambush the reader, not so that " +
      "it frightens them into returning.",
    patterns: w(
      "cursed", "doomed", "beware", "dire", "catastroph(?:e|ic)", "ominous",
      "bad luck", "unlucky", "ill-fated", "dark night of the soul",
      "karmic debt", "punishment", "warning sign",
    ),
  },
  {
    id: "manifesting",
    label: "manifesting and marketplace mysticism",
    rationale:
      "This vocabulary promises the reader control over outcomes in exchange " +
      "for belief. The tradition being drawn on here promises no such thing, " +
      "and pretending otherwise is a straightforward lie told kindly.",
    patterns: w(
      "manifest(?:ing|ation)?", "abundance", "high(?:er)? vibration",
      "raise your vibration", "the universe wants", "the universe is telling",
      "meant to be", "soulmates?", "twin flames?", "divine timing",
      "law of attraction", "energy vampire",
    ),
  },
  {
    id: "engagement",
    label: "engagement mechanics",
    rationale:
      "The product refuses engagement metrics on principle and is designed to " +
      "become less necessary over time. Language that rewards returning is " +
      "the beginning of the pattern it exists to refuse.",
    patterns: w(
      "streaks?", "daily check-?in", "unlock", "level up", "upgrade now",
      "don't miss", "come back tomorrow", "keep your streak",
    ),
  },
  {
    id: "prediction",
    label: "prediction and fatalism",
    rationale:
      "Jyotisha describes ripening karma and the seasons a life moves through. " +
      "It does not licence a claim about what will happen on a particular day " +
      "to a particular person, and a reading that makes one has stopped being " +
      "an instrument and become a fortune.",
    patterns: [
      /\byou\s+will\s+(?:meet|marry|find|lose|receive|be\s+given)\b/i,
      /\bis\s+(?:destined|fated)\s+to\b/i,
      /\bguarantee(?:d|s)?\b/i,
      /\bwill\s+definitely\b/i,
      /\bpredicts?\s+that\s+you\b/i,
      /\bit\s+is\s+written\s+that\s+you\s+will\b/i,
    ],
  },
  {
    id: "self-monitoring",
    label: "self-monitoring instructions",
    rationale:
      "An instruction to watch your own feelings installs a second observer " +
      "inside the reader and feeds the very ego the practice exists to quiet. " +
      "In the kosha model a practice belongs in the outer sheaths -- body, " +
      "breath, rhythm, place -- never in manas.",
    patterns: [
      /\bjournal(?:ing|\s+about)?\b/i,
      /\bnotice\s+(?:how|when|what)\s+you\s+(?:feel|react)/i,
      /\btrack\s+your\s+(?:feelings|mood|emotions|reactions)/i,
      /\bmonitor\s+your\b/i,
      /\brate\s+your\s+(?:mood|day|feelings)/i,
      /\blog\s+your\s+(?:feelings|mood)/i,
      /\bcheck\s+in\s+with\s+yourself\b/i,
      /\bobserve\s+your\s+(?:feelings|emotions|thoughts)/i,
      /\breflect\s+on\s+how\s+you\s+(?:feel|felt)/i,
    ],
  },
  {
    id: "flattery",
    label: "flattery",
    rationale:
      "Praise aimed at the reader buys agreement and costs accuracy. A reading " +
      "that opens by telling someone they are an old soul has already stopped " +
      "telling the truth.",
    patterns: w(
      "old soul", "rare gift", "chosen", "special destiny", "you are so",
      "incredibly gifted", "deeply intuitive person",
    ),
  },
];

/** Registers that are always refused, whatever the reading is about. */
export const ALWAYS_FORBIDDEN: RegisterId[] = [
  "clinical", "fear-bait", "manifesting", "engagement", "prediction", "flattery",
];

export interface RegisterHit {
  register: RegisterId;
  label: string;
  match: string;
  index: number;
}

/** Find every forbidden-register hit in a passage. */
export function scanRegisters(
  text: string,
  registers: RegisterId[] = ALWAYS_FORBIDDEN,
): RegisterHit[] {
  const hits: RegisterHit[] = [];
  for (const reg of FORBIDDEN_REGISTERS) {
    if (!registers.includes(reg.id)) continue;
    for (const pattern of reg.patterns) {
      const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
      for (const m of text.matchAll(re)) {
        const matched = m[0];
        if (reg.exceptions?.some((ex) => ex.test(matched))) continue;
        hits.push({ register: reg.id, label: reg.label, match: matched, index: m.index ?? 0 });
      }
    }
  }
  return hits;
}

/**
 * Voice qualities stated positively. The negative list above says what a
 * reading must not be; a writer also needs to be told what it is.
 */
export const VOICE_QUALITIES = [
  "Plain. Short declarative sentences. The astronomy is strange enough without ornament.",
  "Specific. Name the degree, the sign, the star. Precision is the reason to trust the reading.",
  "Unhurried. The reader is not being sold anything and does not need to be kept.",
  "Warm without reassurance. Warmth is in the attention paid, not in comfort offered.",
  "Willing to say the hard thing once, kindly, and then stop saying it.",
  "Second person, addressed to the reader. Never 'the native', never 'this individual'.",
] as const;
