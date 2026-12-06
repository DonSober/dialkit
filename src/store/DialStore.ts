import { roundValue } from '../numeric';
import { parseColor } from '../color';
import { normalizePadValue, type DialPadConfig, type DialPadValue } from '../dial-pad';
import { callListeners, pageSingleton, warnOnce } from './shared';
import { normalizeAnchorValue, type AnchorConfig, type AnchorValue } from '../anchor';
import { defaultTransitionPresets, type TransitionPresetOption } from '../transition-presets';
import { cloneGradient, normalizeBackgroundValue, normalizeGradient, sameBackgroundValue, type BackgroundConfig, type BackgroundGradient, type BackgroundValue, type BackgroundValueUpdate, type SavedGradient } from '../background';
export type { DialPadAxis, DialPadConfig, DialPadValue } from '../dial-pad';
export type { AnchorConfig, AnchorValue } from '../anchor';
export type {
  BackgroundConfig, BackgroundGradient, BackgroundMedia, BackgroundMediaDisplay, BackgroundMediaFit, BackgroundMediaRatio, BackgroundMode, BackgroundValue, BackgroundValueUpdate,
  GradientHandles, GradientPoint, GradientShape, GradientStop, SavedGradient,
} from '../background';

// Lightweight state store with subscriptions for dialkit

export type SpringConfig = {
  type: 'spring';
  stiffness?: number;
  damping?: number;
  mass?: number;
  visualDuration?: number;
  bounce?: number;
};

export type EasingConfig = {
  type: 'easing';
  duration: number;
  ease: [number, number, number, number];
};

export type TransitionConfig = SpringConfig | EasingConfig;

export type ActionConfig = {
  type: 'action';
  label?: string;
};

/** `icon` is SVG path data in a 24 × 24 box. Segmented controls show it in place of the label. */
export type SelectOption = string | { value: string; label: string; icon?: string | string[] };

export type SelectConfig = {
  type: 'select';
  options: SelectOption[];
  default?: string;
  /** `'segmented'` shows every option in one row instead of a dropdown. */
  display?: 'dropdown' | 'segmented';
  /** Segmented only: the options fill the row, and the label becomes the group's accessible name. */
  hideLabel?: boolean;
};

export type ColorConfig = {
  type: 'color';
  default?: string;
};

export type ImageOption = string | { value: string; label: string };

export type ImageConfig = {
  type: 'image';
  /** Image URLs, optionally paired with display labels. */
  options?: ImageOption[];
  /** Defaults to the first option, or an empty string for upload-only controls. */
  default?: string;
};

export type TextConfig = {
  type: 'text';
  default?: string;
  placeholder?: string;
};

export type DialValue = number | boolean | string | SpringConfig | EasingConfig | ActionConfig | SelectConfig | ColorConfig | ImageConfig | TextConfig | DialPadConfig | DialPadValue | BackgroundConfig | BackgroundValue | AnchorConfig | AnchorValue;

export type DialConfig = {
  [key: string]: DialValue | [number, number, number, number?, string?] | DialConfig | ControlWithVisibility;
};

export type VisibleWhenValue = string | number | boolean;

/** Shows a control only while another control in the same panel has (`is`) or lacks (`not`) one of the given values. */
export type VisibleWhen = {
  /** Path of the watched control, dot-separated inside folders (`'style.outline'`). */
  field: string;
} & (
  | { is: VisibleWhenValue | VisibleWhenValue[]; not?: never }
  | { not: VisibleWhenValue | VisibleWhenValue[]; is?: never }
);

export type ControlWithVisibility<T = DialValue | [number, number, number, number?, string?] | DialConfig> = {
  value: T;
  visibleWhen: VisibleWhen;
};

/** Shows `control` (any control or folder) only while `rule` holds. Hidden controls keep their values. */
export function withVisibility<T extends DialValue | [number, number, number, number?, string?] | DialConfig>(
  control: T,
  rule: VisibleWhen
): ControlWithVisibility<T> {
  return { value: control, visibleWhen: rule };
}

function isVisibilityWrapper(value: unknown): value is ControlWithVisibility {
  return isRecord(value) && 'value' in value && isRecord(value.visibleWhen) && typeof value.visibleWhen.field === 'string';
}

/** The control inside a {@link withVisibility} wrapper; any other value as is. */
export function unwrapVisibility(value: DialConfig[string]): DialConfig[string] {
  return isVisibilityWrapper(value) ? value.value : value;
}

export type ResolvedValues<T extends DialConfig> = {
  [K in keyof T as K extends '_collapsed' | '_fields' | '_reset' | '_hints' ? never : K]: T[K] extends ControlWithVisibility<infer U extends DialConfig[string]>
    ? ResolvedValues<{ value: U }>['value']
    : T[K] extends [number, number, number, number?, string?]
    ? number
    : T[K] extends SpringConfig
      ? TransitionConfig
      : T[K] extends EasingConfig
        ? TransitionConfig
        : T[K] extends SelectConfig
          ? string
          : T[K] extends ColorConfig | ImageConfig
            ? string
            : T[K] extends TextConfig
              ? string
              : T[K] extends DialPadConfig
                ? DialPadValue
                : T[K] extends BackgroundConfig
                  ? BackgroundValue
                : T[K] extends AnchorConfig
                  ? AnchorValue
                  : T[K] extends DialConfig
                    ? ResolvedValues<T[K]>
                    : T[K];
};

export type DialKitValueUpdates<T extends DialConfig> = {
  [K in keyof T as K extends '_collapsed' | '_fields' | '_reset' | '_hints' ? never : K]?: T[K] extends ControlWithVisibility<infer U extends DialConfig[string]>
    ? DialKitValueUpdates<{ value: U }>['value']
    : T[K] extends [number, number, number, number?, string?]
    ? number
    : T[K] extends SpringConfig | EasingConfig
      ? TransitionConfig
      : T[K] extends ActionConfig
        ? never
        : T[K] extends SelectConfig | ColorConfig | ImageConfig | TextConfig
          ? string
          : T[K] extends DialPadConfig
            ? DialPadValue
            : T[K] extends BackgroundConfig
              ? BackgroundValueUpdate
            : T[K] extends AnchorConfig
              ? AnchorValue
              : T[K] extends DialConfig
                ? DialKitValueUpdates<T[K]>
                : T[K];
};

export type ShortcutMode = 'fine' | 'normal' | 'coarse';
export type ShortcutInteraction = 'scroll' | 'drag' | 'move' | 'scroll-only';

export type ShortcutConfig = {
  key?: string;
  modifier?: 'alt' | 'shift' | 'meta';
  mode?: ShortcutMode;
  interaction?: ShortcutInteraction;
};

export type ControlMeta = {
  type: 'slider' | 'toggle' | 'transition' | 'folder' | 'action' | 'select' | 'color' | 'image' | 'text' | 'pad' | 'background' | 'anchor';
  path: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  children?: ControlMeta[];
  defaultOpen?: boolean;
  /** The folder drawn for this control shows a reset button: `_reset` folders, springs, transitions, and backgrounds. */
  reset?: boolean;
  /** Folder only: `_fields: true` shows its numbers as one row of fields. */
  fields?: boolean;
  options?: SelectOption[];
  display?: SelectConfig['display'];
  hideLabel?: boolean;
  placeholder?: string;
  pad?: DialPadConfig;
  anchor?: AnchorConfig;
  background?: BackgroundConfig;
  shortcut?: ShortcutConfig;
  visibleWhen?: VisibleWhen;
  /** A short sentence about the control, from its folder's `_hints`. */
  hint?: string;
};

export type PanelConfig = {
  id: string;
  name: string;
  controls: ControlMeta[];
  values: Record<string, DialValue>;
  shortcuts: Record<string, ShortcutConfig>;
  kind?: 'timeline';
};

type Listener = () => void;
type ActionListener = (action: string) => void;

export type Preset = {
  id: string;
  name: string;
  values: Record<string, DialValue>;
  locked?: boolean;
};

export type TransitionMode = 'easing' | 'simple' | 'advanced';

/** A curve or spring the user saved, shared by every transition control. */
export type TransitionPreset = {
  id: string;
  name: string;
  mode: TransitionMode;
  value: TransitionConfig;
};

/** The transition a transition control copied, with the mode it was in. */
export type CopiedTransition = {
  value: TransitionConfig;
  mode: TransitionMode;
};

export type DialKitPersistOptions = boolean | {
  key?: string;
  storage?: 'localStorage' | 'sessionStorage';
  presets?: boolean;
};

export type DialStorePanelOptions = {
  defaultCollapsed?: boolean;
  retainOnUnmount?: boolean;
  persist?: DialKitPersistOptions;
  kind?: 'timeline';
  /** The id DialKit 2.1 generated for a panel without one. What 2.1 saved under it moves to the panel's key. */
  legacyId?: string;
  /**
   * For adapters whose hot updates remount a panel under a new generated id (Solid,
   * Svelte, Vue): a fresh unretained registration may take the state of a like-named
   * panel released in the same task, when that one opted in too and declares the same
   * controls (see `releasePanel`).
   */
  adoptByName?: boolean;
};

type PersistConfig = {
  key: string;
  storage: 'localStorage' | 'sessionStorage';
  presets: boolean;
  legacyKey?: string;
};

type PersistedPanelState = {
  version: 1;
  values?: Record<string, DialValue>;
  baseValues?: Record<string, DialValue>;
  presets?: Preset[];
  activePresetId?: string | null;
  baseName?: string;
  gradients?: SavedGradient[];
  /** The config defaults when this was saved, so an untouched value can follow a new default. Older saves lack it. */
  defaults?: Record<string, DialValue>;
};

/** An unregistered panel's state, kept for the rest of the task in case it comes straight back. */
type ReleasedPanel = {
  name: string | undefined;
  kind: 'timeline' | undefined;
  /** Control type by path, to tell a hot-updated declaration from a different one; set when the panel may be adopted by name. */
  controlTypes?: Map<string, ControlMeta['type']>;
  state: Map<Map<string, unknown>, unknown>;
};

