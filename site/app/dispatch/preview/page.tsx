/**
 * Renders the calibration fixture against live computation.
 *
 * The charts are computed for real; only the prose is fixed. It exists so the
 * document layout can be checked, and the guard demonstrated, without spending
 * a model call or needing an API key.
 */

import { notFound } from "next/navigation";

import { synastry } from "@/lib/astro";
import { DispatchDocument } from "@/components/DispatchDocument";
import { guardDispatch, guardInputFor } from "@observatory/frameworks";
import { CALIBRATION_BIRTHS, CALIBRATION_DISPATCH } from "@/lib/fixtures/calibration";

export const dynamic = "force-dynamic";

export default async function PreviewPage() {
  if (process.env.NODE_ENV === "production" && !process.env.ENABLE_PREVIEW) {
    notFound();
  }

  const { a, b } = CALIBRATION_BIRTHS;
  const payload = await synastry({
    person_a: a,
    person_b: b,
    relationship_kind: "beloved",
  });

  // The fixture is held to exactly the same standard as generated prose.
  const { ok, violations } = guardDispatch(CALIBRATION_DISPATCH, guardInputFor(payload));

  return (
    <main>
      <div className="wrap no-print" style={{ paddingTop: "2rem" }}>
        <div className={ok ? "caution" : "error"}>
          <strong>{ok ? "Guard: passes." : "Guard: refused."}</strong>{" "}
          {ok
            ? "This fixture satisfies every doctrine that is mechanically checkable."
            : "The fixture broke the doctrine:"}
          {!ok && (
            <ul style={{ marginTop: "0.6rem", paddingLeft: "1.2rem", fontSize: "13.5px" }}>
              {violations.map((v, i) => (
                <li key={i}>
                  {v.doctrine} — {v.location}: {v.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <DispatchDocument
        dispatch={CALIBRATION_DISPATCH}
        charts={payload.charts}
        nameA={a.first_name}
        nameB={b.first_name}
        birthLabelA={a.label}
        birthLabelB={b.label}
        occasion="a calibration reading"
        ashtaKoota={payload.ashta_koota}
        dasaPorutham={payload.dasa_porutham}
        kootaNote={payload.koota_note}
      />
    </main>
  );
}
