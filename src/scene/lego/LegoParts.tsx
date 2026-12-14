import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import {
  getLegoBrickGeometry,
  getLegoMaterial,
  getLegoRoundBrickGeometry,
  type LegoMaterialKind,
} from './legoKit';

interface LegoBrickProps extends Omit<ThreeElements['mesh'], 'geometry' | 'material'> {
  studsX: number;
  platesY: number;
  studsZ: number;
  color: string;
  kind?: LegoMaterialKind;
  withStuds?: boolean;
}

export function LegoBrick({
  studsX,
  platesY,
  studsZ,
  color,
  kind = 'plastic',
  withStuds = true,
  castShadow = true,
  receiveShadow = true,
  ...meshProps
}: LegoBrickProps) {
  const geometry = useMemo(
    () => getLegoBrickGeometry(studsX, platesY, studsZ, withStuds),
    [studsX, platesY, studsZ, withStuds],
  );
  const material = useMemo(() => getLegoMaterial(color, kind), [color, kind]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      {...meshProps}
    />
  );
}

interface LegoRoundBrickProps extends Omit<ThreeElements['mesh'], 'geometry' | 'material'> {
  studDiameter?: number;
  platesY?: number;
  color: string;
  kind?: LegoMaterialKind;
  withStud?: boolean;
}

export function LegoRoundBrick({
  studDiameter = 1,
  platesY = 3,
  color,
  kind = 'plastic',
  withStud = true,
  castShadow = true,
  receiveShadow = true,
  ...meshProps
}: LegoRoundBrickProps) {
  const geometry = useMemo(
    () => getLegoRoundBrickGeometry(studDiameter, platesY, withStud),
    [studDiameter, platesY, withStud],
  );
  const material = useMemo(() => getLegoMaterial(color, kind), [color, kind]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      {...meshProps}
    />
  );
}
