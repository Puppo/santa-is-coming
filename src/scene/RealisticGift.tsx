import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import {
  buildCustomLegoBoxGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_PLATE_H,
} from './lego/legoKit';

interface RealisticGiftProps extends Omit<ThreeElements['group'], 'scale'> {
  size?: [number, number, number];
  boxColor?: string;
  ribbonColor?: string;
  scale?: number;
}

/**
 * Glossy LEGO Brick Present Box:
 * - Stacked ABS plastic brick body + overhanging studded lid plate
 * - Contrasting LEGO ribbon plates + round 1x1 stud bow topper
 */
export function RealisticGift({
  size = [0.42, 0.32, 0.42],
  boxColor = '#c91a09',
  ribbonColor = '#f5cd2f',
  scale = 1,
  ...groupProps
}: RealisticGiftProps) {
  const [w, h, d] = size;

  const boxMat = useMemo(() => getLegoMaterial(boxColor, 'plastic'), [boxColor]);
  const ribbonMat = useMemo(() => getLegoMaterial(ribbonColor, 'plastic'), [ribbonColor]);

  const bodyGeo = useMemo(() => buildCustomLegoBoxGeometry(w, h * 0.78, d, false, 0.2), [w, h, d]);
  const lidGeo = useMemo(
    () => buildCustomLegoBoxGeometry(w * 1.04, h * 0.24, d * 1.04, true, Math.min(w, d) * 0.48),
    [w, h, d],
  );
  const bowStudGeo = useMemo(() => getLegoRoundBrickGeometry(0.45, 0.85, true, 10), []);

  return (
    <group {...groupProps} scale={scale}>
      {/* Main LEGO Brick Box */}
      <mesh position={[0, 0, 0]} geometry={bodyGeo} material={boxMat} castShadow receiveShadow />

      {/* Overhanging Studded LEGO Lid Plate */}
      <mesh
        position={[0, h * 0.76, 0]}
        geometry={lidGeo}
        material={boxMat}
        castShadow
        receiveShadow
      />

      {/* Crisp LEGO Ribbon Tiles */}
      <mesh position={[0, h * 0.5, 0]} material={ribbonMat} castShadow>
        <boxGeometry args={[w * 1.06, h * 1.02, d * 0.22]} />
      </mesh>
      <mesh position={[0, h * 0.5, 0]} material={ribbonMat} castShadow>
        <boxGeometry args={[w * 0.22, h * 1.02, d * 1.06]} />
      </mesh>

      {/* LEGO 1x1 Round Stud + Bow Clips on Top */}
      <group position={[0, h + LEGO_PLATE_H * 0.15, 0]}>
        <mesh geometry={bowStudGeo} material={ribbonMat} castShadow />
        {[-1, 1].map((side) => (
          <mesh
            key={`bow-${side}`}
            position={[side * w * 0.2, 0.06, 0]}
            rotation={[0, 0, side * -0.4]}
            material={ribbonMat}
            castShadow
          >
            <boxGeometry args={[w * 0.22, 0.08, d * 0.16]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
