import { DialStore, type ControlMeta, type DialValue, type TransitionConfig } from '../store/DialStore';
import { mountColorControl } from '../color-control';
import { mountImageControl } from '../image-control';
import { mountDialPad } from '../dial-pad-control';
import { mountAnchorControl } from '../anchor-control';
import { mountBackgroundControl } from '../background-control';
import { mountFields } from '../fields-control';
import { mergeControls } from '../control-presence';
import { setHint } from '../hints';
import type { DialPadValue } from '../dial-pad';
import type { AnchorValue } from '../anchor';
import type { BackgroundValue } from '../background';
import { mountFolder, mountSlider, mountTextControl, mountToggle } from './controls';
import { mountSelectControl } from './menus';
import { mountTransitionControl, type TransitionControlProps } from './transitions';
import { subscribeShortcut, type ActiveShortcut } from './shortcuts';
import { animateSpring } from './animation';
import { element, type Mounted } from './dom';
export interface ControlRendererProps {
  panelId: string;
  controls: ControlMeta[];
  values: Record<string, DialValue>;
  transitionDuration?: TransitionControlProps['durationControl'];
  /** Path of the one open top-level folder in accordion mode, or null when all are closed. Leave undefined for no accordion. */
  openFolder?: string | null;
  onOpenFolderChange?: (path: string | null) => void;
  /** Slide controls in and out as their visibility rules change. */
  animateControls?: boolean;
}
interface View {
  update(): void;
  destroy(): void;
  /** A folder's own rows. */
  children?: Level;
}
interface Row {
  control: ControlMeta;
  signature: string;
  /** `.dialkit-control-wrapper`: the box that slides while the control comes and goes. */
  node: HTMLElement;
  view: View;
  leaving: boolean;
  animation?: Animation;
}
/** One list of controls: a panel's top level, or a folder's children. */
interface Level {
  host: HTMLElement;
  rows: Map<string, Row>;
  /** Present controls, plus leaving ones where they were. */
  rendered: ControlMeta[];
}
// A control fades with its height, and collapsing it also closes the row gap below it.
// It clips only while sliding, so a settled control's popovers and focus rings are not cut off.
const PRESENCE_SPRING = { visualDuration: 0.25, bounce: 0.1 };
const HIDDEN_MARGIN = 'calc(var(--dial-row-gap) * -1)';
const SHOWN_MARGIN = 'calc(var(--dial-row-gap) * 0)';
/** What identifies a row's view: a change remounts it. A folder's children are rows of their own. */
const signatureOf = (control: ControlMeta) => JSON.stringify(control.type === 'folder' && !control.fields ? { ...control, children: undefined } : control);
export function mountControlRenderer(host: HTMLElement, initial: ControlRendererProps): Mounted<ControlRendererProps> {
  let props = initial;
  let active: ActiveShortcut = null;
  // Counts folder resets, so sliders can spring to the values a reset sets.
  let resetCount = 0;
  const top: Level = { host, rows: new Map(), rendered: [] };
  // The reset button of the folder a control draws: a `_reset` folder, a spring, a transition, or a background.
  const resetProps = (control: ControlMeta) => control.reset ? {
    changed: DialStore.isFolderChanged(props.panelId, control.path),
    onReset: () => {
      resetCount++;
      DialStore.resetFolder(props.panelId, control.path);
    },
  } : {};
  function createView(control: ControlMeta, target: HTMLElement, topLevel: boolean): View {
    const value = () => props.values[control.path];
    const change = (v: DialValue) => DialStore.updateValue(props.panelId, control.path, v);
    const shortcut = () => ({ shortcut: control.shortcut, shortcutActive: active?.panelId === props.panelId && active?.path === control.path });
    function mount<P>(factory: (host: HTMLElement, props: P) => Mounted<P>, getProps: () => P): View {
      const instance = factory(target, getProps());
      return { update: () => instance.update(getProps()), destroy: () => instance.destroy() };
    }
    switch (control.type) {
      case 'folder': {
        if (control.fields)
          return mount(mountFields, () => ({ label: control.label, controls: control.children ?? [], values: props.values, defaults: DialStore.getDefaultValues(props.panelId), hint: control.hint, onChange: (v: Record<string, DialValue>) => DialStore.updateValues(props.panelId, v) }));
        // Accordion mode controls top-level folders; nested folders keep their own state.
        const accordion = () => topLevel && props.openFolder !== undefined;
        const folderProps = () => ({
          title: control.label, defaultOpen: control.defaultOpen ?? true, hint: control.hint, ...resetProps(control),
          open: accordion() ? props.openFolder === control.path : undefined,
          onOpenChange: (open: boolean) => {
            if (accordion())
              props.onOpenFolderChange?.(open ? control.path : null);
          },
        });
        const folder = mountFolder(target, folderProps());
        const level: Level = { host: folder.body, rows: new Map(), rendered: [] };
        sync(level, control.children ?? [], false, false);
        return {
          children: level,
          update() {
            folder.update(folderProps());
          },
          destroy() {
            destroyLevel(level);
            folder.destroy();
          }
        };
      }
      case 'slider':
        return mount(mountSlider, () => ({ label: control.label, hint: control.hint, value: value() as number, min: control.min, max: control.max, step: control.step, unit: control.unit, resetCount, onChange: change, ...shortcut() }));
      case 'toggle':
        return mount(mountToggle, () => ({ label: control.label, hint: control.hint, checked: value() as boolean, onChange: change, ...shortcut() }));
      case 'text':
        return mount(mountTextControl, () => ({ label: control.label, hint: control.hint, value: value() as string, placeholder: control.placeholder, onChange: change }));
      case 'select':
        return mount(mountSelectControl, () => ({ label: control.label, hint: control.hint, value: value() as string, options: control.options ?? [], display: control.display, hideLabel: control.hideLabel, onChange: change }));
      case 'color':
        return mount(mountColorControl, () => ({ label: control.label, hint: control.hint, value: value() as string, onChange: change }));
      case 'image':
        return mount(mountImageControl, () => ({ label: control.label, hint: control.hint, value: value() as string, options: control.options, onChange: change }));
      case 'pad':
        return mount(mountDialPad, () => ({ ...control.pad, label: control.label, hint: control.hint, value: value() as DialPadValue, onChange: change }));
      case 'anchor':
        return mount(mountAnchorControl, () => ({ label: control.label, hint: control.hint, value: value() as AnchorValue, onChange: change }));
      case 'background': {
        const folderProps = () => ({ title: control.label, defaultOpen: true, hint: control.hint, ...resetProps(control) });
        const folder = mountFolder(target, folderProps());
        const backgroundProps = () => ({ panelId: props.panelId, label: control.label, value: value() as BackgroundValue, upload: control.background?.upload, onChange: change });
        const background = mountBackgroundControl(folder.body, backgroundProps());
        return {
          update() {
            folder.update(folderProps());
            background.update(backgroundProps());
          },
          destroy() {
            background.destroy();
            folder.destroy();
          }
        };
      }
      case 'transition':
        return mount(mountTransitionControl, () => ({ panelId: props.panelId, path: control.path, label: control.label, hint: control.hint, value: value() as TransitionConfig, durationControl: props.transitionDuration, ...resetProps(control), onChange: change }));
      case 'action': {
        const b = element('button', 'dialkit-button', control.label);
        b.addEventListener('click', () => DialStore.triggerAction(props.panelId, control.path));
        setHint(b, control.hint);
        target.append(b);
        return {
          update() {
          }, destroy() {
            setHint(b, undefined);
            b.remove();
          }
        };
      }
    }
  }
  function slide(row: Row, show: boolean, onDone?: () => void) {
    const { node } = row;
    const from = row.animation ? node.getBoundingClientRect().height : show ? 0 : node.offsetHeight;
    const fromOpacity = row.animation ? Number(getComputedStyle(node).opacity) : show ? 0 : 1;
    row.animation?.cancel();
    Object.assign(node.style, { height: '', opacity: '', marginBottom: '', overflowY: '' });
    const to = show ? node.offsetHeight : 0;
    const animation = animateSpring(node, p => ({
      height: `${from + (to - from) * p}px`,
      opacity: String(fromOpacity + ((show ? 1 : 0) - fromOpacity) * p),
      marginBottom: p >= 1 && show ? SHOWN_MARGIN : `calc(var(--dial-row-gap) * ${show ? p - 1 : -p})`,
      overflowY: 'clip',
    }), PRESENCE_SPRING);
    row.animation = animation;
    const finish = () => {
      if (row.animation !== animation)
        return;
      row.animation = undefined;
      if (!show)
        Object.assign(node.style, { height: '0px', opacity: '0', marginBottom: HIDDEN_MARGIN, overflowY: 'clip' });
      onDone?.();
    };
    if (animation)
      animation.addEventListener('finish', finish);
    else
      finish();
  }
  function removeRow(level: Level, row: Row) {
    row.animation?.cancel();
    row.view.destroy();
    row.node.remove();
    level.rows.delete(row.control.path);
  }
  function destroyLevel(level: Level) {
    level.rows.forEach(row => removeRow(level, row));
    level.rendered = [];
  }
  function createRow(level: Level, control: ControlMeta, topLevel: boolean): Row {
    const node = element('div', 'dialkit-control-wrapper');
    // After the level's last row: the host can hold more than rows (a panel's versions strip and hint tip).
    const rows = [...level.rows.values()];
    const last = rows[rows.length - 1]?.node;
    if (last)
      last.after(node);
    else
      level.host.append(node);
    return { control, signature: signatureOf(control), node, view: createView(control, node, topLevel), leaving: false };
  }
  /** Brings one level in line with `controls`: new rows slide in, gone rows slide out where they were. */
  function sync(level: Level, controls: ControlMeta[], animate: boolean, topLevel: boolean) {
    const present = new Set(controls.map(control => control.path));
    for (const control of controls) {
      let row = level.rows.get(control.path);
      if (row && row.signature !== signatureOf(control)) {
        // Its config changed: a new view in the same place.
        const view = row.view;
        const node = row.node;
        view.destroy();
        node.replaceChildren();
        row.signature = signatureOf(control);
        row.control = control;
        row.view = createView(control, node, topLevel);
      }
      if (!row) {
        row = createRow(level, control, topLevel);
        level.rows.set(control.path, row);
        if (animate)
          slide(row, true);
      } else if (row.leaving) {
        row.leaving = false;
        slide(row, true);
      }
      row.control = control;
      row.view.update();
      if (row.view.children)
        sync(row.view.children, control.children ?? [], animate, false);
    }
    for (const row of level.rows.values()) {
      if (present.has(row.control.path) || row.leaving)
        continue;
      if (!animate) {
        removeRow(level, row);
        continue;
      }
      row.leaving = true;
      slide(row, false, () => {
        if (row.leaving) {
          removeRow(level, row);
          level.rendered = level.rendered.filter(control => control.path !== row.control.path);
        }
      });
    }
    level.rendered = mergeControls(level.rendered.filter(control => level.rows.has(control.path)), controls);
    // Put the rows in order, moving only the ones out of place: moving a row drops focus inside it,
    // such as from the toggle that just revealed the row below it.
    const nodes = level.rendered.map(control => level.rows.get(control.path)?.node).filter((node): node is HTMLDivElement => !!node);
    const rowNodes = new Set<Element>(nodes);
    let expected: ChildNode | null = Array.from(level.host.children).find(child => rowNodes.has(child)) ?? null;
    for (const node of nodes) {
      if (node !== expected)
        level.host.insertBefore(node, expected);
      expected = node.nextSibling;
    }
  }
  function render(animate: boolean) {
    sync(top, props.controls, animate, true);
  }
  const stopShortcut = subscribeShortcut(next => {
    active = next;
    render(false);
  });
  render(false);
  return {
    update(next) {
      const samePanel = next.panelId === props.panelId;
      if (!samePanel)
        destroyLevel(top);
      props = next;
      render(samePanel && !!props.animateControls);
    }, destroy() {
      stopShortcut();
      destroyLevel(top);
    }
  };
}
