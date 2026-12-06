import { DialStore, SPRING_DEFAULTS, transitionModeOf, type SpringConfig, type EasingConfig, type TransitionConfig, type CopiedTransition } from '../store/DialStore';
import { mountEasingVisualization, mountEaseFields } from '../easing-control';
import { createEaseIntensity } from '../easing-geometry';
import { springParams, springProgress } from '../transition-math';
import { HINTS, setHint } from '../hints';
import { TRANSITION_HINTS, transitionPresetName } from '../transition-presets';
import { mountTransitionCopy, mountTransitionPresets } from '../transition-presets-control';
import { mountFolder, mountSegmentedControl, mountSlider, type SliderProps } from './controls';
import { element, svg, type Mounted } from './dom';
export interface SpringVisualizationProps {
  spring: SpringConfig;
  isSimpleMode: boolean;
}
export function mountSpringVisualization(host: HTMLElement, initial: SpringVisualizationProps): Mounted<SpringVisualizationProps> {
  const root = svg('svg', { viewBox: '0 0 256 140', class: 'dialkit-spring-viz', role: 'img', 'aria-label': 'Spring response curve' });
  for (let i = 1; i < 4; i++) {
    root.append(svg('line', { x1: i * 64, y1: 0, x2: i * 64, y2: 140, stroke: 'var(--dial-surface-active)' }), svg('line', { x1: 0, y1: i * 35, x2: 256, y2: i * 35, stroke: 'var(--dial-surface-active)' }));
  }
  root.append(svg('line', { x1: 0, y1: 70, x2: 256, y2: 70, stroke: 'var(--dial-border-hover)', 'stroke-dasharray': '4,4' }));
  const path = svg('path', { fill: 'none', stroke: 'var(--dial-text-label)', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  root.append(path);
  host.append(root);
  function update({ spring, isSimpleMode }: SpringVisualizationProps) {
    const params = springParams(isSimpleMode ? { type: 'spring', visualDuration: spring.visualDuration, bounce: spring.bounce } : { type: 'spring', stiffness: spring.stiffness ?? SPRING_DEFAULTS.stiffness, damping: spring.damping, mass: spring.mass });
    const values = Array.from({ length: 101 }, (_, i) => springProgress(i / 50, params));
    const min = Math.min(...values), range = Math.max(...values) - min || 1;
    path.setAttribute('d', values.map((v, i) => `${i ? 'L' : 'M'} ${i * 2.56} ${140 - ((v - min) / range * 84 + 28)}`).join(' '));
  }
  update(initial);
  return {
    update, destroy() {
      root.remove();
    }
  };
}
export interface TransitionControlProps {
  panelId: string;
  path: string;
  label: string;
  value: TransitionConfig;
  onChange: (value: TransitionConfig) => void;
  hideDuration?: boolean;
  durationControl?: {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
  };
  /** Shows a reset button in the header. See FolderProps.onReset. */
  onReset?: () => void;
  changed?: boolean;
  hint?: string;
}
type Mode = 'easing' | 'simple' | 'advanced';
export function mountTransitionControl(host: HTMLElement, initial: TransitionControlProps, springOnly = false): Mounted<TransitionControlProps> {
  let props = initial;
  // A spring control has no copy and paste or presets: those carry a mode, and it has no Easing.
  const folderProps = () => ({ title: props.label, hint: props.hint, onReset: props.onReset, changed: props.changed, withActions: !springOnly });
  const folder = mountFolder(host, folderProps());
  const body = element('div');
  Object.assign(body.style, { display: 'flex', flexDirection: 'column', gap: '6px' });
  folder.body.append(body);
  let mode: Mode;
  let controls: {
    destroy(): void;
  }[] = [];
  let refresh = () => {
  };
  const cache: {
    easing: EasingConfig;
    simple: SpringConfig;
    advanced: SpringConfig;
  } = {
    easing: props.value.type === 'easing' ? props.value : { type: 'easing', duration: 0.3, ease: [1, -0.4, 0.5, 1] },
    simple: props.value.type === 'spring' && props.value.visualDuration !== undefined ? props.value : { type: 'spring', visualDuration: 0.3, bounce: 0.2 },
    advanced: props.value.type === 'spring' && props.value.stiffness !== undefined ? props.value : { type: 'spring', stiffness: 200, damping: 25, mass: 1 },
  };
  const currentMode = (): Mode => springOnly ? DialStore.getSpringMode(props.panelId, props.path) : DialStore.getTransitionMode(props.panelId, props.path);
  const change = (value: TransitionConfig) => props.onChange(value);
  const current = () => mode === 'easing' ? cache.easing : cache[mode];
  // The mode follows the value, so switching mode is writing that mode's value.
  const typeRow = element('div', 'dialkit-labeled-control dialkit-transition-type');
  typeRow.append(element('span', 'dialkit-labeled-control-label', 'Type'));
  if (!springOnly)
    setHint(typeRow, HINTS.transitionType);
  body.append(typeRow);
  const typeProps = () => ({
    options: [...(springOnly ? [] : [{ value: 'easing' as const, label: 'Easing' }]), { value: 'simple' as const, label: 'Time' }, { value: 'advanced' as const, label: 'Physics' }], value: mode, label: 'Type', onChange: (next: Mode) => change(cache[next])
  });
  // The rows of the current mode sit between the type row and the presets.
  const modeArea = element('div');
  Object.assign(modeArea.style, { display: 'contents' });
  body.append(modeArea);
  let segment: Mounted<ReturnType<typeof typeProps>> | undefined;
  let presetsFolder: ReturnType<typeof mountFolder> | undefined;
  let presets: ReturnType<typeof mountTransitionPresets> | undefined;
  let copy: ReturnType<typeof mountTransitionCopy> | undefined;
  const presetsFolderProps = () => ({ title: 'Presets', defaultOpen: false, hint: TRANSITION_HINTS.presets, meta: transitionPresetName(current(), mode, DialStore.getTransitionPresets()) });
  const presetsProps = () => ({ mode, value: current(), onChange: change });
  const copyProps = () => ({
    mode, value: current(), onPaste: (copied: CopiedTransition) => {
      DialStore.updateTransitionMode(props.panelId, props.path, copied.mode);
      change(copied.value);
    }
  });
  // Intensity scales the curve it started from; 50% is that curve.
  const intensity = createEaseIntensity();
  function render() {
    // A slot only ever holds a value of its own kind, whatever the mode says.
    if (props.value.type === 'easing')
      cache.easing = props.value;
    else
      cache[transitionModeOf(props.value) as 'simple' | 'advanced'] = props.value;
    const nextMode = currentMode();
    if (mode !== nextMode) {
      mode = nextMode;
      rebuild();
    }
    folder.update(folderProps());
    segment?.update(typeProps());
    presetsFolder?.update(presetsFolderProps());
    presets?.update(presetsProps());
    copy?.update(copyProps());
    refresh();
  }
  function rebuild() {
    controls.forEach(c => c.destroy());
    controls = [];
    modeArea.replaceChildren();
    const updates: (() => void)[] = [];
    if (mode === 'easing') {
      const vizProps = () => ({ easing: cache.easing, onChange: (ease: EasingConfig['ease']) => change({ ...cache.easing, ease }) });
      const viz = mountEasingVisualization(modeArea, vizProps());
      controls.push(viz);
      updates.push(() => viz.update(vizProps()));
    }
    else {
      const vizProps = () => ({ spring: cache[mode as 'simple' | 'advanced'], isSimpleMode: mode === 'simple' });
      const viz = mountSpringVisualization(modeArea, vizProps());
      controls.push(viz);
      updates.push(() => viz.update(vizProps()));
    }
    function slider(label: string, key: string, fallback: number, min: number, max: number, step: number, hint: string, duration = false) {
      const getProps = (): SliderProps => {
        const value = cache[mode] as unknown as Record<string, number>;
        const external = duration ? props.durationControl : undefined;
        return {
          label, value: external?.value ?? value[key] ?? fallback, min: external?.min ?? min, max: external?.max ?? max, step: external?.step ?? step, unit: duration ? 's' : undefined, hint,
          onChange: external?.onChange ?? (v => {
            const next = { ...cache[mode], [key]: v };
            if (mode === 'simple') {
              delete (next as SpringConfig).stiffness;
              delete (next as SpringConfig).damping;
              delete (next as SpringConfig).mass;
            }
            else if (mode === 'advanced') {
              delete (next as SpringConfig).visualDuration;
              delete (next as SpringConfig).bounce;
            }
            change(next);
          })
        };
      };
      const control = mountSlider(modeArea, getProps());
      controls.push(control);
      updates.push(() => control.update(getProps()));
    }
    if (mode === 'easing') {
      const fieldsProps = () => ({ ease: cache.easing.ease, onChange: (ease: EasingConfig['ease']) => change({ ...cache.easing, ease }) });
      const fields = mountEaseFields(modeArea, fieldsProps());
      controls.push(fields);
      updates.push(() => fields.update(fieldsProps()));
      const intensityProps = (): SliderProps => ({
        label: 'Intensity', value: intensity.read(cache.easing.ease), min: 0, max: 100, step: 1, unit: '%', hint: TRANSITION_HINTS.intensity,
        onChange: v => change({ ...cache.easing, ease: intensity.apply(cache.easing.ease, v) }),
      });
      const intensitySlider = mountSlider(modeArea, intensityProps());
      controls.push(intensitySlider);
      updates.push(() => intensitySlider.update(intensityProps()));
    }
    else if (mode === 'simple') {
      if (springOnly && !props.hideDuration)
        slider('Duration', 'visualDuration', SPRING_DEFAULTS.visualDuration, 0.1, 5, 0.05, HINTS.springDuration, true);
      slider('Bounce', 'bounce', SPRING_DEFAULTS.bounce, 0, 1, 0.05, HINTS.bounce);
    }
    else {
      slider('Stiffness', 'stiffness', SPRING_DEFAULTS.stiffness, 1, 1000, 10, HINTS.stiffness);
      slider('Damping', 'damping', SPRING_DEFAULTS.damping, 1, 100, 1, HINTS.damping);
      slider('Mass', 'mass', SPRING_DEFAULTS.mass, 0.1, 10, 0.1, HINTS.mass);
    }
    if (!springOnly && !props.hideDuration && mode !== 'advanced')
      slider('Duration', mode === 'easing' ? 'duration' : 'visualDuration', SPRING_DEFAULTS.visualDuration, 0.1, mode === 'easing' ? 2 : 5, 0.05, mode === 'easing' ? HINTS.easingDuration : HINTS.springDuration, true);
    refresh = () => updates.forEach(update => update());
  }
  mode = currentMode();
  rebuild();
  segment = mountSegmentedControl<Mode>(typeRow, typeProps());
  let stopTransitions = () => {
  };
  if (!springOnly) {
    presetsFolder = mountFolder(body, presetsFolderProps());
    presets = mountTransitionPresets(presetsFolder.body, presetsProps());
    copy = mountTransitionCopy(folder.actions, copyProps());
    // Saved presets name the curve in the Presets header.
    stopTransitions = DialStore.subscribeTransitions(() => presetsFolder?.update(presetsFolderProps()));
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    }, destroy() {
      stopTransitions();
      controls.forEach(c => c.destroy());
      segment?.destroy();
      presets?.destroy();
      presetsFolder?.destroy();
      copy?.destroy();
      setHint(typeRow, undefined);
      folder.destroy();
    }
  };
}
export interface SpringControlProps {
  panelId: string;
  path: string;
  label: string;
  spring: SpringConfig;
  onChange: (value: SpringConfig) => void;
  /** Shows a reset button in the header. See FolderProps.onReset. */
  onReset?: () => void;
  changed?: boolean;
  hint?: string;
}
export function mountSpringControl(host: HTMLElement, props: SpringControlProps): Mounted<SpringControlProps> {
  const convert = (p: SpringControlProps): TransitionControlProps => ({ ...p, value: p.spring, onChange: value => p.onChange(value as SpringConfig) });
  const mounted = mountTransitionControl(host, convert(props), true);
  return {
    update(next) {
      mounted.update(convert(next));
    }, destroy: mounted.destroy
  };
}
