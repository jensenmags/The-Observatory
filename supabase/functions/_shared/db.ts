/**
 * Optional signup capture, using the service-role client Supabase injects
 * into every edge function automatically (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * -- no manual secret to set, unlike ASTRO_API_TOKEN or ANTHROPIC_API_KEY).
 *
 * A failed insert here must never fail the reading itself: the row is a
 * courtesy capture, not the point of the request. Errors are logged and
 * swallowed.
 */

import { createClient } from "@supabase/supabase-js";

const URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

export interface SignupRecord {
  first_name: string;
  email: string;
  birth_date?: string;
  birth_time?: string;
  birth_place?: string;
}

export async function recordSignup(record: SignupRecord): Promise<void> {
  if (!URL || !SERVICE_KEY) {
    console.warn("Supabase service-role credentials unavailable; signup not recorded.");
    return;
  }
  const client = createClient(URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { error } = await client.from("antechamber_signups").insert(record);
  if (error) {
    console.error("Failed to record Antechamber signup:", error.message);
  }
}
