import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Headline text that rises in one word at a time. `start` offsets the stagger so a second span continues the first. */
export function Words({ text, start = 0 }: { text: string; start?: number }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, i) => (
        <span key={i}>
          <span className="word" style={{ '--w': start + i } as React.CSSProperties}>{word}</span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  );
}

const TARGETS = [
  '.section-title', '.step-card', '.covers > *', '.split-copy', '.split-stage', '.numbers-row > *',
  '.principle-card', '.statement', '.faq-list > *', '.contact-cta', '.site-footer-card',
  '.survey-rule', '.ov-section-head', '.step-row', '.place-card', '.summary-block', '.panel',
].join(',');

/**
 * Fades blocks in as they scroll into view. Blocks already on screen stay put,
 * and nothing is hidden until this has run, so the prerendered HTML is fully visible.
 */
export function useReveal(key?: unknown) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(TARGETS));
    const vh = window.innerHeight;
    nodes.forEach((el, i) => {
      el.classList.add('rv');
      el.style.setProperty('--d', (i % 4) * 70 + 'ms');
      if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('in');
    });
    root.classList.add('reveal-ready');
    if (!('IntersectionObserver' in window)) { nodes.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    nodes.filter(el => !el.classList.contains('in')).forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [key]);
}

/** A number that counts up once it scrolls into view. Renders the final value until then, so prerendered HTML is correct. */
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLElement>(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || to === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    let raf = 0;
    setN(0);
    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / 1400);
        setN(Math.round(to * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <strong ref={ref}>{n}</strong>;
}
