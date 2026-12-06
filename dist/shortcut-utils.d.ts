import { C as ControlMeta, d as ShortcutConfig } from './DialStore-wCNHB6K3.js';
import './dial-pad.js';
import './anchor.js';
import './background.js';

/** Decimal places needed by a step or range endpoint, including scientific notation. */
declare function decimalsForStep(step: number, min?: number, max?: number): number;
/** Snap relative to the minimum and keep exact endpoints reachable. */
declare function roundValue(value: number, step: number, min?: number, max?: number): number;
/** Word units (s, ms, px) sit a small gap after the value; signs (°, ×, %) sit against it. */
declare function isWordUnit(unit: string): boolean;

declare function getEffectiveStep(control: ControlMeta, shortcut: ShortcutConfig): number;
declare function applySliderDelta(panelId: string, path: string, control: ControlMeta, effectiveStep: number, direction: number): void;
declare function snapToDecile(rawValue: number, min: number, max: number): number;
/** Typing owns the keyboard and the pointer. */
declare function isInputFocused(): boolean;
/** Exactly one declared modifier, or a value no shortcut declares when Ctrl or a
 * combination is held, so Ctrl+K never fires a plain K shortcut. */
declare function getActiveModifier(e: KeyboardEvent | WheelEvent | MouseEvent): string | undefined;
declare function findControl(controls: ControlMeta[], path: string): ControlMeta | null;
declare const DRAG_SENSITIVITY = 4;
declare function formatInteractionLabel(interaction: string): string;
declare function formatSliderShortcut(sc: ShortcutConfig): string;
declare function formatToggleShortcut(sc: ShortcutConfig): string;
type ActiveShortcut = {
    panelId: string;
    path: string;
} | null;
declare function subscribeShortcut(listener: (target: ActiveShortcut) => void): () => void;
/** Roots share one set of window listeners, so a second root never doubles a shortcut. */
declare function mountShortcutListener(): {
    destroy: () => void;
};

export { type ActiveShortcut, DRAG_SENSITIVITY, applySliderDelta, decimalsForStep, findControl, formatInteractionLabel, formatSliderShortcut, formatToggleShortcut, getActiveModifier, getEffectiveStep, isInputFocused, isWordUnit, mountShortcutListener, roundValue, snapToDecile, subscribeShortcut };
