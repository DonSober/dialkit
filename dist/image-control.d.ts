import { I as ImageOption } from './DialStore-wCNHB6K3.js';
import './dial-pad.js';
import './anchor.js';
import './background.js';

type ImageControlProps = {
    label: string;
    value: string;
    options?: ImageOption[];
    onChange: (value: string) => void;
    hint?: string;
};
type NamedImage = {
    value: string;
    label: string;
};
declare function imageLabel(value: string): string;
declare function imageOptions(options?: ImageOption[], uploaded?: NamedImage[], value?: string): NamedImage[];
/** Shared picker so selection, uploads, focus, and positioning match in every framework. */
declare function mountImageControl(host: HTMLElement, initial: ImageControlProps, presentation?: 'popover' | 'inline'): {
    update(next: ImageControlProps): void;
    destroy(): void;
};

export { type ImageControlProps, imageLabel, imageOptions, mountImageControl };
