import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { LAYERS } from '../data/layers';
import {
  createBrushedTitaniumTextures,
  createMicroGrainBumpTexture,
  createNozzleMeshTextures,
  createPcbTextures,
} from './proceduralTextures';

function createRoundedRectShape(width, height, radius) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function applyPlanarCircleUVs(geometry, radius) {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const diameter = radius * 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + radius) / diameter;
    uv[i * 2 + 1] = (y + radius) / diameter;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const CHARCOAL_COLOR = new THREE.Color('#1e2024');
const TITANIUM_COLOR = new THREE.Color('#c6cfd9');

/**
 * Create a MeshPhysicalMaterial that smoothly cross-blends between
 * stealth satin-matte dark charcoal (#1e2024, metalness 0.18, roughness 0.34)
 * and smooth brushed raw titanium (metalness 0.92, roughness 0.22).
 */
function createMorphingShellMaterial(microGrainTex, titaniumTex) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: CHARCOAL_COLOR.clone(),
    metalness: 0.18,
    roughness: 0.34,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    bumpMap: microGrainTex,
    bumpScale: 0.0015,
  });

  const uniforms = {
    uTiMix: { value: 0 },
    uTiMap: { value: titaniumTex.map },
    uTiRoughnessMap: { value: titaniumTex.roughnessMap },
  };
  mat.userData.morphUniforms = uniforms;
  mat.customProgramCacheKey = () => 'aether-satin-to-titanium-v2';

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTiMix;
        uniform sampler2D uTiMap;
        uniform sampler2D uTiRoughnessMap;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        #ifdef USE_BUMPMAP
          vec3 tiTex = texture2D( uTiMap, vBumpMapUv * vec2(0.28, 0.24) ).rgb;
          diffuseColor.rgb *= mix( vec3(1.0), tiTex * 1.12, uTiMix );
        #endif`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;
        #ifdef USE_BUMPMAP
          float tiRough = texture2D( uTiRoughnessMap, vBumpMapUv * vec2(0.28, 0.24) ).g;
          roughnessFactor *= mix( 1.0, mix(0.84, 1.22, tiRough), uTiMix );
        #endif`
      );
  };

  return mat;
}

