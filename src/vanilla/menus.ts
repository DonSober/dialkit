import { DialStore, type Preset, type SelectConfig, type SelectOption } from '../store/DialStore';
import { observePresetMenu, versionNamePrefix } from '../preset-menu';
import { setHint, versionHints } from '../hints';
import { mountSegmentedControl } from './controls';
import { observeDropdownKeyboard } from '../dropdown-keyboard';
import { openDropdownOnKey } from '../control-keyboard';
import { getDialKitPortalRoot, getDropdownPosition, observeDropdownPosition } from '../dropdown-position';
import { findControl, formatToggleShortcut } from '../shortcut-utils';
import { ICON_CHEVRON, ICON_TRASH, ICON_PLUS, ICON_CHECK, ICON_MORE, ICON_PENCIL, ICON_LOCK, ICON_LOCK_OPEN } from '../icons';
import { deleteVersion } from '../versions/controller';
import { element, icon, type Mounted } from './dom';
import { eventWithin } from '../dom-root';
export function popupMenu(trigger: HTMLButtonElement, className: string, kind: 'select' | 'presets' | 'help', populate: (popup: HTMLElement) => void, observe?: (getPopup: () => HTMLElement | undefined) => () => void) {
  let popup: HTMLDivElement | undefined;
  let stopKeyboard: (() => void) | undefined, stopPosition: (() => void) | undefined, stopObserve: (() => void) | undefined;
  const outside = (event: Event) => {
    if (!eventWithin(event, trigger, popup))
      close();
  };
  function close() {
    stopKeyboard?.();
    stopPosition?.();
    stopObserve?.();
    stopKeyboard = stopPosition = stopObserve = undefined;
    popup?.remove();
    popup = undefined;
    trigger.dataset.open = 'false';
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside);
  }
  function open() {
    if (popup || trigger.disabled)
      return;
    const root = getDialKitPortalRoot(trigger) ?? document.body;
    popup = element('div', className);
    popup.style.position = 'fixed';
    root.append(popup);
    populate(popup);
    trigger.dataset.open = 'true';
    trigger.setAttribute('aria-expanded', 'true');
    stopPosition = observeDropdownPosition(trigger, () => {
      if (!popup)
        return;
      if (!trigger.isConnected || !trigger.getClientRects().length) {
        close();
        return;
      }
      const p = getDropdownPosition(trigger, root, { fixed: true, dropdownHeight: popup.scrollHeight + 2, ...(kind === 'help' ? { width: 280 } : {}) });
      Object.assign(popup.style, { top: `${p.top}px`, left: `${p.left}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px` });
    }, () => popup);
    stopKeyboard = observeDropdownKeyboard(trigger, () => popup, close, kind);
    stopObserve = observe?.(() => popup);
    document.addEventListener('pointerdown', outside);
  }
  const click = () => {
    if (popup)
      close();
    else
      open();
  };
  const key = (e: KeyboardEvent) => openDropdownOnKey(e, open);
  trigger.setAttribute('aria-haspopup', kind === 'select' ? 'listbox' : kind === 'presets' ? 'menu' : 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', click);
  trigger.addEventListener('keydown', key);
  return {
    close, refresh() {
      if (popup)
        populate(popup);
    }, destroy() {
      close();
      trigger.removeEventListener('click', click);
      trigger.removeEventListener('keydown', key);
    }
  };
}
export interface SelectControlProps {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  /** `segmented` shows the options as a row of buttons instead of a dropdown. */
  display?: SelectConfig['display'];
  /** A segmented select without its label, the row to itself. */
  hideLabel?: boolean;
  hint?: string;
}
const normalizeOptions = (options: SelectOption[]) => options.map(option => typeof option === 'string' ? { value: option, label: option.replace(/\b\w/g, c => c.toUpperCase()) } : option);
/** A select whose options sit side by side as a segmented control. */
function mountSegmentedSelect(host: HTMLElement, initial: SelectControlProps): Mounted<SelectControlProps> {
  let props = initial;
  const row = element('div', 'dialkit-labeled-control');
  const label = element('span', 'dialkit-labeled-control-label');
  host.append(row);
  const segmentProps = () => ({ options: normalizeOptions(props.options), value: props.value, onChange: props.onChange, label: props.label });
  const segmented = mountSegmentedControl(row, segmentProps());
  function render() {
    label.textContent = props.label;
    if (props.hideLabel) {
      row.dataset.hideLabel = 'true';
      label.remove();
    } else {
      delete row.dataset.hideLabel;
      if (!label.isConnected)
        row.prepend(label);
    }
    setHint(row, props.hint);
    segmented.update(segmentProps());
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    }, destroy() {
      setHint(row, undefined);
      segmented.destroy();
      row.remove();
    }
  };
}
export function mountSelectControl(host: HTMLElement, initial: SelectControlProps): Mounted<SelectControlProps> {
  // The display is part of the config, so a change of it remounts the control.
  return initial.display === 'segmented' ? mountSegmentedSelect(host, initial) : mountSelectDropdown(host, initial);
}
function mountSelectDropdown(host: HTMLElement, initial: SelectControlProps): Mounted<SelectControlProps> {
  let props = initial;
  const row = element('div', 'dialkit-select-row');
  const trigger = element('button', 'dialkit-select-trigger');
  const label = element('span', 'dialkit-select-label');
  const right = element('div', 'dialkit-select-right');
  const value = element('span', 'dialkit-select-value');
  right.append(value, icon(ICON_CHEVRON, 'dialkit-select-chevron'));
  trigger.append(label, right);
  row.append(trigger);
  host.append(row);
  const options = () => normalizeOptions(props.options);
  const menu = popupMenu(trigger, 'dialkit-select-dropdown', 'select', popup => {
    popup.replaceChildren(...options().map(option => {
      const b = element('button', 'dialkit-select-option', option.label);
      b.dataset.selected = String(option.value === props.value);
      b.addEventListener('click', () => {
        props.onChange(option.value);
        menu.close();
      });
      return b;
    }));
  });
  function render() {
    label.textContent = props.label;
    value.textContent = options().find(o => o.value === props.value)?.label ?? props.value;
    trigger.disabled = !props.options.length;
    setHint(row, props.hint);
    menu.refresh();
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    }, destroy() {
      menu.destroy();
      setHint(row, undefined);
      row.remove();
    }
  };
}
export interface PresetManagerProps {
  panelId: string;
  presets: Preset[];
  activePresetId: string | null;
  onAdd?: () => void;
  /** What a version is called in the menu: a version (default) or, in a timeline, a sequence. */
  noun?: 'version' | 'sequence';
}
export function mountPresetManager(host: HTMLElement, initial: PresetManagerProps): Mounted<PresetManagerProps> {
  let props = initial;
  let editingId: string | null = null;
  const row = element('div', 'dialkit-preset-manager');
  const trigger = element('button', 'dialkit-preset-trigger');
  const label = element('span', 'dialkit-preset-label');
  trigger.setAttribute('aria-label', 'Versions');
  trigger.append(label, icon(ICON_CHEVRON, 'dialkit-select-chevron'));
  row.append(trigger);
  host.append(row);
  const iconButton = (className: string, ariaLabel: string, paths: readonly string[], onClick?: () => void) => {
    const b = element('button', className);
    b.setAttribute('aria-label', ariaLabel);
    b.append(icon(paths));
    if (onClick)
      b.addEventListener('click', onClick);
    return b;
  };
  const presetRow = (preset: Preset) => {
    const item = element('div', 'dialkit-preset-item');
    item.dataset.active = String(preset.id === props.activePresetId);
    item.dataset.presetId = preset.id;
    item.dataset.locked = String(!!preset.locked);
    item.addEventListener('click', event => {
      if ((event.target as HTMLElement).closest('input, .dialkit-preset-actions'))
        return;
      DialStore.loadPreset(props.panelId, preset.id);
      menu.close();
    });
    item.append(icon(preset.id === props.activePresetId ? ICON_CHECK : [], 'dialkit-preset-check'));
    if (editingId === preset.id) {
      const input = element('input', 'dialkit-preset-input');
      input.value = preset.name;
      input.setAttribute('aria-label', `${props.noun === 'sequence' ? 'Sequence' : 'Version'} name`);
      let done = false;
      const finish = (commit: boolean) => {
        if (done)
          return;
        done = true;
        editingId = null;
        if (commit)
          DialStore.renamePreset(props.panelId, preset.id, input.value);
        menu.refresh();
      };
      input.addEventListener('keydown', event => {
        event.stopPropagation();
        if (event.key !== 'Enter' && event.key !== 'Escape')
          return;
        event.preventDefault();
        finish(event.key === 'Enter');
      });
      input.addEventListener('blur', () => finish(true));
      item.append(input);
      requestAnimationFrame(() => {
        input.focus();
        input.select();
      });
      return item;
    }
    const lock = () => iconButton('dialkit-preset-lock', `${preset.locked ? 'Unlock' : 'Lock'} ${preset.name}`, preset.locked ? ICON_LOCK : ICON_LOCK_OPEN, () => DialStore.setPresetLocked(props.panelId, preset.id, !preset.locked));
    const actions = element('div', 'dialkit-preset-actions');
    // Keyboard order: the icon shown at rest (the menu icon, or a locked row's lock), then the actions it reveals.
    if (preset.locked)
      actions.append(lock());
    else {
      const more = iconButton('dialkit-preset-more', `More actions for ${preset.name}`, ICON_MORE);
      setHint(more, versionHints(props.noun).versionActions);
      actions.append(more);
    }
    actions.append(iconButton('dialkit-preset-rename', `Rename ${preset.name}`, ICON_PENCIL, () => {
      editingId = preset.id;
      menu.refresh();
    }));
    if (!preset.locked)
      actions.append(lock(), iconButton('dialkit-preset-delete', `Delete ${preset.name}`, ICON_TRASH, () => deleteVersion(props.panelId, preset.id)));
    item.append(element('button', 'dialkit-preset-name', preset.name), actions);
    return item;
  };
  const menu = popupMenu(trigger, 'dialkit-preset-dropdown', 'presets', popup => {
    // Rows that go away take their hints with them.
    popup.querySelectorAll<HTMLElement>('[data-hint]').forEach(node => setHint(node, undefined));
    const base = element('div', 'dialkit-preset-item');
    base.dataset.active = String(props.activePresetId === null);
    base.addEventListener('click', () => {
      DialStore.clearActivePreset(props.panelId);
      menu.close();
    });
    base.append(icon(props.activePresetId === null ? ICON_CHECK : [], 'dialkit-preset-check'), element('button', 'dialkit-preset-name', DialStore.getBaseName(props.panelId)));
    const divider = element('div', 'dialkit-preset-divider');
    divider.setAttribute('role', 'separator');
    const create = element('button', 'dialkit-preset-create');
    create.append(icon(ICON_PLUS, 'dialkit-preset-check'), document.createTextNode(`New ${props.noun ?? 'version'}`));
    create.addEventListener('click', () => {
      if (props.onAdd) props.onAdd(); else DialStore.saveNewPreset(props.panelId, versionNamePrefix(props.noun));
      menu.close();
      trigger.focus();
    });
    popup.replaceChildren(base, ...props.presets.map(presetRow), divider, create);
  }, getPopup => observePresetMenu(getPopup, ids => DialStore.reorderPresets(props.panelId, ids)));
  function render() {
    const active = props.presets.find(p => p.id === props.activePresetId);
    label.textContent = active?.name ?? DialStore.getBaseName(props.panelId);
    trigger.dataset.hasPreset = String(!!active);
    setHint(trigger, versionHints(props.noun).versions);
    // A row being renamed keeps its input until Enter, Escape or blur.
    if (!editingId)
      menu.refresh();
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    }, destroy() {
      menu.destroy();
      setHint(trigger, undefined);
      row.remove();
    }
  };
}
export function mountShortcutsMenu(host: HTMLElement, initial: {
  panelId: string;
}): Mounted<{
  panelId: string;
}> {
  let props = initial;
  const trigger = element('button', 'dialkit-shortcuts-trigger');
  trigger.setAttribute('aria-label', 'Keyboard shortcuts');
  trigger.append(icon(['M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z', 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8']));
  host.append(trigger);
  const menu = popupMenu(trigger, 'dialkit-shortcuts-dropdown', 'help', popup => {
    const panel = DialStore.getPanel(props.panelId);
    popup.replaceChildren(element('div', 'dialkit-shortcuts-title', 'Keyboard Shortcuts'));
    const list = element('div', 'dialkit-shortcuts-list');
    for (const [path, shortcut] of Object.entries(panel?.shortcuts ?? {})) {
      const row = element('div', 'dialkit-shortcuts-row');
      const interaction = shortcut.interaction ?? 'scroll';
      row.append(element('span', 'dialkit-shortcuts-row-key', formatToggleShortcut(shortcut)), element('span', 'dialkit-shortcuts-row-label', findControl(panel!.controls, path)?.label ?? path), element('span', 'dialkit-shortcuts-row-mode', interaction === 'scroll-only' ? 'scroll' : `key+${interaction}`));
      list.append(row);
    }
    popup.append(list, element('div', 'dialkit-shortcuts-hint', 'See pill badges on controls for keys'));
  });
  const render = () => {
    trigger.style.display = Object.keys(DialStore.getPanel(props.panelId)?.shortcuts ?? {}).length ? '' : 'none';
    menu.refresh();
  };
  const stop = DialStore.subscribeGlobal(render);
  render();
  return {
    update(next) {
      props = next;
      render();
    }, destroy() {
      stop();
      menu.destroy();
      trigger.remove();
    }
  };
}
