import { useMemo } from 'react';
import { useVillage } from '../../state/villageStore';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
  LEGO_PLATE_H,
} from '../lego/legoKit';
import { NordicChalet } from '../NordicChalet';
import { RealisticGift } from '../RealisticGift';
import { getGroundHeight } from '../terrainMath';

function LegoCandyCane({
  position,
  stripeColor,
}: {
  position: [number, number, number];
  stripeColor: string;
}) {
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const stripeMat = useMemo(() => getLegoMaterial(stripeColor, 'plastic'), [stripeColor]);
  const roundGeo = useMemo(() => getLegoRoundBrickGeometry(0.45, 1.3, true, 10), []);

  return (
    <group position={position}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={`cc-${i}`}
          position={[0, i * 0.155, 0]}
          geometry={roundGeo}
          material={i % 2 === 0 ? stripeMat : whiteMat}
          castShadow
        />
      ))}
      <mesh
        position={[0.02, 0.78, 0]}
        rotation={[0, 0, -0.55]}
        geometry={roundGeo}
        material={whiteMat}
        castShadow
      />
      <mesh
        position={[0.14, 0.85, 0]}
        rotation={[0, 0, -1.57]}
        geometry={roundGeo}
        material={stripeMat}
        castShadow
      />
      <mesh position={[0.25, 0.71, 0]} geometry={roundGeo} material={whiteMat} castShadow />
    </group>
  );
}

function LegoNutcracker({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const blueMat = useMemo(() => getLegoMaterial(LEGO_COLORS.blue, 'plastic'), []);
  const yellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.yellow, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);

  const baseGeo = useMemo(() => getLegoBrickGeometry(1.4, 1, 1.4, true, 8), []);
  const hatGeo = useMemo(() => getLegoRoundBrickGeometry(1.15, 2.6, true, 12), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0]} geometry={baseGeo} material={blackMat} castShadow />
      {/* Boots & Blue Trousers */}
      {[-0.1, 0.1].map((lx) => (
        <group key={`nleg-${lx}`} position={[lx, LEGO_PLATE_H, 0]}>
          <mesh position={[0, 0.1, 0]} material={blackMat} castShadow>
            <boxGeometry args={[0.14, 0.2, 0.18]} />
          </mesh>
          <mesh position={[0, 0.28, 0]} material={blueMat} castShadow>
            <boxGeometry args={[0.14, 0.18, 0.16]} />
          </mesh>
        </group>
      ))}
      {/* Red Soldier Tunic & Gold Epaulettes */}
      <mesh position={[0, 0.68, 0]} material={redMat} castShadow>
        <boxGeometry args={[0.38, 0.36, 0.22]} />
      </mesh>
      <mesh position={[0, 0.56, 0.12]} material={blackMat}>
        <boxGeometry args={[0.39, 0.06, 0.03]} />
      </mesh>
      <mesh position={[0, 0.56, 0.135]} material={goldMat}>
        <boxGeometry args={[0.09, 0.08, 0.03]} />
      </mesh>
      {[-0.24, 0.24].map((ax) => (
        <mesh key={`narm-${ax}`} position={[ax, 0.68, 0]} material={redMat} castShadow>
          <boxGeometry args={[0.1, 0.3, 0.12]} />
        </mesh>
      ))}
      {/* Classic LEGO Yellow Cylindrical Head + White Beard + Tall Black Shako Hat */}
      <mesh position={[0, 0.99, 0]} material={yellowMat} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.24, 12]} />
      </mesh>
      <mesh position={[0, 0.91, 0.12]} material={whiteMat}>
        <boxGeometry args={[0.18, 0.12, 0.08]} />
      </mesh>
      {[-0.05, 0.05].map((ex) => (
        <mesh key={`neye-${ex}`} position={[ex, 1.02, 0.135]} material={blackMat}>
          <boxGeometry args={[0.03, 0.03, 0.02]} />
        </mesh>
      ))}
      <mesh position={[0, 1.11, 0]} geometry={hatGeo} material={blackMat} castShadow />
      <mesh position={[0, 1.18, 0.16]} material={goldMat}>
        <boxGeometry args={[0.16, 0.08, 0.04]} />
      </mesh>
    </group>
  );
}

