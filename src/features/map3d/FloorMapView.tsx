import { BedDTO } from '../../types/oujai';
import { OPERATIONAL_STATE_COLORS, hasSensorDiscrepancy } from '../../components/BedStatusBadge';

export interface FloorMapViewProps {
  beds: BedDTO[];
  mode: '3D' | '2D';
  onSelectBed?: (bedId: string) => void;
}

/**
 * Provides both the interactive 3D Three.js / R3F spatial floor map and an accessible 2D SVG fallback
 * for the 30-bed OUJAI hospital floor (ER=10, ICU=8, GW=12).
 */
export function FloorMap2DFallback({ beds, onSelectBed }: FloorMapViewProps) {
  return (
    <svg viewBox="0 0 500 320" role="img" aria-label="OUJAI 30-Bed 2D Floor Map Fallback">
      {beds.map((bed) => {
        const fill = OPERATIONAL_STATE_COLORS[bed.operational_state];
        const discrepancy = hasSensorDiscrepancy(bed);
        return (
          <g
            key={bed.bed_id}
            transform={`translate(${bed.pos_x * 10}, ${bed.pos_z * 8})`}
            onClick={() => onSelectBed?.(bed.bed_id)}
          >
            <rect
              width="36"
              height="22"
              rx="4"
              fill={fill}
              stroke={discrepancy ? '#FACC15' : '#1E293B'}
              strokeWidth={discrepancy ? 3 : 1}
            />
            <text x="18" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="9">
              {bed.bed_id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
