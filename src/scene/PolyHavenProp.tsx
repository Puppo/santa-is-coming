import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
  LEGO_PLATE_H,
} from './lego/legoKit';

type GroupProps = ThreeElements['group'];

/**
 * Iconic LEGO Winter Village Black Lamp Post with stepped 2x2 baseplate,
 * fluted/stacked black round bricks, glowing trans-yellow lantern brick, and studded cap.
 */
export function VictorianStreetLamp({
  lightIntensity = 0,
  lightColor = '#ffaf54',
  enablePointLight = false,
  ...props
}: GroupProps & { lightIntensity?: number; lightColor?: string; enablePointLight?: boolean }) {
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const transYellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.transYellow, 'trans'), []);

  const baseGeo = useMemo(() => getLegoBrickGeometry(2, 1, 2, true, 10), []);
  const plinthGeo = useMemo(() => getLegoRoundBrickGeometry(1.1, 2, true, 12), []);
  const lanternBaseGeo = useMemo(() => getLegoBrickGeometry(1.2, 1, 1.2, false, 8), []);
  const lanternCapGeo = useMemo(() => getLegoBrickGeometry(1.4, 1, 1.4, true, 8), []);

  return (
    <group {...props}>
      {/* 2x2 Black Baseplate with Studs */}
      <mesh position={[0, 0, 0]} geometry={baseGeo} material={blackMat} castShadow receiveShadow />
      {/* Tapered Round Brick Pedestal */}
      <mesh position={[0, LEGO_PLATE_H, 0]} geometry={plinthGeo} material={blackMat} castShadow />
      {/* Tall Classic LEGO Black Lamp Post Pole (kept within 3.0m envelope for sleigh clearance) */}
      <mesh position={[0, 1.32, 0]} material={blackMat} castShadow>
        <cylinderGeometry args={[0.055, 0.08, 2.12, 10]} />
      </mesh>
      {/* Decorative Crossbar (for hanging garlands / LEGO detail) */}
      <mesh position={[0, 2.16, 0]} material={blackMat} castShadow>
        <boxGeometry args={[0.4, 0.06, 0.06]} />
      </mesh>
      {/* Lantern Base Plate */}
      <mesh position={[0, 2.34, 0]} geometry={lanternBaseGeo} material={blackMat} castShadow />
      {/* Glowing Trans-Yellow LEGO 1x1 Brick Lantern Core */}
      <mesh position={[0, 2.6, 0]}>
        <boxGeometry args={[0.24, 0.32, 0.24]} />
        <meshBasicMaterial color={[3.0, 2.05, 0.85]} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.6, 0]} material={transYellowMat}>
        <boxGeometry args={[0.3, 0.36, 0.3]} />
      </mesh>
      {/* Black Corner Struts around Lantern */}
      {[
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ].map(([cx, cz]) => (
        <mesh key={`strut-${cx}-${cz}`} position={[cx, 2.6, cz]} material={blackMat}>
          <boxGeometry args={[0.04, 0.38, 0.04]} />
        </mesh>
      ))}
      {/* Studded Black Lantern Cap + Snow Stud on Top (max y = 3.00) */}
      <mesh position={[0, 2.79, 0]} geometry={lanternCapGeo} material={blackMat} castShadow />
      <mesh position={[0, 2.91, 0]} material={whiteMat}>
        <cylinderGeometry args={[0.14, 0.2, 0.08, 8]} />
      </mesh>
      <mesh position={[0, 2.97, 0]} material={blackMat}>
        <cylinderGeometry args={[0.055, 0.055, 0.06, 8]} />
      </mesh>

      {/* Soft Warm Halo */}
      <mesh position={[0, 2.6, 0]}>
        <sphereGeometry args={[0.26, 10, 10]} />
        <meshBasicMaterial color={lightColor} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {enablePointLight && lightIntensity > 0 && (
        <pointLight
          position={[0, 2.72, 0]}
          color={lightColor}
          intensity={lightIntensity}
          distance={8.5}
          decay={1.9}
        />
      )}
    </group>
  );
}

/**
 * Brick-built LEGO Park Bench (black bracket legs, reddish-brown 1x6 slats, studded armrests).
 */
export function PhotogrammetryBench(props: GroupProps) {
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const nougatMat = useMemo(() => getLegoMaterial(LEGO_COLORS.mediumNougat, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const seatGeo = useMemo(() => buildCustomLegoBoxGeometry(1.68, LEGO_PLATE_H, 0.56, true), []);
  const backGeo = useMemo(
    () => buildCustomLegoBoxGeometry(1.68, LEGO_PLATE_H * 1.4, 0.14, false),
    [],
  );
  const armGeo = useMemo(() => getLegoBrickGeometry(1, 2, 2, true, 8), []);

  return (
    <group {...props}>
      {/* Black LEGO Brick Legs */}
      {[-0.68, 0.68].map((lx) => (
        <group key={`leg-${lx}`} position={[lx, 0, 0]}>
          <mesh position={[0, 0.18, 0.18]} material={blackMat} castShadow>
            <boxGeometry args={[0.14, 0.36, 0.14]} />
          </mesh>
          <mesh position={[0, 0.42, -0.2]} material={blackMat} castShadow>
            <boxGeometry args={[0.14, 0.84, 0.14]} />
          </mesh>
        </group>
      ))}
      {/* Studded Wooden LEGO Seat Plate */}
      <mesh
        position={[0, 0.34, 0]}
        geometry={seatGeo}
        material={brownMat}
        castShadow
        receiveShadow
      />
      {/* LEGO Backrest Slats */}
      <mesh position={[0, 0.58, -0.22]} geometry={backGeo} material={nougatMat} castShadow />
      <mesh position={[0, 0.78, -0.22]} geometry={backGeo} material={brownMat} castShadow />
      {/* Studded Black Armrests */}
      {[-0.74, 0.74].map((ax) => (
        <mesh
          key={`arm-${ax}`}
          position={[ax, 0.44, 0]}
          geometry={armGeo}
          material={blackMat}
          castShadow
        />
      ))}
    </group>
  );
}

/**
 * Brick-built LEGO Lantern (black 1x1 plate base, glowing trans-yellow 1x1 round brick, black stud cap).
 */
export function WarmWoodenLantern({
  lightIntensity = 0,
  enablePointLight = false,
  ...props
}: GroupProps & { lightIntensity?: number; enablePointLight?: boolean }) {
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const baseGeo = useMemo(() => getLegoBrickGeometry(1, 1, 1, false, 8), []);
  const capGeo = useMemo(() => getLegoRoundBrickGeometry(0.95, 1, true, 10), []);

  return (
    <group {...props}>
      <mesh position={[0, 0, 0]} geometry={baseGeo} material={blackMat} castShadow />
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.24, 10]} />
        <meshBasicMaterial color={[3.1, 2.05, 0.78]} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.36, 0]} geometry={capGeo} material={blackMat} castShadow />
      <mesh position={[0, 0.24, 0]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshBasicMaterial color="#ffb155" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      {enablePointLight && lightIntensity > 0 && (
        <pointLight
          position={[0, 0.28, 0]}
          color="#ffb155"
          intensity={lightIntensity}
          distance={4.5}
          decay={2}
        />
      )}
    </group>
  );
}
