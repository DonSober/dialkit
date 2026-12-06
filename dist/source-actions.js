// src/source-apply.ts
import { DialStore, sameDialValue } from "dialkit/store";

// src/store/shared.ts
function pageSingleton(name, create) {
  const registry = globalThis;
  const key = /* @__PURE__ */ Symbol.for(`dialkit.v2.${name}`);
  return registry[key] ?? (registry[key] = create());
}
function callListeners(listeners, ...args) {
  if (!listeners) return;
  for (const listener of listeners) {
    try {
      listener(...args);
    } catch (error) {
      console.error("[dialkit] A subscriber threw:", error);
    }
  }
}

// src/copy-instruction.ts
function buildCopyInstruction(hookName, panelName, values, paths, rawValues = values) {
  const pick = (path) => path in values ? values[path] : rawValues[path];
  const shownPaths = paths?.flatMap((path) => path.endsWith(".transition") ? [path, path.replace(/transition$/, "duration")] : [path]);
  const shown = shownPaths ? Object.fromEntries([...new Set(shownPaths)].filter((path) => pick(path) !== void 0).map((path) => [path, pick(path)])) : values;
  const jsonStr = JSON.stringify(shown, null, 2);
  if (hookName === "useDialTimeline" || hookName === "createDialTimeline") {
    return `Update the ${hookName} configuration for "${panelName}" with these values:

\`\`\`json
${jsonStr}
\`\`\`

Apply these values as the new defaults in the ${hookName} call. Keep the existing \`clip.current\` bindings while this timeline is being authored; do not convert the animation or remove DialKit yet.

Add this comment immediately above the ${hookName} call as a production handoff note:

\`\`\`tsx
// TODO(production): DialKit's clip.current values are the scrubbable authoring preview.
// Replace them with equivalent real Motion animations using the tuned timeline
// timings and transitions, then remove ${hookName} and <DialTimeline />.
\`\`\``;
  }
  return `Update the ${hookName} configuration for "${panelName}" with these values:

\`\`\`json
${jsonStr}
\`\`\`

Apply these values as the new defaults in the ${hookName} call.`;
}
var SAVE_HELPER_HINT = `DialKit can also write values like these straight into the source file, through a one-line helper in the project's dev config. If this project has no \`dialkit/vite\`, \`dialkit/next\`, \`dialkit/webpack\` or \`dialkit --\` line yet, add the one that matches its setup (see the Quick start table in \`node_modules/dialkit/README.md\`) and tell me, so the panel's Save changes button is there next time. Skip this if the helper is already set up, or if saving was turned off on purpose with \`save: false\`, \`--no-save\` or \`DIALKIT_SAVE\`.`;
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// src/writer/protocol.ts
var SOURCE_WRITER_KEY = "dialkit.sourceWriter";
var SOURCE_WRITER_EVENT = "dialkit:source-writer";
var TOKEN_HEADER = "x-dialkit-token";
var APPLY_PATH = "/apply";
var PING_PATH = "/ping";
function parseWriterConfig(value) {
  if (typeof value !== "string") return null;
  const m = /^(\d{1,5})(?::([A-Za-z0-9_-]{16,128}))?$/.exec(value.trim());
  if (!m) return null;
  const port = Number(m[1]);
  if (port < 1 || port > 65535) return null;
  return { port, token: m[2] ?? null };
}
function isLoopbackHostname(hostname) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  return h === "localhost" || h.endsWith(".localhost") || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h) || h === "::1" || /^0{0,4}(:0{0,4}){6}:0{0,3}1$/.test(h);
}

// src/writer/client.ts
var TIMEOUT_MS = 2e4;
var STARTED = /* @__PURE__ */ Symbol.for("dialkit.httpSourceWriter");
function configured() {
  let value;
  try {
    value = process.env.DIALKIT_WRITER;
  } catch {
  }
  if (!value) {
    const global = globalThis.DIALKIT_WRITER;
    if (typeof global === "string" || typeof global === "number") value = String(global);
  }
  return value || void 0;
}
function startHttpSourceWriter() {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
  }
  if (typeof window === "undefined" || typeof fetch !== "function") return;
  const g = globalThis;
  if (g[STARTED]) return;
  const raw = configured();
  if (!raw || !isLoopbackHostname(window.location.hostname)) return;
  const config = parseWriterConfig(raw);
  if (!config) {
    console.warn(`[dialkit] DIALKIT_WRITER is set but is not "<port>" or "<port>:<token>": ${JSON.stringify(raw)}`);
    return;
  }
  g[STARTED] = true;
  const KEY = Symbol.for(SOURCE_WRITER_KEY);
  const base = `http://127.0.0.1:${config.port}`;
  const headers = config.token ? { [TOKEN_HEADER]: config.token } : {};
  const announce = () => window.dispatchEvent(new Event(SOURCE_WRITER_EVENT));
  const writer = {
    async apply(request2) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      let response;
      try {
        response = await fetch(base + APPLY_PATH, {
          method: "POST",
          headers: { ...headers, "content-type": "application/json" },
          body: JSON.stringify({ request: request2 }),
          signal: controller.signal,
          credentials: "omit",
          cache: "no-store"
        });
      } catch {
        clearTimeout(timer);
        if (controller.signal.aborted) throw new Error("the dev server did not answer");
        disconnect();
        throw new Error("the dev server disconnected");
      }
      clearTimeout(timer);
      let reply;
      try {
        reply = await response.json();
      } catch {
        throw new Error(`the dev server answered ${response.status} without a result`);
      }
      if (typeof reply?.error === "string") throw new Error(reply.error);
      return { results: reply.results, site: reply.site };
    }
  };
  const disconnect = () => {
    if (g[KEY] !== writer) return;
    delete g[KEY];
    announce();
  };
  void fetch(base + PING_PATH, { headers, credentials: "omit", cache: "no-store" }).then((response) => {
    if (!response.ok) {
      console.warn(`[dialkit] the source writer at ${base} refused this page (${response.status}); Save changes stays off`);
      return;
    }
    if (g[KEY] === writer) return;
    g[KEY] = writer;
    announce();
  }).catch(() => {
    console.warn(`[dialkit] DIALKIT_WRITER points at ${base}, but nothing answered there; Save changes stays off. Is the dev server running?`);
  });
}