// Stable empty object for unregistered panels (React 19 useSyncExternalStore requirement)
const EMPTY_VALUES: Record<string, DialValue> = Object.freeze({});
const TRANSITION_PRESETS_KEY = 'dialkit:transition-presets';

function copyTransitionValue(value: TransitionConfig): TransitionConfig {
  return value.type === 'easing' ? { ...value, ease: [...value.ease] } : { ...value };
}

/** "Custom N" for a mode, numbered after the highest saved one so names stay unique. */
function nextTransitionPresetName(presets: TransitionPreset[], mode: TransitionMode): string {
  const highest = presets.reduce((max, preset) => {
    const match = /^Custom (\d+)$/.exec(preset.name);
    return preset.mode === mode && match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `Custom ${highest + 1}`;
}

/** A stored transition is kept only when it has every value its mode edits. */
function isStoredTransitionPreset(preset: unknown): preset is TransitionPreset {
  if (!isRecord(preset) || typeof preset.id !== 'string' || typeof preset.name !== 'string' || !isRecord(preset.value)) return false;
  const value = preset.value;
  const finite = (...keys: string[]) => keys.every(key => Number.isFinite(value[key]));
  switch (preset.mode) {
    case 'easing':
      // Bézier X stays within 0–1; Y may overshoot.
      return value.type === 'easing' && finite('duration') && Array.isArray(value.ease) && value.ease.length === 4 &&
        value.ease.every((n, index) => Number.isFinite(n) && (index % 2 === 1 || (n >= 0 && n <= 1)));
    case 'simple':
      return value.type === 'spring' && finite('visualDuration', 'bounce');
    case 'advanced':
      return value.type === 'spring' && finite('stiffness', 'damping', 'mass');
    default:
      return false;
  }
}

export function resolveDialValues<T extends DialConfig>(
  config: T,
  flatValues: Record<string, DialValue>
): ResolvedValues<T> {
  return resolveConfigValues(config, flatValues, '') as ResolvedValues<T>;
}

export function flattenDialValueUpdates<T extends DialConfig>(
  config: T,
  updates: DialKitValueUpdates<T>
): Record<string, DialValue> {
  const values: Record<string, DialValue> = {};
  if (typeof updates === 'object' && updates !== null) {
    flattenConfigUpdates(config, updates as Record<string, unknown>, '', values);
  }
  return values;
}

function resolveConfigValues(
  config: DialConfig,
  flatValues: Record<string, DialValue>,
  prefix: string
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, rawValue] of Object.entries(config)) {
    if (isFolderMetaKey(key)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const configValue = unwrapVisibility(rawValue);

    if (isLeafConfigValue(configValue)) {
      result[key] = flatValues[path] ?? configDefaultValue(configValue);
    } else if (typeof configValue === 'object' && configValue !== null && !Array.isArray(configValue)) {
      result[key] = resolveConfigValues(configValue as DialConfig, flatValues, path);
    }
  }

  return result;
}

function flattenConfigUpdates(
  config: DialConfig,
  updates: Record<string, unknown>,
  prefix: string,
  values: Record<string, DialValue>
): void {
  for (const [key, rawValue] of Object.entries(config)) {
    if (isFolderMetaKey(key) || !(key in updates)) continue;

    const nextValue = updates[key];
    if (nextValue === undefined) continue;

    const path = prefix ? `${prefix}.${key}` : key;
    const configValue = unwrapVisibility(rawValue);

    if (isActionConfigValue(configValue)) {
      continue;
    }

    if (isLeafConfigValue(configValue)) {
      values[path] = nextValue as DialValue;
      continue;
    }

    if (
      typeof configValue === 'object' &&
      configValue !== null &&
      !Array.isArray(configValue) &&
      typeof nextValue === 'object' &&
      nextValue !== null &&
      !Array.isArray(nextValue)
    ) {
      flattenConfigUpdates(configValue as DialConfig, nextValue as Record<string, unknown>, path, values);
    }
  }
}

/** Folder metadata such as `_collapsed` configures the folder and is not a value. */
export function isFolderMetaKey(key: string): boolean {
  return key === '_collapsed' || key === '_fields' || key === '_reset' || key === '_hints';
}

/** A field row holds two to four numbers and at most one boolean, its lock. */
function canShowFields(children: ControlMeta[]): boolean {
  const axes = children.filter(child => child.type === 'slider').length;
  const locks = children.filter(child => child.type === 'toggle').length;
  return axes >= 2 && axes <= 4 && locks <= 1 && axes + locks === children.length;
}

export function isLeafConfigValue(value: unknown): boolean {
  return (
    isSliderTuple(value) ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'string' ||
    isSpringConfigValue(value) ||
    isEasingConfigValue(value) ||
    isActionConfigValue(value) ||
    isSelectConfigValue(value) ||
    isColorConfigValue(value) ||
    isImageConfigValue(value) ||
    isTextConfigValue(value) ||
    isPadConfigValue(value) ||
    isBackgroundConfigValue(value) ||
    isAnchorConfigValue(value)
  );
}

/** Defaults shared by the store and the values returned before a panel mounts. */
function configDefaultValue(value: DialConfig[string]): DialValue {
  if (typeof value === 'number' || Array.isArray(value)) return sliderRange(value).initial;
  if (isSelectConfigValue(value)) return value.default ?? getFirstOptionValue(value.options);
  if (isColorConfigValue(value)) return value.default ?? '#000000';
  if (isImageConfigValue(value)) return value.default ?? getFirstOptionValue(value.options ?? []);
  if (isTextConfigValue(value)) return value.default ?? '';
  if (isPadConfigValue(value)) return normalizePadValue(undefined, value);
  if (isAnchorConfigValue(value)) return normalizeAnchorValue(undefined, value);
  if (isBackgroundConfigValue(value)) return normalizeBackgroundValue(value.default);
  return value as DialValue;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Stored values are plain data: numbers, strings, and small objects and arrays. */
export function cloneDialValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneDialValue) as T;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [key, cloneDialValue(nested)])
  ) as T;
}

export function sameDialValue(previous: unknown, next: unknown): boolean {
  if (Object.is(previous, next)) return true;
  if (typeof previous !== 'object' || typeof next !== 'object' || previous === null || next === null) return false;
  const previousKeys = Object.keys(previous);
  if (previousKeys.length !== Object.keys(next).length) return false;
  return previousKeys.every((key) => key in next &&
    sameDialValue((previous as Record<string, unknown>)[key], (next as Record<string, unknown>)[key]));
}

function sameControlValue(previous: unknown, next: unknown, control?: ControlMeta): boolean {
  if (Object.is(previous, next)) return true;
  if (control?.type === 'background') {
    return isRecord(previous) && isRecord(next) && sameBackgroundValue(previous as BackgroundValue, next as BackgroundValue);
  }
  return (control?.type === 'pad' || control?.type === 'anchor') &&
    isRecord(previous) && isRecord(next) && previous.x === next.x && previous.y === next.y;
}

/** Deep equality for stored values: springs, easings, and pads are compared by content. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every((key) => sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

function hasType(value: unknown, type: string): boolean {
  return typeof value === 'object' && value !== null && 'type' in value && (value as { type: string }).type === type;
}

export function isSpringConfigValue(value: unknown): value is SpringConfig {
  return hasType(value, 'spring');
}

export function isEasingConfigValue(value: unknown): value is EasingConfig {
  return hasType(value, 'easing');
}

/** Motion's fallbacks, so editors and scrubbing show what a partial spring really plays. */
export const SPRING_DEFAULTS = {
  stiffness: 100,
  damping: 10,
  mass: 1,
  visualDuration: 0.3,
  bounce: 0.3,
} as const;


export function isPhysicsSpring(transition: TransitionConfig): boolean {
  return (
    transition.type === 'spring' &&
    (transition.stiffness !== undefined || transition.damping !== undefined || transition.mass !== undefined)
  );
}

/** The editor mode describes the value, so it is always read from the value. */
export function transitionModeOf(transition: TransitionConfig): TransitionMode {
  if (transition.type === 'easing') return 'easing';
  return isPhysicsSpring(transition) ? 'advanced' : 'simple';
}

function isValidTransition(value: unknown): value is TransitionConfig {
  const finiteOrMissing = (part: unknown) => part === undefined || (typeof part === 'number' && Number.isFinite(part));
  if (isEasingConfigValue(value)) {
    return typeof value.duration === 'number' && Number.isFinite(value.duration) &&
      Array.isArray(value.ease) && value.ease.length === 4 && value.ease.every(Number.isFinite);
  }
  return isSpringConfigValue(value) &&
    [value.stiffness, value.damping, value.mass, value.visualDuration, value.bounce].every(finiteOrMissing);
}

export function isHexColor(value: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(value);
}

/** camelCase → Title Case, the label rule used everywhere a key becomes UI text. */
export function formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

/** Default slider step for a numeric range. */
export function inferStep(min: number, max: number): number {
  const range = max - min;
  if (range <= 1) return 0.01;
  if (range <= 10) return 0.1;
  if (range <= 100) return 1;
  return 10;
}

function isSliderTuple(value: unknown): value is [number, number, number, number?, string?] {
  return Array.isArray(value) && value.length <= 5 && typeof value[0] === 'number' &&
    (value[4] === undefined || typeof value[4] === 'string');
}

function inferRange(value: number): { min: number; max: number; step: number } {
  if (value >= 0 && value <= 1) return { min: 0, max: 1, step: 0.01 };
  if (value >= 0 && value <= 10) return { min: 0, max: value * 3 || 10, step: 0.1 };
  if (value >= 0 && value <= 100) return { min: 0, max: value * 3 || 100, step: 1 };
  if (value >= 0) return { min: 0, max: value * 3 || 1000, step: 10 };
  return { min: value * 3, max: -value * 3, step: 1 };
}

type SliderRange = { initial: number; min: number; max: number; step: number };

