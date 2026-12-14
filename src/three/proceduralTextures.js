import * as THREE from 'three';

function createOffscreenCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/**
 * Convert a normalized float heightfield [0..1] into a tangent-space normal map Texture.
 */
function heightToNormalTexture(heightData, size, strength = 2.0, repeatX = 1, repeatY = 1) {
  const canvas = createOffscreenCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // 3x3 Sobel kernel for smooth, tileable gradients
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;

      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = dz * invLen;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic 2x2 twill woven carbon-fiber PBR maps (map, normalMap, roughnessMap).
 */
export function createCarbonFiberTextures(repeatX = 7, repeatY = 7) {
  const size = 256;
  const cell = 16; // 16 cells across -> 4 twill repeats per tile
  const height = new Float32Array(size * size);

  const mapCanvas = createOffscreenCanvas(size);
  const mapCtx = mapCanvas.getContext('2d');
  const mapImg = mapCtx.createImageData(size, size);

  const roughCanvas = createOffscreenCanvas(size);
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const cy = Math.floor(y / cell);
    const ly = (y % cell) / cell; // [0..1) inside tow cell

    for (let x = 0; x < size; x++) {
      const cx = Math.floor(x / cell);
      const lx = (x % cell) / cell;

      // 2x2 twill rule: shifts by 1 cell per row
      const phase = (cx + cy) % 4;
      const isWarp = phase < 2;

      // Parabolic crown across tow width, plus micro-filament striations along tow direction
      const across = isWarp ? lx : ly;
      const along = isWarp ? ly : lx;

      const crown = Math.sin(across * Math.PI);
      const microStrands = 0.5 + 0.5 * Math.sin(across * Math.PI * 10.0);
      const crossDip = Math.sin(along * Math.PI);

      // Combine crown + subtle weave undulation
      const h = 0.22 + 0.58 * crown * (0.72 + 0.28 * crossDip) + 0.08 * microStrands * crown;
      height[y * size + x] = h;

      // Albedo: deep graphite carbon tows vs darker epoxy matrix
      const baseTone = isWarp ? 26 + h * 26 : 19 + h * 20;
      const idx = (y * size + x) * 4;
      mapImg.data[idx] = Math.round(baseTone * 0.94);
      mapImg.data[idx + 1] = Math.round(baseTone * 0.98);
      mapImg.data[idx + 2] = Math.round(baseTone * 1.06);
      mapImg.data[idx + 3] = 255;

      // Roughness: resin valleys rougher (~0.56), carbon tow crowns sleeker (~0.24)
      const roughVal = Math.round((0.58 - h * 0.34) * 255);
      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  return {
    map: configureTexture(mapCanvas, { repeatX, repeatY, srgb: true }),
    roughnessMap: configureTexture(roughCanvas, { repeatX, repeatY, srgb: false }),
    normalMap: heightToNormalTexture(height, size, 2.8, repeatX, repeatY),
  };
}

/**
 * Deterministic brushed titanium / machined stainless steel PBR maps.
 */
export function createBrushedTitaniumTextures(repeatX = 2, repeatY = 2) {
  const size = 256;
  const height = new Float32Array(size * size);

  const mapCanvas = createOffscreenCanvas(size);
  const mapCtx = mapCanvas.getContext('2d');
  const mapImg = mapCtx.createImageData(size, size);

  const roughCanvas = createOffscreenCanvas(size);
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);

  // Deterministic pseudo-random per row for crisp anisotropic lathe/brush lines
  const rowSeed = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    const s = Math.sin(y * 12.9898 + 78.233) * 43758.5453;
    rowSeed[y] = s - Math.floor(s);
  }

  for (let y = 0; y < size; y++) {
    const streak = rowSeed[y];
    const fineBand = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 64.0 + streak * 3.1);

    for (let x = 0; x < size; x++) {
      // Subtle horizontal variation so brush streaks are continuous with micro-grain
      const grain = 0.5 + 0.5 * Math.sin((x / size) * Math.PI * 10.0 + streak * 19.0);
      const h = 0.35 + 0.42 * streak + 0.15 * fineBand + 0.08 * grain;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const lum = Math.round(168 + h * 46);
      mapImg.data[idx] = Math.round(lum * 0.96);
      mapImg.data[idx + 1] = Math.round(lum * 0.99);
      mapImg.data[idx + 2] = Math.min(255, Math.round(lum * 1.03));
      mapImg.data[idx + 3] = 255;

      const rough = Math.round((0.18 + (1 - h) * 0.22) * 255);
      roughImg.data[idx] = rough;
      roughImg.data[idx + 1] = rough;
      roughImg.data[idx + 2] = rough;
      roughImg.data[idx + 3] = 255;
    }
  }

  mapCtx.putImageData(mapImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  return {
    map: configureTexture(mapCanvas, { repeatX, repeatY, srgb: true }),
    roughnessMap: configureTexture(roughCanvas, { repeatX, repeatY, srgb: false }),
    normalMap: heightToNormalTexture(height, size, 0.55, repeatX, repeatY),
  };
}

