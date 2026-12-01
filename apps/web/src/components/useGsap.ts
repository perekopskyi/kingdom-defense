import { useLayoutEffect, type DependencyList, type RefObject } from 'react';
import gsap from 'gsap';

/**
 * Runs GSAP animations scoped to `scope` and reverts them on unmount or when deps change,
 * so React StrictMode re-runs and quick unmounts never leave elements half-animated.
 * Skipped entirely when the player prefers reduced motion.
 */
export function useGsap(
  scope: RefObject<HTMLElement | null>,
  animate: (ctx: gsap.Context) => void,
  deps: DependencyList = [],
): void {
  useLayoutEffect(() => {
    if (!scope.current || prefersReducedMotion()) return;
    const ctx = gsap.context(animate, scope.current);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
