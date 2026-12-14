import { useMemo } from 'react';
import {
  BOULDER_PLACEMENTS,
  buildPineSprucePlacements,
  SNOWDRIFT_PLACEMENTS,
} from '../collisionSystem';
import {
  getLegoBrickGeometry,
  getLegoMaterial,
  LEGO_BRICK_H,
  LEGO_COLORS,
  LEGO_PLATE_H,
} from '../lego/legoKit';
import { InstancedSpruceForest } from '../RealisticSpruce';
import { getGroundHeight } from '../terrainMath';

/**
 * Stepped LEGO Rock Brick Cluster (Dark/Light Bluish Gray stacked bricks + white studded snow cap).
 */
function LegoBoulder({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
}) {
  const darkGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBluishGray, 'plastic'), []);
  const lightGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.lightBluishGray, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);

  const baseGeo = useMemo(() => getLegoBrickGeometry(3, 2, 3, true, 8), []);
  const midGeo = useMemo(() => getLegoBrickGeometry(2, 2, 2, true, 8), []);
  const capGeo = useMemo(() => getLegoBrickGeometry(2, 1, 2, true, 8), []);

  const snappedRot = Math.round(rotationY / (Math.PI / 2)) * (Math.PI / 2);

  return (
    <group position={position} rotation={[0, snappedRot, 0]} scale={scale}>
      <mesh
        position={[0, 0, 0]}
        geometry={baseGeo}
        material={darkGrayMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0.12, LEGO_PLATE_H * 2, -0.1]}
        geometry={midGeo}
        material={lightGrayMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0.12, LEGO_PLATE_H * 4, -0.1]}
        geometry={capGeo}
        material={whiteMat}
        castShadow
        receiveShadow
      />
    </group>
  );
}

/**
 * Stepped White LEGO Plate Snowdrift with exposed studs.
 */
function LegoSnowdrift({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const baseGeo = useMemo(() => getLegoBrickGeometry(4, 1, 3, true, 8), []);
  const topGeo = useMemo(() => getLegoBrickGeometry(2, 1, 2, true, 8), []);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]} geometry={baseGeo} material={whiteMat} receiveShadow castShadow />
      <mesh
        position={[0.16, LEGO_PLATE_H, 0]}
        geometry={topGeo}
        material={whiteMat}
        receiveShadow
        castShadow
      />
    </group>
  );
}

export function PineWoods() {
  const spruces = useMemo(() => buildPineSprucePlacements(), []);

  return (
    <group name="pine-woods">
      <InstancedSpruceForest placements={spruces} />

      {BOULDER_PLACEMENTS.map(([x, z, sc], i) => (
        <LegoBoulder
          key={`rock-${x}-${z}`}
          position={[x, getGroundHeight(x, z) - 0.04, z]}
          scale={sc}
          rotationY={i * 1.2}
        />
      ))}

      {SNOWDRIFT_PLACEMENTS.map(([sx, sz, sc]) => (
        <LegoSnowdrift
          key={`drift-${sx}-${sz}`}
          position={[sx, getGroundHeight(sx, sz) - 0.02, sz]}
          scale={sc}
        />
      ))}
    </group>
  );
}

export { LEGO_BRICK_H };
