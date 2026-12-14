export const LAYERS = [
  {
    id: 'outerShell',
    name: 'Rear acoustic shell & stem',
    material: 'Satin-matte charcoal polycarbonate / brushed Grade 5 titanium',
    zAssembled: 0.0,
    zExploded: -0.78,
    accent: '#94A3B8',
    cameraPos: [2.15, 0.92, 2.85],
    targetPos: [-0.04, -0.02, 0.0],
    summary:
      'Rear monocoque housing with unified capsule stem, recessed touch dimple, and frosted-glass sensor cap separating along the equatorial seam.',
    specs: [
      { label: 'Shell mass', value: '1.42 g' },
      { label: 'Wall profile', value: '0.65 mm' },
      { label: 'Touch surface', value: 'Etched sapphire-glass' },
    ],
  },
  {
    id: 'pcbCore',
    name: 'Emerald micro-PCB core',
    material: 'Immersion-gold FR-4 substrate, SMD capacitor array, emerald LED',
    zAssembled: -0.18,
    zExploded: -0.36,
    accent: '#2ED39A',
    cameraPos: [2.15, 0.92, 2.85],
    targetPos: [-0.04, -0.02, 0.0],
    summary:
      'Six-layer high-density interconnect disc carrying dual-core DSP silicon, instanced gold decoupling capacitors, and a recessed status diode.',
    specs: [
      { label: 'Trace pitch', value: '35 µm' },
      { label: 'Decoupling array', value: '18× MLCC' },
      { label: 'Wireless link', value: 'Lossless 24-bit' },
    ],
  },
  {
    id: 'batteryCell',
    name: 'Cylindrical micro-cell',
    material: 'Brushed 316L steel sleeve, oxygen-free copper contacts',
    zAssembled: -0.02,
    zExploded: 0.02,
    accent: '#D4895A',
    cameraPos: [2.15, 0.92, 2.85],
    targetPos: [-0.04, -0.02, 0.0],
    summary:
      'Laser-welded stainless steel micro-battery wrapped in matte dielectric film, delivering power through spring-tensioned copper collector tabs.',
    specs: [
      { label: 'Cell chemistry', value: 'High-density Li-ion' },
      { label: 'Continuous play', value: '9.5 hr' },
      { label: 'Fast charge', value: '10 min → 3 hr' },
    ],
  },
  {
    id: 'acousticDriver',
    name: 'Dynamic titanium driver',
    material: 'Brushed titanium dome, OFC voice coil, N52 neodymium ring',
    zAssembled: 0.14,
    zExploded: 0.4,
    accent: '#E2A06B',
    cameraPos: [2.15, 0.92, 2.85],
    targetPos: [-0.04, -0.02, 0.0],
    summary:
      '11 mm vapor-deposited titanium diaphragm driven by edge-wound copper voice coils suspended inside a vented N52 neodymium flux ring.',
    specs: [
      { label: 'Frequency span', value: '5 Hz – 42 kHz' },
      { label: 'Flux density', value: '1.48 Tesla' },
      { label: 'Harmonic distortion', value: '< 0.08% @ 1 kHz' },
    ],
  },
  {
    id: 'acousticMesh',
    name: 'Front nozzle shell & tip',
    material: 'Split front acoustic shell, gunmetal grille, matte charcoal silicone',
    zAssembled: 0.0,
    zExploded: 0.82,
    accent: '#CBD5E1',
    cameraPos: [2.15, 0.92, 2.85],
    targetPos: [-0.04, -0.02, 0.0],
    summary:
      'Front acoustic housing half sliding forward with the gunmetal micro-perforated grille and tapered matte charcoal silicone ear tip.',
    specs: [
      { label: 'Grille apertures', value: '240 µm hex' },
      { label: 'Passive isolation', value: '-28 dB' },
      { label: 'Tip durometer', value: '35 Shore A' },
    ],
  },
];