/**
 * The one reading of a numeric config, used for defaults and control metadata
 * alike. Ranges may be computed by the host (a width that is 0 on first render),
 * so a bad one is repaired and reported instead of taking the host down.
 */
function sliderRange(
  value: number | readonly unknown[],
  report?: (problem: string) => void
): SliderRange {
  const isFinite = (part: unknown): part is number => typeof part === 'number' && Number.isFinite(part);
  const raw = typeof value === 'number' ? [value] : value;
  const seed = isFinite(raw[0]) ? raw[0] : 0;
  const inferred = inferRange(seed);
  if (typeof value === 'number') return { initial: seed, ...inferred };

  let min = isFinite(raw[1]) ? raw[1] : inferred.min;
  let max = isFinite(raw[2]) ? raw[2] : inferred.max;
  if (!isFinite(raw[1]) || !isFinite(raw[2])) report?.('needs a finite min and max, so its range was inferred');
  if (min > max) {
    [min, max] = [max, min];
    report?.('has min above max, so they were swapped');
  } else if (min === max) {
    max = min + 1;
    report?.(`has an empty range, so ${min}-${max} is used`);
  }
  const explicitStep = raw[3];
  const validStep = isFinite(explicitStep) && explicitStep > 0;
  if (explicitStep !== undefined && !validStep) report?.('needs a positive step, so one was inferred');
  const initial = Math.max(min, Math.min(max, seed));
  if (initial !== seed) report?.(`has default ${seed} outside ${min}-${max}, so ${initial} is used`);
  return { initial, min, max, step: validStep ? explicitStep : inferStep(min, max) };
}

/** Controls whose `type` field makes them a control rather than a folder. */
const CONTROL_FIELDS: Record<string, readonly string[]> = {
  action: ['label'],
  select: ['options', 'default', 'display', 'hideLabel'],
  color: ['default'],
  image: ['options', 'default'],
  text: ['default', 'placeholder'],
  pad: ['x', 'y', 'labels', 'hideLabel', 'dragLabels'],
  anchor: ['default'],
  background: ['default', 'upload'],
};

/**
 * The valid form of a value for its control, or undefined when it doesn't fit.
 * Writes and reconciliation share this, so a value that was accepted can never
 * change later just because the panel re-registered.
 */
function coerceControlValue(value: unknown, control: ControlMeta, previous?: DialValue): DialValue | undefined {
  switch (control.type) {
    case 'anchor':
      return normalizeAnchorValue(value, control.anchor);
    case 'background':
      // Missing fields keep the current value, so a partial update changes only what it names.
      return isRecord(value) ? normalizeBackgroundValue(value, previous as BackgroundValue | undefined) : undefined;
    case 'slider':
      if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
      return roundValue(value, control.step ?? 0, control.min, control.max);
    case 'toggle':
      return typeof value === 'boolean' ? value : undefined;
    case 'pad':
      return normalizePadValue(value, control.pad);
    case 'select': {
      if (typeof value !== 'string') return undefined;
      const options = control.options ?? [];
      return options.some((option) => (typeof option === 'string' ? option : option.value) === value) ? value : undefined;
    }
    case 'color':
    case 'image':
    case 'text':
      return typeof value === 'string' ? value : undefined;
    case 'transition':
      return isValidTransition(value) ? value : undefined;
    default:
      return undefined;
  }
}

function isActionConfigValue(value: unknown): value is ActionConfig {
  return hasType(value, 'action');
}

function isSelectConfigValue(value: unknown): value is SelectConfig {
  return hasType(value, 'select') && 'options' in (value as object) && Array.isArray((value as SelectConfig).options);
}

function isColorConfigValue(value: unknown): value is ColorConfig {
  return hasType(value, 'color');
}

function isImageConfigValue(value: unknown): value is ImageConfig {
  return hasType(value, 'image');
}

function isTextConfigValue(value: unknown): value is TextConfig {
  return hasType(value, 'text');
}

function isPadConfigValue(value: unknown): value is DialPadConfig {
  return hasType(value, 'pad');
}

function isAnchorConfigValue(value: unknown): value is AnchorConfig {
  return hasType(value, 'anchor');
}

function isBackgroundConfigValue(value: unknown): value is BackgroundConfig {
  return hasType(value, 'background');
}

function getFirstOptionValue(options: (string | { value: string; label: string })[]): string {
  const first = options[0];
  if (first === undefined) return '';
  return typeof first === 'string' ? first : first.value;
}

class DialStoreClass {
  private panelOpenListeners = new Set<(panelId: string, open: boolean) => void>();
  private panelOpenStates = new Map<string, boolean>();
  private panels: Map<string, PanelConfig> = new Map();
  private controlsByPanel = new WeakMap<PanelConfig, Map<string, ControlMeta>>();
  private resetKeysByPanel = new WeakMap<PanelConfig, Map<string, string[]>>();
  // Full control trees of panels with visibility rules; `panel.controls` holds the visible part.
  private allControls = new WeakMap<PanelConfig, ControlMeta[]>();
  private panelsSnapshot: PanelConfig[] = [];
  private standardPanelsSnapshot: PanelConfig[] = [];
  private timelinePanelsSnapshot: PanelConfig[] = [];
  private listeners: Map<string, Set<Listener>> = new Map();
  private globalListeners: Set<Listener> = new Set();
  private snapshots: Map<string, Record<string, DialValue>> = new Map();
  private actionListeners: Map<string, Set<ActionListener>> = new Map();
  private presets: Map<string, Preset[]> = new Map();
  private activePreset: Map<string, string | null> = new Map();
  private gradients: Map<string, SavedGradient[]> = new Map();
  private baseValues: Map<string, Record<string, DialValue>> = new Map();
  private baseNames: Map<string, string> = new Map();
  private defaultValues: Map<string, Record<string, DialValue>> = new Map();
  private registrationCounts: Map<string, number> = new Map();
  private retainedPanels: Set<string> = new Set();
  /** Panels declared with an `id` option. Every adapter retains exactly those, but `persist` retains others too. */
  private explicitIds: Set<string> = new Set();
  private persistConfigs: Map<string, PersistConfig> = new Map();
  private configSignatures: Map<string, string> = new Map();
  /** Storage keys holding data from a newer DialKit, which this one must not overwrite. */
  private frozenStorageKeys: Set<string> = new Set();
  private listeningToOtherTabs = false;
  /** State of panels unregistered in the current task, in release order, held out of
   * sight until a re-registration takes it back or the microtask drops it. */
  private releasedPanels: Map<string, ReleasedPanel> = new Map();
  /** Unretained panels registered with `adoptByName`. */
  private adoptsByName: Set<string> = new Set();
  /** Where each panel sits in `getPanels`, so one that re-registers or is adopted keeps its place. */
  private panelOrder: Map<string, number> = new Map();
  private nextPanelOrder = 0;
  private panelMoveListeners = new Set<(from: string, to: string) => void>();
  private transitionPresets: TransitionPreset[] = [];
  private transitionStorageLoaded: Set<PersistConfig['storage']> = new Set();
  private copiedTransition: CopiedTransition | null = null;
  private transitionListeners: Set<Listener> = new Set();

  registerPanel(id: string, name: string, config: DialConfig, shortcuts?: Record<string, ShortcutConfig>, options: DialStorePanelOptions = {}): void {
    const { controls, controlsByPath, defaultValues, resetKeys, conditional } = this.parseConfig(id, config, shortcuts);
    this.restoreReleasedPanel(id, name, options, controlsByPath);
    if (!this.panelOrder.has(id)) this.panelOrder.set(id, this.nextPanelOrder++);
    if (options.adoptByName) this.adoptsByName.add(id);
    else this.adoptsByName.delete(id);
    if (!this.panelOpenStates.has(id) && options.defaultCollapsed !== undefined) {
      this.panelOpenStates.set(id, !options.defaultCollapsed);
    }
    const existingPanel = this.panels.get(id);
    if (existingPanel && existingPanel.kind !== options.kind) {
      console.warn(
        `[dialkit] Panel id "${id}" cannot be shared by a timeline and a standard panel; ` +
        `the most recent registration controls where it renders.`
      );
    }
    const signature = configSignature(config);
    if (existingPanel && this.configSignatures.get(id) !== signature) {
      warnOnce(`Panel id "${id}" is registered with different configs; the most recent one is used. Keep their configs consistent.`);
    }
    this.configSignatures.set(id, signature);
    const keyChanged = this.configurePanelRetention(id, name, options);
    this.registrationCounts.set(id, (this.registrationCounts.get(id) ?? 0) + 1);

    const persisted = this.loadPersistedPanel(id);
    // Moving to another storage slot replaces what is in memory.
    const moved = keyChanged ? persisted : null;
    // Each saved state is paired with the defaults it was last reconciled against.
    const previous = <T>(fromMoved: T | undefined, fromMemory: T | undefined, fromStorage: T | undefined) =>
      fromMoved !== undefined ? { state: fromMoved, defaults: moved?.defaults }
        : fromMemory !== undefined ? { state: fromMemory, defaults: this.defaultValues.get(id) }
          : { state: fromStorage, defaults: persisted?.defaults };

    const previousValues = previous(moved?.values, this.panels.get(id)?.values ?? this.snapshots.get(id), persisted?.values);
    const values = this.reconcileValues(defaultValues, previousValues.state ?? {}, controlsByPath, previousValues.defaults);

    const previousBaseValues = previous(moved?.baseValues, this.baseValues.get(id), persisted?.baseValues ?? persisted?.values);
    const baseValues = this.reconcileValues(defaultValues, previousBaseValues.state ?? {}, controlsByPath, previousBaseValues.defaults);
    const existingPresets = previous(moved?.presets, this.presets.get(id), persisted?.presets);

    const panel: PanelConfig = { id, name, controls, values, shortcuts: shortcuts ?? {}, kind: options.kind };
    this.panels.set(id, panel);
    this.controlsByPanel.set(panel, controlsByPath);
    this.resetKeysByPanel.set(panel, resetKeys);
    if (conditional) this.setVisibleControls(panel, controls);
    this.snapshots.set(id, { ...values });
    this.baseValues.set(id, baseValues);
    this.defaultValues.set(id, defaultValues);

    if (existingPresets.state) {
      this.presets.set(id, this.reconcilePresets(existingPresets.state, defaultValues, controlsByPath, existingPresets.defaults));
    }
    if (moved || (!this.activePreset.has(id) && persisted?.activePresetId !== undefined)) {
      this.activePreset.set(id, persisted?.activePresetId ?? null);
    }
    if (persisted?.baseName && (moved || !this.baseNames.has(id))) {
      this.baseNames.set(id, persisted.baseName);
    }
    if (!this.gradients.has(id) && persisted?.gradients) {
      this.gradients.set(id, persisted.gradients);
    }

    this.warnShortcutConflicts(id, shortcuts);
    this.persistPanel(id);
    this.notify(id);
    this.notifyGlobal();
  }

