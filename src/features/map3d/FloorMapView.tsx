import { Component, lazy, ReactNode, Suspense, useEffect, useState } from 'react';
import { BedDTO, BedStatus, Department } from '../../types/oujai';
import { BED_STATUS_COLORS, getBedStatusColor } from '../../components/BedStatusBadge';

const HospitalScene3D = lazy(() =>
  import('./HospitalScene3D').then((module) => ({ default: module.HospitalScene3D })),
);

export interface FloorMapViewProps {
  beds: BedDTO[];
  mode: '3D' | '2D';
  selectedBedId?: number | null;
  onSelectBed?: (bedId: number) => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class Scene3DErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function BedStatusLegend() {
  const entries = Object.entries(BED_STATUS_COLORS) as Array<[BedStatus, string]>;
  return (
    <ul className="map-legend" aria-label="Bed status legend">
      {entries.map(([status, color]) => (
        <li key={status} className="map-legend-item">
          <span className="map-legend-swatch" style={{ backgroundColor: color }} aria-hidden="true" />
          <span>{status}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The approved physical schema has no surveyed map coordinates.
 * Until authoritative coordinates are supplied, this component renders a
 * department/room-grouped bed board rather than inventing a physical floorplan.
 *
 * The legacy export name is retained temporarily to avoid breaking existing imports.
 */
export function FloorMap2DFallback({ beds, selectedBedId, onSelectBed }: FloorMapViewProps) {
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
              {departmentBeds.map((bed) => {
                const isSelected = selectedBedId != null && bed.bed_id === selectedBedId;
                return (
                  <button
                    key={bed.bed_id}
                    type="button"
                    onClick={() => onSelectBed?.(bed.bed_id)}
                    aria-pressed={isSelected}
                    aria-label={`${bed.bed_code}, ${bed.status}, room ${bed.room_number}`}
                    style={{
                      borderColor: getBedStatusColor(bed.status),
                      borderWidth: isSelected ? 3 : 2,
                      borderStyle: 'solid',
                    }}
                  >
                    <strong>{bed.bed_code}</strong>
                    <span>{bed.status}</span>
                    <small>{bed.room_number}</small>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </section>
  );
}

/**
 * Renders the interactive 3D hospital room blocks and instanced bed meshes when
 * `mode === '3D'` and WebGL is available, falling back cleanly to the 2D view.
 */
export function FloorMapView({
  beds,
  mode,
  selectedBedId = null,
  onSelectBed,
}: FloorMapViewProps) {
  const [webglAvailable, setWebglAvailable] = useState(true);

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport());
  }, []);

  const fallback2D = (
    <>
      {mode === '3D' && !webglAvailable && (
        <p className="map-fallback-notice" role="status">
          WebGL is unavailable in this environment; showing the accessible 2D floor board fallback.
        </p>
      )}
      <FloorMap2DFallback
        beds={beds}
        mode="2D"
        selectedBedId={selectedBedId}
        onSelectBed={onSelectBed}
      />
    </>
  );

  return (
    <div className="map-view-container">
      <BedStatusLegend />
      {mode === '3D' && webglAvailable ? (
        <Scene3DErrorBoundary
          fallback={
            <>
              <p className="map-fallback-notice" role="status">
                3D renderer encountered an error; displaying the 2D bed board fallback.
              </p>
              <FloorMap2DFallback
                beds={beds}
                mode="2D"
                selectedBedId={selectedBedId}
                onSelectBed={onSelectBed}
              />
            </>
          }
        >
          <Suspense fallback={<div className="map3d-loading">Loading 3D Hospital Twin…</div>}>
            <HospitalScene3D beds={beds} selectedBedId={selectedBedId} onSelectBed={onSelectBed} />
          </Suspense>
        </Scene3DErrorBoundary>
      ) : (
        fallback2D
      )}
    </div>
  );
}
