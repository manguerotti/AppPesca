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
}

export type WindRelation = 'onshore' | 'cross-shore' | 'offshore';

export interface FishingScore {
  total: number; // 0 - 100
  label: 'Mala' | 'Regular' | 'Buena' | 'Épica';
  windRelation: WindRelation;
  pressureTrend: 'falling' | 'stable' | 'rising';
  safetyWarning: string | null;
  breakdown: {
    wind: number; // 0 - 30
    swell: number; // 0 - 30
    pressure: number; // 0 - 20
    tide: number; // 0 - 20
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
  };
}