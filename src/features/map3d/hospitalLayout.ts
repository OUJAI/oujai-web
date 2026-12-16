import { getBedStatusColor } from '../../components/BedStatusBadge';
import { BedDTO, Department } from '../../types/oujai';

export interface BedPlacement {
  bed: BedDTO;
  /** World-space X coordinate of bed center. */
  x: number;
  /** World-space Y elevation of floor surface beneath bed. */
  y: number;
  /** World-space Z coordinate of bed center. */
  z: number;
  /** Y-axis rotation in radians so headboards face the outer room wall. */
  rotationY: number;
  /** Hex color derived from the authoritative BedStatus mapping. */
  color: string;
}

export interface RoomBlockLayout {
  roomNumber: string;
  department: Department;
  floor: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number;
  beds: BedPlacement[];
}

export interface DepartmentBlockLayout {
  department: Department;
  label: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  accentColor: string;
  bedCount: number;
}

export interface HallwayLayout {
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface HospitalFloorLayout {
  floor: number;
  floorBounds: {
    width: number;
    depth: number;
    centerX: number;
    centerZ: number;
  };
  hallway: HallwayLayout;
  departments: DepartmentBlockLayout[];
  rooms: RoomBlockLayout[];
  beds: BedPlacement[];
}

const DEPARTMENT_LABELS: Record<Department, string> = {
  ER: 'Emergency (ER)',
  ICU: 'Intensive Care (ICU)',
  GW: 'General Ward (GW)',
};

const DEPARTMENT_ACCENTS: Record<Department, string> = {
  ER: '#0D6E6E',
  ICU: '#005454',
  GW: '#334155',
};

const ROOM_WALL_HEIGHT = 1.15;
const ROOM_GAP = 0.6;
const DEPT_GAP = 1.8;
const CORRIDOR_DEPTH = 3.4;
const WING_PADDING = 0.9;
const BED_SLOT_WIDTH = 2.1;
const BED_SLOT_DEPTH = 2.9;
const ROOM_PADDING_X = 0.8;
const ROOM_PADDING_Z = 0.9;

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

interface BuiltRoomSpec {
  roomNumber: string;
  department: Department;
  floor: number;
  width: number;
  depth: number;
  cols: number;
  rows: number;
  beds: BedDTO[];
}

function buildRoomSpec(
  roomNumber: string,
  department: Department,
  floor: number,
  beds: BedDTO[],
): BuiltRoomSpec {
  const sortedBeds = [...beds].sort((a, b) => naturalCompare(a.bed_code, b.bed_code));
  const count = sortedBeds.length;
  const cols = count <= 1 ? 1 : count <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(count / cols));

  const width = cols * BED_SLOT_WIDTH + ROOM_PADDING_X * 2;
  const depth = rows * BED_SLOT_DEPTH + ROOM_PADDING_Z * 2;

  return {
    roomNumber,
    department,
    floor,
    width,
    depth,
    cols,
    rows,
    beds: sortedBeds,
  };
}

