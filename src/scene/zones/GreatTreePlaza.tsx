import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { playMagicChime } from '../../audio/soundEffects';
import { useVillage } from '../../state/villageStore';
import { ChimneySmoke } from '../ChimneySmoke';
import {
  PLAZA_BENCH_POSE,
  PLAZA_LAMP_PLACEMENTS,
  SNOWMAN_PLACEMENTS,
  TRAIN_CAR_OFFSETS,
  TRAIN_TRACK_RADIUS,
  villageCollisionWorld,
} from '../collisionSystem';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
  LEGO_PLATE_H,
  LEGO_STUD_H,
  LEGO_STUD_R,
} from '../lego/legoKit';
import { PhotogrammetryBench, VictorianStreetLamp } from '../PolyHavenProp';
import { RealisticGift } from '../RealisticGift';
import { HeroChristmasSpruce } from '../RealisticSpruce';
import { getGroundHeight } from '../terrainMath';

const SLEEPER_COUNT = 34;

/**
 * 100% Brick-Built LEGO Holiday Express Train Cars (Set #10254 style!).
 * Oriented with local +Z as forward direction along the circular track.
 */
function LegoTrainCar({ kind }: { kind: 'locomotive' | 'tender' | 'gifts' | 'logs' }) {
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const greenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.green, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const yellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.yellow, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const grayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBluishGray, 'plastic'), []);

  const chassisGeo = useMemo(() => buildCustomLegoBoxGeometry(0.42, 0.1, 0.56, true, 0.2), []);
  const roofGeo = useMemo(() => buildCustomLegoBoxGeometry(0.46, 0.08, 0.32, true, 0.2), []);
  const coalStudGeo = useMemo(() => getLegoRoundBrickGeometry(0.4, 0.75, true, 8), []);
  const logGeo = useMemo(() => getLegoRoundBrickGeometry(0.4, 3.8, true, 8), []);

  const wheelPositions: Array<[number, number]> = [
    [-0.22, -0.17],
    [0.22, -0.17],
    [-0.22, 0.17],
    [0.22, 0.17],
  ];

  return (
    <group>
      {/* Black LEGO Chassis Base + Red Train Wheels with Pearl Gold Stud Hubs */}
      <mesh position={[0, 0.09, 0]} geometry={chassisGeo} material={blackMat} castShadow />
      {wheelPositions.map(([wx, wz]) => (
        <group key={`wh-${wx}-${wz}`} position={[wx, 0.1, wz]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={redMat} castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.065, 12]} />
          </mesh>
          <mesh
            position={[Math.sign(wx) * 0.036, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={goldMat}
          >
            <cylinderGeometry args={[0.04, 0.04, 0.022, 8]} />
          </mesh>
        </group>
      ))}
      {/* LEGO Coupler Pin cleanly bridging the inter-car gap without overlapping */}
      {kind !== 'logs' && (
        <mesh position={[0, 0.11, -0.34]} material={blackMat}>
          <boxGeometry args={[0.07, 0.05, 0.14]} />
        </mesh>
      )}

      {kind === 'locomotive' && (
        <>
          {/* Classic Green LEGO Steam Boiler */}
          <mesh
            position={[0, 0.33, 0.09]}
            rotation={[Math.PI / 2, 0, 0]}
            material={greenMat}
            castShadow
          >
            <cylinderGeometry args={[0.16, 0.16, 0.36, 14]} />
          </mesh>
          {/* Gold Boiler Band & Glowing Headlight Stud */}
          <mesh position={[0, 0.33, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
            <cylinderGeometry args={[0.17, 0.17, 0.05, 14]} />
          </mesh>
          <mesh position={[0, 0.35, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
            <meshBasicMaterial color={[2.8, 2.2, 0.8]} toneMapped={false} />
          </mesh>
          {/* Tall Black LEGO Funnel Chimney */}
          <mesh position={[0, 0.54, 0.18]} material={blackMat} castShadow>
            <cylinderGeometry args={[0.072, 0.058, 0.24, 10]} />
          </mesh>
          <mesh position={[0, 0.67, 0.18]} material={goldMat} castShadow>
            <cylinderGeometry args={[0.09, 0.072, 0.05, 10]} />
          </mesh>
          {/* Red Driver's Cab & Studded Black Roof */}
          <mesh position={[0, 0.36, -0.15]} material={redMat} castShadow>
            <boxGeometry args={[0.4, 0.34, 0.26]} />
          </mesh>
          <mesh position={[0, 0.54, -0.15]} geometry={roofGeo} material={blackMat} castShadow />
          {/* Yellow LEGO Cowcatcher */}
          <mesh position={[0, 0.13, 0.32]} rotation={[0.42, 0, 0]} material={yellowMat} castShadow>
            <boxGeometry args={[0.34, 0.12, 0.11]} />
          </mesh>
        </>
      )}

      {kind === 'tender' && (
        <>
          <mesh position={[0, 0.3, 0]} material={redMat} castShadow>
            <boxGeometry args={[0.38, 0.24, 0.48]} />
          </mesh>
          {/* Pile of Black LEGO 1x1 Round Stud "Coal" */}
          {[
            [-0.07, 0.42, -0.11],
            [0.07, 0.42, -0.08],
            [0, 0.46, 0.02],
            [-0.07, 0.42, 0.11],
            [0.07, 0.42, 0.1],
          ].map(([cx, cy, cz]) => (
            <mesh
              key={`coal-${cx}-${cz}`}
              position={[cx, cy, cz]}
              geometry={coalStudGeo}
              material={blackMat}
              castShadow
            />
          ))}
        </>
      )}

      {kind === 'gifts' && (
        <>
          <mesh position={[0, 0.22, 0]} material={greenMat} castShadow>
            <boxGeometry args={[0.4, 0.1, 0.52]} />
          </mesh>
          <RealisticGift
            position={[0, 0.27, 0.12]}
            boxColor={LEGO_COLORS.red}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.52}
          />
          <RealisticGift
            position={[0, 0.27, -0.13]}
            boxColor={LEGO_COLORS.blue}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.5}
          />
        </>
      )}

      {kind === 'logs' && (
        <>
          <mesh position={[0, 0.22, 0]} material={grayMat} castShadow>
            <boxGeometry args={[0.4, 0.1, 0.52]} />
          </mesh>
          {[
            [-0.09, 0.33],
            [0.09, 0.33],
            [0, 0.45],
          ].map(([lx, ly]) => (
            <mesh
              key={`tlog-${lx}-${ly}`}
              position={[lx, ly, -0.23]}
              rotation={[Math.PI / 2, 0, 0]}
              geometry={logGeo}
              material={brownMat}
              castShadow
            />
          ))}
        </>
      )}
    </group>
  );
}

/**
 * Brick-Built LEGO Snowman (stacked studded white brick tiers, orange LEGO cone carrot nose,
 * black 1x1 stud eyes/buttons, red brick scarf, black LEGO top hat with stud).
 */
function LegoSnowman({
  position,
  rotationY = 0,
  onTap,
}: {
  position: [number, number, number];
  rotationY?: number;
  onTap?: () => void;
}) {
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const orangeMat = useMemo(() => getLegoMaterial(LEGO_COLORS.orange, 'plastic'), []);
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);

  const lowerGeo = useMemo(() => getLegoBrickGeometry(2.4, 3.6, 2.4, true, 10), []);
  const midGeo = useMemo(() => getLegoBrickGeometry(1.85, 3.2, 1.85, true, 10), []);
  const headGeo = useMemo(() => getLegoBrickGeometry(1.35, 2.5, 1.35, true, 10), []);
  const brimGeo = useMemo(() => getLegoRoundBrickGeometry(1.8, 0.6, true, 14), []);
  const crownGeo = useMemo(() => getLegoRoundBrickGeometry(1.1, 2.2, true, 14), []);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (!onTap) return;
        e.stopPropagation();
        onTap();
      }}
      onPointerOver={() => {
        if (onTap) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Stacked White LEGO Round Bricks */}
      <mesh position={[0, 0, 0]} geometry={lowerGeo} material={whiteMat} castShadow receiveShadow />
      <mesh
        position={[0, 0.48, 0]}
        geometry={midGeo}
        material={whiteMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 0.96, 0]}
        geometry={headGeo}
        material={whiteMat}
        castShadow
        receiveShadow
      />

      {/* Red LEGO Scarf Plate & Hanging Tile */}
      <mesh position={[0, 0.9, 0]} material={redMat} castShadow>
        <boxGeometry args={[0.56, 0.11, 0.56]} />
      </mesh>
      <mesh position={[0.16, 0.78, 0.28]} rotation={[0.12, 0, -0.18]} material={redMat} castShadow>
        <boxGeometry args={[0.12, 0.28, 0.07]} />
      </mesh>

      {/* Black 1x1 Stud Eyes & Buttons + Orange LEGO Cone Carrot Nose */}
      {[-0.08, 0.08].map((ex) => (
        <mesh
          key={`eye-${ex}`}
          position={[ex, 1.16, 0.22]}
          rotation={[Math.PI / 2, 0, 0]}
          material={blackMat}
        >
          <cylinderGeometry args={[0.032, 0.032, 0.04, 8]} />
        </mesh>
      ))}
      {[0.62, 0.76].map((by) => (
        <mesh
          key={`btn-${by}`}
          position={[0, by, 0.31]}
          rotation={[Math.PI / 2, 0, 0]}
          material={blackMat}
        >
          <cylinderGeometry args={[0.036, 0.036, 0.04, 8]} />
        </mesh>
      ))}
      <mesh
        position={[0, 1.09, 0.31]}
        rotation={[Math.PI / 2, 0, 0]}
        material={orangeMat}
        castShadow
      >
        <coneGeometry args={[0.042, 0.2, 8]} />
      </mesh>

      {/* Brown LEGO Bar Arms */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.38, 0.78, 0.02]}
          rotation={[0, 0, side * -0.95]}
          material={brownMat}
          castShadow
        >
          <cylinderGeometry args={[0.028, 0.028, 0.44, 8]} />
        </mesh>
      ))}

      {/* Classic LEGO Black Top Hat with Red Band & Stud */}
      <mesh position={[0, 1.3, 0]} geometry={brimGeo} material={blackMat} castShadow />
      <mesh position={[0, 1.37, 0]} geometry={crownGeo} material={blackMat} castShadow />
      <mesh position={[0, 1.4, 0]} material={redMat}>
        <cylinderGeometry args={[0.185, 0.185, 0.06, 14]} />
      </mesh>
    </group>
  );
}

