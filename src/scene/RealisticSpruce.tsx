import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { christmasAudioEngine } from '../audio/audioEngine';
import { useVillage } from '../state/villageStore';
import {
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
  LEGO_PLATE_H,
  LEGO_SEAM_GAP,
  LEGO_STUD_H,
  LEGO_STUD_PITCH,
  LEGO_STUD_R,
  normalizeForMerge,
} from './lego/legoKit';

interface LegoTreeGeometries {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
}

/**
 * Helper: pushes a LEGO plate box (with optional corner/grid studs) into a parts array.
 */
function addLegoPlateWithStuds(
  parts: THREE.BufferGeometry[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  withStuds: boolean,
  studPitch = LEGO_STUD_PITCH,
) {
  const box = new THREE.BoxGeometry(
    Math.max(0.06, w - LEGO_SEAM_GAP),
    Math.max(0.05, h - LEGO_SEAM_GAP * 0.35),
    Math.max(0.06, d - LEGO_SEAM_GAP),
  );
  box.translate(x, y + h * 0.5, z);
  parts.push(normalizeForMerge(box));
  box.dispose();

  if (withStuds) {
    const nx = Math.max(1, Math.round(w / studPitch));
    const nz = Math.max(1, Math.round(d / studPitch));
    const startX = x - (nx - 1) * studPitch * 0.5;
    const startZ = z - (nz - 1) * studPitch * 0.5;
    const baseStud = new THREE.CylinderGeometry(LEGO_STUD_R * 0.96, LEGO_STUD_R, LEGO_STUD_H, 8);
    const normStud = normalizeForMerge(baseStud);
    baseStud.dispose();

    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        // Place studs on perimeter of large plates so interior hidden studs don't waste triangles
        if (nx > 3 && nz > 3 && ix > 0 && ix < nx - 1 && iz > 0 && iz < nz - 1) continue;
        const s = normStud.clone();
        s.translate(
          startX + ix * studPitch,
          y + h + LEGO_STUD_H * 0.5 - 0.002,
          startZ + iz * studPitch,
        );
        parts.push(s);
      }
    }
    normStud.dispose();
  }
}

/**
 * Builds an authentic LEGO Winter Village stacked-plate evergreen tree:
 * - Brown 2x2 brick trunk
 * - Alternating rotated cross-shaped & square green LEGO plate tiers with exposed studs
 * - White studded LEGO snow plates capping the bough tips
 */
function buildLegoSprucePrototype(
  height: number,
  baseRadius: number,
  tiers: number,
): LegoTreeGeometries {
  const trunkParts: THREE.BufferGeometry[] = [];
  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];

  // Stacked 2x2 brown trunk bricks
  const trunkW = Math.max(0.32, baseRadius * 0.32);
  const trunkH = height * 0.24;
  addLegoPlateWithStuds(trunkParts, 0, 0, 0, trunkW, trunkH, trunkW, false);

  const usableH = height - trunkH;
  const tierStep = usableH / tiers;

  for (let tier = 0; tier < tiers; tier++) {
    const frac = tier / Math.max(1, tiers - 1);
    const y = trunkH + tier * tierStep;
    const span = Math.max(LEGO_STUD_PITCH, baseRadius * 2 * (1 - frac * 0.86));
    const armWidth = Math.max(LEGO_STUD_PITCH, span * 0.52);
    const plateH = Math.max(LEGO_PLATE_H * 1.3, tierStep * 0.96);

    // Classic LEGO cross-plate silhouette (two perpendicular overlapping plates)
    addLegoPlateWithStuds(foliageParts, 0, y, 0, span, plateH, armWidth, true);
    addLegoPlateWithStuds(foliageParts, 0, y, 0, armWidth, plateH, span, true);

    // Add white LEGO snow plates resting on alternating bough tips
    if (tier < tiers - 1 && tier % 2 === 0) {
      const snowLen = Math.max(LEGO_STUD_PITCH, span * 0.28);
      const snowW = Math.max(LEGO_STUD_PITCH, armWidth * 0.65);
      const tipOff = span * 0.5 - snowLen * 0.45;
      addLegoPlateWithStuds(snowParts, tipOff, y + plateH, 0, snowLen, LEGO_PLATE_H, snowW, true);
      addLegoPlateWithStuds(snowParts, -tipOff, y + plateH, 0, snowLen, LEGO_PLATE_H, snowW, true);
      addLegoPlateWithStuds(snowParts, 0, y + plateH, tipOff, snowW, LEGO_PLATE_H, snowLen, true);
      addLegoPlateWithStuds(snowParts, 0, y + plateH, -tipOff, snowW, LEGO_PLATE_H, snowLen, true);
    }
  }

  // Top 1x1 green cone / stud crown
  const topY = trunkH + tiers * tierStep;
  addLegoPlateWithStuds(
    foliageParts,
    0,
    topY,
    0,
    LEGO_STUD_PITCH,
    LEGO_PLATE_H * 2,
    LEGO_STUD_PITCH,
    true,
  );

  const trunkGeo = mergeGeometries(trunkParts, false);
  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  for (const g of trunkParts) g.dispose();
  for (const g of foliageParts) g.dispose();
  for (const g of snowParts) g.dispose();

  return { trunkGeo, foliageGeo, snowGeo };
}

