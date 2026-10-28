import { BedDTO, OperationalBedState } from '../types/oujai';

export const OPERATIONAL_STATE_COLORS: Record<OperationalBedState, string> = {
  AVAILABLE: '#16A34A',   // Green
  OCCUPIED: '#DC2626',    // Red
  RESERVED: '#2563EB',    // Blue
  CLEANING: '#D97706',    // Amber
  MAINTENANCE: '#4B5563', // Slate
};

export function hasSensorDiscrepancy(bed: BedDTO): boolean {
  if (bed.sensor_state === 'SENSOR_FAULT') return true;
  if (
    (bed.operational_state === 'CLEANING' ||
      bed.operational_state === 'MAINTENANCE' ||
      bed.operational_state === 'AVAILABLE') &&
    bed.sensor_state === 'OCCUPIED_SIGNAL'
  ) {
    return true;
  }
  return false;
}
