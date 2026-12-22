import * as SunCalc from 'suncalc';

export interface SolunarDay {
  sunrise: Date | null;
  sunset: Date | null;
  moonPhase: number; // 0 (nueva) -> 0.5 (llena) -> 1 (nueva)
  moonPhaseName: string;
  majorPeriods: { start: Date; end: Date }[];
}

export function getMoonPhaseName(phase: number): string {
  if (phase < 0.06 || phase >= 0.94) return 'Luna nueva';
  if (phase < 0.25) return 'Cuarto creciente';
  if (phase < 0.31) return 'Cuarto creciente';
  if (phase < 0.44) return 'Gibosa creciente';
  if (phase < 0.56) return 'Luna llena';
  if (phase < 0.69) return 'Gibosa menguante';
  if (phase < 0.81) return 'Cuarto menguante';
  return 'Menguante';
}

export function getSolunarData(date: Date, lat: number, lon: number): SolunarDay {
  const times = SunCalc.getTimes(date, lat, lon);
  const illum = SunCalc.getMoonIllumination(date);

  // Periodos mayores aproximados alrededor del alba y ocaso (horas doradas)
  const addMinutes = (d: Date, mins: number) => new Date(d.getTime() + mins * 60 * 1000);

  return {
    sunrise: times.sunrise,
    sunset: times.sunset,
    moonPhase: illum.phase,
    moonPhaseName: getMoonPhaseName(illum.phase),
    majorPeriods: [
      ...(times.sunrise
        ? [{ start: addMinutes(times.sunrise, -30), end: addMinutes(times.sunrise, 90) }]
        : []),
      ...(times.sunset
        ? [{ start: addMinutes(times.sunset, -60), end: addMinutes(times.sunset, 60) }]
        : []),
    ],
  };
}