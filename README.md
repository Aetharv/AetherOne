# Aether One — 3D Acoustic Reference Showcase

An interactive dark-mode 3D product showcase for **Aether One**, a procedural stem-style wireless earphone built with React Three Fiber, Three.js, GSAP ScrollTrigger, Lenis, and Tailwind CSS.

**Live Deployment (GitHub Pages):** `https://aetharv.github.io/AetherOne/`

## Tech Stack

- **Framework**: React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`)
- **3D & Postprocessing**: `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`
- **Scroll & Motion**: `gsap` (`ScrollTrigger`), `lenis` (synchronized in a single `gsap.ticker` loop)

## Architecture

### Procedural 5-Layer 3D Assembly ([`src/three/EarphoneArtifact.jsx`](src/three/EarphoneArtifact.jsx))
Constructed entirely from high-segment procedural geometry (`LatheGeometry`, beveled `ExtrudeGeometry`, `TorusGeometry`) with zero external `.glb`/`.gltf` assets, organized into 5 coaxial `<group>` layers along the Z-axis:

1. **`outerShell`** — Split rear horizontal ovoid chamber (`rearShellGeo` with tangent-continuous equatorial seam normals) and flush side-mounted capsule stem featuring a recessed circular touch dimple, bottom microphone slot, chamfered titanium collar, and frosted-glass sensor cap.
2. **`pcbCore`** — Immersion-gold emerald micro-PCB disc with central QFN DSP package, 18 instanced SMD capacitors with 36 gold end-caps (`<instancedMesh>`), and a pulsing HDR emissive emerald status LED.
3. **`batteryCell`** — Brushed 316L steel cylindrical micro-battery with dielectric waist band and copper terminal contacts.
4. **`acousticDriver`** — N52 neodymium magnet ring, stacked copper voice-coil windings, and a concave brushed-titanium diaphragm with pleated suspension surround.
5. **`acousticMesh`** — Split front acoustic shell (`frontShellGeo`) paired with a dark gunmetal perforated nozzle grille and a matte charcoal silicone ear tip (`#23252a`).

### Procedural Offscreen PBR Textures ([`src/three/proceduralTextures.js`](src/three/proceduralTextures.js))
Generates deterministic `<canvas>` textures at runtime:
- **Satin-matte micro-grain bump map** (`createMicroGrainBumpTexture`) for the `#1e2024` charcoal polycarbonate finish (`metalness: 0.18`, `roughness: 0.34`, `bumpScale: 0.0015`).
- **Brushed titanium maps** (`createBrushedTitaniumTextures`) with Sobel-derived tangent-space `normalMap`, `roughnessMap`, and `map`, smoothly cross-blended via a custom `onBeforeCompile` shader (`createMorphingShellMaterial`).
- **Micro-PCB artwork** (`createPcbTextures`) and **hexagonal nozzle perforation maps** (`createNozzleMeshTextures`).

### Cyber-Acoustic Studio Stage ([`src/components/StudioBackdrop.jsx`](src/components/StudioBackdrop.jsx), [`src/components/AcousticHalo3D.jsx`](src/components/AcousticHalo3D.jsx))
- **Behind-the-Canvas Hollow Typography**: Edge-to-edge `AETHER // 01` outline display type (`-webkit-text-stroke: 1px rgba(255, 255, 255, 0.2)`) behind the transparent `<Canvas>` (`gl={{ alpha: true }}`) with scroll-driven horizontal parallax.
- **Scroll-Reactive Color Atmosphere**: GSAP `ScrollTrigger` smoothly interpolates ambient radial backdrop stops across `#hero` (deep slate-blue), `#deconstruct` (CAD blueprint indigo), `#materials` (warm metallic bronze-charcoal), and `#specs` (stark obsidian).
- **Soft Diffused Backlight & Rear Rim `PointLight`**: Pairs a rear colored `<pointLight>` with a large, soft CSS radial spotlight (`opacity: 0.22`) that shifts smoothly between electric cyan (`Carbon Stealth`) and warm amber (`Raw Titanium`).
- **CAD Grid & Telemetry**: 24px micro dot-grid with corner-fading vignette mask, `+` registration crosshairs, and outer-margin monospace telemetry labels.

### Studio Rendering & Scroll Choreography ([`src/three/SceneCanvas.jsx`](src/three/SceneCanvas.jsx), [`src/App.jsx`](src/App.jsx))
- Fixed full-screen `<Canvas>` (`dpr={[1, 1.5]}`, `ACESFilmicToneMapping`), `<Environment>` with studio `<Lightformer>` rim softboxes, `<ContactShadows>`, and subtle `<Bloom>`.
- Four `100vh` editorial sections (`#hero`, `#deconstruct`, `#materials`, `#specs`) scrubbed (`scrub: 1`) by a master GSAP `ScrollTrigger` timeline:
  - **`#hero`**: Assembled silhouette with pointer-driven magnetic tilt parallax.
  - **`#deconstruct`**: Equatorial shell split + compact 3/4 isometric exploded stack with staggered viewport-projected `<Html>` callout pins (`11mm Titanium Driver`, `H2 Neural PCB`, `48h Solid-State Cell`).
  - **`#materials`**: Angled macro close-up transitioning from satin-matte charcoal polycarbonate (`Carbon Stealth`) to brushed Grade 5 raw titanium (`Raw Titanium`) with dynamic `Metalness`/`Roughness` readouts.
  - **`#specs`**: Re-assembled earbud framed beside a Swiss-typography technical specification sheet (updating `Enclosure` dynamically to the active finish) and interactive `Pre-order Batch 01` CTA.
- Responsive desktop & mobile navigation (`2px` top scroll progress bar, single-row top-right pill for **Exploded View**, **Carbon Stealth / Raw Titanium**, and **Orbit** with `Esc` exit and target-synced `OrbitControls`, plus desktop right-rail and mobile bottom-dot section controls).

## Project Structure

```text
├── .github/workflows/
│   └── deploy.yml                  # GitHub Pages CI/CD build & deploy workflow
├── index.html
├── package.json
├── vite.config.js                  # Vite config (conditional /AetherOne/ base for GitHub Actions)
└── src/
    ├── App.jsx                     # 4-section layout, Lenis + GSAP ScrollTrigger sync, studio controls
    ├── index.css                   # Tailwind CSS v4, Swiss/monospace fonts, hollow stroke & CAD dot-grid CSS
    ├── main.jsx                    # Application entry point
    ├── components/
    │   ├── AcousticHalo3D.jsx      # Finish-reactive rear PointLight tracking earbud Z/X position
    │   ├── ErrorBoundary.jsx       # WebGL / runtime fallback boundary
    │   └── StudioBackdrop.jsx      # Behind-canvas typography, scroll atmosphere, soft spotlight, CAD grid
    ├── data/
    │   └── layers.js               # Z-axis layer positions, camera poses, and specs
    └── three/
        ├── EarphoneArtifact.jsx    # 5-layer split-shell procedural 3D earphone & <Html> callout pins
        ├── SceneCanvas.jsx         # Transparent R3F Canvas, studio Environment, responsive CameraRig, Bloom
        └── proceduralTextures.js   # Offscreen <canvas> PBR texture generators
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Deployment (GitHub Pages)

Builds automatically via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on pushes to `main` using `base: '/AetherOne/'` when `GITHUB_ACTIONS` is set in [`vite.config.js`](vite.config.js). Ensure **Settings → Pages → Source** is set to **GitHub Actions** in the repository settings.
