#!/usr/bin/env python3
"""Fetch the Swiss Ephemeris data files this service needs.

Three files cover 1800-2399 CE, which is every birth date the product will ever
be given, at roughly 2 MB total. Run once at image build time; the files are
static and never change.
"""

from __future__ import annotations

import os
import sys
import urllib.request

BASE = "https://raw.githubusercontent.com/aloistr/swisseph/master/ephe"
FILES = [
    "sepl_18.se1",   # planets,  1800-2399
    "semo_18.se1",   # moon,     1800-2399
    "seas_18.se1",   # asteroids/nodes support
]
DEST = os.environ.get("EPHE_PATH", os.path.join(os.path.dirname(__file__), "ephe"))


def main() -> int:
    os.makedirs(DEST, exist_ok=True)
    for name in FILES:
        target = os.path.join(DEST, name)
        if os.path.exists(target) and os.path.getsize(target) > 0:
            print(f"  have {name}")
            continue
        print(f"  fetching {name} ...", end=" ", flush=True)
        try:
            urllib.request.urlopen(f"{BASE}/{name}", timeout=60)
        except Exception as exc:  # noqa: BLE001 - surface the real reason and stop
            print(f"FAILED: {exc}")
            return 1
        urllib.request.urlretrieve(f"{BASE}/{name}", target)
        print(f"{os.path.getsize(target) // 1024} KB")
    print(f"Ephemeris ready in {DEST}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
