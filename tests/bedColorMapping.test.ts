import { describe, it, expect } from 'vitest';
import { hasSensorDiscrepancy } from '../src/components/BedStatusBadge';
import { BedDTO } from '../src/types/oujai';

describe('Bed sensor vs operational discrepancy detection', () => {
  it('flags discrepancy when CLEANING bed reports OCCUPIED_SIGNAL', () => {
    const bed: BedDTO = {
      bed_id: 'ICU-02',
      department: 'ICU',
      operational_state: 'CLEANING',
      sensor_state: 'OCCUPIED_SIGNAL',
      pos_x: 24,
      pos_z: 2,
    };
    expect(hasSensorDiscrepancy(bed)).toBe(true);
  });
});
