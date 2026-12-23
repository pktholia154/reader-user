'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export function useCarouselScroll() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const rafId = requestAnimationFrame(updateBounds);
    el.addEventListener('scroll', updateBounds, { passive: true });
    window.addEventListener('resize', updateBounds);
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', updateBounds);
      window.removeEventListener('resize', updateBounds);
    };
  }, [updateBounds]);

  const scrollByDirection = useCallback((dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }, []);

  const scrollPrev = useCallback(() => scrollByDirection(-1), [scrollByDirection]);
  const scrollNext = useCallback(() => scrollByDirection(1), [scrollByDirection]);

  return { trackRef, canPrev, canNext, scrollPrev, scrollNext };
}
