import type { HealthIndicator, PollutionReport } from '@/lib/database.types';

export type HealthViewModel = {
  aqi: number;
  aqiLabel: 'Good' | 'Moderate' | 'Unhealthy';
  aqiBars: number[];
  respiratory: number;
  pollution: number;
  carbonTons: number;
  co2Bars: number[];
  pollutionLabel: 'Low' | 'Moderate' | 'High';
  respiratoryLabel: 'Low' | 'Moderate' | 'High';
  respiratoryHint: string;
  pollutionHint: string;
  primaryRegion: string;
};

function aqiLabelFromScore(aqi: number): 'Good' | 'Moderate' | 'Unhealthy' {
  if (aqi >= 70) return 'Good';
  if (aqi >= 50) return 'Moderate';
  return 'Unhealthy';
}

/** Low = favorable levels (e.g. low pollution burden). */
function levelBand(score: number) {
  if (score < 30) return 'Low' as const;
  if (score < 60) return 'Moderate' as const;
  return 'High' as const;
}

/**
 * Aggregates from `pollution_reports` and `health_indicators` (same tables as the web app).
 */
export function buildHealthViewModel(
  reports: PollutionReport[],
  indicators: HealthIndicator[],
  carbonTons: number
): HealthViewModel | null {
  if (reports.length === 0 && indicators.length === 0) {
    return null;
  }
  const reportCount = Math.max(1, reports.length);
  const averagePollution =
    reports.length > 0
      ? Math.round(reports.reduce((sum, r) => sum + r.pollution_level, 0) / reportCount)
      : 50;
  const averageRisk =
    reports.length > 0
      ? Math.round(
          reports.reduce((sum, r) => sum + (r.respiratory_risk_score ?? 0), 0) / reportCount
        )
      : 40;
  const aqi = indicators.length
    ? Math.round(
        indicators.reduce((s, i) => s + (i.air_quality_score ?? 0), 0) / indicators.length
      )
    : Math.max(0, 100 - averagePollution);
  const aqiBars: number[] = [];
  for (const r of reports.slice(0, 7)) {
    aqiBars.push(Math.max(0, 100 - r.pollution_level));
  }
  const pad = aqi;
  while (aqiBars.length < 7) aqiBars.push(pad);
  const base = [40, 44, 48, 52, 56, 58, 62];
  const co2Bars = base.map((b, i) => Math.min(100, b + Math.round(carbonTons * 3) + i * 2));
  return {
    aqi: Math.min(100, aqi),
    aqiLabel: aqiLabelFromScore(aqi),
    aqiBars: aqiBars.slice(0, 7),
    respiratory: averageRisk,
    pollution: averagePollution,
    carbonTons,
    co2Bars,
    pollutionLabel: levelBand(averagePollution),
    respiratoryLabel: levelBand(averageRisk),
    respiratoryHint: averageRisk > 50 ? 'Wear mask outdoors' : 'No extra precautions',
    pollutionHint: 'Aggregated from recent regional reports',
    primaryRegion: reports[0]?.region ?? indicators[0]?.region ?? 'Tunisia',
  };
}
