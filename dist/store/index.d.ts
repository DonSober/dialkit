/** The same [default, min, max, step?] notation used by sliders. */
type DialPadAxis = [number, number, number, number?];
type DialPadValue = {
    x: number;
    y: number;
};
type DialPadConfig = {
    type: 'pad';
    /** Defaults to [0, -1, 1, 0.01]. */
    x?: DialPadAxis;
    /** Positive Y points upward. Defaults to [0, -1, 1, 0.01]. */
    y?: DialPadAxis;
    labels?: {
        x?: string;
        y?: string;
    };
    /** Hides the label box; the fields fill the row, and the label still names the pad. */
    hideLabel?: boolean;
    /** Drag an axis label left or right to change its value. */
    dragLabels?: boolean;
};

type AnchorValue = {
    x: 'left' | 'center' | 'right';
    y: 'top' | 'center' | 'bottom';
};
type AnchorConfig = {
    type: 'anchor';
    /** Omitted axes default to 'center'. */
    default?: Partial<AnchorValue>;
};

/** A named value a transition control can apply in one mode. */
interface TransitionPresetOption {
    name: string;
    /** A short description of how it moves; saved presets have none. */
    description?: string;
    value: TransitionConfig;
}

type BackgroundMode = 'solid' | 'gradient' | 'media';
type GradientShape = 'linear' | 'radial' | 'angular' | 'diamond';
type GradientStop = {
    /** Position along the gradient, 0–100. */
    at: number;
    /** Any CSS color the color control accepts, opacity included. */
    color: string;
};
/** A point as a fraction of the box: x 0 is the left edge, y 0 the top edge. */
type GradientPoint = {
    x: number;
    y: number;
};
/**
 * A linear gradient runs from `start` to `end`. The other shapes are centred
 * on `start`; `end` sets the main radius and its direction, and `width` the
 * radius across it.
 */
type GradientHandles = {
    start: GradientPoint;
    end: GradientPoint;
    width: GradientPoint;
};
type BackgroundGradient = {
    shape: GradientShape;
    handles: GradientHandles;
    /** 2–8 stops, sorted by position. */
    stops: GradientStop[];
};
type BackgroundMedia = {
    /** Any URL the browser can show, including data URLs. */
    src: string;
    kind: 'image' | 'video';
};
type BackgroundMediaFit = 'fill' | 'fit' | 'stretch' | 'tile';
type BackgroundMediaRatio = '16:9' | '4:3' | '1:1' | '4:5' | '3:4' | '9:16' | 'source';
type BackgroundMediaDisplay = {
    /** Fill covers the box, Fit shows all of the media, Stretch ignores its shape, Tile repeats it. */
    fit: BackgroundMediaFit;
    /** The shape the media is cropped to; 'source' keeps its own. */
    ratio: BackgroundMediaRatio;
    /** 1–3. */
    zoom: number;
    /** One tile's height as a share of the box's height, 0.05–1. */
    tileSize: number;
    /** The part of the media that stays in view when it is cropped. */
    position: {
        x: 'left' | 'center' | 'right';
        y: 'top' | 'center' | 'bottom';
    };
};
type BackgroundValue = {
    mode: BackgroundMode;
    color: string;
    gradient: BackgroundGradient;
    media: BackgroundMedia | null;
    /** Kept when the media is replaced or removed. */
    mediaDisplay: BackgroundMediaDisplay;
};
/** A value with any field left out; missing fields keep their current value or the default. */
type BackgroundValueUpdate = {
    mode?: BackgroundMode;
    color?: string;
    gradient?: Partial<BackgroundGradient>;
    media?: BackgroundMedia | null;
    mediaDisplay?: Partial<BackgroundMediaDisplay>;
};
type BackgroundConfig = {
    type: 'background';
    default?: BackgroundValueUpdate;
    /** Stores a dropped or picked file and returns its URL. Without it, files up to 10 MB are read as data URLs. */
    upload?: (file: File) => Promise<string>;
};
type SavedGradient = {
    id: string;
    gradient: BackgroundGradient;
};

