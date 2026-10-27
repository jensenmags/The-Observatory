"""Canonical Jyotisha reference data.

Everything here is tradition, not opinion: sign names, nakshatra boundaries,
Vimshottari proportions, koota tables. The one editorial layer is
``TEMPERAMENT`` -- a short phrase per nakshatra written in the Observatory's
voice, used to keep generated prose anchored to the same vocabulary a human
reader would meet in the field guide.

Where classical sources disagree (and for the kootas they frequently do), the
convention chosen is documented inline and the resulting score is marked
``contested`` so a reading can say so out loud rather than pretending to a
precision the tradition does not have.
"""

from __future__ import annotations

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]

SIGN_LORDS = [
    "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
    "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
]

# Elemental / modal groupings, used for temperament notes.
SIGN_ELEMENT = ["Fire", "Earth", "Air", "Water"] * 3
SIGN_MODE = ["Movable", "Fixed", "Dual"] * 4

GRAHAS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"]

# The seven grahas that take part in Jaimini chara karaka ranking. Rahu and Ketu
# are excluded here (the seven-karaka scheme); the eight-karaka scheme that
# admits Rahu on reversed degrees is a different school and is not mixed in.
CHARA_KARAKA_GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]

CHARA_KARAKA_NAMES = [
    "atmakaraka",     # highest degree -- the soul's own agenda
    "amatyakaraka",   # the career/counsel significator
    "bhratrikaraka",
    "matrikaraka",
    "putrakaraka",
    "gnatikaraka",
    "darakaraka",     # lowest degree -- the significator of the spouse
]

# --- Dignity ---------------------------------------------------------------

EXALTATION = {  # graha -> (sign index, exact degree of deep exaltation)
    "Sun": (0, 10), "Moon": (1, 3), "Mars": (9, 28), "Mercury": (5, 15),
    "Jupiter": (3, 5), "Venus": (11, 27), "Saturn": (6, 20),
}
DEBILITATION = {g: ((s + 6) % 12, d) for g, (s, d) in EXALTATION.items()}

MOOLATRIKONA = {
    "Sun": (4, 0, 20), "Moon": (1, 4, 30), "Mars": (0, 0, 12),
    "Mercury": (5, 16, 20), "Jupiter": (8, 0, 10),
    "Venus": (6, 0, 15), "Saturn": (10, 0, 20),
}

NATURAL_FRIENDS = {
    "Sun": {"Moon", "Mars", "Jupiter"},
    "Moon": {"Sun", "Mercury"},
    "Mars": {"Sun", "Moon", "Jupiter"},
    "Mercury": {"Sun", "Venus"},
    "Jupiter": {"Sun", "Moon", "Mars"},
    "Venus": {"Mercury", "Saturn"},
    "Saturn": {"Mercury", "Venus"},
}
NATURAL_ENEMIES = {
    "Sun": {"Venus", "Saturn"},
    "Moon": set(),
    "Mars": {"Mercury"},
    "Mercury": {"Moon"},
    "Jupiter": {"Mercury", "Venus"},
    "Venus": {"Sun", "Moon"},
    "Saturn": {"Sun", "Moon", "Mars"},
}

BENEFICS = {"Jupiter", "Venus", "Moon", "Mercury"}
MALEFICS = {"Saturn", "Mars", "Sun", "Rahu", "Ketu"}

# --- Nakshatras ------------------------------------------------------------

NAKSHATRA_ARC = 360.0 / 27.0      # 13°20'
PADA_ARC = 360.0 / 108.0          # 3°20'