export interface SprucePlacement {
  pos: [number, number, number];
  scale: number;
  rotY: number;
}

export function InstancedSpruceForest({ placements }: { placements: SprucePlacement[] }) {
  const { trunkGeo, foliageGeo, snowGeo } = useMemo(
    () => buildLegoSprucePrototype(3.35, 1.28, 8),
    [],
  );

  const trunkMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const foliageMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkGreen, 'plastic'), []);
  const snowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);
  const snowRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    placements.forEach((p, idx) => {
      dummy.position.set(...p.pos);
      // Snap rotation to 45°/90° increments for crisp LEGO alignment
      const snappedRot = Math.round(p.rotY / (Math.PI / 4)) * (Math.PI / 4);
      dummy.rotation.set(0, snappedRot, 0);
      dummy.scale.set(p.scale, p.scale * (0.94 + (idx % 3) * 0.06), p.scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(idx, dummy.matrix);
      foliageRef.current?.setMatrixAt(idx, dummy.matrix);
      snowRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliageRef.current) foliageRef.current.instanceMatrix.needsUpdate = true;
    if (snowRef.current) snowRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <group name="realistic-spruce-forest">
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeo, trunkMat, placements.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={foliageRef}
        args={[foliageGeo, foliageMat, placements.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={snowRef}
        args={[snowGeo, snowMat, placements.length]}
        castShadow
        receiveShadow
      />
    </group>
  );
}

const BAUBLE_COUNT = 42;
const GARLAND_BULB_COUNT = 54;

export function HeroChristmasSpruce({
  position = [0, 0.25, 0],
  treeBurstActive = false,
}: {
  position?: [number, number, number];
  treeBurstActive?: boolean;
}) {
  const { motionPaused, partyMode } = useVillage();

  const { trunkGeo, foliageGeo, snowGeo } = useMemo(
    () => buildLegoSprucePrototype(5.65, 2.02, 12),
    [],
  );

  const trunkMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const foliageMat = useMemo(() => getLegoMaterial(LEGO_COLORS.green, 'plastic'), []);
  const snowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const baubleGeo = useMemo(() => getLegoRoundBrickGeometry(0.55, 0.7, true, 10), []);
  const bulbStudGeo = useMemo(() => getLegoRoundBrickGeometry(0.42, 0.75, true, 8), []);

  const baubles = useMemo(
    () =>
      Array.from({ length: BAUBLE_COUNT }, (_, i) => {
        const t = i / BAUBLE_COUNT;
        const angle = t * Math.PI * 10.5;
        const y = 1.25 + t * 3.95;
        const r = 1.62 * (1 - t * 0.76);
        return {
          pos: [Math.cos(angle) * r, y, Math.sin(angle) * r] as [number, number, number],
          color: [LEGO_COLORS.red, LEGO_COLORS.yellow, LEGO_COLORS.blue, LEGO_COLORS.magenta][
            i % 4
          ],
        };
      }),
    [],
  );

  const garlandSpiral = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < GARLAND_BULB_COUNT; i++) {
      const t = i / (GARLAND_BULB_COUNT - 1);
      const a = t * Math.PI * 12;
      const r = 1.68 * (1 - t * 0.78);
      pts.push(new THREE.Vector3(Math.cos(a) * r, 1.15 + t * 4.2, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return {
      wireGeo: new THREE.TubeGeometry(curve, 96, 0.015, 5, false),
      bulbs: pts,
    };
  }, []);

  const bulbInstRef = useRef<THREE.InstancedMesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const bands = christmasAudioEngine.bands;

    if (starRef.current && !motionPaused) {
      starRef.current.rotation.y = t * (treeBurstActive ? 2.1 : 0.45);
      const pulse =
        1 + (treeBurstActive ? 0.22 : partyMode ? bands.bass * 0.22 : 0.05 * Math.sin(t * 2));
      starRef.current.scale.setScalar(pulse);
    }

    const bulbInst = bulbInstRef.current;
    if (bulbInst) {
      garlandSpiral.bulbs.forEach((p, idx) => {
        dummy.position.copy(p);
        dummy.rotation.set(Math.PI / 2, idx * 0.5, 0);
        const s = partyMode ? 1 + bands.mid * 0.35 : 1;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(idx, dummy.matrix);

        const baseHex = ['#ffd747', '#ff3b30', '#ffe780', '#38a8ff'][idx % 4];
        tmpColor.set(baseHex);
        const glow = treeBurstActive
          ? 2.6
          : partyMode
            ? 1.4 + bands.energy * 1.5
            : 1.55 + 0.25 * Math.sin(t * 2.2 + idx * 0.6);
        tmpColor.multiplyScalar(glow);
        bulbInst.setColorAt(idx, tmpColor);
      });
      bulbInst.instanceMatrix.needsUpdate = true;
      if (bulbInst.instanceColor) {
        bulbInst.instanceColor.needsUpdate = true;
      }
    }
  });

  return (
    <group name="hero-christmas-spruce" position={position}>
      <mesh geometry={trunkGeo} material={trunkMat} castShadow receiveShadow />
      <mesh geometry={foliageGeo} material={foliageMat} castShadow receiveShadow />
      <mesh geometry={snowGeo} material={snowMat} castShadow receiveShadow />

      {/* Glossy LEGO 1x1 Round Stud Ornaments */}
      {baubles.map((b) => (
        <mesh
          key={`bauble-${b.pos[0].toFixed(2)}-${b.pos[1].toFixed(2)}-${b.pos[2].toFixed(2)}`}
          position={b.pos}
          geometry={baubleGeo}
          material={getLegoMaterial(b.color, 'plastic')}
          castShadow
        />
      ))}

      {/* LEGO Garland Wire & Glowing Trans-Color 1x1 Stud Bulbs */}
      <mesh geometry={garlandSpiral.wireGeo}>
        <meshPhysicalMaterial color={LEGO_COLORS.black} roughness={0.25} clearcoat={0.4} />
      </mesh>
      <instancedMesh ref={bulbInstRef} args={[bulbStudGeo, undefined, garlandSpiral.bulbs.length]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Iconic Brick-Built LEGO Golden Bethlehem Star Topper */}
      <group ref={starRef} position={[0, 6.02, 0]}>
        <mesh material={goldMat} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.24, 8]} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.38, 0.38, 0.12]} />
          <meshBasicMaterial color={[2.8, 2.2, 0.75]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.38, 0.38, 0.12]} />
          <meshBasicMaterial color={[2.8, 2.2, 0.75]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={goldMat}>
          <boxGeometry args={[0.2, 0.2, 0.18]} />
        </mesh>
      </group>
    </group>
  );
}
