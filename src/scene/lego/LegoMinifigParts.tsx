import { useMemo } from 'react';
import * as THREE from 'three';
import { getLegoMaterial, LEGO_COLORS } from './legoKit';

let cachedTorsoGeo: THREE.BufferGeometry | null = null;

/**
 * Classic trapezoidal LEGO Minifigure torso (wider at waist, tapered at shoulders,
 * crisp flat front/back faces). Centered at X=0, Z=0, base at Y=0, height=0.42.
 */
export function getMinifigTorsoGeometry(): THREE.BufferGeometry {
  if (cachedTorsoGeo) return cachedTorsoGeo;
  const shape = new THREE.Shape();
  shape.moveTo(-0.21, 0);
  shape.lineTo(0.21, 0);
  shape.lineTo(0.165, 0.42);
  shape.lineTo(-0.165, 0.42);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.1);
  geo.computeVertexNormals();
  cachedTorsoGeo = geo;
  return geo;
}

/**
 * Iconic LEGO Minifigure C-shaped claw hand oriented to grip forward (+Z).
 */
export function LegoClawHand({
  color = LEGO_COLORS.yellow,
  position = [0, -0.24, 0.04],
  scale = 1,
}: {
  color?: string;
  position?: [number, number, number];
  scale?: number;
}) {
  const mat = useMemo(() => getLegoMaterial(color, 'plastic'), [color]);
  return (
    <group position={position} scale={scale}>
      {/* Wrist pin */}
      <mesh position={[0, 0.035, -0.01]} material={mat} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.06, 8]} />
      </mesh>
      {/* Iconic C-claw */}
      <mesh rotation={[Math.PI / 2, 0, Math.PI * 0.22]} material={mat} castShadow>
        <torusGeometry args={[0.048, 0.02, 8, 12, Math.PI * 1.45]} />
      </mesh>
    </group>
  );
}

/**
 * Classic cylindrical LEGO Minifigure head with neck post & top head stud.
 */
export function LegoMinifigHeadBase({
  color = LEGO_COLORS.yellow,
  scale = 1,
}: {
  color?: string;
  scale?: number;
}) {
  const mat = useMemo(() => getLegoMaterial(color, 'plastic'), [color]);
  return (
    <group scale={scale}>
      {/* Neck post */}
      <mesh position={[0, -0.13, 0]} material={mat}>
        <cylinderGeometry args={[0.075, 0.075, 0.08, 12]} />
      </mesh>
      {/* Cylindrical LEGO Head */}
      <mesh position={[0, 0, 0]} material={mat} castShadow>
        <cylinderGeometry args={[0.145, 0.145, 0.24, 16]} />
      </mesh>
      {/* Rounded top/bottom bevel rings */}
      <mesh position={[0, 0.12, 0]} material={mat}>
        <cylinderGeometry args={[0.12, 0.145, 0.03, 16]} />
      </mesh>
      <mesh position={[0, -0.12, 0]} material={mat}>
        <cylinderGeometry args={[0.145, 0.12, 0.03, 16]} />
      </mesh>
      {/* Iconic LEGO Head Top Stud */}
      <mesh position={[0, 0.165, 0]} material={mat} castShadow>
        <cylinderGeometry args={[0.068, 0.07, 0.065, 12]} />
      </mesh>
    </group>
  );
}
