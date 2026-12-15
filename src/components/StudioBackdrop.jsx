import { useEffect, useRef } from 'react';
import gsap from 'gsap';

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
  const stageRef = useRef(null);
  const colossalRef = useRef(null);
  const spotlightPosRef = useRef(null);
  const spotlightCyanRef = useRef(null);
  const spotlightAmberRef = useRef(null);

  useEffect(() => {
    let smoothProgress = scrollStateRef.current.scrollProgress || 0;
    let smoothTiMix = scrollStateRef.current.tiMix || 0;
    let smoothOffsetX = scrollStateRef.current.modelOffsetX || 0.25;

    const tick = () => {
      const s = scrollStateRef.current;

      // Scroll-reactive atmospheric gradient (driven smoothly via GSAP ScrollTrigger proxy)
      if (stageRef.current) {
        stageRef.current.style.background = `
          radial-gradient(64% 64% at 58% 48%, ${s.atmoCore} 0%, ${s.atmoMid} 48%, ${s.atmoEdge} 100%)
        `;
      }

      // Soft diffused CSS spotlight backlight tracking earbud position & finish (opacity: 0.22)
      smoothTiMix += ((s.tiMix || 0) - smoothTiMix) * (reducedMotion ? 1 : 0.12);
      smoothOffsetX += ((s.modelOffsetX ?? 0.25) - smoothOffsetX) * (reducedMotion ? 1 : 0.12);

      if (spotlightCyanRef.current && spotlightAmberRef.current) {
        spotlightCyanRef.current.style.opacity = ((1 - smoothTiMix) * 0.22).toFixed(3);
        spotlightAmberRef.current.style.opacity = (smoothTiMix * 0.22).toFixed(3);
      }

      if (spotlightPosRef.current) {
        const isMobile = window.innerWidth < 768;
        const shiftVw = isMobile ? 0 : (smoothOffsetX - 0.25) * 16;
        const shiftVh = isMobile ? -14 : 0;
        spotlightPosRef.current.style.transform = `translate3d(${shiftVw.toFixed(2)}vw, ${shiftVh}vh, 0)`;
      }

      // Scroll-driven horizontal parallax on colossal behind-the-canvas typography
      if (colossalRef.current) {
        const targetP = s.scrollProgress || 0;
        smoothProgress += (targetP - smoothProgress) * (reducedMotion ? 1 : 0.14);
        const shiftVw = 4 - smoothProgress * 16;
        colossalRef.current.style.transform = `translate3d(${shiftVw.toFixed(2)}vw, -50%, 0)`;
      }
    };

    tick();
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [scrollStateRef, reducedMotion]);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040811]"
    >
      {/* Subtle 24px CAD dot-grid softly anchored in studio center */}
      <div className="cad-dot-grid absolute inset-0 opacity-65" />

      {/* Colossal behind-the-canvas hollow stroke typography with scroll-driven horizontal parallax */}
      <div
        ref={colossalRef}
        style={{ willChange: 'transform', transform: 'translate3d(4vw, -50%, 0)' }}
        className="absolute left-0 top-1/2 flex select-none items-center whitespace-nowrap"
      >
        <span className="colossal-stroke-type font-display text-[clamp(5.2rem,14.5vw,14rem)] font-bold leading-none tracking-[-0.045em]">
          AETHER // 01
        </span>
      </div>

      {/* Soft, large, diffused CSS spotlight backlight behind the earbud (max opacity 0.22, zero hard edges) */}
      <div
        ref={spotlightPosRef}
        className="absolute inset-0"
        style={{ willChange: 'transform' }}
      >
        <div
          ref={spotlightCyanRef}
          className="absolute left-1/2 top-1/2 h-[92vmin] w-[92vmin] -translate-x-1/2 -translate-y-1/2 rounded-full md:left-[58%] md:top-[48%]"
          style={{
            opacity: 0.22,
            background:
              'radial-gradient(circle, rgba(34, 211, 238, 0.95) 0%, rgba(56, 189, 248, 0.42) 32%, rgba(14, 116, 144, 0.12) 56%, transparent 74%)',
          }}
        />
        <div
          ref={spotlightAmberRef}
          className="absolute left-1/2 top-1/2 h-[92vmin] w-[92vmin] -translate-x-1/2 -translate-y-1/2 rounded-full md:left-[58%] md:top-[48%]"
          style={{
            opacity: 0,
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
