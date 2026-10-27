/**
 * Client for the chart service.
 *
 * The service runs Swiss Ephemeris, which is a compiled Python extension with
 * data files on disk — it cannot run inside an edge function, and it cannot run
 * on Lovable. It is deployed separately and reached over HTTP with a shared
 * secret that never leaves the server.
 */

const BASE = Deno.env.get("ASTRO_API_URL") ?? "";
const TOKEN = Deno.env.get("ASTRO_API_TOKEN") ?? "";

export class AstroServiceError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "AstroServiceError";
  }
}

async function post(path: string, input: unknown): Promise<Record<string, unknown>> {
  if (!BASE) {
    throw new AstroServiceError(
      "ASTRO_API_URL is not set, so there is no chart service to compute against.",
      503,
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(`${BASE.replace(/\/$/, "")}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(TOKEN ? { "x-observatory-token": TOKEN } : {}),
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new AstroServiceError(
        `Chart service returned ${res.status}. ${detail.slice(0, 400)}`,
        res.status,
      );
    }
    return await res.json();
  } catch (err) {
    if (err instanceof AstroServiceError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AstroServiceError("The chart service did not answer in time.", 504);
    }
    throw new AstroServiceError("Could not reach the chart service.", 502);
  } finally {
    clearTimeout(timer);
  }
}

/** Two births, read against each other. Backs the Thread Room / dispatch. */
export function synastry(input: unknown): Promise<Record<string, unknown>> {
  return post("/vedic/synastry", input);
}

/** One birth, computed in full. Backs the Antechamber teaser. */
export function chartContext(input: unknown): Promise<Record<string, unknown>> {
  return post("/vedic/chart-context", input);
}
