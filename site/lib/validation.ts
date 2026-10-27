/** Input validation shared by the API routes. */

import { z } from "zod";
import { isKnownTimezone } from "./places";

const RELATIONSHIP_KINDS = [
  "beloved", "spouse", "partner", "child", "parent", "sibling", "friend", "teacher",
] as const;

export const BirthInputSchema = z.object({
  first_name: z.string().trim().min(1).max(60),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD"),
  /** Omitted when the birth time is unknown; houses are then withheld. */
  birth_time: z.string().regex(/^\d{2}:\d{2}$/, "Expected HH:MM").optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().refine(isKnownTimezone, "Unknown IANA timezone"),
  place_label: z.string().max(120).optional(),
});

export type BirthInput = z.infer<typeof BirthInputSchema>;

export const DispatchRequestSchema = z.object({
  person_a: BirthInputSchema,
  person_b: BirthInputSchema,
  relationship_kind: z.enum(RELATIONSHIP_KINDS),
  occasion: z.string().trim().max(120).optional(),
  /**
   * Honeypot: a real person never fills this in. Deliberately permissive here
   * so that validation does not reject it and name the field in the response --
   * the route rejects it separately with a neutral message, which tells a bot
   * nothing about why it failed.
   */
  website: z.string().optional(),
});

export type DispatchRequestInput = z.infer<typeof DispatchRequestSchema>;

/** Convert form input into the shape the chart service expects. */
export function toServicePayload(b: BirthInput) {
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

export function describeRelationship(kind: string): string {
  const map: Record<string, string> = {
    beloved: "a beloved", spouse: "a spouse", partner: "a partner",
    child: "a child", parent: "a parent", sibling: "a sibling",
    friend: "a friend", teacher: "a teacher",
  };
  return map[kind] ?? "someone";
}
