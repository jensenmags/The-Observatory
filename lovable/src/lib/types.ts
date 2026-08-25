/** Shapes the document renders. The server owns the full payload; this is the slice the UI reads. */

export interface Passage {
  title: string;
  kosha: string;
  evidence_ids: string[];
  body: string;
}

export interface Practice {
  instruction: string;
  occasion: string;
  kosha: string;
  expires_after: string;
}

export interface Dispatch {
  opening: string;
  discoveries: Passage[];
  tapasya: Passage[];
  practice: Practice;
  closing: string;
}

export interface ChartPosition {
  body: string;
  degree: string;
  sign: string;
  nakshatra: string;
  house: number | null;
  retrograde: boolean;
}

export interface Chart {
  identity: { first_name: string | null };
  lagna: {
    degree: string;
    sign: string;
    nakshatra: string;
    sensitivity: { near_boundary: boolean; note: string } | null;
  } | null;
  positions: ChartPosition[];
  computation: { node_type: string; has_birth_time: boolean };
}

export interface Koota {
  total: number;
  maximum: number;
  threshold: number;
  meets_threshold: boolean;
  kootas: Array<{
    name: string;
    dimension: string;
    score: number;
    maximum: number;
    detail: string;
    contested: boolean;
  }>;
  note: string;
}

export interface Porutham {
  passed_count: number;
  total_count: number;
  veto_failures: string[];
  poruthams: Array<{
    name: string;
    dimension: string;
    passed: boolean;
    veto: boolean;
    detail: string;
  }>;
  note: string;
}

export interface TeaserPassage {
  title: string;
  kosha: string;
  evidence_ids: string[];
  body: string;
}

export interface Teaser {
  opening: string;
  passages: TeaserPassage[];
  closing: string;
}
