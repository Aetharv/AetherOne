import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import ErrorBoundary from './components/ErrorBoundary';
import BlobButton from './components/BlobButton';
import ReservationDrawer from './components/ReservationDrawer';
import ScrollWordReveal from './components/ScrollWordReveal';
import SceneCanvas from './three/SceneCanvas';

gsap.registerPlugin(ScrollTrigger, useGSAP);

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
  atmoCore: '#122642',
  atmoMid: '#081223',
  atmoEdge: '#04070e',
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reservation, setReservation] = useState(null);
  const [explodeOverride, setExplodeOverride] = useState(null); // null = scroll-driven, true/false = on-demand
  const [finishOverride, setFinishOverride] = useState(null); // null = scroll-driven, 0 = Carbon Stealth, 1 = Raw Titanium
  const [reducedMotion, setReducedMotion] = useState(false);

  const appRef = useRef(null);
  const scrollRootRef = useRef(null);
  const cardRefs = useRef([]);
  const lenisRef = useRef(null);
  const progressBarRef = useRef(null);
  const explodeOverrideRef = useRef(null);
  const overrideSectionRef = useRef(null);
  const finishOverrideRef = useRef(null);
  const transitionSeqRef = useRef(0);
  const scrollProxyRef = useRef({ ...HERO_POSE });

  const scrollStateRef = useRef({
    ...HERO_POSE,
    freeOrbit: false,
    scrollVelocity: 0,
    scrollProgress: 0,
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
    if (!freeOrbit) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setFreeOrbit(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [freeOrbit]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (drawerOpen) lenis.stop();
    else lenis.start();
    return () => {
      lenis.start();
    };
  }, [drawerOpen]);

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

  // Single gsap.ticker loop syncing Lenis smooth scroll + ScrollTrigger updates
  useEffect(() => {
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e) => {
      scrollStateRef.current.scrollVelocity = Math.abs(e.velocity || 0);
      ScrollTrigger.update();
    });

    const onTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Master GSAP ScrollTrigger timeline + GPU-composited card reveals via @gsap/react
  useGSAP(
    () => {
      gsap.config({ force3D: true });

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
        target.atmoCore = proxy.atmoCore;
        target.atmoMid = proxy.atmoMid;
        target.atmoEdge = proxy.atmoEdge;
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scrollRootRef.current || '#showcase-scroll-root',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            scrollStateRef.current.scrollProgress = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
          },
        },
        onUpdate: syncToState,
      });

      // Segment 1: #hero (t=0) -> #deconstruct (t=1) in 35-40 deg 3/4 isometric angle + CAD blueprint indigo
      tl.to(
        proxy,
        {
          explode: 1,
          tiMix: 0,
          atmoCore: '#1b2c78',
          atmoMid: '#0c143a',
          atmoEdge: '#040614',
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

      // Segment 2: #deconstruct (t=1) -> #materials (t=2) + Warm metallic bronze-charcoal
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
          modelOffsetX: 0.44,
          yawOffset: -0.26,
          pitchOffset: 0.14,
          camX: 1.98,
          camY: 0.36,
          camZ: 2.58,
          targetX: -0.34,
          targetY: -0.22,
          targetZ: -0.1,
          atmoCore: '#3b2414',
          atmoMid: '#18100b',
          atmoEdge: '#060505',
          duration: 1,
          ease: 'power2.inOut',
        },
        1.0
      );

      // Segment 3: #materials (t=2) -> #specs (t=3) + Stark obsidian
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
          atmoCore: '#11141a',
          atmoMid: '#07080b',
          atmoEdge: '#020304',
          duration: 1,
          ease: 'power2.inOut',
        },
        2.0
      );

      // Active section indicator triggers & natural clearing of on-demand Exploded View when scrolling away
      SECTIONS.forEach((sec, index) => {
        const el = document.getElementById(sec.id);
        if (!el) return;
        const onSectionChange = () => {
          setActiveSection(index);
          if (overrideSectionRef.current !== null && overrideSectionRef.current !== index) {
            overrideSectionRef.current = null;
            setExplodeOverride(null);
          }
        };
        ScrollTrigger.create({
          trigger: el,
          start: 'top center',
          end: 'bottom center',
          onEnter: onSectionChange,
          onEnterBack: onSectionChange,
        });
      });

      // GPU-composited card entrance reveals (transform + opacity only)
      if (!reducedMotion) {
        cardRefs.current.forEach((card) => {
          if (!card) return;
          gsap.fromTo(
            card,
            { y: 20, opacity: 0.25 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                toggleActions: 'play none none reverse',
                fastScrollEnd: true,
              },
            }
          );
        });
      }

      // Subtle ±4deg pointer 3D tilt on glassmorphic cards (fine pointers & motion enabled only)
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
        if (reducedMotion) return undefined;
        const cleanups = [];

        cardRefs.current.forEach((card) => {
          if (!card) return;
          gsap.set(card, { transformPerspective: 900, transformStyle: 'preserve-3d' });
          const rx = gsap.quickTo(card, 'rotationX', { duration: 0.55, ease: 'power3.out' });
          const ry = gsap.quickTo(card, 'rotationY', { duration: 0.55, ease: 'power3.out' });

          const onPointerMove = (e) => {
            const rect = card.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            ry(nx * 8);
            rx(ny * -8);
          };

          const onPointerLeave = () => {
            rx(0);
            ry(0);
          };

          card.addEventListener('pointermove', onPointerMove);
          card.addEventListener('pointerleave', onPointerLeave);
          cleanups.push(() => {
            card.removeEventListener('pointermove', onPointerMove);
            card.removeEventListener('pointerleave', onPointerLeave);
            gsap.set(card, { clearProps: 'rotationX,rotationY,transformPerspective,transformStyle' });
          });
        });

        return () => cleanups.forEach((fn) => fn());
      });

      let cancelled = false;
      document.fonts?.ready?.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
        mm.revert();
      };
    },
    { scope: appRef, dependencies: [reducedMotion], revertOnUpdate: true }
  );

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (freeOrbit) setFreeOrbit(false);
    overrideSectionRef.current = null;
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

  useEffect(() => {
    document.documentElement.dataset.finish = activeFinish === 1 ? 'ti' : 'carbon';
  }, [activeFinish]);

  const handleFinishSelect = (nextFinish, event) => {
    const nextAttr = nextFinish === 1 ? 'ti' : 'carbon';
    const root = document.documentElement;
    const startVT = typeof document.startViewTransition === 'function';

    if (reducedMotion || !startVT) {
      root.dataset.finish = nextAttr;
      setFinishOverride(nextFinish);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top + rect.height / 2);
    const radius = Math.ceil(
      Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 32
    );

    const seq = ++transitionSeqRef.current;
    root.style.setProperty('--ripple-x', `${x}px`);
    root.style.setProperty('--ripple-y', `${y}px`);
    root.style.setProperty('--ripple-r', `${radius}px`);
    root.dataset.finishAnim = '';

    const transition = document.startViewTransition(() => {
      root.dataset.finish = nextAttr;
      flushSync(() => {
        setFinishOverride(nextFinish);
      });
    });

    void transition.finished.finally(() => {
      if (seq !== transitionSeqRef.current) return;
      delete root.dataset.finishAnim;
      root.style.removeProperty('--ripple-x');
      root.style.removeProperty('--ripple-y');
      root.style.removeProperty('--ripple-r');
    });
  };

  const toggleExploded = () => {
    overrideSectionRef.current = activeSection;
    setExplodeOverride((prev) => {
      if (prev !== null) return !prev;
      return !isExploded;
    });
  };

  return (
    <div ref={appRef} className="relative bg-[#05070A] text-[#F8FAFC]">
      {/* Razor-thin Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-white/10"
      >
        <div
          ref={progressBarRef}
          style={{
            transform: 'scaleX(0)',
            transformOrigin: 'left center',
            willChange: 'transform',
          }}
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
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-10 sm:pt-5">
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
          className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-lg px-1 py-0.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:gap-3"
        >
          <span
            className="h-2 w-2 rounded-full transition-colors duration-300"
            style={{
              backgroundColor: 'rgb(var(--accent-rgb))',
              boxShadow: '0 0 10px rgb(var(--accent-rgb) / 0.85)',
            }}
          />
          <span className="font-display text-xs font-semibold tracking-[-0.02em] text-[#F8FAFC] sm:text-sm">
            Aether One
          </span>
          <span className="hidden font-mono-spec text-[11px] text-[#94A3B8] sm:inline">
            Rev 04
          </span>
        </button>

        {/* Top-Right Interactive Pill: Exploded View + Finish Switcher + Free Orbit */}
        <div className="pointer-events-auto flex flex-nowrap items-center gap-0.5 rounded-full border border-white/15 bg-[#090D13]/88 p-1 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_rgba(0,0,0,0.45)] sm:gap-1">
          <button
            type="button"
            onClick={toggleExploded}
            aria-pressed={isExploded}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-mono-spec text-[10px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[11px] ${
              isExploded
                ? 'bg-[#2ED39A]/18 text-[#2ED39A] shadow-[inset_0_1px_0_rgba(46,211,154,0.22)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-shadow duration-500 ${
                isExploded ? 'bg-[#2ED39A] shadow-[0_0_8px_#2ED39A]' : 'bg-white/30'
              }`}
            />
            <span className="hidden sm:inline">Exploded View</span>
            <span className="sm:hidden">Explode</span>
          </button>

          <span className="hidden h-4 w-px bg-white/12 sm:block" aria-hidden="true" />

          <div role="group" aria-label="Housing finish" className="flex items-center gap-0.5">
            {[
              { label: 'Carbon Stealth', short: 'Carbon', value: 0, dot: 'bg-cyan-400' },
              { label: 'Raw Titanium', short: 'Ti', value: 1, dot: 'bg-amber-400' },
            ].map((fin) => {
              const selected = activeFinish === fin.value;
              return (
                <button
                  key={fin.label}
                  type="button"
                  onClick={(event) => handleFinishSelect(fin.value, event)}
                  aria-pressed={selected}
                  className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 font-mono-spec text-[10px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--accent-rgb))] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-[11px] ${
                    selected
                      ? 'bg-white/14 text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${fin.dot}`} />
                  <span className="hidden sm:inline">{fin.label}</span>
                  <span className="sm:hidden">{fin.short}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden h-4 w-px bg-white/12 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setFreeOrbit((v) => !v)}
            aria-pressed={freeOrbit}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 font-mono-spec text-[10px] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:px-3 sm:py-1.5 sm:text-[11px] ${
              freeOrbit
                ? 'bg-cyan-400/20 text-cyan-300 shadow-[inset_0_1px_0_rgba(34,211,238,0.22)]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {freeOrbit ? 'Exit orbit' : 'Orbit'}
          </button>
        </div>
      </header>

      {/* Free-Orbit Hint Pill */}
      {freeOrbit && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-cyan-400/30 bg-[#090D13]/88 px-4 py-2 font-mono-spec text-[11px] text-[#CBD5E1] backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
            <span>Drag to orbit · Scroll to zoom</span>
            <button
              type="button"
              onClick={() => setFreeOrbit(false)}
              className="rounded-full bg-cyan-400/18 px-2.5 py-0.5 text-cyan-300 hover:bg-cyan-400/28 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Esc to exit
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Section Indicator Dots */}
      {!freeOrbit && (
        <nav
          aria-label="Mobile section navigation"
          className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center md:hidden"
        >
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/12 bg-[#090D13]/80 px-3.5 py-1.5 backdrop-blur-md">
            {SECTIONS.map((sec, index) => {
              const isActive = activeSection === index;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-label={`Jump to ${sec.label}`}
                  onClick={() => scrollToSection(sec.id)}
                  className="p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-full"
                >
                  <span
                    className={`block rounded-full transition-all duration-200 ${
                      isActive ? 'h-2 w-5' : 'h-1.5 w-1.5 bg-white/30'
                    }`}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'rgb(var(--accent-rgb))',
                            boxShadow: '0 0 8px rgb(var(--accent-rgb) / 0.85)',
                          }
                        : undefined
                    }
                  />
                </button>
              );
            })}
          </div>
        </nav>
      )}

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
                  isActive ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5 bg-white/25 group-hover:bg-white/65'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'rgb(var(--accent-rgb))',
                        boxShadow: '0 0 10px rgb(var(--accent-rgb) / 0.85)',
                      }
                    : undefined
                }
              />
            </button>
          );
        })}
      </nav>

      {/* 4 Full-Viewport (100dvh) Scroll Sections (pointer-events-none wrappers) */}
      <main
        ref={scrollRootRef}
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
          className="pointer-events-none flex min-h-[100dvh] h-[100dvh] items-end px-6 pb-16 pt-24 sm:px-10 lg:items-center lg:pb-0"
        >
          <div className="pointer-events-auto max-w-md border-l border-white/20 pl-5 sm:pl-6">
            <div className="font-mono-spec text-xs text-[#94A3B8]">
              01 / Acoustic Reference Instrument
            </div>
            <h1 className="type-hero mt-2 font-display font-semibold tracking-[-0.04em] text-[#F8FAFC]">
              Aether One
            </h1>
            <p className="type-body mt-4 max-w-[44ch] text-[#CBD5E1]">
              Satin-matte charcoal polycarbonate and brushed Grade 5 titanium monocoque, tuned around a compact 11 mm dynamic transducer.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <BlobButton
                variant="solid"
                onClick={() => scrollToSection('deconstruct')}
                className="group gap-3 py-1.5 pl-5 pr-1.5 text-sm font-semibold tracking-[-0.01em] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
              >
                <span>Dissect layers</span>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#05070A]/10 text-[#05070A] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                >
                  <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                    <path
                      d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </BlobButton>
              <BlobButton
                variant="ghost"
                onClick={() => scrollToSection('specs')}
                className="px-5 py-2.5 font-mono-spec text-xs"
              >
                Read specs
              </BlobButton>
            </div>
          </div>
        </section>

        {/* Section 2 (#deconstruct) */}
        <section
          id="deconstruct"
          className="pointer-events-none flex min-h-[100dvh] h-[100dvh] items-end px-6 pb-14 pt-24 sm:px-10"
        >
          <article
            ref={(el) => {
              cardRefs.current[0] = el;
            }}
            className="studio-card-shell pointer-events-auto max-w-md rounded-[1.5rem] p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
          >
            <div className="studio-card-core rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6">
              <div className="flex items-center justify-between font-mono-spec text-[11px] text-[#94A3B8]">
                <span>02 / Coaxial Stack</span>
                <span className="text-[#2ED39A]">Z-axis +1.60 u</span>
              </div>
              <ScrollWordReveal
                as="h2"
                text="Five-layer architecture"
                reducedMotion={reducedMotion}
                className="type-section mt-2 font-display font-semibold tracking-[-0.025em] text-[#F8FAFC]"
              />
              <ScrollWordReveal
                as="p"
                text="Acoustic chamber, 11 mm titanium transducer, solid-state cell, and six-layer neural PCB separate cleanly along one datum axis."
                reducedMotion={reducedMotion}
                stagger={0.016}
                className="type-body mt-2.5 text-[#CBD5E1]"
              />
            </div>
          </article>
        </section>

        {/* Section 3 (#materials) */}
        <section
          id="materials"
          className="pointer-events-none flex min-h-[100dvh] h-[100dvh] items-end justify-start px-6 pb-14 pt-24 sm:px-10 lg:items-center lg:pb-0"
        >
          <article
            ref={(el) => {
              cardRefs.current[1] = el;
            }}
            className="studio-card-shell pointer-events-auto max-w-xs sm:max-w-sm rounded-[1.5rem] p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
          >
            <div className="studio-card-core rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6">
              <div className="font-mono-spec text-[11px] text-[#94A3B8]">
                03 / Surface Metallurgy
              </div>
              <ScrollWordReveal
                as="h2"
                text="Carbon Stealth to Raw Titanium"
                reducedMotion={reducedMotion}
                className="type-section mt-2 font-display font-semibold tracking-[-0.025em] text-[#F8FAFC]"
              />
              <ScrollWordReveal
                as="p"
                text="Continuous shader transition from satin-matte charcoal polycarbonate to machined Grade 5 brushed titanium under dual cyan and amber rim strobes."
                reducedMotion={reducedMotion}
                stagger={0.016}
                className="type-body mt-2.5 text-[#CBD5E1]"
              />
              <dl className="mt-4 sm:mt-5 grid grid-cols-2 gap-3 border-t border-white/12 pt-3.5 sm:pt-4 font-mono-spec text-xs tabular-nums">
                <div>
                  <dt className="text-[10px] text-[#94A3B8]">Metalness</dt>
                  <dd className="mt-0.5 text-[#F8FAFC]">
                    {activeFinish === 0 ? '0.18' : '0.92'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] text-[#94A3B8]">Roughness</dt>
                  <dd className="mt-0.5 text-[#F8FAFC]">
                    {activeFinish === 0 ? '0.34' : '0.22'}
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        </section>

        {/* Section 4 (#specs) */}
        <section
          id="specs"
          className="pointer-events-none flex min-h-[100dvh] h-[100dvh] items-end px-4 pb-14 pt-20 sm:px-10 lg:items-center lg:py-20"
        >
          <div
            ref={(el) => {
              cardRefs.current[2] = el;
            }}
            className="studio-card-shell pointer-events-auto w-full max-w-sm lg:max-w-md rounded-[1.5rem] p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.62)]"
          >
            <div className="studio-card-core rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6 lg:p-7">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <div className="font-mono-spec text-[11px] text-[#94A3B8]">
                    04 / Technical Sheet
                  </div>
                  <ScrollWordReveal
                    as="h2"
                    text="Aether One"
                    reducedMotion={reducedMotion}
                    className="type-section mt-1 font-display font-semibold tracking-[-0.025em] text-[#F8FAFC]"
                  />
                </div>
                <span className="font-mono-spec text-lg sm:text-xl font-medium text-[#F8FAFC] tabular-nums">
                  $390
                </span>
              </div>

              <dl className="mt-4 sm:mt-5 divide-y divide-white/10 border-y border-white/14">
                {SPEC_ROWS.map((row) => {
                  const displayVal =
                    row.label === 'Enclosure'
                      ? activeFinish === 0
                        ? 'Satin-matte Carbon Stealth'
                        : 'Brushed Grade 5 Titanium'
                      : row.value;
                  return (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-4 py-2 sm:py-2.5 text-xs"
                    >
                      <dt className="shrink-0 whitespace-nowrap font-mono-spec text-[11px] text-[#94A3B8]">
                        {row.label}
                      </dt>
                      <dd className="font-mono-spec text-[11px] font-medium text-[#F8FAFC] text-right tabular-nums">
                        {displayVal}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              <div className="mt-5 sm:mt-6 flex items-center gap-3">
                <BlobButton
                  variant={reservation ? 'reserved' : 'solid'}
                  onClick={() => setDrawerOpen(true)}
                  className="group flex-1 justify-between gap-2 py-1.5 pl-4 pr-1.5 sm:pl-5 text-xs sm:text-sm font-semibold tracking-[-0.01em] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
                >
                  <span className="truncate">
                    {reservation
                      ? `Reserved · ${reservation.code}${
                          reservation.engraving ? ` · ${reservation.engraving}` : ''
                        }`
                      : 'Pre-order Batch 01'}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                      reservation
                        ? 'bg-[#05070A]/14 text-[#05070A]'
                        : 'bg-[#05070A]/10 text-[#05070A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                    }`}
                  >
                    {reservation ? (
                      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                        <path
                          d="M3.5 8.5L6.5 11.5L12.5 4.5"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                        <path
                          d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                </BlobButton>
                <button
                  type="button"
                  onClick={() => setFreeOrbit(true)}
                  className="rounded-full border border-white/18 bg-white/5 px-3.5 py-2.5 sm:px-4 sm:py-3 font-mono-spec text-[11px] sm:text-xs text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:border-white/35 hover:bg-white/10 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Inspect 3D
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <ReservationDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeFinish={activeFinish}
        onSelectFinish={handleFinishSelect}
        reservation={reservation}
        onConfirm={(next) => setReservation(next)}
        onRelease={() => setReservation(null)}
      />
    </div>
  );
}
