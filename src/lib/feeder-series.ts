export type FeederSeriesId = "f2" | "f3";

export type FeederSessionKey =
  | "practice"
  | "qualifying"
  | "sprint"
  | "feature";

export interface FeederRace {
  name: string;
  location: string;
  round: number;
  sessions: Partial<Record<FeederSessionKey, string>>;
  meetingStartDate?: string;
  meetingEndDate?: string;
}

export interface FeederSeriesData {
  id: FeederSeriesId;
  races: FeederRace[];
  errors: string[];
}

export interface FeederSeriesResponse {
  season: string;
  series: FeederSeriesData[];
}
