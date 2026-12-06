/** The focused element, looked up from `from`'s own tree and followed down through open shadow roots. */
declare function getActiveElement(from?: Node | null): Element | null;
/** Whether the event started inside any of `nodes`, seen through open shadow roots. */
declare function eventWithin(event: Event, ...nodes: Array<Node | null | undefined>): boolean;
/** The element the event really started on, rather than the shadow host it was retargeted to. */
declare function eventOrigin(event: Event): Element | null;
/** Calls `outside` when focus lands outside `nodes`. Focus moving within one shadow root never
 * reaches document, so this also listens on every shadow root enclosing them. */
declare function onFocusOutside(nodes: Array<Node | null | undefined>, outside: () => void): () => void;
/** Where a page-level popup mounts: the trigger's shadow root, so it keeps that root's styles, else body. */
declare function getPopupContainer(trigger: Node | null | undefined): HTMLElement | ShadowRoot;

export { eventOrigin, eventWithin, getActiveElement, getPopupContainer, onFocusOutside };
