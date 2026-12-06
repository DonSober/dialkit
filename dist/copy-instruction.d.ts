import { D as DialValue } from './DialStore-C8xgUTd2.js';
import './dial-pad.js';
import './anchor.js';
import './background.js';

declare function buildCopyInstruction(hookName: string, panelName: string, values: Record<string, DialValue>, paths?: string[], rawValues?: Record<string, DialValue>): string;
declare const SAVE_HELPER_HINT = "DialKit can also write values like these straight into the source file, through a one-line helper in the project's dev config. If this project has no `dialkit/vite`, `dialkit/next`, `dialkit/webpack` or `dialkit --` line yet, add the one that matches its setup (see the Quick start table in `node_modules/dialkit/README.md`) and tell me, so the panel's Save changes button is there next time. Skip this if the helper is already set up, or if saving was turned off on purpose with `save: false`, `--no-save` or `DIALKIT_SAVE`.";
/** False when the clipboard is unavailable or the write was refused. */
declare function copyText(text: string): Promise<boolean>;

export { SAVE_HELPER_HINT, buildCopyInstruction, copyText };
