import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const ATMO_GRADIENTS = [
  // 0: #hero — Deep slate-blue
  'radial-gradient(64% 64% at 58% 48%, #122642 0%, #081223 48%, #04070e 100%)',
  // 1: #deconstruct — High-contrast CAD blueprint indigo
  'radial-gradient(64% 64% at 58% 48%, #1b2c78 0%, #0c143a 48%, #040614 100%)',
  // 2: #materials — Warm metallic bronze-charcoal
  'radial-gradient(64% 64% at 58% 48%, #3b2414 0%, #18100b 48%, #060505 100%)',
  // 3: #specs — Stark obsidian
  'radial-gradient(64% 64% at 58% 48%, #11141a 0%, #07080b 48%, #020304 100%)',
];

function Crosshair({ className = '' }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`text-slate-300/25 ${className}`}
    >
      <path d="M6 0.5V11.5M0.5 6H11.5" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export default function StudioBackdrop({ scrollStateRef, reducedMotion }) {
  const atmoRefs = useRef([]);
  const colossalRef = useRef(null);
  const spotlightPosRef = useRef(null);
  const azimuthRingRef = useRef(null);
  const spotlightCyanRef = useRef(null);
  const spotlightAmberRef = useRef(null);

  useEffect(() => {
    let smoothProgress = scrollStateRef.current.scrollProgress || 0;
    let smoothTiMix = scrollStateRef.current.tiMix || 0;
    let smoothOffsetX = scrollStateRef.current.modelOffsetX ?? 0.25;

    let lastProgress = -1;
    let lastTiMix = -1;
    let lastOffsetX = -999;

    const applyUpdates = (force = false) => {
      const s = scrollStateRef.current;
      const targetP = s.scrollProgress || 0;
      const targetTi = s.tiMix || 0;
      const targetX = s.modelOffsetX ?? 0.25;

      const lerpFactor = reducedMotion ? 1 : 0.16;
      smoothProgress += (targetP - smoothProgress) * lerpFactor;
      smoothTiMix += (targetTi - smoothTiMix) * lerpFactor;
      smoothOffsetX += (targetX - smoothOffsetX) * lerpFactor;

      const pChanged = force || Math.abs(smoothProgress - lastProgress) > 0.0004;
      const tiChanged = force || Math.abs(smoothTiMix - lastTiMix) > 0.0008;
      const xChanged = force || Math.abs(smoothOffsetX - lastOffsetX) > 0.0008;

      if (pChanged) {
        lastProgress = smoothProgress;

        // GPU-composited opacity crossfade across the 4 pre-painted atmospheric layers (zero repaint!)
        const scaled = smoothProgress * 3;
        atmoRefs.current.forEach((el, idx) => {
          if (!el) return;
          const weight = Math.max(0, 1 - Math.abs(scaled - idx));
          el.style.opacity = idx === 0 ? '1' : weight.toFixed(3);
        });

        // Scroll-driven horizontal parallax + perspective rake on colossal behind-the-canvas typography
        if (colossalRef.current) {
          const shiftVw = 4 - smoothProgress * 16;
          colossalRef.current.style.transform = `rotateX(28deg) translate3d(${shiftVw.toFixed(2)}vw, 0, 10px)`;
        }

        // Scroll-driven CAD azimuth tick ring rotation behind the earbud
        if (azimuthRingRef.current) {
          const rotDeg = reducedMotion ? 0 : smoothProgress * 90;
          azimuthRingRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${rotDeg.toFixed(2)}deg)`;
        }
      }

      if (tiChanged) {
        lastTiMix = smoothTiMix;
        if (spotlightCyanRef.current && spotlightAmberRef.current) {
          spotlightCyanRef.current.style.opacity = ((1 - smoothTiMix) * 0.22).toFixed(3);
          spotlightAmberRef.current.style.opacity = (smoothTiMix * 0.22).toFixed(3);
        }
      }

      if (xChanged && spotlightPosRef.current) {
        lastOffsetX = smoothOffsetX;
        const isMobile = window.innerWidth < 768;
        const shiftVw = isMobile ? 0 : (smoothOffsetX - 0.25) * 16;
        const shiftVh = isMobile ? -14 : 0;
        spotlightPosRef.current.style.transform = `translate3d(${shiftVw.toFixed(2)}vw, ${shiftVh}vh, 0)`;
      }
    };

    applyUpdates(true);
    const tick = () => applyUpdates(false);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [scrollStateRef, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#04070e]"
    >
      {/* Pre-composited GPU-only scroll atmosphere layers (crossfaded via opacity only) */}
      {ATMO_GRADIENTS.map((bg, idx) => (
        <div
          key={idx}
          ref={(el) => {
            atmoRefs.current[idx] = el;
          }}
          className="absolute inset-0"
          style={{
            background: bg,
            opacity: idx === 0 ? 1 : 0,
            willChange: idx === 0 ? 'auto' : 'opacity',
          }}
        />
      ))}

      {/* Subtle 24px CAD dot-grid softly anchored in studio center */}
      <div className="cad-dot-grid absolute inset-0 opacity-65" />

      {/* Perspective-raked behind-the-canvas hollow stroke typography with scroll-driven horizontal parallax */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-start overflow-hidden"
        style={{ perspective: '380px', transformStyle: 'preserve-3d' }}
      >
        <div
          ref={colossalRef}
          style={{
            willChange: 'transform',
            transform: 'rotateX(28deg) translate3d(4vw, 0, 10px)',
            transformStyle: 'preserve-3d',
          }}
          className="flex select-none items-center whitespace-nowrap"
        >
          <span className="colossal-stroke-type font-display text-[clamp(5.2rem,14.5vw,14rem)] font-bold leading-none tracking-[-0.045em]">
            AETHER // 01
          </span>
        </div>
      </div>

      {/* Soft, large, diffused CSS spotlight backlight + CAD azimuth ring behind the earbud */}
      <div
        ref={spotlightPosRef}
        className="absolute inset-0"
        style={{ willChange: 'transform' }}
      >
        {/* Pure-CSS 60-division repeating-conic-gradient CAD azimuth ring */}
        <div
          ref={azimuthRingRef}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[72vmin] w-[72vmin] max-h-[680px] max-w-[680px] rounded-full opacity-55 md:left-[58%] md:top-[48%]"
          style={{
            transform: 'translate3d(-50%, -50%, 0) rotate(0deg)',
            willChange: 'transform',
          }}
        >
          <div className="cad-azimuth-ticks absolute inset-0 rounded-full" />
          <div
            className="absolute inset-[10%] rounded-full border border-dashed"
            style={{ borderColor: 'rgb(var(--accent-rgb) / 0.16)' }}
          />
          <div
            className="absolute inset-[24%] rounded-full border"
            style={{ borderColor: 'rgb(var(--border-rgb) / 0.06)' }}
          />
          <span
            className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 -translate-y-1/2"
            style={{ backgroundColor: 'rgb(var(--accent-rgb) / 0.65)' }}
          />
        </div>

        <div
          ref={spotlightCyanRef}
          className="absolute left-1/2 top-1/2 h-[92vmin] w-[92vmin] -translate-x-1/2 -translate-y-1/2 rounded-full md:left-[58%] md:top-[48%]"
          style={{
            opacity: 0.22,
            willChange: 'opacity',
            background:
              'radial-gradient(circle, rgba(34, 211, 238, 0.95) 0%, rgba(56, 189, 248, 0.42) 32%, rgba(14, 116, 144, 0.12) 56%, transparent 74%)',
          }}
        />
        <div
          ref={spotlightAmberRef}
          className="absolute left-1/2 top-1/2 h-[92vmin] w-[92vmin] -translate-x-1/2 -translate-y-1/2 rounded-full md:left-[58%] md:top-[48%]"
          style={{
            opacity: 0,
            willChange: 'opacity',
            background:
              'radial-gradient(circle, rgba(251, 191, 36, 0.95) 0%, rgba(245, 158, 11, 0.42) 32%, rgba(180, 83, 9, 0.12) 56%, transparent 74%)',
          }}
        />
      </div>

      {/* Minimal CAD registration crosshairs & outer-margin telemetry */}
      <Crosshair className="absolute left-6 top-16 hidden sm:block sm:left-10" />
      <Crosshair className="absolute right-6 top-16 hidden sm:block sm:right-10" />
      <Crosshair className="absolute bottom-7 left-6 hidden sm:block sm:left-10" />
      <Crosshair className="absolute bottom-7 right-6 hidden sm:block sm:right-10" />

      <div className="absolute bottom-7 left-12 hidden items-center gap-3 font-mono-spec text-[10px] tracking-[0.06em] text-slate-400/35 sm:flex sm:left-16">
        <span className="h-px w-4 bg-slate-400/25" />
        <span>DATUM Z+0.00</span>
        <span className="h-1 w-px bg-slate-400/30" />
        <span>42 KHZ // REF</span>
      </div>

      <div className="absolute bottom-7 right-12 hidden items-center gap-3 font-mono-spec text-[10px] tracking-[0.06em] text-slate-400/35 sm:flex sm:right-16">
        <span>1.48T N52</span>
        <span className="h-1 w-px bg-slate-400/30" />
        <span>24-BIT PCM</span>
        <span className="h-px w-4 bg-slate-400/25" />
      </div>
    </div>
  );
}
