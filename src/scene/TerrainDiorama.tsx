import { MeshReflectorMaterial } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getLegoBrickGeometry,
  getLegoMaterial,
  LEGO_COLORS,
  LEGO_PLATE_H,
  LEGO_SEAM_GAP,
  LEGO_STUD_H,
  LEGO_STUD_PITCH,
  LEGO_STUD_R,
  normalizeForMerge,
} from './lego/legoKit';
import { getGroundHeight, ISLAND_RADIUS } from './terrainMath';

const PATH_CURVES = [
  [
    new THREE.Vector3(-6.4, 0, -2.1),
    new THREE.Vector3(-3.8, 0, -1.5),
    new THREE.Vector3(-1.95, 0, -1.1),
  ],
  [
    new THREE.Vector3(6.2, 0, -2.2),
    new THREE.Vector3(3.8, 0, -1.5),
    new THREE.Vector3(1.95, 0, -1.1),
  ],
  [
    new THREE.Vector3(-0.3, 0, 2.15),
    new THREE.Vector3(-1.2, 0, 4.8),
    new THREE.Vector3(-2.3, 0, 7.4),
  ],
  [
    new THREE.Vector3(-6.8, 0, -0.8),
    new THREE.Vector3(-7.1, 0, 3.3),
    new THREE.Vector3(-6.6, 0, 6.3),
    new THREE.Vector3(-5.5, 0, 6.6),
  ],
];

const CELL_PITCH = LEGO_STUD_PITCH * 2; // 0.64m = one 2x2 LEGO plate per terrain cell
const POND_CENTER_X = 5.6;
const POND_CENTER_Z = 5.4;
const POND_RADIUS = 3.35;

/**
 * Builds a 2x2 LEGO terrain plate with a deep skirt (so stepped plate terraces never show gaps)
 * and 4 crisp unstretched studs on top. Top surface sits at y = 0.
 */
