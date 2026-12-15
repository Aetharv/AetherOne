import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const CYAN_GLOW = new THREE.Color('#00e8ff');
const AMBER_GLOW = new THREE.Color('#ff9b1f');

export default function AcousticHalo3D({ scrollStateRef }) {
  const rearLightRef = useRef();

  useFrame((state, delta) => {
    const s = scrollStateRef.current;
    const tiMix = s.tiMix;
    const isMobile = state.size.width < 768;
    const effectiveModelX = isMobile ? s.modelOffsetX * 0.12 : s.modelOffsetX;

    if (rearLightRef.current) {
      rearLightRef.current.color.lerpColors(CYAN_GLOW, AMBER_GLOW, tiMix);
      rearLightRef.current.position.x = THREE.MathUtils.damp(
        rearLightRef.current.position.x,
        effectiveModelX,
        5.0,
        delta
      );
      rearLightRef.current.position.z = THREE.MathUtils.damp(
        rearLightRef.current.position.z,
        -1.05 - s.explode * 0.45,
        5.5,
        delta
      );
    }
  });

  return (
    <pointLight
      ref={rearLightRef}
      position={[0.25, 0.2, -1.05]}
      intensity={4.2}
      distance={6.5}
      decay={2}
      color="#00e8ff"
    />
  );
}
