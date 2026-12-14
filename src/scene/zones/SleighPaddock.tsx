import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVillage } from '../../state/villageStore';
import { ReindeerHerd } from '../characters/ReindeerHerd';
import { SleighSanta } from '../characters/RiggedSanta';
import {
  PADDOCK_GIFT_PLACEMENTS,
  SLEIGH_LAMP_PLACEMENTS,
  villageCollisionWorld,
} from '../collisionSystem';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
  LEGO_PLATE_H,
} from '../lego/legoKit';
import { VictorianStreetLamp, WarmWoodenLantern } from '../PolyHavenProp';
import { RealisticGift } from '../RealisticGift';
import { BASE_ROT_Y, createSleighFlightTrack, PADDOCK_X, PADDOCK_Z } from '../sleighFlightPath';
import { getGroundHeight } from '../terrainMath';

function trailSmoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Brick-built LEGO Paddock Fence (reddish-brown round brick posts with studs + nougat tile rails).
 */
function LegoPaddockFence({ position }: { position: [number, number, number] }) {
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const nougatMat = useMemo(() => getLegoMaterial(LEGO_COLORS.mediumNougat, 'plastic'), []);
  const postGeo = useMemo(() => getLegoRoundBrickGeometry(0.65, 6.4, true, 10), []);
  const railGeo = useMemo(
    () => buildCustomLegoBoxGeometry(1.9, LEGO_PLATE_H * 0.9, 0.12, true, 0.32),
    [],
  );

  return (
    <group position={position}>
      {[-0.85, 0.85].map((px) => (
        <mesh
          key={`post-${px}`}
          position={[px, 0, 0]}
          geometry={postGeo}
          material={brownMat}
          castShadow
          receiveShadow
        />
      ))}
      {[0.24, 0.54].map((ry) => (
        <mesh
          key={`rail-${ry}`}
          position={[0, ry, 0]}
          geometry={railGeo}
          material={nougatMat}
          castShadow
        />
      ))}
    </group>
  );
}