# name, vimshottari lord, deity, symbol, gana, nadi, yoni, yoni-sex
NAKSHATRAS = [
    ("Ashwini",       "Ketu",    "Ashwini Kumaras", "horse's head", "Deva",     "Adi",    "Horse",    "M"),
    ("Bharani",       "Venus",   "Yama",            "yoni",         "Manushya", "Madhya", "Elephant", "F"),
    ("Krittika",      "Sun",     "Agni",            "razor",        "Rakshasa", "Antya",  "Sheep",    "F"),
    ("Rohini",        "Moon",    "Brahma",          "cart",         "Manushya", "Antya",  "Serpent",  "M"),
    ("Mrigashira",    "Mars",    "Soma",            "deer's head",  "Deva",     "Madhya", "Serpent",  "F"),
    ("Ardra",         "Rahu",    "Rudra",           "teardrop",     "Manushya", "Adi",    "Dog",      "F"),
    ("Punarvasu",     "Jupiter", "Aditi",           "quiver",       "Deva",     "Adi",    "Cat",      "F"),
    ("Pushya",        "Saturn",  "Brihaspati",      "udder",        "Deva",     "Madhya", "Sheep",    "M"),
    ("Ashlesha",      "Mercury", "Nagas",           "coiled snake", "Rakshasa", "Antya",  "Cat",      "M"),
    ("Magha",         "Ketu",    "Pitris",          "throne",       "Rakshasa", "Antya",  "Rat",      "M"),
    ("P. Phalguni",   "Venus",   "Bhaga",           "hammock",      "Manushya", "Madhya", "Rat",      "F"),
    ("U. Phalguni",   "Sun",     "Aryaman",         "bed",          "Manushya", "Adi",    "Cow",      "F"),
    ("Hasta",         "Moon",    "Savitr",          "open hand",    "Deva",     "Adi",    "Buffalo",  "F"),
    ("Chitra",        "Mars",    "Tvashtar",        "bright jewel", "Rakshasa", "Madhya", "Tiger",    "F"),
    ("Swati",         "Rahu",    "Vayu",            "blade of grass", "Deva",   "Antya",  "Buffalo",  "M"),
    ("Vishakha",      "Jupiter", "Indra-Agni",      "archway",      "Rakshasa", "Antya",  "Tiger",    "M"),
    ("Anuradha",      "Saturn",  "Mitra",           "lotus",        "Deva",     "Madhya", "Deer",     "F"),
    ("Jyeshtha",      "Mercury", "Indra",           "earring",      "Rakshasa", "Adi",    "Deer",     "M"),
    ("Mula",          "Ketu",    "Nirriti",         "tied roots",   "Rakshasa", "Adi",    "Dog",      "M"),
    ("P. Ashadha",    "Venus",   "Apas",            "winnowing fan", "Manushya", "Madhya", "Monkey",  "M"),
    ("U. Ashadha",    "Sun",     "Vishvedevas",     "elephant tusk", "Manushya", "Antya",  "Mongoose", "F"),
    ("Shravana",      "Moon",    "Vishnu",          "three steps",  "Deva",     "Antya",  "Monkey",   "F"),
    ("Dhanishta",     "Mars",    "Vasus",           "drum",         "Rakshasa", "Madhya", "Lion",     "F"),
    ("Shatabhisha",   "Rahu",    "Varuna",          "empty circle", "Rakshasa", "Adi",    "Horse",    "F"),
    ("P. Bhadrapada", "Jupiter", "Aja Ekapada",     "front legs of a cot", "Manushya", "Madhya", "Lion", "M"),
    ("U. Bhadrapada", "Saturn",  "Ahir Budhnya",    "back legs of a cot",  "Manushya", "Antya",  "Cow",  "M"),
    ("Revati",        "Mercury", "Pushan",          "fish",         "Deva",     "Adi",    "Elephant", "F"),
]

NAKSHATRA_NAMES = [n[0] for n in NAKSHATRAS]

# A single clause per star, in the Observatory's register. These are handed to
# the language model as vocabulary so that two readings of the same Moon do not
# invent two different metaphors for it. They describe temperament, never
# fortune, and never a symptom.
TEMPERAMENT = {
    "Ashwini":       "the first impulse — starts before it is ready, and is often right to",
    "Bharani":       "the bearer — carries what it begins, including the cost of it",
    "Krittika":      "the razor — cuts clean and calls the cutting kindness",
    "Rohini":        "the growing thing — makes beauty and wants to keep it",
    "Mrigashira":    "the seeker — follows the scent, rarely arrives, rarely minds",
    "Ardra":         "the storm that clears — breaks the sealed thing open",
    "Punarvasu":     "the return — goes out far and comes home intact",
    "Pushya":        "the nourisher — feeds the room before it feeds itself",
    "Ashlesha":      "the coil — sees the whole board, holds its own counsel",
    "Magha":         "the throne — answers to the dead, and knows it",
    "P. Phalguni":   "the ease — believes rest and pleasure are load-bearing",
    "U. Phalguni":   "the vow kept in daylight — loyal by contract, not by mood",
    "Hasta":         "the hand — makes the thing rather than describing it",
    "Chitra":        "the artisan — builds the beautiful surface and lives behind it",
    "Swati":         "the independent wind — bends, negotiates, will not be held",
    "Vishakha":      "the double flame — wants two things entirely and gets there",
    "Anuradha":      "the friendship — devoted, and organizes the devoted",
    "Jyeshtha":      "the elder — carries authority and the loneliness in it",
    "Mula":          "the root — pulls things up to see what they were attached to",
    "P. Ashadha":    "the early victory — persuades, and does not concede",
    "U. Ashadha":    "the late victory — wins slowly and keeps what it wins",
    "Shravana":      "the listener — learns by being told, remembers exactly",
    "Dhanishta":     "the drum — keeps time for other people",
    "Shatabhisha":   "the empty circle — heals at a distance, guards its solitude",
    "P. Bhadrapada": "the fierce ascetic — burns off what it cannot carry",
    "U. Bhadrapada": "the deep water — still on top, moving underneath",
    "Revati":        "the safe passage — sees others across, then stands on the bank",
}

# --- Vimshottari -----------------------------------------------------------

VIMSHOTTARI_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]
VIMSHOTTARI_YEARS = {
    "Ketu": 7, "Venus": 20, "Sun": 6, "Moon": 10, "Mars": 7,
    "Rahu": 18, "Jupiter": 16, "Saturn": 19, "Mercury": 17,
}
VIMSHOTTARI_TOTAL = 120
# The Surya Siddhanta sidereal year, which is what the dasha scheme assumes.
SIDEREAL_YEAR_DAYS = 365.256360417

