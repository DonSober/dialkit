// src/dom-root.ts
function getActiveElement(from) {
  const root = from?.getRootNode();
  let active = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}
function eventWithin(event, ...nodes) {
  const path = event.composedPath();
  return nodes.some((node) => node != null && path.includes(node));
}
function eventOrigin(event) {
  const origin = event.composedPath()[0] ?? event.target;
  return origin instanceof Element ? origin : null;
}
function onFocusOutside(nodes, outside) {
  const roots = /* @__PURE__ */ new Set([document]);
  for (const node of nodes) {
    let root = node?.getRootNode();
    while (root instanceof ShadowRoot) {
      roots.add(root);
      root = root.host.getRootNode();
    }
  }
  const focusin = (event) => {
    if (!eventWithin(event, ...nodes)) outside();
  };
  roots.forEach((root) => root.addEventListener("focusin", focusin));
  return () => roots.forEach((root) => root.removeEventListener("focusin", focusin));
}
function getPopupContainer(trigger) {
  const root = trigger?.getRootNode();
  return root instanceof ShadowRoot ? root : document.body;
}
export {
  eventOrigin,
  eventWithin,
  getActiveElement,
  getPopupContainer,
  onFocusOutside
};
//# sourceMappingURL=dom-root.js.map