/**
 * The calibration fixture.
 *
 * A dispatch the engine can render without an API key, used to check layout and
 * to demonstrate what passes the guard. The two births are the pair the whole
 * feature was validated against; the prose here is written fresh for this
 * repository rather than lifted from the private document those births came
 * from, which is marked never to be shared.
 *
 * Every degree, star and house below is copied from what the chart service
 * computes for these births, so the fixture also exercises the no-new-numbers
 * check the way a real reading does.
 */

import type { Dispatch } from "@observatory/frameworks";

export const CALIBRATION_BIRTHS = {
  a: {
    first_name: "Maggie",
    birth_datetime: "1988-09-15T04:07:00",
    timezone: "America/Chicago",
    latitude: 41.8781,
    longitude: -87.6298,
    has_birth_time: true,
    node_type: "true" as const,
    label: "September 15, 1988 · 4:07 AM · Chicago",
  },
  b: {
    first_name: "Stephen",
    birth_datetime: "1970-01-16T21:42:00",
    timezone: "America/Chicago",
    latitude: 30.6944,
    longitude: -88.0431,
    has_birth_time: true,
    node_type: "true" as const,
    label: "January 16, 1970 · 9:42 PM · Mobile",
  },
};

export const CALIBRATION_DISPATCH: Dispatch = {
  opening:
    "One of you arrived in Mobile on a winter night, one in Chicago before a " +
    "September dawn, eighteen years apart. The sky had been arranging this for " +
    "a long time.",
  discoveries: [
    {
      title: "Her Sun on his rising degree",
      kosha: "annamaya",
      evidence_ids: ["luminary_on_lagna"],
      body:
        "His ascendant rises at 1°01' Virgo. Her Sun burns at 29°02' Leo, two " +
        "degrees away, and both fall in the same star, Uttara Phalguni — the vow " +
        "kept in daylight, loyal by contract rather than by mood. Her essential " +
        "self sits on the doorway of his life, and the star framing that doorway " +
        "is the one the tradition reserves for union.",
    },
    {
      title: "One nodal cycle apart",
      kosha: "manomaya",
      evidence_ids: ["nodal_axis"],
      body:
        "Her Rahu stands at 20°22' Aquarius, his at 19°35' Aquarius, less than a " +
        "degree between them. The two of you were born one complete revolution " +
        "of the lunar nodes apart, and share a karmic axis the way two rings " +
        "share a tree. Hers occupies her seventh house, the house of partnership. " +
        "This is the architecture of recognition: the sense, present early, of " +
        "resuming rather than beginning.",
    },
    {
      title: "Two Moons, one sky",
      kosha: "manomaya",
      evidence_ids: ["navamsa_moon_union"],
      body:
        "In the navamsa, the ninth harmonic the tradition reads for marriage and " +
        "for the inner soul, her Moon lands in Aquarius. So does his. In the " +
        "chart of the marriage itself your hearts occupy one sign, and in the " +
        "birth charts both Moons answer to Venus.",
    },
    {
      title: "Kuja dosha, and why it cancels",
      kosha: "manomaya",
      evidence_ids: ["manglik"],
      body:
        "Both charts carry Mars in a manglik house — hers in the eighth, his in " +
        "the seventh — and both stand in Pisces. By the tradition's own rule two " +
        "mangliks cancel each other. The same heat is present on both sides, so " +
        "neither of you is meeting it in someone unprepared for it.",
    },
    {
      title: "His steadiness is structural",
      kosha: "vijnanamaya",
      evidence_ids: ["vargottama"],
      body:
        "In the navamsa most planets change sign. His Sun does not. His Venus " +
        "does not. Both hold Capricorn in the birth chart and Capricorn again in " +
        "the marriage chart — vargottama, the surface and the core agreeing. What " +
        "he shows is what he is, and it will not erode under pressure. For a " +
        "woman whose Moon lives in Swati, the independent wind, an unmoving post " +
        "to circle is not a cage.",
    },
    {
      title: "Her spouse-significator is Saturn",
      kosha: "vijnanamaya",
      evidence_ids: ["darakaraka_match"],
      body:
        "In the Jaimini scheme the planet at the lowest degree becomes the " +
        "Darakaraka, the significator of the spouse. In her chart that is Saturn " +
        "at 2°26' Sagittarius: the partner who is older, patient, built of earth " +
        "and time. Her seventh lord is Saturn too, so two independent methods " +
        "name one planet — and it sits in her fifth house, partnership entering " +
        "through romance. Then look at who arrived, with Sun and Venus both in " +
        "Capricorn, Saturn's own sign.",
    },
    {
      title: "His Jupiter rests on her Moon",
      kosha: "vijnanamaya",
      evidence_ids: ["jupiter_blessing"],
      body:
        "His Jupiter sits at 10°48' Libra, her Moon at 14°55' Libra, four degrees " +
        "apart and in the same star. Jupiter is not a bystander in his chart: it " +
        "rules his seventh house, the house of the spouse. The planet governing " +
        "his marriage rests directly on her heart, and in synastry there is no " +
        "gentler contact. His presence steadies her rather than agitating her.",
    },
  ],
  tapasya: [
    {
      title: "Anger travels underwater",
      kosha: "annamaya",
      evidence_ids: ["submerged_mars"],
      body:
        "Both of you carry Mars in Pisces, hers retrograde in the eighth house. " +
        "In this pair anger does not announce itself. It submerges, pools, and " +
        "arrives weeks later as flood or as withdrawal. Neither of you will " +
        "naturally open the hard conversation, which is exactly why it has to be " +
        "put in the diary rather than waited for.",
    },
    {
      title: "One tide, two boats",
      kosha: "pranamaya",
      evidence_ids: ["shared_nadi"],
      body:
        "Your birth stars share the same nadi, the constitutional layer the " +
        "tradition weights most heavily and the one closest to the Ayurvedic " +
        "reading of the body. Read plainly: you deplete on the same tide. When " +
        "one of you is empty the other tends to be empty too, and there is no " +
        "counterweight inside the pair. Rest has to be deliberate, sometimes " +
        "taken separately, and never read as a withdrawal of love.",
    },
    {
      title: "The blade and the breeze",
      kosha: "manomaya",
      evidence_ids: ["moon_temperament"],
      body:
        "His Moon lives in Krittika, the razor, which cuts clean and calls the " +
        "cutting kindness. Hers lives in Swati, the independent wind, which " +
        "smooths and calls it peace. The ganas differ. Her blind spot is the " +
        "truth withheld to keep the air soft; his is the true thing said at the " +
        "wrong moment. Speak early and speak gently, and neither habit gets to " +
        "grow.",
    },
    {
      title: "Two Saturns, no recess",
      kosha: "vijnanamaya",
      evidence_ids: ["shared_saturn"],
      body:
        "You are both inside a Saturn mahadasha, and both dutiful to the bone. " +
        "His Saturn sits debilitated in Aries in the eighth: under crisis his " +
        "grip tightens. Hers sits in Mula in the fifth: her joy braces to be " +
        "taken. Together you could build a beautiful life and forget to live in " +
        "it. Venus rules both your Moons; delight is not decoration here, it is " +
        "the corrective, and correctives get scheduled.",
    },
    {
      title: "A twelfth-house love",
      kosha: "anandamaya",
      evidence_ids: ["twelfth_overlay"],
      body:
        "Her Sun falls in his twelfth house, the house of retreat and sanctuary. " +
        "This love was genuinely built for distance and for the protected visit, " +
        "which is why it has thrived there. The work is not to distrust the " +
        "sanctuary. It is to keep the sanctuary from becoming the whole of the " +
        "thing: let ordinary daylight hours carry some of the weight the " +
        "beautiful ones have carried alone.",
    },
  ],
  practice: {
    instruction:
      "On Fridays, Venus's day, wherever you each are, exchange two sentences " +
      "before sleep: one true thing and one beautiful thing. No fixing, no " +
      "editing, no reply required.",
    occasion: "Friday, before sleep",
    kosha: "pranamaya",
    expires_after: "one season — then stop, and see what has become habit",
  },
  closing:
    "The sky did not promise you ease. It promised you architecture: a shared " +
    "axis, a marriage star, a Jupiter standing guard over a Moon. Ease is what " +
    "people hope for. Architecture is what people build on. Lay the stones " +
    "slowly, tell the truth early, and keep Friday.",
};
