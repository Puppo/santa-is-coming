import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVillage } from '../../state/villageStore';
import {
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_COLORS,
} from '../lego/legoKit';
import { NordicChalet } from '../NordicChalet';
import { RealisticGift } from '../RealisticGift';
import { getGroundHeight } from '../terrainMath';

function LegoGingerbreadMan({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const cookieMat = useMemo(() => getLegoMaterial(LEGO_COLORS.mediumNougat, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const greenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.green, 'plastic'), []);
  const blackMat = useMemo(() => getLegoMaterial(LEGO_COLORS.black, 'plastic'), []);
  const headGeo = useMemo(() => getLegoRoundBrickGeometry(1.1, 2.2, true, 12), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Legs */}
      {[-0.1, 0.1].map((lx) => (
        <mesh key={`gleg-${lx}`} position={[lx, 0.16, 0]} material={cookieMat} castShadow>
          <boxGeometry args={[0.14, 0.32, 0.16]} />
        </mesh>
      ))}
      {/* Torso + Icing Buttons */}
      <mesh position={[0, 0.52, 0]} material={cookieMat} castShadow>
        <boxGeometry args={[0.36, 0.4, 0.18]} />
      </mesh>
      <mesh position={[0, 0.6, 0.1]} material={redMat}>
        <cylinderGeometry args={[0.04, 0.04, 0.03, 8]} />
      </mesh>
      <mesh position={[0, 0.46, 0.1]} material={greenMat}>
        <cylinderGeometry args={[0.04, 0.04, 0.03, 8]} />
      </mesh>
      {/* Arms */}
      {[-0.24, 0.24].map((ax) => (
        <mesh key={`garm-${ax}`} position={[ax, 0.56, 0]} material={cookieMat} castShadow>
          <boxGeometry args={[0.12, 0.28, 0.12]} />
        </mesh>
      ))}
      {/* Studded LEGO Gingerbread Head */}
      <mesh position={[0, 0.72, 0]} geometry={headGeo} material={cookieMat} castShadow />
      {[-0.06, 0.06].map((ex) => (
        <mesh key={`geye-${ex}`} position={[ex, 0.89, 0.17]} material={blackMat}>
          <boxGeometry args={[0.035, 0.035, 0.02]} />
        </mesh>
      ))}
      <mesh position={[0, 0.8, 0.17]} material={whiteMat}>
        <boxGeometry args={[0.12, 0.03, 0.02]} />
      </mesh>
    </group>
  );
}

export function SantaCabin() {
  const { mailboxSwirlActive, triggerMailboxSwirl, motionPaused } = useVillage();
  const lettersRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const brownMat = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const tanMat = useMemo(() => getLegoMaterial(LEGO_COLORS.tan, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const yellowMat = useMemo(() => getLegoMaterial(LEGO_COLORS.yellow, 'plastic'), []);

  const logGeo = useMemo(() => getLegoRoundBrickGeometry(0.6, 3.6, true, 10), []);
  const postGeo = useMemo(() => getLegoBrickGeometry(0.8, 7, 0.8, false, 8), []);
  const mailboxBodyGeo = useMemo(() => getLegoBrickGeometry(1.5, 3, 2, false, 8), []);
  const mailboxTopGeo = useMemo(() => getLegoBrickGeometry(1.5, 1, 2, true, 8), []);

  const cx = 8.2;
  const cz = -4.2;
  const cy = getGroundHeight(cx, cz);

  useFrame((state) => {
    const inst = lettersRef.current;
    if (!inst) return;
    inst.visible = mailboxSwirlActive;
    if (!mailboxSwirlActive) return;

    const t = motionPaused ? 0.5 : state.clock.elapsedTime;
    for (let i = 0; i < 14; i++) {
      const life = (t * 0.65 + i / 14) % 1;
      const a = life * Math.PI * 4 + i * 0.8;
      const r = 0.35 + life * 1.1;
      dummy.position.set(-2.25 + Math.cos(a) * r, 0.95 + life * 2.8, 2.55 + Math.sin(a) * r);
      dummy.rotation.set(life * 4, a, life * 2);
      dummy.scale.setScalar(Math.max(0.0001, Math.sin(life * Math.PI) * 0.24));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="santa-cabin" position={[cx, cy, cz]} rotation={[0, -0.62, 0]}>
      <NordicChalet
        width={4.1}
        depth={3.3}
        wallHeight={2.02}
        roofHeight={1.6}
        timberTint={LEGO_COLORS.reddishBrown}
        doorColor={LEGO_COLORS.red}
        chimneySide={1}
        lightIntensity={8.6}
      >
        {/* Stacked LEGO Round-Brick Firewood Rack Along Side Wall */}
        <group position={[2.32, 0.34, 0.2]}>
          {[0, 0.19, 0.38].map((yOff) =>
            [-0.26, 0, 0.26].map((zOff) => (
              <mesh
                key={`log-${yOff}-${zOff}`}
                position={[-0.22, yOff, zOff]}
                rotation={[0, 0, -Math.PI / 2]}
                geometry={logGeo}
                material={yOff > 0.2 ? tanMat : brownMat}
                castShadow
              />
            )),
          )}
        </group>

        {/* Interactive LEGO North Pole Red Brick Mailbox */}
        <group
          position={[-2.25, 0, 2.55]}
          onClick={(e) => {
            e.stopPropagation();
            triggerMailboxSwirl();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <mesh position={[0, 0, 0]} geometry={postGeo} material={brownMat} castShadow />
          <mesh position={[0, 0.86, 0]} geometry={mailboxBodyGeo} material={redMat} castShadow />
          <mesh position={[0, 1.24, 0]} geometry={mailboxTopGeo} material={whiteMat} castShadow />
          <mesh
            position={[0.26, 1.12, -0.08]}
            rotation={[0, 0, mailboxSwirlActive ? -0.2 : -0.85]}
            material={yellowMat}
          >
            <boxGeometry args={[0.05, 0.28, 0.05]} />
          </mesh>
        </group>

        {/* Swirling Golden LEGO 1x2 Tile Wish Letters */}
        <instancedMesh ref={lettersRef} args={[undefined, undefined, 14]} visible={false}>
          <boxGeometry args={[1, 0.68, 0.14]} />
          <meshBasicMaterial color={[2.4, 1.85, 0.65]} toneMapped={false} />
        </instancedMesh>

        <LegoGingerbreadMan position={[2.25, 0.02, 2.05]} rotationY={-0.4} />
        <RealisticGift
          position={[1.38, 0.28, 2.18]}
          boxColor={LEGO_COLORS.red}
          ribbonColor={LEGO_COLORS.yellow}
          scale={0.92}
        />
      </NordicChalet>
    </group>
  );
}
