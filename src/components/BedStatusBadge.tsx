import { BedStatus } from '../types/oujai';

export const BED_STATUS_COLORS: Record<BedStatus, string> = {
  Available: '#16A34A',
  Reserved: '#2563EB',
  Occupied: '#DC2626',
  Unavailable: '#4B5563',
  CLEANING: '#D97706',
  MAINTENANCE: '#7C3AED',
};

export function getBedStatusColor(status: BedStatus): string {
  return BED_STATUS_COLORS[status];
}
