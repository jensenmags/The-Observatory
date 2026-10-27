import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { guardDispatch, extractClaims, type GuardInput } from "./guard.ts";
import type { Dispatch } from "./schema.ts";

const INPUT: GuardInput = {
  validEvidenceIds: ["nodal_axis", "jupiter_blessing", "shared_nadi"],
  evidenceText: [
    "Stephen's Jupiter at 10°48' Libra in Swati, house 2",
    "Maggie's Moon at 14°55' Libra in Swati, house 3",
    "separation 4.12°",
    "The two Rahus stand 0.77° apart",
    "Maggie's Sun at 29°02' Leo, house 1",
    "Both birth stars fall in Antya nadi",
  ].join("\n"),
  kootaTotal: 10.5,
};

/** A dispatch that obeys every doctrine, used as the baseline. */
function cleanDispatch(): Dispatch {
  return {
    opening:
      "One of you arrived in Mobile on a winter night, one in Chicago before a " +
      "September dawn. The sky had been arranging this for a long time.",
    discoveries: [
      {
        title: "The shared nodal axis",
        kosha: "annamaya",
        evidence_ids: ["nodal_axis"],
        body:
          "The two Rahus stand 0.77° apart. You share a karmic axis the way two " +
          "rings share a tree, and the sense of resuming rather than beginning " +
          "was present early because of it.",
      },
      {
        title: "His Jupiter rests on her Moon",
        kosha: "vijnanamaya",
        evidence_ids: ["jupiter_blessing"],
        body:
          "His Jupiter at 10°48' Libra stands 4.12° from her Moon at 14°55' " +
          "Libra, both in Swati. In synastry there is no gentler contact; his " +
          "presence steadies her rather than agitating her.",
      },
    ],
    tapasya: [
      {
        title: "One tide, two boats",
        kosha: "pranamaya",
        evidence_ids: ["shared_nadi"],
        body:
          "Both birth stars share the same nadi. Read plainly, you deplete on the " +
          "same tide, and there is no natural counterweight inside the pair. Rest " +
          "has to be deliberate and is never a withdrawal of love.",
      },
      {
        title: "Two different weathers",
        kosha: "manomaya",
        evidence_ids: ["shared_nadi"],
        body:
          "One of you cuts clean and calls the cutting kindness. One of you smooths " +
          "and calls it peace. Neither instinct is wrong and both are early, which " +
          "is why they arrive before either of you has decided anything.",
      },
    ],
    practice: {
      instruction:
        "On Friday evenings, wherever you each are, exchange two sentences before " +
        "sleep: one true thing and one beautiful thing. No reply required.",
      occasion: "Friday evening, before sleep",
      kosha: "pranamaya",
      expires_after: "one season, then stop and see what remains",
    },
    closing:
      "The sky did not promise you ease. It promised you architecture. Lay the " +
      "stones slowly and keep Friday.",
  };
}

function bodies(d: Dispatch) {
  return d;
}

describe("the guard accepts work that obeys the doctrine", () => {
  test("a clean dispatch passes", () => {
    const result = guardDispatch(cleanDispatch(), INPUT);
    assert.equal(result.ok, true, JSON.stringify(result.violations, null, 2));
    assert.equal(result.violations.length, 0);
  });
});

describe("evidence binding", () => {
  test("rejects a citation to a finding that was never supplied", () => {
    const d = cleanDispatch();
    d.discoveries[0].evidence_ids = ["saturn_return_2027"];
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "evidence.cite-or-omit"));
  });

  test("rejects a degree the computation never produced", () => {
    const d = cleanDispatch();
    d.discoveries[1].body = d.discoveries[1].body.replace("10°48'", "11°52'");
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "evidence.no-new-numbers"));
  });

  test("rejects a house that was never computed", () => {
    const d = cleanDispatch();
    d.discoveries[0].body += " Her Rahu occupies her eleventh house.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(
      violations.some(
        (v) => v.doctrine === "evidence.no-new-numbers" && v.excerpt === "house:11",
      ),
    );
  });

  test("allows a degree rounded down from the evidence", () => {
    const d = cleanDispatch();
    d.discoveries[1].body = d.discoveries[1].body.replace("10°48'", "10°");
    assert.equal(guardDispatch(d, INPUT).ok, true);
  });
});

