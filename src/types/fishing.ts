import type { WeatherHour } from '../api/openMeteo';
import type { MarineHour } from '../api/marine';
import type { TideSeriesPoint } from '../api/tides';

export type SpotType = 'beach' | 'rock' | 'pier' | 'mixed';

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: SpotType;
  /**
   * Ángulo (0-360°) hacia donde mira el pesquero al mar abierto.
   * 0 = Norte, 90 = Este, 180 = Sur, 270 = Oeste.
   */
  facingAngle: number;
  notes?: string;
  optimalTide?: 'rising' | 'falling' | 'high' | 'low' | 'any';
  maxSafeWaveHeight?: number; // metros (especialmente crítico en roca)
}

export interface ForecastHour extends WeatherHour, MarineHour {
  tideHeight: number | null;
  tideState: TideSeriesPoint['state'] | null;
  tideCoefficient?: number | null;
}

export type WindRelation = 'onshore' | 'cross-shore' | 'offshore';

export interface FishingScore {
  total: number; // 0 - 100
  label: 'Mala' | 'Regular' | 'Buena' | 'Muy buena' | 'Épica';
  windRelation: WindRelation;
  pressureTrend: 'falling' | 'stable' | 'rising';
  safetyWarning: string | null;
  confidence: number; // 0 - 100, según bloques con datos
  reasons: string[];
  breakdown: {
    wind: number; // 0 - 25
    swell: number; // 0 - 25
    tide: number; // 0 - 20
    pressure: number; // 0 - 15
    light: number; // 0 - 15
  };
}

export interface CatchLog {
  id: string;
  spotId: string;
  author: string;
  species: string;
  weightKg?: number;
  lengthCm?: number;
  baitOrLure: string;
  photoUrl?: string;
  caughtAt: string; // YYYY-MM-DD
  createdAt: string; // ISO
  conditions: {
    tideState: TideSeriesPoint['state'] | null;
    waveHeight: number | null;
    wavePeriod: number | null;
    windSpeed: number;
    windDirection: number;
    pressure: number;
    moonPhase?: number;
    moonIllumination?: number;
    moonPhaseName?: string;
    capturedAt?: string;
    tideHeight?: number | null;
    tideCoefficient?: number | null;
    waveDirection?: number | null;
    windGusts?: number | null;
    pressureTrend?: FishingScore['pressureTrend'] | null;
    pressureChange6h?: number | null;
    precipitationProbability?: number | null;
    temperature?: number | null;
    seaSurfaceTemp?: number | null;
    fishingScore?: number | null;
    fishingScoreLabel?: FishingScore['label'] | null;
    fishingScoreConfidence?: number | null;
    fishingScoreBreakdown?: FishingScore['breakdown'] | null;
    minutesToSunrise?: number | null;
    minutesToSunset?: number | null;
    inMajorSolunarPeriod?: boolean | null;
    conditionsSource?: 'forecast' | 'moon-only' | 'legacy';
  };
}