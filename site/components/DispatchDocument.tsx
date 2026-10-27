"use client";

/**
 * The dispatch, rendered.
 *
 * The computed chart tables sit above the prose deliberately. A reader should
 * be able to check the instrument before reading what was made of it, and the
 * numbers are the reason to believe the sentences.
 */

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

interface Passage {
  title: string;
  kosha: string;
  evidence_ids: string[];
  body: string;
}

interface Dispatch {
  opening: string;
  discoveries: Passage[];
  tapasya: Passage[];
  practice: { instruction: string; occasion: string; kosha: string; expires_after: string };
  closing: string;
}

interface ChartPosition {
  body: string; degree: string; sign: string; nakshatra: string;
  house: number | null; retrograde: boolean;
}

interface Chart {
  identity: { first_name: string | null };
  lagna: {
    degree: string; sign: string; nakshatra: string;
    sensitivity: { near_boundary: boolean; note: string } | null;
  } | null;
  positions: ChartPosition[];
  computation: { node_type: string; has_birth_time: boolean };
}

interface Koota {
  total: number; maximum: number; threshold: number; meets_threshold: boolean;
  kootas: Array<{ name: string; dimension: string; score: number; maximum: number; detail: string; contested: boolean }>;
  note: string;
}

interface Porutham {
  passed_count: number; total_count: number; veto_failures: string[];
  poruthams: Array<{ name: string; dimension: string; passed: boolean; veto: boolean; detail: string }>;
  note: string;
}

export interface DispatchDocumentProps {
  dispatch: Dispatch;
  charts: { a: Chart; b: Chart };
  nameA: string;
  nameB: string;
  birthLabelA: string;
  birthLabelB: string;
  occasion?: string;
  ashtaKoota?: Koota;
  dasaPorutham?: Porutham;
  kootaNote?: string;
}

