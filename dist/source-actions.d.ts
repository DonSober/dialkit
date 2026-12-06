import { D as DialValue } from './DialStore-wCNHB6K3.js';
import { M as Mounted } from './dom-BIY5T0ug.js';
import './dial-pad.js';
import './anchor.js';
import './background.js';

interface SourceActionsProps {
    panelId: string;
    /** The declaring call named in the Copy prompt: useDialKit, createDialTimeline, ... */
    hookName: string;
    /** Shapes values for the Copy prompt (the timeline dock's normalizeTimelineValuesForCopy). */
    normalizeCopy?: (values: Record<string, DialValue>) => Record<string, DialValue>;
    /** 'toolbar' (default): the panel toolbar row. 'dock': icon buttons. */
    layout?: 'toolbar' | 'dock';
}
/**
 * Mounts the buttons, and a visually hidden status region, into `host` (styled
 * `display: contents`, so the buttons sit in the host's parent row).
 */
declare function mountSourceActions(host: HTMLElement, initial: SourceActionsProps): Mounted<SourceActionsProps>;

export { type SourceActionsProps, mountSourceActions };
