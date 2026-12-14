import { type ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import { ChimneySmoke } from './ChimneySmoke';
import {
  buildCustomLegoBoxGeometry,
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  LEGO_BRICK_H,
  LEGO_COLORS,
  LEGO_PLATE_H,
  LEGO_STUD_H,
  LEGO_STUD_PITCH,
  LEGO_STUD_R,
} from './lego/legoKit';
import { WarmWoodenLantern } from './PolyHavenProp';

interface NordicChaletProps {
  width: number;
  depth: number;
  wallHeight?: number;
  roofHeight?: number;
  timberTint?: string;
  doorColor?: string;
  chimneySide?: -1 | 1;
  smokeBoosted?: boolean;
  lightIntensity?: number;
  children?: ReactNode;
}

/**
 * Classic LEGO 1x4x3 framed window with white 4-pane lattice, glowing trans-yellow
 * interior bricks, and a studded white snow sill plate.
 */
function LegoWindow({
  position,
  rotationY = 0,
  width = 0.88,
  height = 0.92,
  frameColor = LEGO_COLORS.white,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  frameColor?: string;
}) {
  const frameMat = useMemo(() => getLegoMaterial(frameColor, 'plastic'), [frameColor]);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const transGlassMat = useMemo(() => getLegoMaterial(LEGO_COLORS.transYellow, 'trans'), []);
  const sillGeo = useMemo(
    () => buildCustomLegoBoxGeometry(width + 0.18, LEGO_PLATE_H, 0.24, true),
    [width],
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Warm glowing LEGO trans-yellow interior light brick */}
      <mesh position={[0, 0, -0.04]}>
        <planeGeometry args={[width - 0.1, height - 0.1]} />
        <meshBasicMaterial color={[2.3, 1.55, 0.65]} toneMapped={false} />
      </mesh>
      {/* Glossy trans-yellow LEGO glass pane */}
      <mesh position={[0, 0, 0.015]} material={transGlassMat}>
        <boxGeometry args={[width - 0.08, height - 0.08, 0.03]} />
      </mesh>
      {/* Outer LEGO window frame */}
      <mesh position={[0, height * 0.5, 0.04]} material={frameMat} castShadow>
        <boxGeometry args={[width + 0.08, 0.09, 0.14]} />
      </mesh>
      <mesh position={[0, -height * 0.5, 0.04]} material={frameMat} castShadow>
        <boxGeometry args={[width + 0.08, 0.09, 0.14]} />
      </mesh>
      {[-width * 0.5, width * 0.5].map((x) => (
        <mesh key={`v-${x}`} position={[x, 0, 0.04]} material={frameMat} castShadow>
          <boxGeometry args={[0.09, height + 0.08, 0.14]} />
        </mesh>
      ))}
      {/* Crisp LEGO windowpane crossbars */}
      <mesh position={[0, 0, 0.045]} material={frameMat}>
        <boxGeometry args={[width - 0.04, 0.055, 0.06]} />
      </mesh>
      <mesh position={[0, 0, 0.045]} material={frameMat}>
        <boxGeometry args={[0.055, height - 0.04, 0.06]} />
      </mesh>
      {/* Studded white LEGO snow sill plate */}
      <mesh
        position={[0, -height * 0.5 - LEGO_PLATE_H * 0.5, 0.09]}
        geometry={sillGeo}
        material={whiteMat}
        castShadow
      />
    </group>
  );
}

/**
 * Brick-built LEGO Christmas Wreath (green ring of round plates + red 1x1 stud berries + bow).
 */
