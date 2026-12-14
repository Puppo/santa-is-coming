import { useFrame } from '@react-three/fiber';
import { type RefObject, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { enhanceHolidayGltf, smoothMeshNormalsInPlace } from '../../assets/enhanceMaterials';
import { playSleighBells } from '../../audio/soundEffects';
import { useVillage } from '../../state/villageStore';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
} from '../lego/legoKit';
import { BASE_ROT_Y, PAIR_LEAD_DISTANCES, type SleighFlightTrack } from '../sleighFlightPath';
import { getGroundHeight } from '../terrainMath';

const REINDEER_MATERIAL_RULES: Array<{ match: string; roughness: number; metalness: number }> = [
  { match: '011', roughness: 0.08, metalness: 0.08 },
  { match: '010', roughness: 0.42, metalness: 0.02 },
  { match: '001', roughness: 0.54, metalness: 0.02 },
];

const LEGO_LEGS: Array<{ x: number; z: number; phase: number }> = [
  { x: -0.14, z: 0.3, phase: 0 },
  { x: 0.14, z: 0.3, phase: Math.PI },
  { x: -0.14, z: -0.28, phase: Math.PI },
  { x: 0.14, z: -0.28, phase: 0 },
];

const SIDE_X_OFFSETS = [-0.62, 0.62] as const;
const TRACE_SIDE_X = [-0.62, 0.62] as const;
const UP_AXIS = new THREE.Vector3(0, 1, 0);

interface ReindeerPairRuntimeState {
  airborne: boolean;
  trotting: boolean;
}

/**
 * Preserved export for unit tests verifying glTF Stag.glb skeleton preparation.
 */
export function prepareReindeerTemplate(sourceScene: THREE.Object3D): THREE.Object3D {
  sourceScene.updateMatrixWorld(true);
  const template = cloneSkinned(sourceScene);
  smoothMeshNormalsInPlace(template, 74);
  template.updateMatrixWorld(true);
  template.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh) {
      obj.bind(obj.skeleton, obj.bindMatrix);
    }
  });
  return template;
}

/**
 * Preserved export for unit tests verifying glTF Stag.glb instance material setup.
 */
export function createReindeerInstance(template: THREE.Object3D): THREE.Object3D {
  const cloned = cloneSkinned(template);
  enhanceHolidayGltf(cloned, { envMapIntensity: 1.25, metalness: 0.02 });

  cloned.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.frustumCulled = false;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const hasUv = Boolean(obj.geometry?.attributes.uv);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      if (!hasUv && mat.normalMap) {
        mat.normalMap = null;
      }
      const lowerName = mat.name.toLowerCase();
      const rule = REINDEER_MATERIAL_RULES.find((entry) => lowerName.includes(entry.match));
      mat.roughness = rule ? rule.roughness : 0.8;
      mat.metalness = rule ? rule.metalness : 0.02;
      mat.needsUpdate = true;
    });
  });

  cloned.updateMatrixWorld(true);
  return cloned;
}

interface LegoReindeerModelProps {
  pairIndex: number;
  pairStatesRef: RefObject<ReindeerPairRuntimeState[]>;
  prancing: boolean;
  motionPaused: boolean;
  partyMode: boolean;
  delayPhase: number;
  isRudolph: boolean;
}

/**
 * 100% Brick-Built LEGO Reindeer (Set #40499 / Creator 3-in-1 style!):
 * - Studded Medium Nougat brick torso with tan chest plate & red saddle tile
 * - Four articulated 1x1 brick legs with dark-brown hoof plates
 * - Stepped brick neck & head with glossy black stud eyes & branching dark-brown LEGO antlers
 * - Red harness collar with pearl-gold 1x1 stud bell & Rudolph's glowing trans-red 1x1 stud nose!
 */
