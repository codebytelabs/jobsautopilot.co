'use client';

import { MotionConfig, type Transition, type Variants } from 'framer-motion';
import { createElement, type ReactElement, type ReactNode } from 'react';

export const MOTION_TRANSITIONS = {
  snap: {
    type: 'spring',
    stiffness: 520,
    damping: 38,
    mass: 0.8,
  } satisfies Transition,

  magnetic: {
    type: 'spring',
    stiffness: 420,
    damping: 32,
    mass: 0.7,
  } satisfies Transition,

  cardSwipe: {
    type: 'spring',
    stiffness: 340,
    damping: 30,
    mass: 0.9,
  } satisfies Transition,

  drawerEnter: {
    duration: 0.18,
    ease: [0.22, 1, 0.36, 1],
  } satisfies Transition,

  drawerExit: {
    duration: 0.14,
    ease: [0.4, 0, 1, 1],
  } satisfies Transition,

  microFade: {
    duration: 0.12,
    ease: 'easeOut',
  } satisfies Transition,

  reduced: {
    duration: 0.12,
    ease: 'linear',
  } satisfies Transition,
} as const;

export type MotionPresetName = Exclude<keyof typeof MOTION_TRANSITIONS, 'reduced'>;

export const SWIPE_THRESHOLD_PX = 110;
export const SWIPE_VELOCITY_THRESHOLD = 500;

export const guardrailRevealVariants: Variants = {
  hidden: { opacity: 0, height: 0 },
  visible: {
    opacity: 1,
    height: 'auto',
    transition: MOTION_TRANSITIONS.drawerEnter,
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: MOTION_TRANSITIONS.drawerExit,
  },
};

export const reducedGuardrailRevealVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: MOTION_TRANSITIONS.reduced,
  },
  exit: {
    opacity: 0,
    transition: MOTION_TRANSITIONS.reduced,
  },
};

export function getMotionTransition(
  prefersReducedMotion: boolean,
  preset: MotionPresetName,
): Transition {
  if (prefersReducedMotion) {
    return MOTION_TRANSITIONS.reduced;
  }
  return MOTION_TRANSITIONS[preset];
}

export function prefersReducedMotionQuery(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface InstrumentMotionConfigProps {
  children: ReactNode;
}

export function InstrumentMotionConfig({ children }: InstrumentMotionConfigProps): ReactElement {
  return createElement(MotionConfig, { reducedMotion: 'user' }, children);
}
