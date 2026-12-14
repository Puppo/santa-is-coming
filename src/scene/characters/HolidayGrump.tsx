import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVillage } from '../../state/villageStore';
import {
  createGrumpCaughtCurve,
  createGrumpEscapedCurve,
  createGrumpSneakCurve,
  GRUMP_PEEK_POS,
  villageCollisionWorld,
} from '../collisionSystem';
import {
  getMinifigTorsoGeometry,
  LegoClawHand,
  LegoMinifigHeadBase,
} from '../lego/LegoMinifigParts';
import { getLegoMaterial, LEGO_COLORS } from '../lego/legoKit';
import { RealisticGift } from '../RealisticGift';
import { getGroundHeight } from '../terrainMath';

/**
 * Iconic LEGO Holiday Grump Minifigure!
 * Bright green LEGO minifigure legs, trapezoidal torso, C-claw green hands,
 * red & yellow scarf bricks, cylindrical green head with slanted brows & glowing yellow eyes!
 */
export function HolidayGrump() {
  const { grumpState, catchGrump, motionPaused } = useVillage();

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

  const torsoGeo = useMemo(() => getMinifigTorsoGeometry(), []);
  const greenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.brightGreen, 'plastic'), []);
  const darkGreenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkGreen, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const yellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.yellow, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);

  const sneakCurve = useMemo(() => createGrumpSneakCurve(), []);
  const retreatCurveRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const currentPosRef = useRef<[number, number]>([GRUMP_PEEK_POS[0], GRUMP_PEEK_POS[1]]);
  const phaseStartRef = useRef(0);
  const sneakProgressRef = useRef(0);
  const lastStateRef = useRef(grumpState);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpNext = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    return () => {
      villageCollisionWorld.removeAgent('grump');
    };
  }, []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const clampedDelta = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;

    if (lastStateRef.current !== grumpState) {
      lastStateRef.current = grumpState;
      phaseStartRef.current = t;
      if (grumpState === 'sneaking' || grumpState === 'peeking') {
        sneakProgressRef.current = 0;
        retreatCurveRef.current = null;
      } else if (grumpState === 'caught') {
        retreatCurveRef.current = createGrumpCaughtCurve(
          currentPosRef.current[0],
          currentPosRef.current[1],
        );
      } else if (grumpState === 'escaped') {
        retreatCurveRef.current = createGrumpEscapedCurve(
          currentPosRef.current[0],
          currentPosRef.current[1],
        );
      }
    }

    if (grumpState === 'idle') {
      root.visible = false;
      villageCollisionWorld.removeAgent('grump');
      return;
    }

    root.visible = true;
    const elapsed = t - phaseStartRef.current;

    if (grumpState === 'peeking') {
      const [px, pz] = GRUMP_PEEK_POS;
      const pop = Math.min(1, elapsed * 1.4);
      const resolved = villageCollisionWorld.resolveAgent(
        'grump',
        px + (1 - pop) * -0.45,
        pz,
        0.34,
        30,
      );
      currentPosRef.current = [resolved.x, resolved.z];
      root.position.set(resolved.x, getGroundHeight(resolved.x, resolved.z), resolved.z);
      root.lookAt(0, 0.5, 0);
      if (bodyRef.current) {
        bodyRef.current.rotation.y = Math.sin(t * 2.5) * 0.35;
        bodyRef.current.position.y = 0;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = -0.5;
        rightArmRef.current.rotation.x = -0.5;
      }
    } else if (grumpState === 'sneaking') {
      sneakCurve.getPointAt(Math.min(1, sneakProgressRef.current), tmpPos);
      const shouldYield =
        !motionPaused && villageCollisionWorld.shouldYield('grump', tmpPos.x, tmpPos.z, 0.34, 30);
      if (!motionPaused && !shouldYield) {
        sneakProgressRef.current = Math.min(1, sneakProgressRef.current + clampedDelta / 11);
      }

      const u = motionPaused ? 0.5 : sneakProgressRef.current;
      sneakCurve.getPointAt(u, tmpPos);
      sneakCurve.getPointAt(Math.min(1, u + 0.02), tmpNext);
      const resolved = villageCollisionWorld.resolveAgent('grump', tmpPos.x, tmpPos.z, 0.34, 30);
      const blend = 1 - Math.exp(-clampedDelta * 12);
      const renderX = THREE.MathUtils.lerp(currentPosRef.current[0], resolved.x, blend);
      const renderZ = THREE.MathUtils.lerp(currentPosRef.current[1], resolved.z, blend);
      currentPosRef.current = [renderX, renderZ];

      const lookX = tmpNext.x + (resolved.x - tmpPos.x);
      const lookZ = tmpNext.z + (resolved.z - tmpPos.z);
      root.position.set(renderX, getGroundHeight(renderX, renderZ), renderZ);
      root.lookAt(lookX, getGroundHeight(lookX, lookZ), lookZ);

      const step = motionPaused || shouldYield ? 0 : Math.sin(t * 6.8);
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.abs(step) * 0.08;
        bodyRef.current.rotation.x = 0.2;
      }
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = step * 0.72;
        rightLegRef.current.rotation.x = -step * 0.72;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = -1.05;
        rightArmRef.current.rotation.x = -1.05;
      }
    } else if (grumpState === 'caught') {
      const k = Math.min(1, elapsed / 3.4);
      const curve = retreatCurveRef.current ?? createGrumpCaughtCurve(0.55, -4.35);
      curve.getPointAt(k, tmpPos);
      curve.getPointAt(Math.min(1, k + 0.03), tmpNext);
      const resolved = villageCollisionWorld.resolveAgent('grump', tmpPos.x, tmpPos.z, 0.34, 30);
      currentPosRef.current = [resolved.x, resolved.z];

      const jumpArc =
        k < 0.28 ? Math.sin((k / 0.28) * Math.PI) * 1.45 : Math.abs(Math.sin(t * 13)) * 0.16;

      root.position.set(resolved.x, getGroundHeight(resolved.x, resolved.z) + jumpArc, resolved.z);
      root.lookAt(tmpNext.x, 0.5, tmpNext.z);
      if (bodyRef.current) {
        bodyRef.current.rotation.x = 0;
        bodyRef.current.rotation.y = k < 0.35 ? k * Math.PI * 8 : 0;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.z = 1.9;
        rightArmRef.current.rotation.z = -1.9;
      }
      if (leftLegRef.current && rightLegRef.current) {
        const sprint = Math.sin(t * 18);
        leftLegRef.current.rotation.x = sprint * 0.85;
        rightLegRef.current.rotation.x = -sprint * 0.85;
      }
    } else if (grumpState === 'escaped') {
      const k = Math.min(1, elapsed / 2.6);
      const curve = retreatCurveRef.current ?? createGrumpEscapedCurve(0.55, -4.35);
      curve.getPointAt(k, tmpPos);
      curve.getPointAt(Math.min(1, k + 0.03), tmpNext);
      const resolved = villageCollisionWorld.resolveAgent('grump', tmpPos.x, tmpPos.z, 0.34, 30);
      currentPosRef.current = [resolved.x, resolved.z];

      root.position.set(resolved.x, getGroundHeight(resolved.x, resolved.z), resolved.z);
      root.lookAt(tmpNext.x, 0.5, tmpNext.z);
      if (bodyRef.current) {
        bodyRef.current.rotation.y = 0;
        bodyRef.current.rotation.x = 0.1;
      }
    }
  });

  return (
    <group
      ref={rootRef}
      name="holiday-grump"
      visible={false}
      onClick={(e) => {
        e.stopPropagation();
        catchGrump();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.3, 14]} />
        <meshBasicMaterial color="#0b172c" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      <group ref={bodyRef} scale={1.08}>
        {/* Hip Block */}
        <mesh position={[0, 0.35, 0]} material={greenMat} castShadow>
          <boxGeometry args={[0.37, 0.1, 0.19]} />
        </mesh>

        {/* Blocky Green LEGO Legs & Red Boots */}
        {[-0.1, 0.1].map((lx, idx) => (
          <group
            key={`leg-${lx}`}
            ref={idx === 0 ? leftLegRef : rightLegRef}
            position={[lx, 0.33, 0]}
          >
            <mesh position={[0, -0.11, 0]} material={greenMat} castShadow>
              <boxGeometry args={[0.16, 0.21, 0.17]} />
            </mesh>
            <mesh position={[0, -0.25, 0.025]} material={redMat} castShadow>
              <boxGeometry args={[0.165, 0.1, 0.23]} />
            </mesh>
          </group>
        ))}

        {/* Trapezoidal Green LEGO Torso & Crooked Scarf */}
        <mesh
          geometry={torsoGeo}
          position={[0, 0.39, 0]}
          material={greenMat}
          castShadow
          receiveShadow
        />
        <mesh position={[0, 0.81, 0]} material={redMat} castShadow>
          <boxGeometry args={[0.34, 0.075, 0.23]} />
        </mesh>
        <mesh position={[0.12, 0.67, 0.12]} rotation={[0.1, 0, -0.2]} material={yellowMat}>
          <boxGeometry args={[0.09, 0.24, 0.04]} />
        </mesh>

        {/* Sneaky LEGO Arms & Green C-Claws */}
        <group ref={leftArmRef} position={[-0.21, 0.75, 0]}>
          <mesh position={[-0.02, -0.11, 0]} rotation={[0, 0, 0.12]} material={greenMat} castShadow>
            <boxGeometry args={[0.095, 0.23, 0.1]} />
          </mesh>
          <LegoClawHand color={LEGO_COLORS.brightGreen} position={[-0.04, -0.24, 0.04]} />
        </group>
        <group ref={rightArmRef} position={[0.21, 0.75, 0]}>
          <mesh position={[0.02, -0.11, 0]} rotation={[0, 0, -0.12]} material={greenMat} castShadow>
            <boxGeometry args={[0.095, 0.23, 0.1]} />
          </mesh>
          <LegoClawHand color={LEGO_COLORS.brightGreen} position={[0.04, -0.24, 0.04]} />
        </group>

        {/* Stolen LEGO Present while Sneaking */}
        {grumpState === 'sneaking' && (
          <RealisticGift
            position={[0, 0.56, 0.34]}
            scale={0.8}
            rotation={[0.2, 0.5, 0.1]}
            boxColor={LEGO_COLORS.red}
            ribbonColor={LEGO_COLORS.yellow}
          />
        )}

        {/* Cylindrical Green LEGO Head + Spiky Hair Tuft + Glowing Mischievous Eyes */}
        <group position={[0, 0.97, 0]}>
          <LegoMinifigHeadBase color={LEGO_COLORS.brightGreen} />
          <mesh position={[0, 0.21, 0]} rotation={[-0.15, 0, 0.15]} material={darkGreenMat}>
            <coneGeometry args={[0.07, 0.15, 6]} />
          </mesh>
          {[-0.16, 0.16].map((ex, i) => (
            <mesh
              key={`ear-${ex}`}
              position={[ex, 0.02, 0]}
              rotation={[0, 0, i === 0 ? 1.1 : -1.1]}
              material={greenMat}
            >
              <coneGeometry args={[0.045, 0.12, 6]} />
            </mesh>
          ))}
          {[-0.055, 0.055].map((ex, i) => (
            <group key={`eye-${ex}`} position={[ex, 0.03, 0.145]}>
              <mesh>
                <boxGeometry args={[0.048, 0.048, 0.02]} />
                <meshBasicMaterial color={[2.2, 1.9, 0.3]} toneMapped={false} />
              </mesh>
              <mesh position={[0, 0, 0.015]} material={blackMat}>
                <boxGeometry args={[0.022, 0.022, 0.012]} />
              </mesh>
              <mesh
                position={[0, 0.038, 0.012]}
                rotation={[0, 0, i === 0 ? -0.35 : 0.35]}
                material={darkGreenMat}
              >
                <boxGeometry args={[0.075, 0.018, 0.02]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, -0.055, 0.145]} material={darkGreenMat}>
            <boxGeometry args={[0.11, 0.022, 0.015]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
