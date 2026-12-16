import { describe, it, expect } from 'vitest';
import { BED_STATUS_COLORS, getBedStatusColor } from '../src/components/BedStatusBadge';
import { BedDTO, BedStatus } from '../src/types/oujai';

describe('Approved bed API contract', () => {
  it('uses integer physical IDs and a separate display code', () => {
    const bed: BedDTO = {
      bed_id: 17,
      bed_code: 'ICU-01',
      department_code: 'ICU',
      status: 'Available',
      room_number: 'SYN-ICU-01',
      floor: 0,
    };

    expect(typeof bed.bed_id).toBe('number');
    expect(bed.bed_code).toBe('ICU-01');
    expect(bed.department_code).toBe('ICU');
    expect('sensor_state' in bed).toBe(false);
    expect('active_episode_id' in bed).toBe(false);
    expect('pos_x' in bed).toBe(false);
    expect('pos_z' in bed).toBe(false);
  });

  it('maps every approved status to a display color', () => {
    const statuses: BedStatus[] = [
      'Available',
      'Reserved',
      'Occupied',
      'Unavailable',
      'CLEANING',
      'MAINTENANCE',
    ];

    expect(Object.keys(BED_STATUS_COLORS)).toHaveLength(6);
    for (const status of statuses) {
      expect(getBedStatusColor(status)).toBeTruthy();
    }
  });
});