function buildTerrainPlate2x2Geometry(withStuds: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const size = CELL_PITCH - LEGO_SEAM_GAP * 1.1;
  const skirtDepth = 1.6;

  // Top plate cap (visible stepped edge)
  const cap = new THREE.BoxGeometry(size, LEGO_PLATE_H, size);
  cap.translate(0, -LEGO_PLATE_H * 0.5, 0);
  parts.push(normalizeForMerge(cap));
  cap.dispose();

  // Slightly inset lower skirt to prevent cracks between stepped terraces
  const skirt = new THREE.BoxGeometry(size - 0.014, skirtDepth, size - 0.014);
  skirt.translate(0, -LEGO_PLATE_H - skirtDepth * 0.5 + 0.005, 0);
  parts.push(normalizeForMerge(skirt));
  skirt.dispose();

  if (withStuds) {
    const baseStud = new THREE.CylinderGeometry(LEGO_STUD_R * 0.96, LEGO_STUD_R, LEGO_STUD_H, 8);
    const normStud = normalizeForMerge(baseStud);
    baseStud.dispose();

    const off = LEGO_STUD_PITCH * 0.5;
    for (const sx of [-off, off]) {
      for (const sz of [-off, off]) {
        const s = normStud.clone();
        s.translate(sx, LEGO_STUD_H * 0.5 - 0.002, sz);
        parts.push(s);
      }
    }
    normStud.dispose();
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Quantizes terrain height to discrete LEGO plate increments so hills look like
 * authentic terraced LEGO Winter Village plates.
 */
function quantizePlateY(h: number): number {
  return Math.round(h / LEGO_PLATE_H) * LEGO_PLATE_H;
}

interface CellInstance {
  x: number;
  y: number;
  z: number;
  color: string;
}

export function TerrainDiorama({ mobileGpu = false }: { mobileGpu?: boolean }) {
  const snowPlateGeo = useMemo(() => buildTerrainPlate2x2Geometry(true), []);
  const flatTile2x2Geo = useMemo(() => getLegoBrickGeometry(2, 1, 2, false, 8), []);
  const studdedPlate2x2Geo = useMemo(() => getLegoBrickGeometry(2, 1, 2, true, 8), []);

  // Partition the circular island into LEGO 2x2 snow plates, plaza tiles, and pond ice tiles
  const { snowCells, plazaTiles, pondTiles, plinthStudPositions } = useMemo(() => {
    const snow: CellInstance[] = [];
    const plaza: CellInstance[] = [];
    const pond: CellInstance[] = [];

    const maxIdx = Math.ceil(ISLAND_RADIUS / CELL_PITCH);
    for (let ix = -maxIdx; ix <= maxIdx; ix++) {
      for (let iz = -maxIdx; iz <= maxIdx; iz++) {
        const x = ix * CELL_PITCH;
        const z = iz * CELL_PITCH;
        const r = Math.hypot(x, z);
        if (r > ISLAND_RADIUS - 0.12) continue;

        const pondDist = Math.hypot(x - POND_CENTER_X, z - POND_CENTER_Z);
        if (pondDist < POND_RADIUS - 0.18) {
          pond.push({
            x,
            y: -0.155,
            z,
            color: (ix + iz) % 2 === 0 ? '#79bfe8' : '#6cb3df',
          });
          continue;
        }

        const rawH = getGroundHeight(x, z);
        const qy = quantizePlateY(rawH);

        // Central plaza cobblestone ring rendered as smooth LEGO gray tiles (top flush at y = 0)
        if (r >= 1.55 && r <= 5.25) {
          const checker = ((ix * 3 + iz * 5) & 3) === 0;
          plaza.push({
            x,
            y: -LEGO_PLATE_H + 0.004,
            z,
            color: checker ? LEGO_COLORS.darkBluishGray : LEGO_COLORS.lightBluishGray,
          });
          continue;
        }

        // Subtle LEGO white vs icy-white plate variation on stepped hills
        // Offset slightly down so studs sit flush with getGroundHeight() and feet never sink
        const snowY = Math.floor((rawH + 0.025) / LEGO_PLATE_H) * LEGO_PLATE_H - 0.02;
        const snowCol =
          qy > 0.75
            ? LEGO_COLORS.white
            : (ix + iz) % 5 === 0
              ? LEGO_COLORS.snowTint
              : LEGO_COLORS.white;

        snow.push({ x, y: snowY, z, color: snowCol });
      }
    }

    // Ring of exposed black LEGO studs around the top lip of the display plinth
    const studCount = 96;
    const lipStuds: Array<[number, number, number]> = [];
    for (let i = 0; i < studCount; i++) {
      const a = (i / studCount) * Math.PI * 2;
      const rad = ISLAND_RADIUS + 0.34;
      lipStuds.push([Math.cos(a) * rad, -0.58, Math.sin(a) * rad]);
    }

    return { snowCells: snow, plazaTiles: plaza, pondTiles: pond, plinthStudPositions: lipStuds };
  }, []);

  const steppingTiles = useMemo(() => {
    const tiles: Array<{
      pos: [number, number, number];
      rotY: number;
      studded: boolean;
      color: string;
    }> = [];

    PATH_CURVES.forEach((pts, curveIdx) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const steps = Math.round(curve.getLength() * 1.45);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const p = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const jitter = (((i * 7 + curveIdx * 13) % 5) - 2) * 0.04;
        const x = p.x + jitter;
        const z = p.z - jitter * 0.7;
        const y = Math.floor((getGroundHeight(x, z) + 0.025) / LEGO_PLATE_H) * LEGO_PLATE_H - 0.015;
        tiles.push({
          pos: [x, y, z],
          rotY: Math.atan2(tangent.x, tangent.z),
          studded: i % 3 === 0,
          color:
            i % 4 === 0
              ? LEGO_COLORS.darkTan
              : i % 2 === 0
                ? LEGO_COLORS.lightBluishGray
                : '#b7bdc2',
        });
      }
    });

    return tiles;
  }, []);

  const snowInstRef = useRef<THREE.InstancedMesh>(null);
  const plazaInstRef = useRef<THREE.InstancedMesh>(null);
  const pondInstRef = useRef<THREE.InstancedMesh>(null);
  const plinthStudRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    if (snowInstRef.current) {
      snowCells.forEach((cell, i) => {
        dummy.position.set(cell.x, cell.y, cell.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        snowInstRef.current?.setMatrixAt(i, dummy.matrix);
        tmpColor.set(cell.color);
        snowInstRef.current?.setColorAt(i, tmpColor);
      });
      snowInstRef.current.instanceMatrix.needsUpdate = true;
      if (snowInstRef.current.instanceColor) {
        snowInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (plazaInstRef.current) {
      plazaTiles.forEach((cell, i) => {
        dummy.position.set(cell.x, cell.y, cell.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        plazaInstRef.current?.setMatrixAt(i, dummy.matrix);
        tmpColor.set(cell.color);
        plazaInstRef.current?.setColorAt(i, tmpColor);
      });
      plazaInstRef.current.instanceMatrix.needsUpdate = true;
      if (plazaInstRef.current.instanceColor) {
        plazaInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (pondInstRef.current) {
      pondTiles.forEach((cell, i) => {
        dummy.position.set(cell.x, cell.y, cell.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pondInstRef.current?.setMatrixAt(i, dummy.matrix);
        tmpColor.set(cell.color);
        pondInstRef.current?.setColorAt(i, tmpColor);
      });
      pondInstRef.current.instanceMatrix.needsUpdate = true;
      if (pondInstRef.current.instanceColor) {
        pondInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (plinthStudRef.current) {
      plinthStudPositions.forEach((pos, i) => {
        dummy.position.set(pos[0], pos[1], pos[2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.2, 1.2, 1.2);
        dummy.updateMatrix();
        plinthStudRef.current?.setMatrixAt(i, dummy.matrix);
      });
      plinthStudRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [snowCells, plazaTiles, pondTiles, plinthStudPositions]);

  const blackPlasticMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const darkGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBluishGray, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);

  return (
    <group name="terrain-diorama">
      {/* Stepped LEGO 2x2 Studded Snow Plates across the entire village island */}
      <instancedMesh
        ref={snowInstRef}
        args={[snowPlateGeo, undefined, snowCells.length]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.22}
          metalness={0}
          clearcoat={0.55}
          clearcoatRoughness={0.14}
        />
      </instancedMesh>

      {/* Smooth LEGO 2x2 Gray Tile Central Plaza */}
      <instancedMesh
        ref={plazaInstRef}
        args={[flatTile2x2Geo, undefined, plazaTiles.length]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.18}
          metalness={0}
          clearcoat={0.72}
          clearcoatRoughness={0.1}
        />
      </instancedMesh>

      {/* Trans-Light Blue LEGO 2x2 Ice Tiles Forming the Pond Bed */}
      <instancedMesh
        ref={pondInstRef}
        args={[flatTile2x2Geo, undefined, pondTiles.length]}
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.12}
          metalness={0.05}
          clearcoat={0.95}
          clearcoatRoughness={0.06}
        />
      </instancedMesh>

      {/* Glossy Reflective LEGO Clear-Ice Overlay on the Skating Pond */}
      <mesh
        position={[POND_CENTER_X, -0.015, POND_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[POND_RADIUS - 0.15, 48]} />
        {mobileGpu ? (
          <meshPhysicalMaterial
            color="#88cef2"
            roughness={0.08}
            metalness={0.08}
            transparent
            opacity={0.42}
            clearcoat={1}
          />
        ) : (
          <MeshReflectorMaterial
            resolution={512}
            blur={[180, 60]}
            mixBlur={0.55}
            mixStrength={1.2}
            mirror={0.55}
            roughness={0.12}
            depthScale={0.25}
            minDepthThreshold={0.5}
            maxDepthThreshold={1.2}
            color="#84ccf0"
            metalness={0.1}
            transparent
            opacity={0.48}
          />
        )}
      </mesh>

      {/* Iconic LEGO Icons Black Brick Display Plinth with Pearl Gold Tile Rim */}
      <mesh position={[0, -1.72, 0]} material={blackPlasticMat} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS + 0.52, ISLAND_RADIUS + 0.72, 2.24, 64]} />
      </mesh>
      <mesh position={[0, -0.78, 0]} material={darkGrayMat} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS + 0.44, ISLAND_RADIUS + 0.52, 0.36, 64]} />
      </mesh>
      <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
        <torusGeometry args={[ISLAND_RADIUS + 0.48, 0.085, 8, 96]} />
      </mesh>
      <instancedMesh
        ref={plinthStudRef}
        args={[undefined, blackPlasticMat, plinthStudPositions.length]}
      >
        <cylinderGeometry args={[LEGO_STUD_R * 0.96, LEGO_STUD_R, LEGO_STUD_H, 8]} />
      </instancedMesh>

      {/* LEGO 2x2 Stepping Plate / Tile Walkways */}
      {steppingTiles.map((tile) => (
        <mesh
          key={`lego-step-${tile.pos[0].toFixed(3)}-${tile.pos[2].toFixed(3)}`}
          position={tile.pos}
          rotation={[0, tile.rotY, 0]}
          geometry={tile.studded ? studdedPlate2x2Geo : flatTile2x2Geo}
          material={getLegoMaterial(tile.color, 'plastic')}
          receiveShadow
          castShadow
        />
      ))}
    </group>
  );
}
