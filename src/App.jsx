import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import ErrorBoundary from './components/ErrorBoundary';
import SceneCanvas from './three/SceneCanvas';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = [
  { id: 'hero', code: '01', label: 'Overview' },
  { id: 'deconstruct', code: '02', label: 'Deconstruct' },
  { id: 'materials', code: '03', label: 'Materials' },
  { id: 'specs', code: '04', label: 'Specs' },
];

const HERO_POSE = {
  explode: 0,
  tiMix: 0,
  calloutOpacity: 0,
  pointerWeight: 1,
  modelOffsetX: 0.25,
  yawOffset: 0,
  pitchOffset: 0,
  camX: 2.25,
  camY: 0.34,
  camZ: 3.05,
  targetX: -0.16,
  targetY: -0.05,
  targetZ: 0,
};

const EXPLODED_POSE = {
  pointerWeight: 0.25,
  modelOffsetX: 0.24,
  yawOffset: 0.52,
  pitchOffset: 0.1,
  camX: 2.32,
  camY: 0.96,
  camZ: 3.08,
  targetX: -0.22,
  targetY: -0.04,
  targetZ: 0.0,
};

const SPEC_ROWS = [
  { label: 'Transducer', value: '11 mm brushed titanium dynamic' },
  { label: 'Processor', value: 'H2 Neural 6-layer gold PCB' },
  { label: 'Power cell', value: '48h combined solid-state Li-ion' },
  { label: 'Enclosure', value: 'Carbon Stealth / Raw Titanium' },
  { label: 'Isolation', value: '-28 dB passive + adaptive ANC' },
  { label: 'Wireless link', value: 'Lossless 24-bit / 96 kHz' },
];

