import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVillage } from '../state/villageStore';
import { getLegoRoundBrickGeometry } from './lego/legoKit';

interface ChimneySmokeProps {
  position: [number, number, number];
  count?: number;
  boosted?: boolean;
  color?: string;
  spread?: number;
  riseHeight?: number;
}

/**
 * Stop-motion LEGO Chimney Smoke: rising white 1x1 round LEGO bricks with studs on top!
 */
export function ChimneySmoke({
  position,
  count = 14,
  boosted = false,
  color = '#f4f7fb',
  spread = 0.42,
  riseHeight = 2.8,
}: ChimneySmokeProps) {
  const { motionPaused } = useVillage();
  const instRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const roundPuffGeo = useMemo(() => getLegoRoundBrickGeometry(2.2, 3, true, 12), []);

  useFrame((state) => {
    const inst = instRef.current;
    if (!inst) return;
    const speed = boosted ? 1.8 : 0.72;
    const t = motionPaused ? 1.4 : state.clock.elapsedTime * speed;

    for (let i = 0; i < count; i++) {
      const life = (t * 0.36 + i / count) % 1;
      const driftX = Math.sin(life * 5 + i) * spread * life;
      const driftZ = Math.cos(life * 4 + i * 1.3) * spread * 0.7 * life;
      const y = life * riseHeight;
      const puffScale = Math.sin(life * Math.PI) * (0.2 + life * 0.24) * (boosted ? 1.18 : 1);

      dummy.position.set(driftX, y, driftZ);
      dummy.rotation.set(life * 0.6, i * 0.8 + life * 1.2, life * 0.4);
      dummy.scale.setScalar(Math.max(0.001, puffScale));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      <instancedMesh ref={instRef} args={[roundPuffGeo, undefined, count]}>
        <meshPhysicalMaterial
          color={color}
          roughness={0.25}
          clearcoat={0.5}
          transparent
          opacity={0.82}
        />
      </instancedMesh>
    </group>
  );
}
