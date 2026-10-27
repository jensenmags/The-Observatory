/**
 * Client for the chart service.
 *
 * The service is deliberately a separate deployment: pyswisseph is a compiled
 * extension that needs its data files on disk, and every reading in the product
 * has to come off the same instrument.
 */

import type { DispatchPayload } from "@observatory/frameworks";

const BASE = process.env.ASTRO_API_URL ?? "http://127.0.0.1:8000";
const TOKEN = process.env.ASTRO_API_TOKEN ?? "";

export class AstroServiceError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "AstroServiceError";
  }
}

async function post<T>(path: string, body: unknown, timeoutMs = 20_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(TOKEN ? { "x-observatory-token": TOKEN } : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new AstroServiceError(
        `Chart service returned ${res.status}. ${detail.slice(0, 400)}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof AstroServiceError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AstroServiceError("The chart service did not answer in time.", 504);
    }
    throw new AstroServiceError(
      `Could not reach the chart service at ${BASE}.`,
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}

export interface ChartContext {
  identity: { first_name: string | null };
  computation: Record<string, unknown> & { node_type: string; has_birth_time: boolean };
  lagna: {
    degree: string; sign: string; nakshatra: string; pada: number; lord: string;
    sensitivity: {
      near_boundary: boolean;
      minutes_until_sign_change: number;
      minutes_since_sign_change: number;
      note: string;
    } | null;
  } | null;
  positions: Array<{
    body: string; degree: string; sign: string; nakshatra: string; pada: number;
    house: number | null; retrograde: boolean; navamsa_sign: string;
    vargottama: boolean; dignity: string | null; temperament: string;
  }>;
  period: { mahadasha: { lord: string; end: string; elapsed: number } };
  [key: string]: unknown;
}

export type SynastryResult = DispatchPayload & {
  as_of: string;
  charts: { a: ChartContext; b: ChartContext };
};

export function synastry(input: {
  person_a: unknown;
  person_b: unknown;
  relationship_kind: string;
}): Promise<SynastryResult> {
  return post<SynastryResult>("/vedic/synastry", input, 30_000);
}

export function chartContext(birth: unknown): Promise<ChartContext> {
  return post<ChartContext>("/vedic/chart-context", birth);
}
