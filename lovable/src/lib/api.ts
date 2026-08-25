/**
 * Calls to the Supabase edge functions.
 *
 * Everything with a secret in it lives behind these two functions: the chart
 * service token and the Anthropic key never reach the browser. The anon key
 * below is publishable by design — it identifies the project, it does not
 * authorise anything the functions do not already allow.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export class ApiNotConfiguredError extends Error {
  constructor() {
    super(
      "VITE_SUPABASE_URL is not set, so there is nowhere to send this. " +
        "The preview page works without it.",
    );
    this.name = "ApiNotConfiguredError";
  }
}

export const isConfigured = Boolean(SUPABASE_URL);

function endpoint(name: string): string {
  if (!SUPABASE_URL) throw new ApiNotConfiguredError();
  return `${SUPABASE_URL.replace(/\/$/, "")}/functions/v1/${name}`;
}

function headers(): HeadersInit {
  return {
    "content-type": "application/json",
    ...(ANON_KEY ? { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } : {}),
  };
}

export interface Place {
  city: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(`${endpoint("places")}?q=${encodeURIComponent(query)}`, {
    headers: headers(),
    signal,
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.places ?? [];
}

export interface DispatchFailure {
  error: string;
  violations?: Array<{ doctrine: string; location: string; message: string }>;
}

export interface TeaserFailure {
  error: string;
  violations?: Array<{ doctrine: string; location: string; message: string }>;
}

export async function requestTeaser(
  body: unknown,
): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; error: TeaserFailure }
> {
  const res = await fetch(endpoint("teaser"), {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });
  const data = await res
    .json()
    .catch(() => ({ error: "The response could not be read." }));
  return res.ok ? { ok: true, data } : { ok: false, error: data };
}

export async function requestDispatch(
  body: unknown,
): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; error: DispatchFailure }
> {
  const res = await fetch(endpoint("dispatch"), {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });
  const data = await res
    .json()
    .catch(() => ({ error: "The response could not be read." }));
  return res.ok ? { ok: true, data } : { ok: false, error: data };
}
