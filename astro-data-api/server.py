"""The Observatory chart service.

A small, stateless FastAPI application wrapping Swiss Ephemeris. It is a
separate service from the site because pyswisseph is a compiled extension that
needs its data files on disk, which is an awkward fit for edge runtimes -- and
because keeping the computation behind one door means every reading in the
product is calibrated against the same instrument.

It stores nothing. Birth data arrives, positions leave, nothing is written down.
"""

from __future__ import annotations

import hmac
import logging
import os
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from observatory.ephemeris import ChartError, compute_chart
from observatory.reading import chart_context
from observatory.synastry import RELATIONSHIP_KINDS, synastry

log = logging.getLogger("observatory")

SERVICE_TOKEN = os.environ.get("SERVICE_TOKEN", "")
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]

app = FastAPI(
    title="The Observatory — chart service",
    version="1.0.0",
    description="Sidereal (Lahiri) whole-sign computation, Vimshottari periods, "
                "and cross-chart synastry. Stateless; stores nothing.",
)

if ALLOWED_ORIGINS:
    app.add_middleware(
        CORSMiddleware, allow_origins=ALLOWED_ORIGINS,
        allow_methods=["POST", "GET"], allow_headers=["*"],
    )


def require_token(x_observatory_token: str = Header(default="")) -> None:
    """Shared-secret gate. Absent configuration leaves the service open, which
    is fine locally and must not be how it is deployed."""
    if not SERVICE_TOKEN:
        return
    if not hmac.compare_digest(x_observatory_token, SERVICE_TOKEN):
        raise HTTPException(status_code=401, detail="Invalid or missing service token.")


class BirthInput(BaseModel):
    birth_datetime: str = Field(
        ..., description="Local wall-clock time at the place of birth, "
                         "ISO 8601 with no offset: 1988-09-15T04:07:00",
        examples=["1988-09-15T04:07:00"])
    timezone: str = Field(..., description="IANA zone name, never an abbreviation",
                          examples=["America/Chicago"])
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    has_birth_time: bool = Field(
        True, description="False when the time is unknown. Houses and the lagna "
                          "are then withheld rather than guessed.")
    node_type: str = Field("true", description="'true' or 'mean' lunar nodes")
    first_name: str | None = Field(None, max_length=80)

    @field_validator("node_type")
    @classmethod
    def _node(cls, v: str) -> str:
        if v not in ("true", "mean"):
            raise ValueError("node_type must be 'true' or 'mean'")
        return v

    def to_chart(self):
        return compute_chart(
            birth_datetime=self.birth_datetime, timezone_name=self.timezone,
            latitude=self.latitude, longitude=self.longitude,
            has_birth_time=self.has_birth_time, node_type=self.node_type,
            name=self.first_name,
        )


class SynastryInput(BaseModel):
    person_a: BirthInput
    person_b: BirthInput
    relationship_kind: str = Field(
        "beloved", description="beloved | spouse | partner | child | parent | "
                              "sibling | friend | teacher")
    as_of: str | None = None

    @field_validator("relationship_kind")
    @classmethod
    def _kind(cls, v: str) -> str:
        if v not in RELATIONSHIP_KINDS:
            raise ValueError(f"relationship_kind must be one of: "
                             f"{', '.join(sorted(RELATIONSHIP_KINDS))}")
        return v


def _as_of(raw: str | None) -> datetime:
    if not raw:
        return datetime.now(timezone.utc)
    try:
        dt = datetime.fromisoformat(raw)
    except ValueError as exc:
        raise HTTPException(422, "as_of must be an ISO 8601 timestamp.") from exc
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@app.exception_handler(ChartError)
async def _chart_error(_request, exc: ChartError):
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.get("/health")
def health() -> dict:
    from observatory.ephemeris import EPHE_PATH
    ok = os.path.isdir(EPHE_PATH) and any(
        f.endswith(".se1") for f in os.listdir(EPHE_PATH)
    ) if os.path.isdir(EPHE_PATH) else False
    return {
        "status": "ok" if ok else "degraded",
        "ephemeris_files_present": ok,
        "ephemeris_path": EPHE_PATH,
        "authenticated": bool(SERVICE_TOKEN),
    }


@app.post("/vedic/natal", dependencies=[Depends(require_token)])
def natal(body: BirthInput) -> dict:
    from observatory.reading import house_payload, position_payload
    chart = body.to_chart()
    return {
        "computation": {
            "system": "sidereal", "ayanamsa": "Lahiri",
            "ayanamsa_value": round(chart.ayanamsa, 6),
            "houses": "whole-sign", "node_type": chart.node_type,
            "utc": chart.utc.isoformat(), "has_birth_time": chart.has_birth_time,
        },
        "positions": position_payload(chart),
        "houses": house_payload(chart),
    }


@app.post("/vedic/period", dependencies=[Depends(require_token)])
def period(body: BirthInput, as_of: str | None = None) -> dict:
    from observatory.dasha import periods_at, upcoming_changes
    chart = body.to_chart()
    moon = chart.positions["Moon"].longitude
    when = _as_of(as_of)
    return {
        "period": periods_at(moon, chart.utc, when),
        "upcoming": upcoming_changes(moon, chart.utc, when),
    }


@app.post("/vedic/chart-context", dependencies=[Depends(require_token)])
def context(body: BirthInput, as_of: str | None = None) -> dict:
    """Everything a single-person reading may be written from."""
    return chart_context(body.to_chart(), first_name=body.first_name, as_of=_as_of(as_of))


@app.post("/vedic/synastry", dependencies=[Depends(require_token)])
def cross_chart(body: SynastryInput) -> dict:
    """Everything a two-person dispatch may be written from."""
    a, b = body.person_a.to_chart(), body.person_b.to_chart()
    when = _as_of(body.as_of)
    name_a = body.person_a.first_name or "the first"
    name_b = body.person_b.first_name or "the second"

    result = synastry(a, b, name_a=name_a, name_b=name_b,
                      kind=body.relationship_kind, as_of=when)
    result["charts"] = {
        "a": chart_context(a, first_name=body.person_a.first_name, as_of=when),
        "b": chart_context(b, first_name=body.person_b.first_name, as_of=when),
    }
    return result