/**
 * Imperceptible micro-grain bead-blast bump texture for satin-matte polycarbonate.
 */
export function createMicroGrainBumpTexture(repeatX = 12, repeatY = 12) {
  const size = 256;
  const canvas = createOffscreenCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const n = s - Math.floor(s);
      const val = Math.round(112 + n * 32);
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return configureTexture(canvas, { repeatX, repeatY, srgb: false });
}

/**
 * Emerald & immersion-gold micro-PCB disc maps (planar UV mapped).
 */
export function createPcbTextures() {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;

  const mapCanvas = createOffscreenCanvas(size);
  const ctx = mapCanvas.getContext('2d');

  const roughCanvas = createOffscreenCanvas(size);
  const rCtx = roughCanvas.getContext('2d');

  // Base emerald solder mask
  ctx.fillStyle = '#072a20';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = 'rgb(118, 118, 118)'; // ~0.46 satin mask
  rCtx.fillRect(0, 0, size, size);

  // Subtle substrate weave grid
  ctx.strokeStyle = 'rgba(18, 86, 63, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Concentric & radial gold traces
  const drawGoldTrace = (drawFn, width = 3) => {
    ctx.strokeStyle = '#d4aa52';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    drawFn(ctx);
    ctx.stroke();

    rCtx.strokeStyle = 'rgb(42, 42, 42)'; // glossy immersion gold
    rCtx.lineWidth = width + 1;
    rCtx.lineCap = 'round';
    rCtx.beginPath();
    drawFn(rCtx);
    rCtx.stroke();
  };

  [86, 130, 174, 212].forEach((radius, idx) => {
    drawGoldTrace((c) => {
      c.arc(cx, cy, radius, idx * 0.4, idx * 0.4 + Math.PI * 1.55);
    }, idx === 3 ? 5 : 2.5);
  });

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = 72;
    const r1 = i % 2 === 0 ? 196 : 158;
    drawGoldTrace((c) => {
      c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }, 2);

    // Gold via pads
    ctx.fillStyle = '#e4be6b';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#04120e';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heightfield derived from roughness luminance (glossy gold traces raised slightly)
  const rData = rCtx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    height[i] = 1.0 - rData[i * 4] / 255.0;
  }

  return {
    map: configureTexture(mapCanvas, { srgb: true }),
    roughnessMap: configureTexture(roughCanvas, { srgb: false }),
    normalMap: heightToNormalTexture(height, size, 1.8),
  };
}

/**
 * Hexagonal micro-perforated metallic nozzle grille (alphaMap + normalMap).
 */
export function createNozzleMeshTextures() {
  const size = 256;
  const alphaCanvas = createOffscreenCanvas(size);
  const aCtx = alphaCanvas.getContext('2d');

  // White = solid metal, Black = acoustic aperture hole
  aCtx.fillStyle = '#ffffff';
  aCtx.fillRect(0, 0, size, size);

  const spacing = 18;
  const rowH = spacing * 0.866;
  const holeR = 5.4;

  aCtx.fillStyle = '#000000';
  for (let row = -1; row < size / rowH + 2; row++) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : spacing * 0.5;
    for (let col = -1; col < size / spacing + 2; col++) {
      const x = col * spacing + offset;
      aCtx.beginPath();
      aCtx.arc(x, y, holeR, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  const aData = aCtx.getImageData(0, 0, size, size).data;
  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    height[i] = aData[i * 4] / 255.0;
  }

  return {
    alphaMap: configureTexture(alphaCanvas, { srgb: false }),
    normalMap: heightToNormalTexture(height, size, 1.5),
  };
}
