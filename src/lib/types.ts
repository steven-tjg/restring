export type StringType = 'poly' | 'syngut' | 'multi' | 'natural';
export type Setup = 'full' | 'hybrid';
export type Unit = 'kg' | 'lb';
export type Theme = 'system' | 'light' | 'dark';
export type RatingSystem = 'ntrp' | 'utr';
/** `cut` is current. `retired` and `broken` exist only on strings saved before the Cut flow. */
export type JobStatus = 'active' | 'cut' | 'retired' | 'broken';
export type CutReason = 'worn' | 'tension' | 'broke' | 'change';
export type SessionKind = 'match' | 'practice';

export interface Limit {
  hours: number;
  days: number;
}
export type Limits = Record<StringType, Limit>;

export interface Profile {
  name: string;
  email: string;
  unit: Unit;
  theme?: Theme;
  customLimits?: Partial<Limits>;
  shareSetup?: boolean;
  playStyle?: string;
  ratingSystem?: RatingSystem | null;
  skillRating?: string;
  createdAt: number;
}

export interface PublicStringSetup {
  setup: Setup;
  mainsType: StringType;
  crossesType: StringType;
  mainsBrand: string;
  mainsModel: string;
  crossesBrand: string;
  crossesModel: string;
  mainsName: string;
  crossesName: string;
  gauge: string;
  gaugeMain?: string;
  gaugeCross?: string;
  tensionMain: number | null;
  tensionCross: number | null;
  unit: Unit;
  strungAt: string;
  notes: string;
}

export interface PublicRacquetSetup {
  id: string;
  name: string;
  brand: string;
  model: string;
  string: PublicStringSetup | null;
}

export interface PublicPlayerProfile {
  id: string;
  displayName: string;
  playStyle: string;
  ratingSystem: RatingSystem | null;
  skillRating: string;
  racquets: PublicRacquetSetup[];
  updatedAt: number;
}

export interface Racquet {
  id: string;
  name: string;
  brand: string;
  model: string;
  activeStringJobId: string | null;
  createdAt: number;
}

export interface StringJob {
  id: string;
  racquetId: string;
  setup: Setup;
  mainsType: StringType;
  crossesType: StringType;
  mainsBrand?: string;
  mainsModel?: string;
  crossesBrand?: string;
  crossesModel?: string;
  /** "Brand Model" text; also the only name on strings saved before the catalog existed. */
  mainsName: string;
  crossesName: string;
  gauge: string;
  gaugeMain?: string;
  gaugeCross?: string;
  tensionMain: number | null;
  tensionCross: number | null;
  unit: Unit;
  strungAt: string; // YYYY-MM-DD
  cost: number | null;
  stringer?: string;
  notes?: string;
  playedMinutes: number;
  status: JobStatus;
  endedAt: string | null;
  endReason?: CutReason;
  createdAt: number;
}

export interface Session {
  id: string;
  stringJobId: string;
  racquetId: string;
  playedAt: string; // YYYY-MM-DD
  minutes: number;
  remark?: string;
  /** Only on entries saved before remarks existed. */
  kind?: SessionKind;
  createdAt: number;
}
