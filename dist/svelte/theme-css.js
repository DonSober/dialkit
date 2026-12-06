// Auto-generated from src/styles/theme.css — do not edit
export const themeCSS = `@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap');

/* Dialkit Theme - Dark glassmorphic design */
.dialkit-root {
  position: relative;

  /* Surfaces */
  --dial-surface: rgba(255, 255, 255, 0.03);
  --dial-surface-hover: rgba(255, 255, 255, 0.06);
  --dial-surface-active: rgba(255, 255, 255, 0.08);
  --dial-surface-subtle: rgba(255, 255, 255, 0.04);

  /* Dividers - under the panel header and between folders */
  --dial-divider: rgba(255, 255, 255, 0.06);
  /* Folders inside folders get dashed dividers, so the depth reads at a glance */
  --dial-nested-line-dash: 8px;
  --dial-nested-line-gap: 4px;
  --dial-nested-line-image: repeating-linear-gradient(90deg, var(--dial-divider) 0 var(--dial-nested-line-dash), transparent 0 calc(var(--dial-nested-line-dash) + var(--dial-nested-line-gap))) 1;

  /* Text hierarchy - 3 levels */
  --dial-text-root: #FFFFFF;   /* Root title */
  --dial-text-section: rgba(255, 255, 255, 0.7); /* Section titles + carets */
  --dial-text-label: rgba(255, 255, 255, 0.6);   /* Input labels */
  --dial-text-focus: #ffffff;

  /* Legacy aliases */
  --dial-text-primary: rgba(255, 255, 255, 0.95);
  --dial-text-secondary: rgba(255, 255, 255, 0.6);
  --dial-text-tertiary: rgba(255, 255, 255, 0.4);

  /* Borders */
  --dial-border: rgba(255, 255, 255, 0.1);
  --dial-border-hover: rgba(255, 255, 255, 0.15);
  --dial-focus-ring: rgba(255, 255, 255, 0.6);
  /* Quiet button fill (Copy prompt beside Save changes): text colour mixed into transparent. */
  --dial-quiet-fill: 7%;

  /* Timeline clips are light by default; light themes add a dark tint so
     their shape stays distinct from the lane without replacing custom hues. */
  --dial-timeline-clip-overlay: transparent;

  /* Glassmorphic panel */
  --dial-glass-bg: #0d0d0d;
  --dial-dropdown-bg: #1a1a1a;
  --dial-backdrop-blur: 20px;
  --dial-radius: 8px;
  --dial-row-height: 36px;
  --dial-row-gap: 6px;
  --dial-preset-list-height: 156px; /* Four rows of a transition's presets; a longer list scrolls */
  --dial-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  --dial-shadow-collapsed: 0 4px 16px rgba(0, 0, 0, 0.25);
  --dial-shadow-dropdown: 0 8px 24px rgba(0, 0, 0, 0.4);

  /* Hints */
  --dial-hint-max-width: 255px;
  --dial-hint-dim: 0.7; /* How much the rest of the panel fades while a hint shows: 0 none, 1 hidden */

  /* Transparency checkerboard, in the tones of the surface it sits on */
  --dial-checker-a: #262626;
  --dial-checker-b: #333333;
  --dial-checker: repeating-conic-gradient(var(--dial-checker-b) 0% 25%, var(--dial-checker-a) 0% 50%) 0 0 / 8px 8px;

  /* Fonts */
  font-family: system-ui, -apple-system, 'SF Pro Display', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.dialkit-panel {
  position: fixed;
  z-index: 9999;
  max-height: calc(100vh - 32px);
  overflow: visible;
}

/* Inline mode */
.dialkit-root[data-mode="inline"] {
  max-height: 100%;
}

.dialkit-panel[data-mode="inline"] {
  position: static;
  z-index: auto;
  max-height: inherit;
  height: auto;
  overflow: visible;
}

.dialkit-panel-inner {
  box-sizing: border-box;
  background: var(--dial-glass-bg);
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
  padding: 10px 12px;
  transform: translateZ(0);
  transform-origin: var(--dial-origin-y, top) var(--dial-origin-x, right);
}

.dialkit-panel[data-origin-x="left"] {
  --dial-origin-x: left;
}

.dialkit-panel[data-origin-x="right"] {
  --dial-origin-x: right;
}

.dialkit-panel[data-origin-y="top"] {
  --dial-origin-y: top;
}

.dialkit-panel[data-origin-y="bottom"] {
  --dial-origin-y: bottom;
}

.dialkit-panel[data-position="top-left"] .dialkit-panel-inner {
  max-height: calc(100vh - 80px);
  overflow-y: auto;
}


.dialkit-panel-inner[data-collapsed="true"] {
  transform-origin: center;
  border-radius: 50%;
  padding: 12px;
  box-sizing: border-box;
}

.dialkit-panel-inner[data-collapsed="true"] .dialkit-panel-header {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.dialkit-panel-inner[data-collapsed="true"] .dialkit-folder-title-row {
  display: none;
}

.dialkit-panel-inner[data-collapsed="true"] .dialkit-folder-header-top {
  justify-content: center;
  padding: 0;
}

.dialkit-panel-inner::-webkit-scrollbar {
  display: none;
}

.dialkit-panel-inner {
  -ms-overflow-style: none;
  scrollbar-width: none;
  overflow-anchor: none;
}

.dialkit-panel-inner[data-folding="true"]:not(.dialkit-panel-inline) {
  height: var(--dial-panel-fold-height) !important;
}

/* Put the top inset inside the sticky header so it never scrolls away. */
.dialkit-panel-inner:not([data-collapsed="true"]) {
  padding-top: 0;
}

.dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header {
  position: sticky;
  top: 0;
  z-index: 3;
  padding-top: 10px;
  background: var(--dial-glass-bg);
}

/* Cover the side gutters too, including when a section pushes its header up. */
.dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header::before,
.dialkit-panel .dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header::before {
  content: '';
  position: absolute;
  inset: 0 -12px;
  z-index: -1;
  background: var(--dial-glass-bg);
  pointer-events: none;
}

/* The cover stops at the padding box, so a header's bottom border would leave
   the gutters open beside it. */
.dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header,
.dialkit-panel .dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header {
  box-shadow: -12px 0 var(--dial-glass-bg), 12px 0 var(--dial-glass-bg);
}

.dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header .dialkit-panel-icon {
  right: 0;
}

.dialkit-panel-inline {
  width: 100%;
  height: auto;
  max-height: inherit;
  /* Use the host's scroll container so sticky headers also work when embedded. */
  overflow: visible;
  box-shadow: none;
  border-radius: 0;
  border: none;
  box-sizing: border-box;
}

.dialkit-panel[data-mode="inline"] .dialkit-panel-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: inherit;
  height: auto;
}

/* Position variants */
.dialkit-panel[data-position="top-right"] {
  top: 16px;
  right: 16px;
}

.dialkit-panel[data-position="top-left"] {
  top: 16px;
  left: 16px;
}

.dialkit-panel[data-position="bottom-right"] {
  bottom: 16px;
  right: 16px;
}

.dialkit-panel[data-position="bottom-left"] {
  bottom: 16px;
  left: 16px;
}

/* Folder */
.dialkit-folder {
  padding-bottom: 8px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--dial-divider);
}

.dialkit-folder-root {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.dialkit-panel-header {
  padding-bottom: 6px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--dial-divider);
}

/* A panel that starts with a folder shares the header's divider. */
.dialkit-folder-root > .dialkit-panel-header:has(+ .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder:first-child, + .dialkit-folder-content > .dialkit-folder-inner > .dialkit-control-wrapper:first-child > .dialkit-folder) {
  margin-bottom: 0;
}

.dialkit-panel:not([data-mode="inline"]) .dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header {
  cursor: grab;
}

.dialkit-panel:not([data-mode="inline"]) .dialkit-panel-inner:not([data-collapsed="true"]) > .dialkit-folder-root > .dialkit-panel-header:active {
  cursor: grabbing;
}

.dialkit-panel:not([data-mode="inline"]) .dialkit-panel-inner:not([data-collapsed="true"]) .dialkit-panel-icon {
  color: var(--dial-text-label);
  opacity: 0.6;
}

.dialkit-panel:not([data-mode="inline"]) .dialkit-panel-icon {
  cursor: pointer;
}

.dialkit-folder-header {
  cursor: pointer;
  user-select: none;
}

.dialkit-folder-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0 8px 0;
}


.dialkit-folder-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dial-text-section);
  letter-spacing: -0.01em;
  transform: translateY(-0.5px);
  transition: color 0.15s;
}

.dialkit-folder-title-root {
  font-size: 15px;
  font-weight: 600;
  color: var(--dial-text-root);
  transform: translateZ(0);
}

.dialkit-folder-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
}

.dialkit-folder-copy {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
}

.dialkit-folder-copy svg {
  width: 14px;
  height: 14px;
  color: var(--dial-text-section);
}

.dialkit-folder-icon {
  width: 20px;
  height: 20px;
  padding: 2px;
  box-sizing: border-box;
  flex-shrink: 0;
  color: var(--dial-text-label);
  opacity: 0.6;
}

/* A folder's reset button (\`_reset\` folders, springs, transitions) follows
   the title, outside the header's toggle. The header becomes a grid, and
   its toggle spans every column. */
.dialkit-folder-header:has(> .dialkit-folder-reset) {
  display: grid;
  grid-template-columns: minmax(0, max-content) auto 1fr;
  align-items: center;
  column-gap: 4px;
}

.dialkit-folder-header:has(> .dialkit-folder-reset) > .dialkit-folder-header-top {
  grid-area: 1 / 1 / 2 / -1;
  display: grid;
  grid-template-columns: subgrid;
}

.dialkit-folder-header:has(> .dialkit-folder-reset) > .dialkit-folder-header-top > .dialkit-folder-icon {
  grid-column: 3;
  justify-self: end;
}

.dialkit-folder-reset {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  padding: 3px;
  box-sizing: border-box;
  background: transparent;
  border: none;
  border-radius: 5px;
  color: var(--dial-text-tertiary);
  grid-area: 1 / 2;
  cursor: pointer;
  /* An icon beside a title centres on its lowercase letters, where a word
     looks centred, not on its capitals: half a cap height minus half an x
     height lower, in the title's font, not the header's own. It also
     follows the title's 0.5px lift. */
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  translate: 0 calc(0.5cap - 0.5ex - 0.54px);
  /* Motion's spring (visualDuration 0.2, bounce 0.35), written as a CSS curve. */
  --dial-folder-reset-spring: 453ms linear(0.0000, 0.0473, 0.1532, 0.2693, 0.4153, 0.5580, 0.6874, 0.7979, 0.8756, 0.9467, 0.9980, 1.0323, 1.0526, 1.0612, 1.0635, 1.0601, 1.0531, 1.0443, 1.0363, 1.0273, 1.0192, 1.0123, 1.0067, 1.0031, 0.9999, 0.9978, 0.9966, 0.9960, 0.9960, 0.9962, 0.9967, 0.9972, 0.9978, 0.9983, 0.9988, 0.9993, 0.9996, 0.9999, 1.0000, 1.0001, 1.0000);
  transition: color 0.15s, background 0.15s, opacity 140ms ease-out, scale var(--dial-folder-reset-spring), rotate var(--dial-folder-reset-spring), visibility 0s;
}

.dialkit-folder-reset:hover,
.dialkit-folder-reset:focus-visible {
  color: var(--dial-text-focus);
  background: var(--dial-surface-hover);
}

/* The button turns in the way its arrow points (counter-clockwise, an undo)
   and, once the values are back, keeps turning that way as it leaves. The
   fade is quick and plain; only the turn and the scale spring. */
.dialkit-folder-reset[data-changed="false"] {
  visibility: hidden;
  opacity: 0;
  scale: 0.6;
  rotate: -180deg;
  pointer-events: none;
  transition: color 0.15s, background 0.15s, opacity 180ms ease-in, scale var(--dial-folder-reset-spring), rotate var(--dial-folder-reset-spring), visibility 0s linear 180ms;
}

.dialkit-folder-reset[data-changed="true"] {
  animation: dialkit-folder-reset-in var(--dial-folder-reset-spring);
}

@keyframes dialkit-folder-reset-in {
  from { opacity: 0; scale: 0.6; rotate: 180deg; }
  30% { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-folder-reset, .dialkit-folder-reset[data-changed="false"] { rotate: none; animation: none; }
}

.dialkit-folder-reset svg {
  width: 100%;
  height: 100%;
}

.dialkit-panel-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 16px;
  height: 16px;
  color: var(--dial-text-focus);
  z-index: 1;
}

.dialkit-folder-content {
  will-change: transform;
}

/* Clip layout overflow as well as paint while a folder folds. A clip-path alone
   leaves its full contents in the outer scroll range until they unmount. */
.dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-content {
  overflow-y: clip;
}

.dialkit-folder-inner {
  display: flex;
  flex-direction: column;
  gap: var(--dial-row-gap);
  padding-bottom: 10px;
}

/* Panels wrap each control so it can slide in and out; the wrapper lays out
   its control as the folder would. While it slides, the wrapper clips its
   control at full size instead of squeezing it. */
.dialkit-control-wrapper {
  display: flex;
  flex-direction: column;
}

.dialkit-control-wrapper > * {
  flex-shrink: 0;
}

/* Non-root folders - top & bottom HR dividers */
.dialkit-folder:not(.dialkit-folder-root) {
  border-top: 1px solid var(--dial-divider);
  border-bottom: 1px solid var(--dial-divider);
  margin-top: 4px;
  margin-bottom: 4px;
  padding-bottom: 0;
}

/* Folders inside folders - dashed dividers. A panel section's own folders keep
   solid ones. Same specificity as above, so the rules below still remove
   shared and trailing dividers. */
:where(.dialkit-folder:not(.dialkit-folder-root):not(.dialkit-folder-section)) .dialkit-folder:not(.dialkit-folder-root) {
  border-top-style: dashed;
  border-bottom-style: dashed;
  border-image: var(--dial-nested-line-image);
}

/* The hint tip (.dialkit-hint-tip) can follow a panel's last folder or row.
   It draws its own divider, so what comes before it still counts as last. */
.dialkit-folder:not(.dialkit-folder-root):nth-last-child(1 of :not(.dialkit-hint-tip)):not(.dialkit-control-wrapper > *),
.dialkit-control-wrapper:nth-last-child(1 of :not(.dialkit-hint-tip)) > .dialkit-folder {
  border-bottom: none;
  margin-bottom: 0;
}

/* Adjacent non-root folders collapse gap and share a single divider */
.dialkit-folder:not(.dialkit-folder-root) + .dialkit-folder:not(.dialkit-folder-root),
.dialkit-control-wrapper:has(> .dialkit-folder) + .dialkit-control-wrapper > .dialkit-folder {
  margin-top: -10px;
  border-top: none;
}

/* Non-root folder header - match row height */
.dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header {
  height: var(--dial-row-height);
  padding: 0;
}

.dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header > .dialkit-folder-header-top {
  padding: 0;
  height: 100%;
}

.dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header:hover :is(.dialkit-folder-title, .dialkit-folder-icon) {
  color: var(--dial-text-focus);
}

/* Root folder inner needs no extra bottom padding */
.dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner {
  padding-bottom: 0;
}

/* The last folder of a panel ends on the panel's own bottom padding. */
.dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder:nth-last-child(1 of :not(.dialkit-hint-tip)) > .dialkit-folder-content > .dialkit-folder-inner,
.dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-control-wrapper:nth-last-child(1 of :not(.dialkit-hint-tip)) > .dialkit-folder > .dialkit-folder-content > .dialkit-folder-inner {
  padding-bottom: 0;
}

/* A folder that ends with a folder ends on that folder's own spacing. */
.dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-content > .dialkit-folder-inner:has(> .dialkit-folder:nth-last-child(1 of :not(.dialkit-hint-tip)), > .dialkit-control-wrapper:nth-last-child(1 of :not(.dialkit-hint-tip)) > .dialkit-folder) {
  padding-bottom: 0;
}

/* A folder that comes first shares the panel header's divider. */
.dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder:first-child,
.dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-control-wrapper:first-child > .dialkit-folder {
  border-top: none;
  margin-top: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-panel-inner:not([data-collapsed="true"]) {
  padding: 0 12px;
}

.dialkit-panel[data-multiple="true"] .dialkit-panel-inner:not([data-collapsed="true"]) .dialkit-panel-icon {
  top: 14px;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-panel-header {
  padding-top: 0;
  padding-bottom: 0;
  margin-bottom: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-panel-header > .dialkit-folder-header-top,
.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder > .dialkit-folder-header > .dialkit-folder-header-top {
  height: 44px;
  padding: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder > .dialkit-folder-header {
  height: auto;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner {
  gap: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder {
  margin: 0;
  padding-bottom: 0;
  border-top: 1px solid var(--dial-divider);
  border-bottom: none;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder > .dialkit-folder-header .dialkit-folder-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  color: var(--dial-text-root);
  transform: translateZ(0);
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder > .dialkit-folder-header > .dialkit-folder-reset {
  font-size: 15px;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-title-root {
  line-height: 20px;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder:first-child {
  border-top: none;
  margin-top: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder + .dialkit-folder {
  margin-top: 0;
}

.dialkit-panel[data-multiple="true"] .dialkit-folder-root > .dialkit-folder-content > .dialkit-folder-inner > .dialkit-folder > .dialkit-folder-content > .dialkit-folder-inner {
  padding-top: 0;
  padding-bottom: 12px;
}

/* Every folder header pins below the headers above it and leaves with its
   folder. Each folder hands its content the height of the stack so far,
   with a row for the divider under its header. The first headers tuck under
   the panel title's bottom row, so the title's border is the line above them. */
.dialkit-folder-root {
  --dial-folder-stack-height: max(0px, calc(var(--dial-panel-header-height, 0px) - 1px));
}

.dialkit-folder:not(.dialkit-folder-root) {
  --dial-folder-stack-height: calc(var(--dial-folder-header-top) + var(--dial-row-height) + 1px);
}

.dialkit-folder.dialkit-folder-section {
  --dial-folder-stack-height: calc(var(--dial-folder-header-top) + var(--dial-panel-header-height, 0px));
}

.dialkit-folder-content {
  --dial-folder-header-top: var(--dial-folder-stack-height);
}

.dialkit-panel .dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header {
  position: sticky;
  top: var(--dial-folder-header-top);
  z-index: 2;
  background: var(--dial-glass-bg);
}

.dialkit-panel .dialkit-folder.dialkit-folder-section > .dialkit-folder-header {
  height: auto;
}

.dialkit-folder-section {
  --dial-section-header-height: calc(44px + var(--dial-row-height) + 10px);
}

/* A pinned header keeps its folder's divider, which scrolls away with the
   folder's border: the line sits 1px above the header, on that border at rest
   and in the row between it and the header above once pinned. Its shadow
   also paints the row above in the panel's colour: when the folder follows
   a pinned header, that row holds the header's own divider, which this line
   replaces instead of doubling. */
.dialkit-panel .dialkit-folder:not(.dialkit-folder-root, .dialkit-folder-section) > .dialkit-folder-header::after {
  content: '';
  position: absolute;
  top: -1px;
  left: 0;
  right: 0;
  border-top: 1px solid var(--dial-divider);
  background: var(--dial-glass-bg);
  box-shadow: 0 -1px var(--dial-glass-bg), -12px 0 var(--dial-glass-bg), 12px 0 var(--dial-glass-bg);
  pointer-events: none;
}

/* A nested folder's line is dashed, like its border. */
.dialkit-panel :where(.dialkit-folder:not(.dialkit-folder-root):not(.dialkit-folder-section)) .dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header::after {
  border-top-style: dashed;
  border-image: var(--dial-nested-line-image);
}

/* Keyboard navigation must reveal controls below both pinned header rows. */
.dialkit-folder-inner :is(button, input, textarea, [tabindex]) {
  scroll-margin-top: calc(var(--dial-panel-header-height, 0px) + var(--dial-section-header-height, 0px) + var(--dial-row-gap));
}

/* In a panel, fade rows into each pinned header while it is pinned, and into
   the bottom edge while more rows sit below, as the headers pin only there.
   CSS scroll-state queries drive the fades; where they are missing,
   observeScrollFades (panel-size.ts) sets the same marks. Each fade runs
   28px from 70% of the panel colour, so rows show a little through it. The
   sizes are set only on an open panel: a collapsed one keeps no fade that
   could make it scroll. */
.dialkit-panel .dialkit-panel-inner:not([data-collapsed="true"]) {
  --dial-scroll-fade: 28px;
  --dial-scroll-fade-color: color-mix(in srgb, var(--dial-glass-bg) 70%, transparent);
}

.dialkit-panel .dialkit-panel-inner:not([data-collapsed="true"]),
.dialkit-panel .dialkit-panel-inner:not([data-collapsed="true"]) .dialkit-folder-header {
  container-type: scroll-state;
}

/* The fade hangs from the header, which is the sticky box, so it also
   covers the headers pinned below it. It starts on the header's last row,
   so a scroll that stops between two pixels leaves no row uncovered. */
.dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::before,
.dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::after {
  content: '';
  position: absolute;
  top: calc(100% - 1px);
  opacity: 0;
  transition: opacity 0.15s;
  pointer-events: none;
}

.dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::after {
  left: -12px;
  right: -12px;
  height: var(--dial-scroll-fade);
  background: linear-gradient(var(--dial-scroll-fade-color), transparent);
}

/* The folder's divider on the fade's first row, over the fade and as wide
   as the folder's own border, which it stands in for. */
.dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::before {
  z-index: 1;
  left: 0;
  right: 0;
  border-top: 1px solid var(--dial-divider);
}

/* Under a pinned header the line is dashed, like a nested divider: the
   rows passing under it belong to the folder it heads. */
.dialkit-panel .dialkit-folder:not(.dialkit-folder-root) > .dialkit-folder-header > .dialkit-folder-header-top::before {
  border-top-style: dashed;
  border-image: var(--dial-nested-line-image);
}

/* The panel title keeps its own border and fades below it. */
.dialkit-panel .dialkit-panel-header > .dialkit-folder-header-top::before {
  display: none;
}

.dialkit-panel .dialkit-panel-header > .dialkit-folder-header-top::after {
  top: calc(100% + 1px);
}

/* A container query adds no weight, so the shown rules repeat the hidden
   rule's selector. */
@container scroll-state(stuck: top) {
  .dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::before,
  .dialkit-panel .dialkit-folder-header > .dialkit-folder-header-top::after {
    opacity: 1;
  }
}

.dialkit-panel .dialkit-folder-header[data-stuck] > .dialkit-folder-header-top::before,
.dialkit-panel .dialkit-folder-header[data-stuck] > .dialkit-folder-header-top::after {
  opacity: 1;
}

.dialkit-panel .dialkit-panel-inner:not([data-collapsed="true"], .dialkit-panel-inline) > .dialkit-folder-root::after {
  content: '';
  display: block;
  position: sticky;
  z-index: 1;
  height: var(--dial-scroll-fade);
  /* Sticky boxes stop at the panel's padding; reach through it to the edge. */
  bottom: -10px;
  margin: calc(var(--dial-scroll-fade) * -1) -12px 0;
  background: linear-gradient(transparent, var(--dial-scroll-fade-color));
  opacity: 0;
  transition: opacity 0.15s;
  pointer-events: none;
}

.dialkit-panel[data-multiple="true"] .dialkit-panel-inner:not([data-collapsed="true"], .dialkit-panel-inline) > .dialkit-folder-root::after {
  bottom: 0;
}

@container scroll-state(scrollable: bottom) {
  .dialkit-panel .dialkit-panel-inner:not([data-collapsed="true"], .dialkit-panel-inline) > .dialkit-folder-root::after {
    opacity: 1;
  }
}

.dialkit-panel .dialkit-panel-inner[data-more]:not([data-collapsed="true"], .dialkit-panel-inline) > .dialkit-folder-root::after {
  opacity: 1;
}

.dialkit-folder.dialkit-folder-section > .dialkit-folder-header > .dialkit-folder-header-top {
  height: var(--dial-row-height);
}

.dialkit-panel-section-toolbar-clip {
  overflow-y: clip;
}

.dialkit-folder-section > .dialkit-folder-header > .dialkit-panel-section-toolbar-clip > .dialkit-panel-section-toolbar {
  padding-top: 4px;
  padding-bottom: var(--dial-row-gap);
  box-sizing: content-box;
}

.dialkit-panel-toolbar:empty,
.dialkit-panel-section-toolbar:empty {
  display: none;
}

/* Content spacing handled by folder-inner gap */


/* Slider */
.dialkit-slider-wrapper {
  position: relative;
  height: var(--dial-row-height);
}

.dialkit-slider {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  user-select: none;
  overflow: hidden;
  background: var(--dial-surface);
  border-radius: var(--dial-radius);
  touch-action: none;
  /* Label and value sit in a row, so a long label truncates instead of running into the value. */
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px 0 10px;
  box-sizing: border-box;
}

.dialkit-slider-hashmarks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.dialkit-slider-hashmark {
  position: absolute;
  top: 50%;
  width: 1px;
  height: 8px;
  border-radius: 999px;
  transform: translateX(-50%) translateY(-50%);
  background: rgba(255, 255, 255, 0);
  transition: background 200ms;
}

.dialkit-slider-active .dialkit-slider-hashmark {
  background: var(--dial-border-hover);
}

.dialkit-slider-active .dialkit-slider-value {
  color: var(--dial-text-focus);
}

.dialkit-slider-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--dial-surface-active);
  transition: background 0.15s;
  pointer-events: none;
}

.dialkit-slider-active .dialkit-slider-fill {
  background: var(--dial-border-hover);
}

.dialkit-slider-handle {
  position: absolute;
  top: 50%;
  width: 3px;
  height: 20px;
  border-radius: 999px;
  background: var(--dial-text-primary);
  pointer-events: none;
}

.dialkit-slider-label {
  position: relative;
  min-width: 0;
  transform: translateY(-0.5px);
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  pointer-events: none;
  transition: color 0.15s;
  display: flex;
  align-items: center;
}

.dialkit-slider-label-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  /* Hoverable for the full-label tooltip; presses still bubble to the track. */
  pointer-events: auto;
}

.dialkit-slider-label .dialkit-shortcut-pill {
  flex-shrink: 0;
}

.dialkit-slider-value {
  position: relative;
  flex-shrink: 0;
  margin-left: auto;
  transform: translateY(0.5px);
  font-size: 13px;
  font-weight: 500;
  font-family: 'Geist Mono', monospace;
  color: var(--dial-text-label);
  pointer-events: auto;
  transition: color 0.15s, border-color 0.15s;
  border-bottom: 1px solid transparent;
  padding-bottom: 1px;
}

.dialkit-slider-unit {
  color: var(--dial-text-tertiary);
}

.dialkit-slider-unit[data-spaced] {
  margin-left: 2px;
}

/* A value ready for typing, and its input, take a box 4px inside the row,
   with the text 8px from its right edge, where the value sits at rest. The
   input fits what is typed in it (pointer-focus.ts sets its width). */
.dialkit-slider-input {
  top: 4px;
  right: 4px;
  height: calc(100% - 8px);
  transform: none;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  padding: 0 8px 1px;
  border-bottom: 0 solid transparent;
  border-radius: max(0px, calc(var(--dial-radius) - 4px));
}

/* Since 2.2 the resting value sits in the row's flex flow, so the editable
   state grows its box outward with negative margins and the text stays put. */
.dialkit-slider-value-editable {
  display: flex;
  align-items: center;
  align-self: stretch;
  margin-top: 4px;
  margin-bottom: 4px;
  margin-right: -8px;
  padding: 0 8px 1px;
  transform: none;
  border-bottom: 0 solid transparent;
  border-radius: max(0px, calc(var(--dial-radius) - 4px));
}

.dialkit-slider-input {
  position: absolute;
  box-sizing: content-box;
  height: calc(100% - 9px);
  width: 4ch;
  min-width: 1ch;
  font-size: 13px;
  font-weight: 500;
  font-family: 'Geist Mono', monospace;
  color: var(--dial-text-label);
  background: transparent;
  border: none;
  outline: none;
  text-align: right;
}

.dialkit-slider-input:focus {
  color: var(--dial-text-focus);
}

/* Segmented Control */
.dialkit-segmented {
  position: relative;
  display: flex;
  padding: 2px;
  background: transparent;
  border-radius: var(--dial-radius);
}

.dialkit-segmented-pill {
  position: absolute;
  top: 2px;
  bottom: 2px;
  background: var(--dial-surface-active);
  /* 4px inside the row on every side, so 4px less round than the row. */
  border-radius: max(0px, calc(var(--dial-radius) - 4px));
  z-index: 0;
  pointer-events: none;
}

.dialkit-segmented-button {
  position: relative;
  z-index: 1;
  flex: 0 0 auto;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: center;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.15s;
}

.dialkit-segmented-button[data-active="true"] {
  color: var(--dial-text-primary);
}

.dialkit-segmented-button[data-active="false"] {
  color: var(--dial-text-label);
}

.dialkit-segmented-button:hover {
  color: var(--dial-text-primary);
}

/* Toggle */
.dialkit-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: var(--dial-surface);
  border-radius: var(--dial-radius);
  cursor: pointer;
  user-select: none;
  transition: background 0.15s;
}

.dialkit-toggle:hover {
  background: var(--dial-surface-hover);
}

.dialkit-toggle-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  transition: color 0.15s;
}

.dialkit-toggle[data-checked="true"] .dialkit-toggle-label {
  color: var(--dial-text-primary);
}

.dialkit-toggle-track {
  width: 36px;
  height: 20px;
  border-radius: 10px;
  background: var(--dial-surface-active);
  transition: background 0.2s;
  position: relative;
}

.dialkit-toggle[data-checked="true"] .dialkit-toggle-track {
  background: var(--dial-border-hover);
}

.dialkit-toggle-thumb {
  position: absolute;
  top: 2px;
  width: 16px;
  height: 16px;
  border-radius: 8px;
  background: var(--dial-text-primary);
}

/* Button Group */
.dialkit-button-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dialkit-button {
  flex: 1;
  padding: 10px 16px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-secondary);
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.dialkit-button:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}

.dialkit-button:active {
  background: var(--dial-surface-active);
}

/* Labeled Control Row (label + control side by side) */
.dialkit-labeled-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: var(--dial-row-height);
  padding: 2px 10px 2px 12px;
  background: var(--dial-surface);
  border-radius: var(--dial-radius);
}

.dialkit-labeled-control-label {
  display: flex;
  align-items: center;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  flex-shrink: 0;
  line-height: 17px;
}

.dialkit-labeled-control .dialkit-segmented {
  flex-shrink: 0;
  /* The track fills the row's height and ends 2px from its right edge, so
     the pill keeps the same 4px inset on every side. */
  align-self: stretch;
  margin-right: -8px;
}

/* Without a row label, equal segments fill the row. */
.dialkit-labeled-control[data-hide-label="true"] {
  padding: 2px;
}

.dialkit-labeled-control[data-hide-label="true"] .dialkit-segmented {
  flex: 1;
  min-width: 0;
  margin-right: 0;
}

.dialkit-labeled-control[data-hide-label="true"] .dialkit-segmented-button {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialkit-segmented-icon {
  display: block;
  width: 16px;
  height: 16px;
  margin: 0 auto;
}

.dialkit-action-button {
  width: 160px;
  flex-shrink: 0;
  padding: 10px 16px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-secondary);
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.dialkit-action-button:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}

.dialkit-action-button:active {
  background: var(--dial-surface-active);
}

.dialkit-actions-group {
  align-items: flex-start;
}

.dialkit-actions-stack {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 160px;
}

/* Spring Visualization */
.dialkit-spring-viz {
  /* A block, so the column under it starts at its edge, not a line's descent below. */
  display: block;
  width: 100%;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  overflow: visible;
}

.dialkit-easing-viz {
  position: relative;
  width: 100%;
  aspect-ratio: 256 / 180;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  overflow: hidden;
  isolation: isolate;
}

.dialkit-easing-viz svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.dialkit-easing-reference {
  stroke: var(--dial-text-tertiary);
  stroke-width: 1;
  stroke-dasharray: 3 4;
  opacity: 0.4;
}

.dialkit-easing-tangent {
  stroke: var(--dial-text-tertiary);
  stroke-width: 1;
}

.dialkit-easing-curve {
  fill: none;
  stroke: var(--dial-text-primary);
  stroke-width: 2;
  stroke-linecap: round;
}

.dialkit-easing-endpoint {
  fill: var(--dial-text-secondary);
}

.dialkit-easing-handle {
  position: absolute;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  transform: translate(-50%, -50%);
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.dialkit-easing-handle::after {
  content: '';
  width: 10px;
  height: 10px;
  box-sizing: border-box;
  border: 1.5px solid var(--dial-text-secondary);
  border-radius: 50%;
  background: var(--dial-surface);
}

.dialkit-easing-handle:hover::after,
.dialkit-easing-handle:focus-visible::after,
.dialkit-easing-handle[data-dragging]::after {
  border-color: var(--dial-text-primary);
  background: var(--dial-text-primary);
}

.dialkit-easing-handle[data-dragging] {
  cursor: grabbing;
  z-index: 1;
}

.dialkit-easing-handle:disabled {
  pointer-events: none;
}

.dialkit-easing-instructions {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Transition mode tabs, Bézier fields, copy and paste, and presets */
/* The row keeps the panel's row height, so the tabs and their pill are 28px. */
.dialkit-transition-type {
  box-sizing: border-box;
  padding: 4px;
}

/* The tabs name themselves through this label, which stays for screen readers only. */
.dialkit-transition-type .dialkit-labeled-control-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* The tabs fill the row and share its width equally. The pill stays
   concentric: 4px inside the row, its corners 4px less round. */
.dialkit-transition-type .dialkit-segmented {
  flex: 1;
  align-self: stretch;
  min-width: 0;
  margin-right: 0;
  padding: 0;
}

.dialkit-transition-type .dialkit-segmented-pill {
  top: 0;
  bottom: 0;
  border-radius: calc(var(--dial-radius) - 4px);
}

.dialkit-transition-type .dialkit-segmented-button {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 0 4px;
}

/* The fields sit as close under the curve box as they sit to each other. */
.dialkit-ease-fields {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin-top: calc(4px - var(--dial-row-gap));
}

.dialkit-ease-field {
  min-width: 0;
  height: var(--dial-row-height);
  padding: 0 4px;
  border: 0;
  border-radius: var(--dial-radius);
  outline: none;
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font: 500 13px 'Geist Mono', monospace;
  text-align: center;
  transition: background 0.15s, color 0.15s;
}

.dialkit-ease-field:hover,
.dialkit-ease-field:focus,
.dialkit-ease-field[data-scrubbing] {
  background: var(--dial-surface-hover);
  color: var(--dial-text-focus);
}

/* A field not open for typing scrubs its value. */
.dialkit-ease-field:not(:focus) {
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

/* Short text at the end of a nested folder's title row, such as the preset in use. */
.dialkit-folder-meta {
  flex-shrink: 0;
  margin-left: auto;
  margin-right: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-tertiary);
  white-space: nowrap;
}

/* A transition's Presets folder sits on a dashed divider under the curve or
   spring, so it reads as part of the transition, and a transition that ends
   on it ends on its header. */
:is(.dialkit-easing-host, .dialkit-easing-viz, .dialkit-spring-viz) ~ .dialkit-folder {
  border-top-style: dashed;
  border-image: var(--dial-nested-line-image);
}

.dialkit-folder-inner:has(> div > :is(.dialkit-easing-host, .dialkit-easing-viz, .dialkit-spring-viz) ~ .dialkit-folder:last-child) {
  padding-bottom: 0;
}

/* A nested folder's actions sit between its title and chevron. The header's
   columns run through the header row, so a long title stops before them. */
.dialkit-folder-header:has(> .dialkit-folder-actions) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
}

.dialkit-folder-header:has(> .dialkit-folder-actions) > .dialkit-folder-header-top {
  display: grid;
  grid-template-columns: subgrid;
  grid-area: 1 / 1 / 2 / -1;
}

.dialkit-folder-header:has(> .dialkit-folder-actions) > .dialkit-folder-header-top > .dialkit-folder-icon {
  grid-column: 3;
}

.dialkit-folder-actions {
  grid-area: 1 / 2;
  display: flex;
  align-items: center;
  padding: 0 2px 0 var(--dial-row-gap);
}

/* With a reset button too, the title and reset sit on the left, and the
   actions and chevron on the right. */
.dialkit-folder-header:has(> .dialkit-folder-reset):has(> .dialkit-folder-actions) {
  grid-template-columns: minmax(0, max-content) auto 1fr auto auto;
  column-gap: 0;
}

.dialkit-folder-header:has(> .dialkit-folder-reset):has(> .dialkit-folder-actions) > .dialkit-folder-reset {
  margin-left: 4px;
}

.dialkit-folder-header:has(> .dialkit-folder-reset):has(> .dialkit-folder-actions) > .dialkit-folder-actions {
  grid-area: 1 / 4;
}

.dialkit-folder-header:has(> .dialkit-folder-reset):has(> .dialkit-folder-actions) > .dialkit-folder-header-top > .dialkit-folder-icon {
  grid-column: 5;
}

.dialkit-copy-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

/* Copy and paste open to the left of the dots. The icons sit at the group's
   right, by the dots, so its widening reveals them in place. */
.dialkit-copy-group {
  display: flex;
  justify-content: flex-end;
  gap: 2px;
  overflow: hidden;
}

.dialkit-copy-group[hidden] {
  display: none;
}

.dialkit-copy-action,
.dialkit-copy-button {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 3px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dial-text-label);
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}

.dialkit-copy-action svg,
.dialkit-copy-button svg {
  width: 100%;
  height: 100%;
}

.dialkit-copy-button {
  color: var(--dial-text-tertiary);
}

.dialkit-copy-action:hover,
.dialkit-copy-action:focus-visible,
.dialkit-copy-button:hover,
.dialkit-copy-button[aria-expanded="true"] {
  background: var(--dial-surface-hover);
  color: var(--dial-text-focus);
}

.dialkit-copy-action {
  transition: color 0.15s, background 0.15s, opacity 0.15s;
}

.dialkit-copy-action:disabled {
  opacity: 0.35;
  background: transparent;
  cursor: default;
}

.dialkit-transition-presets {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dialkit-transition-preset-tabs {
  height: var(--dial-row-height);
  padding: 4px;
  background: var(--dial-surface);
}

/* The pill sits 4px inside the track, its corners 4px less round. */
.dialkit-transition-preset-tabs .dialkit-segmented-pill {
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc((100% - 8px) / 2);
  border-radius: calc(var(--dial-radius) - 4px);
  transition: transform 0.2s cubic-bezier(0.25, 1, 0.5, 1);
}

.dialkit-transition-preset-tab {
  flex: 1 1 0;
  min-width: 0;
  padding: 0 4px;
  text-align: center;
}

.dialkit-transition-preset-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  max-height: var(--dial-preset-list-height);
  overflow-y: auto;
  overscroll-behavior: contain;
  --dial-preset-fade-top: 1;
  --dial-preset-fade-bottom: 1;
  -webkit-mask-image: linear-gradient(rgba(0, 0, 0, var(--dial-preset-fade-top)), #000 28px, #000 calc(100% - 28px), rgba(0, 0, 0, var(--dial-preset-fade-bottom)));
  mask-image: linear-gradient(rgba(0, 0, 0, var(--dial-preset-fade-top)), #000 28px, #000 calc(100% - 28px), rgba(0, 0, 0, var(--dial-preset-fade-bottom)));
  transition: --dial-preset-fade-top 0.15s, --dial-preset-fade-bottom 0.15s;
}

/* The list fades at each edge while more presets sit beyond it. */
@property --dial-preset-fade-top { syntax: '<number>'; inherits: false; initial-value: 1; }
@property --dial-preset-fade-bottom { syntax: '<number>'; inherits: false; initial-value: 1; }

.dialkit-transition-preset-list[data-above] {
  --dial-preset-fade-top: 0.3;
}

.dialkit-transition-preset-list[data-below] {
  --dial-preset-fade-bottom: 0.3;
}

.dialkit-transition-preset {
  position: relative;
}

.dialkit-transition-preset-pick {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: var(--dial-row-height);
  padding: 0 8px;
  border: 0;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.dialkit-transition-preset-pick:hover,
.dialkit-transition-preset-pick:focus-visible {
  background: var(--dial-surface-hover);
  color: var(--dial-text-focus);
}

.dialkit-transition-preset[data-active="true"] .dialkit-transition-preset-pick {
  background: var(--dial-surface-active);
  color: var(--dial-text-focus);
}

/* The name keeps the label colour; a hovered or picked row lights its thumbnail. */
.dialkit-transition-preset-name {
  min-width: 0;
  color: var(--dial-text-label);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialkit-transition-preset-thumb {
  flex-shrink: 0;
  width: 24px;
  height: 16px;
  overflow: visible;
}

.dialkit-transition-preset-thumb {
  opacity: 0.8;
}

.dialkit-transition-preset-thumb path {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.dialkit-transition-preset-delete {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin: auto 0;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: var(--dial-surface-hover);
  color: var(--dial-text-label);
  opacity: 0;
  cursor: pointer;
  transition: opacity 0.15s, color 0.15s;
}

.dialkit-transition-preset:hover .dialkit-transition-preset-delete,
.dialkit-transition-preset:focus-within .dialkit-transition-preset-delete {
  opacity: 1;
}

.dialkit-transition-preset-delete:hover {
  color: var(--dial-text-focus);
}

.dialkit-transition-preset-delete svg {
  width: 10px;
  height: 10px;
}

.dialkit-transition-preset-empty {
  margin: 4px 0;
  font-size: 12px;
  color: var(--dial-text-tertiary);
  text-align: center;
}

.dialkit-transition-preset-save {
  height: var(--dial-row-height);
  padding: 0 12px;
  border: 1px dashed var(--dial-border);
  border-radius: var(--dial-radius);
  background: none;
  color: var(--dial-text-label);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}

.dialkit-transition-preset-save:hover:not(:disabled) {
  border-color: var(--dial-border-hover);
  color: var(--dial-text-focus);
}

.dialkit-transition-preset-save:disabled {
  cursor: default;
  opacity: 0.6;
}

.dialkit-transition-presets [hidden] {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-transition-preset-tabs .dialkit-segmented-pill { transition: none; }
}

/* Panel Wrapper (contains panel + toolbar) */
.dialkit-panel-wrapper {
  display: inline-flex;
  flex-direction: column;
}

/* Panel Toolbar */
.dialkit-panel-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  height: var(--dial-row-height);
  /* The padding is room for the buttons' focus ring, which is drawn outside them. */
  padding: 4px;
  margin: -4px -4px 2px;
  min-width: 0;
  overflow: hidden;
}

.dialkit-panel-section-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: var(--dial-row-height);
  /* Room for the buttons' focus ring at the sides (the section header adds it above and below). */
  padding-inline: 4px;
  margin-inline: -4px;
  min-width: 0;
  overflow: hidden;
}

.dialkit-toolbar-add {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--dial-row-height);
  height: var(--dial-row-height);
  padding: 0;
  flex-shrink: 0;
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-toolbar-add:hover {
  background: var(--dial-surface-hover);
}

.dialkit-timeline-toolbar-toggle[data-active] {
  background: var(--dial-surface-active);
  color: var(--dial-text-root);
}

/* The loop icon stays dim until looping is on. */
.dialkit-timeline-loop:not([data-active]) svg {
  opacity: 0.45;
}

.dialkit-toolbar-add svg {
  width: 16px;
  height: 16px;
  color: var(--dial-text-label);
}

.dialkit-timeline-toolkit-only {
  height: var(--dial-row-height);
  display: flex;
  align-items: center;
  padding: 0 12px;
  border-radius: var(--dial-radius);
  background: var(--dial-surface-subtle);
  color: var(--dial-text-secondary);
  font-size: 12px;
}

/* Text Control */
.dialkit-text-control {
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  height: var(--dial-row-height);
  min-height: var(--dial-row-height);
  /* Hidden overflow still lets caret navigation scroll this animated row. */
  overflow: clip;
  padding: calc((var(--dial-row-height) - 18px) / 2) 12px;
  background: var(--dial-surface);
  border-radius: var(--dial-radius);
}

.dialkit-text-label {
  line-height: 18px;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  flex-shrink: 0;
}

.dialkit-text-input {
  display: block;
  box-sizing: border-box;
  margin: 0;
  margin-right: calc(-1 * var(--dial-text-gutter, 0px));
  flex: 1;
  width: 0;
  min-width: 0;
  height: 18px;
  line-height: 18px;
  resize: none;
  overflow: hidden;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
  scrollbar-color: var(--dial-text-tertiary) transparent;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  background: transparent;
  border: none;
  padding: 0;
  outline: none;
  text-align: right;
  cursor: text;
}

.dialkit-text-control[data-autosized] {
  transition: height 180ms cubic-bezier(0.2, 0, 0, 1);
}

.dialkit-text-input::-webkit-scrollbar { width: 6px; }
.dialkit-text-input::-webkit-scrollbar-track { background: transparent; }
.dialkit-text-input::-webkit-scrollbar-thumb {
  background: var(--dial-text-tertiary);
  border-radius: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-text-control[data-autosized] { transition: none; }
}

.dialkit-text-control:focus-within,
.dialkit-labeled-control:has(.dialkit-text-input:focus) { background: var(--dial-surface-hover); }

.dialkit-text-input:focus {
  color: var(--dial-text-focus);
}

.dialkit-text-input::placeholder {
  color: var(--dial-text-tertiary);
}

/* Select Control - Full-width row */
.dialkit-select-row {
}

.dialkit-select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: var(--dial-row-height);
  padding: 0 12px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-select-trigger:hover {
  background: var(--dial-surface-hover);
}

.dialkit-select-trigger[data-open="true"] {
  background: var(--dial-surface-active);
}

.dialkit-select-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  flex-shrink: 0;
  transform: translateY(-0.5px);
}

.dialkit-select-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dialkit-select-value {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  transform: translateY(-0.5px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialkit-select-trigger:hover .dialkit-select-value {
  color: var(--dial-text-focus);
}

.dialkit-select-chevron {
  width: 20px;
  height: 20px;
  padding: 2px;
  box-sizing: border-box;
  flex-shrink: 0;
  opacity: 0.6;
}

/* Select Dropdown (portaled to body) */
.dialkit-select-dropdown {
  margin: 0;
  inset: auto;
  box-sizing: border-box;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dial-border-hover) transparent;
  background: var(--dial-glass-bg);
  border: 1px solid var(--dial-border);
  border-radius: var(--dial-radius);
  padding: 4px;
  z-index: 10000;
  box-shadow: var(--dial-shadow-dropdown);
}

.dialkit-select-option {
  min-height: 36px;
  display: block;
  width: 100%;
  padding: 8px 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s, color 0.15s;
}

.dialkit-select-option:hover {
  background: var(--dial-surface-hover);
}

.dialkit-select-option[data-selected="true"] {
  color: var(--dial-text-primary);
  background: var(--dial-surface-active);
}

/* Image selector: shared by React, Solid, Vue, and Svelte. */
.dialkit-image-control {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: var(--dial-row-height);
  padding: 0 6px 0 12px;
  border: 0;
  border-radius: var(--dial-radius);
  background: var(--dial-surface);
  color: var(--dial-text-label);
  font: 500 13px system-ui, -apple-system, sans-serif;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, box-shadow 0.15s;
}
.dialkit-image-control:hover { background: var(--dial-surface-hover); }
.dialkit-image-control[data-open="true"] { background: var(--dial-surface-active); box-shadow: inset 0 0 0 1px var(--dial-border-hover); color: var(--dial-text-primary); }
.dialkit-image-label { flex-shrink: 0; }
.dialkit-image-value { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; color: var(--dial-text-secondary); font-size: 12px; }
.dialkit-image-frame { position: relative; display: block; overflow: hidden; border-radius: var(--dial-radius); background: repeating-conic-gradient(var(--dial-surface) 0% 25%, transparent 0% 50%) 0 / 12px 12px, var(--dial-surface); }
.dialkit-image-img { display: block; width: 100%; height: 100%; object-fit: cover; }
.dialkit-image-fallback { position: absolute; inset: 0; display: grid; place-items: center; color: var(--dial-text-tertiary); }
.dialkit-image-fallback svg { width: 24px; height: 24px; }
.dialkit-image-thumbnail { flex: 0 0 38px; height: 26px; border-radius: 5px; box-shadow: inset 0 0 0 1px var(--dial-border); }
.dialkit-image-thumbnail svg { width: 16px; height: 16px; }
.dialkit-image-popover {
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: fixed;
  margin: 0;
  inset: auto;
  z-index: 10002;
  box-sizing: border-box;
  padding: 12px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dial-border-hover) transparent;
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  background: var(--dial-glass-bg);
  box-shadow: var(--dial-shadow);
  color: var(--dial-text-label);
  font: 500 13px system-ui, -apple-system, sans-serif;
  animation: dialkit-color-enter 0.16s ease-out;
}
.dialkit-image-popover *, .dialkit-image-popover *::before, .dialkit-image-popover *::after { box-sizing: border-box; }
.dialkit-image-popover > * { flex-shrink: 0; }
.dialkit-image-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 0; }
.dialkit-image-title { color: var(--dial-text-primary); }
.dialkit-image-clear { margin: -4px -4px -4px 0; padding: 4px; border: 0; border-radius: 4px; background: none; color: var(--dial-text-tertiary); font: inherit; font-size: 11px; cursor: pointer; }
.dialkit-image-clear:hover { color: var(--dial-text-primary); }
.dialkit-image-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--dial-row-gap); }
.dialkit-image-option { position: relative; display: block; width: 100%; padding: 3px; border: 1px solid transparent; border-radius: calc(var(--dial-radius) + 3px); background: transparent; cursor: pointer; transition: border-color 0.15s, background 0.15s; }
.dialkit-image-option-preview { width: 100%; aspect-ratio: 4 / 3; border-radius: calc(var(--dial-radius) - 1px); }
.dialkit-image-option:hover { background: var(--dial-surface-hover); border-color: var(--dial-border-hover); }
.dialkit-image-option[aria-pressed="true"] { border-color: var(--dial-text-label); background: var(--dial-surface-active); }
.dialkit-image-upload { display: flex; flex: none; align-items: center; justify-content: center; gap: 8px; width: 100%; }
.dialkit-image-upload svg { width: 15px; height: 15px; }
.dialkit-image-popover[data-dragging="true"] .dialkit-image-upload { background: var(--dial-surface-hover); color: var(--dial-text-primary); }
.dialkit-image-upload[aria-disabled="true"] { opacity: 0.6; cursor: progress; }
.dialkit-image-empty { padding: 28px 12px; border-radius: var(--dial-radius); background: var(--dial-surface); color: var(--dial-text-tertiary); font-weight: 400; text-align: center; }
.dialkit-image-status { font-size: 11px; font-weight: 400; line-height: 1.5; overflow-wrap: anywhere; }
.dialkit-image-popover [hidden], .dialkit-image-frame [hidden], .dialkit-image-file { display: none; }
@media (prefers-reduced-motion: reduce) { .dialkit-image-popover { animation: none; } }

/* DialPad: a continuous two-axis field, shared across frameworks. */
.dialkit-pad { display: grid; gap: var(--dial-row-gap); min-width: 0; }
.dialkit-pad-caption { display: flex; align-items: center; min-width: 0; height: var(--dial-row-height); padding: 0 12px; border-radius: var(--dial-radius); background: var(--dial-surface); }
.dialkit-pad-label { flex: 1; min-width: 0; color: var(--dial-text-label); font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dialkit-pad-surface { position: relative; width: 100%; aspect-ratio: 1; overflow: hidden; border-radius: var(--dial-radius); background: var(--dial-surface); cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none; }
.dialkit-pad-plane { position: absolute; inset: 12px; pointer-events: none; }
.dialkit-pad-grid { position: absolute; inset: 0; pointer-events: none; }
.dialkit-pad-grid-line { position: absolute; background: var(--dial-border); opacity: 0.65; }
.dialkit-pad-grid-vertical { top: 0; bottom: 0; width: 1px; transform: translateX(-50%); }
.dialkit-pad-grid-horizontal { left: 0; right: 0; height: 1px; transform: translateY(-50%); }
.dialkit-pad-center { position: absolute; top: 50%; left: 50%; width: 3px; height: 3px; border-radius: 50%; background: var(--dial-text-tertiary); transform: translate(-50%, -50%); }
.dialkit-pad-point { position: absolute; width: 12px; height: 12px; border-radius: 50%; background: var(--dial-text-primary); box-shadow: 0 0 0 0 transparent, 0 2px 4px #0003; transform: translate(-50%, -50%); transition: box-shadow 0.15s; pointer-events: auto; cursor: grab; }
.dialkit-pad-surface[data-dragging="true"], .dialkit-pad-surface[data-dragging="true"] .dialkit-pad-point { cursor: grabbing; }
.dialkit-pad-surface[data-dragging="true"] .dialkit-pad-point { box-shadow: 0 0 0 6px var(--dial-border-hover), 0 2px 6px #0003; }
.dialkit-pad-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--dial-row-gap); }
.dialkit-pad-field { display: flex; align-items: center; gap: 4px; min-width: 0; height: var(--dial-row-height); padding: 0 12px 0 10px; border-radius: var(--dial-radius); background: var(--dial-surface); }
.dialkit-pad-axis { min-width: 0; max-width: 35%; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 500; color: var(--dial-text-label); }
.dialkit-pad-value { min-width: 0; width: 100%; border: 0; padding: 0 0 1px; background: transparent; color: var(--dial-text-label); text-align: right; font: 500 13px 'Geist Mono', monospace; }
.dialkit-pad-field:focus-within { background: var(--dial-surface-hover); }
/* A focused pad value fills its own box, however it was focused; the row draws no ring. */
.dialkit-pad-value:focus { color: var(--dial-text-focus); background: var(--dial-surface-hover); border-radius: 4px; }
.dialkit-pad[data-hide-label="true"] .dialkit-pad-caption { display: none; }
.dialkit-pad[data-hide-label="true"] .dialkit-pad-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
/* The two-column form of the 35% cap: without the label box, the axis name carries the full name. */
.dialkit-pad[data-hide-label="true"] .dialkit-pad-axis { max-width: 70%; }
.dialkit-pad[data-drag-labels="true"] .dialkit-pad-axis { cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
.dialkit-pad-instructions { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { .dialkit-pad-point { transition: none; } }

/* Anchor: a 3 × 3 grid of positions, shared across frameworks. */
.dialkit-anchor { position: relative; display: grid; grid-template: repeat(3, 26px) / repeat(3, minmax(0, 1fr)); padding: 4px; border-radius: var(--dial-radius); background: var(--dial-surface); }
/* The pill spans one cell and draws its highlight inset from the cell's edges. */
.dialkit-anchor-pill { position: absolute; top: 4px; left: 4px; width: calc((100% - 8px) / 3); height: 26px; pointer-events: none; }
.dialkit-anchor-pill::before { content: ''; position: absolute; inset: 2px 4px; border-radius: 4px; background: var(--dial-surface-active); }
.dialkit-anchor-cell { position: relative; display: grid; place-items: center; min-width: 0; padding: 0; border: 0; background: none; cursor: pointer; outline: none; }
/* A hovered cell other than the picked one shows a faint pill. */
.dialkit-anchor-cell:not([aria-checked="true"]):hover::before { content: ''; position: absolute; inset: 2px 4px; border-radius: 4px; background: var(--dial-surface-hover); }
.dialkit-anchor-dot { position: relative; width: 5px; height: 5px; border-radius: 50%; background: var(--dial-text-tertiary); transition: background 0.08s ease-out, box-shadow 0.08s ease-out; }
.dialkit-anchor-cell:hover .dialkit-anchor-dot { background: var(--dial-text-secondary); }
.dialkit-anchor-cell[aria-checked="true"] .dialkit-anchor-dot { background: var(--dial-text-primary); }
.dialkit-anchor-cell:focus-visible .dialkit-anchor-dot { box-shadow: 0 0 0 3px var(--dial-focus-ring); }
@media (prefers-reduced-motion: reduce) { .dialkit-anchor-dot { transition: none; } }
/* Field rows: a \`_fields\` folder's numbers side by side */
.dialkit-fields { display: grid; gap: var(--dial-row-gap); min-width: 0; padding-top: var(--dial-row-gap); border-top: 1px solid var(--dial-divider); }
/* Inside a folder the line is dashed, like a nested folder's divider. */
:where(.dialkit-folder:not(.dialkit-folder-root)) .dialkit-fields { border-top-style: dashed; border-image: var(--dial-nested-line-image); }
/* The line above a row is a folder's divider: a row that opens its folder draws none, and a row right after another keeps neither the line nor the space. */
.dialkit-folder-inner > .dialkit-fields:first-child, .dialkit-folder-inner > :first-child > .dialkit-fields { border-top: none; }
.dialkit-fields + .dialkit-fields, .dialkit-fields-host + .dialkit-fields-host > .dialkit-fields { padding-top: 0; border-top: none; }
.dialkit-fields-caption { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 13px; font-weight: 500; }
.dialkit-fields-label { min-width: 0; color: var(--dial-text-label); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dialkit-fields-reset, .dialkit-fields-lock { flex-shrink: 0; display: grid; place-items: center; width: 20px; height: 20px; padding: 3px; border: 0; border-radius: 5px; background: none; color: var(--dial-text-tertiary); cursor: pointer; transition: color 0.15s, background 0.15s; }
/* The icons center on the caption's lowercase letters, where a word looks centered, not on its capitals. */
.dialkit-fields-reset, .dialkit-fields-lock { font: inherit; translate: 0 calc(0.5cap - 0.5ex - 0.04px); }
.dialkit-fields-reset svg, .dialkit-fields-lock svg { width: 100%; height: 100%; }
.dialkit-fields-reset:hover, .dialkit-fields-lock:hover, .dialkit-fields-reset:focus-visible, .dialkit-fields-lock:focus-visible { color: var(--dial-text-focus); background: var(--dial-surface-hover); }
.dialkit-fields-lock { margin-left: auto; }
/* The reset shows once a value differs from its default. It turns in the way its arrow points and, once the values are back, keeps turning that way as it leaves, on Motion's spring (visualDuration 0.2, bounce 0.35) written as a CSS curve. */
.dialkit-fields-reset { --dial-fields-reset-spring: 453ms linear(0.0000, 0.0473, 0.1532, 0.2693, 0.4153, 0.5580, 0.6874, 0.7979, 0.8756, 0.9467, 0.9980, 1.0323, 1.0526, 1.0612, 1.0635, 1.0601, 1.0531, 1.0443, 1.0363, 1.0273, 1.0192, 1.0123, 1.0067, 1.0031, 0.9999, 0.9978, 0.9966, 0.9960, 0.9960, 0.9962, 0.9967, 0.9972, 0.9978, 0.9983, 0.9988, 0.9993, 0.9996, 0.9999, 1.0000, 1.0001, 1.0000); transition: color 0.15s, background 0.15s, opacity 140ms ease-out, scale var(--dial-fields-reset-spring), rotate var(--dial-fields-reset-spring), visibility 0s; }
.dialkit-fields-reset:not([data-changed]) { visibility: hidden; opacity: 0; scale: 0.6; rotate: -180deg; pointer-events: none; transition: color 0.15s, background 0.15s, opacity 180ms ease-in, scale var(--dial-fields-reset-spring), rotate var(--dial-fields-reset-spring), visibility 0s linear 180ms; }
.dialkit-fields-reset[data-changed] { animation: dialkit-fields-reset-in var(--dial-fields-reset-spring); }
@keyframes dialkit-fields-reset-in { from { opacity: 0; scale: 0.6; rotate: 180deg; } 30% { opacity: 1; } }
.dialkit-fields-lock[aria-pressed="true"] { color: var(--dial-text-focus); }
.dialkit-fields-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; }
.dialkit-fields-field { display: flex; align-items: center; gap: 4px; min-width: 0; height: var(--dial-row-height); padding: 0 8px; border-radius: var(--dial-radius); background: var(--dial-surface); transition: background 0.15s; }
.dialkit-fields-axis { flex-shrink: 0; min-width: 0; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 500; color: var(--dial-text-label); cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
/* At rest a value is a button as wide as its text; typing happens in an input that fills the field. */
.dialkit-fields-value { min-width: 0; margin-left: auto; padding: 0; border: 0; background: none; overflow: hidden; white-space: nowrap; color: var(--dial-text-label); text-align: right; font: 500 13px 'Geist Mono', monospace; cursor: text; }
.dialkit-fields-input { min-width: 0; width: 100%; border: 0; padding: 0; background: transparent; color: var(--dial-text-focus); text-align: right; font: 500 13px 'Geist Mono', monospace; outline: none; }
.dialkit-fields-field:hover, .dialkit-fields-field:focus-within, .dialkit-fields-field[data-scrubbing] { background: var(--dial-surface-hover); }
.dialkit-fields-field[data-scrubbing] .dialkit-fields-value { color: var(--dial-text-focus); }
@media (prefers-reduced-motion: reduce) { .dialkit-fields-reset, .dialkit-fields-reset:not([data-changed]) { rotate: none; animation: none; } }

/* Color Control */
.dialkit-color-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: var(--dial-row-height);
  padding: 0 12px;
  background: var(--dial-surface);
  border-radius: var(--dial-radius);
  transition: background 0.15s, box-shadow 0.15s;
}

.dialkit-color-control:focus-within { background: var(--dial-surface-hover); }

.dialkit-color-control[data-open="true"] {
  background: var(--dial-surface-active);
  box-shadow: inset 0 0 0 1px var(--dial-border-hover);
}
.dialkit-color-control[data-open="true"] .dialkit-color-label,
.dialkit-color-control[data-open="true"] .dialkit-color-value { color: var(--dial-text-primary); }

.dialkit-color-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  flex-shrink: 0;
  transform: translateY(-0.5px);
}

.dialkit-color-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Color picker: shared by React, Solid, Vue, and Svelte. */
.dialkit-color-inputs { min-width: 0; flex: 1; justify-content: flex-end; }
.dialkit-color-value {
  min-width: 0;
  width: 100%;
  padding: 4px 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dial-text-label);
  font: 500 13px 'Geist Mono', monospace;
  text-align: right;
  text-overflow: ellipsis;
}
.dialkit-color-value:focus { color: var(--dial-text-focus); }
.dialkit-color-swatch {
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: 5px;
  border: 1px solid var(--dial-border-hover);
  background: linear-gradient(var(--dial-color), var(--dial-color)), var(--dial-checker);
  /* The border is see-through: the color stops at its inside edge, so the
     checker never shows through it. */
  background-clip: padding-box;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 8%);
  cursor: pointer;
  overflow: hidden;
  transition: transform 0.15s;
}
.dialkit-color-swatch:hover { transform: scale(1.08); }
.dialkit-color-popover {
  display: grid;
  gap: var(--dial-row-gap);
  position: fixed;
  margin: 0;
  inset: auto;
  z-index: 10002;
  box-sizing: border-box;
  padding: 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  background: var(--dial-glass-bg);
  box-shadow: var(--dial-shadow);
  color: var(--dial-text-label);
  animation: dialkit-color-enter 0.16s ease-out;
}
.dialkit-color-popover *, .dialkit-color-popover *::before, .dialkit-color-popover *::after { box-sizing: border-box; }
.dialkit-color-plane { position: relative; height: 160px; border-radius: var(--dial-radius); touch-action: none; cursor: crosshair; user-select: none; }
.dialkit-color-canvas { display: block; width: 100%; height: 100%; border-radius: inherit; }
.dialkit-color-plane::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 10%); pointer-events: none; }
.dialkit-color-marker { position: absolute; z-index: 1; width: 12px; height: 12px; margin: -6px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 2px 4px rgb(0 0 0 / 30%); pointer-events: none; }
.dialkit-color-tracks { display: grid; gap: var(--dial-row-gap); }
.dialkit-color-track-row { display: flex; align-items: center; height: var(--dial-row-height); padding: 0 12px; border-radius: var(--dial-radius); background: var(--dial-surface); }
.dialkit-color-track {
  -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 100%; padding: 0; margin: 0; border: 0; background: transparent; cursor: pointer; touch-action: none;
}
.dialkit-color-hue {
  --dial-color-thumb-bg: var(--dial-color-thumb);
}
.dialkit-color-opacity {
  --dial-color-track-bg: linear-gradient(to right, transparent, var(--dial-color-opaque)), var(--dial-checker);
  --dial-color-thumb-bg: linear-gradient(var(--dial-color-thumb), var(--dial-color-thumb)), var(--dial-checker);
}
.dialkit-color-track::-webkit-slider-runnable-track { height: 16px; border-radius: 4px; background: var(--dial-color-track-bg); }
.dialkit-color-track::-moz-range-track { height: 16px; border: 0; border-radius: 4px; background: var(--dial-color-track-bg); }
.dialkit-color-track::-webkit-slider-thumb { -webkit-appearance: none; box-sizing: border-box; width: 16px; height: 24px; margin-top: -4px; border-radius: 5px; background: var(--dial-color-thumb-bg); background-clip: padding-box; border: 2px solid white; box-shadow: 0 2px 4px rgb(0 0 0 / 30%); }
.dialkit-color-track::-moz-range-thumb { box-sizing: border-box; width: 16px; height: 24px; border-radius: 5px; background: var(--dial-color-thumb-bg); background-clip: padding-box; border: 2px solid white; box-shadow: 0 2px 4px rgb(0 0 0 / 30%); }
/* The same row, buttons, and pill as Enabled, with no label. Each tab is its
   label's width plus the button padding, and the tabs share what is left. */
.dialkit-color-format-row { padding: 2px; }
.dialkit-color-format-row .dialkit-color-formats { flex: 1; min-width: 0; margin-right: 0; }
.dialkit-color-formats .dialkit-segmented-pill { transition: left 0.2s cubic-bezier(0.25, 1, 0.5, 1), width 0.2s cubic-bezier(0.25, 1, 0.5, 1); }
.dialkit-color-format { display: flex; flex: 1 1 auto; align-items: center; justify-content: center; white-space: nowrap; }
.dialkit-color-format:hover { color: var(--dial-text-primary); }
/* Eyedropper, then one field per channel and opacity. */
.dialkit-color-fields-row { display: flex; min-width: 0; gap: var(--dial-row-gap); height: var(--dial-row-height); }
.dialkit-color-fields { display: flex; flex: 1; min-width: 0; align-items: center; gap: 4px; padding: 0 10px; border-radius: var(--dial-radius); background: var(--dial-surface); color: var(--dial-text-label); font: 500 12px 'Geist Mono', monospace; }
.dialkit-color-field { display: flex; flex: 1 1 0; min-width: 0; align-items: center; gap: 3px; height: 100%; }
.dialkit-color-field[data-channel="hex"] { flex-grow: 3; }
.dialkit-color-field[data-channel="opacity"] { flex: 0 0 auto; gap: 1px; margin-left: 2px; }
.dialkit-color-field-input { width: 100%; min-width: 0; padding: 0; border: 0; outline: none; background: transparent; color: inherit; font: inherit; }
.dialkit-color-field[data-channel="opacity"] .dialkit-color-field-input { width: 3ch; text-align: right; }
.dialkit-color-field-input:focus { color: var(--dial-text-focus); }
.dialkit-color-field[data-channel="hex"] .dialkit-color-field-input { text-transform: uppercase; }
.dialkit-color-field-name { flex-shrink: 0; opacity: 0.6; cursor: ew-resize; touch-action: none; user-select: none; }
.dialkit-color-eyedropper { display: flex; flex: 0 0 var(--dial-row-height); align-items: center; justify-content: center; padding: 0; border: 0; border-radius: var(--dial-radius); background: var(--dial-surface); color: var(--dial-text-label); cursor: pointer; transition: background 0.15s, color 0.15s; }
.dialkit-color-eyedropper:hover { background: var(--dial-surface-hover); color: var(--dial-text-focus); }
.dialkit-color-eyedropper svg { width: 13px; height: 13px; }
.dialkit-color-popover input[aria-invalid="true"], .dialkit-color-value[aria-invalid="true"] { color: #ef7777; }
@keyframes dialkit-color-enter { from { opacity: 0; transform: translateY(3px) scale(0.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .dialkit-color-popover { animation: none; }
  .dialkit-color-formats .dialkit-segmented-pill { transition: none; }
}

/* Background control: shared by React, Solid, Vue, Svelte, and vanilla. */
.dialkit-background, .dialkit-background-pane { display: grid; align-content: start; gap: var(--dial-row-gap); min-width: 0; }
/* Blocks are placed from the control's top; while its height springs, only the overflow below is clipped. */
.dialkit-background { position: relative; }
.dialkit-background[data-resizing] { overflow-y: clip; }
.dialkit-background [hidden], .dialkit-background-popover [hidden] { display: none; }
.dialkit-background .dialkit-segmented, .dialkit-background-popover .dialkit-segmented { box-sizing: border-box; height: var(--dial-row-height); min-width: 0; padding: 4px; background: var(--dial-surface); }
.dialkit-background .dialkit-segmented-pill, .dialkit-background-popover .dialkit-segmented-pill { top: 4px; bottom: 4px; transition: left 0.2s cubic-bezier(0.25, 1, 0.5, 1), width 0.2s cubic-bezier(0.25, 1, 0.5, 1); }
.dialkit-background .dialkit-segmented-button, .dialkit-background-popover .dialkit-segmented-button { display: grid; flex: 1 1 0; min-width: 0; place-items: center; padding: 0 4px; white-space: nowrap; }
.dialkit-background .dialkit-segmented-button:hover, .dialkit-background-popover .dialkit-segmented-button:hover { color: var(--dial-text-primary); }
/* One row: the six ratios, then Source as an icon. Each option is as wide
   as its label, and the spare width is shared out: equal columns cut "16:9"
   short. The picked one takes the pill's fill itself. */
.dialkit-background-ratios { gap: 2px; }
.dialkit-background-ratios .dialkit-segmented-pill { display: none; }
.dialkit-background-ratios .dialkit-segmented-button { flex: 1 1 auto; padding: 0 5px; border-radius: max(0px, calc(var(--dial-radius) - 4px)); transition: color 0.15s, background 0.15s; }
.dialkit-background-ratios .dialkit-segmented-button[data-active="true"] { background: var(--dial-surface-active); }
.dialkit-background-ratios svg { width: 16px; height: 16px; }
.dialkit-background-icon-button { display: grid; flex: 0 0 auto; place-items: center; width: 28px; height: 28px; padding: 6px; border: 0; border-radius: 6px; background: none; color: var(--dial-text-tertiary); cursor: pointer; transition: color 0.15s, background 0.15s; }
.dialkit-background-icon-button svg { width: 100%; height: 100%; }
.dialkit-background-icon-button:hover:not(:disabled), .dialkit-background-icon-button:focus-visible { background: var(--dial-surface-hover); color: var(--dial-text-focus); }
.dialkit-root .dialkit-background-icon-button:focus-visible { outline: 2px solid var(--dial-focus-ring); outline-offset: -2px; }
.dialkit-background-icon-button:disabled { opacity: 0.35; cursor: default; }

/* The gradient type, then Flip and Rotate as tall as its field, 12px above the strip. */
.dialkit-background-shape-row { display: flex; gap: 4px; min-width: 0; margin-bottom: calc(12px - var(--dial-row-gap)); }
.dialkit-background-shape-trigger { flex: 1 1 auto; min-width: 0; }
.dialkit-background-shape-row .dialkit-background-icon-button { height: var(--dial-row-height); padding: 10px 6px; border-radius: var(--dial-radius); }

/* The strip spans the control. Each stem stands at its stop's position on
   it, and each swatch above too, kept half a swatch from either end so a
   swatch at 0 or 100 draws whole. */
.dialkit-background-bar { position: relative; height: 40px; touch-action: none; user-select: none; -webkit-user-select: none; cursor: copy; }
.dialkit-background-bar[data-full] { cursor: default; }
.dialkit-background-bar[data-dragging] { cursor: grabbing; }
.dialkit-background-track { position: absolute; top: 18px; right: 0; left: 0; height: 20px; overflow: hidden; border-radius: 6px; background: var(--dial-checker); box-shadow: inset 0 0 0 1px var(--dial-border); }
.dialkit-background-track-paint { position: absolute; inset: 0; }
.dialkit-background-track-canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.dialkit-background-handles { position: absolute; inset: 0; pointer-events: none; }
.dialkit-background-handle { position: absolute; top: 0; left: clamp(10px, var(--dial-stop-at, 0%), calc(100% - 10px)); width: 20px; height: 24px; padding: 0; border: 0; background: none; transform: translateX(-50%); pointer-events: auto; cursor: grab; }
/* A larger hit area than the swatch it draws. */
.dialkit-background-handle::before { content: ''; position: absolute; inset: -4px -6px -14px; }
.dialkit-background-handle-chip { position: relative; display: block; width: 20px; height: 20px; box-sizing: border-box; border: 2px solid var(--dial-glass-bg); border-radius: 6px; background: linear-gradient(var(--dial-color), var(--dial-color)), var(--dial-checker); background-clip: padding-box; box-shadow: 0 0 0 1px var(--dial-border-hover), 0 2px 4px rgb(0 0 0 / 25%); transition: box-shadow 0.15s; }
.dialkit-background-stem { position: absolute; top: 22px; left: clamp(1px, var(--dial-stop-at, 0%), calc(100% - 1px)); width: 2px; height: 6px; border-radius: 1px; background: var(--dial-border-hover); transform: translateX(-50%); }
.dialkit-background-bar:not([data-dragging]) .dialkit-background-handle:not([data-selected]):hover .dialkit-background-handle-chip { box-shadow: 0 0 0 1px color-mix(in srgb, var(--dial-text-primary) 50%, transparent), 0 2px 6px rgb(0 0 0 / 30%); }
.dialkit-background-handle[data-selected] .dialkit-background-handle-chip { box-shadow: 0 0 0 1px var(--dial-text-primary), 0 2px 6px rgb(0 0 0 / 30%); }
.dialkit-background-stem[data-selected] { background: var(--dial-text-primary); }
/* A stop pulled off the strip fades; releasing it there removes it. */
.dialkit-background-handle[data-off] { opacity: 0.35; }
.dialkit-root .dialkit-background-handle:focus-visible { outline: none; }
.dialkit-background-handle:focus-visible .dialkit-background-handle-chip { box-shadow: 0 0 0 2px var(--dial-text-primary), 0 0 0 5px var(--dial-focus-ring); }

/* Stops: the position, the color, its opacity, and a remove button per row,
   with a grip in the margin to its left. */
.dialkit-background-stops-header { display: flex; align-items: center; justify-content: space-between; color: var(--dial-text-label); font-size: 13px; font-weight: 500; }
.dialkit-background-stops { display: grid; align-content: start; gap: 4px; min-width: 0; }
.dialkit-background-stop { position: relative; display: flex; align-items: center; gap: 4px; min-width: 0; border-radius: var(--dial-radius); }
/* A removed stop's row fades out where it stood, out of the layout. */
.dialkit-background-stop[data-leaving] { position: absolute; inset-inline: 0; pointer-events: none; }
/* The grip stands left of the row, in the panel's padding. A folder's
   content clips its height while it folds (overflow-y: clip), and the
   browser stops the pointer at that box's sides too: the content of every
   folder holding stops reaches 12px into the padding, padded back, so the
   grip takes the pointer. The folder itself, which draws the divider lines,
   stays where it is. */
.dialkit-folder-content:has(.dialkit-background-stops) { margin-left: -12px; padding-left: 12px; }
.dialkit-background-stop-grip.dialkit-background-icon-button { position: absolute; top: 0; bottom: 0; left: -8px; width: 8px; height: auto; padding: 0; border-radius: 2px; opacity: 0; cursor: grab; touch-action: none; }
.dialkit-background-stop:is(:hover, :focus-within, [data-dragging]) .dialkit-background-stop-grip { opacity: 1; }
.dialkit-background-stop-grip.dialkit-background-icon-button:hover { background: none; }
.dialkit-background-stop-grip svg { height: 14px; }
.dialkit-background-stop-remove.dialkit-background-icon-button { height: var(--dial-row-height); padding: 10px 6px; border-radius: var(--dial-radius); }
.dialkit-background-stop-color { flex: 1 1 auto; min-width: 0; }
.dialkit-background-stop-color .dialkit-color-control { gap: 6px; padding: 0 6px; }
.dialkit-background-stop-color .dialkit-color-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.dialkit-background-stop-color .dialkit-color-inputs { flex-direction: row-reverse; justify-content: flex-end; }
.dialkit-background-stop-color .dialkit-color-value { font-size: 12px; text-align: left; }
/* The selected row's fields take the hover fill; so does every field of a hovered row. */
.dialkit-background-stop[data-selected] :is(.dialkit-background-field, .dialkit-color-control),
.dialkit-background-stops:not([data-dragging]) .dialkit-background-stop:hover :is(.dialkit-background-field, .dialkit-color-control) { background: var(--dial-surface-hover); }
/* Reordering, as in the version list: the rows a dragged row passes slide aside. */
.dialkit-background-stops[data-dragging] { cursor: grabbing; user-select: none; -webkit-user-select: none; }
.dialkit-background-stops[data-dragging] .dialkit-background-stop { transition: transform 0.2s cubic-bezier(0.25, 1, 0.5, 1); }
.dialkit-background-stops[data-dragging] .dialkit-background-stop[data-dragging] { z-index: 1; transition: none; background: var(--dial-glass-bg); box-shadow: 0 6px 16px rgb(0 0 0 / 28%); }
/* A row sliding to a new place is solid and above the still rows. */
.dialkit-background-stop[data-moving] { z-index: 1; background: var(--dial-glass-bg); }

/* A short number field: type, step with the arrow keys, or drag its name or unit. */
.dialkit-background-field { display: flex; align-items: center; gap: 2px; min-width: 0; height: var(--dial-row-height); padding: 0 8px; border-radius: var(--dial-radius); background: var(--dial-surface); color: var(--dial-text-label); font: 500 12px 'Geist Mono', monospace; transition: background 0.15s; }
.dialkit-background-stop-position, .dialkit-background-stop-opacity { flex: 0 0 46px; box-sizing: border-box; padding: 0 6px; }
.dialkit-background-field-input { width: 100%; min-width: 0; padding: 0; border: 0; outline: none; background: transparent; color: inherit; font: inherit; text-align: right; }
.dialkit-background-field-input:focus,
.dialkit-background-field:hover .dialkit-background-field-input { color: var(--dial-text-focus); }
.dialkit-background-field:hover, .dialkit-background-field:focus-within { background: var(--dial-surface-hover); }
/* The ring is the keyboard's: a field focused by a pointer is marked data-pointer-focus where the panel tracks it. */
.dialkit-background-field:has(.dialkit-background-field-input:focus-visible:not([data-pointer-focus])) { outline: 2px solid var(--dial-focus-ring); outline-offset: -2px; }
.dialkit-background-field-name { flex-shrink: 0; color: var(--dial-text-tertiary); cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
.dialkit-background-field-name:first-child { margin-right: auto; color: var(--dial-text-label); font: 500 13px system-ui, -apple-system, sans-serif; }

/* Save gradient, then the saved gradients. */
.dialkit-background-save { height: var(--dial-row-height); padding: 0 12px; text-align: center; border: 1px dashed var(--dial-border); border-radius: var(--dial-radius); background: none; color: var(--dial-text-label); font: 500 13px system-ui, -apple-system, sans-serif; cursor: pointer; transition: color 0.15s, border-color 0.15s; }
.dialkit-background-save:hover { border-color: var(--dial-border-hover); color: var(--dial-text-focus); }
/* Room below for the picked swatch's ring and the focus ring. */
.dialkit-background-saved { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 4px; }
.dialkit-background-saved-item { position: relative; }
.dialkit-background-saved-swatch { display: block; width: 24px; height: 24px; padding: 0; border: 1px solid var(--dial-border-hover); border-radius: 6px; background: var(--dial-gradient), var(--dial-checker); background-clip: padding-box; cursor: pointer; transition: transform 0.15s; }
.dialkit-background-saved-swatch:hover { transform: scale(1.05); }
.dialkit-background-saved-swatch[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--dial-text-primary); }
.dialkit-root .dialkit-background-saved-swatch:focus-visible { outline: 2px solid var(--dial-focus-ring); outline-offset: 2px; }
.dialkit-background-saved-delete.dialkit-background-icon-button { position: absolute; top: -6px; right: -6px; width: 14px; height: 14px; padding: 2px; border: 1px solid var(--dial-border-hover); border-radius: 50%; background: var(--dial-glass-bg); color: var(--dial-text-label); opacity: 0; }
.dialkit-background-saved-item:is(:hover, :focus-within) .dialkit-background-saved-delete { opacity: 1; }
.dialkit-background-saved-delete.dialkit-background-icon-button:hover { background: var(--dial-glass-bg); }

/* Media: the drop zone, then the preview, which opens the options. */
.dialkit-background-drop { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 72px; padding: 12px; border: 1px dashed var(--dial-border-hover); border-radius: var(--dial-radius); background: var(--dial-surface); color: var(--dial-text-label); font: 500 13px system-ui, -apple-system, sans-serif; cursor: pointer; transition: background 0.15s, color 0.15s; }
.dialkit-background-drop svg { flex: none; width: 15px; height: 15px; }
.dialkit-background-drop:hover:not(:disabled), .dialkit-background-media[data-dragging] .dialkit-background-drop { background: var(--dial-surface-hover); color: var(--dial-text-primary); }
.dialkit-background-drop:disabled { opacity: 0.6; cursor: progress; }
.dialkit-background-media-preview { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9; padding: 0; overflow: hidden; border: 1px solid var(--dial-border); border-radius: var(--dial-radius); background: var(--dial-surface); cursor: pointer; }
/* The crop at the picked ratio; what lies outside it is the preview's surface. */
.dialkit-background-media-frame { position: absolute; overflow: hidden; background: var(--dial-checker); }
.dialkit-background-media-preview:hover, .dialkit-background-media-preview[data-open], .dialkit-background-media[data-dragging] .dialkit-background-media-preview { border-color: var(--dial-border-hover); }
.dialkit-background-media-preview[data-open] { box-shadow: 0 0 0 1px var(--dial-border-hover); }
/* A pixel taller than the preview: at 16:9 its lower edge falls between pixels, and the
   preview's clip draws that edge smoothly where the media's own box would round it off. */
.dialkit-background-media-element { position: absolute; top: 0; left: 0; display: block; width: 100%; height: calc(100% + 1px); }
/* The badge sits on the media, so it keeps its own dark chip in both themes. */
.dialkit-background-media-badge { position: absolute; bottom: 6px; left: 6px; max-width: calc(100% - 12px); padding: 2px 6px; overflow: hidden; border-radius: 5px; background: rgb(0 0 0 / 55%); color: #fff; font: 500 11px system-ui, -apple-system, sans-serif; text-overflow: ellipsis; white-space: nowrap; }
.dialkit-background-media-actions { display: flex; gap: 4px; }
.dialkit-background-media-actions .dialkit-button:disabled { opacity: 0.5; cursor: default; }
.dialkit-background-status { color: var(--dial-text-secondary); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }

/* The media options, placed and dismissed like the color picker. */
.dialkit-background-popover:focus { outline: none; }
.dialkit-background-popover {
  display: grid;
  gap: var(--dial-row-gap);
  position: fixed;
  margin: 0;
  inset: auto;
  z-index: 10002;
  box-sizing: border-box;
  padding: 10px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  background: var(--dial-glass-bg);
  box-shadow: var(--dial-shadow);
  color: var(--dial-text-label);
  font: 500 13px system-ui, -apple-system, sans-serif;
  animation: dialkit-color-enter 0.16s ease-out;
}
.dialkit-background-popover *, .dialkit-background-popover *::before, .dialkit-background-popover *::after { box-sizing: border-box; }
.dialkit-background-popover-section { display: grid; gap: var(--dial-row-gap); min-width: 0; }
.dialkit-background-popover > .dialkit-background-popover-section:not(:first-child) { margin-top: 6px; }
.dialkit-background-popover-label { padding: 0 2px; color: var(--dial-text-secondary); font-size: 12px; }
/* The media options keep their Zoom slider unmarked, and its handle plain:
   half strength under the pointer, while dragging, and on keyboard focus,
   without the panel sliders' dodge past the label and the value. The
   slider writes its handle's look inline, so these take precedence. */
.dialkit-background-popover .dialkit-slider-hashmarks { display: none; }
.dialkit-background-popover .dialkit-slider-handle { opacity: 0 !important; transform: translateY(-50%) scale(0.25) !important; }
.dialkit-background-popover :is(.dialkit-slider-active, .dialkit-slider:focus-visible) .dialkit-slider-handle { opacity: 0.5 !important; transform: translateY(-50%) scale(1) !important; }
/* Pin: a dot per place, across the popover's width; a pill slides to the picked one. */
.dialkit-background-position { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, 26px); padding: 4px; border-radius: var(--dial-radius); background: var(--dial-surface); }
.dialkit-background-position-pill { position: absolute; top: 4px; left: 4px; width: calc((100% - 8px) / 3); height: 26px; pointer-events: none; transition: transform 0.3s cubic-bezier(0.25, 1, 0.5, 1); }
.dialkit-background-position-pill::before { content: ''; position: absolute; inset: 2px 4px; border-radius: max(2px, calc(var(--dial-radius) - 4px)); background: var(--dial-surface-active); }
.dialkit-background-position-cell { position: relative; z-index: 1; display: grid; place-items: center; min-width: 0; padding: 0; border: 0; background: none; cursor: pointer; outline: none; }
.dialkit-background-position-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--dial-text-tertiary); transition: background 0.08s ease-out, box-shadow 0.08s ease-out; }
.dialkit-background-position-cell:hover .dialkit-background-position-dot { background: var(--dial-text-secondary); }
.dialkit-background-position-cell[aria-checked="true"] .dialkit-background-position-dot { background: var(--dial-text-primary); }
.dialkit-background-position-cell:focus-visible .dialkit-background-position-dot { box-shadow: 0 0 0 3px var(--dial-focus-ring); }
@media (prefers-reduced-motion: reduce) {
  .dialkit-background-popover { animation: none; }
  .dialkit-background .dialkit-segmented-pill, .dialkit-background-popover .dialkit-segmented-pill, .dialkit-background-position-pill,
  .dialkit-background-stops[data-dragging] .dialkit-background-stop { transition: none; }
}

/* Preset Manager */
.dialkit-preset-manager {
  position: relative;
  flex: 1;
}

.dialkit-preset-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: var(--dial-row-height);
  padding: 0 12px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-preset-trigger:hover {
  background: var(--dial-surface-hover);
}

.dialkit-preset-trigger[data-disabled="true"] {
  cursor: default;
}

.dialkit-preset-trigger[data-disabled="true"]:hover {
  background: var(--dial-surface);
}

.dialkit-preset-trigger[data-open="true"] {
  background: var(--dial-surface-active);
}

.dialkit-preset-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}


.dialkit-preset-dropdown {
  margin: 0;
  inset: auto;
  overflow-y: auto;
  overscroll-behavior: contain;
  width: max-content;
  background: var(--dial-dropdown-bg);
  border: 1px solid var(--dial-border);
  border-radius: 12px;
  padding: 4px;
  z-index: 10000;
  box-shadow: var(--dial-shadow-dropdown);
}

.dialkit-preset-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 4px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--dial-border);
}

.dialkit-preset-item {
  /* The row's fill, which its actions repeat where they cover the name. */
  --dial-preset-row-bg: transparent;
  position: relative;
  box-sizing: border-box;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  gap: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-preset-item + .dialkit-preset-item {
  margin-top: 2px;
}

.dialkit-preset-item:hover {
  --dial-preset-row-bg: var(--dial-surface-hover);
  background: var(--dial-preset-row-bg);
}

.dialkit-preset-item[data-active="true"] {
  --dial-preset-row-bg: var(--dial-surface-active);
  background: var(--dial-preset-row-bg);
}

.dialkit-preset-name {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialkit-preset-item[data-active="true"] .dialkit-preset-name {
  color: var(--dial-text-primary);
}

.dialkit-preset-item > .dialkit-preset-input {
  height: 24px;
  margin: 0 -7px;
  padding: 0 6px;
}

/* The actions sit over the end of the name, so the name keeps the whole row and stops before the
   icon shown at rest. They sit 2px in from the row's edges, clear of its focus ring. */
.dialkit-preset-item:has(> .dialkit-preset-actions) .dialkit-preset-name {
  padding-right: 24px;
}

.dialkit-preset-actions {
  position: absolute;
  top: 2px;
  right: 6px;
  bottom: 2px;
  display: flex;
  align-items: center;
}

/* The row's fill behind the actions, fading out over the name: the menu, then the row's own fill. */
.dialkit-preset-actions::before {
  content: '';
  position: absolute;
  inset: 0 0 0 -20px;
  background: linear-gradient(var(--dial-preset-row-bg), var(--dial-preset-row-bg)), var(--dial-dropdown-bg);
  -webkit-mask-image: linear-gradient(to right, transparent, #000 20px);
  mask-image: linear-gradient(to right, transparent, #000 20px);
  opacity: 0;
  transition: opacity 0.15s;
  pointer-events: none;
}

.dialkit-preset-item:hover .dialkit-preset-actions::before,
.dialkit-preset-item:focus-within .dialkit-preset-actions::before {
  opacity: 1;
}

.dialkit-preset-actions > * {
  position: relative;
}

.dialkit-preset-rename,
.dialkit-preset-lock,
.dialkit-preset-delete,
.dialkit-preset-more {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  overflow: hidden;
  opacity: 0.6;
  transition: width 0.15s, opacity 0.15s;
  flex-shrink: 0;
}

/* Rename, lock and delete fold behind the menu icon until it is hovered or focused.
   A locked row shows its lock in the menu icon's place, and rename on hover. */
.dialkit-preset-rename,
.dialkit-preset-lock,
.dialkit-preset-delete {
  width: 0;
  opacity: 0;
}

/* The icon shown at rest comes first in the keyboard order and sits at the row's end. */
.dialkit-preset-more,
.dialkit-preset-item[data-locked="true"] .dialkit-preset-lock {
  order: 1;
}

.dialkit-preset-more svg {
  stroke-width: 3;
}

.dialkit-preset-actions:hover > button,
.dialkit-preset-actions:focus-within > button,
:where(.dialkit-preset-item[data-locked="true"]:hover, .dialkit-preset-item[data-locked="true"]:focus-within) .dialkit-preset-rename {
  width: 24px;
  opacity: 0.6;
}

.dialkit-preset-actions:hover > .dialkit-preset-more,
.dialkit-preset-actions:focus-within > .dialkit-preset-more {
  opacity: 1;
}

/* A locked row's lock shows at full strength, and at the other icons' level while the row is in use. */
:where(.dialkit-preset-item[data-locked="true"]) .dialkit-preset-lock {
  width: 24px;
  opacity: 1;
}

:where(.dialkit-preset-item[data-locked="true"]:hover, .dialkit-preset-item[data-locked="true"]:focus-within) .dialkit-preset-lock {
  opacity: 0.6;
}

.dialkit-preset-item:focus-within { --dial-preset-row-bg: var(--dial-surface-hover); background: var(--dial-preset-row-bg); }

/* The name runs under the actions, which would cover the end of its focus ring: the ring goes
   round the whole row instead. */
.dialkit-preset-item > .dialkit-preset-name:focus-visible {
  outline: none;
}

.dialkit-preset-item:has(> .dialkit-preset-name:focus-visible) {
  outline: 2px solid var(--dial-focus-ring);
  outline-offset: -2px;
}

.dialkit-preset-actions > button:hover,
.dialkit-preset-actions > button:focus-visible {
  opacity: 1;
}

.dialkit-preset-actions svg {
  transition: color 150ms ease;
  width: 14px;
  height: 14px;
  color: var(--dial-text-focus);
  pointer-events: none;
}

.dialkit-preset-delete:hover svg {
  color: #ff3b30;
}

/* A swipe scrolls the menu; a long-press starts a reorder drag. */
.dialkit-preset-item[data-preset-id] {
  touch-action: pan-y;
}

.dialkit-preset-dropdown[data-dragging],
.dialkit-preset-dropdown[data-dragging] * {
  cursor: grabbing;
  user-select: none;
  -webkit-user-select: none;
}

.dialkit-preset-dropdown[data-dragging] .dialkit-preset-item[data-preset-id] {
  transition: transform 0.2s cubic-bezier(0.25, 1, 0.5, 1);
}

/* The dragged row lifts: a solid hover fill over the menu's own colour, so
   the rows it passes never show through, and a shadow under it. */
.dialkit-preset-dropdown[data-dragging] .dialkit-preset-item[data-dragging] {
  --dial-preset-row-bg: var(--dial-surface-hover);
  position: relative;
  z-index: 2;
  background: var(--dial-preset-row-bg);
  box-shadow:
    inset 0 0 0 100vmax var(--dial-preset-row-bg),
    inset 0 0 0 100vmax var(--dial-dropdown-bg),
    0 6px 16px rgba(0, 0, 0, 0.28);
  transition: none;
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-preset-dropdown[data-dragging] .dialkit-preset-item[data-preset-id],
  .dialkit-preset-rename,
  .dialkit-preset-lock,
  .dialkit-preset-delete,
  .dialkit-preset-more { transition: none; }
}

.dialkit-preset-save-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 8px 10px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.dialkit-preset-save-btn:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}

.dialkit-preset-save-btn svg {
  width: 12px;
  height: 12px;
}

.dialkit-preset-save-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px;
}

.dialkit-preset-input {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  font-family: inherit;
  font-size: 13px;
  color: var(--dial-text-primary);
  background: var(--dial-surface);
  border: 1px solid var(--dial-border);
  border-radius: 6px;
  outline: none;
}

.dialkit-preset-input:focus {
  border-color: var(--dial-text-label);
}

.dialkit-preset-input::placeholder {
  color: var(--dial-text-tertiary);
}

.dialkit-preset-confirm {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: var(--dial-surface);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-preset-confirm:hover:not(:disabled) {
  background: var(--dial-surface-hover);
}

.dialkit-preset-confirm:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.dialkit-preset-confirm svg {
  width: 14px;
  height: 14px;
  color: var(--dial-text-label);
}

/* Shortcut Pill */
.dialkit-shortcut-pill {
  display: inline-block;
  font-size: 10px;
  font-weight: 600;
  font-family: system-ui, -apple-system, sans-serif;
  color: var(--dial-text-tertiary);
  background: var(--dial-surface-subtle);
  padding: 1px 5px;
  border-radius: 4px;
  margin-left: 6px;
  letter-spacing: 0.02em;
  line-height: 16px;
  white-space: nowrap;
  vertical-align: middle;
  transition: color 0.15s, background 0.15s;
}

.dialkit-shortcut-pill-active {
  color: var(--dial-text-primary);
  background: var(--dial-border-hover);
}

/* Shortcuts Menu Trigger */
.dialkit-shortcuts-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--dial-row-height);
  height: var(--dial-row-height);
  padding: 0;
  flex-shrink: 0;
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  transition: background 0.15s;
}

.dialkit-shortcuts-trigger:hover {
  background: var(--dial-surface-hover);
}

.dialkit-shortcuts-trigger svg {
  width: 16px;
  height: 16px;
  color: var(--dial-text-label);
}

/* Shortcuts Dropdown */
.dialkit-shortcuts-dropdown {
  background: var(--dial-dropdown-bg);
  border: 1px solid var(--dial-border);
  border-radius: 12px;
  padding: 8px;
  z-index: 10000;
  box-shadow: var(--dial-shadow-dropdown);
  min-width: 200px;
}

.dialkit-shortcuts-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--dial-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 4px 8px 8px;
}

.dialkit-shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dialkit-shortcuts-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 6px;
}

.dialkit-shortcuts-row-key {
  font-size: 11px;
  font-weight: 600;
  font-family: ui-monospace, 'SF Mono', 'Courier New', monospace;
  color: var(--dial-text-secondary);
  background: var(--dial-surface-subtle);
  padding: 2px 6px;
  border-radius: 4px;
  min-width: 28px;
  text-align: center;
}

.dialkit-shortcuts-row-label {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
}

.dialkit-shortcuts-row-mode {
  font-size: 11px;
  font-weight: 500;
  color: var(--dial-text-tertiary);
  font-style: italic;
}

.dialkit-shortcuts-hint {
  font-size: 11px;
  color: var(--dial-text-tertiary);
  padding: 6px 8px 2px;
  border-top: 1px solid var(--dial-border);
  margin-top: 4px;
}

/* Hints: hold the hint key over a control to read what it does. */
.dialkit-hint {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 10000;
  box-sizing: border-box;
  width: max-content;
  max-width: var(--dial-hint-max-width);
  padding: 6px 8px;
  border: 1px solid var(--dial-border);
  border-radius: var(--dial-radius);
  background: var(--dial-dropdown-bg);
  box-shadow: var(--dial-shadow-dropdown);
  color: var(--dial-text-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  text-wrap: pretty;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  scale: 0.9;
  transform-origin: left bottom;
  transition: opacity 0.12s ease-out, scale 0.12s ease-out, visibility 0s 0.12s;
}

/* The hint and the dim share one layer, in the top layer where the browser
   has one, above an open picker or menu. The layer adds no box of its own:
   these undo the browser's popover style. */
.dialkit-hint-layer {
  position: fixed;
  inset: 0 auto auto 0;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  overflow: visible;
  background: none;
  color: inherit;
  pointer-events: none;
  /* A zoomed panel scales the layer from its corner (hints.ts). */
  transform-origin: 0 0;
}

.dialkit-hint[data-below] {
  transform-origin: left top;
}

.dialkit-hint[data-open] {
  opacity: 1;
  visibility: visible;
  scale: 1;
  transition: opacity 0.12s ease-out, scale 0.12s ease-out, translate 0.15s ease-out;
}

/* The rest of the panel fades toward its background, except the row whose
   hint shows: a box over the row casts a shadow over everything else. */
.dialkit-hint-dim {
  position: absolute;
  z-index: 9999;
  display: none;
  overflow: hidden;
  pointer-events: none;
}

.dialkit-hint-dim-hole {
  position: absolute;
  top: 0;
  left: 0;
  box-shadow: 0 0 0 100vmax color-mix(in srgb, var(--dial-glass-bg) calc(var(--dial-hint-dim) * 100%), transparent);
  transition: transform 0.15s ease-out, width 0.15s ease-out, height 0.15s ease-out;
}

.dialkit-hint-dim[data-open] {
  display: block;
  animation: dialkit-hint-dim-in 0.12s ease-out;
}

/* On release, it fades out where it is. */
.dialkit-hint-dim[data-leaving] {
  display: block;
  opacity: 0;
  transition: opacity 0.12s ease-out;
}

@keyframes dialkit-hint-dim-in { from { opacity: 0; } }

/* Under a divider like the panel title's. */
.dialkit-hint-tip {
  margin: 4px 0 0;
  padding: 10px 0 2px;
  border-top: 1px solid var(--dial-divider);
  color: var(--dial-text-label);
  opacity: 0.8;
  font-size: 12px;
  line-height: 1.4;
  text-wrap: pretty;
}

.dialkit-hint-tip-key {
  display: inline-block;
  min-width: 18px;
  padding: 0 5px;
  border: 1px solid var(--dial-border);
  border-radius: 4px;
  font: inherit;
  line-height: 16px;
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-hint, .dialkit-hint[data-open] { scale: none; transition: none; }
  .dialkit-hint-dim, .dialkit-hint-dim-hole { animation: none; transition: none; }
}

/* ── Light Theme ── */
.dialkit-root[data-theme="light"] {
  --dial-surface: rgba(0, 0, 0, 0.04);
  --dial-surface-hover: rgba(0, 0, 0, 0.08);
  --dial-surface-active: rgba(0, 0, 0, 0.1);
  --dial-surface-subtle: rgba(0, 0, 0, 0.06);

  --dial-divider: rgba(0, 0, 0, 0.08);

  --dial-text-root: #000000;
  --dial-text-section: rgba(0, 0, 0, 0.65);
  --dial-text-label: rgba(0, 0, 0, 0.6);
  --dial-text-focus: #000000;

  --dial-text-primary: rgba(0, 0, 0, 0.9);
  --dial-text-secondary: rgba(0, 0, 0, 0.55);
  --dial-text-tertiary: rgba(0, 0, 0, 0.35);

  --dial-border: rgba(0, 0, 0, 0.1);
  --dial-border-hover: rgba(0, 0, 0, 0.15);
  --dial-focus-ring: rgba(0, 0, 0, 0.55);
  --dial-quiet-fill: 5%;

  --dial-timeline-clip-overlay: rgba(0, 0, 0, 0.28);

  --dial-checker-a: #ffffff;
  --dial-checker-b: #dcdcdc;

  --dial-glass-bg: #fafafa;
  --dial-dropdown-bg: #ffffff;
  --dial-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  --dial-shadow-collapsed: 0 2px 10px rgba(0, 0, 0, 0.06);
  --dial-shadow-dropdown: 0 4px 16px rgba(0, 0, 0, 0.08);
}

/* Light mode: SVG visualization overrides */
.dialkit-root[data-theme="light"] .dialkit-spring-viz line {
  stroke: rgba(0, 0, 0, 0.08);
}

.dialkit-root[data-theme="light"] .dialkit-spring-viz line[stroke-dasharray] {
  stroke: rgba(0, 0, 0, 0.15);
}

.dialkit-root[data-theme="light"] .dialkit-spring-viz path {
  stroke: rgba(0, 0, 0, 0.5);
}

/* Light mode: toggle thumb needs shadow for definition */
.dialkit-root[data-theme="light"] .dialkit-toggle-thumb {
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.08);
}

/* ── System preference: light ── */
@media (prefers-color-scheme: light) {
  .dialkit-root[data-theme="system"] {
    --dial-surface: rgba(0, 0, 0, 0.04);
    --dial-surface-hover: rgba(0, 0, 0, 0.08);
    --dial-surface-active: rgba(0, 0, 0, 0.1);
    --dial-surface-subtle: rgba(0, 0, 0, 0.06);

    --dial-divider: rgba(0, 0, 0, 0.08);

    --dial-text-root: #000000;
    --dial-text-section: rgba(0, 0, 0, 0.65);
    --dial-text-label: rgba(0, 0, 0, 0.6);
    --dial-text-focus: #000000;

    --dial-text-primary: rgba(0, 0, 0, 0.9);
    --dial-text-secondary: rgba(0, 0, 0, 0.55);
    --dial-text-tertiary: rgba(0, 0, 0, 0.35);

    --dial-border: rgba(0, 0, 0, 0.1);
    --dial-border-hover: rgba(0, 0, 0, 0.15);
    --dial-focus-ring: rgba(0, 0, 0, 0.55);
  --dial-quiet-fill: 5%;

    --dial-timeline-clip-overlay: rgba(0, 0, 0, 0.28);

    --dial-checker-a: #ffffff;
    --dial-checker-b: #dcdcdc;

    --dial-glass-bg: #fafafa;
    --dial-dropdown-bg: #ffffff;
    --dial-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    --dial-shadow-collapsed: 0 2px 10px rgba(0, 0, 0, 0.06);
    --dial-shadow-dropdown: 0 4px 16px rgba(0, 0, 0, 0.08);
  }

  .dialkit-root[data-theme="system"] .dialkit-spring-viz line {
    stroke: rgba(0, 0, 0, 0.08);
  }

  .dialkit-root[data-theme="system"] .dialkit-spring-viz line[stroke-dasharray] {
    stroke: rgba(0, 0, 0, 0.15);
  }

  .dialkit-root[data-theme="system"] .dialkit-spring-viz path {
    stroke: rgba(0, 0, 0, 0.5);
  }

  .dialkit-root[data-theme="system"] .dialkit-toggle-thumb {
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.08);
  }

}

/* ── Timeline dock ── */
.dialkit-timeline {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 9998;
}

.dialkit-timeline[hidden] {
  display: none;
}

.dialkit-timeline-dock {
  position: relative;
  box-sizing: border-box;
  background: var(--dial-glass-bg);
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
  /* 12px all round. The top is the dock's, not the header's: a header
     background there would cover the inside of the dock's border. */
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--dial-text-tertiary) transparent;
}

.dialkit-timeline-resize-handle {
  position: absolute;
  top: -4px;
  left: 0;
  right: 0;
  z-index: 9;
  height: 10px;
  cursor: ns-resize;
  touch-action: none;
}

.dialkit-timeline-dock::-webkit-scrollbar {
  width: 8px;
}

.dialkit-timeline-dock::-webkit-scrollbar-track {
  background: transparent;
}

.dialkit-timeline-dock::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--dial-text-tertiary);
}

.dialkit-timeline-section {
  --dial-timeline-label-w: 96px;
  --dial-timeline-actions-w: 284px;
  --dial-timeline-header-h: var(--dial-row-height);
}

.dialkit-timeline-section + .dialkit-timeline-section {
  border-top: 1px solid var(--dial-border);
  padding-top: 12px;
}

.dialkit-timeline-header {
  display: grid;
  grid-template-columns: auto minmax(100px, 1fr) auto;
  align-items: center;
  gap: 12px;
  position: sticky;
  top: 0;
  z-index: 7;
  box-sizing: border-box;
  height: var(--dial-timeline-header-h);
  padding: 0;
  margin: 0;
  background: var(--dial-glass-bg);
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
}

.dialkit-timeline-header[data-open] {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
}

.dialkit-timeline-header:not([data-open]) {
  grid-template-columns: auto minmax(0, 1fr) auto;
}

.dialkit-timeline-time {
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--dial-text-label);
  white-space: nowrap;
}

.dialkit-timeline-overview {
  position: relative;
  min-width: 60px;
  height: 12px;
  border-radius: 999px;
  background: var(--dial-surface-subtle);
  overflow: hidden;
  cursor: col-resize;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.dialkit-timeline-overview-viewport {
  position: absolute;
  inset-block: 0;
  border-radius: inherit;
  pointer-events: none;
}

.dialkit-timeline-overview-viewport[data-zoomed] {
  background: color-mix(in srgb, var(--dial-text-tertiary) 18%, transparent);
  box-shadow: inset 0 0 0 1px var(--dial-border);
}

.dialkit-timeline-overview-progress {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 999px 0 0 999px;
  background: var(--dial-text-tertiary);
  opacity: 0.35;
  pointer-events: none;
}

.dialkit-timeline-overview-playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  border-radius: 2px;
  background: var(--dial-text-root);
  transform: translateX(-1px);
  pointer-events: none;
}

/* Play, replay and loop sit on the left; versions, Copy and collapse on
   the right. */
.dialkit-timeline-transport,
.dialkit-timeline-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dialkit-timeline-header[data-open] .dialkit-timeline-actions {
  width: auto;
  box-sizing: border-box;
  justify-content: flex-end;
  padding-left: 0;
}

.dialkit-timeline-actions .dialkit-preset-manager {
  flex: 0 0 120px;
  width: 120px;
}

.dialkit-timeline-chevron {
  background: none;
  border: none;
  width: var(--dial-row-height);
  height: var(--dial-row-height);
  padding: 2px;
  cursor: pointer;
  color: var(--dial-text-label);
  opacity: 0.6;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.15s;
}

.dialkit-timeline-chevron:hover {
  opacity: 1;
}

.dialkit-timeline-chevron svg {
  width: 16px;
  height: 16px;
  transition: transform 0.18s ease;
}

.dialkit-timeline-chevron[data-open="true"] svg {
  transform: rotate(180deg);
}

.dialkit-timeline-body {
  margin-top: 0;
  overflow: visible;
}

.dialkit-timeline-scroll-row {
  position: sticky;
  bottom: -12px;
  z-index: 6;
  display: grid;
  grid-template-columns: var(--dial-timeline-label-w) minmax(0, 1fr);
  margin-top: 6px;
  margin-bottom: -12px;
  padding: 4px 0 12px;
  background: var(--dial-glass-bg);
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
}

.dialkit-timeline-horizontal-scroll {
  min-width: 0;
  height: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--dial-text-tertiary) transparent;
  overscroll-behavior-x: contain;
}

.dialkit-timeline-horizontal-scroll > div {
  height: 1px;
}

.dialkit-timeline-horizontal-scroll::-webkit-scrollbar {
  height: 8px;
}

.dialkit-timeline-horizontal-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.dialkit-timeline-horizontal-scroll::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--dial-text-tertiary);
}

.dialkit-timeline-grid {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dialkit-timeline-row {
  display: grid;
  grid-template-columns: var(--dial-timeline-label-w) minmax(0, 1fr);
  align-items: stretch;
}

.dialkit-timeline-label {
  flex: 0 0 var(--dial-timeline-label-w);
  box-sizing: border-box; /* indent padding must not widen the column — every lane starts at the same x */
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  color: var(--dial-text-label);
  padding-right: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
}

/* A short ruler: ticks hang from its foot, labels run along its top. */
.dialkit-timeline-ruler {
  position: relative;
  min-width: 0;
  height: 22px;
  cursor: col-resize;
  touch-action: none;
  overflow: visible;
  user-select: none;
  -webkit-user-select: none;
  z-index: 5;
}

/* The row's top padding keeps a gap under the header, sticky or not. */
.dialkit-timeline-ruler-row {
  position: sticky;
  top: var(--dial-timeline-header-h);
  z-index: 6;
  box-sizing: border-box;
  height: 28px;
  padding-top: 6px;
  background: var(--dial-glass-bg);
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
}

.dialkit-timeline-tick {
  position: absolute;
  bottom: 0;
  width: 1px;
  height: 8px;
  background: var(--dial-timeline-tick-major);
  pointer-events: none;
}

.dialkit-timeline-tick-medium {
  height: 6px;
  background: var(--dial-timeline-tick-medium);
}

.dialkit-timeline-tick-fine {
  height: 4px;
  background: var(--dial-timeline-tick-fine);
}

.dialkit-timeline-tick-label {
  position: absolute;
  bottom: calc(100% + 1px);
  left: 0;
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 8.5px;
  line-height: 13px;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  color: var(--dial-timeline-tick-text);
  white-space: nowrap;
}

.dialkit-timeline-row {
  height: 28px;
}

/* ── Layer groups ── */

.dialkit-timeline-group-row {
  height: 22px;
}

.dialkit-timeline-group-row .dialkit-timeline-label {
  gap: 4px;
  font-weight: 600;
  color: var(--dial-text-root);
}

.dialkit-timeline-group-row .dialkit-timeline-lane {
  background: none;
}

.dialkit-timeline-group-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: 0;
  margin-left: -2px;
  cursor: pointer;
  color: var(--dial-text-tertiary);
}

.dialkit-timeline-group-toggle svg {
  width: 10px;
  height: 10px;
  transform: rotate(-90deg);
  transition: transform 0.15s ease;
}

.dialkit-timeline-group-toggle[data-open="true"] svg {
  transform: rotate(0deg);
}

.dialkit-timeline-row[data-grouped] .dialkit-timeline-label {
  padding-left: 14px;
}

.dialkit-timeline-lane {
  position: relative;
  flex: 1;
  background: var(--dial-surface-subtle);
  border-radius: 8px;
  overflow: hidden;
  /* Can't scroll: tabbing to a bar outside a zoomed view must not pull its row out of line with the ruler. */
  overflow: clip;
}

.dialkit-timeline-clip {
  position: absolute;
  top: 3px;
  bottom: 3px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 9px;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  box-sizing: border-box;
  overflow: hidden;
  z-index: 1;
  box-shadow: inset 0 0 0 999px var(--dial-timeline-clip-overlay);
}

.dialkit-timeline-clip-ghost {
  position: absolute;
  top: 4px;
  bottom: 4px;
  display: flex;
  border-radius: 5px;
  box-sizing: border-box;
  overflow: hidden;
  opacity: 0.18;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

.dialkit-timeline-clip-ghost-segment {
  height: 100%;
  flex-shrink: 0;
  box-sizing: border-box;
}

.dialkit-timeline-clip-ghost-segment + .dialkit-timeline-clip-ghost-segment {
  box-shadow: inset 1px 0 0 rgba(0, 0, 0, 0.5);
}

.dialkit-timeline-loop-infinity {
  position: absolute;
  top: 50%;
  right: 7px;
  z-index: 2;
  color: var(--dial-text-tertiary);
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  transform: translateY(-50%);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

.dialkit-timeline-clip[data-dragging] {
  cursor: grabbing;
}

.dialkit-timeline-clip[data-selected] {
  box-shadow:
    0 0 0 2px var(--dial-text-root),
    inset 0 0 0 999px var(--dial-timeline-clip-overlay);
}

.dialkit-timeline-clip-duration {
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 9.5px;
  font-variant-numeric: tabular-nums;
  color: rgba(0, 0, 0, 0.55);
  white-space: nowrap;
  pointer-events: none;
}

/* ── Single track ──
   Every clip shares one lane, so each bar carries its own name and the
   body drops the label column. */

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-body {
  --dial-timeline-label-w: 0px;
  /* The light theme darkens row bars with an overlay. A single-track bar
     sets its own greys, so it has none. */
  --dial-timeline-clip-overlay: transparent;
}

/* Bars draw in greys, not a hue per clip: they rest dim, the part the
   playhead has crossed is brighter, and each steps up again on hover. A
   selected or dragged bar is light, with dark text. Light themes mirror
   the relationships: bars sit below the ground and go dark when selected.
   The grips are washes, one step above whichever grey they sit on. */
.dialkit-timeline-section {
  --dial-timeline-tick-major: rgba(255, 255, 255, 0.4);
  --dial-timeline-tick-medium: rgba(255, 255, 255, 0.28);
  --dial-timeline-tick-fine: rgba(255, 255, 255, 0.18);
  --dial-timeline-tick-text: #71717b;
  --dial-timeline-flag-bg: #f3f3f3;
  --dial-timeline-flag-text: #414141;
  --dial-timeline-flag-border: rgba(255, 255, 255, 0.75);
  --dial-timeline-bar-rest: #2c2c2c;
  --dial-timeline-bar-played: #484848;
  --dial-timeline-bar-rest-hover: #3a3a3a;
  --dial-timeline-bar-played-hover: #575757;
  --dial-timeline-bar-text: rgba(255, 255, 255, 0.92);
  --dial-timeline-bar-grip: rgba(255, 255, 255, 0.11);
  --dial-timeline-bar-grip-hover: rgba(255, 255, 255, 0.22);
  --dial-timeline-sel-bar: #b9b9b9;
  --dial-timeline-sel-bar-hover: #cacaca;
  --dial-timeline-sel-played: #ffffff;
  --dial-timeline-sel-text: rgba(0, 0, 0, 0.78);
  --dial-timeline-sel-dur: rgba(0, 0, 0, 0.55);
  --dial-timeline-sel-grip: rgba(0, 0, 0, 0.16);
  --dial-timeline-sel-grip-hover: rgba(0, 0, 0, 0.3);
}

.dialkit-root[data-theme="light"] .dialkit-timeline-section {
  --dial-timeline-tick-major: rgba(0, 0, 0, 0.45);
  --dial-timeline-tick-medium: rgba(0, 0, 0, 0.32);
  --dial-timeline-tick-fine: rgba(0, 0, 0, 0.2);
  --dial-timeline-flag-bg: #2e2e2e;
  --dial-timeline-flag-text: #f3f3f3;
  --dial-timeline-flag-border: rgba(0, 0, 0, 0.35);
  --dial-timeline-bar-rest: #d1d1d1;
  --dial-timeline-bar-played: #b3b3b3;
  --dial-timeline-bar-rest-hover: #c2c2c2;
  --dial-timeline-bar-played-hover: #a4a4a4;
  --dial-timeline-bar-text: rgba(0, 0, 0, 0.85);
  --dial-timeline-bar-grip: rgba(0, 0, 0, 0.13);
  --dial-timeline-bar-grip-hover: rgba(0, 0, 0, 0.26);
  --dial-timeline-sel-bar: #6b6b6b;
  --dial-timeline-sel-bar-hover: #5a5a5a;
  --dial-timeline-sel-played: #2c2c2c;
  --dial-timeline-sel-text: rgba(255, 255, 255, 0.92);
  --dial-timeline-sel-dur: rgba(255, 255, 255, 0.7);
  --dial-timeline-sel-grip: rgba(255, 255, 255, 0.3);
  --dial-timeline-sel-grip-hover: rgba(255, 255, 255, 0.5);
}

@media (prefers-color-scheme: light) {
  .dialkit-root[data-theme="system"] .dialkit-timeline-section {
    --dial-timeline-tick-major: rgba(0, 0, 0, 0.45);
    --dial-timeline-tick-medium: rgba(0, 0, 0, 0.32);
    --dial-timeline-tick-fine: rgba(0, 0, 0, 0.2);
    --dial-timeline-flag-bg: #2e2e2e;
    --dial-timeline-flag-text: #f3f3f3;
    --dial-timeline-flag-border: rgba(0, 0, 0, 0.35);
    --dial-timeline-bar-rest: #d1d1d1;
    --dial-timeline-bar-played: #b3b3b3;
    --dial-timeline-bar-rest-hover: #c2c2c2;
    --dial-timeline-bar-played-hover: #a4a4a4;
    --dial-timeline-bar-text: rgba(0, 0, 0, 0.85);
    --dial-timeline-bar-grip: rgba(0, 0, 0, 0.13);
    --dial-timeline-bar-grip-hover: rgba(0, 0, 0, 0.26);
    --dial-timeline-sel-bar: #6b6b6b;
    --dial-timeline-sel-bar-hover: #5a5a5a;
    --dial-timeline-sel-played: #2c2c2c;
    --dial-timeline-sel-text: rgba(255, 255, 255, 0.92);
    --dial-timeline-sel-dur: rgba(255, 255, 255, 0.7);
    --dial-timeline-sel-grip: rgba(255, 255, 255, 0.3);
    --dial-timeline-sel-grip-hover: rgba(255, 255, 255, 0.5);
  }
}

/* The lane is 34px, so a bar is 28px. Each adapter draws a bar 1px short
   of its span on each side, which leaves a hairline of lane between butted
   bars; its clear border keeps the fill, grips and labels 1px inside. */
.dialkit-timeline-section[data-track="single"] .dialkit-timeline-row:not(.dialkit-timeline-ruler-row) {
  height: 34px;
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip {
  justify-content: space-between;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 6px;
  background-color: var(--dial-timeline-bar-rest);
  transition: background-color 0.15s;
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:hover {
  background-color: var(--dial-timeline-bar-rest-hover);
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:is([data-selected], [data-dragging]) {
  background-color: var(--dial-timeline-sel-bar);
  /* The light bar says "selected" on its own: no ring. */
  box-shadow: none;
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip[data-selected]:hover {
  background-color: var(--dial-timeline-sel-bar-hover);
}

.dialkit-timeline-clip-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  background: var(--dial-timeline-bar-played);
  transition: background 0.15s;
  pointer-events: none;
}

.dialkit-timeline-clip:hover .dialkit-timeline-clip-fill {
  background: var(--dial-timeline-bar-played-hover);
}

.dialkit-timeline-clip:is([data-selected], [data-dragging]) .dialkit-timeline-clip-fill {
  background: var(--dial-timeline-sel-played);
}

.dialkit-timeline-clip-name {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 500;
  color: var(--dial-timeline-bar-text);
  pointer-events: none;
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip-duration {
  position: relative;
  font-size: 10.5px;
  color: var(--dial-timeline-bar-text);
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:is([data-selected], [data-dragging]) .dialkit-timeline-clip-name {
  color: var(--dial-timeline-sel-text);
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:is([data-selected], [data-dragging]) .dialkit-timeline-clip-duration {
  color: var(--dial-timeline-sel-dur);
}

/* Each edge keeps a grip in sight. Under the pointer it brightens and grows
   a little taller, so the mark and the resize cursor agree. */
.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip-handle::after {
  content: '';
  position: absolute;
  top: 8px;
  bottom: 8px;
  width: 2px;
  border-radius: 2px;
  background: var(--dial-timeline-bar-grip);
  transition: background 0.15s, transform 0.15s;
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip-handle:hover::after {
  background: var(--dial-timeline-bar-grip-hover);
  transform: scaleY(1.25);
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:is([data-selected], [data-dragging]) .dialkit-timeline-clip-handle::after {
  background: var(--dial-timeline-sel-grip);
}

.dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip:is([data-selected], [data-dragging]) .dialkit-timeline-clip-handle:hover::after {
  background: var(--dial-timeline-sel-grip-hover);
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip-handle::after { transition: background 0.15s; }
  .dialkit-timeline-section[data-track="single"] .dialkit-timeline-clip-handle:hover::after { transform: none; }
}

.dialkit-timeline-clip-handle[data-edge="start"]::after {
  left: 3px;
}

.dialkit-timeline-clip-handle[data-edge="end"]::after {
  right: 3px;
}

/* ── Sequence segments ──
   A steps clip is one bar sliced into legs; boundaries between legs are
   drag handles that retime the leg to their left. */

.dialkit-timeline-clip[data-steps] {
  padding: 0;
  justify-content: flex-start;
}

.dialkit-timeline-clip-segment {
  position: relative;
  height: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 8px;
  box-sizing: border-box;
  overflow: hidden;
}

.dialkit-timeline-clip-segment + .dialkit-timeline-clip-segment {
  box-shadow: inset 1.5px 0 0 rgba(0, 0, 0, 0.25);
}

.dialkit-timeline-clip-segment:hover {
  background: rgba(0, 0, 0, 0.06);
}

.dialkit-timeline-clip-segment[data-selected] {
  background: rgba(0, 0, 0, 0.12);
}

/* ── Property tracks ──
   A props clip's row is a read-only composite — click to expand. Each
   property expands into a full track row: a complete clip bar whose
   position is the track's delay. */

.dialkit-timeline-clip[data-composite] {
  cursor: pointer;
}

.dialkit-timeline-track-row .dialkit-timeline-label {
  font-size: 13px;
  color: var(--dial-text-tertiary);
  padding-left: 26px;
}

.dialkit-timeline-track-row[data-grouped] .dialkit-timeline-label {
  padding-left: 32px;
}

.dialkit-timeline-clip-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: ew-resize;
}

.dialkit-timeline-clip-handle[data-edge="start"] {
  left: 0;
}

.dialkit-timeline-clip-handle[data-edge="end"] {
  right: 0;
}

.dialkit-timeline-playhead-control {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 12px;
  margin-left: -6px;
  cursor: ew-resize;
  touch-action: none;
}

.dialkit-timeline-playhead-anchor {
  position: sticky;
  top: calc(var(--dial-timeline-header-h) + 17px);
  z-index: 8;
  width: 0;
  height: 0;
  margin-left: 6px;
}

.dialkit-timeline-playhead-anchor::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 12px;
  background: var(--dial-text-root);
  pointer-events: none;
}

/* The flag hugs its digits and centres on the playhead. */
.dialkit-timeline-playhead-flag {
  position: absolute;
  top: 0;
  left: var(--dial-timeline-playhead-flag-offset, 0px);
  z-index: 1;
  height: 18px;
  padding: 0 4px;
  box-sizing: border-box;
  border: 1px solid var(--dial-timeline-flag-border);
  border-radius: 6px;
  background: var(--dial-timeline-flag-bg);
  color: var(--dial-timeline-flag-text);
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 9.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
  line-height: 16px;
  text-align: center;
  white-space: nowrap;
  transform: translate(-50%, -50%);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
  transition: top 0.12s ease;
}

.dialkit-timeline-playhead-stem {
  position: absolute;
  top: 27px;
  bottom: 0;
  left: 6px;
  z-index: 5;
  width: 1px;
  background: var(--dial-text-root);
  pointer-events: none;
}

/* ── Timeline clip popover ── */
.dialkit-timeline-popover {
  position: fixed;
  z-index: 10000;
  background: var(--dial-glass-bg);
  border: 1px solid var(--dial-border);
  border-radius: 14px;
  backdrop-filter: blur(var(--dial-backdrop-blur));
  -webkit-backdrop-filter: blur(var(--dial-backdrop-blur));
  box-shadow: var(--dial-shadow);
  padding: 10px 12px;
  box-sizing: border-box;
  max-height: 60vh;
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.dialkit-timeline-popover::-webkit-scrollbar {
  display: none;
}

.dialkit-timeline-popover-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 2px 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--dial-border);
}

.dialkit-timeline-popover-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--dial-text-root);
  letter-spacing: -0.01em;
}

.dialkit-timeline-popover-close {
  width: 24px;
  height: 24px;
  margin-left: auto;
  padding: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: none;
  color: var(--dial-text-tertiary);
  cursor: pointer;
}

.dialkit-timeline-popover-close:hover {
  color: var(--dial-text-root);
  background: var(--dial-surface-hover);
}

.dialkit-timeline-popover-close svg {
  width: 14px;
  height: 14px;
}

.dialkit-timeline-popover-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dialkit-timeline-popover-body > .dialkit-folder:first-child {
  margin-top: 0;
  border-top: none;
}

@media (max-width: 720px) {
  .dialkit-timeline-dock {
    padding: 12px 10px;
  }

  .dialkit-timeline-header {
    grid-template-columns: auto minmax(40px, 1fr) auto;
    gap: 8px;
  }

  .dialkit-timeline-section {
    --dial-timeline-label-w: 76px;
    --dial-timeline-actions-w: 270px;
  }

  .dialkit-timeline-time {
    font-size: 11px;
  }

  .dialkit-timeline-overview {
    height: 12px;
  }

  .dialkit-timeline-actions {
    min-width: 0;
  }

  .dialkit-timeline-actions .dialkit-preset-manager {
    flex-basis: 100px;
    width: 100px;
  }

  .dialkit-timeline-chevron {
    width: 26px;
    height: 28px;
    justify-content: center;
    padding: 0;
  }

  .dialkit-timeline-grid {
    min-width: 0;
  }
}

/* Keyboard focus stays inside each control so scrolling never clips its edge. */
.dialkit-root :where(button, input, textarea, [tabindex]):focus {
  outline: none;
}
.dialkit-root :where(button, [role="slider"], [role="button"], [role="separator"], .dialkit-color-plane, .dialkit-pad-surface):focus-visible {
  outline: 2px solid var(--dial-focus-ring);
  outline-offset: -2px;
}
.dialkit-folder-header-top[role="button"] { border-radius: 5px; }
.dialkit-panel-inner[data-collapsed="true"] .dialkit-folder-header-top { border-radius: 50%; }
.dialkit-slider:focus-visible .dialkit-slider-value,
.dialkit-slider:focus-within .dialkit-slider-value { color: var(--dial-text-focus); }
.dialkit-slider:focus-visible .dialkit-slider-fill { background: var(--dial-border-hover); }
.dialkit-select-option:focus-visible { background: var(--dial-surface-hover); color: var(--dial-text-focus); }
/* A control focused by a pointer keeps no ring when the keys are used next, such as a pressed slider's arrows. */
.dialkit-root [data-pointer-focus]:focus-visible { outline: none; }
/* Text fields always match :focus-visible, so a pointer focus is marked to keep their ring to the keyboard. */
.dialkit-slider:has(.dialkit-slider-input:focus-visible:not([data-pointer-focus])),
.dialkit-color-control:has(.dialkit-color-value:focus-visible:not([data-pointer-focus])),
.dialkit-text-control:has(.dialkit-text-input:focus-visible:not([data-pointer-focus])),
.dialkit-labeled-control:has(.dialkit-text-input:focus-visible:not([data-pointer-focus])),
.dialkit-fields-field:has(.dialkit-fields-input:focus-visible:not([data-pointer-focus])) {
  outline: 2px solid var(--dial-focus-ring);
  outline-offset: -2px;
}
/* Field values light up under the pointer. */
.dialkit-color-control:hover .dialkit-color-value:not([aria-invalid="true"]),
.dialkit-text-control:hover .dialkit-text-input,
.dialkit-labeled-control:hover .dialkit-text-input,
.dialkit-pad-field:hover .dialkit-pad-value,
.dialkit-fields-field:hover .dialkit-fields-value { color: var(--dial-text-focus); }
.dialkit-color-css-input:focus-visible { outline: none; }
.dialkit-shortcuts-dropdown { margin: 0; inset: auto; overflow-y: auto; }
@media (forced-colors: active) {
  .dialkit-root { --dial-focus-ring: Highlight; }
}

/* Read by screen readers only: Save changes and Copy prompt announce their results here. */
.dialkit-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.dialkit-preset-check {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  color: var(--dial-text-focus);
}

.dialkit-preset-divider {
  height: 1px;
  margin: 4px 0;
  background: var(--dial-surface-subtle);
}

.dialkit-preset-create {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dial-text-label);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 150ms;
}

.dialkit-preset-create:hover,
.dialkit-preset-create:focus-visible {
  background: var(--dial-surface-hover);
}

/* ---------------------------------------------------------------------------
   Version gallery (DialRoot versions="thumbnails")
   --------------------------------------------------------------------------- */

.dialkit-versions [hidden] {
  display: none !important;
}

.dialkit-versions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 12px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--dial-border);
}

.dialkit-folder[data-version-overview] [data-version-action] {
  opacity: 0.35;
  pointer-events: none;
}

.dialkit-versions-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 6px;
  /* About two and a half rows; the rest scrolls. */
  max-height: calc(var(--dialkit-version-row, 78px) * 2.5);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  /* Room for the active ring inside the scroll clip. */
  padding: 2px;
  margin: -2px;
}

.dialkit-versions-strip::-webkit-scrollbar {
  display: none;
}

.dialkit-version-thumb {
  flex: 0 0 calc((100% - 24px - 8px) / 2.15);
  scroll-snap-align: start;
}

.dialkit-version-thumb {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.dialkit-version-thumb[data-arrival="pending"] {
  visibility: hidden;
}

.dialkit-version-thumb[data-arrival] .dialkit-version-thumb-label {
  opacity: 0;
}

.dialkit-version-thumb-frame {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: var(--dialkit-version-aspect, 1.6);
  padding: 0;
  overflow: hidden;
  border: none;
  border-radius: 6px;
  background: var(--dial-surface);
  cursor: pointer;
  box-shadow: 0 0 0 1px var(--dial-border);
  transition: box-shadow 0.15s ease, transform 0.15s ease;
}

.dialkit-version-thumb-frame img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  pointer-events: none;
  user-select: none;
}

.dialkit-version-thumb-frame:hover {
  box-shadow: 0 0 0 1px var(--dial-border-hover);
}

.dialkit-version-thumb-frame:active {
  transform: scale(0.97);
}

.dialkit-version-thumb-frame:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--dial-focus-ring);
}

.dialkit-version-thumb[data-active="true"] .dialkit-version-thumb-frame {
  box-shadow: 0 0 0 1.5px var(--dial-text-primary);
}

.dialkit-version-thumb-label {
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  transition: opacity 0.3s cubic-bezier(0.42, 0, 1, 1);
  color: var(--dial-text-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dialkit-version-thumb[data-active="true"] .dialkit-version-thumb-label {
  color: var(--dial-text-primary);
}

/* While the all-versions grid is open, no version reads as selected. */
.dialkit-versions[data-overview] .dialkit-version-thumb[data-active="true"] .dialkit-version-thumb-frame {
  box-shadow: 0 0 0 1px var(--dial-border);
}

.dialkit-versions[data-overview] .dialkit-version-thumb[data-active="true"] .dialkit-version-thumb-label {
  color: var(--dial-text-tertiary);
}

span.dialkit-version-thumb-label {
  cursor: text;
}

.dialkit-version-thumb-input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  height: 15px;
  margin: -2px 0;
  padding: 0 3px;
  border: none;
  border-radius: 3px;
  outline: none;
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
  font-family: inherit;
  /* Inset, so the strip's scroll clip can't cut it at any edge. */
  box-shadow: inset 0 0 0 1px var(--dial-focus-ring);
}

.dialkit-version-thumb-delete {
  position: absolute;
  top: 3px;
  right: 3px;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.12s ease;
}

.dialkit-versions[data-overview] .dialkit-version-thumb-delete {
  display: none;
}

.dialkit-version-thumb-delete svg {
  width: 9px;
  height: 9px;
}

.dialkit-version-thumb:hover .dialkit-version-thumb-delete,
.dialkit-version-thumb-delete:focus-visible {
  opacity: 1;
}

/* A locked version (locked from the version menu) can't be deleted. */
.dialkit-version-thumb[data-locked="true"] .dialkit-version-thumb-delete {
  display: none;
}

.dialkit-versions-actions {
  display: flex;
  gap: 6px;
}

.dialkit-versions-button {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  /* As tall as the toolbar row above, so the grid button squares up with Copy prompt. */
  height: var(--dial-row-height);
  padding: 0 10px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  color: var(--dial-text-secondary);
  background: var(--dial-surface);
  border: none;
  border-radius: var(--dial-radius);
  cursor: pointer;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: background 0.15s ease, color 0.15s ease, opacity 0.15s ease;
}

.dialkit-versions-button:disabled {
  opacity: 0.35;
  pointer-events: none;
}

.dialkit-versions-button:hover {
  background: var(--dial-surface-hover);
  color: var(--dial-text-primary);
}

.dialkit-versions-button:active {
  background: var(--dial-surface-active);
}

.dialkit-versions-button[data-primary="true"] {
  color: var(--dial-text-primary);
}

.dialkit-versions-button[data-icon="true"] {
  flex: 0 0 var(--dial-row-height);
  padding: 0;
}

.dialkit-versions-button[aria-pressed="true"] {
  background: var(--dial-surface-active);
  color: var(--dial-text-primary);
}

.dialkit-versions-button svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

/* Appshot: shutter flash and the frame that flies into the panel. */
.dialkit-appshot {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9998; /* below the panel while the shutter is up */
  pointer-events: none;
}

.dialkit-appshot[data-flying] {
  z-index: 10001; /* above the panel for the flight into it */
}

.dialkit-appshot-card,
.dialkit-appshot-shadow {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  will-change: transform;
}

.dialkit-appshot-card {
  overflow: hidden;
  backface-visibility: hidden;
}

.dialkit-appshot-shadow {
  box-shadow: 0 10px 10px rgba(0, 0, 0, 0.3);
  opacity: 0;
  will-change: transform, opacity;
}

.dialkit-appshot-image,
.dialkit-appshot-shutter {
  position: absolute;
  inset: 0;
  will-change: opacity;
}

.dialkit-appshot-shutter {
  background: #fff; /* the flash: opaque white, as in ChatGPT's appshot */
  opacity: 0;
}

.dialkit-appshot-frame {
  display: block;
  width: 100%;
  height: 100%;
}

/* All-versions overlay */
.dialkit-version-overlay {
  --dialkit-overlay-bg: #f4f4f4;
  --dialkit-overlay-card: #ffffff;
  --dialkit-overlay-text: rgba(0, 0, 0, 0.88);
  --dialkit-overlay-muted: rgba(0, 0, 0, 0.45);
  --dialkit-overlay-ring: rgba(0, 0, 0, 0.85);
  --dialkit-overlay-shadow: 0 10px 40px rgba(0, 0, 0, 0.08);
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: var(--dialkit-overlay-bg);
  font-family: system-ui, -apple-system, 'SF Pro Display', sans-serif;
  -webkit-font-smoothing: antialiased;
}

.dialkit-version-overlay[data-theme="dark"] {
  --dialkit-overlay-bg: #0c0c0c;
  --dialkit-overlay-card: #1a1a1a;
  --dialkit-overlay-text: rgba(255, 255, 255, 0.92);
  --dialkit-overlay-muted: rgba(255, 255, 255, 0.45);
  --dialkit-overlay-ring: rgba(255, 255, 255, 0.9);
  --dialkit-overlay-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}

@media (prefers-color-scheme: dark) {
  .dialkit-version-overlay[data-theme="system"] {
    --dialkit-overlay-bg: #0c0c0c;
    --dialkit-overlay-card: #1a1a1a;
    --dialkit-overlay-text: rgba(255, 255, 255, 0.92);
    --dialkit-overlay-muted: rgba(255, 255, 255, 0.45);
    --dialkit-overlay-ring: rgba(255, 255, 255, 0.9);
    --dialkit-overlay-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  }
}

.dialkit-version-overlay-scroll {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
  padding: clamp(72px, 8vw, 128px) clamp(32px, 6vw, 96px) 96px;
}

.dialkit-version-overlay[data-animating="true"] .dialkit-version-overlay-scroll {
  overflow: hidden;
}

.dialkit-version-overlay-grid {
  display: grid;
  grid-template-columns: repeat(var(--dialkit-version-columns, 3), minmax(0, 1fr));
  gap: 56px 28px;
  max-width: 1656px;
  margin: 0 auto;
  transform-origin: 0 0;
  will-change: transform;
}

.dialkit-version-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  color: var(--dialkit-overlay-text);
}

.dialkit-version-card-frame {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: none;
  outline: none;
  cursor: pointer;
  aspect-ratio: var(--dialkit-version-aspect, 1.6);
  overflow: hidden;
  border-radius: var(--dialkit-card-radius, 14px);
  background: var(--dialkit-overlay-card);
  box-shadow: var(--dialkit-overlay-shadow);
}

/* Hover lift, on the gallery's spring. Off while the camera moves so the
   chosen card still lands exactly on the live page. */
@media (hover: hover) {
  .dialkit-version-card-frame {
    transition: transform 0.4681s linear(0, 0.0043, 0.0162 1.83%, 0.0853 4.56%, 0.5106 15.52%, 0.6846 20.99%, 0.7529 23.73%, 0.8258 27.38%, 0.8684 30.12%, 0.9118, 0.9428 37.42%, 0.9686, 0.9842 46.55%, 0.9944, 0.9992 57.5%, 1.0013 64.8%, 1.0002 99.48%);
  }

  .dialkit-version-overlay:not([data-animating], [data-closing]) .dialkit-version-card-frame:hover {
    transform: scale(1.02);
  }
}

.dialkit-version-card-frame img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  user-select: none;
  pointer-events: none;
}

.dialkit-version-card-frame::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  box-shadow: inset 0 0 0 0 var(--dialkit-overlay-ring);
  transition: box-shadow 0.15s ease;
}

.dialkit-version-card-frame:focus-visible::after {
  box-shadow: inset 0 0 0 3px var(--dialkit-overlay-ring);
}

.dialkit-version-card-label {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 8px;
  height: 22px;
  cursor: text;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--dialkit-overlay-muted);
  opacity: var(--dialkit-scene, 1);
}

.dialkit-version-card:hover .dialkit-version-card-label {
  color: var(--dialkit-overlay-text);
}

.dialkit-version-card-input {
  align-self: flex-start;
  width: min(100%, 240px);
  height: 22px;
  margin: 0 -6px;
  padding: 0 6px;
  border: none;
  border-radius: 6px;
  outline: none;
  background: var(--dialkit-overlay-card);
  box-shadow: 0 0 0 1.5px var(--dialkit-overlay-ring);
  color: var(--dialkit-overlay-text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.dialkit-version-overlay-close {
  position: fixed;
  top: 20px;
  left: 20px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--dialkit-overlay-card);
  color: var(--dialkit-overlay-text);
  box-shadow: var(--dialkit-overlay-shadow);
  cursor: pointer;
  opacity: var(--dialkit-scene, 1);
}

.dialkit-version-overlay-close svg {
  width: 14px;
  height: 14px;
}

/* ---------------------------------------------------------------------------
   Save changes and Copy prompt (source-actions.ts). Panel toolbar: a wide Save
   changes and a square Copy prompt, mirroring New version and the grid button
   below; Copy prompt alone fills the row. Timeline dock: two icon buttons.
   Save changes shows while dialkit/vite is connected; Copy prompt is primary
   alone or while it offers a copy, and quiet beside Save otherwise.
   --------------------------------------------------------------------------- */

.dialkit-actions-host {
  display: contents;
}

.dialkit-action {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--dial-row-height);
  height: var(--dial-row-height);
  margin: 0;
  padding: 0;
  flex-shrink: 0;
  border: none;
  border-radius: var(--dial-radius);
  font-family: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 150ms ease, opacity 150ms ease, transform 150ms cubic-bezier(0.3, 1.4, 0.5, 1);
}

.dialkit-action[data-wide] {
  flex: 1 1 0;
  min-width: 0;
  width: auto;
  padding: 0 8px;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
}

.dialkit-action[data-fill="primary"] {
  background-color: var(--dial-text-root);
  color: var(--dial-glass-bg);
}

.dialkit-action[data-fill="quiet"] {
  background-color: color-mix(in srgb, var(--dial-text-root) var(--dial-quiet-fill), transparent);
  color: var(--dial-text-primary);
}

.dialkit-action[data-fill="primary"]:hover {
  background-color: color-mix(in srgb, var(--dial-text-root) 80%, var(--dial-glass-bg));
}

.dialkit-action[data-fill="quiet"]:hover {
  background-color: color-mix(in srgb, var(--dial-text-root) calc(var(--dial-quiet-fill) * 2), transparent);
}

.dialkit-action:active:not([aria-disabled="true"]) {
  transform: scale(0.9);
}

.dialkit-action[data-wide]:active:not([aria-disabled="true"]) {
  transform: scale(0.98);
}

/* Keyboard focus: drawn outside the fill, so it shows on both fills in both themes. */
.dialkit-root .dialkit-action:focus-visible {
  outline: 2px solid var(--dial-focus-ring);
  outline-offset: 2px;
}

/* Nothing to save: aria-disabled, dimmed, no hover (the version gallery owns the real disabled). */
.dialkit-action[aria-disabled="true"] {
  opacity: 0.35;
  cursor: default;
}

.dialkit-action[data-fill="primary"][aria-disabled="true"]:hover {
  background-color: var(--dial-text-root);
}

.dialkit-action[aria-busy="true"] {
  cursor: progress;
}

/* The face: icon and label as one centred group. During a swap the old and new
   faces share one grid cell, each centred, so nothing moves sideways. */
.dialkit-action-stack {
  display: grid;
  grid-template-columns: minmax(0, auto);
  min-width: 0;
  max-width: 100%;
}

.dialkit-action-face {
  grid-area: 1 / 1;
  justify-self: center;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  white-space: nowrap;
}

.dialkit-action[data-wide] .dialkit-action-face {
  gap: 8px;
}

.dialkit-action-face[data-leaving] {
  pointer-events: none;
}

.dialkit-action .dialkit-action-icon {
  display: block;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: inherit;
}

.dialkit-action-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

/* Save's label morphs between its states (morph-text.ts): one inline-block per
   character, so the letters two labels share stay put while the rest fade.
   Leaving letters are taken out of the line (position: absolute, set by the
   script) for their fade, so nothing here clips. */
.dialkit-morph {
  position: relative;
  display: inline-block;
  overflow: visible;
  white-space: nowrap;
  /* Not the button's centre: while the width eases, the letters must stay on
     the box's left edge and ride it, or they jump to the new centre at once. */
  text-align: left;
}

.dialkit-morph > span {
  display: inline-block;
  white-space: pre;
}

/* The whole label, for screen readers; the letters themselves are aria-hidden. */
.dialkit-morph > [data-morph-sr] {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  user-select: none;
}

/* ---------------------------------------------------------------------------
   The Save changes icon (save-icon.ts). One mark, three poses, keyed off
   data-state on the <svg>: the same two strokes are the arrowhead, then two
   lines of code, then the check.

   saving     0ms   arrow presses 1.5px into the page · stem sinks into the head
             90ms   head opens flat: left arm lies down as the bottom line,
                    right arm swings up and grows into the top line
            640ms   loop 1300ms: lines wipe out to the right, type back in
                    (first retype done at 1630ms: SAVE_MIN_MS in source-apply.ts)
   saved      0ms   top line swings down into the check's long arm
             40ms   bottom line swings up into the short arm
            160ms   page pops
   --------------------------------------------------------------------------- */

.dialkit-save-icon {
  overflow: visible;
}

/* Transforms are in viewBox units: 12 12 is the icon's centre. */
.dialkit-save-icon :where(g, path) {
  transform-box: view-box;
  transform-origin: 12px 12px;
}

/* Drawable strokes (pathLength="1"). stroke-dashoffset 0 = drawn,
   1.01 = retracted into the start, -1.01 = retracted into the end. */
.dialkit-save-stem,
.dialkit-save-short,
.dialkit-save-long {
  stroke-dasharray: 1 2;
}

/* The mark is drawn where the check sits; as the arrow it is 1px to the right. */
.dialkit-save-mark {
  transform: translateX(1px);
  transition: transform 300ms cubic-bezier(0.2, 0, 0, 1);
}

.dialkit-save-stem {
  transition: stroke-dashoffset 200ms cubic-bezier(0.2, 0, 0, 1) 140ms, opacity 0s linear 140ms;
}

/* Both arms turn about the check's vertex, on a spring sampled into linear() (5% overshoot). */
.dialkit-save-short,
.dialkit-save-long {
  transform-origin: 11px 17px;
  transition:
    transform 460ms linear(0, 0.064, 0.211, 0.389, 0.563, 0.715, 0.836, 0.925, 0.985, 1.022, 1.04, 1.046, 1.044, 1.038, 1.03, 1.021, 1.014, 1.008, 1.004, 1.001, 0.999, 0.998, 0.998, 0.998, 1),
    stroke-dashoffset 300ms cubic-bezier(0.2, 0, 0, 1);
}

/* Idle: the arrowhead's right arm, shorter and a touch steeper than the check's. */
.dialkit-save-long {
  transform: rotate(3.37deg);
  stroke-dashoffset: 0.413;
}

.dialkit-save-icon:is([data-state="saving"], [data-state="saved"]) .dialkit-save-mark {
  transform: none;
}

.dialkit-save-icon:is([data-state="saving"], [data-state="saved"]) .dialkit-save-stem {
  stroke-dashoffset: 1.01;
  opacity: 0;
  transition: stroke-dashoffset 160ms cubic-bezier(0.5, 0, 1, 0.7), opacity 0s linear 160ms;
}

.dialkit-save-icon[data-state="saving"] .dialkit-save-dip {
  animation: dialkit-save-dip 420ms both;
}

/* Saving: the top line, 9,13 → 15,13. */
.dialkit-save-icon[data-state="saving"] .dialkit-save-long {
  transform: translate(-2px, -4px) rotate(48.37deg);
  stroke-dashoffset: 0;
  transition-delay: 90ms;
  animation: dialkit-save-line-top 1300ms 640ms infinite;
}

/* Saving: the bottom line, 9,16.5 → 12.5,16.5. */
.dialkit-save-icon[data-state="saving"] .dialkit-save-short {
  transform: translate(1.54px, -0.5px) rotate(-45deg);
  transition-delay: 90ms;
  animation: dialkit-save-line-bottom 1300ms 640ms infinite;
}

.dialkit-save-icon[data-state="saved"] .dialkit-save-long {
  transform: none;
  stroke-dashoffset: 0;
}

.dialkit-save-icon[data-state="saved"] .dialkit-save-short {
  transition-delay: 40ms;
}

.dialkit-save-icon[data-state="saved"] .dialkit-save-pop {
  animation: dialkit-save-pop 440ms 160ms both;
}

@keyframes dialkit-save-dip {
  0% { transform: translateY(0); animation-timing-function: cubic-bezier(0.5, 0, 1, 0.7); }
  32% { transform: translateY(1.5px); animation-timing-function: cubic-bezier(0.2, 0, 0, 1); }
  100% { transform: translateY(0); }
}

/* The lines wipe out to the right, then type back in from the left, top line first. */
@keyframes dialkit-save-line-top {
  0% { stroke-dashoffset: 0; animation-timing-function: cubic-bezier(0.5, 0, 1, 0.7); }
  16% { stroke-dashoffset: -1.01; animation-timing-function: step-end; }
  26% { stroke-dashoffset: 1.01; animation-timing-function: cubic-bezier(0.2, 0, 0, 1); }
  54%, 100% { stroke-dashoffset: 0; }
}

/* The bottom line's path runs right to left, so its signs are flipped. */
@keyframes dialkit-save-line-bottom {
  0%, 6% { stroke-dashoffset: 0; animation-timing-function: cubic-bezier(0.5, 0, 1, 0.7); }
  22% { stroke-dashoffset: 1.01; animation-timing-function: step-end; }
  48% { stroke-dashoffset: -1.01; animation-timing-function: cubic-bezier(0.2, 0, 0, 1); }
  76%, 100% { stroke-dashoffset: 0; }
}

@keyframes dialkit-save-pop {
  0% { transform: scale(1); animation-timing-function: cubic-bezier(0.2, 0, 0, 1); }
  38% { transform: scale(1.09); animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .dialkit-save-icon * {
    animation: none !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0s !important;
  }
}
`;
