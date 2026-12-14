import { useFrame } from '@react-three/fiber';
import { type RefObject, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { christmasAudioEngine } from '../../audio/audioEngine';
import { useVillage } from '../../state/villageStore';
import {
  getMinifigTorsoGeometry,
  LegoClawHand,
  LegoMinifigHeadBase,
} from '../lego/LegoMinifigParts';
import { getLegoMaterial, LEGO_COLORS } from '../lego/legoKit';
import { RealisticGift } from '../RealisticGift';

export type ElfActivity = 'walk' | 'carry' | 'tinker' | 'dance';

interface RiggedElfProps {
  tunicColor?: string;
  hatColor?: string;
  activity?: ElfActivity;
  carryGiftColor?: string;
  phase?: number;
  yieldingRef?: RefObject<boolean>;
  onTap?: () => void;
}

/**
 * Iconic LEGO Christmas Elf Minifigure (short LEGO legs, trapezoidal tunic torso,
 * yellow C-claw hands, classic yellow cylindrical head with pointy elf ears & pointed hat).
 */
export function RiggedElf({
  tunicColor = LEGO_COLORS.green,
  hatColor = LEGO_COLORS.red,
  activity = 'walk',
  carryGiftColor,
  phase = 0,
  yieldingRef,
  onTap,
}: RiggedElfProps) {
  const { motionPaused, partyMode } = useVillage();

  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const joySpinRef = useRef(0);

  const torsoGeo = useMemo(() => getMinifigTorsoGeometry(), []);
  const tunicMat = useMemo(() => getLegoMaterial(tunicColor, 'plastic'), [tunicColor]);
  const hatMat = useMemo(() => getLegoMaterial(hatColor, 'plastic'), [hatColor]);
  const legMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const bootMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBrown, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const yellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.yellow, 'plastic'), []);
  const cheekMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pink, 'plastic'), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + phase;
    const bands = christmasAudioEngine.bands;

    if (joySpinRef.current > 0) {
      joySpinRef.current = Math.max(0, joySpinRef.current - delta * 2.2);
    }

    if (
      !bodyRef.current ||
      !leftArmRef.current ||
      !rightArmRef.current ||
      !leftLegRef.current ||
      !rightLegRef.current ||
      !headRef.current
    ) {
      return;
    }

    if (motionPaused && joySpinRef.current === 0) return;

    const spinJump = Math.sin(joySpinRef.current * Math.PI);
    const grooveBoost = partyMode ? 1 + bands.energy * 0.7 : 1;

    if (activity === 'walk' || activity === 'carry') {
      const isYielding = Boolean(yieldingRef?.current);
      const stride = isYielding ? 0 : Math.sin(t * 7.5);
      bodyRef.current.position.y = Math.abs(stride) * 0.05 + spinJump * 0.45;
      bodyRef.current.rotation.y = joySpinRef.current * Math.PI * 2;
      bodyRef.current.rotation.z = isYielding ? 0 : Math.cos(t * 7.5) * 0.04;

      leftLegRef.current.rotation.x = stride * 0.58;
      rightLegRef.current.rotation.x = -stride * 0.58;

      if (activity === 'carry') {
        leftArmRef.current.rotation.x = -0.95;
        rightArmRef.current.rotation.x = -0.95;
      } else {
        leftArmRef.current.rotation.x = -stride * 0.52;
        rightArmRef.current.rotation.x = stride * 0.52;
      }
      headRef.current.rotation.y =
        Math.sin(t * (isYielding ? 2.4 : 1.8)) * (isYielding ? 0.28 : 0.14);
    } else if (activity === 'tinker') {
      const tap = Math.sin(t * 9.0);
      bodyRef.current.position.y = spinJump * 0.45;
      bodyRef.current.rotation.y = joySpinRef.current * Math.PI * 2;
      leftLegRef.current.rotation.x = 0;
      rightLegRef.current.rotation.x = 0;
      rightArmRef.current.rotation.x = -0.75 + tap * 0.55;
      leftArmRef.current.rotation.x = -0.55;
      headRef.current.rotation.x = 0.14 + Math.abs(tap) * 0.08;
    } else {
      const bounce = Math.abs(Math.sin(t * 5.2 * grooveBoost));
      bodyRef.current.position.y = bounce * (partyMode ? 0.16 : 0.08) + spinJump * 0.48;
      bodyRef.current.rotation.y = joySpinRef.current * Math.PI * 2 + Math.sin(t * 2.5) * 0.22;
      leftArmRef.current.rotation.z = 0.45 + Math.sin(t * 5.2) * 0.4;
      rightArmRef.current.rotation.z = -0.45 - Math.sin(t * 5.2) * 0.4;
      leftArmRef.current.rotation.x = -0.6;
      rightArmRef.current.rotation.x = -0.6;
      leftLegRef.current.rotation.x = Math.sin(t * 5.2) * 0.22;
      rightLegRef.current.rotation.x = -Math.sin(t * 5.2) * 0.22;
    }
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        joySpinRef.current = 1;
        onTap?.();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Grounded Contact Shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 14]} />
        <meshBasicMaterial color="#0b172c" transparent opacity={0.26} depthWrite={false} />
      </mesh>

      <group ref={bodyRef} scale={0.86}>
        {/* LEGO Hip Block */}
        <mesh position={[0, 0.29, 0]} material={tunicMat} castShadow>
          <boxGeometry args={[0.36, 0.09, 0.19]} />
        </mesh>

        {/* Short Blocky LEGO Elf Legs */}
        {[-0.095, 0.095].map((lx, idx) => (
          <group
            key={`leg-${lx}`}
            ref={idx === 0 ? leftLegRef : rightLegRef}
            position={[lx, 0.26, 0]}
          >
            <mesh position={[0, -0.09, 0]} material={legMat} castShadow>
              <boxGeometry args={[0.155, 0.16, 0.17]} />
            </mesh>
            <mesh position={[0, -0.2, 0.025]} material={bootMat} castShadow>
              <boxGeometry args={[0.158, 0.09, 0.22]} />
            </mesh>
          </group>
        ))}

        {/* Trapezoidal LEGO Minifigure Tunic Torso & Gold Buckle Belt */}
        <mesh
          geometry={torsoGeo}
          position={[0, 0.33, 0]}
          material={tunicMat}
          castShadow
          receiveShadow
        />
        <mesh position={[0, 0.44, 0]} material={blackMat}>
          <boxGeometry args={[0.41, 0.065, 0.22]} />
        </mesh>
        <mesh position={[0, 0.44, 0.115]} material={goldMat}>
          <boxGeometry args={[0.095, 0.08, 0.025]} />
        </mesh>
        {/* White LEGO Collar */}
        <mesh position={[0, 0.75, 0]} material={whiteMat}>
          <boxGeometry args={[0.32, 0.055, 0.21]} />
        </mesh>

        {/* LEGO Minifigure Arms & Yellow C-Claw Hands */}
        <group ref={leftArmRef} position={[-0.21, 0.69, 0]}>
          <mesh position={[-0.02, -0.1, 0]} rotation={[0, 0, 0.12]} material={tunicMat} castShadow>
            <boxGeometry args={[0.095, 0.22, 0.1]} />
          </mesh>
          <LegoClawHand color={LEGO_COLORS.yellow} position={[-0.04, -0.23, 0.04]} scale={0.94} />
        </group>
        <group ref={rightArmRef} position={[0.21, 0.69, 0]}>
          <mesh position={[0.02, -0.1, 0]} rotation={[0, 0, -0.12]} material={tunicMat} castShadow>
            <boxGeometry args={[0.095, 0.22, 0.1]} />
          </mesh>
          <LegoClawHand color={LEGO_COLORS.yellow} position={[0.04, -0.23, 0.04]} scale={0.94} />
        </group>

        {/* Carried LEGO Present Box */}
        {activity === 'carry' && carryGiftColor && (
          <RealisticGift
            position={[0, 0.48, 0.28]}
            scale={0.76}
            boxColor={carryGiftColor}
            ribbonColor={LEGO_COLORS.yellow}
          />
        )}

        {/* Classic LEGO Yellow Cylindrical Head + Pointy Ears + Pointed Elf Hat */}
        <group ref={headRef} position={[0, 0.91, 0]}>
          <LegoMinifigHeadBase color={LEGO_COLORS.yellow} />

          {/* Pointy LEGO Elf Ears */}
          {[-0.16, 0.16].map((ex, i) => (
            <mesh
              key={`ear-${ex}`}
              position={[ex, 0.02, 0]}
              rotation={[0, 0, i === 0 ? 1.0 : -1.0]}
              material={yellowMat}
            >
              <coneGeometry args={[0.042, 0.11, 6]} />
            </mesh>
          ))}

          {/* Printed LEGO Dot Eyes, Rosy Cheeks & Happy Smile */}
          {[-0.052, 0.052].map((ex) => (
            <group key={`eye-${ex}`}>
              <mesh position={[ex, 0.03, 0.145]} rotation={[Math.PI / 2, 0, 0]} material={blackMat}>
                <cylinderGeometry args={[0.022, 0.022, 0.015, 8]} />
              </mesh>
              <mesh
                position={[ex * 1.45, -0.02, 0.138]}
                rotation={[Math.PI / 2, 0, 0]}
                material={cheekMat}
              >
                <cylinderGeometry args={[0.02, 0.02, 0.012, 8]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, -0.045, 0.145]} material={blackMat}>
            <boxGeometry args={[0.085, 0.018, 0.012]} />
          </mesh>

          {/* Classic LEGO Pointed Elf Hat & Golden Bell */}
          <mesh position={[0, 0.115, 0]} material={whiteMat} castShadow>
            <cylinderGeometry args={[0.165, 0.17, 0.065, 14]} />
          </mesh>
          <mesh position={[0, 0.25, -0.02]} rotation={[-0.2, 0, 0]} material={hatMat} castShadow>
            <coneGeometry args={[0.15, 0.32, 12]} />
          </mesh>
          <mesh position={[0, 0.4, -0.06]} material={goldMat}>
            <sphereGeometry args={[0.042, 10, 10]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
