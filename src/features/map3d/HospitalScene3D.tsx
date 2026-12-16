import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { Edges, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { BedDTO } from '../../types/oujai';
import {
  BedPlacement,
  computeHospitalFloorLayout,
  DepartmentBlockLayout,
  RoomBlockLayout,
} from './hospitalLayout';

export interface HospitalScene3DProps {
  beds: BedDTO[];
  floor?: number;
  selectedBedId?: number | null;
  onSelectBed?: (bedId: number) => void;
}

const WALL_THICKNESS = 0.09;
const DOORWAY_GAP = 1.15;

function applyBedLocalOffset(
  placement: BedPlacement,
  localZ: number,
  worldY: number,
  dummy: THREE.Object3D,
  scale = 1,
) {
  const sin = Math.sin(placement.rotationY);
  const cos = Math.cos(placement.rotationY);
  dummy.position.set(
    placement.x + localZ * sin,
    worldY,
    placement.z + localZ * cos,
  );
  dummy.rotation.set(0, placement.rotationY, 0);
  dummy.scale.setScalar(scale);
  dummy.updateMatrix();
}

function RoomBlock({ room }: { room: RoomBlockLayout }) {
  const isNorthWing = room.z < 0;
  const halfW = room.width / 2;
  const halfD = room.depth / 2;
  const wallH = room.wallHeight;
  const sideSegmentW = Math.max(0.25, (room.width - DOORWAY_GAP) / 2);

  const outerWallZ = isNorthWing ? -halfD + WALL_THICKNESS / 2 : halfD - WALL_THICKNESS / 2;
  const doorWallZ = isNorthWing ? halfD - WALL_THICKNESS / 2 : -halfD + WALL_THICKNESS / 2;

  return (
    <group position={[room.x, 0, room.z]}>
      {/* Room floor pad */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[room.width, 0.04, room.depth]} />
        <meshStandardMaterial color="#ffffff" roughness={0.85} metalness={0.04} />
        <Edges color="#94a3b8" />
      </mesh>

      {/* Outer back wall */}
      <mesh position={[0, wallH / 2 + 0.04, outerWallZ]} castShadow receiveShadow>
        <boxGeometry args={[room.width, wallH, WALL_THICKNESS]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        <Edges color="#94a3b8" />
      </mesh>

      {/* Left & Right side walls */}
      <mesh position={[-halfW + WALL_THICKNESS / 2, wallH / 2 + 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_THICKNESS, wallH, room.depth]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        <Edges color="#94a3b8" />
      </mesh>
      <mesh position={[halfW - WALL_THICKNESS / 2, wallH / 2 + 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_THICKNESS, wallH, room.depth]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        <Edges color="#94a3b8" />
      </mesh>

      {/* Corridor-facing walls with open doorway */}
      <mesh
        position={[-halfW + sideSegmentW / 2, wallH / 2 + 0.04, doorWallZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[sideSegmentW, wallH, WALL_THICKNESS]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        <Edges color="#94a3b8" />
      </mesh>
      <mesh
        position={[halfW - sideSegmentW / 2, wallH / 2 + 0.04, doorWallZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[sideSegmentW, wallH, WALL_THICKNESS]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        <Edges color="#94a3b8" />
      </mesh>

      {/* Room code signage */}
      <Html
        position={[0, wallH + 0.28, outerWallZ]}
        center
        distanceFactor={24}
        style={{ pointerEvents: 'none' }}
      >
        <div className="map3d-room-label">{room.roomNumber}</div>
      </Html>
    </group>
  );
}

function DepartmentZone({ zone }: { zone: DepartmentBlockLayout }) {
  const isNorth = zone.z < 0;
  const labelZ = isNorth ? zone.z - zone.depth / 2 - 0.7 : zone.z + zone.depth / 2 + 0.7;

  return (
    <group>
      <mesh position={[zone.x, 0.006, zone.z]} receiveShadow>
        <boxGeometry args={[zone.width, 0.012, zone.depth]} />
        <meshStandardMaterial color={zone.accentColor} transparent opacity={0.14} roughness={0.9} />
        <Edges color={zone.accentColor} />
      </mesh>
      <Html
        position={[zone.x, 0.35, labelZ]}
        center
        distanceFactor={28}
        style={{ pointerEvents: 'none' }}
      >
        <div className="map3d-dept-label" style={{ borderColor: zone.accentColor }}>
          <span>{zone.label}</span>
          <small>{zone.bedCount} beds</small>
        </div>
      </Html>
    </group>
  );
}

interface InstancedBedMeshesProps {
  placements: BedPlacement[];
  selectedBedId?: number | null;
  hoveredBedId?: number | null;
  onHoverBed?: (bedId: number | null) => void;
  onSelectBed?: (bedId: number) => void;
}

function InstancedBedMeshes({
  placements,
  selectedBedId,
  hoveredBedId,
  onHoverBed,
  onSelectBed,
}: InstancedBedMeshesProps) {
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const headboardRef = useRef<THREE.InstancedMesh>(null);
  const footboardRef = useRef<THREE.InstancedMesh>(null);
  const mattressRef = useRef<THREE.InstancedMesh>(null);
  const pillowRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);

  const count = placements.length;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const frameMesh = frameRef.current;
    const headboardMesh = headboardRef.current;
    const footboardMesh = footboardRef.current;
    const mattressMesh = mattressRef.current;
    const pillowMesh = pillowRef.current;
    const beaconMesh = beaconRef.current;

    if (
      !frameMesh ||
      !headboardMesh ||
      !footboardMesh ||
      !mattressMesh ||
      !pillowMesh ||
      !beaconMesh ||
      count === 0
    ) {
      return;
    }

    placements.forEach((p, idx) => {
      const isHighlighted =
        (selectedBedId != null && p.bed.bed_id === selectedBedId) ||
        (hoveredBedId != null && p.bed.bed_id === hoveredBedId);
      const scale = isHighlighted ? 1.06 : 1;

      applyBedLocalOffset(p, 0, p.y + 0.12, dummy, scale);
      frameMesh.setMatrixAt(idx, dummy.matrix);

      applyBedLocalOffset(p, -0.96, p.y + 0.29, dummy, scale);
      headboardMesh.setMatrixAt(idx, dummy.matrix);

      applyBedLocalOffset(p, 0.96, p.y + 0.22, dummy, scale);
      footboardMesh.setMatrixAt(idx, dummy.matrix);

      applyBedLocalOffset(p, 0, p.y + 0.29, dummy, scale);
      mattressMesh.setMatrixAt(idx, dummy.matrix);
      tempColor.set(p.color);
      mattressMesh.setColorAt(idx, tempColor);

      applyBedLocalOffset(p, -0.64, p.y + 0.43, dummy, scale);
      pillowMesh.setMatrixAt(idx, dummy.matrix);

      applyBedLocalOffset(p, 0.96, p.y + 0.4, dummy, scale);
      beaconMesh.setMatrixAt(idx, dummy.matrix);
      beaconMesh.setColorAt(idx, tempColor);
    });

    [frameMesh, headboardMesh, footboardMesh, mattressMesh, pillowMesh, beaconMesh].forEach(
      (mesh) => {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      },
    );
    if (mattressMesh.instanceColor) mattressMesh.instanceColor.needsUpdate = true;
    if (beaconMesh.instanceColor) beaconMesh.instanceColor.needsUpdate = true;
  }, [placements, count, selectedBedId, hoveredBedId, dummy, tempColor]);

  if (count === 0) return null;

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.instanceId === undefined) return;
    const hit = placements[event.instanceId];
    if (hit) onSelectBed?.(hit.bed.bed_id);
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (event.instanceId === undefined) return;
    const hit = placements[event.instanceId];
    if (hit) {
      document.body.style.cursor = 'pointer';
      onHoverBed?.(hit.bed.bed_id);
    }
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
    onHoverBed?.(null);
  };

  return (
    <group>
      {/* Bed chassis */}
      <instancedMesh
        ref={frameRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[1.12, 0.16, 1.96]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.35} />
      </instancedMesh>

      {/* Headboard */}
      <instancedMesh
        ref={headboardRef}
        args={[undefined, undefined, count]}
        castShadow
        onClick={handleClick}
      >
        <boxGeometry args={[1.14, 0.42, 0.08]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.2} />
      </instancedMesh>

      {/* Footboard */}
      <instancedMesh
        ref={footboardRef}
        args={[undefined, undefined, count]}
        castShadow
        onClick={handleClick}
      >
        <boxGeometry args={[1.14, 0.28, 0.07]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.2} />
      </instancedMesh>

      {/* Status-colored mattress (white base material preserves instanceColor) */}
      <instancedMesh
        ref={mattressRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[1.0, 0.18, 1.84]} />
        <meshStandardMaterial color="#ffffff" roughness={0.42} metalness={0.04} />
      </instancedMesh>

      {/* Pillow */}
      <instancedMesh
        ref={pillowRef}
        args={[undefined, undefined, count]}
        castShadow
        onClick={handleClick}
      >
        <boxGeometry args={[0.72, 0.1, 0.36]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </instancedMesh>

      {/* Footboard status beacon bar */}
      <instancedMesh
        ref={beaconRef}
        args={[undefined, undefined, count]}
        onClick={handleClick}
      >
        <boxGeometry args={[0.56, 0.06, 0.08]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

export function HospitalScene3D({
  beds,
  floor = 0,
  selectedBedId = null,
  onSelectBed,
}: HospitalScene3DProps) {
  const [hoveredBedId, setHoveredBedId] = useState<number | null>(null);
  const layout = useMemo(() => computeHospitalFloorLayout(beds, floor), [beds, floor]);

  const activeCalloutBed = useMemo(() => {
    const targetId = hoveredBedId ?? selectedBedId;
    if (targetId == null) return null;
    return layout.beds.find((b) => b.bed.bed_id === targetId) ?? null;
  }, [layout.beds, hoveredBedId, selectedBedId]);

  const selectedPlacement = useMemo(
    () => layout.beds.find((b) => b.bed.bed_id === selectedBedId) ?? null,
    [layout.beds, selectedBedId],
  );

  return (
    <div className="map3d-canvas-wrap" aria-label="OUJAI 3D Hospital Floor Map">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [layout.floorBounds.centerX, 20, layout.floorBounds.centerZ + 22],
          fov: 44,
          near: 0.1,
          far: 200,
        }}
      >
        <color attach="background" args={['#eaf1f1']} />

        {/* Architectural studio lighting */}
        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#ffffff', '#94a3b8', 0.6]} />
        <directionalLight
          position={[18, 28, 18]}
          intensity={1.15}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={90}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
        />
        <directionalLight position={[-16, 14, -14]} intensity={0.35} />

        {/* Subtle reference grid beneath floor slab */}
        <gridHelper
          args={[
            Math.max(layout.floorBounds.width, layout.floorBounds.depth) + 12,
            24,
            '#cbd5e1',
            '#dbe4e4',
          ]}
          position={[layout.floorBounds.centerX, -0.17, layout.floorBounds.centerZ]}
        />

        {/* Primary floor slab */}
        <mesh
          position={[layout.floorBounds.centerX, -0.08, layout.floorBounds.centerZ]}
          receiveShadow
        >
          <boxGeometry args={[layout.floorBounds.width, 0.16, layout.floorBounds.depth]} />
          <meshStandardMaterial color="#f7faf9" roughness={0.9} />
          <Edges color="#64748b" />
        </mesh>

        {/* Central hospital corridor & teal guide strip */}
        <mesh position={[layout.hallway.x, 0.008, layout.hallway.z]} receiveShadow>
          <boxGeometry args={[layout.hallway.width, 0.016, layout.hallway.depth]} />
          <meshStandardMaterial color="#dbe4e4" roughness={0.85} />
        </mesh>
        <mesh position={[layout.hallway.x, 0.017, layout.hallway.z]} receiveShadow>
          <boxGeometry args={[layout.hallway.width - 1.2, 0.004, 0.14]} />
          <meshStandardMaterial color="#0d6e6e" roughness={0.5} />
        </mesh>

        {/* Department zones */}
        {layout.departments.map((zone) => (
          <DepartmentZone key={zone.department} zone={zone} />
        ))}

        {/* Room architectural blocks */}
        {layout.rooms.map((room) => (
          <RoomBlock key={`${room.department}-${room.roomNumber}`} room={room} />
        ))}

        {/* Instanced hospital bed meshes */}
        <InstancedBedMeshes
          placements={layout.beds}
          selectedBedId={selectedBedId}
          hoveredBedId={hoveredBedId}
          onHoverBed={setHoveredBedId}
          onSelectBed={onSelectBed}
        />

        {/* Selected bed floor ring */}
        {selectedPlacement && (
          <mesh
            position={[selectedPlacement.x, 0.045, selectedPlacement.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[1.15, 1.32, 32]} />
            <meshBasicMaterial color="#005454" />
          </mesh>
        )}

        {/* Colorblind-safe non-clinical callout on hover or selection */}
        {activeCalloutBed && (
          <Html
            position={[activeCalloutBed.x, 1.28, activeCalloutBed.z]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div className="map3d-selected-badge">
              <span>{activeCalloutBed.bed.bed_code}</span>
              <span>· {activeCalloutBed.bed.status}</span>
              <span>· {activeCalloutBed.bed.room_number}</span>
            </div>
          </Html>
        )}

        <OrbitControls
          target={[layout.floorBounds.centerX, 0, layout.floorBounds.centerZ]}
          enableDamping
          dampingFactor={0.08}
          minDistance={8}
          maxDistance={65}
          maxPolarAngle={Math.PI / 2.15}
        />
      </Canvas>
    </div>
  );
}