function CalloutPin({ innerRef, label, detail, align = 'top', stemClass = 'h-4' }) {
  const isTop = align === 'top';
  return (
    <div
      ref={innerRef}
      style={{ opacity: 0, visibility: 'hidden' }}
      className="pointer-events-none select-none flex flex-col items-center whitespace-nowrap transition-none"
    >
      {isTop && (
        <div className="mb-1 rounded-lg border border-white/20 bg-[#05070A]/90 px-2 py-1 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.55)] sm:mb-1.5 sm:px-3 sm:py-1.5">
          <div className="font-display text-[10px] font-semibold tracking-[-0.01em] text-[#F8FAFC] sm:text-[11px]">
            {label}
          </div>
          {detail && (
            <div className="font-mono-spec text-[9px] text-[#94A3B8] sm:text-[10px]">{detail}</div>
          )}
        </div>
      )}
      <div className={`flex flex-col items-center ${isTop ? '' : 'flex-col-reverse'}`}>
        <span className={`${stemClass} w-px bg-gradient-to-b from-cyan-300/85 to-emerald-400/25`} />
        <span className="h-2 w-2 rounded-full border border-cyan-200 bg-[#2ED39A] shadow-[0_0_10px_#2ED39A]" />
      </div>
      {!isTop && (
        <div className="mt-1 rounded-lg border border-white/20 bg-[#05070A]/90 px-2 py-1 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.55)] sm:mt-1.5 sm:px-3 sm:py-1.5">
          <div className="font-display text-[10px] font-semibold tracking-[-0.01em] text-[#F8FAFC] sm:text-[11px]">
            {label}
          </div>
          {detail && (
            <div className="font-mono-spec text-[9px] text-[#94A3B8] sm:text-[10px]">{detail}</div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EarphoneArtifact({ scrollStateRef, reducedMotion, htmlPortalRef }) {
  const rootRef = useRef();
  const outerShellRef = useRef();
  const pcbCoreRef = useRef();
  const batteryCellRef = useRef();
  const acousticDriverRef = useRef();
  const acousticMeshRef = useRef();
  const nozzleGroupRef = useRef();
  const ledMatRef = useRef();
  const smdBodyMeshRef = useRef();
  const smdCapMeshRef = useRef();
  const guideLinesRef = useRef();

  const pinDriverRef = useRef(null);
  const pinPcbRef = useRef(null);
  const pinCellRef = useRef(null);

  const textures = useMemo(() => {
    return {
      microGrain: createMicroGrainBumpTexture(12, 12),
      titanium: createBrushedTitaniumTextures(3, 2),
      pcb: createPcbTextures(),
      nozzle: createNozzleMeshTextures(),
    };
  }, []);

  const shellMaterial = useMemo(() => {
    return createMorphingShellMaterial(textures.microGrain, textures.titanium);
  }, [textures]);

  useEffect(() => {
    return () => {
      shellMaterial.dispose();
      textures.microGrain?.dispose?.();
      Object.values(textures.titanium).forEach((tex) => tex?.dispose?.());
      Object.values(textures.pcb).forEach((tex) => tex?.dispose?.());
      Object.values(textures.nozzle).forEach((tex) => tex?.dispose?.());
    };
  }, [textures, shellMaterial]);

  const geometries = useMemo(() => {
    // 1. OUTER SHELL SPLIT ALONG VERTICAL EQUATORIAL SEAM (z = 0.04)
    // Rear Shell + Stem (slides backward in -Z when exploded)
    const rearShellPts = [
      new THREE.Vector2(0.17, -0.39),
      new THREE.Vector2(0.26, -0.37),
      new THREE.Vector2(0.35, -0.30),
      new THREE.Vector2(0.405, -0.18),
      new THREE.Vector2(0.42, -0.04),
      new THREE.Vector2(0.416, 0.04),
      // Clean vertical mating seam face
      new THREE.Vector2(0.364, 0.04),
      new THREE.Vector2(0.365, 0.03),
      new THREE.Vector2(0.36, -0.15),
      new THREE.Vector2(0.30, -0.28),
      new THREE.Vector2(0.19, -0.34),
      new THREE.Vector2(0.17, -0.39),
    ];
    const rearShellGeo = new THREE.LatheGeometry(rearShellPts, 96);

    // Front Acoustic Shell (nozzle side, slides forward in +Z when exploded)
    const frontShellPts = [
      new THREE.Vector2(0.364, 0.04),
      new THREE.Vector2(0.416, 0.04),
      new THREE.Vector2(0.41, 0.10),
      new THREE.Vector2(0.36, 0.22),
      new THREE.Vector2(0.29, 0.30),
      new THREE.Vector2(0.23, 0.34),
      new THREE.Vector2(0.20, 0.34),
      new THREE.Vector2(0.25, 0.28),
      new THREE.Vector2(0.33, 0.17),
      new THREE.Vector2(0.364, 0.04),
    ];
    const frontShellGeo = new THREE.LatheGeometry(frontShellPts, 96);

    // Enforce smooth tangent-continuous radial normals along the outer mating edge (y=0.04)
    // so the contracted housing (explode = 0) shows zero seam crease in studio speculars.
    [rearShellGeo, frontShellGeo].forEach((geo) => {
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const r = Math.hypot(x, z);
        if (Math.abs(y - 0.04) < 0.002 && r > 0.41) {
          const ny = 0.045;
          const inv = 1 / Math.hypot(1, ny);
          norm.setXYZ(i, (x / r) * inv, ny * inv, (z / r) * inv);
        }
      }
      norm.needsUpdate = true;
    });

    // Substantial, flat-faced capsule/pill stem matching flagship earbud proportions
    const stemShape = createRoundedRectShape(0.285, 1.32, 0.1425);
    const stemGeo = new THREE.ExtrudeGeometry(stemShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.038,
      bevelSegments: 10,
      curveSegments: 36,
    });
    stemGeo.center();

    // Recessed circular touch dimple dish near top of stem
    const dimplePts = [
      new THREE.Vector2(0.0, -0.008),
      new THREE.Vector2(0.048, -0.006),
      new THREE.Vector2(0.082, 0.004),
      new THREE.Vector2(0.098, 0.012),
      new THREE.Vector2(0.104, 0.002),
    ];
    const stemDimpleGeo = new THREE.LatheGeometry(dimplePts, 48);

    // Tiny dark microphone pill slot near bottom tip
    const micSlotShape = createRoundedRectShape(0.034, 0.095, 0.017);
    const micSlotGeo = new THREE.ExtrudeGeometry(micSlotShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 4,
      curveSegments: 16,
    });
    micSlotGeo.center();

    // Chamfered metallic accent collar framing the rear frosted-glass cap
    const accentRingPts = [
      new THREE.Vector2(0.165, -0.392),
      new THREE.Vector2(0.185, -0.408),
      new THREE.Vector2(0.215, -0.406),
      new THREE.Vector2(0.23, -0.384),
      new THREE.Vector2(0.212, -0.362),
      new THREE.Vector2(0.17, -0.365),
    ];
    const accentRingGeo = new THREE.LatheGeometry(accentRingPts, 80);

    // Frosted glass capacitive dome cap nestled flush into the rear ovoid curve
    const touchCapPts = [
      new THREE.Vector2(0.0, -0.412),
      new THREE.Vector2(0.098, -0.408),
      new THREE.Vector2(0.17, -0.396),
      new THREE.Vector2(0.17, -0.37),
      new THREE.Vector2(0.0, -0.37),
    ];
    const touchCapGeo = new THREE.LatheGeometry(touchCapPts, 80);

    // 2. PCB CORE (compact r=0.23 to nest cleanly inside thinner bulb)
    const pcbRadius = 0.23;
    const pcbShape = new THREE.Shape();
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const notch =
        Math.exp(-Math.pow((a - Math.PI) * 14, 2)) * 0.015 +
        Math.exp(-Math.pow((a < Math.PI ? a : a - Math.PI * 2) * 14, 2)) * 0.015;
      const r = pcbRadius - notch;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) pcbShape.moveTo(x, y);
      else pcbShape.lineTo(x, y);
    }
    const pcbDiscGeo = new THREE.ExtrudeGeometry(pcbShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.007,
      bevelSegments: 4,
      curveSegments: 64,
    });
    pcbDiscGeo.translate(0, 0, -0.012);
    applyPlanarCircleUVs(pcbDiscGeo, pcbRadius + 0.008);

    const dspShape = createRoundedRectShape(0.115, 0.115, 0.018);
    const dspGeo = new THREE.ExtrudeGeometry(dspShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 4,
      curveSegments: 16,
    });

    const smdBodyShape = createRoundedRectShape(0.028, 0.017, 0.005);
    const smdBodyGeo = new THREE.ExtrudeGeometry(smdBodyShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 3,
      curveSegments: 12,
    });
    smdBodyGeo.center();

    const smdCapShape = createRoundedRectShape(0.01, 0.019, 0.0035);
    const smdCapGeo = new THREE.ExtrudeGeometry(smdCapShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 3,
      curveSegments: 12,
    });
    smdCapGeo.center();

    // 3. BATTERY CELL (compact r=0.215, length 0.145)
    const battPts = [
      new THREE.Vector2(0.0, -0.072),
      new THREE.Vector2(0.18, -0.072),
      new THREE.Vector2(0.205, -0.06),
      new THREE.Vector2(0.215, -0.044),
      new THREE.Vector2(0.215, 0.044),
      new THREE.Vector2(0.205, 0.06),
      new THREE.Vector2(0.18, 0.072),
      new THREE.Vector2(0.0, 0.072),
    ];
    const batteryBodyGeo = new THREE.LatheGeometry(battPts, 80);

    const sleevePts = [
      new THREE.Vector2(0.217, -0.038),
      new THREE.Vector2(0.221, -0.034),
      new THREE.Vector2(0.221, 0.034),
      new THREE.Vector2(0.217, 0.038),
    ];
    const batterySleeveGeo = new THREE.LatheGeometry(sleevePts, 80);

    const tabShape = createRoundedRectShape(0.095, 0.036, 0.017);
    const copperTabGeo = new THREE.ExtrudeGeometry(tabShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 4,
      curveSegments: 20,
    });
    copperTabGeo.center();

    // 4. ACOUSTIC DRIVER (compact r=0.235 to nest cleanly inside thinner throat)
    const magnetPts = [
      new THREE.Vector2(0.135, -0.048),
      new THREE.Vector2(0.222, -0.048),
      new THREE.Vector2(0.235, -0.036),
      new THREE.Vector2(0.235, 0.036),
      new THREE.Vector2(0.222, 0.048),
      new THREE.Vector2(0.135, 0.048),
      new THREE.Vector2(0.124, 0.036),
      new THREE.Vector2(0.124, -0.036),
      new THREE.Vector2(0.135, -0.048),
    ];
    const magnetRingGeo = new THREE.LatheGeometry(magnetPts, 80);

    // Concave brushed titanium diaphragm bowl + pleated suspension surround
    const diaphragmPts = [];
    const domeSegs = 44;
    for (let i = 0; i <= domeSegs; i++) {
      const t = i / domeSegs;
      const r = t * 0.23;
      let y;
      if (t < 0.56) {
        // Concave acoustic piston bowl rising to voice-coil ridge at r=0.13
        const nt = t / 0.56;
        y = 0.014 + Math.pow(nt, 1.8) * 0.036;
      } else {
        // Compliant pleated surround ring sloping cleanly to outer frame
        const st = (t - 0.56) / 0.44;
        y = 0.044 - st * 0.026 + Math.sin(st * Math.PI * 2.5) * 0.009;
      }
      diaphragmPts.push(new THREE.Vector2(r, y));
    }
    const diaphragmGeo = new THREE.LatheGeometry(diaphragmPts, 96);

    // 5. ACOUSTIC MESH & SLIM TAPERED DARK CHARCOAL SILICONE EAR TIP
    const nozzlePts = [
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.202, 0.01),
      new THREE.Vector2(0.205, 0.036),
      new THREE.Vector2(0.155, 0.082),
      new THREE.Vector2(0.15, 0.175),
      new THREE.Vector2(0.172, 0.21),
      new THREE.Vector2(0.165, 0.232),
      new THREE.Vector2(0.13, 0.236),
      new THREE.Vector2(0.124, 0.195),
      new THREE.Vector2(0.124, 0.038),
      new THREE.Vector2(0.15, 0.0),
    ];
    const nozzleGeo = new THREE.LatheGeometry(nozzlePts, 80);

    // Slim, proportional matte charcoal dome ear tip (r_max = 0.275 -> ~78% of slimmer bulb height)
    const tipPts = [
      new THREE.Vector2(0.13, 0.10),
      new THREE.Vector2(0.152, 0.10),
      new THREE.Vector2(0.155, 0.22),
      new THREE.Vector2(0.145, 0.275),
      new THREE.Vector2(0.175, 0.282),
      new THREE.Vector2(0.222, 0.248),
      new THREE.Vector2(0.262, 0.178),
      new THREE.Vector2(0.275, 0.105),
      new THREE.Vector2(0.265, 0.056),
      new THREE.Vector2(0.242, 0.042),
      new THREE.Vector2(0.232, 0.08),
      new THREE.Vector2(0.238, 0.142),
      new THREE.Vector2(0.204, 0.216),
      new THREE.Vector2(0.155, 0.242),
      new THREE.Vector2(0.13, 0.216),
      new THREE.Vector2(0.13, 0.10),
    ];
    const siliconeTipGeo = new THREE.LatheGeometry(tipPts, 80);

    return {
      rearShellGeo,
      frontShellGeo,
      stemGeo,
      stemDimpleGeo,
      micSlotGeo,
      accentRingGeo,
      touchCapGeo,
      pcbDiscGeo,
      dspGeo,
      smdBodyGeo,
      smdCapGeo,
      batteryBodyGeo,
      batterySleeveGeo,
      copperTabGeo,
      magnetRingGeo,
      diaphragmGeo,
      nozzleGeo,
      siliconeTipGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((geo) => geo?.dispose?.());
    };
  }, [geometries]);

  const smdCount = 18;
  useEffect(() => {
    if (!smdBodyMeshRef.current || !smdCapMeshRef.current) return;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < smdCount; i++) {
      const isOuter = i < 12;
      const idx = isOuter ? i : i - 12;
      const total = isOuter ? 12 : 6;
      const angle = (idx / total) * Math.PI * 2 + (isOuter ? 0.14 : 0.52);
      const radius = isOuter ? 0.165 : 0.112;

      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;

      dummy.position.set(x, y, 0.019);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      smdBodyMeshRef.current.setMatrixAt(i, dummy.matrix);

      const dx = Math.cos(angle + Math.PI / 2) * 0.0115;
      const dy = Math.sin(angle + Math.PI / 2) * 0.0115;

      dummy.position.set(x - dx, y - dy, 0.019);
      dummy.updateMatrix();
      smdCapMeshRef.current.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(x + dx, y + dy, 0.019);
      dummy.updateMatrix();
      smdCapMeshRef.current.setMatrixAt(i * 2 + 1, dummy.matrix);
    }

    smdBodyMeshRef.current.instanceMatrix.needsUpdate = true;
    smdCapMeshRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  const layerRefs = useMemo(
    () => [outerShellRef, pcbCoreRef, batteryCellRef, acousticDriverRef, acousticMeshRef],
    []
  );

  useFrame((state, delta) => {
    const s = scrollStateRef.current;
    const explode = s.explode;
    const tiMix = s.tiMix;
    const t = state.clock.elapsedTime;

    // 1. Z-axis layer separation + subtle nozzle/ear-tip stagger inside front assembly
    LAYERS.forEach((layer, idx) => {
      const grp = layerRefs[idx]?.current;
      if (!grp) return;
      const targetZ = THREE.MathUtils.lerp(layer.zAssembled, layer.zExploded, explode);
      grp.position.z = THREE.MathUtils.damp(grp.position.z, targetZ, 7.5, delta);
    });
    if (nozzleGroupRef.current) {
      const targetNozzleZ = 0.32 + explode * 0.14;
      nozzleGroupRef.current.position.z = THREE.MathUtils.damp(
        nozzleGroupRef.current.position.z,
        targetNozzleZ,
        7.5,
        delta
      );
    }

    // 2. Smooth PBR transition: Satin-Matte Charcoal (#1e2024) -> Smooth Brushed Raw Titanium
    if (shellMaterial.userData.morphUniforms) {
      shellMaterial.userData.morphUniforms.uTiMix.value = tiMix;
      shellMaterial.color.lerpColors(CHARCOAL_COLOR, TITANIUM_COLOR, tiMix);
      shellMaterial.metalness = THREE.MathUtils.lerp(0.18, 0.92, tiMix);
      shellMaterial.roughness = THREE.MathUtils.lerp(0.34, 0.22, tiMix);
      shellMaterial.clearcoat = THREE.MathUtils.lerp(0.12, 0.04, tiMix);
      shellMaterial.bumpScale = THREE.MathUtils.lerp(0.0015, 0.003, tiMix);
    }

    // 3. Root position shift, slow idle rotation, and pointer-driven magnetic tilt parallax
    if (rootRef.current) {
      const isMobile = state.size.width < 768;
      const targetOffsetX = isMobile ? s.modelOffsetX * 0.12 : s.modelOffsetX;
      const baseOffsetY = isMobile ? 0.36 : 0.28;
      const floatY = reducedMotion ? 0 : Math.sin(t * 1.15) * 0.03;
      rootRef.current.position.y = THREE.MathUtils.damp(rootRef.current.position.y, baseOffsetY + floatY, 6, delta);
      rootRef.current.position.x = THREE.MathUtils.damp(rootRef.current.position.x, targetOffsetX, 5.5, delta);

      if (!s.freeOrbit) {
        const ptrStrength = s.pointerWeight;
        const ptrYaw = reducedMotion ? 0 : state.pointer.x * 0.24 * ptrStrength;
        const ptrPitch = reducedMotion ? 0 : -state.pointer.y * 0.16 * ptrStrength;
        const slowSpin = reducedMotion ? 0 : Math.sin(t * 0.38) * 0.1 * ptrStrength;

        const targetRotY = -0.5 + s.yawOffset + slowSpin + ptrYaw;
        const targetRotX = 0.1 + s.pitchOffset + ptrPitch;
        const targetRotZ = reducedMotion ? 0 : -state.pointer.x * 0.05 * ptrStrength;

        rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, targetRotY, 5.2, delta);
        rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, targetRotX, 5.2, delta);
        rootRef.current.rotation.z = THREE.MathUtils.damp(rootRef.current.rotation.z, targetRotZ, 5.2, delta);
      }
    }

    // 4. Status LED HDR pulse for subtle Bloom
    if (ledMatRef.current) {
      ledMatRef.current.emissiveIntensity = reducedMotion ? 3.4 : 3.2 + Math.sin(t * 2.4) * 0.8;
    }

    // 5. Axial guide rails during exploded dissection
    if (guideLinesRef.current) {
      const targetOpacity = THREE.MathUtils.clamp((explode - 0.15) * 0.42, 0, 0.28);
      guideLinesRef.current.children.forEach((line) => {
        if (line.material) {
          line.material.opacity = THREE.MathUtils.damp(line.material.opacity, targetOpacity, 6, delta);
        }
      });
    }

    // 6. Smoothly fade 3D <Html> callout pins via direct DOM style
    const pinOpacity = THREE.MathUtils.clamp(s.calloutOpacity, 0, 1);
    const vis = pinOpacity > 0.02 ? 'visible' : 'hidden';
    [pinDriverRef.current, pinPcbRef.current, pinCellRef.current].forEach((el) => {
      if (!el) return;
      el.style.opacity = pinOpacity.toFixed(3);
      el.style.visibility = vis;
    });
  });

  return (
    <group ref={rootRef} rotation={[0.1, -0.5, 0]} position={[0.25, 0.28, 0]}>
      {/* Axial CAD guide rails spanning the compact exploded stack */}
      <group ref={guideLinesRef}>
        {[
          [0, 0.32],
          [0.28, -0.16],
          [-0.28, -0.16],
        ].map(([gx, gy], i) => (
          <mesh key={i} position={[gx, gy, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0018, 0.0018, 1.72, 8]} />
            <meshBasicMaterial color="#94a3b8" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* LAYER 1: outerShell — Rear Shell Half + Stem (slides backward along -Z when exploded) */}
      <group ref={outerShellRef} name="outerShell" position={[0, 0, LAYERS[0].zAssembled]}>
        {/* Rear half of horizontal ovoid acoustic chamber */}
        <mesh
          geometry={geometries.rearShellGeo}
          material={shellMaterial}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.76, 1.06, 0.72]}
          castShadow
          receiveShadow
        />

        {/* Substantial flat-faced pill stem brought down onto the mid-upper side flank */}
        <group position={[0.31, 0.05, -0.22]} rotation={[-0.52, 0, 0.04]}>
          <group rotation={[0, -Math.PI / 2 + 0.28, 0]}>
            <mesh
              geometry={geometries.stemGeo}
              material={shellMaterial}
              position={[0, -0.55, 0]}
              castShadow
              receiveShadow
            />

            {/* Subtle recessed circular touch dimple near upper section of stem */}
            <mesh
              geometry={geometries.stemDimpleGeo}
              position={[0, -0.02, -0.056]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <meshStandardMaterial color="#181a1e" metalness={0.22} roughness={0.42} />
            </mesh>
            <mesh position={[0, -0.02, -0.058]}>
              <torusGeometry args={[0.098, 0.0045, 16, 48]} />
              <meshStandardMaterial color="#3c424c" metalness={0.65} roughness={0.28} />
            </mesh>

            {/* Tiny dark microphone slot near bottom tip */}
            <mesh geometry={geometries.micSlotGeo} position={[0, -1.06, -0.054]}>
              <meshStandardMaterial color="#050608" metalness={0.1} roughness={0.92} />
            </mesh>
          </group>
        </group>

        {/* Chamfered metallic accent collar around rear dome cap */}
        <mesh
          geometry={geometries.accentRingGeo}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.76, 1.06, 0.72]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#454c57" metalness={0.88} roughness={0.28} />
        </mesh>

        {/* Recessed concentric micro-ring under frosted glass */}
        <mesh position={[0, 0, -0.4]} scale={[0.76, 0.72, 1]}>
          <torusGeometry args={[0.115, 0.004, 18, 56]} />
          <meshStandardMaterial color="#58616e" metalness={0.9} roughness={0.25} />
        </mesh>

        {/* Frosted glass capacitive dome cap */}
        <mesh
          geometry={geometries.touchCapGeo}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.76, 1.06, 0.72]}
        >
          <meshPhysicalMaterial
            color="#cfd8e3"
            transmission={0.78}
            opacity={1}
            transparent
            roughness={0.28}
            metalness={0.02}
            ior={1.52}
            thickness={0.18}
            clearcoat={0.85}
            clearcoatRoughness={0.18}
          />
        </mesh>
      </group>

      {/* LAYER 2: pcbCore — Compact emerald/gold micro-PCB disc */}
      <group ref={pcbCoreRef} name="pcbCore" position={[0, 0, LAYERS[1].zAssembled]}>
        <mesh geometry={geometries.pcbDiscGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.pcb.map}
            normalMap={textures.pcb.normalMap}
            normalScale={[0.6, 0.6]}
            roughnessMap={textures.pcb.roughnessMap}
            metalness={0.48}
            roughness={0.62}
          />
        </mesh>

        <mesh position={[0, 0, 0.0]}>
          <torusGeometry args={[0.23, 0.007, 18, 64]} />
          <meshStandardMaterial color="#d8ae58" metalness={0.96} roughness={0.22} />
        </mesh>

        <mesh geometry={geometries.dspGeo} position={[0, 0, 0.012]}>
          <meshStandardMaterial color="#101418" metalness={0.35} roughness={0.28} />
        </mesh>

        <mesh position={[0, 0, 0.024]}>
          <torusGeometry args={[0.038, 0.003, 16, 40]} />
          <meshStandardMaterial color="#e0b65e" metalness={0.95} roughness={0.18} />
        </mesh>

        <instancedMesh ref={smdBodyMeshRef} args={[geometries.smdBodyGeo, undefined, smdCount]}>
          <meshStandardMaterial color="#584333" metalness={0.2} roughness={0.38} />
        </instancedMesh>

        <instancedMesh ref={smdCapMeshRef} args={[geometries.smdCapGeo, undefined, smdCount * 2]}>
          <meshStandardMaterial color="#e6bf67" metalness={0.96} roughness={0.18} />
        </instancedMesh>

        <group position={[0.132, 0.116, 0.019]}>
          <mesh>
            <sphereGeometry args={[0.016, 24, 24]} />
            <meshStandardMaterial
              ref={ledMatRef}
              color="#2ed39a"
              emissive="#2ed39a"
              emissiveIntensity={3.4}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <sphereGeometry args={[0.032, 24, 24]} />
            <meshPhysicalMaterial
              color="#a7f3d0"
              transmission={0.78}
              transparent
              roughness={0.12}
              ior={1.48}
              thickness={0.06}
            />
          </mesh>
        </group>

        <Html
          position={[0.06, 0.56, 0]}
          center
          portal={htmlPortalRef}
          style={{ pointerEvents: 'none' }}
        >
          <CalloutPin
            innerRef={pinPcbRef}
            label="H2 Neural PCB"
            detail="6-layer gold interconnect"
            align="top"
            stemClass="h-6 sm:h-7"
          />
        </Html>
      </group>

      {/* LAYER 3: batteryCell — Brushed-steel cylindrical micro-battery */}
      <group ref={batteryCellRef} name="batteryCell" position={[0, 0, LAYERS[2].zAssembled]}>
        <mesh geometry={geometries.batteryBodyGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.titanium.map}
            normalMap={textures.titanium.normalMap}
            normalScale={[0.12, 0.12]}
            roughnessMap={textures.titanium.roughnessMap}
            color="#c8d0da"
            metalness={0.92}
            roughness={0.32}
          />
        </mesh>

        <mesh geometry={geometries.batterySleeveGeo} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#0e171d" metalness={0.15} roughness={0.62} />
        </mesh>

        <mesh position={[0, 0, 0.038]}>
          <torusGeometry args={[0.217, 0.004, 16, 56]} />
          <meshStandardMaterial color="#249e74" metalness={0.65} roughness={0.32} />
        </mesh>

        <mesh position={[0, 0, -0.074]}>
          <torusGeometry args={[0.105, 0.008, 16, 56]} />
          <meshStandardMaterial color="#d4895a" metalness={0.96} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.074]}>
          <torusGeometry args={[0.092, 0.007, 16, 56]} />
          <meshStandardMaterial color="#d4895a" metalness={0.96} roughness={0.22} />
        </mesh>

        {[0, 1].map((idx) => (
          <mesh
            key={idx}
            geometry={geometries.copperTabGeo}
            position={[idx === 0 ? -0.065 : 0.065, idx === 0 ? 0.065 : -0.065, -0.08]}
            rotation={[0, 0, idx === 0 ? -0.75 : 2.39]}
          >
            <meshStandardMaterial color="#dc9364" metalness={0.96} roughness={0.2} />
          </mesh>
        ))}

        <Html
          position={[0, -0.38, 0]}
          center
          portal={htmlPortalRef}
          style={{ pointerEvents: 'none' }}
        >
          <CalloutPin
            innerRef={pinCellRef}
            label="48h Solid-State Cell"
            detail="316L steel & OFC tabs"
            align="bottom"
          />
        </Html>
      </group>

      {/* LAYER 4: acousticDriver — Compact 11mm titanium dome driver */}
      <group ref={acousticDriverRef} name="acousticDriver" position={[0, 0, LAYERS[3].zAssembled]}>
        <mesh geometry={geometries.magnetRingGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.titanium.map}
            normalMap={textures.titanium.normalMap}
            normalScale={[0.14, 0.14]}
            color="#4a5360"
            metalness={0.9}
            roughness={0.28}
          />
        </mesh>

        <mesh position={[0, 0, -0.032]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.122, 0.122, 0.02, 64]} />
          <meshStandardMaterial color="#7e8896" metalness={0.92} roughness={0.3} />
        </mesh>

        <group position={[0, 0, 0.01]}>
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={i} position={[0, 0, -0.02 + i * 0.0105]}>
              <torusGeometry args={[0.13, 0.0058, 14, 56]} />
              <meshStandardMaterial color="#d88248" metalness={0.97} roughness={0.18} />
            </mesh>
          ))}
        </group>

        {/* Front copper voice-coil former collar visible around the concave titanium dome */}
        <mesh position={[0, 0, 0.048]}>
          <torusGeometry args={[0.128, 0.007, 16, 64]} />
          <meshStandardMaterial color="#df8a50" metalness={0.97} roughness={0.16} />
        </mesh>

        <mesh geometry={geometries.diaphragmGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.titanium.map}
            normalMap={textures.titanium.normalMap}
            normalScale={[0.14, 0.14]}
            roughnessMap={textures.titanium.roughnessMap}
            color="#d0d8e2"
            metalness={0.94}
            roughness={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>

        <Html
          position={[-0.08, 0.36, 0]}
          center
          portal={htmlPortalRef}
          style={{ pointerEvents: 'none' }}
        >
          <CalloutPin
            innerRef={pinDriverRef}
            label="11mm Titanium Driver"
            detail="N52 ring & copper coil"
            align="top"
            stemClass="h-3 sm:h-4"
          />
        </Html>
      </group>

      {/* LAYER 5: acousticMesh — Split Front Acoustic Shell + close Nozzle & Ear Tip */}
      <group ref={acousticMeshRef} name="acousticMesh" position={[0, 0, LAYERS[4].zAssembled]}>
        {/* Front acoustic shell half (mates flush at z=0.04 when assembled; slides forward when exploded) */}
        <mesh
          geometry={geometries.frontShellGeo}
          material={shellMaterial}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.76, 1.06, 0.72]}
          castShadow
          receiveShadow
        />

        {/* Nozzle + Ear Tip kept close to front shell */}
        <group ref={nozzleGroupRef} position={[0, 0, 0.32]} rotation={[0.06, 0.14, 0]}>
          <mesh geometry={geometries.nozzleGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#252930"
              metalness={0.72}
              roughness={0.38}
            />
          </mesh>

          {/* Subtle dark gunmetal micro-perforated acoustic grille */}
          <mesh position={[0, 0, 0.215]}>
            <circleGeometry args={[0.132, 64]} />
            <meshStandardMaterial
              color="#1b1f26"
              metalness={0.78}
              roughness={0.44}
              alphaMap={textures.nozzle.alphaMap}
              normalMap={textures.nozzle.normalMap}
              normalScale={[0.35, 0.35]}
              alphaTest={0.38}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh position={[0, 0, 0.188]}>
            <circleGeometry args={[0.124, 48]} />
            <meshStandardMaterial color="#07080b" roughness={0.95} metalness={0.05} />
          </mesh>

          {/* Slim tapered dark matte charcoal silicone ear tip */}
          <mesh geometry={geometries.siliconeTipGeo} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial
              color="#23252a"
              roughness={0.55}
              metalness={0.02}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