  /** Updates a registered panel. An unregistered id stays unregistered: a late
   * update must not bring back a panel nothing is left to release. */
  updatePanel(id: string, name: string, config: DialConfig, shortcuts?: Record<string, ShortcutConfig>, options: DialStorePanelOptions = {}): void {
    const existing = this.panels.get(id);
    if (!existing) return;

    const { controls, controlsByPath, defaultValues, resetKeys, conditional } = this.parseConfig(id, config, shortcuts ?? existing.shortcuts);
    this.configSignatures.set(id, configSignature(config));
    const moved = this.configurePanelRetention(id, name, options) ? this.loadPersistedPanel(id) : null;
    const previousDefaults = this.defaultValues.get(id);
    const nextValues = moved?.values
      ? this.reconcileValues(defaultValues, moved.values, controlsByPath, moved.defaults)
      : this.reconcileValues(defaultValues, existing.values, controlsByPath, previousDefaults);

    const nextPanel: PanelConfig = { id, name, controls, values: nextValues, shortcuts: shortcuts ?? existing.shortcuts, kind: options.kind ?? existing.kind };
    this.panels.set(id, nextPanel);
    this.controlsByPanel.set(nextPanel, controlsByPath);
    this.resetKeysByPanel.set(nextPanel, resetKeys);
    if (conditional) this.setVisibleControls(nextPanel, controls);
    this.snapshots.set(id, { ...nextValues });

    this.baseValues.set(id, moved?.baseValues
      ? this.reconcileValues(defaultValues, moved.baseValues, controlsByPath, moved.defaults)
      : this.reconcileValues(defaultValues, this.baseValues.get(id) ?? {}, controlsByPath, previousDefaults));
    this.defaultValues.set(id, defaultValues);
    this.presets.set(id, moved?.presets
      ? this.reconcilePresets(moved.presets, defaultValues, controlsByPath, moved.defaults)
      : this.reconcilePresets(this.presets.get(id) ?? [], defaultValues, controlsByPath, previousDefaults));
    if (moved) {
      this.activePreset.set(id, moved.activePresetId ?? null);
      if (moved.baseName) this.baseNames.set(id, moved.baseName);
    }

    this.warnShortcutConflicts(id, shortcuts);
    this.persistPanel(id);
    this.notify(id);
    this.notifyGlobal();
  }

  unregisterPanel(id: string): void {
    const nextCount = (this.registrationCounts.get(id) ?? 1) - 1;
    if (nextCount > 0) {
      this.registrationCounts.set(id, nextCount);
      return;
    }

    const panel = this.panels.get(id);
    this.registrationCounts.delete(id);
    this.panels.delete(id);
    this.configSignatures.delete(id);
    // Keep listener sets: subscribed components can outlive the registration
    // (HMR unregister/re-register of the same id) and must keep receiving
    // notifications. Cleanup happens via unsubscribe closures.
    if (this.listeners.get(id)?.size === 0) this.listeners.delete(id);
    if (this.actionListeners.get(id)?.size === 0) this.actionListeners.delete(id);

    if (!this.retainedPanels.has(id)) this.releasePanel(id, panel);
    this.adoptsByName.delete(id);

    this.notifyGlobal();
  }

  /** The state an unretained panel frees on unmount, in one list so release and restore can't drift apart. */
  private releasablePanelState(): Map<string, unknown>[] {
    return [
      this.panelOpenStates, this.snapshots, this.baseValues, this.baseNames,
      this.defaultValues, this.presets, this.activePreset, this.persistConfigs,
      this.panelOrder, this.gradients,
    ];
  }

  /**
   * Takes an unretained panel's state out of the store at once, as a real unmount
   * needs, but only frees it after the current task's synchronous work, so a hot
   * update keeps an id-less panel's tuning. React tears effects down and runs them
   * again with the same id (Fast Refresh, StrictMode), which takes the state back by
   * id. Solid, Svelte and Vue unmount every old instance and then mount new ones with
   * new generated ids, so their adapters pass `adoptByName`: such a registration with
   * no state of its own adopts the first panel released with the same option, name and
   * kind whose controls look like the same declaration (one's paths contain the
   * other's, shared paths keep their control type, and at least one is shared), so an
   * edit that adds or removes a control keeps the rest. Several like-named panels pair
   * up in release order. A different component of the same name (a route swap, an
   * `{#if}`/`{:else}`) declares other controls and starts fresh; React, plain JS and
   * Lit never adopt by name, since their ids survive a hot update or the page reloads.
   * Unmount and remount happen in one synchronous run, and a microtask is the
   * shortest window that spans it: a remount in a later task starts fresh, while one
   * in the same run that adopts (a Svelte `{#key}`, a list item replaced by one with
   * the same controls) carries the state over. A React `key` change gets a new id and
   * starts fresh.
   */
  private releasePanel(id: string, panel: PanelConfig | undefined): void {
    const controls = panel && this.adoptsByName.has(id) ? this.controlsByPanel.get(panel) : undefined;
    const held: ReleasedPanel = {
      name: panel?.name,
      kind: panel?.kind,
      controlTypes: controls && new Map([...controls].filter(([, control]) => control.type !== 'folder').map(([path, control]) => [path, control.type])),
      state: new Map(),
    };
    for (const state of this.releasablePanelState()) {
      if (!state.has(id)) continue;
      held.state.set(state, state.get(id));
      state.delete(id);
    }
    this.releasedPanels.delete(id);
    this.releasedPanels.set(id, held);
    queueMicrotask(() => {
      if (this.releasedPanels.get(id) === held) this.releasedPanels.delete(id);
    });
  }

  private restoreReleasedPanel(id: string, name: string, options: DialStorePanelOptions, controls: Map<string, ControlMeta>): void {
    let releasedId = this.releasedPanels.has(id) ? id : undefined;
    // Only a fresh unretained panel adopts another's state; a retained one keeps its own by id.
    if (!releasedId && options.adoptByName && !options.retainOnUnmount && !options.persist && !this.registrationCounts.has(id) && !this.snapshots.has(id)) {
      for (const [otherId, released] of this.releasedPanels) {
        if (released.name !== name || released.kind !== options.kind || !sameDeclaration(released.controlTypes, controls)) continue;
        releasedId = otherId;
        break;
      }
    }
    const held = releasedId && this.releasedPanels.get(releasedId);
    if (!releasedId || !held) return;
    this.releasedPanels.delete(releasedId);
    for (const [state, value] of held.state) state.set(id, value);
    if (releasedId !== id) callListeners(this.panelMoveListeners, releasedId, id);
  }

  /** A panel's state was adopted under a new id (see `releasePanel`), so what is keyed by its id elsewhere can follow. */
  subscribePanelMoves(listener: (from: string, to: string) => void): () => void {
    this.panelMoveListeners.add(listener);
    return () => { this.panelMoveListeners.delete(listener); };
  }

  /** Undefined delegates the initial state to DialRoot.defaultOpen. */
  getPanelOpen(panelId: string): boolean | undefined {
    return this.panelOpenStates.get(panelId);
  }

  isPanelOpen(panelId: string): boolean {
    return this.panelOpenStates.get(panelId) ?? true;
  }

  togglePanelOpen(panelId: string): void {
    this.setPanelOpen(panelId, !this.isPanelOpen(panelId));
  }

  /** Applies a host component's own default; no-op once the panel has state. */
  initPanelOpen(panelId: string, open: boolean): void {
    if (!this.panels.has(panelId) || this.panelOpenStates.has(panelId)) return;
    this.panelOpenStates.set(panelId, open);
    this.notify(panelId);
  }

  /** Observe open requests so a containing toolkit can reveal its requested panel. */
  subscribePanelOpen(listener: (panelId: string, open: boolean) => void): () => void {
    this.panelOpenListeners.add(listener);
    return () => { this.panelOpenListeners.delete(listener); };
  }

  setPanelOpen(panelId: string, open: boolean): void {
    if (!this.panels.has(panelId)) return;
    if (this.panelOpenStates.get(panelId) !== open) {
      this.panelOpenStates.set(panelId, open);
      this.notify(panelId);
    }
    // Repeated open requests still reveal a collapsed containing toolkit.
    callListeners(this.panelOpenListeners, panelId, open);
  }

  updateValue(panelId: string, path: string, value: DialValue): void {
    this.updateValues(panelId, { [path]: value });
  }

  updateValues(panelId: string, updates: Record<string, DialValue>): void {
    const panel = this.panels.get(panelId);
    if (!panel) return;

    const controls = this.controlsByPanel.get(panel);
    let changed = false;

    for (const [path, value] of Object.entries(updates)) {
      const control = controls?.get(path);
      if (!control || control.type === 'action' || !Object.prototype.hasOwnProperty.call(panel.values, path)) {
        continue;
      }

      const next = coerceControlValue(value, control, panel.values[path]);
      if (next === undefined) {
        warnOnce(`Ignored a value that doesn't fit ${control.type} control "${path}".`);
        continue;
      }
      if (sameDialValue(panel.values[path], next)) continue;

      panel.values[path] = next;
      changed = true;
    }

    if (changed) this.commit(panelId);
  }

