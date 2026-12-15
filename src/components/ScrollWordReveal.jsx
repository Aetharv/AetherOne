import { Fragment, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * GSAP ScrollTrigger masked word reveal using transform + opacity only
 * (zero filter: blur) so integrated GPUs stay smooth alongside WebGL.
 */
export default function ScrollWordReveal({
  text,
  as: Tag = 'p',
  className = '',
  reducedMotion = false,
  stagger = 0.024,
  duration = 0.68,
}) {
  const rootRef = useRef(null);
  const words = text.split(/\s+/).filter(Boolean);

  useGSAP(
    () => {
      const el = rootRef.current;
      if (!el) return;

      const wordEls = gsap.utils.toArray('.scroll-word__inner', el);
      if (!wordEls.length) return;

      if (reducedMotion) {
        gsap.set(wordEls, { yPercent: 0, rotate: 0, opacity: 1, clearProps: 'transform' });
        return;
      }

      gsap.fromTo(
        wordEls,
        { yPercent: 118, rotate: 2.5, opacity: 0 },
        {
          yPercent: 0,
          rotate: 0,
          opacity: 1,
          duration,
          stagger,
          ease: 'power3.out',
          force3D: true,
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            toggleActions: 'play none none reverse',
            fastScrollEnd: true,
            invalidateOnRefresh: true,
          },
        }
      );
    },
    { scope: rootRef, dependencies: [reducedMotion, text, stagger, duration], revertOnUpdate: true }
  );

  return (
    <Tag ref={rootRef} className={className} aria-label={text}>
      <span className="sr-only">{text}</span>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span className="scroll-word" aria-hidden="true">
            <span className="scroll-word__inner">{word}</span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}