describe("stance", () => {
  test("rejects prediction", () => {
    const d = cleanDispatch();
    d.closing = "You will marry within the year, and it is written that you will prosper.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "stance.describe-do-not-predict"));
  });

  test("rejects clinical language", () => {
    const d = cleanDispatch();
    d.tapasya[0].body =
      "This is an avoidant attachment style rooted in unresolved trauma, and it " +
      "is a red flag that will keep surfacing between you over the years ahead.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "stance.no-pathology"));
  });

  test("rejects marketplace mysticism and flattery", () => {
    const d = cleanDispatch();
    d.opening =
      "You are twin flames, and the universe wants this. As an old soul you " +
      "already knew that divine timing brought you together in this way.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "stance.the-witness"));
  });
});

describe("the practice", () => {
  test("rejects a self-monitoring practice", () => {
    const d = cleanDispatch();
    d.practice = {
      instruction: "Each evening, journal about the pattern and notice how you feel.",
      occasion: "each evening",
      kosha: "pranamaya",
      expires_after: "one season",
    };
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "practice.outer-sheaths-only"));
  });

  test("rejects a practice with no physical action", () => {
    const d = cleanDispatch();
    d.practice = {
      instruction: "Consider the possibility that patience is its own reward here.",
      occasion: "whenever it seems right",
      kosha: "annamaya",
      expires_after: "one season",
    };
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "practice.is-an-action"));
  });

  test("rejects a practice that never ends", () => {
    const d = cleanDispatch();
    d.practice.expires_after = "forever";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "practice.expires"));
  });
});

describe("composition order", () => {
  test("rejects a passage that surfaces after a deeper one", () => {
    const d = cleanDispatch();
    d.discoveries = [d.discoveries[1], d.discoveries[0]]; // vijnanamaya before annamaya
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "kosha.compose-outward-in"));
  });
});

describe("the matchmaking screens", () => {
  test("rejects koota vocabulary when the grids were withheld", () => {
    const d = cleanDispatch();
    d.tapasya[0].body =
      "The nadi dosha between you is the hardest of the doshas to answer, and it " +
      "shows up in the compatibility score more heavily than anything else does.";
    const { ok, violations } = guardDispatch(d, { ...INPUT, kootaWithheld: true });
    assert.equal(ok, false);
    assert.ok(
      violations.some((v) => v.doctrine === "dispatch.no-instrument-out-of-place"),
    );
  });

  test("rejects a koota total quoted without what answers it", () => {
    const d = cleanDispatch();
    d.tapasya[0].body =
      "The old screen gives the two of you 10.5 of 36, which is a long way below " +
      "the eighteen the tradition asks for before it is content with a match.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, false);
    assert.ok(
      violations.some((v) => v.doctrine === "dispatch.screens-are-not-verdicts"),
    );
  });

  test("accepts a koota total reported with its cancellations", () => {
    const d = cleanDispatch();
    d.tapasya[0].body =
      "The old screen gives 10.5 of 36. It is a first filter, and the deeper " +
      "charts answer nearly every flag it raises: the navamsa puts both Moons in " +
      "one sign, and the two mangliks cancel each other by the tradition's rule.";
    const { ok, violations } = guardDispatch(d, INPUT);
    assert.equal(ok, true, JSON.stringify(violations, null, 2));
  });
});

describe("claim extraction does not fire on ordinary prose", () => {
  test("counting words are not chart claims", () => {
    assert.deepEqual(extractClaims("One of you arrived first, two sentences apart."), []);
  });

  test("degrees, houses and years are chart claims", () => {
    const claims = extractClaims("Jupiter at 10°48' Libra fell in the seventh house in 1988.");
    assert.ok(claims.includes("deg:10:48"));
    assert.ok(claims.includes("house:7"));
    assert.ok(claims.includes("year:1988"));
  });
});
