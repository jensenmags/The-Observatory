/**
 * The Antechamber's example reading.
 *
 * Computed for real against the live chart service (Maggie's birth, the same
 * fixture the whole engine is calibrated against), then held to the same
 * guard a live reading is: no invented numbers, correct sheath order, no
 * forbidden register. Frozen here so /antechamber/preview needs no backend.
 */

import type { Teaser } from "../lib/types";

export const ANTECHAMBER_TEASER: Teaser = {
  opening:
    "The hour and place you were born describe a particular sky. Here is a " +
    "first, plain line of it.",
  passages: [
    {
      title: "The rising degree",
      kosha: "annamaya",
      evidence_ids: ["lagna"],
      body:
        "Your lagna rises at 0°09' Leo, in Magha. That is the doorway the " +
        "rest of the chart is read from -- the face the sky was turned " +
        "toward at the first breath.",
    },
    {
      title: "The Moon's star",
      kosha: "manomaya",
      evidence_ids: ["moon"],
      body:
        "Your Moon sits at 14°55' Libra, in Swati -- the independent wind. " +
        "It bends, it negotiates, and it will not be held. That is not a " +
        "flaw to correct. It is the shape of the weather inside you.",
    },
    {
      title: "The soul's own agenda",
      kosha: "vijnanamaya",
      evidence_ids: ["atmakaraka"],
      body:
        "Your Atmakaraka is the Sun, holding the highest degree in the " +
        "chart at 29.04° Leo. In the Jaimini reading this is the soul's " +
        "own agenda -- the one no one else can take on for you.",
    },
  ],
  closing:
    "This is three lines of a much longer sky. The rest of it is read in " +
    "The Observatory.",
};

export const ANTECHAMBER_EXAMPLE_BIRTH = {
  first_name: "Maggie",
  label: "September 15, 1988 · 4:07 AM · Chicago",
};
