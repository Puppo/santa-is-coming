import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVillage } from '../state/villageStore';
import { getLegoRoundBrickGeometry, LEGO_COLORS } from './lego/legoKit';

/**
 * LEGO Snowfall: hundreds of tiny glossy white LEGO 1x1 round studs tumbling gently!
 */
export function Snowfall({ count = 420 }: { count?: number }) {
  const { motionPaused } = useVillage();
  const instRef = useRef<THREE.InstancedMesh>(null);
  const clampedCount = Math.min(count, 420);

  const studGeo = useMemo(() => getLegoRoundBrickGeometry(0.24, 0.55, true, 6), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    return Array.from({ length: clampedCount }, (_, i) => {
      const r = Math.sqrt((i * 0.6180339) % 1) * 18.5;
      const a = (i * 2.399963) % (Math.PI * 2);
      return {
        x: Math.cos(a) * r,
        y: ((i * 7.13) % 20) + 0.4,
        z: Math.sin(a) * r,
        speed: 1.0 + (i % 9) * 0.18,
        phase: (i * 1.7) % (Math.PI * 2),
        scale: 0.42 + (i % 4) * 0.08,
      };
    });
  }, [clampedCount]);

  useFrame((state, delta) => {
    const inst = instRef.current;
    if (!inst) return;
    const t = state.clock.elapsedTime;
    const step = motionPaused ? 0 : Math.min(delta, 0.05);

    for (let i = 0; i < clampedCount; i++) {
      const p = particles[i];
      if (!motionPaused) {
        p.y -= p.speed * step;
        p.x += Math.sin(t * 0.75 + p.phase) * 0.25 * step;
        p.z += Math.cos(t * 0.6 + p.phase) * 0.2 * step;
        if (p.y < 0.1) {
          p.y = 20.4;
        }
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(t * 0.8 + p.phase, t * 1.1 + i, p.phase);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={instRef} args={[studGeo, undefined, clampedCount]} frustumCulled={false}>
      <meshPhysicalMaterial color={LEGO_COLORS.white} roughness={0.22} clearcoat={0.6} />
    </instancedMesh>
  );
}