  resetValues(panelId: string): void {
    const panel = this.panels.get(panelId);
    const defaults = this.defaultValues.get(panelId);
    if (!panel || !defaults) return;

    this.writeEditsToVersion(panelId);
    panel.values = cloneDialValue(defaults);
    this.baseValues.set(panelId, cloneDialValue(defaults));
    this.activePreset.set(panelId, null);
    this.commit(panelId);
  }

  /**
   * Restore the defaults behind a folder's reset button: every value inside a
   * `_reset` folder, nested folders included, or a spring, transition or
   * background's own value. Saves like any other edit.
   */
  resetFolder(panelId: string, path: string): void {
    const panel = this.panels.get(panelId);
    const keys = panel && this.resetKeysByPanel.get(panel)?.get(path);
    const defaults = this.defaultValues.get(panelId);
    if (!keys || !defaults) return;
    this.updateValues(panelId, Object.fromEntries(keys.map((key) => [key, defaults[key]])));
  }

  /** True when a value that `resetFolder` restores differs from its default, so the reset button shows. */
  isFolderChanged(panelId: string, path: string): boolean {
    const panel = this.panels.get(panelId);
    const keys = panel && this.resetKeysByPanel.get(panel)?.get(path);
    const defaults = this.defaultValues.get(panelId);
    if (!panel || !keys || !defaults) return false;
    return keys.some((key) => !sameValue(panel.values[key], defaults[key]));
  }

  /** @deprecated The mode follows the value. Write the transition to change it. */
  updateSpringMode(_panelId: string, _path: string, _mode: 'simple' | 'advanced'): void {}

  getSpringMode(panelId: string, path: string): 'simple' | 'advanced' {
    const mode = this.getTransitionMode(panelId, path);
    if (mode === 'easing') return 'simple';
    return mode;
  }

  /** @deprecated The mode follows the value. Write the transition to change it. */
  updateTransitionMode(_panelId: string, _path: string, _mode: TransitionMode): void {}

  getTransitionMode(panelId: string, path: string): TransitionMode {
    const value = this.panels.get(panelId)?.values[path];
    return isValidTransition(value) ? transitionModeOf(value) : 'simple';
  }

  getValue(panelId: string, path: string): DialValue | undefined {
    const panel = this.panels.get(panelId);
    return panel?.values[path];
  }

  getValues(panelId: string): Record<string, DialValue> {
    // Return the snapshot for useSyncExternalStore compatibility
    // Use stable EMPTY_VALUES to avoid infinite loop in React 19
    return this.snapshots.get(panelId) ?? EMPTY_VALUES;
  }

  getDefaultValues(panelId: string): Record<string, DialValue> {
    return this.defaultValues.get(panelId) ?? EMPTY_VALUES;
  }

  getPanels(kind?: 'panel' | 'timeline'): PanelConfig[] {
    // Stable reference between global notifications: getSnapshot-style
    // consumers (React useSyncExternalStore, Solid `from`) compare by
    // identity, and a fresh array on every call makes them loop or re-render.
    if (kind === 'panel') return this.standardPanelsSnapshot;
    if (kind === 'timeline') return this.timelinePanelsSnapshot;
    return this.panelsSnapshot;
  }

  getPanel(id: string): PanelConfig | undefined {
    return this.panels.get(id);
  }

  /** Looks up a control by path, including one its visibility rule hides. */
  getControl(panelId: string, path: string): ControlMeta | undefined {
    const panel = this.panels.get(panelId);
    return panel ? this.controlsByPanel.get(panel)?.get(path) : undefined;
  }

  subscribe(panelId: string, listener: Listener): () => void {
    if (!this.listeners.has(panelId)) {
      this.listeners.set(panelId, new Set());
    }
    this.listeners.get(panelId)!.add(listener);

    return () => {
      const listeners = this.listeners.get(panelId);
      listeners?.delete(listener);
      if (listeners?.size === 0 && !this.panels.has(panelId)) {
        this.listeners.delete(panelId);
      }
    };
  }

  subscribeGlobal(listener: Listener): () => void {
    this.globalListeners.add(listener);
    return () => this.globalListeners.delete(listener);
  }

  subscribeActions(panelId: string, listener: ActionListener): () => void {
    if (!this.actionListeners.has(panelId)) {
      this.actionListeners.set(panelId, new Set());
    }
    this.actionListeners.get(panelId)!.add(listener);

    return () => {
      const listeners = this.actionListeners.get(panelId);
      listeners?.delete(listener);
      if (listeners?.size === 0 && !this.panels.has(panelId)) {
        this.actionListeners.delete(panelId);
      }
    };
  }

  triggerAction(panelId: string, path: string): void {
    callListeners(this.actionListeners.get(panelId), path);
  }