export default function App() {
  const [activeSection, setActiveSection] = useState(0);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [reserved, setReserved] = useState(false);
  const [explodeOverride, setExplodeOverride] = useState(null); // null = scroll-driven, true/false = on-demand
  const [finishOverride, setFinishOverride] = useState(null); // null = scroll-driven, 0 = Carbon Stealth, 1 = Raw Titanium
  const [reducedMotion, setReducedMotion] = useState(false);

  const lenisRef = useRef(null);
  const progressBarRef = useRef(null);
  const explodeOverrideRef = useRef(null);
  const finishOverrideRef = useRef(null);
  const scrollProxyRef = useRef({ ...HERO_POSE });

  const scrollStateRef = useRef({
    ...HERO_POSE,
    freeOrbit: false,
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    scrollStateRef.current.freeOrbit = freeOrbit;
  }, [freeOrbit]);

  useEffect(() => {
    explodeOverrideRef.current = explodeOverride;
    const target = scrollStateRef.current;
    const proxy = scrollProxyRef.current;
    if (explodeOverride === true) {
      target.explode = 1;
      target.calloutOpacity = 1;
      Object.assign(target, EXPLODED_POSE);
    } else if (explodeOverride === false) {
      target.explode = 0;
      target.calloutOpacity = 0;
      target.pointerWeight = HERO_POSE.pointerWeight;
      target.modelOffsetX = proxy.modelOffsetX;
      target.yawOffset = HERO_POSE.yawOffset;
      target.pitchOffset = HERO_POSE.pitchOffset;
      target.camX = proxy.camX;
      target.camY = proxy.camY;
      target.camZ = proxy.camZ;
      target.targetX = proxy.targetX;
      target.targetY = proxy.targetY;
      target.targetZ = proxy.targetZ;
    } else {
      target.explode = proxy.explode;
      target.calloutOpacity = proxy.calloutOpacity;
      target.pointerWeight = proxy.pointerWeight;
      target.modelOffsetX = proxy.modelOffsetX;
      target.yawOffset = proxy.yawOffset;
      target.pitchOffset = proxy.pitchOffset;
      target.camX = proxy.camX;
      target.camY = proxy.camY;
      target.camZ = proxy.camZ;
      target.targetX = proxy.targetX;
      target.targetY = proxy.targetY;
      target.targetZ = proxy.targetZ;
    }
  }, [explodeOverride]);

  useEffect(() => {
    finishOverrideRef.current = finishOverride;
    if (finishOverride !== null) {
      scrollStateRef.current.tiMix = finishOverride;
    }
  }, [finishOverride]);

  // Single gsap.ticker loop syncing Lenis + master GSAP ScrollTrigger timeline (scrub: 1)
  useEffect(() => {
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const proxy = scrollProxyRef.current;
      Object.assign(proxy, HERO_POSE);

      const syncToState = () => {
        const target = scrollStateRef.current;
        if (explodeOverrideRef.current === true) {
          target.explode = 1;
          target.calloutOpacity = 1;
          Object.assign(target, EXPLODED_POSE);
        } else if (explodeOverrideRef.current === false) {
          target.explode = 0;
          target.calloutOpacity = 0;
          target.pointerWeight = proxy.pointerWeight;
          target.modelOffsetX = proxy.modelOffsetX;
          target.yawOffset = HERO_POSE.yawOffset;
          target.pitchOffset = HERO_POSE.pitchOffset;
          target.camX = proxy.camX;
          target.camY = proxy.camY;
          target.camZ = proxy.camZ;
          target.targetX = proxy.targetX;
          target.targetY = proxy.targetY;
          target.targetZ = proxy.targetZ;
        } else {
          target.explode = proxy.explode;
          target.calloutOpacity = proxy.calloutOpacity;
          target.pointerWeight = proxy.pointerWeight;
          target.modelOffsetX = proxy.modelOffsetX;
          target.yawOffset = proxy.yawOffset;
          target.pitchOffset = proxy.pitchOffset;
          target.camX = proxy.camX;
          target.camY = proxy.camY;
          target.camZ = proxy.camZ;
          target.targetX = proxy.targetX;
          target.targetY = proxy.targetY;
          target.targetZ = proxy.targetZ;
        }
        target.tiMix = finishOverrideRef.current !== null ? finishOverrideRef.current : proxy.tiMix;
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '#showcase-scroll-root',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          onUpdate: (self) => {
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
          },
        },
        onUpdate: syncToState,
      });

      // Segment 1: #hero (t=0) -> #deconstruct (t=1) in 35-40 deg 3/4 isometric angle
      tl.to(
        proxy,
        {
          explode: 1,
          tiMix: 0,
          ...EXPLODED_POSE,
          duration: 1,
          ease: 'power2.inOut',
        },
        0
      ).to(
        proxy,
        {
          calloutOpacity: 1,
          duration: 0.45,
          ease: 'power2.out',
        },
        0.55
      );

      // Segment 2: #deconstruct (t=1) -> #materials (t=2)
      tl.to(
        proxy,
        {
          calloutOpacity: 0,
          duration: 0.25,
          ease: 'power2.in',
        },
        1.0
      ).to(
        proxy,
        {
          explode: 0,
          tiMix: 1,
          pointerWeight: 0.25,
          modelOffsetX: 0.14,
          yawOffset: -0.32,
          pitchOffset: 0.18,
          camX: 1.35,
          camY: 0.32,
          camZ: 1.68,
          targetX: 0.02,
          targetY: 0.02,
          targetZ: -0.14,
          duration: 1,
          ease: 'power2.inOut',
        },
        1.0
      );

      // Segment 3: #materials (t=2) -> #specs (t=3)
      tl.to(
        proxy,
        {
          explode: 0,
          tiMix: 1,
          calloutOpacity: 0,
          pointerWeight: 0.42,
          modelOffsetX: 0.56,
          yawOffset: -0.28,
          pitchOffset: 0.06,
          camX: 2.25,
          camY: 0.34,
          camZ: 3.12,
          targetX: -0.4,
          targetY: -0.05,
          targetZ: 0.0,
          duration: 1,
          ease: 'power2.inOut',
        },
        2.0
      );

      // Active section indicator triggers
      SECTIONS.forEach((sec, index) => {
        const el = document.getElementById(sec.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveSection(index),
          onEnterBack: () => setActiveSection(index),
        });
      });
    });

    return () => {
      ctx.revert();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (freeOrbit) setFreeOrbit(false);
    setExplodeOverride(null);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: reducedMotion ? 0 : 1.1 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  // Derived active states for top-right control pill
  const isExploded = explodeOverride !== null ? explodeOverride : activeSection === 1;
  const activeFinish = finishOverride !== null ? finishOverride : activeSection >= 2 ? 1 : 0;

  const toggleExploded = () => {
    setExplodeOverride((prev) => {
      if (prev !== null) return !prev;
      return !isExploded;
    });
  };

  return (
    <div className="relative bg-[#05070A] text-[#F8FAFC]">
      {/* Razor-thin Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10"
      >
        <div
          ref={progressBarRef}
          style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
          className="h-full w-full bg-gradient-to-r from-cyan-400 via-[#2ED39A] to-amber-400 shadow-[0_0_10px_rgba(34,211,238,0.65)]"
        />
      </div>

      {/* Fixed full-screen 3D Canvas */}
      <ErrorBoundary>
        <div className={freeOrbit ? 'pointer-events-auto' : 'pointer-events-none'}>
          <SceneCanvas
            scrollStateRef={scrollStateRef}
            freeOrbit={freeOrbit}
            reducedMotion={reducedMotion}
          />
        </div>
      </ErrorBoundary>

      {/* Top Navigation & Interactive Studio Pill (wrapper pointer-events-none) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3 sm:px-10">
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
          className="pointer-events-auto flex items-center gap-3 rounded-lg px-1 py-0.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <span className="font-display text-sm font-semibold tracking-[-0.02em] text-[#F8FAFC]">
            Aether One
          </span>
          <span className="hidden font-mono-spec text-[11px] text-[#94A3B8] sm:inline">
            Rev 04
          </span>
        </button>

        {/* Top-Right Interactive Pill: Exploded View + Finish Switcher + Free Orbit */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-[#090D13]/82 p-1 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            onClick={toggleExploded}
            aria-pressed={isExploded}
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono-spec text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              isExploded
                ? 'bg-[#2ED39A]/18 text-[#2ED39A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isExploded ? 'bg-[#2ED39A] shadow-[0_0_8px_#2ED39A]' : 'bg-white/30'
              }`}
            />
            Exploded View
          </button>

          <span className="h-4 w-px bg-white/12" aria-hidden="true" />

          <div role="group" aria-label="Housing finish" className="flex items-center gap-0.5">
            {[
              { label: 'Carbon Stealth', value: 0, dot: 'bg-slate-400' },
              { label: 'Raw Titanium', value: 1, dot: 'bg-amber-300' },
            ].map((fin) => {
              const selected = activeFinish === fin.value;
              return (
                <button
                  key={fin.label}
                  type="button"
                  onClick={() => setFinishOverride(fin.value)}
                  aria-pressed={selected}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-spec text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    selected
                      ? 'bg-white/14 text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${fin.dot}`} />
                  <span className="hidden sm:inline">{fin.label}</span>
                  <span className="sm:hidden">
                    {fin.value === 0 ? 'Carbon' : 'Titanium'}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="h-4 w-px bg-white/12" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setFreeOrbit((v) => !v)}
            aria-pressed={freeOrbit}
            className={`rounded-full px-3 py-1.5 font-mono-spec text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              freeOrbit
                ? 'bg-cyan-400/20 text-cyan-300'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {freeOrbit ? 'Exit orbit' : 'Orbit'}
          </button>
        </div>
      </header>

      {/* Right-Edge Section Rail (pointer-events-none wrapper) */}
      <nav
        aria-label="Showcase sections"
        className="pointer-events-none fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3.5 md:flex"
      >
        {SECTIONS.map((sec, index) => {
          const isActive = activeSection === index;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="pointer-events-auto group flex items-center gap-3 rounded-full py-1 pl-3 pr-1 text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span
                className={`rounded px-2 py-0.5 font-mono-spec text-[11px] transition-opacity duration-200 ${
                  isActive
                    ? 'bg-[#05070A]/75 text-[#F8FAFC] opacity-0 xl:opacity-100 group-hover:opacity-100 backdrop-blur-sm'
                    : 'bg-[#05070A]/75 text-[#94A3B8] opacity-0 group-hover:opacity-100 backdrop-blur-sm'
                }`}
              >
                {sec.code} {sec.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'h-2.5 w-2.5 bg-cyan-400 shadow-[0_0_10px_#22d3ee]'
                    : 'h-1.5 w-1.5 bg-white/25 group-hover:bg-white/65'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* 4 Full-Viewport (100vh) Scroll Sections (pointer-events-none wrappers) */}
      <main
        id="showcase-scroll-root"
        className={`pointer-events-none relative z-10 ${
          freeOrbit
            ? 'opacity-25 transition-opacity duration-300'
            : 'opacity-100 transition-opacity duration-300'
        }`}
      >
        {/* Section 1 (#hero) */}
        <section
          id="hero"
          className="pointer-events-none flex h-screen items-end px-6 pb-16 pt-24 sm:px-10 lg:items-center lg:pb-0"
        >
          <div className="pointer-events-auto max-w-md border-l border-white/20 pl-5 sm:pl-6">
            <div className="font-mono-spec text-xs text-[#94A3B8]">
              01 / Acoustic Reference Instrument
            </div>
            <h1 className="mt-2 font-display text-5xl font-semibold tracking-[-0.04em] text-[#F8FAFC] sm:text-6xl">
              Aether One
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              Satin-matte charcoal polycarbonate and brushed Grade 5 titanium monocoque, tuned around a compact 11 mm dynamic transducer.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('deconstruct')}
                className="rounded-full bg-[#F8FAFC] px-5 py-2.5 text-sm font-semibold tracking-[-0.01em] text-[#05070A] transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Dissect layers
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('specs')}
                className="rounded-full border border-white/20 bg-[#090D13]/75 px-5 py-2.5 font-mono-spec text-xs text-[#F8FAFC] backdrop-blur-md transition-colors hover:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Read specs
              </button>
            </div>
          </div>
        </section>

        {/* Section 2 (#deconstruct) */}
        <section
          id="deconstruct"
          className="pointer-events-none flex h-screen items-end px-6 pb-14 pt-24 sm:px-10"
        >
          <article className="pointer-events-auto max-w-md rounded-2xl border border-white/15 bg-[#090D13]/82 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between font-mono-spec text-[11px] text-[#94A3B8]">
              <span>02 / Coaxial Stack</span>
              <span className="text-[#2ED39A]">Z-axis +1.60 u</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F8FAFC]">
              Five-layer architecture
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
              Acoustic chamber, 11 mm titanium transducer, solid-state cell, and six-layer neural PCB separate cleanly along one datum axis.
            </p>
          </article>
        </section>

        {/* Section 3 (#materials) */}
        <section
          id="materials"
          className="pointer-events-none flex h-screen items-end justify-start px-6 pb-16 pt-24 sm:px-10 lg:items-center lg:pb-0"
        >
          <article className="pointer-events-auto max-w-sm rounded-2xl border border-white/15 bg-[#090D13]/82 p-6 backdrop-blur-xl">
            <div className="font-mono-spec text-[11px] text-[#94A3B8]">
              03 / Surface Metallurgy
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F8FAFC]">
              Carbon Stealth to Raw Titanium
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#CBD5E1]">
              Continuous shader transition from satin-matte charcoal polycarbonate to machined Grade 5 brushed titanium under dual cyan and amber rim strobes.
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/12 pt-4 font-mono-spec text-xs tabular-nums">
              <div>
                <dt className="text-[10px] text-[#94A3B8]">Metalness</dt>
                <dd className="mt-0.5 text-[#F8FAFC]">0.92</dd>
              </div>
              <div>
                <dt className="text-[10px] text-[#94A3B8]">Roughness</dt>
                <dd className="mt-0.5 text-[#F8FAFC]">0.22</dd>
              </div>
            </dl>
          </article>
        </section>

        {/* Section 4 (#specs) */}
        <section
          id="specs"
          className="pointer-events-none flex h-screen items-center px-6 py-20 sm:px-10"
        >
          <div className="pointer-events-auto w-full max-w-sm lg:max-w-md rounded-2xl border border-white/16 bg-[#090D13]/82 p-6 lg:p-7 backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <div className="font-mono-spec text-[11px] text-[#94A3B8]">
                  04 / Technical Sheet
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-[#F8FAFC]">
                  Aether One
                </h2>
              </div>
              <span className="font-mono-spec text-xl font-medium text-[#F8FAFC] tabular-nums">
                $390
              </span>
            </div>

            <dl className="mt-5 divide-y divide-white/10 border-y border-white/14">
              {SPEC_ROWS.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5 text-xs">
                  <dt className="font-mono-spec text-[11px] text-[#94A3B8]">{row.label}</dt>
                  <dd className="font-mono-spec text-[11px] font-medium text-[#F8FAFC] text-right tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setReserved((r) => !r)}
                className={`flex-1 rounded-full px-5 py-3 text-sm font-semibold tracking-[-0.01em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  reserved
                    ? 'bg-[#2ED39A] text-[#05070A]'
                    : 'bg-[#F8FAFC] text-[#05070A] hover:bg-white'
                }`}
              >
                {reserved ? 'Batch 01 Reserved' : 'Pre-order Batch 01'}
              </button>
              <button
                type="button"
                onClick={() => setFreeOrbit(true)}
                className="rounded-full border border-white/20 bg-white/5 px-4 py-3 font-mono-spec text-xs text-[#F8FAFC] transition-colors hover:border-white/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Inspect 3D
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