function LegoWreath({ position }: { position: [number, number, number] }) {
  const greenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.green, 'plastic'), []);
  const darkGreenMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkGreen, 'plastic'), []);
  const redMat = useMemo(() => getLegoMaterial(LEGO_COLORS.red, 'plastic'), []);
  const round1x1 = useMemo(() => getLegoRoundBrickGeometry(0.62, 1, true, 10), []);
  const berryStud = useMemo(() => getLegoRoundBrickGeometry(0.42, 0.7, true, 8), []);

  const nodes = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return { x: Math.cos(a) * 0.19, y: Math.sin(a) * 0.19, isBerry: i % 2 === 0, idx: i };
      }),
    [],
  );

  return (
    <group position={position}>
      {nodes.map((n) => (
        <group key={`w-${n.idx}`} position={[n.x, n.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh
            geometry={round1x1}
            material={n.idx % 2 === 0 ? greenMat : darkGreenMat}
            castShadow
          />
          {n.isBerry && <mesh position={[0, 0.08, 0]} geometry={berryStud} material={redMat} />}
        </group>
      ))}
      {/* Red LEGO bow at top */}
      <mesh position={[-0.07, 0.24, 0.05]} rotation={[0, 0, 0.3]} material={redMat}>
        <boxGeometry args={[0.11, 0.07, 0.06]} />
      </mesh>
      <mesh position={[0.07, 0.24, 0.05]} rotation={[0, 0, -0.3]} material={redMat}>
        <boxGeometry args={[0.11, 0.07, 0.06]} />
      </mesh>
    </group>
  );
}

/**
 * 100% Brick-Built LEGO Winter Village Chalet:
 * - Stacked Light/Dark Bluish Gray LEGO masonry foundation with studded porch
 * - Layered Reddish Brown / Medium Nougat LEGO brick courses with crisp seam gaps & corner quoins
 * - Iconic stepped LEGO A-frame roof built from tiered dark-brown/white studded plates & ridge cap
 * - Trans-clear LEGO icicle teeth hanging from eaves
 * - Classic LEGO 4-pane windows, paneled door with pearl-gold stud knob, brick wreath & chimney
 */
export function NordicChalet({
  width,
  depth,
  wallHeight = 2.05,
  roofHeight = 1.65,
  timberTint = LEGO_COLORS.mediumNougat,
  doorColor = LEGO_COLORS.red,
  chimneySide = -1,
  smokeBoosted = false,
  lightIntensity = 8,
  children,
}: NordicChaletProps) {
  const lightGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.lightBluishGray, 'plastic'), []);
  const darkGrayMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBluishGray, 'plastic'), []);
  const whiteMat = useMemo(() => getLegoMaterial(LEGO_COLORS.white, 'plastic'), []);
  const wallMatA = useMemo(() => getLegoMaterial(timberTint, 'plastic'), [timberTint]);
  const wallMatB = useMemo(() => getLegoMaterial(LEGO_COLORS.reddishBrown, 'plastic'), []);
  const darkRoofMat = useMemo(() => getLegoMaterial(LEGO_COLORS.darkBrown, 'plastic'), []);
  const doorMat = useMemo(() => getLegoMaterial(doorColor, 'plastic'), [doorColor]);
  const goldMat = useMemo(() => getLegoMaterial(LEGO_COLORS.pearlGold, 'metallic'), []);
  const icicleMat = useMemo(() => getLegoMaterial(LEGO_COLORS.transClear, 'trans'), []);

  const foundationGeo = useMemo(
    () => buildCustomLegoBoxGeometry(width + 0.42, 0.44, depth + 0.42, true),
    [width, depth],
  );
  const porchStepGeo = useMemo(() => buildCustomLegoBoxGeometry(2.88, 0.3, 1.18, true), []);
  const porchRoofBaseGeo = useMemo(
    () => buildCustomLegoBoxGeometry(3.0, LEGO_PLATE_H * 1.4, 1.15, false),
    [],
  );
  const porchRoofSnowGeo = useMemo(
    () => buildCustomLegoBoxGeometry(3.12, LEGO_PLATE_H * 1.2, 1.24, true),
    [],
  );
  const postBrickGeo = useMemo(() => getLegoRoundBrickGeometry(0.85, 3, true, 12), []);
  const chimneyCourseGeo = useMemo(() => getLegoBrickGeometry(2.4, 3, 2.4, true, 10), []);
  const chimneyCapGeo = useMemo(() => getLegoBrickGeometry(3, 1, 3, true, 10), []);

  // Stacked LEGO wall courses (6 crisp courses of bricks with visible seam gaps)
  const wallCourses = useMemo(() => {
    const count = 6;
    const h = wallHeight / count;
    const geos = [
      buildCustomLegoBoxGeometry(width, h, depth, false),
      buildCustomLegoBoxGeometry(width - 0.03, h, depth - 0.03, false),
    ];
    return {
      geos,
      rows: Array.from({ length: count }, (_, i) => ({
        y: 0.44 + i * h,
        alt: i % 2 === 1,
      })),
    };
  }, [width, depth, wallHeight]);

  // Stepped LEGO A-frame gable roof built from tiered brick/plate rows!
  const { roofSteps, gableFillSteps, icicles } = useMemo(() => {
    const overhangX = width * 0.5 + 0.56;
    const overhangZ = depth + 0.92;
    const stepCount = 9;
    const stepH = roofHeight / stepCount;

    const steps: Array<{
      y: number;
      halfSpanX: number;
      geoBase: THREE.BufferGeometry;
      geoSnow: THREE.BufferGeometry;
    }> = [];
    const fills: Array<{ y: number; geo: THREE.BufferGeometry }> = [];

    for (let i = 0; i < stepCount; i++) {
      const frac = i / (stepCount - 1);
      const y = i * stepH;
      const halfX = THREE.MathUtils.lerp(overhangX, 0.22, frac);
      const stripW = i === stepCount - 1 ? 0.68 : 0.56;

      const geoBase = buildCustomLegoBoxGeometry(stripW, stepH + 0.02, overhangZ, false);
      const geoSnow = buildCustomLegoBoxGeometry(
        stripW + 0.04,
        LEGO_PLATE_H * 1.15,
        overhangZ + 0.08,
        true,
      );
      steps.push({ y, halfSpanX: halfX, geoBase, geoSnow });

      // Stepped inner gable wall triangle fill
      const innerW = Math.max(0.4, (halfX - 0.24) * 2);
      if (i < stepCount - 1) {
        fills.push({
          y,
          geo: buildCustomLegoBoxGeometry(innerW, stepH + 0.01, depth - 0.08, false),
        });
      }
    }

    const icicleList: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 12; i++) {
      const z = THREE.MathUtils.lerp(-overhangZ * 0.44, overhangZ * 0.44, i / 11);
      const len = 0.16 + ((i * 5) % 3) * 0.06;
      icicleList.push([-overhangX - 0.08, 0.44 + wallHeight - 0.06 - len * 0.5, z, len]);
      icicleList.push([overhangX + 0.08, 0.44 + wallHeight - 0.06 - len * 0.5, z, len]);
    }

    return { roofSteps: steps, gableFillSteps: fills, icicles: icicleList };
  }, [width, depth, roofHeight, wallHeight]);

  // Corner alternating stone/timber quoin bricks for classic LEGO Winter Village charm
  const cornerQuoins = useMemo(() => {
    const qGeo = getLegoBrickGeometry(1, 3, 1, false, 8);
    const items: Array<{ pos: [number, number, number]; alt: boolean; key: string }> = [];
    const hx = width * 0.5 + 0.02;
    const hz = depth * 0.5 + 0.02;
    for (let r = 0; r < 5; r++) {
      const y = 0.44 + r * LEGO_BRICK_H;
      for (const sx of [-hx, hx]) {
        for (const sz of [-hz, hz]) {
          items.push({ pos: [sx, y, sz], alt: r % 2 === 0, key: `q-${r}-${sx}-${sz}` });
        }
      }
    }
    return { qGeo, items };
  }, [width, depth]);

  const frontZ = depth * 0.5;
  const sideX = width * 0.5;
  const chimneyX = chimneySide * (width * 0.31);
  const chimneyBaseY = 0.44 + wallHeight + 0.05;
  const chimneyStackCount = 5;
  const chimneyTopY = chimneyBaseY + chimneyStackCount * LEGO_BRICK_H;

  return (
    <group>
      {/* LEGO Gray Masonry Foundation Plate & Studded Front Porch */}
      <mesh
        position={[0, 0, 0]}
        geometry={foundationGeo}
        material={lightGrayMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 0, frontZ + 0.56]}
        geometry={porchStepGeo}
        material={darkGrayMat}
        castShadow
        receiveShadow
      />

      {/* Stacked LEGO Brick Wall Courses */}
      {wallCourses.rows.map((row) => (
        <mesh
          key={`wall-course-${row.y.toFixed(3)}`}
          position={[0, row.y, 0]}
          geometry={row.alt ? wallCourses.geos[1] : wallCourses.geos[0]}
          material={row.alt ? wallMatB : wallMatA}
          castShadow
          receiveShadow
        />
      ))}

      {/* LEGO Corner Quoin Bricks */}
      {cornerQuoins.items.map((q) => (
        <mesh
          key={q.key}
          position={q.pos}
          geometry={cornerQuoins.qGeo}
          material={q.alt ? lightGrayMat : wallMatB}
          castShadow
        />
      ))}

      {/* Stepped LEGO A-Frame Roof & Studded Snow Slopes */}
      <group position={[0, 0.44 + wallHeight - 0.04, 0]}>
        {gableFillSteps.map((fill, idx) => (
          <mesh
            key={`gfill-${fill.y.toFixed(3)}`}
            position={[0, fill.y, 0]}
            geometry={fill.geo}
            material={idx % 2 === 0 ? wallMatB : wallMatA}
            castShadow
            receiveShadow
          />
        ))}
        {roofSteps.map((step, idx) =>
          idx === roofSteps.length - 1 ? (
            <group key={`rstep-top-${step.y.toFixed(3)}`} position={[0, step.y, 0]}>
              <mesh geometry={step.geoBase} material={darkRoofMat} castShadow receiveShadow />
              <mesh
                position={[0, roofHeight / roofSteps.length, 0]}
                geometry={step.geoSnow}
                material={whiteMat}
                castShadow
                receiveShadow
              />
            </group>
          ) : (
            <group key={`rstep-${step.y.toFixed(3)}`} position={[0, step.y, 0]}>
              {[-1, 1].map((side) => (
                <group key={`s-${side}`} position={[side * step.halfSpanX, 0, 0]}>
                  <mesh geometry={step.geoBase} material={darkRoofMat} castShadow receiveShadow />
                  <mesh
                    position={[0, roofHeight / roofSteps.length, 0]}
                    geometry={step.geoSnow}
                    material={whiteMat}
                    castShadow
                    receiveShadow
                  />
                </group>
              ))}
            </group>
          ),
        )}
      </group>

      {/* Translucent LEGO Icicle Teeth */}
      {icicles.map(([ix, iy, iz, len]) => (
        <mesh
          key={`icicle-${ix.toFixed(2)}-${iz.toFixed(2)}`}
          position={[ix, iy, iz]}
          rotation={[Math.PI, 0, 0]}
          material={icicleMat}
        >
          <coneGeometry args={[0.04, len, 4]} />
        </mesh>
      ))}

      {/* LEGO Porch Round-Brick Columns with Square Base/Capital Plates & Studded Snow Canopy */}
      {[-1.18, 1.18].map((px) => (
        <group key={`col-${px}`} position={[px, 0.3, frontZ + 0.92]}>
          <mesh position={[0, 0.04, 0]} material={lightGrayMat} castShadow>
            <boxGeometry args={[0.32, 0.09, 0.32]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((seg) => (
            <mesh
              key={`seg-${seg}`}
              position={[0, seg * LEGO_BRICK_H, 0]}
              geometry={postBrickGeo}
              material={seg % 2 === 0 ? wallMatB : wallMatA}
              castShadow
            />
          ))}
          <mesh position={[0, 1.86, 0]} material={whiteMat} castShadow>
            <boxGeometry args={[0.32, 0.09, 0.32]} />
          </mesh>
        </group>
      ))}
      <mesh
        position={[0, 2.2, frontZ + 0.56]}
        geometry={porchRoofBaseGeo}
        material={darkRoofMat}
        castShadow
        receiveShadow
      />
      <mesh
        position={[0, 2.2 + LEGO_PLATE_H * 1.4, frontZ + 0.56]}
        geometry={porchRoofSnowGeo}
        material={whiteMat}
        castShadow
        receiveShadow
      />

      {/* Classic LEGO Paneled Door + Pearl Gold Stud Doorknob + Brick Wreath */}
      <group position={[0, 0.3, frontZ + 0.08]}>
        {/* Door Frame */}
        <mesh position={[0, 0.82, 0]} material={whiteMat} castShadow>
          <boxGeometry args={[1.08, 1.62, 0.14]} />
        </mesh>
        {/* Door Leaf */}
        <mesh position={[0, 0.8, 0.04]} material={doorMat} castShadow>
          <boxGeometry args={[0.92, 1.48, 0.1]} />
        </mesh>
        {/* Pearl Gold 1x1 Round Stud Doorknob */}
        <mesh position={[0.3, 0.76, 0.11]} rotation={[Math.PI / 2, 0, 0]} material={goldMat}>
          <cylinderGeometry args={[LEGO_STUD_R * 0.75, LEGO_STUD_R * 0.75, LEGO_STUD_H, 10]} />
        </mesh>
        {/* Brick-built LEGO Wreath */}
        <LegoWreath position={[0, 1.15, 0.14]} />
      </group>

      {/* Classic LEGO 4-Pane Windows */}
      <LegoWindow position={[-width * 0.3, 1.48, frontZ + 0.06]} />
      <LegoWindow position={[width * 0.3, 1.48, frontZ + 0.06]} />
      <LegoWindow position={[sideX + 0.06, 1.48, 0]} rotationY={Math.PI / 2} width={1.08} />
      <LegoWindow position={[-sideX - 0.06, 1.48, 0]} rotationY={-Math.PI / 2} width={1.08} />
      <LegoWindow
        position={[0, 0.44 + wallHeight + roofHeight * 0.36, frontZ + 0.06]}
        width={0.62}
        height={0.62}
      />

      {/* Brick-Built LEGO Porch Lantern */}
      <WarmWoodenLantern position={[0.84, 0.32, frontZ + 0.74]} lightIntensity={2.1} />

      {/* Warm Porch & Window Illumination */}
      <pointLight
        position={[0, 1.9, frontZ + 1.45]}
        color="#ffa447"
        intensity={lightIntensity}
        distance={11.5}
        decay={1.8}
      />

      {/* Stacked LEGO Masonry Chimney & Studded Cap */}
      <group position={[chimneyX, chimneyBaseY, -depth * 0.16]}>
        {[0, 1, 2, 3, 4].map((course) => (
          <mesh
            key={`chim-${course}`}
            position={[0, course * LEGO_BRICK_H, 0]}
            geometry={chimneyCourseGeo}
            material={course % 2 === 0 ? lightGrayMat : darkGrayMat}
            castShadow
            receiveShadow
          />
        ))}
        <mesh
          position={[0, chimneyStackCount * LEGO_BRICK_H, 0]}
          geometry={chimneyCapGeo}
          material={whiteMat}
          castShadow
        />
      </group>
      <ChimneySmoke
        position={[chimneyX, chimneyTopY + 0.25, -depth * 0.16]}
        count={14}
        boosted={smokeBoosted}
        color={smokeBoosted ? '#ffe7c4' : LEGO_COLORS.white}
      />

      {children}
    </group>
  );
}

export { LEGO_STUD_PITCH };
