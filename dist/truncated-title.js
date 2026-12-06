// src/truncated-title.ts
function syncTruncatedTitle(node, text) {
  if (!node) return;
  if (node.scrollWidth > node.clientWidth) node.title = text;
  else node.removeAttribute("title");
}
export {
  syncTruncatedTitle
};
//# sourceMappingURL=truncated-title.js.map