import { T as TransitionConfig, a as SpringConfig } from './DialStore-C8xgUTd2.js';
export { i as isPhysicsSpring } from './DialStore-C8xgUTd2.js';
import './dial-pad.js';
import './anchor.js';
import './background.js';

type SpringParams = {
    stiffness: number;
    damping: number;
    mass: number;
};
/** The bounce a timeline clip starts with when its config names none. */
declare const DEFAULT_CLIP_BOUNCE = 0.2;
declare function round2(value: number): number;
declare function clamp(value: number, min: number, max: number): number;
declare function isTransitionConfig(value: unknown): value is TransitionConfig;
declare function springParams(spring: SpringConfig): SpringParams;
/** Normalized spring position 0 → 1 (may overshoot), starting at rest. */
declare function springProgress(t: number, { stiffness, damping, mass }: SpringParams): number;
/** Estimated time for a spring to visually settle (within 0.5% of target). */
declare function springSettleDuration(params: SpringParams): number;
/**
 * When Motion stops a spring that moves a value by `distance`: once it is
 * within Motion's rest distance of the target and, if it bounces, slower
 * than its rest speed. Both are finer for a small change, such as an
 * opacity or a scale.
 */
declare function springRestDuration(params: SpringParams, distance: number): number;
/** Eased progress of a cubic-bezier easing at linear progress p (0–1). */
declare function cubicBezierProgress(p: number, [x1, y1, x2, y2]: [number, number, number, number]): number;
type ResolvedClipTransition = {
    /** Motion-ready transition with its duration driven by the clip length. */
    transition: TransitionConfig;
    /** Effective clip duration — the bar length. Derived for physics springs. */
    duration: number;
    /** Physics springs have emergent duration; the bar is derived, not resizable. */
    isPhysics: boolean;
};
declare function resolveClipTransition(raw: TransitionConfig, clipDuration: number): ResolvedClipTransition;
/**
 * Eased progress of a clip's transition at `elapsed` seconds after its start.
 * Springs keep evolving past the bar (bounce tail) and converge to 1;
 * easings clamp at 1. May overshoot 1 for bouncy curves.
 */
declare function transitionProgress(elapsed: number, duration: number, transition: TransitionConfig | undefined): number;

export { DEFAULT_CLIP_BOUNCE, type ResolvedClipTransition, type SpringParams, clamp, cubicBezierProgress, isTransitionConfig, resolveClipTransition, round2, springParams, springProgress, springRestDuration, springSettleDuration, transitionProgress };
