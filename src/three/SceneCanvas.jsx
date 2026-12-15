import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import EarphoneArtifact from './EarphoneArtifact';
import StudioBackdrop from '../components/StudioBackdrop';
import AcousticHalo3D from '../components/AcousticHalo3D';

function CameraRig({ scrollStateRef, freeOrbit, controlsRef }) {
  const { camera, size } = useThree();
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (freeOrbit) return;
    const s = scrollStateRef.current;
    const isMobile = size.width < 768;
    const aspect = size.width / Math.max(1, size.height);
    const narrowFactor = THREE.MathUtils.clamp(1.46 / aspect, 1.0, isMobile ? 2.22 : 1.52);
    const explodePull = (1 + s.explode * (isMobile ? 0.44 : 0.34)) * narrowFactor;

    const camBaseX = isMobile ? s.camX * 0.85 : s.camX;
    desiredPos.set(
      camBaseX * explodePull,
      s.camY * (1 + s.explode * 0.12),
      s.camZ * explodePull
    );
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, 5.0, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, 5.0, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, 5.0, delta);

    const effTargetX = isMobile ? 0 : s.targetX;
    const effTargetY = isMobile ? -0.54 - s.explode * 0.1 : s.targetY - s.explode * 0.16;
    targetVec.set(effTargetX, effTargetY, s.targetZ ?? 0);
    camera.lookAt(targetVec);

    if (controlsRef.current) {
      controlsRef.current.target.copy(targetVec);
      controlsRef.current.update();
    }
  });

  return null;
}

function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      <group rotation={[-Math.PI / 6, 0.25, 0]}>
        {/* Overhead crisp studio blade softbox */}
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#f8fbff"
          position={[0, 5.2, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 2.2, 1]}
        />
        {/* Crisp Cyan left rim softbox */}
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#bae6fd"
          position={[-5.0, 1.4, -2.4]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[5.6, 1.4, 1]}
        />
        {/* Crisp Platinum right studio rim softbox (neutral silver, no bronze cast) */}
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#e2e8f0"
          position={[5.2, -0.3, -2.0]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[4.8, 1.2, 1]}
        />
        {/* Rear silhouette separation hairlight */}
        <Lightformer
          form="rect"
          intensity={4.2}
          color="#e0f2fe"
          position={[0.4, 1.8, -6]}
          scale={[6.5, 1.0, 1]}
        />
        {/* Subtle emerald floor bounce */}
        <Lightformer
          form="circle"
          intensity={0.55}
          color="#2ed39a"
          position={[0, -4.8, 0.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[6, 6, 1]}
        />
        {/* Deep obsidian front fill card */}
        <Lightformer
          form="rect"
          intensity={0.28}
          color="#0a1018"
          position={[0, 0, 6]}
          scale={[12, 12, 1]}
        />
      </group>
    </Environment>
  );
}

export default function SceneCanvas({ scrollStateRef, freeOrbit, reducedMotion }) {
  const controlsRef = useRef();
  const htmlPortalRef = useRef(null);

  return (
    <div className="fixed inset-0 z-0 h-screen w-screen bg-[#05070A]">
      <StudioBackdrop scrollStateRef={scrollStateRef} reducedMotion={reducedMotion} />
      <div
        ref={htmlPortalRef}
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      />
      <Canvas
        className="relative z-10 h-full w-full"
        dpr={[1, 1.5]}
        shadows
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
        eventPrefix="client"
        camera={{ position: [2.25, 0.34, 3.05], fov: 35, near: 0.1, far: 40 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.14,
        }}
        fallback={
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[#05070A] p-6 text-center text-sm text-[#8290A2]"
          >
            3D preview unavailable.
          </div>
        }
      >
        <ambientLight intensity={0.14} color="#cbd5e1" />
        <directionalLight
          position={[4.2, 5.2, 3.8]}
          intensity={1.1}
          color="#f8fafc"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        {/* Crisp Cyan Rim Light */}
        <spotLight
          position={[-4.8, 2.0, -3.2]}
          angle={0.48}
          penumbra={0.85}
          intensity={1.9}
          color="#7dd3fc"
        />
        {/* Subtle Warm-Platinum Rim Accent (avoids brown/bronze tint on flat stem) */}
        <spotLight
          position={[4.8, -1.1, -2.8]}
          angle={0.48}
          penumbra={0.85}
          intensity={1.1}
          color="#f1f5f9"
        />

        <Suspense fallback={null}>
          <StudioEnvironment />
          <AcousticHalo3D scrollStateRef={scrollStateRef} reducedMotion={reducedMotion} />
          <EarphoneArtifact
            scrollStateRef={scrollStateRef}
            reducedMotion={reducedMotion}
            htmlPortalRef={htmlPortalRef}
          />
          <ContactShadows
            position={[0.25, -1.24, 0]}
            opacity={0.42}
            scale={6.5}
            blur={2.4}
            far={3.5}
            resolution={256}
            color="#020408"
          />
        </Suspense>

        <CameraRig scrollStateRef={scrollStateRef} freeOrbit={freeOrbit} controlsRef={controlsRef} />

        <OrbitControls
          ref={controlsRef}
          enabled={freeOrbit}
          enableZoom={freeOrbit}
          enablePan={false}
          enableDamping
          dampingFactor={0.05}
          minDistance={1.8}
          maxDistance={8.5}
        />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.65}
            luminanceSmoothing={0.22}
            intensity={0.34}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
