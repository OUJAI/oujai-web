import { BedDTO, Department } from '../../types/oujai';
import { getBedStatusColor } from '../../components/BedStatusBadge';

export interface FloorMapViewProps {
  beds: BedDTO[];
  mode: '3D' | '2D';
  onSelectBed?: (bedId: number) => void;
}

/**
 * The approved physical schema has no surveyed map coordinates.
 * Until authoritative coordinates are supplied, this component renders a
 * department/room-grouped bed board rather than inventing a physical floorplan.
 *
 * The legacy export name is retained temporarily to avoid breaking existing imports.
 */
export function FloorMap2DFallback({ beds, onSelectBed }: FloorMapViewProps) {
  const departments: Department[] = ['ER', 'ICU', 'GW'];

  return (
    <section aria-label="OUJAI department bed board">
      {departments.map((department) => {
        const departmentBeds = beds.filter((bed) => bed.department_code === department);
        if (departmentBeds.length === 0) return null;

        return (
          <section key={department} aria-labelledby={`department-${department}`}>
            <h3 id={`department-${department}`}>{department}</h3>
            <div role="group" aria-label={`${department} beds`}>
              {departmentBeds.map((bed) => (
                <button
                  key={bed.bed_id}
                  type="button"
                  onClick={() => onSelectBed?.(bed.bed_id)}
                  aria-label={`${bed.bed_code}, ${bed.status}, room ${bed.room_number}`}
                  style={{
                    borderColor: getBedStatusColor(bed.status),
                    borderWidth: 2,
                    borderStyle: 'solid',
                  }}
                >
                  <strong>{bed.bed_code}</strong>
                  <span>{bed.status}</span>
                  <small>{bed.room_number}</small>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}