  /**
   * Saves the current values as the next numbered version: "V2", "V3"…, or under its own
   * `prefix` ("Sequence 2" in a timeline). Older saves used "Version N"; both count toward the next V.
   */
  saveNewPreset(panelId: string, prefix?: string): string {
    const pattern = prefix ? new RegExp(`^${prefix} (\\d+)$`) : /^(?:V|Version )(\d+)$/;
    const names = [this.getBaseName(panelId), ...this.getPresets(panelId).map(preset => preset.name)];
    const highest = names.reduce((max, name) => {
      const match = pattern.exec(name);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 1);
    return this.savePreset(panelId, prefix ? `${prefix} ${highest + 1}` : `V${highest + 1}`);
  }

  /** Edits made on the selected version go with the new one; the selected version keeps what it held. */
  savePreset(panelId: string, name: string): string {
    const panel = this.panels.get(panelId);
    if (!panel) throw new Error(`Panel ${panelId} not found`);

    const id = `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const preset: Preset = {
      id,
      name: this.uniqueVersionName(panelId, name),
      values: cloneDialValue(panel.values),
    };

    const existing = this.presets.get(panelId) ?? [];
    this.presets.set(panelId, [...existing, preset]);
    this.activePreset.set(panelId, id);
    this.commit(panelId);

    return id;
  }

  loadPreset(panelId: string, presetId: string): void {
    const panel = this.panels.get(panelId);
    if (!panel) return;

    const presets = this.presets.get(panelId) ?? [];
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;

    this.writeEditsToVersion(panelId);
    panel.values = cloneDialValue(preset.values);
    this.activePreset.set(panelId, presetId);
    this.commit(panelId);
  }

  deletePreset(panelId: string, presetId: string): void {
    const presets = this.presets.get(panelId);
    if (!presets) return;
    if (presets.find(p => p.id === presetId)?.locked) return;
    this.presets.set(panelId, presets.filter(p => p.id !== presetId));

    // The visible values always belong to the active version, so losing the
    // active version returns to the base.
    if (this.activePreset.get(panelId) === presetId) {
      this.activePreset.set(panelId, null);
      const panel = this.panels.get(panelId);
      const base = this.baseValues.get(panelId);
      if (panel && base) panel.values = cloneDialValue(base);
    }

    this.commit(panelId);
  }

  /** Rename a saved version. A null presetId renames the base version. */
  renamePreset(panelId: string, presetId: string | null, name: string): void {
    const trimmed = name.trim();
    if (!trimmed || !this.snapshots.has(panelId)) return;
    if (presetId === null) {
      this.baseNames.set(panelId, this.uniqueVersionName(panelId, trimmed, null));
    } else {
      const presets = this.presets.get(panelId) ?? [];
      if (!presets.some(p => p.id === presetId)) return;
      const unique = this.uniqueVersionName(panelId, trimmed, presetId);
      this.presets.set(panelId, presets.map(p => p.id === presetId ? { ...p, name: unique } : p));
    }
    this.commit(panelId);
  }

  /** Where a panel's saved versions persist, if they do. */
  getPresetStorage(panelId: string): { key: string; storage: 'localStorage' | 'sessionStorage' } | null {
    const config = this.persistConfigs.get(panelId);
    return config?.presets ? { key: config.key, storage: config.storage } : null;
  }

  /** Display name of the base version (the values before any saved preset). */
  getBaseName(panelId: string): string {
    return this.baseNames.get(panelId) ?? 'V1';
  }

  setPresetLocked(panelId: string, presetId: string, locked: boolean): void {
    const presets = this.presets.get(panelId) ?? [];
    const preset = presets.find(p => p.id === presetId);
    if (!preset || !!preset.locked === locked) return;
    this.setPresets(panelId, presets.map(p => (p.id === presetId ? { ...p, locked } : p)));
  }

  reorderPresets(panelId: string, presetIds: string[]): void {
    const presets = this.presets.get(panelId) ?? [];
    const rank = new Map(presetIds.map((id, index) => [id, index]));
    // Versions missing from presetIds keep their relative order after the listed ones.
    const ordered = presets
      .map((preset, index) => ({ preset, rank: rank.get(preset.id) ?? presetIds.length + index }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ preset }) => preset);
    if (ordered.every((preset, index) => preset === presets[index])) return;
    this.setPresets(panelId, ordered);
  }

  getPresets(panelId: string): Preset[] {
    return this.presets.get(panelId) ?? [];
  }

  /** Saved gradients belong to the panel, and persist with it when it opts in. */
  saveGradient(panelId: string, gradient: BackgroundGradient): string {
    const id = `gradient-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.gradients.set(panelId, [...this.getSavedGradients(panelId), { id, gradient: cloneGradient(gradient) }]);
    this.persistPanel(panelId);
    this.notify(panelId);
    return id;
  }

  deleteGradient(panelId: string, gradientId: string): void {
    const gradients = this.getSavedGradients(panelId);
    if (!gradients.some(saved => saved.id === gradientId)) return;
    this.gradients.set(panelId, gradients.filter(saved => saved.id !== gradientId));
    this.persistPanel(panelId);
    this.notify(panelId);
  }

  getSavedGradients(panelId: string): SavedGradient[] {
    return this.gradients.get(panelId) ?? [];
  }

  getActivePresetId(panelId: string): string | null {
    return this.activePreset.get(panelId) ?? null;
  }

  clearActivePreset(panelId: string): void {
    const panel = this.panels.get(panelId);
    const base = this.baseValues.get(panelId);
    this.writeEditsToVersion(panelId);
    if (panel && base) panel.values = cloneDialValue(base);
    this.activePreset.set(panelId, null);
    this.commit(panelId);
  }

  /** Whether the visible values differ from what the selected version holds. */
  hasEdits(panelId: string): boolean {
    const panel = this.panels.get(panelId);
    const held = this.selectedVersionValues(panelId);
    return !!panel && !!held && !sameDialValue(panel.values, held);
  }

  /** The values the panel's config declares, as last registered (or as marked by `markApplied`). Read-only. */
  getDefaults(panelId: string): Readonly<Record<string, DialValue>> | undefined {
    return this.defaultValues.get(panelId);
  }

  /** Whether the panel was declared with an `id` option, which then names its call site in source. */
  hasExplicitId(panelId: string): boolean {
    return this.explicitIds.has(panelId);
  }

  /**
   * Values were written into the panel's source. They become its defaults and the
   * selected version's values, so the panel reads as clean for them and the hot
   * update that follows finds every version already reconciled (its previous
   * default is the new one). Other versions keep what they hold, to switch back
   * to and apply again.
   */
  markApplied(panelId: string, written: Record<string, DialValue>): void {
    const panel = this.panels.get(panelId);
    const defaults = this.defaultValues.get(panelId);
    const controls = panel && this.controlsByPanel.get(panel);
    if (!panel || !defaults || !controls) return;
    const applied: Record<string, DialValue> = {};
    for (const [path, value] of Object.entries(written)) {
      if (path in defaults && controls.has(path)) applied[path] = cloneDialValue(value);
    }
    this.defaultValues.set(panelId, { ...defaults, ...applied });
    // New objects, as everywhere else, so anything comparing versions by reference sees the change.
    const activeId = this.activePreset.get(panelId);
    const presets = this.presets.get(panelId);
    if (activeId && presets?.some((preset) => preset.id === activeId)) {
      this.presets.set(panelId, presets.map((preset) => preset.id === activeId
        ? { ...preset, values: { ...preset.values, ...cloneDialValue(applied) } }
        : preset));
    } else if (!activeId) {
      const base = this.baseValues.get(panelId);
      if (base) this.baseValues.set(panelId, { ...base, ...cloneDialValue(applied) });
    }
    this.commit(panelId);
  }

  /** Make the current edits part of the selected version. Leaving a version does this too. */
  keepEdits(panelId: string): void {
    if (this.writeEditsToVersion(panelId)) this.commit(panelId);
  }

  /** `modifier` is whatever is held; only a shortcut declaring exactly it matches. */

  /** Saved curves and springs, shared by every transition control. */
  getTransitionPresets(): TransitionPreset[] {
    return this.transitionPresets;
  }

  /** The built-in curves (Easing) or springs (Time and Physics) for a mode, each with a short description of how it moves. */
  getDefaultTransitionPresets(mode: TransitionMode): TransitionPresetOption[] {
    return defaultTransitionPresets(mode);
  }

  /** Saves a transition for its mode as "Custom N" and returns the new preset's id. */
  saveTransitionPreset(value: TransitionConfig, mode: TransitionMode): string {
    const presets = this.getTransitionPresets();
    const id = `transition-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.setTransitionPresets([...presets, { id, name: nextTransitionPresetName(presets, mode), mode, value: copyTransitionValue(value) }]);
    return id;
  }

  deleteTransitionPreset(id: string): void {
    this.setTransitionPresets(this.getTransitionPresets().filter(preset => preset.id !== id));
  }

  copyTransition(value: TransitionConfig, mode: TransitionMode): void {
    this.copiedTransition = { value: copyTransitionValue(value), mode };
    this.notifyTransitions();
  }

  /** A copy of the copied transition, so applying it never changes what was copied. */
  getCopiedTransition(): CopiedTransition | null {
    return this.copiedTransition && { value: copyTransitionValue(this.copiedTransition.value), mode: this.copiedTransition.mode };
  }

  clearCopiedTransition(): void {
    if (!this.copiedTransition) return;
    this.copiedTransition = null;
    this.notifyTransitions();
  }

  /** Notifies when saved transitions or the copied transition change. */
  subscribeTransitions(listener: Listener): () => void {
    this.transitionListeners.add(listener);
    return () => this.transitionListeners.delete(listener);
  }

  resolveShortcutTarget(key: string, modifier?: string): {
    panelId: string;
    path: string;
    control: ControlMeta;
  } | null {
    for (const panel of this.panels.values()) {
      for (const [path, shortcut] of Object.entries(panel.shortcuts)) {
        if (!shortcut.key) continue; // skip keyless shortcuts
        if (shortcut.key.toLowerCase() !== key.toLowerCase()) continue;
        const scMod = shortcut.modifier ?? undefined;
        if (scMod !== modifier) continue;

        const control = this.controlsByPanel.get(panel)?.get(path);
        if (control && this.isShown(panel, path)) {
          return { panelId: panel.id, path, control };
        }
      }
    }
    return null;
  }

  resolveScrollOnlyTargets(): Array<{
    panelId: string;
    path: string;
    control: ControlMeta;
    shortcut: ShortcutConfig;
  }> {
    const results: Array<{ panelId: string; path: string; control: ControlMeta; shortcut: ShortcutConfig }> = [];
    for (const panel of this.panels.values()) {
      for (const [path, shortcut] of Object.entries(panel.shortcuts)) {
        if ((shortcut.interaction ?? 'scroll') !== 'scroll-only') continue;
        const control = this.controlsByPanel.get(panel)?.get(path);
        if (control && this.isShown(panel, path)) {
          results.push({ panelId: panel.id, path, control, shortcut });
        }
      }
    }
    return results;
  }

  /** What the selected version holds. Edits stay in `panel.values` until the version is left,
   * so saving them as a new version leaves this one as it was. */
  private selectedVersionValues(panelId: string): Record<string, DialValue> | undefined {
    const activeId = this.activePreset.get(panelId);
    return activeId
      ? this.presets.get(panelId)?.find(preset => preset.id === activeId)?.values
      : this.baseValues.get(panelId);
  }

  private writeEditsToVersion(panelId: string): boolean {
    const panel = this.panels.get(panelId);
    const held = this.selectedVersionValues(panelId);
    if (!panel || !held || sameDialValue(panel.values, held)) return false;
    // A locked version keeps its saved values; edits stay on the panel only.
    const activeId = this.activePreset.get(panelId);
    if (activeId && this.presets.get(panelId)?.find(preset => preset.id === activeId)?.locked) return false;
    Object.assign(held, cloneDialValue(panel.values));
    return true;
  }

  /** Publish a change: every mutation of panel, preset, or version state ends here,
   * because subscribers learn about all of them from a new snapshot object. */
  private commit(panelId: string): void {
    const panel = this.panels.get(panelId);
    if (panel) {
      this.snapshots.set(panelId, { ...panel.values });
      // Conditional controls follow the values they watch.
      this.updateVisibility(panel);
    }
    this.persistPanel(panelId);
    this.notify(panelId);
  }

  private uniqueVersionName(panelId: string, name: string, renaming?: string | null): string {
    const taken = new Set(this.getPresets(panelId).filter(preset => preset.id !== renaming).map(preset => preset.name));
    if (renaming !== null) taken.add(this.getBaseName(panelId));
    if (!taken.has(name)) return name;
    let suffix = 2;
    while (taken.has(`${name} ${suffix}`)) suffix++;
    return `${name} ${suffix}`;
  }

  private warnShortcutConflicts(id: string, shortcuts?: Record<string, ShortcutConfig>): void {
    for (const [path, shortcut] of Object.entries(shortcuts ?? {})) {
      if (!shortcut.key) continue;
      for (const panel of this.panels.values()) {
        for (const [otherPath, other] of Object.entries(panel.shortcuts)) {
          if (panel.id === id && otherPath === path) continue;
          if (other.key?.toLowerCase() === shortcut.key.toLowerCase() && other.modifier === shortcut.modifier) {
            warnOnce(`Shortcut "${shortcut.key}" is used by both "${otherPath}" and "${path}"; the first registered wins.`);
          }
        }
      }
    }
  }

  /** Reports whether the panel moved to a different storage slot. Leaving `persist`
   * out of the options keeps the current setting; passing it as undefined or false
   * removes it, which is how a host drops the option. */
  private configurePanelRetention(id: string, name: string, options: DialStorePanelOptions): boolean {
    const previous = this.persistConfigs.get(id);
    if (options.retainOnUnmount) this.retainedPanels.add(id);
    if (options.retainOnUnmount) this.explicitIds.add(id);
    else this.explicitIds.delete(id);

    const persistConfig = this.normalizePersistConfig(id, name, options);
    if (persistConfig) {
      this.persistConfigs.set(id, persistConfig);
      this.retainedPanels.add(id);
      this.listenToOtherTabs();
      if (persistConfig.presets) this.loadTransitionPresets(persistConfig.storage);
    } else if ('persist' in options) {
      this.persistConfigs.delete(id);
    }
    if (options.retainOnUnmount === false && !this.persistConfigs.has(id)) this.retainedPanels.delete(id);

    return Boolean(previous && persistConfig &&
      (previous.key !== persistConfig.key || previous.storage !== persistConfig.storage));
  }

  /** `previousDefaults` are the defaults `previousValues` were reconciled against; without
   * them (a first registration, or data saved before they were stored) every value that
   * fits is kept. */
  private reconcileValues(
    defaultValues: Record<string, DialValue>,
    previousValues: Record<string, DialValue>,
    controlsByPath: Map<string, ControlMeta>,
    previousDefaults?: Record<string, DialValue>
  ): Record<string, DialValue> {
    const nextValues: Record<string, DialValue> = {};

    for (const [path, defaultValue] of Object.entries(defaultValues)) {
      nextValues[path] = cloneDialValue(this.normalizePreservedValue(
        previousValues[path],
        defaultValue,
        controlsByPath.get(path),
        previousDefaults?.[path]
      ));
    }

    return nextValues;
  }

  private setPresets(panelId: string, presets: Preset[]): void {
    this.presets.set(panelId, presets);

    // Force re-render by creating new snapshot reference
    const panel = this.panels.get(panelId);
    if (panel) {
      this.snapshots.set(panelId, { ...panel.values });
    }
    this.persistPanel(panelId);
    this.notify(panelId);
  }

  private reconcilePresets(
    presets: Preset[],
    defaultValues: Record<string, DialValue>,
    controlsByPath: Map<string, ControlMeta>,
    previousDefaults?: Record<string, DialValue>
  ): Preset[] {
    return presets.map((preset) => ({
      ...preset,
      values: this.reconcileValues(defaultValues, preset.values, controlsByPath, previousDefaults),
    }));
  }

  private normalizePersistConfig(id: string, name: string, options: DialStorePanelOptions): PersistConfig | null {
    const { persist } = options;
    if (!persist) return null;
    const settings = typeof persist === 'object' ? persist : {};
    let key = settings.key;
    let legacyKey: string | undefined;
    if (!key) {
      // A generated id changes with the component tree, so it can't name saved data.
      if (options.retainOnUnmount === false) {
        warnOnce(`Panel "${name}" uses persist without an id, so it saves under its name. Pass a stable id to keep two "${name}" panels apart.`);
        key = `dialkit:${name}`;
        if (options.legacyId) legacyKey = `dialkit:${options.legacyId}`;
      } else {
        key = `dialkit:${id}`;
      }
    }
    return {
      key,
      storage: settings.storage ?? 'localStorage',
      presets: settings.presets ?? true,
      legacyKey,
    };
  }

  private loadPersistedPanel(id: string): PersistedPanelState | null {
    const config = this.persistConfigs.get(id);
    if (!config) return null;

    const storage = this.getStorage(config.storage);
    if (!storage) return null;

    try {
      const raw = storage.getItem(config.key) ?? this.moveLegacyData(storage, config);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) return null;
      if (parsed.version !== 1) {
        if (typeof parsed.version === 'number' && parsed.version > 1) {
          this.frozenStorageKeys.add(config.key);
          warnOnce(`"${config.key}" was saved by a newer DialKit, so it is being left alone and changes stay in memory.`);
        }
        return null;
      }
      const values = isRecord(parsed.values) ? parsed.values as Record<string, DialValue> : undefined;
      const presets = config.presets && Array.isArray(parsed.presets)
        ? parsed.presets.filter((preset): preset is Preset =>
          isRecord(preset) && typeof preset.id === 'string' && typeof preset.name === 'string' && isRecord(preset.values))
        : [];
      const gradients = Array.isArray(parsed.gradients)
        ? parsed.gradients.filter((saved): saved is SavedGradient => isRecord(saved) && typeof saved.id === 'string' && isRecord(saved.gradient))
          .map(saved => ({ id: saved.id, gradient: normalizeGradient(saved.gradient) }))
        : undefined;
      return {
        version: 1,
        values,
        baseValues: config.presets && isRecord(parsed.baseValues) ? parsed.baseValues as Record<string, DialValue> : values,
        presets,
        activePresetId: presets.some(preset => preset.id === parsed.activePresetId) ? parsed.activePresetId as string : null,
        baseName: config.presets && typeof parsed.baseName === 'string' ? parsed.baseName : undefined,
        defaults: isRecord(parsed.defaults) ? parsed.defaults as Record<string, DialValue> : undefined,
        gradients,
      };
    } catch {
      return null;
    }
  }

  /** Moves what 2.1 saved under a generated id to the panel's key, so it loads once and can't come back stale later. */
  private moveLegacyData(storage: Storage, config: PersistConfig): string | null {
    const legacyKey = config.legacyKey;
    const raw = legacyKey ? storage.getItem(legacyKey) : null;
    if (!legacyKey || !raw) return null;
    try {
      storage.setItem(config.key, raw);
      const thumbnails = storage.getItem(`${legacyKey}:thumbnails`);
      if (thumbnails) storage.setItem(`${config.key}:thumbnails`, thumbnails);
      storage.removeItem(legacyKey);
      storage.removeItem(`${legacyKey}:thumbnails`);
    } catch {
      // Storage is full: use the old data now and leave it where it is.
    }
    return raw;
  }

  private persistPanel(id: string): void {
    const config = this.persistConfigs.get(id);
    if (!config || this.frozenStorageKeys.has(config.key)) return;

    const storage = this.getStorage(config.storage);
    if (!storage) return;

    const values = this.snapshots.get(id) ?? this.panels.get(id)?.values;
    if (!values) return;

    const state: PersistedPanelState = { version: 1, values, defaults: this.defaultValues.get(id) };
    if (config.presets) {
      state.baseValues = this.baseValues.get(id) ?? values;
      state.presets = this.presets.get(id) ?? [];
      state.activePresetId = this.activePreset.get(id) ?? null;
      const baseName = this.baseNames.get(id);
      if (baseName) state.baseName = baseName;
    }
    const gradients = this.gradients.get(id);
    if (gradients?.length) state.gradients = gradients;

    const text = JSON.stringify(state);
    try {
      storage.setItem(config.key, text);
    } catch {
      // Values matter more than their preview images, which share this quota.
      try {
        storage.removeItem(`${config.key}:thumbnails`);
        storage.setItem(config.key, text);
      } catch {
        warnOnce(`Couldn't save "${config.key}" to ${config.storage}, so recent changes only exist in memory.`);
      }
    }
  }

  private listenToOtherTabs(): void {
    if (this.listeningToOtherTabs) return;
    const target = globalThis as unknown as { window?: { addEventListener?: Window['addEventListener'] } };
    if (typeof target.window?.addEventListener !== 'function') return;
    this.listeningToOtherTabs = true;
    target.window.addEventListener('storage', this.handleStorageEvent);
  }

  /** Another tab saved this panel: show its state rather than overwrite it on our next write. */
  private handleStorageEvent = (event: StorageEvent): void => {
    if (event.newValue === null) return;
    for (const [id, config] of this.persistConfigs) {
      if (event.key !== config.key || event.storageArea !== this.getStorage(config.storage)) continue;
      const persisted = this.loadPersistedPanel(id);
      if (persisted) this.adoptPersisted(id, persisted);
    }
  };

  private adoptPersisted(id: string, persisted: PersistedPanelState): void {
    const panel = this.panels.get(id);
    const defaults = this.defaultValues.get(id);
    const controls = panel && this.controlsByPanel.get(panel);
    if (!panel || !defaults || !controls) {
      // Not mounted: forget the memory copy so the next registration reads storage.
      this.snapshots.delete(id);
      this.baseValues.delete(id);
      this.presets.delete(id);
      this.activePreset.delete(id);
      this.baseNames.delete(id);
      return;
    }
    // Another tab's untouched values follow this tab's own defaults.
    panel.values = this.reconcileValues(defaults, persisted.values ?? {}, controls, persisted.defaults);
    this.baseValues.set(id, this.reconcileValues(defaults, persisted.baseValues ?? {}, controls, persisted.defaults));
    this.presets.set(id, this.reconcilePresets(persisted.presets ?? [], defaults, controls, persisted.defaults));
    this.activePreset.set(id, persisted.activePresetId ?? null);
    if (persisted.baseName) this.baseNames.set(id, persisted.baseName);
    this.snapshots.set(id, { ...panel.values });
    this.notify(id);
  }

  private getStorage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
    if (typeof globalThis === 'undefined' || !('window' in globalThis)) {
      return null;
    }

    try {
      return kind === 'sessionStorage'
        ? globalThis.window?.sessionStorage ?? null
        : globalThis.window?.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private setTransitionPresets(presets: TransitionPreset[]): void {
    this.transitionPresets = presets;
    this.transitionStorageKinds().forEach(kind => this.persistTransitionPresets(kind));
    this.notifyTransitions();
  }

  /** Saved transitions follow panel persistence: they are stored wherever a panel persists its presets. */
  private transitionStorageKinds(): Set<PersistConfig['storage']> {
    const kinds = new Set<PersistConfig['storage']>();
    this.persistConfigs.forEach(config => { if (config.presets) kinds.add(config.storage); });
    return kinds;
  }

  /** Merges the transitions saved in a storage the first time a persisted panel uses it. */
  private loadTransitionPresets(kind: PersistConfig['storage']): void {
    if (this.transitionStorageLoaded.has(kind)) return;
    const storage = this.getStorage(kind);
    if (!storage) return;
    this.transitionStorageLoaded.add(kind);

    let stored: TransitionPreset[] = [];
    try {
      const parsed: unknown = JSON.parse(storage.getItem(TRANSITION_PRESETS_KEY) ?? 'null');
      if (isRecord(parsed) && parsed.version === 1 && Array.isArray(parsed.presets)) {
        stored = parsed.presets.filter(isStoredTransitionPreset);
      }
    } catch {
      // Malformed storage starts from the transitions already in memory.
    }

    const known = new Set(this.transitionPresets.map(preset => preset.id));
    const added: TransitionPreset[] = [];
    let renamed = false;
    stored.forEach(preset => {
      if (known.has(preset.id)) return;
      known.add(preset.id);
      // A name already used for the mode, such as a second "Custom 1", is numbered after the others.
      const presets = [...added, ...this.transitionPresets];
      const taken = presets.some(other => other.mode === preset.mode && other.name === preset.name);
      added.push(taken ? { ...preset, name: nextTransitionPresetName(presets, preset.mode) } : preset);
      renamed ||= taken;
    });
    if (added.length) {
      this.transitionPresets = [...added, ...this.transitionPresets];
      this.notifyTransitions();
    }
    // Transitions saved before this panel registered, and renamed ones, are kept in its storage too.
    if (renamed || added.length < this.transitionPresets.length) this.persistTransitionPresets(kind);
  }

  private persistTransitionPresets(kind: PersistConfig['storage']): void {
    try {
      this.getStorage(kind)?.setItem(TRANSITION_PRESETS_KEY, JSON.stringify({ version: 1, presets: this.transitionPresets }));
    } catch {
      // Ignore storage quota/security errors; saved transitions still work in-memory.
    }
  }

  private notifyTransitions(): void {
    this.transitionListeners.forEach(fn => fn());
  }

  /** Keeps the full tree aside and shows the controls whose rules hold. */
  private setVisibleControls(panel: PanelConfig, controls: ControlMeta[]): void {
    this.allControls.set(panel, controls);
    panel.controls = filterVisibleControls(controls, panel.values);
  }

  /** Re-applies visibility rules after a write. `getPanels()` snapshots are cached, so a changed tree refreshes them too. */
  private updateVisibility(panel: PanelConfig): void {
    const all = this.allControls.get(panel);
    if (!all) return;
    const controls = filterVisibleControls(all, panel.values);
    if (sameControlPaths(controls, panel.controls)) return;
    panel.controls = controls;
    this.notifyGlobal();
  }

  /** Hidden controls ignore shortcuts. */
  private isShown(panel: PanelConfig, path: string): boolean {
    return !this.allControls.has(panel) || hasControlPath(panel.controls, path);
  }

  private notify(panelId: string): void {
    callListeners(this.listeners.get(panelId));
  }

  private notifyGlobal(): void {
    const order = (panel: PanelConfig) => this.panelOrder.get(panel.id) ?? Infinity;
    this.panelsSnapshot = Array.from(this.panels.values()).sort((a, b) => order(a) - order(b));
    this.standardPanelsSnapshot = this.panelsSnapshot.filter((panel) => panel.kind !== 'timeline');
    this.timelinePanelsSnapshot = this.panelsSnapshot.filter((panel) => panel.kind === 'timeline');
    callListeners(this.globalListeners);
  }

  /** Compile controls, defaults, and the lookup index in one walk. */
  private parseConfig(panelId: string, config: DialConfig, shortcuts?: Record<string, ShortcutConfig>) {
    const defaultValues: Record<string, DialValue> = {};
    const controlsByPath = new Map<string, ControlMeta>();
    const rules: [string, VisibleWhen][] = [];
    const visit = (config: DialConfig, prefix: string): ControlMeta[] => {
      const controls: ControlMeta[] = [];
      const hints = config._hints as Record<string, unknown> | undefined;

      for (const [key, rawValue] of Object.entries(config)) {
        if (isFolderMetaKey(key)) continue;
        const value = unwrapVisibility(rawValue);
        if (key.includes('.')) {
          warnOnce(`Key "${key}" contains ".", which also separates nested paths, so it can collide with a nested key.`);
        }
        const path = prefix ? `${prefix}.${key}` : key;
        const label = formatLabel(key);
        const shortcut = shortcuts?.[path];
        let control: ControlMeta | undefined;

        if (isSliderTuple(value) || typeof value === 'number') {
          // Range tuple [default, min, max, step?], or a single number with an inferred range
          const { min, max, step } = sliderRange(value, (problem) => warnOnce(`Slider "${path}" ${problem}.`));
          control = { type: 'slider', path, label, min, max, step, unit: Array.isArray(value) ? value[4] : undefined, shortcut };
        } else if (Array.isArray(value)) {
          warnOnce(`"${path}" is an array but not a [default, min, max, step?, unit?] tuple, so it was skipped.`);
          continue;
        } else if (typeof value === 'boolean') {
          control = { type: 'toggle', path, label, shortcut };
        } else if (isSpringConfigValue(value) || isEasingConfigValue(value)) {
          control = { type: 'transition', path, label, reset: true };
        } else if (isActionConfigValue(value)) {
          control = { type: 'action', path, label: value.label || label };
        } else if (isSelectConfigValue(value)) {
          control = { type: 'select', path, label, options: value.options, display: value.display, hideLabel: value.hideLabel };
        } else if (isColorConfigValue(value)) {
          control = { type: 'color', path, label };
        } else if (isImageConfigValue(value)) {
          control = { type: 'image', path, label, options: value.options };
        } else if (isTextConfigValue(value)) {
          control = { type: 'text', path, label, placeholder: value.placeholder };
        } else if (isPadConfigValue(value)) {
          control = { type: 'pad', path, label, pad: value };
        } else if (isAnchorConfigValue(value)) {
          control = { type: 'anchor', path, label, anchor: value };
        } else if (isBackgroundConfigValue(value)) {
          control = { type: 'background', path, label, background: value, reset: true };
        } else if (typeof value === 'string') {
          // Auto-detect: hex color vs text
          if (parseColor(value) && value !== 'transparent') {
            control = { type: 'color', path, label };
          } else {
            control = { type: 'text', path, label };
          }
        } else if (typeof value === 'object' && value !== null) {
          // Nested object becomes a folder
          const folderConfig = value as DialConfig;
          const defaultOpen = '_collapsed' in folderConfig ? !(folderConfig._collapsed as boolean) : true;
          const children = visit(folderConfig, path);
          control = {
            type: 'folder',
            path,
            label,
            defaultOpen,
            reset: folderConfig._reset === true,
            children,
          };
          if (folderConfig._fields === true) {
            if (canShowFields(children)) {
              control.fields = true;
            } else {
              console.warn(`[dialkit] "${path}" sets _fields but needs two to four numbers and at most one boolean; showing it as a folder.`);
            }
          }
        }
        if (!control) continue;
        const fields = CONTROL_FIELDS[control.type];
        if (fields && typeof value === 'object' && value !== null) {
          const ignored = Object.keys(value).filter((field) => field !== 'type' && !fields.includes(field));
          if (ignored.length) {
            warnOnce(`"${path}" has type "${control.type}", so it is a control and ${ignored.join(', ')} ignored. Rename its "type" key if it should be a folder.`);
          }
        }
        if (isVisibilityWrapper(rawValue)) {
          control.visibleWhen = rawValue.visibleWhen;
          rules.push([path, rawValue.visibleWhen]);
        }
        const hint = hints?.[key];
        if (typeof hint === 'string' && hint) control.hint = hint;
        controls.push(control);
        controlsByPath.set(path, control);
        if (control.type === 'folder') continue;
        defaultValues[path] = cloneDialValue(configDefaultValue(value));
      }

      return controls;
    };
    const controls = visit(config, '');
    // The values each reset button restores: everything inside a `_reset`
    // folder, nested folders included, or a control's own value. 
    const resetKeys = new Map<string, string[]>();
    for (const control of controlsByPath.values()) {
      if (!control.reset) continue;
      const prefix = `${control.path}.`;
      resetKeys.set(control.path, Object.keys(defaultValues).filter((key) => key === control.path || key.startsWith(prefix)));
    }
    // Checked once per registration rather than on every write.
    for (const [path, rule] of rules) {
      if (!(rule.field in defaultValues)) {
        console.warn(`[dialkit] "${path}" in panel "${panelId}" depends on "${rule.field}", which is not a control in that panel.`);
      }
    }
    return { controls, defaultValues, controlsByPath, resetKeys, conditional: rules.length > 0 };
  }

  private normalizePreservedValue(
    existingValue: DialValue | undefined,
    defaultValue: DialValue,
    control: ControlMeta | undefined,
    previousDefault?: DialValue
  ): DialValue {
    // An authored default is honored as written, even when it is off the step grid.
    // A value still at the previous default was never tuned, so it follows the new one.
    if (
      existingValue === undefined || !control || sameDialValue(existingValue, defaultValue) ||
      (previousDefault !== undefined && sameDialValue(existingValue, previousDefault))
    ) {
      return defaultValue;
    }
    return coerceControlValue(existingValue, control, defaultValue) ?? defaultValue;
  }
}