function ChartCard({ name, chart, birthLabel }: { name: string; chart: Chart; birthLabel: string }) {
  const lagna = chart.lagna;
  return (
    <div className="chart-card">
      <h4>{name}</h4>
      <p className="chart-birth">{birthLabel}</p>
      <table className="positions">
        <tbody>
          {lagna && (
            <tr className="lagna">
              <td className="body">Lagna</td>
              <td className="deg">{lagna.degree} {lagna.sign}</td>
              <td className="nak">{lagna.nakshatra}</td>
              <td className="house">—</td>
            </tr>
          )}
          {chart.positions
            .filter((p) => p.body !== "Lagna")
            .map((p) => (
              <tr key={p.body}>
                <td className="body">
                  {p.body}
                  {p.retrograde && p.body !== "Rahu" && p.body !== "Ketu" ? " ℞" : ""}
                </td>
                <td className="deg">{p.degree} {p.sign}</td>
                <td className="nak">{p.nakshatra}</td>
                <td className="house">{p.house ?? ""}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function KootaTable({ koota }: { koota: Koota }) {
  return (
    <div style={{ marginTop: "2.5rem" }}>
      <p className="eyebrow">Ashta Koota · the thirty-six point screen</p>
      <div className="screen-grid">
        {koota.kootas.map((k) => (
          <div className="screen-row" key={k.name}>
            <span className="name">{k.name}</span>
            <span className="score">{k.score}/{k.maximum}</span>
            <span className="detail">
              {k.detail}
              {k.contested && " · schools differ"}
            </span>
          </div>
        ))}
      </div>
      <p className="screen-total">
        <strong style={{ color: "var(--text)" }}>
          {koota.total} of {koota.maximum}
        </strong>{" "}
        — the classical threshold is {koota.threshold}. {koota.note}
      </p>
    </div>
  );
}

function PoruthamTable({ porutham }: { porutham: Porutham }) {
  return (
    <div style={{ marginTop: "2rem" }}>
      <p className="eyebrow">Dasa Porutham · the ten parameters</p>
      <div className="screen-grid">
        {porutham.poruthams.map((p) => (
          <div className="screen-row" key={p.name}>
            <span className="name">
              {p.name}
              {p.veto && <span style={{ color: "var(--accent)" }}> ·</span>}
            </span>
            <span className="score" style={{ color: p.passed ? "var(--text-soft)" : "var(--accent)" }}>
              {p.passed ? "holds" : "fails"}
            </span>
            <span className="detail">{p.detail}</span>
          </div>
        ))}
      </div>
      <p className="screen-total">
        {porutham.passed_count} of {porutham.total_count} hold.{" "}
        {porutham.veto_failures.length
          ? `Veto parameters failing: ${porutham.veto_failures.join(", ")}.`
          : "Both veto parameters — Rajju and Mahendra — hold."}{" "}
        {porutham.note}
      </p>
    </div>
  );
}

export function DispatchDocument(props: DispatchDocumentProps) {
  const {
    dispatch, charts, nameA, nameB, birthLabelA, birthLabelB, occasion,
    ashtaKoota, dasaPorutham, kootaNote,
  } = props;

  const sensitive = [
    { name: nameA, s: charts.a.lagna?.sensitivity },
    { name: nameB, s: charts.b.lagna?.sensitivity },
  ].filter((x) => x.s?.near_boundary);

  const noTime = [
    { name: nameA, ok: charts.a.computation.has_birth_time },
    { name: nameB, ok: charts.b.computation.has_birth_time },
  ].filter((x) => !x.ok);

  return (
    <article className="dispatch">
      <div className="wrap">
        <header className="dispatch-head">
          <p className="eyebrow">The Observatory</p>
          <h1 className="display" style={{ fontSize: "clamp(32px, 6vw, 54px)" }}>
            A Dispatch for {nameA} &amp; {nameB}
          </h1>
          {occasion && <p className="dispatch-occasion">{occasion}</p>}
        </header>

        <p className="lede" style={{ textAlign: "center", maxWidth: "40rem", margin: "0 auto" }}>
          {dispatch.opening}
        </p>

        <div className="charts">
          <ChartCard name={nameA} chart={charts.a} birthLabel={birthLabelA} />
          <ChartCard name={nameB} chart={charts.b} birthLabel={birthLabelB} />
        </div>

        <p className="computation-line">
          Sidereal · Lahiri ayanamsa · Whole-sign houses ·{" "}
          {charts.a.computation.node_type} nodes · Swiss Ephemeris
        </p>

        {noTime.length > 0 && (
          <div className="caution">
            <strong>Houses withheld.</strong> No birth time was given for{" "}
            {noTime.map((x) => x.name).join(" and ")}, so the rising sign cannot be
            found. Everything resting on houses has been left out rather than
            guessed at. The Moon, the nakshatras and the dasha timeline are unaffected.
          </div>
        )}

        {sensitive.length > 0 && (
          <div className="caution">
            <strong>Near a boundary.</strong>{" "}
            {sensitive.map((x) => x.name).join(" and ")}
            {sensitive.length > 1 ? " have" : " has"} a rising sign within twenty
            minutes of changing. If the birth time is uncertain by more than a
            few minutes, treat every house placement here as provisional — the
            houses would all renumber.
          </div>
        )}

        <section>
          {dispatch.discoveries.map((d, i) => (
            <div className="finding" key={d.title}>
              <p className="label">
                Discovery {String(i + 1).padStart(2, "0")} · {d.kosha}
              </p>
              <h3 className="finding-title">{d.title}</h3>
              <p>{d.body}</p>
            </div>
          ))}
        </section>

        {(ashtaKoota || dasaPorutham) && (
          <section style={{ marginTop: "3rem" }}>
            <hr className="rule" />
            {ashtaKoota && <KootaTable koota={ashtaKoota} />}
            {dasaPorutham && <PoruthamTable porutham={dasaPorutham} />}
          </section>
        )}

        {kootaNote && (
          <div className="caution" style={{ marginTop: "2.5rem" }}>
            <strong>No matchmaking grid was run.</strong> {kootaNote}
          </div>
        )}

        <section style={{ marginTop: "3.5rem" }}>
          <hr className="rule" />
          <h2 className="section" style={{ margin: "2rem 0 0.6rem" }}>
            The Tapasya
          </h2>
          <p className="lede" style={{ fontSize: "18px", marginBottom: "1.5rem" }}>
            Every real bond has terrain. Named here so it never has to ambush you.
          </p>
          {dispatch.tapasya.map((t, i) => (
            <div className="tapasya-item" key={t.title}>
              <span className="numeral">{ROMAN[i] ?? i + 1}.</span>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
            </div>
          ))}
        </section>

        <div className="practice">
          <p className="label">One practice</p>
          <p>{dispatch.practice.instruction}</p>
          <p className="expiry">
            {dispatch.practice.occasion} · ends: {dispatch.practice.expires_after}
          </p>
        </div>

        <p className="closing">{dispatch.closing}</p>

        <footer className="dispatch-foot">
          <span>The Observatory · for the two of you</span>
          <span>Love · Serve · Remember · Tell the truth</span>
        </footer>
      </div>
    </article>
  );
}