export function ElfWorkshop() {
  const { workshopBoostActive, triggerWorkshopBoost } = useVillage();
  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const nougatMat = useMemo(() => getLegoMaterial(LEGO_COLORS.mediumNougat, 'plastic'), []);
  const benchTopGeo = useMemo(() => buildCustomLegoBoxGeometry(1.68, LEGO_PLATE_H, 0.96, true), []);
  const benchLegGeo = useMemo(() => getLegoBrickGeometry(1, 3, 1, false, 8), []);

  const wx = -8.5;
  const wz = -3.8;
  const wy = getGroundHeight(wx, wz);

  return (
    <group
      name="elf-workshop"
      position={[wx, wy, wz]}
      rotation={[0, 0.58, 0]}
      onClick={(e) => {
        e.stopPropagation();
        triggerWorkshopBoost();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <NordicChalet
        width={4.6}
        depth={3.5}
        wallHeight={2.15}
        roofHeight={1.75}
        timberTint={LEGO_COLORS.mediumNougat}
        doorColor={LEGO_COLORS.green}
        chimneySide={-1}
        smokeBoosted={workshopBoostActive}
        lightIntensity={workshopBoostActive ? 14 : 8.2}
      >
        {/* Brick-Built LEGO Toymaker Porch Props */}
        <LegoCandyCane position={[-0.78, 0.3, 2.08]} stripeColor={LEGO_COLORS.red} />
        <LegoCandyCane position={[0.78, 0.3, 2.08]} stripeColor={LEGO_COLORS.green} />
        <LegoNutcracker position={[-1.95, 0.02, 2.35]} rotationY={0.15} />
        <LegoNutcracker position={[1.95, 0.02, 2.35]} rotationY={-0.15} />

        {/* LEGO Outdoor Wrapping Workbench with Studded Top & LEGO Presents */}
        <group position={[3.05, 0, 1.25]} rotation={[0, -0.35, 0]}>
          <mesh
            position={[0, 0.42, 0]}
            geometry={benchTopGeo}
            material={nougatMat}
            castShadow
            receiveShadow
          />
          {[
            [-0.64, -0.32],
            [0.64, -0.32],
            [-0.64, 0.32],
            [0.64, 0.32],
          ].map(([lx, lz]) => (
            <mesh
              key={`leg-${lx}-${lz}`}
              position={[lx, 0, lz]}
              geometry={benchLegGeo}
              material={brownMat}
              castShadow
            />
          ))}
          <RealisticGift
            position={[-0.36, 0.55, 0.05]}
            boxColor={LEGO_COLORS.red}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.85}
          />
          <RealisticGift
            position={[0.28, 0.55, -0.06]}
            boxColor={LEGO_COLORS.green}
            ribbonColor={LEGO_COLORS.red}
            scale={0.9}
          />
          <RealisticGift
            position={[-0.04, 0.83, 0.02]}
            boxColor={LEGO_COLORS.blue}
            ribbonColor={LEGO_COLORS.yellow}
            scale={0.7}
          />
        </group>

        {/* Stacked LEGO Presents Ready for Elf Carriers */}
        <RealisticGift
          position={[-2.35, 0.02, 1.45]}
          boxColor={LEGO_COLORS.red}
          ribbonColor={LEGO_COLORS.yellow}
          scale={1.05}
        />
        <RealisticGift
          position={[-2.82, 0.02, 0.85]}
          boxColor={LEGO_COLORS.green}
          ribbonColor={LEGO_COLORS.yellow}
          rotation={[0, 0.6, 0]}
          scale={0.95}
        />
        <RealisticGift
          position={[-2.28, 0.36, 1.38]}
          boxColor={LEGO_COLORS.blue}
          ribbonColor={LEGO_COLORS.yellow}
          scale={0.82}
        />
      </NordicChalet>
    </group>
  );
}
