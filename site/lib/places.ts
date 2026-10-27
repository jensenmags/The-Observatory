/**
 * Resolving a birthplace to coordinates and an IANA timezone.
 *
 * The timezone matters more than the coordinates. Getting the zone wrong moves
 * the birth moment by whole hours, which moves the rising sign, which renumbers
 * every house. Getting the coordinates wrong by a few kilometres moves the
 * ascendant by a handful of arcminutes and usually changes nothing.
 *
 * So this resolves to a *named zone*, never to a UTC offset, and the offset for
 * the actual birth date is derived later from the zone's full history. A birth
 * in Chicago in 1988 and one in 1968 do not share an offset, and any design
 * that stores "UTC-5" instead of "America/Chicago" has already lost.
 */

import cityTimezones from "city-timezones";

export interface Place {
  city: string;
  region: string | null;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  /** Rough population, used only to order suggestions. */
  population: number | null;
}

interface RawCity {
  city: string;
  city_ascii?: string;
  lat: number;
  lng: number;
  pop?: number;
  country: string;
  iso2?: string;
  province?: string;
  state_ansi?: string;
  timezone: string;
}

function toPlace(c: RawCity): Place {
  return {
    city: c.city,
    region: c.state_ansi ?? c.province ?? null,
    country: c.country,
    latitude: c.lat,
    longitude: c.lng,
    timezone: c.timezone,
    population: typeof c.pop === "number" ? Math.round(c.pop) : null,
  };
}

/**
 * Suggest places for a partial query.
 *
 * Results are ordered by population because a person typing "Springfield" far
 * more often means the large one, and the alternatives stay visible directly
 * beneath it rather than being guessed at silently.
 */
export function searchPlaces(query: string, limit = 8): Place[] {
  const q = query.trim();
  if (q.length < 2) return [];

  const raw = cityTimezones.cityMapping as unknown as RawCity[];
  const needle = q.toLowerCase();

  const scored = raw
    .map((c) => {
      const name = (c.city_ascii ?? c.city).toLowerCase();
      if (name === needle) return { c, rank: 0 };
      if (name.startsWith(needle)) return { c, rank: 1 };
      if (name.includes(needle)) return { c, rank: 2 };
      return null;
    })
    .filter((x): x is { c: RawCity; rank: number } => x !== null);

  scored.sort((a, b) => a.rank - b.rank || (b.c.pop ?? 0) - (a.c.pop ?? 0));
  return scored.slice(0, limit).map((s) => toPlace(s.c));
}

/** Every IANA zone this runtime knows, for the manual-entry path. */
export function knownTimezones(): string[] {
  const supported = (Intl as unknown as {
    supportedValuesOf?: (key: string) => string[];
  }).supportedValuesOf;
  return supported ? supported("timeZone") : ["UTC"];
}

export function isKnownTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
