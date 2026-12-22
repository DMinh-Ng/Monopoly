import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GameFeelParticles3DProps {
  pulseId: number | null;
  pulseKind: 'dice' | 'landmark' | null;
  pulseStartMs?: number | null;
}

const PARTICLE_COUNT = 54;
const BURST_DURATION_MS = 740;

/**
 * Lightweight GPU Points sparkle burst triggered on dice roll & property/landmark build.
 * Strictly follows Three.js Pro Max rules: single BufferGeometry, reused arrays, explicit dispose.
 */
export const GameFeelParticles3D: React.FC<GameFeelParticles3DProps> = ({
  pulseId,
  pulseKind,
  pulseStartMs,
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const startMsRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const originsRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const velocitiesRef = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const palette = [
      new THREE.Color('#FDE047'),
      new THREE.Color('#FB923C'),
      new THREE.Color('#34D399'),
      new THREE.Color('#38BDF8'),
      new THREE.Color('#F472B6'),
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -10;
      positions[i * 3 + 2] = 0;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    return { geometry: geo, material: mat };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    if (!pulseId) return;
    const now = performance.now();
    const startMs = pulseStartMs ?? now;
    if (now - startMs >= BURST_DURATION_MS) {
      activeRef.current = false;
      material.opacity = 0;
      return;
    }
    startMsRef.current = startMs;
    activeRef.current = true;
    const pos = geometry.attributes.position.array as Float32Array;
    const orig = originsRef.current;
    const vel = velocitiesRef.current;
    const spread = pulseKind === 'landmark' ? 5.2 : 3.0;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + (i % 5) * 0.21;
      const speed = (0.35 + ((i * 19) % 10) / 12) * spread;
      orig[i * 3] = Math.cos(angle) * 0.4;
      orig[i * 3 + 1] = 0.55;
      orig[i * 3 + 2] = Math.sin(angle) * 0.4;
      pos[i * 3] = orig[i * 3];
      pos[i * 3 + 1] = orig[i * 3 + 1];
      pos[i * 3 + 2] = orig[i * 3 + 2];

      vel[i * 3] = Math.cos(angle) * speed;
      vel[i * 3 + 1] = 2.6 + ((i * 7) % 10) * 0.32;
      vel[i * 3 + 2] = Math.sin(angle) * speed;
    }
    geometry.attributes.position.needsUpdate = true;
  }, [pulseId, pulseKind, pulseStartMs, geometry, material]);

  useFrame(() => {
    if (!activeRef.current) {
      if (material.opacity !== 0) material.opacity = 0;
      return;
    }
    const elapsedMs = Math.max(0, performance.now() - startMsRef.current);
    const progress = elapsedMs / BURST_DURATION_MS;
    if (progress >= 1) {
      activeRef.current = false;
      material.opacity = 0;
      return;
    }
    const tSec = elapsedMs / 1000;
    const pos = geometry.attributes.position.array as Float32Array;
    const orig = originsRef.current;
    const vel = velocitiesRef.current;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3] = orig[i * 3] + vel[i * 3] * tSec;
      pos[i * 3 + 1] = Math.max(
        0.1,
        orig[i * 3 + 1] + vel[i * 3 + 1] * tSec - 0.5 * 6.8 * tSec * tSec,
      );
      pos[i * 3 + 2] = orig[i * 3 + 2] + vel[i * 3 + 2] * tSec;
    }

    geometry.attributes.position.needsUpdate = true;
    material.opacity = Math.max(0, 1 - progress) * 0.92;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
};
