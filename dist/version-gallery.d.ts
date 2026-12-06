import { M as Mounted } from './dom-BIY5T0ug.js';

/**
 * @deprecated Ignored: panels always show the version gallery. `'menu'` was removed
 * in 2.3; the type stays so code that passes `versions` keeps building.
 */
type DialVersions = 'menu' | 'thumbnails';
/** Says once per page that `versions="menu"` is ignored now. */
declare function warnVersionsMenu(versions: unknown): void;
interface VersionGalleryProps {
    panelId: string;
    theme?: 'light' | 'dark' | 'system';
}
declare function mountVersionGallery(host: HTMLElement, initial: VersionGalleryProps): Mounted<VersionGalleryProps>;

declare function deleteVersion(panelId: string, key: string): void;

export { type DialVersions, type VersionGalleryProps, deleteVersion, mountVersionGallery, warnVersionsMenu };
