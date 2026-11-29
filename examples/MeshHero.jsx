// Integration example only; React and GSAP are not installed in the offline build.
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function MeshHero({ children }) {
  const root = useRef(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-reveal]', {
          y: 18, duration: 0.55, stagger: 0.08, ease: 'power2.out'
        });
      });
    }, root);
    return () => { media.revert(); context.revert(); };
  }, []);
  return <section ref={root} className="hero-wrap">{children}</section>;
}