function layoutDepartmentRooms(
  department: Department,
  deptBeds: BedDTO[],
  wingSide: 'north' | 'south',
  startX: number,
  corridorEdgeZ: number,
): {
  deptBlock: DepartmentBlockLayout;
  rooms: RoomBlockLayout[];
  beds: BedPlacement[];
} {
  const roomMap = new Map<string, BedDTO[]>();
  for (const bed of deptBeds) {
    const key = bed.room_number || bed.bed_code;
    const list = roomMap.get(key) ?? [];
    list.push(bed);
    roomMap.set(key, list);
  }

  const roomSpecs = Array.from(roomMap.entries())
    .sort(([a], [b]) => naturalCompare(a, b))
    .map(([roomNumber, roomBeds]) =>
      buildRoomSpec(roomNumber, department, roomBeds[0]?.floor ?? 0, roomBeds),
    );

  // Wrap rooms into rows of up to 4 rooms so wide departments (e.g. 60-bed expansion) stay compact.
  const maxRoomsPerRow = 4;
  const rows: BuiltRoomSpec[][] = [];
  for (let i = 0; i < roomSpecs.length; i += maxRoomsPerRow) {
    rows.push(roomSpecs.slice(i, i + maxRoomsPerRow));
  }

  const rowWidths = rows.map(
    (row) => row.reduce((sum, r) => sum + r.width, 0) + Math.max(0, row.length - 1) * ROOM_GAP,
  );
  const contentWidth = Math.max(4.0, ...rowWidths);
  const rowDepths = rows.map((row) => Math.max(...row.map((r) => r.depth)));
  const contentDepth =
    rowDepths.reduce((sum, d) => sum + d, 0) + Math.max(0, rows.length - 1) * ROOM_GAP;

  const deptWidth = contentWidth + WING_PADDING * 2;
  const deptDepth = contentDepth + WING_PADDING * 2;
  const deptCenterX = startX + deptWidth / 2;
  const deptCenterZ =
    wingSide === 'north'
      ? corridorEdgeZ - deptDepth / 2
      : corridorEdgeZ + deptDepth / 2;

  const rooms: RoomBlockLayout[] = [];
  const placements: BedPlacement[] = [];

  let currentRowOffsetZ =
    wingSide === 'north'
      ? corridorEdgeZ - WING_PADDING
      : corridorEdgeZ + WING_PADDING;

  rows.forEach((row, rowIndex) => {
    const rowDepth = rowDepths[rowIndex];
    const rowCenterZ =
      wingSide === 'north'
        ? currentRowOffsetZ - rowDepth / 2
        : currentRowOffsetZ + rowDepth / 2;

    let cursorX = startX + WING_PADDING;
    for (const spec of row) {
      const roomCenterX = cursorX + spec.width / 2;
      const roomBeds: BedPlacement[] = [];

      spec.beds.forEach((bed, index) => {
        const col = index % spec.cols;
        const rowInRoom = Math.floor(index / spec.cols);
        const bedX =
          roomCenterX - ((spec.cols - 1) * BED_SLOT_WIDTH) / 2 + col * BED_SLOT_WIDTH;
        const bedZ =
          rowCenterZ - ((spec.rows - 1) * BED_SLOT_DEPTH) / 2 + rowInRoom * BED_SLOT_DEPTH;

        const placement: BedPlacement = {
          bed,
          x: Number(bedX.toFixed(3)),
          y: 0,
          z: Number(bedZ.toFixed(3)),
          rotationY: wingSide === 'north' ? 0 : Math.PI,
          color: getBedStatusColor(bed.status),
        };
        roomBeds.push(placement);
        placements.push(placement);
      });

      rooms.push({
        roomNumber: spec.roomNumber,
        department,
        floor: spec.floor,
        x: Number(roomCenterX.toFixed(3)),
        z: Number(rowCenterZ.toFixed(3)),
        width: spec.width,
        depth: spec.depth,
        wallHeight: ROOM_WALL_HEIGHT,
        beds: roomBeds,
      });

      cursorX += spec.width + ROOM_GAP;
    }

    currentRowOffsetZ =
      wingSide === 'north'
        ? currentRowOffsetZ - rowDepth - ROOM_GAP
        : currentRowOffsetZ + rowDepth + ROOM_GAP;
  });

  return {
    deptBlock: {
      department,
      label: DEPARTMENT_LABELS[department] ?? department,
      x: Number(deptCenterX.toFixed(3)),
      z: Number(deptCenterZ.toFixed(3)),
      width: Number(deptWidth.toFixed(3)),
      depth: Number(deptDepth.toFixed(3)),
      accentColor: DEPARTMENT_ACCENTS[department] ?? '#334155',
      bedCount: deptBeds.length,
    },
    rooms,
    beds: placements,
  };
}

/**
 * Computes deterministic 3D room blocks and bed mesh coordinates for any
 * data-driven BedDTO array (supports 30-bed MVP-1, 60-bed expansion, or
 * department-scoped views without hardcoded bed counts).
 */
