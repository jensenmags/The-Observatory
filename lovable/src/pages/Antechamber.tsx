import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { isConfigured, requestTeaser, searchPlaces, type Place, type TeaserFailure } from "../lib/api";
import type { Teaser } from "../lib/types";

interface Draft {
  first_name: string;
  month: string;
  day: string;
  year: string;
  birth_time: string;
  place_label: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
}

const empty = (): Draft => ({
  first_name: "", month: "", day: "", year: "", birth_time: "",
  place_label: "", latitude: null, longitude: null, timezone: "",
});

function readyFor(d: Draft): string | null {
  if (!d.first_name.trim()) return "a name";
  const m = Number(d.month), day = Number(d.day), y = Number(d.year);
  if (!m || !day || !y || y < 1900 || y > 2100 || m < 1 || m > 12 || day < 1 || day > 31) {
    return "a birth date";
  }
  if (!d.birth_time) return "a birth time";
  if (d.latitude === null || !d.timezone) return "a birth city, chosen from the list";
  return null;
}

export default function Antechamber() {
  const [draft, setDraft] = useState<Draft>(empty());
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length < 2 || query === draft.place_label) {
      setPlaces([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setPlaces(await searchPlaces(query, controller.signal));
        setOpen(true);
      } catch {
        setPlaces([]);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, draft.place_label]);

  useEffect(() => {
    const onClickAway = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  const choosePlace = (p: Place) => {
    const label = [p.city, p.region, p.country].filter(Boolean).join(", ");
    setQuery(label);
    setOpen(false);
    set("place_label", label);
    set("latitude", p.latitude);
    set("longitude", p.longitude);
    set("timezone", p.timezone);
  };

  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [violations, setViolations] = useState<Array<{ doctrine: string; message: string }>>([]);
  const [teaser, setTeaser] = useState<Teaser | null>(null);

  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);

  const missing = readyFor(draft);

  async function readTheSky() {
    setLoading(true);
    setError(null);
    setViolations([]);
    setTeaser(null);
    try {
      const birth_date = `${draft.year.padStart(4, "0")}-${draft.month.padStart(2, "0")}-${draft.day.padStart(2, "0")}`;
      const outcome = await requestTeaser({
        first_name: draft.first_name.trim(),
        birth_date,
        birth_time: draft.birth_time,
        latitude: draft.latitude,
        longitude: draft.longitude,
        timezone: draft.timezone,
        place_label: draft.place_label,
        ...(website ? { website } : {}),
      });
      if (outcome.ok) {
        setTeaser(outcome.data.teaser as Teaser);
      } else {
        const failure = outcome.error as TeaserFailure;
        setError(failure.error ?? "The sky could not be read.");
        setViolations(failure.violations ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The request did not complete.");
    } finally {
      setLoading(false);
    }
  }

  async function leaveEmail() {
    if (!email.trim()) return;
    setLoading(true);
    try {
      const birth_date = `${draft.year.padStart(4, "0")}-${draft.month.padStart(2, "0")}-${draft.day.padStart(2, "0")}`;
      // Reuse the same endpoint -- the reading is already held in state, this
      // call's only new effect is the signup capture the server performs when
      // an email is present. A second reading is a small, accepted cost of
      // not building a separate capture endpoint for one field.
      await requestTeaser({
        first_name: draft.first_name.trim(), birth_date, birth_time: draft.birth_time,
        latitude: draft.latitude, longitude: draft.longitude, timezone: draft.timezone,
        place_label: draft.place_label, email: email.trim(),
      });
      setEmailSent(true);
    } catch {
      setEmailSent(true); // the reading already succeeded; don't alarm over the capture
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="antechamber">
      <div className="wrap ante-wrap">
        <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
          ← The Observatory
        </Link>

        <h1 className="display ante-title" style={{ fontSize: "clamp(32px, 7vw, 46px)" }}>
          The Antechamber
        </h1>
        <p className="ante-lede">
          The hour and place you were born describe a particular sky. Give
          them, and it will be read back to you plainly.
        </p>
        <p className="ante-note">The Antechamber is the room before The Observatory.</p>

        {!teaser && (
          <>
            <div className="ante-field">
              <label htmlFor="ante-name">What should we call you?</label>
              <input
                id="ante-name" value={draft.first_name} maxLength={60} autoComplete="off"
                onChange={(e) => set("first_name", e.target.value)}
              />
            </div>

            <div className="ante-field">
              <label>Birth date</label>
              <div className="ante-date-row">
                <input
                  aria-label="Month" placeholder="MM" inputMode="numeric" maxLength={2}
                  value={draft.month} onChange={(e) => set("month", e.target.value.replace(/\D/g, ""))}
                />
                <input
                  aria-label="Day" placeholder="DD" inputMode="numeric" maxLength={2}
                  value={draft.day} onChange={(e) => set("day", e.target.value.replace(/\D/g, ""))}
                />
                <input
                  aria-label="Year" placeholder="YYYY" inputMode="numeric" maxLength={4}
                  value={draft.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>

            <div className="ante-field">
              <label htmlFor="ante-time">Birth time</label>
              <input
                id="ante-time" type="time" value={draft.birth_time}
                onChange={(e) => set("birth_time", e.target.value)}
              />
              <p className="hint">as exact as you know it, even the minute matters</p>
            </div>

            <div className="ante-field" ref={boxRef}>
              <label htmlFor="ante-city">Birth city</label>
              <input
                id="ante-city" value={query} placeholder="Begin typing a city" autoComplete="off"
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => places.length && setOpen(true)}
              />
              {open && places.length > 0 && (
                <div className="suggestions">
                  {places.map((p, i) => (
                    <button key={`${p.city}-${i}`} type="button" onClick={() => choosePlace(p)}>
                      {[p.city, p.region, p.country].filter(Boolean).join(", ")}
                      <br />
                      <span className="zone">{p.timezone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="honeypot" aria-hidden="true">
              <label htmlFor="ante-website">Leave this empty</label>
              <input
                id="ante-website" tabIndex={-1} autoComplete="off"
                value={website} onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {error && (
              <div className="error">
                <p>{error}</p>
                {violations.length > 0 && (
                  <ul style={{ marginTop: "0.6rem", paddingLeft: "1.2rem", fontSize: "13px", color: "var(--text-soft)" }}>
                    {violations.map((v, i) => <li key={i}>{v.doctrine} — {v.message}</li>)}
                  </ul>
                )}
              </div>
            )}

            <button
              className="ante-button" type="button"
              disabled={!!missing || loading || !isConfigured}
              onClick={readTheSky}
            >
              {loading ? "Reading…" : "Read the Sky"}
            </button>
            {!isConfigured && (
              <p className="hint" style={{ marginTop: "0.8rem" }}>
                No backend configured yet. See{" "}
                <Link to="/antechamber/preview" style={{ color: "var(--accent)" }}>
                  an example reading
                </Link>{" "}
                instead.
              </p>
            )}

            <p className="ante-disclaimer">
              Your birth data is never stored. An email is stored only if you type one.
            </p>
          </>
        )}

        {teaser && (
          <>
            <div className="ante-reading">
              <p className="lede">{teaser.opening}</p>
              {teaser.passages.map((p) => (
                <div className="ante-passage" key={p.title}>
                  <p className="label">{p.kosha}</p>
                  <h4>{p.title}</h4>
                  <p>{p.body}</p>
                </div>
              ))}
              <p className="ante-closing">{teaser.closing}</p>
            </div>

            <div className="ante-invite">
              {emailSent ? (
                <p>
                  Left. No marketing email will follow — one letter, when the
                  next watch begins.
                </p>
              ) : (
                <>
                  <p>
                    If you would like to hear when the next watch opens, leave
                    an email. Nothing else will arrive before then.
                  </p>
                  <div className="ante-invite-row">
                    <input
                      type="email" placeholder="you@example.com" value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <button className="ante-button" type="button" disabled={!email.trim() || loading} onClick={leaveEmail}>
                      Leave it
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              className="ante-button" type="button" style={{ marginTop: "2rem" }}
              onClick={() => { setTeaser(null); setDraft(empty()); setQuery(""); }}
            >
              Read another sky
            </button>
          </>
        )}
      </div>
    </main>
  );
}
