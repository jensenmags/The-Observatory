import { Link } from "react-router-dom";

export default function Home() {
  return (
    <main>
      <section style={{ padding: "6rem 0 4rem", textAlign: "center" }}>
        <div className="wrap">
          <p className="eyebrow">Love · Serve · Remember · Tell the truth</p>
          <h1 className="display" style={{ margin: "2rem 0 1.4rem" }}>
            The Observatory
          </h1>
          <p className="lede" style={{ maxWidth: "34rem", margin: "0 auto" }}>
            A quiet place for watching your own patterns — and the patterns
            between you and the people you are tethered to.
          </p>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: "5rem" }}>
        <hr className="rule" />
        <div style={{ padding: "3rem 0" }}>
          <p className="eyebrow">The instruments</p>
          <h2 className="section" style={{ margin: "1.2rem 0 1.4rem" }}>
            Three lineages, read together.
          </h2>
          <div style={{ display: "grid", gap: "1.6rem", maxWidth: "42rem" }}>
            <p>
              <strong style={{ color: "var(--text-bright)", fontWeight: 500 }}>
                Jyotisha
              </strong>{" "}
              — the Parashari and Jaimini systems. Grahas, bhavas, dashas and the
              chara karakas, mapping ripening karma and the long seasons of a
              life rather than a personality type.
            </p>
            <p>
              <strong style={{ color: "var(--text-bright)", fontWeight: 500 }}>
                The nakshatras
              </strong>{" "}
              — the older lunar stream. Twenty-seven star mansions read through
              the Moon: manas, the inner emotional weather, the devotional
              temperament of a person.
            </p>
            <p>
              <strong style={{ color: "var(--text-bright)", fontWeight: 500 }}>
                Pancha Kosha
              </strong>{" "}
              — the five sheaths of the Taittiriya Upanishad, which give every
              reading here its order. Body first, breath next, and only then
              anything nearer the centre.
            </p>
          </div>
        </div>

        <hr className="rule" />

        <div style={{ padding: "3rem 0" }}>
          <p className="eyebrow">A dispatch</p>
          <h2 className="section" style={{ margin: "1.2rem 0 1.2rem" }}>
            For someone you love.
          </h2>
          <p style={{ maxWidth: "40rem", marginBottom: "1.6rem" }}>
            Enter two births and the Observatory reads the charts against each
            other: the contacts between them, the terrain they will have to
            work, and one practice. It computes the astronomy first and writes
            about nothing it has not computed.
          </p>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <Link to="/dispatch">
              <button className="primary" type="button">
                Prepare a dispatch
              </button>
            </Link>
            <Link to="/preview">
              <button className="primary" type="button">
                See an example
              </button>
            </Link>
          </div>
        </div>

        <hr className="rule" />

        <div style={{ padding: "3rem 0" }}>
          <p className="eyebrow">The Antechamber</p>
          <h2 className="section" style={{ margin: "1.2rem 0 1.2rem" }}>
            The room before this one.
          </h2>
          <p style={{ maxWidth: "40rem", marginBottom: "1.6rem" }}>
            One birth, read back to you plainly -- three real lines drawn from
            a full sidereal chart, and nothing invented to fill the space
            around them.
          </p>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <Link to="/antechamber">
              <button className="primary" type="button">
                Enter the Antechamber
              </button>
            </Link>
            <Link to="/antechamber/preview">
              <button className="primary" type="button">
                See an example
              </button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="wrap" style={{ paddingBottom: "4rem" }}>
        <hr className="rule" />
        <p className="eyebrow" style={{ paddingTop: "1.4rem" }}>
          Sidereal · Lahiri ayanamsa · Whole-sign houses · Swiss Ephemeris
        </p>
      </footer>
    </main>
  );
}