export function computeHospitalFloorLayout(
  beds: BedDTO[],
  targetFloor = 0,
): HospitalFloorLayout {
  const floorBeds = beds.filter((b) => (b.floor ?? 0) === targetFloor);

  if (floorBeds.length === 0) {
    return {
      floor: targetFloor,
      floorBounds: { width: 18, depth: 12, centerX: 0, centerZ: 0 },
      hallway: { x: 0, z: 0, width: 16, depth: CORRIDOR_DEPTH },
      departments: [],
      rooms: [],
      beds: [],
    };
  }

  const byDept = new Map<Department, BedDTO[]>();
  for (const bed of floorBeds) {
    const list = byDept.get(bed.department_code) ?? [];
    list.push(bed);
    byDept.set(bed.department_code, list);
  }

  const northDepts: Department[] = (['ER', 'ICU'] as Department[]).filter((d) =>
    byDept.has(d),
  );
  const southDepts: Department[] = (['GW'] as Department[]).filter((d) =>
    byDept.has(d),
  );

  type DepartmentWingResult = ReturnType<typeof layoutDepartmentRooms>;

  // Measure wings independently first, then center both wings around X = 0.
  const northPrelim: DepartmentWingResult[] = [];
  let northCursorX = 0;
  for (const dept of northDepts) {
    const res = layoutDepartmentRooms(
      dept,
      byDept.get(dept) ?? [],
      'north',
      northCursorX,
      -CORRIDOR_DEPTH / 2,
    );
    northPrelim.push(res);
    northCursorX += res.deptBlock.width + DEPT_GAP;
  }
  const northTotalWidth = Math.max(0, northCursorX - DEPT_GAP);

  const southPrelim: DepartmentWingResult[] = [];
  let southCursorX = 0;
  for (const dept of southDepts) {
    const res = layoutDepartmentRooms(
      dept,
      byDept.get(dept) ?? [],
      'south',
      southCursorX,
      CORRIDOR_DEPTH / 2,
    );
    southPrelim.push(res);
    southCursorX += res.deptBlock.width + DEPT_GAP;
  }
  const southTotalWidth = Math.max(0, southCursorX - DEPT_GAP);

  const departments: DepartmentBlockLayout[] = [];
  const rooms: RoomBlockLayout[] = [];
  const placements: BedPlacement[] = [];

  const shiftWing = (
    wing: typeof northPrelim,
    totalWidth: number,
  ) => {
    const offsetX = -totalWidth / 2;
    for (const part of wing) {
      departments.push({
        ...part.deptBlock,
        x: Number((part.deptBlock.x + offsetX).toFixed(3)),
      });
      for (const room of part.rooms) {
        const shiftedBeds = room.beds.map((bp) => ({
          ...bp,
          x: Number((bp.x + offsetX).toFixed(3)),
        }));
        rooms.push({
          ...room,
          x: Number((room.x + offsetX).toFixed(3)),
          beds: shiftedBeds,
        });
        placements.push(...shiftedBeds);
      }
    }
  };

  shiftWing(northPrelim, northTotalWidth);
  shiftWing(southPrelim, southTotalWidth);

  const minX = Math.min(...departments.map((d) => d.x - d.width / 2), -8);
  const maxX = Math.max(...departments.map((d) => d.x + d.width / 2), 8);
  const minZ = Math.min(...departments.map((d) => d.z - d.depth / 2), -CORRIDOR_DEPTH / 2 - 2);
  const maxZ = Math.max(...departments.map((d) => d.z + d.depth / 2), CORRIDOR_DEPTH / 2 + 2);

  const slabMargin = 2.4;
  const floorWidth = Number((maxX - minX + slabMargin * 2).toFixed(2));
  const floorDepth = Number((maxZ - minZ + slabMargin * 2).toFixed(2));
  const centerX = Number(((minX + maxX) / 2).toFixed(2));
  const centerZ = Number(((minZ + maxZ) / 2).toFixed(2));

  return {
    floor: targetFloor,
    floorBounds: {
      width: floorWidth,
      depth: floorDepth,
      centerX,
      centerZ,
    },
    hallway: {
      x: centerX,
      z: 0,
      width: Number((maxX - minX + 1.0).toFixed(2)),
      depth: CORRIDOR_DEPTH,
    },
    departments,
    rooms,
    beds: placements,
  };
}
