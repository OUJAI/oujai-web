import { BedStatus } from '../types/oujai';

export const BED_STATUS_COLORS: Record<BedStatus, string> = {
  Available: '#15803D',
  Reserved: '#1D4ED8',
  Occupied: '#B91C1C',
  Unavailable: '#64748B',
  CLEANING: '#B45309',
  MAINTENANCE: '#475569',
};

export function getBedStatusColor(status: BedStatus): string {
  return BED_STATUS_COLORS[status];
}
