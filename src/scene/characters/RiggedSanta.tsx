import { useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { christmasAudioEngine } from '../../audio/audioEngine';
import { playSleighBells } from '../../audio/soundEffects';
import { useVillage } from '../../state/villageStore';
import { createSantaPatrolCurve, villageCollisionWorld } from '../collisionSystem';
import {
  getMinifigTorsoGeometry,
  LegoClawHand,
  LegoMinifigHeadBase,
} from '../lego/LegoMinifigParts';
import { getLegoMaterial, LEGO_COLORS } from '../lego/legoKit';
import { getGroundHeight } from '../terrainMath';

interface SantaFigureProps {
  showContactShadow?: boolean;
  leftArmRef?: RefObject<THREE.Group | null>;
  rightArmRef?: RefObject<THREE.Group | null>;
  leftLegRef?: RefObject<THREE.Group | null>;
  rightLegRef?: RefObject<THREE.Group | null>;
  headRef?: RefObject<THREE.Group | null>;
}

/**
 * Iconic LEGO Santa Minifigure!
 * Blocky red legs + black boots, trapezoidal red torso with white fur trim & gold buckle,
 * C-claw white mittens, classic yellow LEGO head, molded white LEGO beard & Santa hat.
 */
function SantaFigure({
  showContactShadow = true,
  leftArmRef,
  rightArmRef,
  leftLegRef,
  rightLegRef,
  headRef,
}: SantaFigureProps) {
  const torsoGeo = useMemo(() => getMinifigTorsoGeometry(), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);

  return (
    <group scale={1.15}>
      {showContactShadow && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.34, 16]} />
          <meshBasicMaterial color="#0b172c" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}

      {/* LEGO Hip Block */}
      <mesh position={[0, 0.36, 0]} material={redMat} castShadow>
        <boxGeometry args={[0.38, 0.1, 0.2]} />
      </mesh>

      {/* Iconic Blocky LEGO Legs + Black Boot Feet */}
      {[-0.1, 0.1].map((lx, i) => (
        <group key={`boot-${lx}`} ref={i === 0 ? leftLegRef : rightLegRef} position={[lx, 0.34, 0]}>
          <mesh position={[0, -0.12, 0]} material={redMat} castShadow>
            <boxGeometry args={[0.165, 0.22, 0.18]} />
          </mesh>
          {/* Black LEGO boot base & stepped toe */}
          <mesh position={[0, -0.27, 0.025]} material={blackMat} castShadow>
            <boxGeometry args={[0.168, 0.11, 0.24]} />
          </mesh>
        </group>
      ))}

      {/* Classic Trapezoidal LEGO Minifigure Torso */}
      <mesh geometry={torsoGeo} position={[0, 0.4, 0]} material={redMat} castShadow receiveShadow />
      {/* White Fur Coat Hem & Center Placket */}
      <mesh position={[0, 0.43, 0.115]} material={whiteMat}>
        <boxGeometry args={[0.42, 0.065, 0.03]} />
      </mesh>
      <mesh position={[0, 0.62, 0.112]} material={whiteMat}>
        <boxGeometry args={[0.075, 0.36, 0.025]} />
      </mesh>
      {/* Black Belt & Pearl Gold Buckle */}
      <mesh position={[0, 0.51, 0]} material={blackMat}>
        <boxGeometry args={[0.42, 0.075, 0.23]} />
      </mesh>
      <mesh position={[0, 0.51, 0.12]} material={goldMat}>
        <boxGeometry args={[0.11, 0.095, 0.03]} />
      </mesh>

      {/* LEGO Minifigure Arms & C-Claw White Mittens */}
      <group ref={leftArmRef} position={[-0.22, 0.76, 0]}>
        <mesh position={[-0.02, -0.11, 0]} rotation={[0, 0, 0.12]} material={redMat} castShadow>
          <boxGeometry args={[0.1, 0.24, 0.11]} />
        </mesh>
        <LegoClawHand color={LEGO_COLORS.white} position={[-0.04, -0.25, 0.04]} />
      </group>
      <group ref={rightArmRef} position={[0.22, 0.76, 0]}>
        <mesh position={[0.02, -0.11, 0]} rotation={[0, 0, -0.12]} material={redMat} castShadow>
          <boxGeometry args={[0.1, 0.24, 0.11]} />
        </mesh>
        <LegoClawHand color={LEGO_COLORS.white} position={[0.04, -0.25, 0.04]} />
      </group>

      {/* Classic Yellow Cylindrical LEGO Head + Molded Beard + Santa Hat */}
      <group ref={headRef} position={[0, 0.98, 0]}>
        <LegoMinifigHeadBase color={LEGO_COLORS.yellow} />

        {/* Classic Printed Black Dot Eyes & Gold Glasses */}
        {[-0.055, 0.055].map((ex) => (
          <group key={`eye-${ex}`} position={[ex, 0.03, 0.145]}>
            <mesh material={blackMat}>
              <cylinderGeometry args={[0.02, 0.02, 0.015, 8]} />
            </mesh>
            <mesh position={[0, 0, 0.008]} material={goldMat}>
              <torusGeometry args={[0.032, 0.006, 6, 12]} />
            </mesh>
          </group>
        ))}

        {/* Molded LEGO White Santa Beard & Mustache */}
        <mesh position={[0, -0.14, 0.12]} material={whiteMat} castShadow>
          <boxGeometry args={[0.28, 0.2, 0.12]} />
        </mesh>
        <mesh position={[0, -0.26, 0.11]} material={whiteMat} castShadow>
          <boxGeometry args={[0.2, 0.1, 0.1]} />
        </mesh>
        <mesh position={[0, -0.04, 0.165]} material={whiteMat}>
          <boxGeometry args={[0.19, 0.055, 0.05]} />
        </mesh>

        {/* Classic LEGO Molded Santa Hat */}
        <mesh position={[0, 0.115, 0]} material={whiteMat} castShadow>
          <cylinderGeometry args={[0.17, 0.175, 0.07, 16]} />
        </mesh>
        <mesh position={[0, 0.25, -0.03]} rotation={[-0.25, 0, 0]} material={redMat} castShadow>
          <coneGeometry args={[0.16, 0.3, 14]} />
        </mesh>
        <mesh position={[0, 0.38, -0.1]} material={whiteMat}>
          <sphereGeometry args={[0.052, 10, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Seated LEGO Santa holding reins and waving from the flying sleigh during test flights.
 */
export function SleighSanta() {
  const { sleighFlightActive, motionPaused } = useVillage();
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const reinGeometries = useMemo(
    () =>
      [-1, 1].map((side) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.28, 0.94, 0.62),
          new THREE.Vector3(side * 0.26, 0.86, 1.06),
          new THREE.Vector3(side * 0.45, 0.56, 1.18),
        ]);
        return new THREE.TubeGeometry(curve, 14, 0.016, 6, false);
      }),
    [],
  );
  const reinMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);

  useFrame((state) => {
    if (!sleighFlightActive) return;
    const t = state.clock.elapsedTime;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = -1.2;
      rightLegRef.current.rotation.x = -1.2;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -0.98 + (motionPaused ? 0 : Math.sin(t * 7) * 0.08);
      leftArmRef.current.rotation.z = 0.16;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = -2.28 + (motionPaused ? 0 : Math.sin(t * 9.5) * 0.34);
      rightArmRef.current.rotation.x = -0.32;
    }
    if (headRef.current) {
      headRef.current.rotation.y = motionPaused ? 0 : Math.sin(t * 2.4) * 0.24;
      headRef.current.rotation.x = -0.06;
    }
  });

  return (
    <group name="sleigh-santa" visible={sleighFlightActive}>
      <group position={[0, 0.32, 0.36]} scale={1.04}>
        <SantaFigure
          showContactShadow={false}
          leftArmRef={leftArmRef}
          rightArmRef={rightArmRef}
          leftLegRef={leftLegRef}
          rightLegRef={rightLegRef}
          headRef={headRef}
        />
      </group>
      {reinGeometries.map((geo, idx) => (
        <mesh key={`rein-${idx === 0 ? 'left' : 'right'}`} geometry={geo} material={reinMat} />
      ))}
    </group>
  );
}

