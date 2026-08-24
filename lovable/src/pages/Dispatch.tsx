import { useState } from "react";
import { Link } from "react-router-dom";

import { BirthFields, emptyBirth, type BirthValue } from "../components/BirthFields";
import { DispatchDocument } from "../components/DispatchDocument";
import { isConfigured, requestDispatch, type DispatchFailure } from "../lib/api";

const KINDS = [
  { value: "beloved", label: "A beloved" },
  { value: "spouse", label: "A spouse" },
  { value: "partner", label: "A partner" },
  { value: "child", label: "A child" },
  { value: "parent", label: "A parent" },
  { value: "sibling", label: "A sibling" },
  { value: "friend", label: "A friend" },
  { value: "teacher", label: "A teacher" },
];

function birthLabel(b: BirthValue): string {
  const date = b.birth_date
    ? new Date(`${b.birth_date}T12:00:00`).toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      })
    : "";
  const time = b.time_unknown ? "time unknown" : b.birth_time;
  return [date, time, b.place_label.split(",")[0]].filter(Boolean).join(" · ");
}

function readyFor(b: BirthValue): string | null {
  if (!b.first_name.trim()) return "a first name";
  if (!b.birth_date) return "a date of birth";
  if (!b.time_unknown && !b.birth_time) return "a time of birth, or the unknown box ticked";
  if (b.latitude === null || !b.timezone) return "a birthplace chosen from the list";
  return null;
}

export default function DispatchPage() {
  const [a, setA] = useState<BirthValue>(emptyBirth());
  const [b, setB] = useState<BirthValue>(emptyBirth());
  const [kind, setKind] = useState("beloved");
  const [occasion, setOccasion] = useState("");
  const [website, setWebsite] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [violations, setViolations] = useState<Array<{ doctrine: string; message: string }>>([]);
  // The document is rendered from the server's payload as-is.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<any>(null);

  const missingA = readyFor(a);
  const missingB = readyFor(b);
  const ready = !missingA && !missingB;

  async function submit() {
    setLoading(true);
    setError(null);
    setViolations([]);
    setResult(null);
    try {
      const toPayload = (v: BirthValue) => ({
        first_name: v.first_name.trim(),
        birth_date: v.birth_date,
        ...(v.time_unknown ? {} : { birth_time: v.birth_time }),
        latitude: v.latitude,
        longitude: v.longitude,
        timezone: v.timezone,
        place_label: v.place_label,
      });

      const outcome = await requestDispatch({
        person_a: toPayload(a),
        person_b: toPayload(b),
        relationship_kind: kind,
        ...(occasion.trim() ? { occasion: occasion.trim() } : {}),
        ...(website ? { website } : {}),
      });

      if (outcome.ok) {
        setResult(outcome.data);
      } else {
        const failure = outcome.error as DispatchFailure;
        setError(failure.error ?? "The dispatch could not be prepared.");
        setViolations(failure.violations ?? []);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The request did not complete. Check the connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <main>
        <DispatchDocument
          dispatch={result.dispatch}
          charts={result.charts}
          nameA={a.first_name}
          nameB={b.first_name}
          birthLabelA={birthLabel(a)}
          birthLabelB={birthLabel(b)}
          occasion={occasion.trim() || undefined}
          ashtaKoota={result.findings.ashta_koota}
          dasaPorutham={result.findings.dasa_porutham}
          kootaNote={result.findings.koota_note}
        />
        <div className="wrap no-print" style={{ paddingBottom: "4rem", display: "flex", gap: "1rem" }}>
          <button className="primary" type="button" onClick={() => window.print()}>
            Print
          </button>
          <button className="primary" type="button" onClick={() => setResult(null)}>
            Begin again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main>
      <section className="wrap" style={{ padding: "4rem 0 2rem" }}>
        <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
          ← The Observatory
        </Link>
        <h1 className="display" style={{ fontSize: "clamp(32px, 6vw, 52px)", margin: "1.6rem 0 1rem" }}>
          A dispatch for someone you love
        </h1>
        <p className="lede" style={{ maxWidth: "38rem" }}>
          Two births, read against each other. The astronomy is computed first;
          nothing is written that was not computed.
        </p>
      </section>

      <section className="wrap" style={{ paddingBottom: "4rem" }}>
        <div style={{ display: "grid", gap: "1.25rem", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
          <BirthFields title="You" value={a} onChange={setA} />
          <BirthFields title="Them" value={b} onChange={setB} />
        </div>

        <div className="form-section" style={{ marginTop: "1.25rem" }}>
          <div className="field-row">
            <div className="field">
              <label htmlFor="kind">They are</label>
              <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                {KINDS.map((k) => (
                  <option key={k.value} value={k.value}>{k.label}</option>
                ))}
              </select>
              <p className="hint">
                The classical matchmaking grids are marriage instruments. They
                are run for a beloved, a spouse or a partner, and deliberately
                withheld for every other bond.
              </p>
            </div>
            <div className="field">
              <label htmlFor="occasion">Occasion (optional)</label>
              <input
                id="occasion"
                value={occasion}
                maxLength={120}
                placeholder="the day he asked"
                onChange={(e) => setOccasion(e.target.value)}
              />
            </div>
          </div>

          <div className="honeypot" aria-hidden="true">
            <label htmlFor="website">Leave this empty</label>
            <input
              id="website" tabIndex={-1} autoComplete="off"
              value={website} onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="error">
            <p>{error}</p>
            {violations.length > 0 && (
              <>
                <p style={{ marginTop: "0.8rem", fontSize: "13.5px", color: "var(--text-soft)" }}>
                  The draft was refused for breaking the frameworks. Nothing was
                  sent, which is the intended behaviour:
                </p>
                <ul style={{ marginTop: "0.5rem", paddingLeft: "1.2rem", fontSize: "13.5px", color: "var(--text-soft)" }}>
                  {violations.map((v, i) => (
                    <li key={i}>{v.doctrine} — {v.message}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {!isConfigured && (
          <div className="caution" style={{ marginTop: "1.5rem" }}>
            <strong>No backend configured.</strong> VITE_SUPABASE_URL is unset,
            so nothing can be computed yet. The{" "}
            <Link to="/preview" style={{ color: "var(--accent)" }}>
              example dispatch
            </Link>{" "}
            renders without one.
          </div>
        )}

        <div style={{ marginTop: "1.75rem" }}>
          <button className="primary" type="button" disabled={!ready || loading || !isConfigured} onClick={submit}>
            {loading ? "Reading the charts…" : "Prepare the dispatch"}
          </button>
          {!ready && (
            <p className="hint" style={{ marginTop: "0.8rem" }}>
              Still needed: {missingA && `for the first chart, ${missingA}`}
              {missingA && missingB && "; "}
              {missingB && `for the second, ${missingB}`}.
            </p>
          )}
          {loading && (
            <p className="hint" style={{ marginTop: "0.8rem" }}>
              Computing both charts, the navamsa, the karakas and the dasha
              timeline, then writing. This takes a little under a minute.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
