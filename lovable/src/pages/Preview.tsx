import { Link } from "react-router-dom";

import { DispatchDocument } from "../components/DispatchDocument";
import { CALIBRATION_BIRTHS, CALIBRATION_DISPATCH } from "../fixtures/calibration";
import charts from "../fixtures/calibration-charts.json";
import type { Chart, Koota, Porutham } from "../lib/types";

/**
 * The example dispatch.
 *
 * Entirely static: the charts were computed by the real service and frozen, so
 * this page renders with no Supabase project, no chart service and no API key.
 * It is the first thing worth opening after a deploy.
 */
export default function Preview() {
  const { a, b } = CALIBRATION_BIRTHS;

  return (
    <main>
      <div className="wrap no-print" style={{ paddingTop: "2rem" }}>
        <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
          ← The Observatory
        </Link>
        <div className="caution" style={{ marginTop: "1rem" }}>
          <strong>An example.</strong> The charts here were computed by the
          instrument and then frozen, so this page needs no backend. A live
          dispatch is written fresh for the two births you enter.
        </div>
      </div>

      <DispatchDocument
        dispatch={CALIBRATION_DISPATCH}
        charts={charts.charts as unknown as { a: Chart; b: Chart }}
        nameA={a.first_name}
        nameB={b.first_name}
        birthLabelA={a.label}
        birthLabelB={b.label}
        occasion="a calibration reading"
        ashtaKoota={charts.ashta_koota as unknown as Koota}
        dasaPorutham={charts.dasa_porutham as unknown as Porutham}
      />
    </main>
  );
}