# --- Koota tables ----------------------------------------------------------

VARNA_BY_SIGN = [  # by Moon sign index
    "Kshatriya", "Vaishya", "Shudra", "Brahmin", "Kshatriya", "Vaishya",
    "Shudra", "Brahmin", "Kshatriya", "Vaishya", "Shudra", "Brahmin",
]
VARNA_RANK = {"Shudra": 1, "Vaishya": 2, "Kshatriya": 3, "Brahmin": 4}

# Vashya groups are assigned by Moon sign, with three signs split at 15°.
VASHYA_GROUPS = {
    0: "Chatushpada", 1: "Chatushpada", 2: "Manava", 3: "Jalachara",
    4: "Vanachara", 5: "Manava", 6: "Manava", 7: "Keeta",
    8: "SPLIT_SAG", 9: "SPLIT_CAP", 10: "Manava", 11: "Jalachara",
}

# Sources differ on the off-diagonal values (Parashara, Muhurta Chintamani and
# the common North Indian almanacs each give a slightly different grid). The
# table below follows the widely printed almanac form; every non-identical
# pairing is reported as contested.
VASHYA_SCORE = {
    ("Chatushpada", "Chatushpada"): 2.0, ("Manava", "Manava"): 2.0,
    ("Jalachara", "Jalachara"): 2.0, ("Vanachara", "Vanachara"): 2.0,
    ("Keeta", "Keeta"): 2.0,
    ("Chatushpada", "Manava"): 1.0, ("Manava", "Chatushpada"): 1.0,
    ("Chatushpada", "Jalachara"): 1.0, ("Jalachara", "Chatushpada"): 1.0,
    ("Chatushpada", "Keeta"): 1.0, ("Keeta", "Chatushpada"): 1.0,
    ("Chatushpada", "Vanachara"): 0.0, ("Vanachara", "Chatushpada"): 0.0,
    ("Manava", "Jalachara"): 0.5, ("Jalachara", "Manava"): 0.5,
    ("Manava", "Keeta"): 0.5, ("Keeta", "Manava"): 0.5,
    ("Manava", "Vanachara"): 0.0, ("Vanachara", "Manava"): 0.0,
    ("Jalachara", "Keeta"): 0.5, ("Keeta", "Jalachara"): 0.5,
    ("Jalachara", "Vanachara"): 0.0, ("Vanachara", "Jalachara"): 0.0,
    ("Vanachara", "Keeta"): 0.0, ("Keeta", "Vanachara"): 0.0,
}

YONI_ANIMALS = [
    "Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow",
    "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion",
]
# Sworn enemies in the yoni grid score 0; the rest of the grid is graded.
YONI_ENEMIES = {
    frozenset({"Horse", "Buffalo"}), frozenset({"Elephant", "Lion"}),
    frozenset({"Sheep", "Monkey"}), frozenset({"Serpent", "Mongoose"}),
    frozenset({"Dog", "Deer"}), frozenset({"Cat", "Rat"}),
    frozenset({"Cow", "Tiger"}),
}
YONI_UNFRIENDLY = {
    frozenset({"Horse", "Sheep"}), frozenset({"Elephant", "Serpent"}),
    frozenset({"Dog", "Rat"}), frozenset({"Cow", "Buffalo"}),
    frozenset({"Tiger", "Deer"}), frozenset({"Monkey", "Lion"}),
}

GANA_SCORE = {
    ("Deva", "Deva"): 6.0, ("Manushya", "Manushya"): 6.0, ("Rakshasa", "Rakshasa"): 6.0,
    ("Deva", "Manushya"): 5.0, ("Manushya", "Deva"): 6.0,
    ("Deva", "Rakshasa"): 0.0, ("Rakshasa", "Deva"): 1.0,
    ("Manushya", "Rakshasa"): 0.0, ("Rakshasa", "Manushya"): 3.0,
}

# Houses from the lagna (also counted from Moon and Venus in the fuller screen)
# that make Mars a manglik placement.
MANGLIK_HOUSES = {1, 2, 4, 7, 8, 12}


def nakshatra_index(longitude: float) -> int:
    return int(longitude % 360.0 // NAKSHATRA_ARC)


def pada_of(longitude: float) -> int:
    return int((longitude % NAKSHATRA_ARC) // PADA_ARC) + 1


def sign_index(longitude: float) -> int:
    return int(longitude % 360.0 // 30.0)


def vashya_group(moon_longitude: float) -> str:
    idx = sign_index(moon_longitude)
    group = VASHYA_GROUPS[idx]
    within = moon_longitude % 30.0
    if group == "SPLIT_SAG":       # Sagittarius: human first half, quadruped second
        return "Manava" if within < 15.0 else "Chatushpada"
    if group == "SPLIT_CAP":       # Capricorn: quadruped first half, water second
        return "Chatushpada" if within < 15.0 else "Jalachara"
    return group
