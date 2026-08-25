import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { buildTeaserFindings, type ChartContextSlice } from "./teaser.ts";
import { guardTeaser, type GuardInput } from "./guard.ts";
import { guardInputForTeaser } from "./compose.ts";
import type { Teaser } from "./schema.ts";

const MAGGIE: ChartContextSlice = {
  lagna: { degree: "0°09'", sign: "Leo", nakshatra: "Magha" },
  moon: {
    sign: "Libra", degree: "14°55'",
    nakshatra: { name: "Swati", temperament: "the independent wind — bends, negotiates, will not be held" },
    dispositor: "Venus",
  },
  karakas: [
    { role: "atmakaraka", graha: "Sun", degree: 29.03, sign: "Leo", meaning: "the soul's own agenda" },
    { role: "darakaraka", graha: "Saturn", degree: 2.43, sign: "Sagittarius", meaning: "the spouse" },
  ],
  period: { mahadasha: { lord: "Saturn", elapsed: 0.42, end: "2029-03-01T00:00:00Z" } },
};

const NO_TIME: ChartContextSlice = { ...MAGGIE, lagna: null };

function cleanTeaser(findings: ReturnType<typeof buildTeaserFindings>): Teaser {
  return {
    opening: "The hour and place you were born describe a particular sky.",
    passages: findings.map((f) => ({
      title: f.title,
      kosha: f.kosha as Teaser["passages"][number]["kosha"],
      evidence_ids: [f.id],
      body: `${f.summary} That is what the instrument found, plainly, and nothing more than this.`,
    })),
    closing: "There is more sky than this. This is only the room before it.",
  };
}

describe("buildTeaserFindings", () => {
  test("with a birth time: lagna, Moon, Atmakaraka, outward-in", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    assert.deepEqual(findings.map((f) => f.id), ["lagna", "moon", "atmakaraka"]);
    assert.deepEqual(findings.map((f) => f.kosha), ["annamaya", "manomaya", "vijnanamaya"]);
    assert.equal(findings.length, 3);
  });

  test("without a birth time: no lagna, the dasha fills the open slot", () => {
    const findings = buildTeaserFindings(NO_TIME, "Maggie");
    // The lagna slot is honestly empty rather than guessed at; the dasha --
    // available with or without a birth time -- takes its place instead.
    assert.deepEqual(findings.map((f) => f.id), ["moon", "atmakaraka", "mahadasha"]);
  });

  test("stops at whatever candidates actually exist, never fabricates a filler", () => {
    const sparse: ChartContextSlice = {
      ...NO_TIME,
      karakas: MAGGIE.karakas.filter((k) => k.role !== "atmakaraka"),
    };
    const findings = buildTeaserFindings(sparse, "Maggie");
    assert.deepEqual(findings.map((f) => f.id), ["moon", "mahadasha"]);
  });

  test("every finding carries checkable evidence", () => {
    for (const f of buildTeaserFindings(MAGGIE, "Maggie")) {
      assert.ok(f.evidence.length > 0, `${f.id} asserts without evidence`);
      assert.equal(f.evidence[0].source, "self");
    }
  });

  test("caps at three even if every candidate is available", () => {
    assert.ok(buildTeaserFindings(MAGGIE, "Maggie").length <= 3);
  });
});

describe("guardTeaser", () => {
  test("a clean teaser passes", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const { ok, violations } = guardTeaser(cleanTeaser(findings), guardInputForTeaser(findings));
    assert.equal(ok, true, JSON.stringify(violations, null, 2));
  });

  test("rejects a passage citing a finding that was never supplied", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const teaser = cleanTeaser(findings);
    teaser.passages[0].evidence_ids = ["saturn_return_2027"];
    const { ok, violations } = guardTeaser(teaser, guardInputForTeaser(findings));
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "evidence.cite-or-omit"));
  });

  test("rejects a degree the computation never produced", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const teaser = cleanTeaser(findings);
    teaser.passages[0].body = teaser.passages[0].body.replace("0°09'", "1°15'");
    const { ok, violations } = guardTeaser(teaser, guardInputForTeaser(findings));
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "evidence.no-new-numbers"));
  });

  test("rejects prediction and clinical language the same as a full reading", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const teaser = cleanTeaser(findings);
    teaser.closing = "You will meet someone soon, and this trauma will finally resolve.";
    const { ok, violations } = guardTeaser(teaser, guardInputForTeaser(findings));
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "stance.describe-do-not-predict"));
    assert.ok(violations.some((v) => v.doctrine === "stance.no-pathology"));
  });

  test("rejects out-of-order sheaths", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const teaser = cleanTeaser(findings);
    teaser.passages = [teaser.passages[2], teaser.passages[0], teaser.passages[1]];
    const { ok, violations } = guardTeaser(teaser, guardInputForTeaser(findings));
    assert.equal(ok, false);
    assert.ok(violations.some((v) => v.doctrine === "kosha.compose-outward-in"));
  });

  test("does not check for a practice -- a teaser has none to check", () => {
    const findings = buildTeaserFindings(MAGGIE, "Maggie");
    const teaser = cleanTeaser(findings);
    assert.ok(!("practice" in teaser));
    const { ok } = guardTeaser(teaser, guardInputForTeaser(findings));
    assert.equal(ok, true);
  });
});
