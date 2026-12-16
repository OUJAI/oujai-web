import { BedDTO, BedStatus } from '../../types/oujai';

const ER_STATUSES: BedStatus[] = [
  'Occupied',
  'Occupied',
  'Available',
  'CLEANING',
  'Occupied',
  'Reserved',
  'Occupied',
  'Available',
  'Occupied',
  'MAINTENANCE',
];

const ICU_STATUSES: BedStatus[] = [
  'Occupied',
  'Occupied',
  'Reserved',
  'Occupied',
  'CLEANING',
  'Available',
  'Occupied',
  'Occupied',
];

const GW_STATUSES: BedStatus[] = [
  'Occupied',
  'Available',
  'Occupied',
  'CLEANING',
  'Available',
  'Reserved',
  'Occupied',
  'Occupied',
  'Available',
  'MAINTENANCE',
  'Occupied',
  'Available',
];

/**
 * Synthetic 30-bed MVP-1 sample (ER=10, ICU=8, GW=12) strictly for offline
 * local 3D/2D UI preview when the backend service is not running.
 */
export const SYNTHETIC_SAMPLE_BEDS: BedDTO[] = [
  ...ER_STATUSES.map((status, idx) => ({
    bed_id: idx + 1,
    bed_code: `ER-${String(idx + 1).padStart(2, '0')}`,
    department_code: 'ER' as const,
    status,
    room_number: `SYN-ER-R${Math.floor(idx / 2) + 1}`,
    floor: 0,
  })),
  ...ICU_STATUSES.map((status, idx) => ({
    bed_id: 11 + idx,
    bed_code: `ICU-${String(idx + 1).padStart(2, '0')}`,
    department_code: 'ICU' as const,
    status,
    room_number: `SYN-ICU-R${idx + 1}`,
    floor: 0,
  })),
  ...GW_STATUSES.map((status, idx) => ({
    bed_id: 19 + idx,
    bed_code: `GW-${String(idx + 1).padStart(2, '0')}`,
    department_code: 'GW' as const,
    status,
    room_number: `SYN-GW-R${Math.floor(idx / 3) + 1}`,
    floor: 0,
  })),
];