export function SleighPaddock() {
  const { sleighFlightActive, triggerSleighFlight, motionPaused } = useVillage();
  const rigRef = useRef<THREE.Group>(null);
  const flightProgressRef = useRef(0);
  const trailRef = useRef<THREE.InstancedMesh>(null);

  const paddockY = getGroundHeight(PADDOCK_X, PADDOCK_Z);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  // Glossy LEGO ABS materials for Santa's Sleigh (Set #40499 inspired)
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const darkRedMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkRed, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const tanMat = useMemo(() => getLegoMaterial(LEGO_COLORS.tan, 'plastic'), []);

  const floorGeo = useMemo(
    () => buildCustomLegoBoxGeometry(1.32, LEGO_PLATE_H * 1.2, 2.08, true),
    [],
  );
  const seatGeo = useMemo(() => buildCustomLegoBoxGeometry(1.16, 0.22, 0.66, true), []);
  const backLowerGeo = useMemo(() => buildCustomLegoBoxGeometry(1.36, 0.44, 0.22, true), []);
  const backUpperGeo = useMemo(() => buildCustomLegoBoxGeometry(1.36, 0.34, 0.18, true), []);
  const dashGeo = useMemo(() => buildCustomLegoBoxGeometry(1.36, 0.42, 0.2, true), []);
  const sideBaseGeo = useMemo(() => buildCustomLegoBoxGeometry(0.18, 0.34, 2.08, true), []);
  const sideRearGeo = useMemo(() => buildCustomLegoBoxGeometry(0.18, 0.38, 0.86, true), []);
  const sideFrontGeo = useMemo(() => buildCustomLegoBoxGeometry(0.18, 0.28, 0.64, true), []);
  const goldTrimGeo = useMemo(() => buildCustomLegoBoxGeometry(0.2, 0.08, 2.12, true), []);
  const sackBaseGeo = useMemo(() => getLegoBrickGeometry(3, 3, 2, true, 8), []);
  const sackTopGeo = useMemo(() => getLegoRoundBrickGeometry(2, 2, true, 10), []);

  // Brick-built stepped LEGO gold runner skis
  const runnerGeo = useMemo(() => {
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, -1.25),
      new THREE.Vector3(0, 0.08, -0.92),
      new THREE.Vector3(0, 0.08, 0.88),
      new THREE.Vector3(0, 0.2, 1.24),
      new THREE.Vector3(0, 0.46, 1.44),
      new THREE.Vector3(0, 0.54, 1.22),
    ]);
    return new THREE.TubeGeometry(rCurve, 20, 0.042, 6, false);
  }, []);

  const flightTrack = useMemo(() => createSleighFlightTrack(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;

    let currentSampleHeight = 0;
    if (sleighFlightActive) {
      if (!motionPaused) {
        flightProgressRef.current = Math.min(1, flightProgressRef.current + delta / 10.4);
      }
      const sample = flightTrack.sampleCarriagePose(
        flightProgressRef.current,
        0,
        rig.position,
        rig.quaternion,
      );
      currentSampleHeight = sample.heightAboveGround;
    } else {
      flightProgressRef.current = 0;
      flightTrack.sampleCarriagePose(0, 0, rig.position, rig.quaternion);
    }

    villageCollisionWorld.updateSleighFlight(
      sleighFlightActive,
      flightProgressRef.current,
      flightTrack,
    );

    if (trailRef.current) {
      const trailFade = trailSmoothstep(0.05, 0.45, currentSampleHeight);
      trailRef.current.visible = sleighFlightActive && !motionPaused && trailFade > 0.01;
      if (trailRef.current.visible) {
        const t = state.clock.elapsedTime;
        const maxTrailU = Math.min(
          1,
          (flightProgressRef.current * flightTrack.travelLength) / flightTrack.totalLength,
        );
        for (let i = 0; i < 24; i++) {
          const lag = (t * 1.6 + i / 24) % 1;
          const uTrail = Math.max(0, maxTrailU - lag * 0.14);
          flightTrack.curve.getPointAt(uTrail, tmpPos);
          dummy.position.set(
            tmpPos.x + Math.sin(i * 3.1 + t * 4) * 0.38,
            tmpPos.y + 0.35 + Math.cos(i * 2.4) * 0.25,
            tmpPos.z + Math.cos(i * 1.9 + t * 4) * 0.38,
          );
          dummy.scale.setScalar(Math.max(0.0001, (1 - lag) * 0.14 * trailFade));
          dummy.quaternion.copy(tmpQuat);
          dummy.updateMatrix();
          trailRef.current.setMatrixAt(i, dummy.matrix);
        }
        trailRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="sleigh-paddock">
      {/* LEGO Paddock Fence & Streetlamps */}
      {[-2.8, -0.9, 1.0].map((fx) => (
        <LegoPaddockFence
          key={`fence-${fx}`}
          position={[PADDOCK_X + fx, getGroundHeight(PADDOCK_X + fx, 11.6), 11.6]}
        />
      ))}
      {SLEIGH_LAMP_PLACEMENTS.map(([lx, lz]) => (
        <VictorianStreetLamp
          key={`sleigh-lamp-${lx}-${lz}`}
          position={[lx, getGroundHeight(lx, lz), lz]}
          lightIntensity={2.8}
        />
      ))}

      {/* Shared warm paddock illumination for the sleigh & reindeer team */}
      <pointLight
        position={[-1.0, 2.8, 8.8]}
        color="#ffaf54"
        intensity={6.5}
        distance={12}
        decay={1.8}
      />

      {/* LEGO Presents on the Snow Waiting to be Loaded */}
      {PADDOCK_GIFT_PLACEMENTS.map((gift) => (
        <RealisticGift
          key={`paddock-gift-${gift.x}-${gift.z}`}
          position={[gift.x, getGroundHeight(gift.x, gift.z), gift.z]}
          boxColor={gift.boxColor}
          ribbonColor={LEGO_COLORS.yellow}
          rotation={[0, gift.rotationY, 0]}
          scale={gift.scale}
        />
      ))}

      {/* Brick-Built LEGO Santa's Sleigh + 6 LEGO Reindeer */}
      <group
        ref={rigRef}
        position={[PADDOCK_X, paddockY + 0.03, PADDOCK_Z]}
        rotation={[0, BASE_ROT_Y, 0]}
      >
        <group
          name="santas-sleigh"
          onClick={(e) => {
            e.stopPropagation();
            triggerSleighFlight();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Pearl Gold LEGO Runners & Brick Struts */}
          {[-0.6, 0.6].map((rx) => (
            <group key={`runner-${rx}`} position={[rx, 0, 0]}>
              <mesh geometry={runnerGeo} material={goldMat} castShadow />
              {[-0.68, 0.05, 0.72].map((sz) => (
                <mesh key={`strut-${sz}`} position={[0, 0.21, sz]} material={goldMat} castShadow>
                  <boxGeometry args={[0.08, 0.26, 0.08]} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Studded Brown LEGO Sleigh Floorboard */}
          <mesh
            position={[0, 0.29, 0.02]}
            geometry={floorGeo}
            material={brownMat}
            castShadow
            receiveShadow
          />

          {/* Stepped Bright Red LEGO Side Panels + Pearl Gold Trim Tiles */}
          {[-0.64, 0.64].map((px) => (
            <group key={`panel-${px}`} position={[px, 0.34, 0]}>
              <mesh
                position={[0, 0, 0]}
                geometry={sideBaseGeo}
                material={redMat}
                castShadow
                receiveShadow
              />
              <mesh
                position={[0, 0.34, -0.62]}
                geometry={sideRearGeo}
                material={redMat}
                castShadow
              />
              <mesh
                position={[0, 0.34, 0.72]}
                geometry={sideFrontGeo}
                material={redMat}
                castShadow
              />
              <mesh position={[0, 0.28, 0]} geometry={goldTrimGeo} material={goldMat} castShadow />
            </group>
          ))}

          {/* Stepped LEGO High Backrest & Front Dashboard */}
          <mesh position={[0, 0.36, -0.96]} geometry={backLowerGeo} material={redMat} castShadow />
          <mesh position={[0, 0.8, -1.04]} geometry={backUpperGeo} material={goldMat} castShadow />
          <mesh position={[0, 0.36, 1.0]} geometry={dashGeo} material={redMat} castShadow />

          {/* Tan Studded LEGO Seat Bench */}
          <mesh position={[0, 0.44, 0.28]} geometry={seatGeo} material={tanMat} castShadow />

          {/* LEGO Minifigure Santa seated at the reins during Sleigh Test Flights */}
          <SleighSanta />

          {/* Brick-Built Dark Red Toy Sack + LEGO Presents */}
          <group position={[0, 0.45, -0.54]}>
            <mesh geometry={sackBaseGeo} material={darkRedMat} castShadow />
            <mesh position={[0, 0.38, 0]} geometry={sackTopGeo} material={darkRedMat} castShadow />
          </group>
          <RealisticGift
            position={[-0.28, 0.5, -0.1]}
            boxColor={LEGO_COLORS.green}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.78}
            rotation={[0, 0.4, 0]}
          />
          <RealisticGift
            position={[0.26, 0.5, -0.18]}
            boxColor={LEGO_COLORS.blue}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.8}
          />
          <RealisticGift
            position={[0.02, 0.78, -0.2]}
            boxColor={LEGO_COLORS.red}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.72}
            rotation={[0, -0.5, 0]}
          />

          {/* Brick-Built LEGO Lantern Mounted on Sleigh Bow */}
          <WarmWoodenLantern position={[0.64, 0.78, 1.0]} lightIntensity={2.2} />
        </group>
      </group>

      <ReindeerHerd
        sleighFlightActive={sleighFlightActive}
        flightProgressRef={flightProgressRef}
        flightTrack={flightTrack}
        sleighRigRef={rigRef}
      />

      {/* Golden LEGO Stud Stardust Flight Trail */}
      <instancedMesh
        ref={trailRef}
        args={[undefined, undefined, 24]}
        visible={false}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={[2.8, 2.2, 0.75]} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