export function RiggedSanta() {
  const { motionPaused, partyMode, sleighFlightActive, announceKey } = useVillage();

  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0.1);
  const waveBurstRef = useRef(0);

  const patrolCurve = useMemo(() => createSantaPatrolCurve(), []);
  const smoothedPosRef = useRef<[number, number] | null>(null);
  const yawRef = useRef<number | null>(null);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpNext = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    return () => {
      villageCollisionWorld.removeAgent('santa');
    };
  }, []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const clampedDelta = Math.min(delta, 0.1);
    if (waveBurstRef.current > 0) {
      waveBurstRef.current = Math.max(0, waveBurstRef.current - clampedDelta * 0.7);
    }

    root.visible = !sleighFlightActive;
    if (sleighFlightActive) {
      villageCollisionWorld.removeAgent('santa');
      return;
    }

    patrolCurve.getPointAt(progressRef.current, tmpPos);
    const shouldYield =
      !motionPaused && villageCollisionWorld.shouldYield('santa', tmpPos.x, tmpPos.z, 0.4, 60);

    if (!motionPaused && !shouldYield) {
      progressRef.current = (progressRef.current + clampedDelta * 0.042) % 1;
    }

    const u = progressRef.current;
    patrolCurve.getPointAt(u, tmpPos);
    patrolCurve.getPointAt((u + 0.012) % 1, tmpNext);

    const resolved = villageCollisionWorld.resolveAgent('santa', tmpPos.x, tmpPos.z, 0.4, 60);
    const prevX = smoothedPosRef.current ? smoothedPosRef.current[0] : resolved.x;
    const prevZ = smoothedPosRef.current ? smoothedPosRef.current[1] : resolved.z;
    if (!smoothedPosRef.current) {
      smoothedPosRef.current = [resolved.x, resolved.z];
    } else {
      const blend = 1 - Math.exp(-clampedDelta * 12);
      smoothedPosRef.current[0] = THREE.MathUtils.lerp(
        smoothedPosRef.current[0],
        resolved.x,
        blend,
      );
      smoothedPosRef.current[1] = THREE.MathUtils.lerp(
        smoothedPosRef.current[1],
        resolved.z,
        blend,
      );
    }
    const [renderX, renderZ] = smoothedPosRef.current;
    const moveDx = renderX - prevX;
    const moveDz = renderZ - prevZ;

    const t = state.clock.elapsedTime;
    const stride = motionPaused || shouldYield ? 0 : Math.sin(t * 5.2);
    const groundY = getGroundHeight(renderX, renderZ);
    const lookX = tmpNext.x + (resolved.x - tmpPos.x);
    const lookZ = tmpNext.z + (resolved.z - tmpPos.z);

    const bounce =
      partyMode && !motionPaused ? Math.abs(Math.sin(t * 4.5)) * 0.14 : Math.abs(stride) * 0.04;
    root.position.set(renderX, groundY + bounce, renderZ);

    const targetYaw =
      Math.hypot(moveDx, moveDz) > 0.002
        ? Math.atan2(moveDx, moveDz)
        : Math.atan2(lookX - renderX, lookZ - renderZ);
    if (yawRef.current === null) {
      yawRef.current = targetYaw;
    } else {
      let diff = ((targetYaw - yawRef.current + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      yawRef.current += diff * (1 - Math.exp(-clampedDelta * 10));
    }
    root.rotation.set(0, yawRef.current, 0);

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = stride * 0.48;
      rightLegRef.current.rotation.x = -stride * 0.48;
    }
    if (leftArmRef.current && rightArmRef.current) {
      const bands = christmasAudioEngine.bands;
      if (waveBurstRef.current > 0) {
        rightArmRef.current.rotation.z = -2.2 + Math.sin(t * 14) * 0.35;
        leftArmRef.current.rotation.x = -stride * 0.3;
      } else if (partyMode && !motionPaused) {
        rightArmRef.current.rotation.z = -1.1 - bands.mid * 0.6;
        leftArmRef.current.rotation.z = 1.1 + bands.mid * 0.6;
      } else {
        rightArmRef.current.rotation.z = -0.15;
        leftArmRef.current.rotation.z = 0.15;
        rightArmRef.current.rotation.x = stride * 0.38;
        leftArmRef.current.rotation.x = -stride * 0.38;
      }
    }
  });

  return (
    <group
      ref={rootRef}
      name="rigged-santa"
      onClick={(e) => {
        e.stopPropagation();
        waveBurstRef.current = 1;
        playSleighBells();
        announceKey('toasts.santaWave');
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <SantaFigure
        showContactShadow
        leftArmRef={leftArmRef}
        rightArmRef={rightArmRef}
        leftLegRef={leftLegRef}
        rightLegRef={rightLegRef}
      />
    </group>
  );
}
