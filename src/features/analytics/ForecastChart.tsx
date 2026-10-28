import { ForecastPointDTO } from '../../types/oujai';

export interface ForecastChartProps {
  department: 'ER' | 'ICU' | 'GW';
  horizonHours: 24 | 48 | 72;
  points: ForecastPointDTO[];
}

export const SYNTHETIC_FORECAST_DISCLAIMER =
  'Synthetic-data evaluation only: Forecast metrics are derived from simulated hospital operations and do not represent clinical accuracy in live hospitals.';
