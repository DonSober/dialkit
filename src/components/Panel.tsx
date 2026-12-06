import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { DialStore, PanelConfig } from '../store/DialStore';
import { resolveOpenFolder } from '../accordion';
import { HINTS, HintStore } from '../hints';
import { useHints } from '../hooks/useHints';
import { ControlRenderer } from './ControlRenderer';
import { Folder } from './Folder';
import { SourceActions } from './SourceActions';
import { VersionGallery } from './VersionGallery';

interface PanelProps {
  panel: PanelConfig;
  defaultOpen?: boolean;
  inline?: boolean;
  accordion?: boolean;
  openFolder?: string | null;
  onOpenFolderChange?: (path: string | null) => void;
  onOpenChange?: (open: boolean) => void;
  variant?: 'root' | 'section';
  toolbarExtra?: ReactNode;
  theme?: 'light' | 'dark' | 'system';
}

const subscribeHints = (listener: () => void) => HintStore.subscribe(listener);
const getHintTipSeen = () => HintStore.isTipSeen();
const getServerHintTipSeen = () => true;

export function Panel({ panel, defaultOpen = true, inline = false, accordion = false, openFolder, onOpenFolderChange, onOpenChange, variant = 'root', toolbarExtra, theme }: PanelProps) {
  useHints(true);
  const subscribe = useCallback(
    (callback: () => void) => DialStore.subscribe(panel.id, callback),
    [panel.id]
  );
  const getSnapshot = useCallback(
    () => DialStore.getValues(panel.id),
    [panel.id]
  );
  const getOpenSnapshot = useCallback(
    () => DialStore.getPanelOpen(panel.id),
    [panel.id]
  );

  // Subscribe to panel value changes
  const values = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // The store owns open/collapsed state so it can be driven programmatically.
  const storeOpen = useSyncExternalStore(subscribe, getOpenSnapshot, getOpenSnapshot);
  const isOpen = storeOpen ?? defaultOpen;
  const hintTipSeen = useSyncExternalStore(subscribeHints, getHintTipSeen, getServerHintTipSeen);

  useEffect(() => {
    DialStore.initPanelOpen(panel.id, defaultOpen);
  }, [panel.id, defaultOpen]);

  const handleOpenChange = useCallback((open: boolean) => {
    DialStore.setPanelOpen(panel.id, open);
    onOpenChange?.(open);
  }, [onOpenChange, panel.id]);

  const renderControls = () => (
    <>
      <VersionGallery panelId={panel.id} theme={theme} />
      <ControlRenderer
        panelId={panel.id}
        controls={panel.controls}
        values={values}
        openFolder={accordion ? resolveOpenFolder(panel.controls, openFolder) : undefined}
        onOpenFolderChange={onOpenFolderChange}
        animateControls
      />
      {!hintTipSeen && (
        <p className="dialkit-hint-tip">
          Hold <kbd className="dialkit-hint-tip-key">H</kbd> over a control to see what it does.
        </p>
      )}
    </>
  );

  // Save changes (while dialkit/vite is connected) and Copy prompt.
  const toolbar = (
    <>
      <SourceActions panelId={panel.id} hookName="useDialKit" />
      {toolbarExtra}
    </>
  );

  if (variant === 'section') {
    return (
      <Folder title={panel.name} open={isOpen} onOpenChange={handleOpenChange} toolbar={toolbar}>
        {renderControls()}
      </Folder>
    );
  }

  return (
    <div className="dialkit-panel-wrapper">
      <Folder title={panel.name} open={isOpen} isRoot={true} inline={inline} onOpenChange={handleOpenChange} toolbar={toolbar}>
        {renderControls()}
      </Folder>
    </div>
  );
}
