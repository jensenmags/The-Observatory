import { useEffect, useRef, useState } from "react";

import { searchPlaces, type Place } from "../lib/api";

export interface BirthValue {
  first_name: string;
  birth_date: string;
  birth_time: string;
  time_unknown: boolean;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  place_label: string;
}

export const emptyBirth = (): BirthValue => ({
  first_name: "",
  birth_date: "",
  birth_time: "",
  time_unknown: false,
  latitude: null,
  longitude: null,
  timezone: "",
  place_label: "",
});


export function BirthFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value: BirthValue;
  onChange: (next: BirthValue) => void;
}) {
  const [query, setQuery] = useState(value.place_label);
  const [places, setPlaces] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const set = <K extends keyof BirthValue>(key: K, v: BirthValue[K]) =>
    onChange({ ...value, [key]: v });

  // Debounced place lookup. The dataset lives on the server so the client
  // never downloads seven thousand cities to type into a box.
  useEffect(() => {
    if (query.trim().length < 2 || query === value.place_label) {
      setPlaces([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setPlaces(await searchPlaces(query, controller.signal));
        setOpen(true);
      } catch {
        // A missing backend or an aborted keystroke both mean "no suggestions
        // yet", which the empty list already says.
        setPlaces([]);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, value.place_label]);

  useEffect(() => {
    const onClickAway = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  const choose = (p: Place) => {
    const label = [p.city, p.region, p.country].filter(Boolean).join(", ");
    setQuery(label);
    setOpen(false);
    onChange({
      ...value,
      latitude: p.latitude,
      longitude: p.longitude,
      timezone: p.timezone,
      place_label: label,
    });
  };

  return (
    <div className="form-section">
      <h3>{title}</h3>

      <div className="field">
        <label htmlFor={`${title}-name`}>First name</label>
        <input
          id={`${title}-name`}
          value={value.first_name}
          onChange={(e) => set("first_name", e.target.value)}
          autoComplete="off"
          maxLength={60}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor={`${title}-date`}>Date of birth</label>
          <input
            id={`${title}-date`}
            type="date"
            value={value.birth_date}
            onChange={(e) => set("birth_date", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${title}-time`}>Time of birth</label>
          <input
            id={`${title}-time`}
            type="time"
            value={value.birth_time}
            disabled={value.time_unknown}
            onChange={(e) => set("birth_time", e.target.value)}
          />
          <label
            style={{
              display: "flex", alignItems: "center", gap: "0.45rem",
              marginTop: "0.5rem", textTransform: "none", letterSpacing: 0,
              fontSize: "13px", color: "var(--text-dim)",
            }}
          >
            <input
              type="checkbox"
              style={{ width: "auto" }}
              checked={value.time_unknown}
              onChange={(e) => set("time_unknown", e.target.checked)}
            />
            I don&apos;t know the time
          </label>
        </div>
      </div>

      {value.time_unknown && (
        <p className="hint" style={{ marginTop: "-0.4rem", marginBottom: "1rem" }}>
          Without a birth time the rising sign cannot be found, so the houses
          are withheld rather than guessed. The Moon, the nakshatras and the
          dasha timeline are still exact.
        </p>
      )}

      <div className="field" ref={boxRef}>
        <label htmlFor={`${title}-place`}>Place of birth</label>
        <input
          id={`${title}-place`}
          value={query}
          placeholder="Start typing a city"
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => places.length && setOpen(true)}
        />
        {open && places.length > 0 && (
          <div className="suggestions">
            {places.map((p, i) => (
              <button
                key={`${p.city}-${p.region}-${i}`}
                type="button"
                onClick={() => choose(p)}
              >
                {[p.city, p.region, p.country].filter(Boolean).join(", ")}
                <br />
                <span className="zone">{p.timezone}</span>
              </button>
            ))}
          </div>
        )}
        {value.timezone && (
          <p className="hint">
            {value.timezone} · {value.latitude?.toFixed(2)},{" "}
            {value.longitude?.toFixed(2)}
          </p>
        )}
      </div>
    </div>
  );
}
