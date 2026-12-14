# Aether One — 3D Acoustic Reference Showcase

An interactive dark-mode 3D product showcase for **Aether One**, a procedural stem-style wireless earphone built with React Three Fiber, Three.js, GSAP ScrollTrigger, Lenis, and Tailwind CSS.

## Tech Stack

- **Framework**: React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`)
- **3D & Postprocessing**: `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`
- **Scroll & Motion**: `gsap` (`ScrollTrigger`), `lenis` (synchronized in a single `gsap.ticker` loop)

## Architecture

### Procedural 5-Layer 3D Assembly ([`src/three/EarphoneArtifact.jsx`](src/three/EarphoneArtifact.jsx))
Constructed entirely from high-segment procedural geometry (`LatheGeometry`, beveled `ExtrudeGeometry`, `TorusGeometry`) with zero external `.glb`/`.gltf` assets, organized into 5 coaxial `<group>` layers along the Z-axis:

1. **`outerShell`** — Split rear horizontal ovoid chamber (`rearShellGeo`) with a flush side-mounted capsule stem, recessed circular touch dimple, bottom microphone slot, chamfered titanium collar, and frosted-glass sensor cap.
2. **`pcbCore`** — Immersion-gold emerald micro-PCB disc with central QFN DSP package, 18 instanced SMD capacitors with 36 gold end-caps (`<instancedMesh>`), and a pulsing HDR emissive emerald status LED.
3. **`batteryCell`** — Brushed 316L steel cylindrical micro-battery with dielectric waist band and copper terminal contacts.
4. **`acousticDriver`** — N52 neodymium magnet ring, stacked copper voice-coil windings, and a concave brushed-titanium diaphragm with pleated suspension surround.
5. **`acousticMesh`** — Split front acoustic shell (`frontShellGeo`) paired with a dark gunmetal perforated nozzle grille and a matte charcoal silicone ear tip (`#23252a`).

### Procedural Offscreen PBR Textures ([`src/three/proceduralTextures.js`](src/three/proceduralTextures.js))
Generates deterministic `<canvas>` textures at runtime:
- **Satin-matte micro-grain bump map** (`createMicroGrainBumpTexture`) for the `#1e2024` charcoal polycarbonate finish.
- **Brushed titanium maps** (`createBrushedTitaniumTextures`) with Sobel-derived tangent-space `normalMap`, `roughnessMap`, and `map`, smoothly cross-blended via a custom `onBeforeCompile` shader (`createMorphingShellMaterial`).
- **Micro-PCB artwork** (`createPcbTextures`) and **hexagonal nozzle perforation maps** (`createNozzleMeshTextures`).

### Studio Rendering & Scroll Choreography ([`src/three/SceneCanvas.jsx`](src/three/SceneCanvas.jsx), [`src/App.jsx`](src/App.jsx))
- Fixed full-screen `<Canvas>` (`dpr={[1, 1.5]}`, `ACESFilmicToneMapping`), `<Environment>` with studio `<Lightformer>` rim softboxes, `<ContactShadows>`, and subtle `<Bloom>`.
- Four `100vh` editorial sections (`#hero`, `#deconstruct`, `#materials`, `#specs`) scrubbed (`scrub: 1`) by a master GSAP `ScrollTrigger` timeline:
  - **`#hero`**: Assembled silhouette with pointer-driven magnetic tilt parallax.
  - **`#deconstruct`**: Equatorial shell split + compact 3/4 isometric exploded stack with viewport-projected `<Html>` callout pins (`11mm Titanium Driver`, `H2 Neural PCB`, `48h Solid-State Cell`).
  - **`#materials`**: Angled macro close-up transitioning from satin-matte charcoal polycarbonate (`Carbon Stealth`) to brushed raw titanium (`Raw Titanium`).
  - **`#specs`**: Re-assembled earbud framed beside a Swiss-typography technical specification sheet and pre-order CTA.
- Top-right interactive pill for on-demand **Exploded View**, **Carbon Stealth / Raw Titanium** finish switching, and **Orbit** (`OrbitControls`) inspection, plus a `2px` top scroll progress bar.

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx                     # 4-section layout, Lenis + GSAP ScrollTrigger sync, studio controls
    ├── index.css                   # Tailwind CSS v4 & Swiss/monospace font variables
    ├── main.jsx                    # Application entry point
    ├── components/
    │   └── ErrorBoundary.jsx       # WebGL / runtime fallback boundary
    ├── data/
    │   └── layers.js               # Z-axis layer positions, camera poses, and specs
    └── three/
        ├── EarphoneArtifact.jsx    # 5-layer procedural 3D earphone & <Html> callout pins
        ├── SceneCanvas.jsx         # R3F Canvas, studio Environment, CameraRig, Bloom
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
