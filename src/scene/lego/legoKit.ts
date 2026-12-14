import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Authentic LEGO physical ratios scaled to the village world:
 * - 1 stud pitch = 0.32 world units (a 1.35u minifigure is ~4.2 studs tall, matching real LEGO)
 * - 1 plate height = 0.4 * stud pitch (exact 3.2mm / 8mm LEGO ratio)
 * - 1 brick height = 3 plates = 1.2 * stud pitch (exact 9.6mm / 8mm LEGO ratio)
 * - Stud diameter = 0.6 * stud pitch (exact 4.8mm / 8mm LEGO ratio)
 */
export const LEGO_STUD_PITCH = 0.32;
export const LEGO_PLATE_H = 0.128;
export const LEGO_BRICK_H = LEGO_PLATE_H * 3; // 0.384
export const LEGO_STUD_R = LEGO_STUD_PITCH * 0.3; // 0.096
export const LEGO_STUD_H = LEGO_STUD_PITCH * 0.19; // 0.0608
export const LEGO_SEAM_GAP = 0.01;

export const LEGO_COLORS = {
  white: '#f4f7fb',
  snowTint: '#e3edf8',
  red: '#c91a09',
  darkRed: '#7b1113',
  green: '#237841',
  darkGreen: '#184632',
  brightGreen: '#4bbd4f',
  lime: '#92c83e',
  yellow: '#f5cd2f',
  orange: '#fe8a18',
  blue: '#0055bf',
  mediumBlue: '#5a93db',
  transLightBlue: '#78bce6',
  transClear: '#d8f2ff',
  transYellow: '#ffd747',
  pearlGold: '#e3b23c',
  reddishBrown: '#612d14',
  darkBrown: '#3a1c0d',
  mediumNougat: '#b36e38',
  darkTan: '#958a73',
  tan: '#e4cd9e',
  lightBluishGray: '#a3a9ae',
  darkBluishGray: '#595f66',
  black: '#1c232b',
  darkPurple: '#4b2d7f',
  magenta: '#b8256f',
  pink: '#f38ca8',
} as const;

export type LegoMaterialKind = 'plastic' | 'metallic' | 'trans' | 'matte';

const materialCache = new Map<string, THREE.Material>();

/**
 * Returns a cached glossy ABS LEGO plastic (or pearl-gold metallic / translucent) material.
 */
export function getLegoMaterial(color: string, kind: LegoMaterialKind = 'plastic'): THREE.Material {
  const key = `${kind}:${color}`;
  const cached = materialCache.get(key);
  if (cached) return cached;

  let mat: THREE.Material;
  if (kind === 'metallic') {
    mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.84,
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.35,
    });
  } else if (kind === 'trans') {
    mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.02,
      roughness: 0.09,
      transparent: true,
      opacity: 0.76,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.4,
    });
  } else if (kind === 'matte') {
    mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.0,
      roughness: 0.34,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.05,
    });
  } else {
    // Classic injection-molded glossy LEGO ABS plastic
    mat = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.0,
      roughness: 0.2,
      clearcoat: 0.62,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
    });
  }

  materialCache.set(key, mat);
  return mat;
}

const sharedStudGeoCache = new Map<number, THREE.BufferGeometry>();

export function getSharedStudGeometry(segments = 12): THREE.BufferGeometry {
  const cached = sharedStudGeoCache.get(segments);
  if (cached) return cached;
  const geo = new THREE.CylinderGeometry(
    LEGO_STUD_R * 0.96,
    LEGO_STUD_R,
    LEGO_STUD_H,
    segments,
    1,
    false,
  );
  // Base at y = 0, top at y = LEGO_STUD_H
  geo.translate(0, LEGO_STUD_H * 0.5, 0);
  sharedStudGeoCache.set(segments, geo);
  return geo;
}

/**
 * Strips UVs / normalizes attributes so BoxGeometry and CylinderGeometry can merge cleanly.
 */
export function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!nonIndexed.attributes.normal) {
    nonIndexed.computeVertexNormals();
  }
  // Keep only position and normal for clean uniform merging
  for (const attrName of Object.keys(nonIndexed.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal') {
      nonIndexed.deleteAttribute(attrName);
    }
  }
  return nonIndexed;
}

const brickGeoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Builds (and caches) a single merged BufferGeometry for a LEGO brick/plate
 * of size (studsX, platesY, studsZ), centered in X/Z with base at y = 0.
 * Leaves a subtle seam gap on X/Z so stacked bricks visibly separate.
 */