type SpringConfig = {
    type: 'spring';
    stiffness?: number;
    damping?: number;
    mass?: number;
    visualDuration?: number;
    bounce?: number;
};
type EasingConfig = {
    type: 'easing';
    duration: number;
    ease: [number, number, number, number];
};
type TransitionConfig = SpringConfig | EasingConfig;
type ActionConfig = {
    type: 'action';
    label?: string;
};
/** `icon` is SVG path data in a 24 × 24 box. Segmented controls show it in place of the label. */
type SelectOption = string | {
    value: string;
    label: string;
    icon?: string | string[];
};
type SelectConfig = {
    type: 'select';
    options: SelectOption[];
    default?: string;
    /** `'segmented'` shows every option in one row instead of a dropdown. */
    display?: 'dropdown' | 'segmented';
    /** Segmented only: the options fill the row, and the label becomes the group's accessible name. */
    hideLabel?: boolean;
};
type ColorConfig = {
    type: 'color';
    default?: string;
};
type ImageOption = string | {
    value: string;
    label: string;
};
type ImageConfig = {
    type: 'image';
    /** Image URLs, optionally paired with display labels. */
    options?: ImageOption[];
    /** Defaults to the first option, or an empty string for upload-only controls. */
    default?: string;
};
type TextConfig = {
    type: 'text';
    default?: string;
    placeholder?: string;
};
type DialValue = number | boolean | string | SpringConfig | EasingConfig | ActionConfig | SelectConfig | ColorConfig | ImageConfig | TextConfig | DialPadConfig | DialPadValue | BackgroundConfig | BackgroundValue | AnchorConfig | AnchorValue;
type DialConfig = {
    [key: string]: DialValue | [number, number, number, number?, string?] | DialConfig | ControlWithVisibility;
};
type VisibleWhenValue = string | number | boolean;
/** Shows a control only while another control in the same panel has (`is`) or lacks (`not`) one of the given values. */
type VisibleWhen = {
    /** Path of the watched control, dot-separated inside folders (`'style.outline'`). */
    field: string;
} & ({
    is: VisibleWhenValue | VisibleWhenValue[];
    not?: never;
} | {
    not: VisibleWhenValue | VisibleWhenValue[];
    is?: never;
});
type ControlWithVisibility<T = DialValue | [number, number, number, number?, string?] | DialConfig> = {
    value: T;
    visibleWhen: VisibleWhen;
};
/** Shows `control` (any control or folder) only while `rule` holds. Hidden controls keep their values. */
declare function withVisibility<T extends DialValue | [number, number, number, number?, string?] | DialConfig>(control: T, rule: VisibleWhen): ControlWithVisibility<T>;
/** The control inside a {@link withVisibility} wrapper; any other value as is. */
declare function unwrapVisibility(value: DialConfig[string]): DialConfig[string];
type ResolvedValues<T extends DialConfig> = {
    [K in keyof T as K extends '_collapsed' | '_fields' | '_reset' | '_hints' ? never : K]: T[K] extends ControlWithVisibility<infer U extends DialConfig[string]> ? ResolvedValues<{
        value: U;
    }>['value'] : T[K] extends [number, number, number, number?, string?] ? number : T[K] extends SpringConfig ? TransitionConfig : T[K] extends EasingConfig ? TransitionConfig : T[K] extends SelectConfig ? string : T[K] extends ColorConfig | ImageConfig ? string : T[K] extends TextConfig ? string : T[K] extends DialPadConfig ? DialPadValue : T[K] extends BackgroundConfig ? BackgroundValue : T[K] extends AnchorConfig ? AnchorValue : T[K] extends DialConfig ? ResolvedValues<T[K]> : T[K];
};
type DialKitValueUpdates<T extends DialConfig> = {
    [K in keyof T as K extends '_collapsed' | '_fields' | '_reset' | '_hints' ? never : K]?: T[K] extends ControlWithVisibility<infer U extends DialConfig[string]> ? DialKitValueUpdates<{
        value: U;
    }>['value'] : T[K] extends [number, number, number, number?, string?] ? number : T[K] extends SpringConfig | EasingConfig ? TransitionConfig : T[K] extends ActionConfig ? never : T[K] extends SelectConfig | ColorConfig | ImageConfig | TextConfig ? string : T[K] extends DialPadConfig ? DialPadValue : T[K] extends BackgroundConfig ? BackgroundValueUpdate : T[K] extends AnchorConfig ? AnchorValue : T[K] extends DialConfig ? DialKitValueUpdates<T[K]> : T[K];
};
type ShortcutMode = 'fine' | 'normal' | 'coarse';
type ShortcutInteraction = 'scroll' | 'drag' | 'move' | 'scroll-only';
type ShortcutConfig = {
    key?: string;
    modifier?: 'alt' | 'shift' | 'meta';
    mode?: ShortcutMode;
    interaction?: ShortcutInteraction;
};
type ControlMeta = {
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
type PanelConfig = {
    id: string;
    name: string;
    controls: ControlMeta[];
    values: Record<string, DialValue>;
    shortcuts: Record<string, ShortcutConfig>;
    kind?: 'timeline';
};
type Listener = () => void;
type ActionListener = (action: string) => void;
type Preset = {
    id: string;
    name: string;
    values: Record<string, DialValue>;
    locked?: boolean;
};
type TransitionMode = 'easing' | 'simple' | 'advanced';
/** A curve or spring the user saved, shared by every transition control. */
type TransitionPreset = {
    id: string;
    name: string;
    mode: TransitionMode;
    value: TransitionConfig;
};
/** The transition a transition control copied, with the mode it was in. */
type CopiedTransition = {
    value: TransitionConfig;
    mode: TransitionMode;
};
type DialKitPersistOptions = boolean | {
    key?: string;
    storage?: 'localStorage' | 'sessionStorage';
    presets?: boolean;
};
type DialStorePanelOptions = {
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
declare function resolveDialValues<T extends DialConfig>(config: T, flatValues: Record<string, DialValue>): ResolvedValues<T>;
declare function flattenDialValueUpdates<T extends DialConfig>(config: T, updates: DialKitValueUpdates<T>): Record<string, DialValue>;
/** Folder metadata such as `_collapsed` configures the folder and is not a value. */
declare function isFolderMetaKey(key: string): boolean;
declare function isLeafConfigValue(value: unknown): boolean;
/** Stored values are plain data: numbers, strings, and small objects and arrays. */
declare function cloneDialValue<T>(value: T): T;
declare function sameDialValue(previous: unknown, next: unknown): boolean;
declare function isSpringConfigValue(value: unknown): value is SpringConfig;
declare function isEasingConfigValue(value: unknown): value is EasingConfig;
/** Motion's fallbacks, so editors and scrubbing show what a partial spring really plays. */
declare const SPRING_DEFAULTS: {
    readonly stiffness: 100;
    readonly damping: 10;
    readonly mass: 1;
    readonly visualDuration: 0.3;
    readonly bounce: 0.3;
};
declare function isPhysicsSpring(transition: TransitionConfig): boolean;
/** The editor mode describes the value, so it is always read from the value. */
declare function transitionModeOf(transition: TransitionConfig): TransitionMode;
declare function isHexColor(value: string): boolean;
/** camelCase → Title Case, the label rule used everywhere a key becomes UI text. */
declare function formatLabel(key: string): string;
/** Default slider step for a numeric range. */
declare function inferStep(min: number, max: number): number;
declare class DialStoreClass {
    private panelOpenListeners;
    private panelOpenStates;
    private panels;
    private controlsByPanel;
    private resetKeysByPanel;
    private allControls;
    private panelsSnapshot;
    private standardPanelsSnapshot;
    private timelinePanelsSnapshot;
    private listeners;
    private globalListeners;
    private snapshots;
    private actionListeners;
    private presets;
    private activePreset;
    private gradients;
    private baseValues;
    private baseNames;
    private defaultValues;
    private registrationCounts;
    private retainedPanels;
    /** Panels declared with an `id` option. Every adapter retains exactly those, but `persist` retains others too. */
    private explicitIds;
    private persistConfigs;
    private configSignatures;
    /** Storage keys holding data from a newer DialKit, which this one must not overwrite. */
    private frozenStorageKeys;
    private listeningToOtherTabs;
    /** State of panels unregistered in the current task, in release order, held out of
     * sight until a re-registration takes it back or the microtask drops it. */
    private releasedPanels;
    /** Unretained panels registered with `adoptByName`. */
    private adoptsByName;
    /** Where each panel sits in `getPanels`, so one that re-registers or is adopted keeps its place. */
    private panelOrder;
    private nextPanelOrder;
    private panelMoveListeners;
    private transitionPresets;
    private transitionStorageLoaded;
    private copiedTransition;
    private transitionListeners;
    registerPanel(id: string, name: string, config: DialConfig, shortcuts?: Record<string, ShortcutConfig>, options?: DialStorePanelOptions): void;
    /** Updates a registered panel. An unregistered id stays unregistered: a late
     * update must not bring back a panel nothing is left to release. */
    updatePanel(id: string, name: string, config: DialConfig, shortcuts?: Record<string, ShortcutConfig>, options?: DialStorePanelOptions): void;
    unregisterPanel(id: string): void;
    /** The state an unretained panel frees on unmount, in one list so release and restore can't drift apart. */
    private releasablePanelState;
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
    private releasePanel;
    private restoreReleasedPanel;
    /** A panel's state was adopted under a new id (see `releasePanel`), so what is keyed by its id elsewhere can follow. */
    subscribePanelMoves(listener: (from: string, to: string) => void): () => void;
    /** Undefined delegates the initial state to DialRoot.defaultOpen. */
    getPanelOpen(panelId: string): boolean | undefined;
    isPanelOpen(panelId: string): boolean;
    togglePanelOpen(panelId: string): void;
    /** Applies a host component's own default; no-op once the panel has state. */
    initPanelOpen(panelId: string, open: boolean): void;
    /** Observe open requests so a containing toolkit can reveal its requested panel. */
    subscribePanelOpen(listener: (panelId: string, open: boolean) => void): () => void;
    setPanelOpen(panelId: string, open: boolean): void;
    updateValue(panelId: string, path: string, value: DialValue): void;
    updateValues(panelId: string, updates: Record<string, DialValue>): void;
    resetValues(panelId: string): void;
    /**
     * Restore the defaults behind a folder's reset button: every value inside a
     * `_reset` folder, nested folders included, or a spring, transition or
     * background's own value. Saves like any other edit.
     */
    resetFolder(panelId: string, path: string): void;
    /** True when a value that `resetFolder` restores differs from its default, so the reset button shows. */
    isFolderChanged(panelId: string, path: string): boolean;
    /** @deprecated The mode follows the value. Write the transition to change it. */
    updateSpringMode(_panelId: string, _path: string, _mode: 'simple' | 'advanced'): void;
    getSpringMode(panelId: string, path: string): 'simple' | 'advanced';
    /** @deprecated The mode follows the value. Write the transition to change it. */
    updateTransitionMode(_panelId: string, _path: string, _mode: TransitionMode): void;
    getTransitionMode(panelId: string, path: string): TransitionMode;
    getValue(panelId: string, path: string): DialValue | undefined;
    getValues(panelId: string): Record<string, DialValue>;
    getDefaultValues(panelId: string): Record<string, DialValue>;
    getPanels(kind?: 'panel' | 'timeline'): PanelConfig[];
    getPanel(id: string): PanelConfig | undefined;
    /** Looks up a control by path, including one its visibility rule hides. */
    getControl(panelId: string, path: string): ControlMeta | undefined;
    subscribe(panelId: string, listener: Listener): () => void;
    subscribeGlobal(listener: Listener): () => void;
    subscribeActions(panelId: string, listener: ActionListener): () => void;
    triggerAction(panelId: string, path: string): void;
    /**
     * Saves the current values as the next numbered version: "V2", "V3"…, or under its own
     * `prefix` ("Sequence 2" in a timeline). Older saves used "Version N"; both count toward the next V.
     */
    saveNewPreset(panelId: string, prefix?: string): string;
    /** Edits made on the selected version go with the new one; the selected version keeps what it held. */
    savePreset(panelId: string, name: string): string;
    loadPreset(panelId: string, presetId: string): void;
    deletePreset(panelId: string, presetId: string): void;
    /** Rename a saved version. A null presetId renames the base version. */
    renamePreset(panelId: string, presetId: string | null, name: string): void;
    /** Where a panel's saved versions persist, if they do. */
    getPresetStorage(panelId: string): {
        key: string;
        storage: 'localStorage' | 'sessionStorage';
    } | null;
    /** Display name of the base version (the values before any saved preset). */
    getBaseName(panelId: string): string;
    setPresetLocked(panelId: string, presetId: string, locked: boolean): void;
    reorderPresets(panelId: string, presetIds: string[]): void;
    getPresets(panelId: string): Preset[];
    /** Saved gradients belong to the panel, and persist with it when it opts in. */
    saveGradient(panelId: string, gradient: BackgroundGradient): string;
    deleteGradient(panelId: string, gradientId: string): void;
    getSavedGradients(panelId: string): SavedGradient[];
    getActivePresetId(panelId: string): string | null;
    clearActivePreset(panelId: string): void;
    /** Whether the visible values differ from what the selected version holds. */
    hasEdits(panelId: string): boolean;
    /** The values the panel's config declares, as last registered (or as marked by `markApplied`). Read-only. */
    getDefaults(panelId: string): Readonly<Record<string, DialValue>> | undefined;
    /** Whether the panel was declared with an `id` option, which then names its call site in source. */
    hasExplicitId(panelId: string): boolean;
    /**
     * Values were written into the panel's source. They become its defaults and the
     * selected version's values, so the panel reads as clean for them and the hot
     * update that follows finds every version already reconciled (its previous
     * default is the new one). Other versions keep what they hold, to switch back
     * to and apply again.
     */
    markApplied(panelId: string, written: Record<string, DialValue>): void;
    /** Make the current edits part of the selected version. Leaving a version does this too. */
    keepEdits(panelId: string): void;
    /** `modifier` is whatever is held; only a shortcut declaring exactly it matches. */
    /** Saved curves and springs, shared by every transition control. */
    getTransitionPresets(): TransitionPreset[];
    /** The built-in curves (Easing) or springs (Time and Physics) for a mode, each with a short description of how it moves. */
    getDefaultTransitionPresets(mode: TransitionMode): TransitionPresetOption[];
    /** Saves a transition for its mode as "Custom N" and returns the new preset's id. */
    saveTransitionPreset(value: TransitionConfig, mode: TransitionMode): string;
    deleteTransitionPreset(id: string): void;
    copyTransition(value: TransitionConfig, mode: TransitionMode): void;
    /** A copy of the copied transition, so applying it never changes what was copied. */
    getCopiedTransition(): CopiedTransition | null;
    clearCopiedTransition(): void;
    /** Notifies when saved transitions or the copied transition change. */
    subscribeTransitions(listener: Listener): () => void;
    resolveShortcutTarget(key: string, modifier?: string): {
        panelId: string;
        path: string;
        control: ControlMeta;
    } | null;
    resolveScrollOnlyTargets(): Array<{
        panelId: string;
        path: string;
        control: ControlMeta;
        shortcut: ShortcutConfig;
    }>;
    /** What the selected version holds. Edits stay in `panel.values` until the version is left,
     * so saving them as a new version leaves this one as it was. */
    private selectedVersionValues;
    private writeEditsToVersion;
    /** Publish a change: every mutation of panel, preset, or version state ends here,
     * because subscribers learn about all of them from a new snapshot object. */
    private commit;
    private uniqueVersionName;
    private warnShortcutConflicts;
    /** Reports whether the panel moved to a different storage slot. Leaving `persist`
     * out of the options keeps the current setting; passing it as undefined or false
     * removes it, which is how a host drops the option. */
    private configurePanelRetention;
    /** `previousDefaults` are the defaults `previousValues` were reconciled against; without
     * them (a first registration, or data saved before they were stored) every value that
     * fits is kept. */
    private reconcileValues;
    private setPresets;
    private reconcilePresets;
    private normalizePersistConfig;
    private loadPersistedPanel;
    /** Moves what 2.1 saved under a generated id to the panel's key, so it loads once and can't come back stale later. */
    private moveLegacyData;
    private persistPanel;
    private listenToOtherTabs;
    /** Another tab saved this panel: show its state rather than overwrite it on our next write. */
    private handleStorageEvent;
    private adoptPersisted;
    private getStorage;
    private setTransitionPresets;
    /** Saved transitions follow panel persistence: they are stored wherever a panel persists its presets. */
    private transitionStorageKinds;
    /** Merges the transitions saved in a storage the first time a persisted panel uses it. */
    private loadTransitionPresets;
    private persistTransitionPresets;
    private notifyTransitions;
    /** Keeps the full tree aside and shows the controls whose rules hold. */
    private setVisibleControls;
    /** Re-applies visibility rules after a write. `getPanels()` snapshots are cached, so a changed tree refreshes them too. */
    private updateVisibility;
    /** Hidden controls ignore shortcuts. */
    private isShown;
    private notify;
    private notifyGlobal;
    /** Compile controls, defaults, and the lookup index in one walk. */
    private parseConfig;
    private normalizePreservedValue;
}
declare const DialStore: DialStoreClass;

export { type ActionConfig, type AnchorConfig, type AnchorValue, type BackgroundConfig, type BackgroundGradient, type BackgroundMedia, type BackgroundMediaDisplay, type BackgroundMediaFit, type BackgroundMediaRatio, type BackgroundMode, type BackgroundValue, type BackgroundValueUpdate, type ColorConfig, type ControlMeta, type ControlWithVisibility, type CopiedTransition, type DialConfig, type DialKitPersistOptions, type DialKitValueUpdates, type DialPadAxis, type DialPadConfig, type DialPadValue, DialStore, type DialStorePanelOptions, type DialValue, type EasingConfig, type GradientHandles, type GradientPoint, type GradientShape, type GradientStop, type ImageConfig, type ImageOption, type PanelConfig, type Preset, type ResolvedValues, SPRING_DEFAULTS, type SavedGradient, type SelectConfig, type SelectOption, type ShortcutConfig, type ShortcutInteraction, type ShortcutMode, type SpringConfig, type TextConfig, type TransitionConfig, type TransitionMode, type TransitionPreset, type VisibleWhen, type VisibleWhenValue, cloneDialValue, flattenDialValueUpdates, formatLabel, inferStep, isEasingConfigValue, isFolderMetaKey, isHexColor, isLeafConfigValue, isPhysicsSpring, isSpringConfigValue, resolveDialValues, sameDialValue, transitionModeOf, unwrapVisibility, withVisibility };