export function GreatTreePlaza() {
  const {
    motionPaused,
    partyMode,
    treeBurstActive,
    triggerTreeBurst,
    trainBoostActive,
    triggerTrainBoost,
    announceKey,
  } = useVillage();

  const lightGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.lightBluishGray, 'plastic'), []);
  const darkGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBluishGray, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const sleeperGeo = useMemo(() => buildCustomLegoBoxGeometry(0.52, 0.06, 0.14, true, 0.16), []);

  const trainAngleRef = useRef(0);
  const locoRef = useRef<THREE.Group>(null);
  const tenderRef = useRef<THREE.Group>(null);
  const wagon1Ref = useRef<THREE.Group>(null);
  const wagon2Ref = useRef<THREE.Group>(null);
  const sparkleRef = useRef<THREE.InstancedMesh>(null);
  const [snowmanHop, setSnowmanHop] = useState(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Full grid of white LEGO studs on the Great Tree pedestal top
  const pedestalStuds = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let ix = -4; ix <= 4; ix++) {
      for (let iz = -4; iz <= 4; iz++) {
        const x = ix * 0.32;
        const z = iz * 0.32;
        const r = Math.hypot(x, z);
        if (r > 0.42 && r < 1.52) {
          pts.push([x, 0.34, z]);
        }
      }
    }
    return pts;
  }, []);

  const sleepers = useMemo(
    () =>
      Array.from({ length: SLEEPER_COUNT }, (_, i) => {
        const a = (i / SLEEPER_COUNT) * Math.PI * 2;
        return {
          pos: [Math.cos(a) * TRAIN_TRACK_RADIUS, 0.015, Math.sin(a) * TRAIN_TRACK_RADIUS] as [
            number,
            number,
            number,
          ],
          rotY: -a,
        };
      }),
    [],
  );

  const placeTrainCar = (ref: THREE.Group | null, angle: number) => {
    if (!ref) return;
    const x = Math.cos(angle) * TRAIN_TRACK_RADIUS;
    const z = Math.sin(angle) * TRAIN_TRACK_RADIUS;
    ref.position.set(x, 0.05, z);
    ref.rotation.set(0, Math.atan2(-Math.sin(angle), Math.cos(angle)), 0);
  };

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (!motionPaused) {
      const speed = trainBoostActive ? 1.25 : partyMode ? 0.68 : 0.44;
      trainAngleRef.current += delta * speed;
    }
    const baseAngle = trainAngleRef.current;
    villageCollisionWorld.updateTrainAngle(baseAngle);
    placeTrainCar(locoRef.current, baseAngle + TRAIN_CAR_OFFSETS[0]);
    placeTrainCar(tenderRef.current, baseAngle + TRAIN_CAR_OFFSETS[1]);
    placeTrainCar(wagon1Ref.current, baseAngle + TRAIN_CAR_OFFSETS[2]);
    placeTrainCar(wagon2Ref.current, baseAngle + TRAIN_CAR_OFFSETS[3]);

    if (sparkleRef.current) {
      const active = treeBurstActive || partyMode;
      sparkleRef.current.visible = active && !motionPaused;
      if (active) {
        for (let i = 0; i < 28; i++) {
          const phase = (t * 0.8 + i / 28) % 1;
          const a = phase * Math.PI * 6 + i;
          const r = (1 - phase * 0.7) * 2.15;
          dummy.position.set(Math.cos(a) * r, 0.6 + phase * 5.6, Math.sin(a) * r);
          dummy.scale.setScalar(Math.max(0.0001, Math.sin(phase * Math.PI) * 0.11));
          dummy.updateMatrix();
          sparkleRef.current.setMatrixAt(i, dummy.matrix);
        }
        sparkleRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    if (snowmanHop > 0) {
      setSnowmanHop((h) => Math.max(0, h - delta * 2.2));
    }
  });

  const primarySnowman = SNOWMAN_PLACEMENTS[0];
  const secondarySnowman = SNOWMAN_PLACEMENTS[1];
  const pondSnowmanY = getGroundHeight(primarySnowman.x, primarySnowman.z);
  const benchY = getGroundHeight(PLAZA_BENCH_POSE.x, PLAZA_BENCH_POSE.z);

  return (
    <group name="great-tree-plaza">
      {/* Stepped LEGO Brick Pedestal for the Great Tree */}
      <mesh position={[0, 0.1, 0]} material={darkGrayMat} receiveShadow castShadow>
        <cylinderGeometry args={[1.88, 1.94, 0.2, 16]} />
      </mesh>
      <mesh position={[0, 0.26, 0]} material={lightGrayMat} receiveShadow castShadow>
        <cylinderGeometry args={[1.68, 1.72, 0.14, 16]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={whiteMat} receiveShadow>
        <cylinderGeometry args={[1.62, 1.64, LEGO_PLATE_H * 0.7, 16]} />
      </mesh>
      {pedestalStuds.map(([sx, sy, sz]) => (
        <mesh
          key={`pstud-${sx.toFixed(2)}-${sz.toFixed(2)}`}
          position={[sx, sy + LEGO_STUD_H * 0.6, sz]}
          material={whiteMat}
        >
          <cylinderGeometry args={[LEGO_STUD_R, LEGO_STUD_R, LEGO_STUD_H, 8]} />
        </mesh>
      ))}

      {/* LEGO Hero Christmas Tree */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          triggerTreeBurst();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <HeroChristmasSpruce position={[0, 0.34, 0]} treeBurstActive={treeBurstActive} />

        <pointLight
          position={[0, 3.1, 0]}
          color="#ffbe5c"
          intensity={treeBurstActive ? 14 : 6.5}
          distance={12}
          decay={1.8}
        />

        <instancedMesh ref={sparkleRef} args={[undefined, undefined, 28]} visible={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial color={[2.5, 2.0, 0.7]} toneMapped={false} />
        </instancedMesh>
      </group>

      {/* Glossy LEGO Presents Under the Tree */}
      <RealisticGift
        position={[-0.95, 0.36, 0.82]}
        rotation={[0, 0.4, 0]}
        boxColor={LEGO_COLORS.red}
        ribbonColor={LEGO_COLORS.yellow}
        scale={1.15}
      />
      <RealisticGift
        position={[1.02, 0.36, 0.72]}
        rotation={[0, -0.5, 0]}
        boxColor={LEGO_COLORS.green}
        ribbonColor={LEGO_COLORS.red}
        scale={1.2}
      />
      <RealisticGift
        position={[0.28, 0.36, 1.18]}
        rotation={[0, 0.2, 0]}
        size={[0.52, 0.28, 0.38]}
        boxColor={LEGO_COLORS.blue}
        ribbonColor={LEGO_COLORS.yellow}
      />
      <RealisticGift
        position={[-0.92, 0.36, -0.94]}
        rotation={[0, 1.1, 0]}
        boxColor={LEGO_COLORS.magenta}
        ribbonColor={LEGO_COLORS.yellow}
      />

      {/* LEGO Circular Railway Track & Brick-Built Holiday Express Train */}
      <group name="toy-train-track">
        <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]} material={darkGrayMat}>
          <torusGeometry args={[TRAIN_TRACK_RADIUS - 0.14, 0.028, 6, 72]} />
        </mesh>
        <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]} material={darkGrayMat}>
          <torusGeometry args={[TRAIN_TRACK_RADIUS + 0.14, 0.028, 6, 72]} />
        </mesh>
        {sleepers.map((s) => (
          <mesh
            key={`sleeper-${s.rotY}`}
            position={s.pos}
            rotation={[0, s.rotY, 0]}
            geometry={sleeperGeo}
            material={brownMat}
            receiveShadow
          />
        ))}

        <group
          onClick={(e) => {
            e.stopPropagation();
            triggerTrainBoost();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <group ref={locoRef}>
            <LegoTrainCar kind="locomotive" />
            <ChimneySmoke
              position={[0, 0.72, 0.18]}
              count={7}
              boosted={trainBoostActive}
              spread={0.14}
              riseHeight={1.1}
            />
          </group>
          <group ref={tenderRef}>
            <LegoTrainCar kind="tender" />
          </group>
          <group ref={wagon1Ref}>
            <LegoTrainCar kind="gifts" />
          </group>
          <group ref={wagon2Ref}>
            <LegoTrainCar kind="logs" />
          </group>
        </group>
      </group>

      {/* LEGO Winter Village Streetlamps & Park Bench */}
      {PLAZA_LAMP_PLACEMENTS.map(([lx, lz, rot]) => (
        <VictorianStreetLamp
          key={`lamp-${lx}-${lz}`}
          position={[lx, getGroundHeight(lx, lz), lz]}
          rotation={[0, rot, 0]}
          lightIntensity={2.5}
        />
      ))}

      <PhotogrammetryBench
        position={[PLAZA_BENCH_POSE.x, benchY, PLAZA_BENCH_POSE.z]}
        rotation={[0, PLAZA_BENCH_POSE.rotY, 0]}
      />

      {/* Brick-Built LEGO Snowmen */}
      <LegoSnowman
        position={[
          primarySnowman.x,
          pondSnowmanY + Math.sin(snowmanHop * Math.PI) * 0.45,
          primarySnowman.z,
        ]}
        rotationY={primarySnowman.rotY}
        onTap={() => {
          playMagicChime();
          setSnowmanHop(1);
          announceKey('toasts.snowmanWave');
        }}
      />
      <LegoSnowman
        position={[
          secondarySnowman.x,
          getGroundHeight(secondarySnowman.x, secondarySnowman.z),
          secondarySnowman.z,
        ]}
        rotationY={secondarySnowman.rotY}
      />
    </group>
  );
}

export { getLegoBrickGeometry };