// src/source-writer.ts
function getSourceWriter() {
  const writer = globalThis[Symbol.for(SOURCE_WRITER_KEY)];
  return writer && typeof writer.apply === "function" ? writer : null;
}
function subscribeSourceWriter(listener) {
  startHttpSourceWriter();
  const target = globalThis.window;
  if (!target) return () => {
  };
  target.addEventListener(SOURCE_WRITER_EVENT, listener);
  return () => target.removeEventListener(SOURCE_WRITER_EVENT, listener);
}

// src/source-apply.ts
function getSourceWriter2() {
  const store = DialStore;
  const capable = typeof store.getDefaults === "function" && typeof store.markApplied === "function" && typeof store.hasExplicitId === "function";
  return capable ? getSourceWriter() : null;
}
function sourceEditPaths(panelId) {
  const values = DialStore.getValues(panelId);
  const defaults = DialStore.getDefaults(panelId);
  if (!defaults) return [];
  return Object.keys(defaults).filter((path) => path in values && !sameDialValue(values[path], defaults[path]));
}
function countSourceEdits(panelId) {
  return sourceEditPaths(panelId).length;
}
function controlsByPath(controls, into = /* @__PURE__ */ new Map()) {
  for (const control of controls) {
    into.set(control.path, control);
    if (control.children) controlsByPath(control.children, into);
  }
  return into;
}
function wireControl(control) {
  if (!control) return { type: "unknown" };
  const { type, min, max, step, options, pad, placeholder } = control;
  return { type, min, max, step, options, pad, placeholder };
}
async function applyPanelToSource(panelId, options) {
  const panel = DialStore.getPanel(panelId);
  const defaults = DialStore.getDefaults(panelId);
  const paths = sourceEditPaths(panelId);
  if (!panel || !defaults || !paths.length) return { status: "unchanged", written: 0, skipped: [], copied: false };
  const values = { ...DialStore.getValues(panelId) };
  const controls = controlsByPath(panel.controls);
  const edits = paths.map((path) => ({
    path,
    value: values[path],
    expected: defaults[path],
    control: wireControl(controls.get(path))
  }));
  const request2 = {
    kind: panel.kind === "timeline" ? "timeline" : "panel",
    name: panel.name,
    ...DialStore.hasExplicitId(panelId) ? { id: panelId } : {},
    defaults: { ...defaults },
    edits
  };
  let written = [];
  let skipped;
  let site;
  const writer = getSourceWriter2();
  if (!writer) {
    skipped = paths.map((path) => ({ path, reason: "no source writer is connected" }));
  } else {
    try {
      const reply = await writer.apply(request2);
      const results = new Map((Array.isArray(reply?.results) ? reply.results : []).map((result) => [result.path, result]));
      written = paths.filter((path) => results.get(path)?.status === "written");
      skipped = paths.filter((path) => results.get(path)?.status !== "written").map((path) => ({ path, reason: results.get(path)?.reason ?? "nothing to write" }));
      site = reply?.site;
      if (written.length) DialStore.markApplied(panelId, Object.fromEntries(written.map((path) => [path, values[path]])));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      skipped = paths.map((path) => ({ path, reason }));
    }
  }
  let copied = false;
  let copyPrompt;
  if (skipped.length) {
    const copyValues = options.normalizeCopy ? options.normalizeCopy(values) : values;
    const prompt = buildCopyInstruction(options.hookName, panel.name, copyValues, skipped.map((entry) => entry.path), values);
    copied = await copyText(prompt);
    if (!copied) copyPrompt = prompt;
    const where = written.length ? `${written.length} saved to source; these were not` : "Nothing was saved to source";
    const retry = written.length ? "click Copy prompt to copy them" : "click Copy prompt to copy all values";
    console.warn(
      `[dialkit] "${panel.name}": ${where}${copied ? " (copied to the clipboard as a prompt)" : ""}:
` + skipped.map((entry) => `  ${entry.path}: ${entry.reason}`).join("\n") + (copied ? "" : `
The clipboard refused them; ${retry}, or copy from here:

${prompt}`)
    );
  }
  const status = written.length ? skipped.length ? "partial" : "applied" : copied ? "copied" : "failed";
  return { status, written: written.length, skipped, copied, copyPrompt, site };
}
var SAVE_LABEL = "Save changes";
var SAVE_EMPTY_TITLE = "No changes to save";
var SAVING_LABEL = "Saving\u2026";
var COPY_LABEL = "Copy prompt";
var SAVE_MIN_MS = 1650;
var FEEDBACK_SHORT_MS = 1500;
var FEEDBACK_LONG_MS = 2500;
var COPY_OFFER_MS = 1e4;
var FACE_SWAP = { duration: 180, offset: 4, blur: 2, easing: "cubic-bezier(0.2, 0, 0, 1)" };
var countValues = (n) => `${n} value${n === 1 ? "" : "s"}`;
function sourceApplyFeedback(summary) {
  const reasons = summary.skipped.map((entry) => `${entry.path}: ${entry.reason}`).join("\n");
  const into = summary.site ? ` to ${summary.site.file}` : "";
  const skipped = summary.skipped.length;
  const attempted = summary.written + skipped;
  const withReasons = (text) => reasons ? `${text}:
${reasons}` : text;
  const failed = { state: "failed", icon: "close", label: "Couldn't save", title: withReasons("Nothing could be saved"), duration: FEEDBACK_LONG_MS };
  switch (summary.status) {
    case "applied": {
      const saved = `Saved ${countValues(summary.written)}${into}`;
      return {
        save: { state: "saved", icon: "check", label: "Saved", title: saved, duration: FEEDBACK_SHORT_MS },
        message: saved
      };
    }
    case "partial": {
      const saved = `Saved ${summary.written} of ${countValues(attempted)}${into}`;
      const save = { state: "partial", icon: "check", label: `Saved ${summary.written} of ${attempted}`, title: withReasons(`${saved}. Not saved`), duration: FEEDBACK_LONG_MS };
      if (summary.copyPrompt) {
        const offer = `Copy the ${countValues(skipped)} that couldn't be saved`;
        return {
          save,
          copy: { state: "offer", icon: "clipboard", label: `Copy ${skipped}`, title: offer, duration: COPY_OFFER_MS, offer: { prompt: summary.copyPrompt, count: skipped } },
          message: `${saved}. Use Copy prompt to copy the ${countValues(skipped)} that couldn't be saved`
        };
      }
      const copied = `Copied prompt for ${countValues(skipped)} that couldn't be saved`;
      return {
        save,
        copy: { state: "partial", icon: "check", label: `Copied ${skipped}`, title: copied, duration: FEEDBACK_LONG_MS },
        message: `${saved}. ${copied}`
      };
    }
    case "copied": {
      const copied = `Copied prompt for ${countValues(skipped)} that couldn't be saved`;
      return {
        save: failed,
        copy: { state: "copied", icon: "check", label: "Copied", title: copied, duration: FEEDBACK_LONG_MS },
        message: `Nothing could be saved. ${copied}`
      };
    }
    case "failed":
      return {
        save: failed,
        copy: { state: "offer", icon: "clipboard", label: COPY_LABEL, title: "Nothing could be saved. Copy the prompt", duration: COPY_OFFER_MS, offer: { count: skipped } },
        message: "Nothing could be saved. Use Copy prompt to copy the values"
      };
    default:
      return null;
  }
}
var COPY_DONE_FEEDBACK = { state: "copied", icon: "check", label: "Copied", title: "Copied the prompt", duration: FEEDBACK_SHORT_MS };
function sourceApplyCopyFeedback(copied, count) {
  return copied ? { state: "copied", icon: "check", label: `Copied ${count}`, title: `Copied prompt for ${countValues(count)} that couldn't be saved`, duration: FEEDBACK_SHORT_MS } : { state: "failed", icon: "close", label: "Couldn't copy", title: "The clipboard refused the values; they're in the browser console", duration: FEEDBACK_LONG_MS };
}
var HELD_KEY = "dialkit:source-apply-feedback";
var held = pageSingleton("sourceActions.v1", () => ({ requests: /* @__PURE__ */ new Map(), listeners: /* @__PURE__ */ new Set() }));
function heldKey(panelId) {
  const panel = DialStore.getPanel(panelId);
  if (!panel) return null;
  return DialStore.hasExplicitId(panelId) ? `id:${panelId}` : `${panel.kind ?? "panel"}:${panel.name}`;
}
function sessionStore() {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}
var live = (entry, now) => typeof entry?.until === "number" && entry.until > now;
function readStored() {
  try {
    const parsed = JSON.parse(sessionStore()?.getItem(HELD_KEY) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}
function writeStored(key, shown) {
  const now = Date.now();
  const all = {};
  for (const [other, value] of Object.entries({ ...readStored(), [key]: shown })) {
    const kept = Object.fromEntries(Object.entries(value ?? {}).filter(([, part]) => live(part, now)));
    if (Object.keys(kept).length) all[other] = kept;
  }
  try {
    if (Object.keys(all).length) sessionStore()?.setItem(HELD_KEY, JSON.stringify(all));
    else sessionStore()?.removeItem(HELD_KEY);
  } catch {
  }
}
function request(key) {
  let entry = held.requests.get(key);
  if (entry) return entry;
  entry = { busy: false, shown: {}, timers: {} };
  held.requests.set(key, entry);
  const stored = readStored()[key];
  const now = Date.now();
  for (const part of ["save", "copy"]) {
    const value = stored?.[part];
    if (live(value, now) && value?.feedback?.label) keep(key, entry, part, value);
  }
  if (live(stored?.message, now) && typeof stored?.message?.text === "string") keep(key, entry, "message", stored.message);
  return entry;
}
function keep(key, entry, part, value) {
  clearTimeout(entry.timers[part]);
  entry.shown[part] = value;
  if (value) entry.timers[part] = setTimeout(() => show(key, { [part]: void 0 }), value.until - Date.now());
}
function shownWith(entry, parts, at) {
  const next = { ...entry.shown };
  for (const part of ["save", "copy"]) {
    if (!(part in parts)) continue;
    const feedback = parts[part];
    next[part] = feedback && { feedback, until: at + feedback.duration };
  }
  if ("message" in parts) {
    const until = Math.max(next.save?.until ?? 0, next.copy?.until ?? 0, at + FEEDBACK_SHORT_MS);
    next.message = parts.message ? { text: parts.message, until } : void 0;
  }
  return next;
}
function show(key, parts) {
  const entry = request(key);
  const next = shownWith(entry, parts, Date.now());
  for (const part of ["save", "copy", "message"]) {
    if (part in parts) keep(key, entry, part, next[part]);
  }
  writeStored(key, entry.shown);
  callListeners(held.listeners);
}
var sameView = (a, b) => a.announcement === b.announcement && ["save", "copy"].every((part) => Object.keys(a[part]).concat(Object.keys(b[part])).every((field) => a[part][field] === b[part][field]));
function createSourceApplyControl(panelId, options) {
  let lastKey = null;
  const key = () => lastKey = heldKey(panelId) ?? lastKey;
  let current;
  let offer;
  let offerValues;
  const listeners = /* @__PURE__ */ new Set();
  let stop;
  const face = (feedback) => ({ icon: feedback.icon, label: feedback.label, title: feedback.title, state: feedback.state, primary: !!feedback.offer });
  const view = () => {
    const k = key();
    const entry = k ? request(k) : void 0;
    const saveShown = entry?.shown.save?.feedback;
    const copyShown = entry?.shown.copy?.feedback;
    if (copyShown?.offer && copyShown !== offer) {
      offer = copyShown;
      offerValues = DialStore.getValues(panelId);
    }
    const busy = !!entry?.busy;
    const disabled = !saveShown && !busy && countSourceEdits(panelId) === 0;
    const next = {
      save: busy ? { icon: "save", label: SAVING_LABEL, title: SAVING_LABEL, state: "saving", disabled: false, busy: true } : saveShown ? { ...face(saveShown), disabled: false, busy: false } : { icon: "save", label: SAVE_LABEL, title: disabled ? SAVE_EMPTY_TITLE : SAVE_LABEL, state: disabled ? "empty" : void 0, disabled, busy: false },
      copy: copyShown ? face(copyShown) : { icon: "clipboard", label: COPY_LABEL, title: COPY_LABEL, primary: false },
      announcement: entry?.shown.message?.text ?? ""
    };
    if (!current || !sameView(current, next)) current = next;
    return current;
  };
  const emit = () => callListeners(listeners);
  const onValues = () => {
    const k = key();
    const shown = k ? held.requests.get(k)?.shown.copy?.feedback : void 0;
    if (k && shown?.offer && shown === offer && !sameDialValue(offerValues, DialStore.getValues(panelId))) show(k, { copy: void 0 });
    else emit();
  };
  return {
    view,
    save() {
      const k = key();
      const entry = k ? request(k) : void 0;
      if (!k || !entry || entry.busy || countSourceEdits(panelId) === 0) return;
      entry.busy = true;
      callListeners(held.listeners);
      const showAt = Date.now() + SAVE_MIN_MS;
      let outcome = null;
      void applyPanelToSource(panelId, options()).then((summary) => {
        outcome = sourceApplyFeedback(summary);
      }).catch((error) => console.error("[dialkit] Save changes failed:", error)).finally(() => {
        const staleOffer = !!outcome && !outcome.copy && !!entry.shown.copy?.feedback.offer;
        const parts = outcome && { save: outcome.save, ...outcome.copy || staleOffer ? { copy: outcome.copy } : {}, message: outcome.message };
        const finish = () => {
          entry.busy = false;
          if (parts) show(k, parts);
          else callListeners(held.listeners);
        };
        const wait = showAt - Date.now();
        if (wait <= 0) {
          finish();
          return;
        }
        if (parts) writeStored(k, shownWith(entry, parts, showAt));
        setTimeout(finish, wait);
      });
    },
    copy() {
      const k = key();
      if (!k) return;
      const pending = request(k).shown.copy?.feedback.offer;
      if (pending?.prompt) {
        const prompt2 = pending.prompt;
        void copyText(prompt2).then((copied) => {
          const feedback = sourceApplyCopyFeedback(copied, pending.count);
          show(k, { copy: feedback, message: feedback.title });
        });
        return;
      }
      const panel = DialStore.getPanel(panelId);
      if (!panel) return;
      const { hookName, normalizeCopy } = options();
      const values = DialStore.getValues(panelId);
      const prompt = buildCopyInstruction(hookName, panel.name, normalizeCopy ? normalizeCopy(values) : values);
      void copyText(getSourceWriter2() ? prompt : `${prompt}

${SAVE_HELPER_HINT}`).then((copied) => {
        if (copied) show(k, { copy: COPY_DONE_FEEDBACK, message: COPY_DONE_FEEDBACK.title });
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        held.listeners.add(emit);
        const stopValues = DialStore.subscribe(panelId, onValues);
        stop = () => {
          held.listeners.delete(emit);
          stopValues();
        };
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stop?.();
          stop = void 0;
        }
      };
    }
  };
}

// src/icons.ts
var ICON_CLOSE = "M6 6L18 18M18 6L6 18";
var ICON_CHECK = "M5 12.75L10 19L19 5";
var ICON_CLIPBOARD = {
  board: "M8 6C8 4.34315 9.34315 3 11 3H13C14.6569 3 16 4.34315 16 6V7H8V6Z",
  sparkle: "M19.2405 16.1852L18.5436 14.3733C18.4571 14.1484 18.241 14 18 14C17.759 14 17.5429 14.1484 17.4564 14.3733L16.7595 16.1852C16.658 16.4493 16.4493 16.658 16.1852 16.7595L14.3733 17.4564C14.1484 17.5429 14 17.759 14 18C14 18.241 14.1484 18.4571 14.3733 18.5436L16.1852 19.2405C16.4493 19.342 16.658 19.5507 16.7595 19.8148L17.4564 21.6267C17.5429 21.8516 17.759 22 18 22C18.241 22 18.4571 21.8516 18.5436 21.6267L19.2405 19.8148C19.342 19.5507 19.5507 19.342 19.8148 19.2405L21.6267 18.5436C21.8516 18.4571 22 18.241 22 18C22 17.759 21.8516 17.5429 21.6267 17.4564L19.8148 16.7595C19.5507 16.658 19.342 16.4493 19.2405 16.1852Z",
  body: "M16 5H17C18.6569 5 20 6.34315 20 8V11M8 5H7C5.34315 5 4 6.34315 4 8V18C4 19.6569 5.34315 21 7 21H12"
};
var ICON_CLIPBOARD_PLAIN = {
  board: ICON_CLIPBOARD.board,
  body: "M16 5H17C18.6569 5 20 6.34315 20 8V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18V8C4 6.34315 5.34315 5 7 5H8"
};
var ICON_LOCK = [
  "M6 11H18C18.5523 11 19 11.4477 19 12V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V12C5 11.4477 5.44772 11 6 11Z",
  "M7 11V7a5 5 0 0 1 10 0v4"
];
var ICON_LOCK_OPEN = [
  ICON_LOCK[0],
  "M7 11V7a5 5 0 0 1 9.9-1"
];
var ICON_APPLY_SOURCE = [
  "M19 9V18C19 19.6569 17.6569 21 16 21H8C6.34315 21 5 19.6569 5 18V6C5 4.34315 6.34315 3 8 3H13L19 9Z",
  "M13 3V7C13 8.10457 13.8954 9 15 9H19",
  "M12 11.5V17",
  "M9.5 14.5L12 17L14.5 14.5"
];

// src/morph-text.ts
var DEFAULTS = {
  duration: 400,
  // Torph's default
  ease: "cubic-bezier(0.19, 1, 0.22, 1)",
  // Torph's default: fast start, long settle
  timeScale: 1
};
var FADE_OUT = 0.25;
var FADE_IN_DELAY = 0.25;
var FADE_IN = 0.5;
var PAIR_MIN = 0.4;
var STILL = 0.1;
var mounted = /* @__PURE__ */ new WeakMap();
var segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
var graphemes = (text) => segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
function lcs(a, b, same) {
  const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      len[i][j] = same(a[i], b[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (same(a[i], b[j])) pairs.push([i++, j++]);
    else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}
var isSpace = (word) => !word.text.trim();
function words(chars) {
  const out = [];
  chars.forEach((char, i) => {
    const last = out[out.length - 1];
    if (char.trim() && last && !isSpace(last)) {
      last.text += char;
      last.chars.push(char);
    } else {
      out.push({ text: char, start: i, chars: [char] });
    }
  });
  return out;
}
function match(prev, next) {
  const keep2 = new Array(next.length).fill(-1);
  const a = words(prev);
  const b = words(next);
  const sameChar = (x, y) => x === y;
  const pair = (from, to, letters) => {
    letters.forEach(([i, j]) => {
      keep2[to.start + j] = from.start + i;
    });
  };
  const exact = lcs(a, b, (x, y) => x.text === y.text);
  exact.forEach(([i, j]) => pair(a[i], b[j], a[i].chars.map((_, n) => [n, n])));
  const bounds = [[-1, -1], ...exact, [a.length, b.length]];
  for (let g = 0; g + 1 < bounds.length; g++) {
    const free = [];
    for (let i = bounds[g][0] + 1; i < bounds[g + 1][0]; i++) if (!isSpace(a[i])) free.push(i);
    for (let j = bounds[g][1] + 1; j < bounds[g + 1][1]; j++) {
      if (isSpace(b[j])) continue;
      let best = -1;
      let bestLetters = [];
      let bestScore = PAIR_MIN;
      for (const i of free) {
        const letters = lcs(a[i].chars, b[j].chars, sameChar);
        const score = letters.length / Math.max(a[i].chars.length, b[j].chars.length);
        if (score > bestScore) {
          best = i;
          bestLetters = letters;
          bestScore = score;
        }
      }
      if (best < 0) continue;
      pair(a[best], b[j], bestLetters);
      free.splice(free.indexOf(best), 1);
    }
  }
  return keep2;
}
function piece(char) {
  const el = document.createElement("span");
  el.textContent = char;
  el.setAttribute("aria-hidden", "true");
  return { char, el };
}
function nearest(list, from, test) {
  for (let d = 1; d < list.length; d++) {
    for (const i of [from - d, from + d]) {
      if (i >= 0 && i < list.length && test(i)) return list[i].el;
    }
  }
  return null;
}
var still = () => document.hidden || typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function morphText(root, text, options = {}) {
  const { duration: base, ease, timeScale } = { ...DEFAULTS, ...options };
  const duration = base * timeScale;
  const state = mounted.get(root);
  if (state?.text === text) return;
  const chars = graphemes(text);
  if (!state || duration <= 0 || typeof root.animate !== "function" || still()) {
    const sr = state?.sr ?? document.createElement("span");
    sr.dataset.morphSr = "";
    sr.textContent = text;
    const list2 = chars.map(piece);
    root.replaceChildren(sr, ...list2.map((p) => p.el));
    mounted.set(root, { text, list: list2, sr });
    return;
  }
  const before = root.getBoundingClientRect();
  const laidOut = parseFloat(getComputedStyle(root).width);
  const zoom = laidOut > 0 && before.width > 0 ? before.width / laidOut : 1;
  const first = /* @__PURE__ */ new Map();
  const opacity = /* @__PURE__ */ new Map();
  for (const { el } of state.list) {
    const r = el.getBoundingClientRect();
    first.set(el, { x: (r.left - before.left) / zoom, y: (r.top - before.top) / zoom });
    opacity.set(el, Number(getComputedStyle(el).opacity));
  }
  [root, ...state.list.map((p) => p.el)].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  const keep2 = match(state.list.map((p) => p.char), chars);
  const kept = new Set(keep2.filter((i) => i >= 0));
  const list = chars.map((char, j) => keep2[j] >= 0 ? state.list[keep2[j]] : piece(char));
  const leaving = state.list.filter((_, i) => !kept.has(i));
  for (const { el } of leaving) {
    const at = first.get(el);
    Object.assign(el.style, { position: "absolute", left: `${at.x}px`, top: `${at.y}px` });
    el.dataset.morphOut = "";
  }
  state.sr.textContent = text;
  root.append(...list.map((p) => p.el));
  const after = root.getBoundingClientRect();
  const back = /* @__PURE__ */ new Map();
  for (const { el } of list) {
    const from = first.get(el);
    if (!from) continue;
    const r = el.getBoundingClientRect();
    back.set(el, { x: from.x - (r.left - after.left) / zoom, y: from.y - (r.top - after.top) / zoom });
  }
  const offset = (el) => el && back.get(el) || { x: 0, y: 0 };
  const moved = (d) => Math.abs(d.x) > STILL || Math.abs(d.y) > STILL;
  const slide = { duration, easing: ease };
  list.forEach(({ el }, j) => {
    const isNew = keep2[j] < 0;
    const d = offset(isNew ? nearest(list, j, (i) => keep2[i] >= 0) : el);
    if (moved(d)) el.animate({ transform: [`translate(${d.x}px, ${d.y}px)`, "none"] }, slide);
    const from = isNew ? 0 : opacity.get(el) ?? 1;
    if (from < 1) {
      el.animate({ opacity: [from, 1] }, { duration: duration * FADE_IN, delay: isNew ? duration * FADE_IN_DELAY : 0, fill: "backwards" });
    }
  });
  state.list.forEach(({ el }, i) => {
    if (kept.has(i)) return;
    const d = offset(nearest(state.list, i, (n) => kept.has(n)));
    if (moved(d)) el.animate({ transform: ["none", `translate(${-d.x}px, ${-d.y}px)`] }, { ...slide, fill: "both" });
    const fade = el.animate({ opacity: [opacity.get(el) ?? 1, 0] }, { duration: duration * FADE_OUT, fill: "both" });
    const remove = () => el.remove();
    fade.finished.then(remove, remove);
  });
  if (Math.abs(before.width - after.width) > STILL) {
    root.animate({ width: [`${before.width / zoom}px`, `${after.width / zoom}px`] }, slide);
  }
  mounted.set(root, { text, list, sr: state.sr });
}

// src/vanilla/dom.ts
function element(tag, className = "", text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== void 0)
    node.textContent = text;
  if (tag === "button")
    node.type = "button";
  return node;
}
function svg(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, String(value));
  return node;
}
function icon(paths, className = "", viewBox = "0 0 24 24") {
  const node = svg("svg", { class: className, viewBox, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  for (const d of typeof paths === "string" ? [paths] : paths)
    node.append(svg("path", { d }));
  return node;
}

// src/save-icon.ts
var PAGE = "M19 9V18C19 19.6569 17.6569 21 16 21H8C6.34315 21 5 19.6569 5 18V6C5 4.34315 6.34315 3 8 3H13L19 9Z";
var FOLD = "M13 3V7C13 8.10457 13.8954 9 15 9H19";
var MARK = {
  stem: "M11 17V11.5",
  short: "M11 17L8.5 14.5",
  // arrowhead's left arm · bottom line · check's short arm
  long: "M11 17L15 12.5"
  // arrowhead's right arm · top line · check's long arm
};
function createSaveIcon(className, state) {
  const root = svg("svg", {
    class: `${className} dialkit-save-icon`,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    "data-state": state
  });
  const group = (name, ...children) => {
    const node = svg("g", { class: `dialkit-save-${name}` });
    node.append(...children);
    return node;
  };
  const stroke = (name) => svg("path", { class: `dialkit-save-${name}`, d: MARK[name], pathLength: 1 });
  root.append(group(
    "pop",
    svg("path", { d: PAGE }),
    svg("path", { d: FOLD }),
    group("dip", group("mark", stroke("stem"), stroke("short"), stroke("long")))
  ));
  return root;
}
function setSaveIconState(icon2, state) {
  if (icon2.dataset.state === state) return;
  const pinned = /* @__PURE__ */ new Map();
  const running = typeof icon2.getAnimations === "function" ? icon2.getAnimations({ subtree: true }) : [];
  for (const animation of running) {
    const target = animation.effect?.target;
    if (!target || animation.playState !== "running") continue;
    if (!pinned.has(target)) pinned.set(target, target.style.cssText);
    try {
      animation.commitStyles();
    } catch {
    }
  }
  icon2.dataset.state = state;
  if (!pinned.size) return;
  icon2.getBoundingClientRect();
  pinned.forEach((css, target) => {
    target.style.cssText = css;
  });
}

// src/source-actions.ts
var ICONS = {
  save: ICON_APPLY_SOURCE,
  clipboard: [ICON_CLIPBOARD_PLAIN.board, ICON_CLIPBOARD_PLAIN.body],
  check: [ICON_CHECK],
  close: [ICON_CLOSE]
};
var LIVE_KEY = "live";
var isLive = (action, view) => action === "save" && view.icon !== "close";
var saveIconState = (view) => view.icon === "check" ? "saved" : view.state === "saving" ? "saving" : "idle";
var reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function mountSourceActions(host, initial) {
  let props = initial;
  const wide = (props.layout ?? "toolbar") === "toolbar";
  let control = createSourceApplyControl(props.panelId, () => props);
  let destroyed = false;
  const make = (action, onClick) => {
    const node = element("button", "dialkit-action");
    node.dataset.action = action;
    if (wide) node.dataset.versionAction = "";
    const stack = element("span", "dialkit-action-stack");
    node.append(stack);
    node.addEventListener("click", onClick);
    return { node, stack, face: null, leaving: null };
  };
  const copy = make("copy", () => control.copy());
  let save = null;
  const status = element("span", "dialkit-visually-hidden");
  status.setAttribute("role", "status");
  host.append(copy.node, status);
  const renderFace = (view, labelled, live2) => {
    const layer = element("span", "dialkit-action-face");
    if (!live2) {
      layer.append(icon(ICONS[view.icon], "dialkit-action-icon"));
      if (labelled) layer.append(element("span", "dialkit-action-label", view.label));
      return { key: labelled ? `${view.icon}|${view.label}` : view.icon, layer };
    }
    const mark = createSaveIcon("dialkit-action-icon", saveIconState(view));
    const label = labelled ? element("span", "dialkit-action-label dialkit-morph") : null;
    layer.append(mark);
    if (label) {
      morphText(label, view.label);
      layer.append(label);
    }
    return { key: LIVE_KEY, layer, live: { icon: mark, label } };
  };
  const setShape = (button, labelled, name) => {
    if (labelled) {
      button.node.dataset.wide = "";
      button.node.removeAttribute("aria-label");
    } else {
      delete button.node.dataset.wide;
      if (button.node.getAttribute("aria-label") !== name) button.node.setAttribute("aria-label", name);
    }
  };
  const setFace = (button, view, labelled, animate) => {
    const live2 = isLive(button.node.dataset.action, view);
    const key = live2 ? LIVE_KEY : labelled ? `${view.icon}|${view.label}` : view.icon;
    if (button.face?.key === key) {
      const parts = button.face.live;
      if (!parts) return;
      setSaveIconState(parts.icon, saveIconState(view));
      if (parts.label) morphText(parts.label, view.label, animate ? void 0 : { duration: 0 });
      return;
    }
    const face = renderFace(view, labelled, live2);
    const next = face.layer;
    const prev = button.face?.layer;
    button.face = face;
    if (!prev || !animate || typeof next.animate !== "function") {
      button.leaving = null;
      button.stack.replaceChildren(next);
      return;
    }
    button.leaving?.remove();
    button.leaving = prev;
    prev.setAttribute("aria-hidden", "true");
    prev.dataset.leaving = "";
    const reduce = reducedMotion();
    const { duration, offset, blur, easing } = FACE_SWAP;
    const away = (direction) => reduce ? { opacity: 0 } : { opacity: 0, transform: `translateY(${offset * direction}px)`, filter: `blur(${blur}px)` };
    const rest = reduce ? { opacity: 1 } : { opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" };
    const now = getComputedStyle(prev);
    const from = reduce ? { opacity: now.opacity } : { opacity: now.opacity, transform: now.transform === "none" ? "translateY(0px)" : now.transform, filter: now.filter === "none" ? "blur(0px)" : now.filter };
    prev.getAnimations().forEach((animation) => animation.cancel());
    const out = prev.animate([from, away(-1)], { duration, easing, fill: "forwards" });
    const drop = () => {
      if (button.leaving === prev) button.leaving = null;
      prev.remove();
    };
    out.onfinish = drop;
    out.oncancel = drop;
    button.stack.append(next);
    next.animate([away(1), rest], { duration, easing });
  };
  const setFlag = (node, name, on) => {
    if (on) node.setAttribute(name, "true");
    else node.removeAttribute(name);
  };
  const setState = (node, state) => {
    if (state) node.dataset.state = state;
    else delete node.dataset.state;
  };
  const render = (animate = true) => {
    if (destroyed) return;
    const view = control.view();
    if (save) {
      setShape(save, wide, SAVE_LABEL);
      setFace(save, view.save, wide, animate);
      setFlag(save.node, "aria-disabled", view.save.disabled);
      setFlag(save.node, "aria-busy", view.save.busy);
      setState(save.node, view.save.state);
      if (save.node.title !== view.save.title) save.node.title = view.save.title;
    }
    const copyLabelled = wide && !save;
    setShape(copy, copyLabelled, view.copy.primary ? view.copy.title : COPY_LABEL);
    setFace(copy, view.copy, copyLabelled, animate);
    setState(copy.node, view.copy.state);
    copy.node.dataset.fill = !save || view.copy.primary ? "primary" : "quiet";
    if (copy.node.title !== view.copy.title) copy.node.title = view.copy.title;
    if (status.textContent !== view.announcement) status.textContent = view.announcement;
  };
  const syncWriter = () => {
    if (destroyed) return;
    const connected = getSourceWriter2() !== null;
    if (connected && !save) {
      save = make("save", () => control.save());
      if (wide && host.closest(".dialkit-folder")?.hasAttribute("data-version-overview")) save.node.disabled = true;
      host.insertBefore(save.node, copy.node);
    } else if (!connected && save) {
      save.node.remove();
      save = null;
    }
    if (save) save.node.dataset.fill = "primary";
    render(false);
  };
  syncWriter();
  const stopWriter = subscribeSourceWriter(syncWriter);
  let stopControl = control.subscribe(() => render());
  return {
    update(next) {
      const panelChanged = next.panelId !== props.panelId;
      props = { ...next, layout: props.layout };
      if (!panelChanged) return;
      stopControl();
      control = createSourceApplyControl(props.panelId, () => props);
      stopControl = control.subscribe(() => render());
      render(false);
    },
    destroy() {
      destroyed = true;
      stopWriter();
      stopControl();
      save?.node.remove();
      copy.node.remove();
      status.remove();
    }
  };
}
export {
  mountSourceActions
};
//# sourceMappingURL=source-actions.js.map