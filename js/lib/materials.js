import * as THREE from 'three';
import { organTextures, brushedTexture } from './textures.js';

const memo = new Map();
const once = (key, fn) => { if (!memo.has(key)) memo.set(key, fn()); return memo.get(key); };

export const steel = () => once('steel', () => new THREE.MeshPhysicalMaterial({
  color: 0xc9cfd3, metalness: 1, roughness: 0.32, roughnessMap: brushedTexture(),
}));

export const darkSteel = () => once('darkSteel', () => new THREE.MeshStandardMaterial({ color: 0x4a5257, metalness: 0.9, roughness: 0.4 }));

export const whitePlastic = () => once('whitePlastic', () => new THREE.MeshPhysicalMaterial({
  color: 0xf2f4f5, roughness: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.3,
}));

// Clear acrylic for the enclosures.
// shortcut: transmission is costly with many boxes; on a weak GPU swap to opacity 0.15 transparent.
export const acrylic = () => once('acrylic', () => new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.006, ior: 1.49,
  specularIntensity: 1, envMapIntensity: 1.2, side: THREE.FrontSide,
}));

export const glass = () => once('glass', () => new THREE.MeshPhysicalMaterial({
  color: 0xe8f4f8, roughness: 0.05, transparent: true, opacity: 0.18, metalness: 0, envMapIntensity: 1.5,
}));

export const emissive = (hex, intensity = 3) => new THREE.MeshStandardMaterial({
  color: 0x000000, emissive: new THREE.Color(hex), emissiveIntensity: intensity,
});

// Wet, glossy organ tissue.
export function wetOrgan(base, vein, seed, { rough = 0.36, bump = 2.2, sheen = 0.25 } = {}) {
  return once(`wet-${base}-${vein}-${seed}-${rough}`, () => {
    const { map, bump: bumpMap } = organTextures(base, vein, seed);
    return new THREE.MeshPhysicalMaterial({
      map, bumpMap, bumpScale: bump,
      roughness: rough, clearcoat: 1, clearcoatRoughness: 0.07,
      sheen, sheenColor: new THREE.Color(0xff8a8a), sheenRoughness: 0.4,
    });
  });
}

export const fur = () => once('fur', () => new THREE.MeshPhysicalMaterial({
  color: 0xd9d2c8, roughness: 0.82, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.55,
}));

export const pinkSkin = () => once('pinkSkin', () => new THREE.MeshPhysicalMaterial({
  color: 0xe9a3a6, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color(0xffd0d0),
}));

export const ratEye = () => once('ratEye', () => new THREE.MeshPhysicalMaterial({
  color: 0x3a0008, roughness: 0.05, clearcoat: 1,
}));
