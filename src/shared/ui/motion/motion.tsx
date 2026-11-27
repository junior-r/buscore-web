'use client';

import { AnimatePresence, domMax, LazyMotion, m, MotionConfig, type Transition } from 'motion/react';
import type { ReactNode } from 'react';

// Motion (MIT) via LazyMotion + `m` components: only the features in use are bundled. Every
// animation respects the OS "reduce motion" setting (MotionConfig reducedMotion="user":
// transforms are skipped, opacity stays). Transform/opacity only; never scroll-triggered.

export const spring: Transition = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 };
export const ease: Transition = { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] };

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={spring}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Skeleton → content: fades the real content in once it replaces a placeholder. */
export function FadeIn({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={ease} className={className}>
      {children}
    </m.div>
  );
}

/** Enter/exit preset for list items that are added or removed (use inside AnimatePresence). */
export const listItem = {
  initial: { opacity: 0, height: 0, scale: 0.98 },
  animate: { opacity: 1, height: 'auto', scale: 1 },
  exit: { opacity: 0, height: 0, scale: 0.98 },
} as const;

export { AnimatePresence, m };