function LegoReindeerBody({
  pairIndex,
  pairStatesRef,
  prancing,
  motionPaused,
  partyMode,
  delayPhase,
  isRudolph,
}: LegoReindeerModelProps) {
  const legRefs = useRef<Array<THREE.Group | null>>([]);
  const headRef = useRef<THREE.Group>(null);

  const nougatMat = useMemo(() => getLegoMaterial(LEGO_COLORS.mediumNougat, 'plastic'), []);
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const darkBrownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBrown, 'plastic'), []);
  const tanMat = useMemo(() => getLegoMaterial(LEGO_COLORS.tan, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);

  const bodyGeo = useMemo(() => buildCustomLegoBoxGeometry(0.4, 0.36, 0.72, true, 0.22), []);
  const saddleGeo = useMemo(() => buildCustomLegoBoxGeometry(0.42, 0.07, 0.32, true, 0.2), []);
  const neckGeo = useMemo(() => buildCustomLegoBoxGeometry(0.22, 0.34, 0.24, false, 0.2), []);
  const headGeo = useMemo(() => buildCustomLegoBoxGeometry(0.24, 0.23, 0.32, true, 0.2), []);
  const snoutGeo = useMemo(() => buildCustomLegoBoxGeometry(0.19, 0.15, 0.18, false, 0.18), []);
  const bellGeo = useMemo(() => getLegoRoundBrickGeometry(0.36, 0.7, true, 10), []);
  const rudolphNoseGeo = useMemo(() => getLegoRoundBrickGeometry(0.45, 0.8, true, 10), []);

  useFrame((state) => {
    if (motionPaused) return;
    const t = state.clock.elapsedTime;
    const pairState = pairStatesRef.current[pairIndex];
    const airborne = Boolean(pairState?.airborne);
    const trotting = Boolean(pairState?.trotting);
    const speed = airborne ? 12 : prancing ? 9 : trotting || partyMode ? 6.5 : 1.6;
    const swing = airborne ? 0.55 : prancing ? 0.42 : trotting || partyMode ? 0.28 : 0.04;

    LEGO_LEGS.forEach((leg, i) => {
      const grp = legRefs.current[i];
      if (grp) {
        grp.rotation.x = Math.sin(t * speed + delayPhase + leg.phase) * swing;
      }
    });

    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2.1 + delayPhase) * (airborne ? 0.1 : 0.05);
    }
  });

  return (
    <group name="lego-reindeer-body" scale={0.85}>
      {/* Studded Medium Nougat Brick Torso */}
      <mesh
        position={[0, 0.54, 0.02]}
        geometry={bodyGeo}
        material={nougatMat}
        castShadow
        receiveShadow
      />

      {/* Festive Red & Pearl Gold LEGO Saddle Plates */}
      <mesh position={[0, 0.92, -0.02]} geometry={saddleGeo} material={goldMat} castShadow />
      <mesh position={[0, 0.98, -0.02]} material={redMat} castShadow>
        <boxGeometry args={[0.38, 0.06, 0.26]} />
      </mesh>

      {/* Tan LEGO Chest Plate */}
      <mesh position={[0, 0.68, 0.37]} material={tanMat} castShadow>
        <boxGeometry args={[0.3, 0.24, 0.12]} />
      </mesh>

      {/* Short White LEGO Tail Plate */}
      <mesh position={[0, 0.84, -0.39]} rotation={[-0.45, 0, 0]} material={whiteMat} castShadow>
        <boxGeometry args={[0.12, 0.14, 0.09]} />
      </mesh>

      {/* Red LEGO Collar & Pearl Gold 1x1 Stud Bell */}
      <mesh position={[0, 0.84, 0.32]} rotation={[0.35, 0, 0]} material={redMat} castShadow>
        <boxGeometry args={[0.28, 0.1, 0.28]} />
      </mesh>
      <mesh
        position={[0, 0.72, 0.46]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={bellGeo}
        material={goldMat}
      />

      {/* Articulated LEGO Brick Neck, Head, Stud Eyes & Branching Brick Antlers */}
      <group ref={headRef} position={[0, 0.84, 0.3]}>
        <mesh
          position={[0, 0, 0]}
          rotation={[0.22, 0, 0]}
          geometry={neckGeo}
          material={nougatMat}
          castShadow
        />
        <mesh position={[0, 0.3, 0.14]} geometry={headGeo} material={nougatMat} castShadow />
        <mesh position={[0, 0.3, 0.38]} geometry={snoutGeo} material={tanMat} castShadow />

        {/* Nose (Black 1x1 Stud or Rudolph's Glowing Trans-Red 1x1 Stud!) */}
        {isRudolph ? (
          <group position={[0, 0.4, 0.49]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} geometry={rudolphNoseGeo}>
              <meshBasicMaterial color={[3.6, 0.32, 0.32]} toneMapped={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.16, 10, 10]} />
              <meshBasicMaterial color="#ff3b3b" transparent opacity={0.22} depthWrite={false} />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.4, 0.49]} material={darkBrownMat}>
            <boxGeometry args={[0.09, 0.08, 0.06]} />
          </mesh>
        )}

        {/* Ears, Stud Eyes & Brick-Built Branching Antlers */}
        {[-1, 1].map((side) => (
          <group key={`head-side-${side}`}>
            <mesh
              position={[side * 0.16, 0.52, 0.08]}
              rotation={[0, 0, side * -0.5]}
              material={nougatMat}
            >
              <boxGeometry args={[0.06, 0.14, 0.08]} />
            </mesh>
            <mesh position={[side * 0.135, 0.44, 0.24]} material={blackMat}>
              <boxGeometry args={[0.03, 0.055, 0.055]} />
            </mesh>
            {/* Iconic Tan/Dark-Brown LEGO Brick Antlers */}
            <group position={[side * 0.1, 0.56, 0.1]} rotation={[-0.18, 0, side * -0.26]}>
              <mesh position={[0, 0.2, 0]} material={darkBrownMat} castShadow>
                <boxGeometry args={[0.048, 0.42, 0.048]} />
              </mesh>
              <mesh
                position={[side * 0.07, 0.22, 0.08]}
                rotation={[0.5, 0, side * -0.45]}
                material={darkBrownMat}
                castShadow
              >
                <boxGeometry args={[0.04, 0.22, 0.04]} />
              </mesh>
              <mesh
                position={[side * -0.02, 0.34, -0.06]}
                rotation={[-0.45, 0, side * -0.38]}
                material={darkBrownMat}
                castShadow
              >
                <boxGeometry args={[0.038, 0.2, 0.038]} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* Four Articulated LEGO 1x1 Brick Legs with Dark Brown Hoof Plates */}
      {LEGO_LEGS.map((leg, idx) => (
        <group
          key={`leg-${leg.x}-${leg.z}`}
          ref={(el) => {
            legRefs.current[idx] = el;
          }}
          position={[leg.x, 0.56, leg.z]}
        >
          <mesh position={[0, -0.24, 0]} material={brownMat} castShadow>
            <boxGeometry args={[0.12, 0.46, 0.12]} />
          </mesh>
          <mesh position={[0, -0.5, 0.01]} material={darkBrownMat} castShadow>
            <boxGeometry args={[0.13, 0.1, 0.14]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface ReindeerUnitProps {
  sideRef: (el: THREE.Group | null) => void;
  sideX: number;
  pairIndex: number;
  pairStatesRef: RefObject<ReindeerPairRuntimeState[]>;
  isRudolph?: boolean;
  motionPaused: boolean;
  partyMode: boolean;
  delayPhase: number;
  onPrance: () => void;
}

function ReindeerUnit({
  sideRef,
  sideX,
  pairIndex,
  pairStatesRef,
  isRudolph = false,
  motionPaused,
  partyMode,
  delayPhase,
  onPrance,
}: ReindeerUnitProps) {
  const animRootRef = useRef<THREE.Group>(null);
  const hopRef = useRef(0);
  const [prancing, setPrancing] = useState(false);

  useFrame((state, delta) => {
    const grp = animRootRef.current;
    if (!grp) return;

    if (prancing) {
      hopRef.current = Math.min(1, hopRef.current + delta * 1.4);
      grp.position.y = Math.sin(hopRef.current * Math.PI) * 0.52;
      if (hopRef.current >= 1) {
        hopRef.current = 0;
        grp.position.y = 0;
        setPrancing(false);
      }
    } else {
      const airborne = Boolean(pairStatesRef.current[pairIndex]?.airborne);
      const targetY =
        airborne && !motionPaused ? Math.sin(state.clock.elapsedTime * 7 + delayPhase) * 0.12 : 0;
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, 0.18);
    }
  });

  return (
    <group
      ref={sideRef}
      position={[sideX, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        setPrancing(true);
        hopRef.current = 0;
        onPrance();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={animRootRef}>
        <LegoReindeerBody
          pairIndex={pairIndex}
          pairStatesRef={pairStatesRef}
          prancing={prancing}
          motionPaused={motionPaused}
          partyMode={partyMode}
          delayPhase={delayPhase}
          isRudolph={isRudolph}
        />
      </group>
    </group>
  );
}

export interface ReindeerHerdProps {
  sleighFlightActive: boolean;
  flightProgressRef: RefObject<number>;
  flightTrack: SleighFlightTrack;
  sleighRigRef: RefObject<THREE.Group | null>;
}

export function ReindeerHerd({
  sleighFlightActive,
  flightProgressRef,
  flightTrack,
  sleighRigRef,
}: ReindeerHerdProps) {
  const { motionPaused, partyMode, announceKey } = useVillage();

  const pairGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const reindeerSideRefs = useRef<Array<THREE.Group | null>>([]);
  const traceRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pairStatesRef = useRef<ReindeerPairRuntimeState[]>(
    PAIR_LEAD_DISTANCES.map(() => ({ airborne: false, trotting: false })),
  );

  const traceMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);

  const tmpSleighPos = useMemo(() => new THREE.Vector3(), []);
  const tmpSleighQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpSideWorld = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const anchorPoints = useMemo(
    () =>
      TRACE_SIDE_X.map(() => [
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]),
    [],
  );

  const initialPairPositions = useMemo(() => {
    const quat = new THREE.Quaternion();
    return PAIR_LEAD_DISTANCES.map((leadDist) => {
      const pos = new THREE.Vector3();
      flightTrack.sampleCarriagePose(0, leadDist, pos, quat);
      return [pos.x, pos.y, pos.z] as [number, number, number];
    });
  }, [flightTrack]);

  useFrame(() => {
    const progress = sleighFlightActive ? flightProgressRef.current : 0;

    sleighRigRef.current?.updateMatrixWorld();
    flightTrack.sampleCarriagePose(progress, 0, tmpSleighPos, tmpSleighQuat);

    TRACE_SIDE_X.forEach((traceX, traceSideIdx) => {
      anchorPoints[traceSideIdx][0]
        .set(traceX * 0.84, 0.62, 1.05)
        .applyQuaternion(tmpSleighQuat)
        .add(tmpSleighPos);
    });

    PAIR_LEAD_DISTANCES.forEach((leadDist, pairIdx) => {
      const pairGroup = pairGroupRefs.current[pairIdx];
      if (!pairGroup) return;

      const sample = flightTrack.sampleCarriagePose(
        progress,
        leadDist,
        pairGroup.position,
        pairGroup.quaternion,
      );
      pairGroup.updateMatrixWorld(true);

      const pairState = pairStatesRef.current[pairIdx];
      pairState.airborne = sleighFlightActive && sample.heightAboveGround > 0.18;
      pairState.trotting =
        sleighFlightActive && sample.heightAboveGround <= 0.18 && sample.speedFactor > 0.08;

      let pairLift = 0;
      SIDE_X_OFFSETS.forEach((sideX, sideIdx) => {
        const sideGroup = reindeerSideRefs.current[pairIdx * 2 + sideIdx];
        if (!sideGroup) return;
        tmpSideWorld.set(sideX, 0, 0).applyQuaternion(pairGroup.quaternion).add(pairGroup.position);
        const minGround = getGroundHeight(tmpSideWorld.x, tmpSideWorld.z) + 0.02;
        const clampY = Math.max(0, minGround - tmpSideWorld.y);
        sideGroup.position.y = clampY;
        pairLift = Math.max(pairLift, clampY);
      });

      TRACE_SIDE_X.forEach((traceX, traceSideIdx) => {
        anchorPoints[traceSideIdx][pairIdx + 1]
          .set(traceX, 0.72 + pairLift, 0.36)
          .applyQuaternion(pairGroup.quaternion)
          .add(pairGroup.position);
      });
    });

    TRACE_SIDE_X.forEach((_, traceSideIdx) => {
      for (let segIdx = 0; segIdx < 3; segIdx++) {
        const mesh = traceRefs.current[traceSideIdx * 3 + segIdx];
        if (!mesh) continue;
        const pA = anchorPoints[traceSideIdx][segIdx];
        const pB = anchorPoints[traceSideIdx][segIdx + 1];
        mesh.position.lerpVectors(pA, pB, 0.5);
        tmpDir.subVectors(pB, pA);
        const len = tmpDir.length();
        if (len > 1e-4) {
          tmpDir.divideScalar(len);
          mesh.quaternion.setFromUnitVectors(UP_AXIS, tmpDir);
          mesh.scale.set(1, len, 1);
        }
      }
    });
  });

  const handlePrance = () => {
    playSleighBells();
    announceKey('toasts.reindeerPrance');
  };

  return (
    <group name="reindeer-herd">
      {/* Pearl Gold LEGO Bar Harness Traces linking sleigh bow through each reindeer pair */}
      {TRACE_SIDE_X.map((traceX, traceSideIdx) =>
        [0, 1, 2].map((segIdx) => (
          <mesh
            key={`trace-${traceX}-${segIdx}`}
            ref={(el) => {
              traceRefs.current[traceSideIdx * 3 + segIdx] = el;
            }}
            material={traceMat}
          >
            <cylinderGeometry args={[0.02, 0.02, 1, 6]} />
          </mesh>
        )),
      )}

      <group name="reindeer-herd-models">
        {PAIR_LEAD_DISTANCES.map((leadDist, pairIdx) => (
          <group
            key={`pair-${leadDist}`}
            ref={(el) => {
              pairGroupRefs.current[pairIdx] = el;
            }}
            position={initialPairPositions[pairIdx]}
            rotation={[0, BASE_ROT_Y, 0]}
          >
            {SIDE_X_OFFSETS.map((sideX, sideIdx) => {
              const unitIndex = pairIdx * 2 + sideIdx;
              return (
                <ReindeerUnit
                  key={`reindeer-${leadDist}-${sideX}`}
                  sideRef={(el) => {
                    reindeerSideRefs.current[unitIndex] = el;
                  }}
                  sideX={sideX}
                  pairIndex={pairIdx}
                  pairStatesRef={pairStatesRef}
                  isRudolph={pairIdx === 2 && sideIdx === 1}
                  motionPaused={motionPaused}
                  partyMode={partyMode}
                  delayPhase={unitIndex * 0.7}
                  onPrance={handlePrance}
                />
              );
            })}
          </group>
        ))}
      </group>
    </group>
  );
}

export { getLegoBrickGeometry };
