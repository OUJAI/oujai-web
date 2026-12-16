import { describe, expect, it } from 'vitest';
import { getBedStatusColor } from '../src/components/BedStatusBadge';
import { computeHospitalFloorLayout } from '../src/features/map3d/hospitalLayout';
import { SYNTHETIC_SAMPLE_BEDS } from '../src/features/map3d/syntheticSampleBeds';
import { BedDTO } from '../src/types/oujai';

describe('3D hospital floor layout calculation', () => {
  it('lays out all 30 MVP-1 synthetic beds into non-overlapping room blocks and placements', () => {
    const layout = computeHospitalFloorLayout(SYNTHETIC_SAMPLE_BEDS, 0);

    expect(layout.departments).toHaveLength(3);
    expect(layout.beds).toHaveLength(30);
    expect(layout.rooms.length).toBeGreaterThan(0);

    // Every bed placement must have a unique (x, z) coordinate
    const coords = new Set(layout.beds.map((b) => `${b.x},${b.z}`));
    expect(coords.size).toBe(30);

    // Every placement color must match the authoritative bed status color map
    for (const placement of layout.beds) {
      expect(placement.color).toBe(getBedStatusColor(placement.bed.status));
    }
  });

  it('adapts dynamically to department-scoped subsets and expanded 60-bed inventories', () => {
    const icuOnly = SYNTHETIC_SAMPLE_BEDS.filter((b) => b.department_code === 'ICU');
    const icuLayout = computeHospitalFloorLayout(icuOnly, 0);
    expect(icuLayout.departments).toHaveLength(1);
    expect(icuLayout.departments[0].department).toBe('ICU');
    expect(icuLayout.beds).toHaveLength(8);

    const expanded60: BedDTO[] = [
      ...SYNTHETIC_SAMPLE_BEDS,
      ...SYNTHETIC_SAMPLE_BEDS.map((b) => ({
        ...b,
        bed_id: b.bed_id + 100,
        bed_code: `${b.bed_code}-B`,
        room_number: `${b.room_number}-B`,
      })),
    ];
    const expandedLayout = computeHospitalFloorLayout(expanded60, 0);
    expect(expandedLayout.beds).toHaveLength(60);
    const expandedCoords = new Set(expandedLayout.beds.map((b) => `${b.x},${b.z}`));
    expect(expandedCoords.size).toBe(60);
  });

  it('handles an empty bed array gracefully', () => {
    const layout = computeHospitalFloorLayout([], 0);
    expect(layout.departments).toHaveLength(0);
    expect(layout.rooms).toHaveLength(0);
    expect(layout.beds).toHaveLength(0);
    expect(layout.floorBounds.width).toBeGreaterThan(0);
  });
});
