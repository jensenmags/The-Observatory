import { Link } from "react-router-dom";

import { ANTECHAMBER_EXAMPLE_BIRTH, ANTECHAMBER_TEASER } from "../fixtures/antechamber-teaser";

/**
 * The example reading. Entirely static -- computed once against the real
 * chart service and frozen -- so this page needs no backend at all.
 */
export default function AntechamberPreview() {
  return (
    <main className="antechamber">
      <div className="wrap ante-wrap">
        <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
          ← The Observatory
        </Link>
        <div className="caution" style={{ marginTop: "1.4rem" }}>
          <strong>An example.</strong> This reading was computed once, for{" "}
          {ANTECHAMBER_EXAMPLE_BIRTH.label}, and frozen. Your own will be
          written fresh.
        </div>

        <h1 className="display ante-title" style={{ fontSize: "clamp(32px, 7vw, 46px)" }}>
          The Antechamber
        </h1>

        <div className="ante-reading" style={{ marginTop: "1.5rem", paddingTop: 0, borderTop: "none" }}>
          <p className="lede">{ANTECHAMBER_TEASER.opening}</p>
          {ANTECHAMBER_TEASER.passages.map((p) => (
            <div className="ante-passage" key={p.title}>
              <p className="label">{p.kosha}</p>
              <h4>{p.title}</h4>
              <p>{p.body}</p>
            </div>
          ))}
          <p className="ante-closing">{ANTECHAMBER_TEASER.closing}</p>
        </div>

        <Link to="/antechamber">
          <button className="ante-button" type="button" style={{ marginTop: "2.5rem" }}>
            Read your own sky
          </button>
        </Link>
      </div>
    </main>
  );
}
