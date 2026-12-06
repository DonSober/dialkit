/** Give `node` a native tooltip of `text` only while an ellipsis is cutting it off. */
declare function syncTruncatedTitle(node: HTMLElement | null | undefined, text: string): void;

export { syncTruncatedTitle };