export function getLegoBrickGeometry(
  studsX: number,
  platesY: number,
  studsZ: number,
  withStuds = true,
  studSegments = 10,
): THREE.BufferGeometry {
  const key = `${studsX}x${platesY}x${studsZ}:${withStuds ? 1 : 0}:${studSegments}`;
  const cached = brickGeoCache.get(key);
  if (cached) return cached;

  const w = Math.max(0.05, studsX * LEGO_STUD_PITCH - LEGO_SEAM_GAP);
  const h = Math.max(0.04, platesY * LEGO_PLATE_H - LEGO_SEAM_GAP * 0.4);
  const d = Math.max(0.05, studsZ * LEGO_STUD_PITCH - LEGO_SEAM_GAP);

  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.BoxGeometry(w, h, d);
  body.translate(0, h * 0.5, 0);
  parts.push(normalizeForMerge(body));
  body.dispose();

  if (withStuds) {
    const sxCount = Math.max(1, Math.round(studsX));
    const szCount = Math.max(1, Math.round(studsZ));
    const startX = -((sxCount - 1) * LEGO_STUD_PITCH) * 0.5;
    const startZ = -((szCount - 1) * LEGO_STUD_PITCH) * 0.5;
    const baseStud = new THREE.CylinderGeometry(
      LEGO_STUD_R * 0.96,
      LEGO_STUD_R,
      LEGO_STUD_H,
      studSegments,
    );
    const normStud = normalizeForMerge(baseStud);
    baseStud.dispose();

    for (let ix = 0; ix < sxCount; ix++) {
      for (let iz = 0; iz < szCount; iz++) {
        const s = normStud.clone();
        s.translate(
          startX + ix * LEGO_STUD_PITCH,
          h + LEGO_STUD_H * 0.5 - 0.002,
          startZ + iz * LEGO_STUD_PITCH,
        );
        parts.push(s);
      }
    }
    normStud.dispose();
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  brickGeoCache.set(key, merged);
  return merged;
}

const roundBrickGeoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Builds a cylindrical LEGO brick (e.g., 1x1 round brick, 2x2 round brick)
 * with base at y = 0 and an optional stud on top.
 */
export function getLegoRoundBrickGeometry(
  studDiameter: number,
  platesY: number,
  withStud = true,
  segments = 14,
): THREE.BufferGeometry {
  const key = `r:${studDiameter}x${platesY}:${withStud ? 1 : 0}:${segments}`;
  const cached = roundBrickGeoCache.get(key);
  if (cached) return cached;

  const r = Math.max(0.03, (studDiameter * LEGO_STUD_PITCH - LEGO_SEAM_GAP) * 0.5);
  const h = Math.max(0.04, platesY * LEGO_PLATE_H - LEGO_SEAM_GAP * 0.4);
  const parts: THREE.BufferGeometry[] = [];

  const body = new THREE.CylinderGeometry(r, r, h, segments);
  body.translate(0, h * 0.5, 0);
  parts.push(normalizeForMerge(body));
  body.dispose();

  if (withStud) {
    const stud = new THREE.CylinderGeometry(
      LEGO_STUD_R * 0.96,
      LEGO_STUD_R,
      LEGO_STUD_H,
      Math.min(12, segments),
    );
    stud.translate(0, h + LEGO_STUD_H * 0.5 - 0.002, 0);
    parts.push(normalizeForMerge(stud));
    stud.dispose();
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  roundBrickGeoCache.set(key, merged);
  return merged;
}

/**
 * Builds a custom-sized LEGO box with an automatic grid of top studs matching its world dimensions.
 * Centered in X/Z, base at y = 0.
 */
export function buildCustomLegoBoxGeometry(
  width: number,
  height: number,
  depth: number,
  withStuds = true,
  studPitch = LEGO_STUD_PITCH,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.BoxGeometry(
    Math.max(0.03, width - LEGO_SEAM_GAP * 0.7),
    Math.max(0.03, height - LEGO_SEAM_GAP * 0.3),
    Math.max(0.03, depth - LEGO_SEAM_GAP * 0.7),
  );
  body.translate(0, height * 0.5, 0);
  parts.push(normalizeForMerge(body));
  body.dispose();

  if (withStuds) {
    const nx = Math.max(1, Math.floor(width / studPitch));
    const nz = Math.max(1, Math.floor(depth / studPitch));
    const startX = -((nx - 1) * studPitch) * 0.5;
    const startZ = -((nz - 1) * studPitch) * 0.5;
    const studR = Math.min(LEGO_STUD_R, studPitch * 0.3);
    const studH = Math.min(LEGO_STUD_H, studPitch * 0.19);
    const baseStud = new THREE.CylinderGeometry(studR * 0.96, studR, studH, 10);
    const normStud = normalizeForMerge(baseStud);
    baseStud.dispose();

    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz; iz++) {
        const s = normStud.clone();
        s.translate(startX + ix * studPitch, height + studH * 0.5 - 0.003, startZ + iz * studPitch);
        parts.push(s);
      }
    }
    normStud.dispose();
  }

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}