/** Whether a released panel's controls and a newcomer's look like one declaration before and after an edit. */
function sameDeclaration(released: Map<string, ControlMeta['type']> | undefined, controls: Map<string, ControlMeta>): boolean {
  if (!released) return false;
  const paths = [...controls].filter(([, control]) => control.type !== 'folder').map(([path]) => path);
  const shared = paths.filter((path) => released.has(path));
  if (!shared.length || shared.some((path) => released.get(path) !== controls.get(path)?.type)) return false;
  return shared.length === paths.length || shared.length === released.size;
}

function configSignature(config: DialConfig): string {
  try {
    return JSON.stringify(config);
  } catch {
    return '';
  }
}

function isVisible(rule: VisibleWhen | undefined, values: Record<string, DialValue>): boolean {
  if (!rule) return true;
  const value = values[rule.field];
  const matches = (targets: VisibleWhenValue | VisibleWhenValue[]) =>
    (Array.isArray(targets) ? targets : [targets]).some(target => target === value);
  return rule.is !== undefined ? matches(rule.is) : !matches(rule.not);
}

/** Drops controls whose rule fails, and folders left with nothing to show. */
function filterVisibleControls(controls: ControlMeta[], values: Record<string, DialValue>): ControlMeta[] {
  const visible: ControlMeta[] = [];
  for (const control of controls) {
    if (!isVisible(control.visibleWhen, values)) continue;
    const children = control.type === 'folder' ? control.children ?? [] : [];
    if (children.length === 0) {
      visible.push(control);
      continue;
    }
    const shown = filterVisibleControls(children, values);
    if (shown.length === 0) continue;
    const unchanged = shown.length === children.length && shown.every((child, index) => child === children[index]);
    visible.push(unchanged ? control : { ...control, children: shown });
  }
  return visible;
}

function hasControlPath(controls: ControlMeta[], path: string): boolean {
  return controls.some(control => control.path === path || hasControlPath(control.children ?? [], path));
}

function sameControlPaths(a: ControlMeta[], b: ControlMeta[]): boolean {
  return a.length === b.length && a.every((control, index) =>
    control.path === b[index].path && sameControlPaths(control.children ?? [], b[index].children ?? []));
}

// Singleton instance
export const DialStore = /* @__PURE__ */ pageSingleton('DialStore', () => new DialStoreClass());
