// src/numeric.ts
function decimalsForStep(step, min = 0, max = 0) {
  return Math.min(100, Math.max(...[step, min, max].map((value) => {
    const [coefficient, exponent = "0"] = String(value).toLowerCase().split("e");
    return Math.max(0, (coefficient.split(".")[1]?.length ?? 0) - Number(exponent));
  })));
}
function roundValue(value, step, min, max) {
  const lower = min ?? -Infinity;
  const upper = max ?? Infinity;
  const clamped = Math.max(lower, Math.min(upper, value));
  if (clamped === lower || clamped === upper || !Number.isFinite(step) || step <= 0) return clamped;
  const origin = min ?? 0;
  const snapped = origin + Math.round((clamped - origin) / step) * step;
  return Math.max(lower, Math.min(upper, Number(snapped.toPrecision(14))));
}
function isWordUnit(unit) {
  return /^\p{L}/u.test(unit);
}

// src/color.ts
var clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
var wrapHue = (h) => (h % 360 + 360) % 360;
var multiply = (m, v) => m.map((row) => row.reduce((n, x, i) => n + x * v[i], 0));
var linearize = (v) => Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4;
var encode = (v) => Math.abs(v) <= 31308e-7 ? 12.92 * v : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055);
var RGB_XYZ = [[0.4123907993, 0.3575843394, 0.1804807884], [0.2126390059, 0.7151686788, 0.0721923154], [0.0193308187, 0.1191947798, 0.9505321522]];
var P3_XYZ = [[0.4865709486, 0.2656676932, 0.1982172852], [0.2289745641, 0.6917385218, 0.0792869141], [0, 0.0451133819, 1.0439443689]];
var XYZ_RGB = [[3.2409699419, -1.5373831776, -0.4986107603], [-0.9692436363, 1.8759675015, 0.0415550574], [0.0556300797, -0.2039769589, 1.0569715142]];
var XYZ_P3 = [[2.4934969119, -0.9313836179, -0.4027107845], [-0.8294889696, 1.7626640603, 0.0236246858], [0.0358458302, -0.0761723893, 0.956884524]];
function rgbToColor(rgb, a = 1, space = "srgb") {
  const xyz = multiply(space === "p3" ? P3_XYZ : RGB_XYZ, rgb.map(linearize));
  const [l, m, s] = multiply([[0.819022438, 0.3619062601, -0.1288737815], [0.0329836539, 0.9292868616, 0.0361446664], [0.0481771894, 0.2642395318, 0.6335478285]], xyz).map(Math.cbrt);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  return { l: clamp(L), c: c < 1e-7 ? 0 : c, h: c < 1e-7 ? 0 : wrapHue(Math.atan2(B, A) * 180 / Math.PI), a: clamp(a) };
}
function colorToRgb(color, space = "srgb") {
  const a = color.c * Math.cos(color.h * Math.PI / 180);
  const b = color.c * Math.sin(color.h * Math.PI / 180);
  const lms = [
    (color.l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    (color.l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    (color.l - 0.0894841775 * a - 1.291485548 * b) ** 3
  ];
  const xyz = multiply([[1.2268798734, -0.5578149966, 0.2813910502], [-0.0405757626, 1.1122868294, -0.0717110667], [-0.0763729497, -0.421493324, 1.5869240244]], lms);
  return multiply(space === "p3" ? XYZ_P3 : XYZ_RGB, xyz).map(encode);
}
function inGamut(color, space = "srgb") {
  return colorToRgb(color, space).every((n) => n >= -1e-5 && n <= 1.00001);
}
function fitGamut(color, space = "srgb") {
  if (inGamut(color, space)) return color;
  let lo = 0;
  let hi = color.c;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ ...color, c: mid }, space)) lo = mid;
    else hi = mid;
  }
  return { ...color, c: lo };
}
function maxChroma(l, h, space = "srgb") {
  if (l <= 0 || l >= 1) return 0;
  return fitGamut({ l, c: 0.5, h, a: 1 }, space).c;
}
function colorFormat(value) {
  const text = value.trim();
  return /^oklch\(/i.test(text) ? "oklch" : /^color\(display-p3\s/i.test(text) ? "p3" : /^rgba?\(/i.test(text) ? "rgb" : /^hsla?\(/i.test(text) ? "hsl" : "hex";
}
var formatGamut = (format) => format === "oklch" || format === "p3" ? "p3" : "srgb";
var round = (v, digits = 4) => Number(v.toFixed(digits));
function formatColor(color, format) {
  const alpha = color.a < 1 ? ` / ${round(color.a)}` : "";
  if (format === "oklch") return `oklch(${round(color.l)} ${round(color.c)} ${round(color.h, 2)}${alpha})`;
  if (format === "hsl") {
    const [h, s, l] = colorChannels(color, "hsl");
    return `hsl(${round(h, 2)} ${round(s, 2)}% ${round(l, 2)}%${alpha})`;
  }
  const rgb = colorToRgb(fitGamut(color, formatGamut(format)), formatGamut(format));
  if (format === "p3") return `color(display-p3 ${rgb.map((n) => round(clamp(n), 5)).join(" ")}${alpha})`;
  const bytes = rgb.map((n) => Math.round(clamp(n) * 255));
  if (format === "rgb") return `rgb(${bytes.join(" ")}${alpha})`;
  if (color.a < 1) bytes.push(Math.round(color.a * 255));
  return ("#" + bytes.map((n) => n.toString(16).padStart(2, "0")).join("")).toUpperCase();
}
var hueChannel = (digits) => ({ name: "H", label: "Hue", max: 360, step: 1, digits, wrap: true });
var rgbChannels = (max, step, digits) => ["Red", "Green", "Blue"].map((label) => ({ name: label[0], label, max, step, digits }));
var COLOR_CHANNELS = {
  rgb: rgbChannels(255, 1, 0),
  hsl: [hueChannel(0), { name: "S", label: "Saturation", max: 100, step: 1, digits: 0 }, { name: "L", label: "Lightness", max: 100, step: 1, digits: 0 }],
  oklch: [{ name: "L", label: "Lightness", max: 1, step: 0.01, digits: 3 }, { name: "C", label: "Chroma", max: Infinity, step: 5e-3, digits: 3 }, hueChannel(1)],
  p3: rgbChannels(1, 0.01, 3)
};
var clampChannel = (channel, n) => channel.wrap ? wrapHue(n) : clamp(n, 0, channel.max);
function colorChannels(color, format) {
  if (format === "oklch") return [color.l, color.c, color.h];
  const rgb = colorToRgb(fitGamut(color, formatGamut(format)), formatGamut(format)).map((n) => clamp(n));
  if (format === "p3") return rgb;
  if (format === "rgb") return rgb.map((n) => n * 255);
  const max = Math.max(...rgb), d = max - Math.min(...rgb), l = max - d / 2;
  if (d < 1e-6) return [color.h ? grayHslHue(color.h) : 0, 0, l * 100];
  return [rgbHue(rgb, max, d), Math.min(100, d / (1 - Math.abs(2 * l - 1)) * 100), l * 100];
}
function colorToHsv(color, space = "srgb") {
  const rgb = colorToRgb(fitGamut(color, space), space).map((n) => clamp(n));
  const max = Math.max(...rgb), d = max - Math.min(...rgb);
  if (d < 1e-6) return [color.h ? grayHslHue(color.h) : 0, 0, max];
  return [rgbHue(rgb, max, d), d / max, max];
}
function hsvToColor(h, s, v, a = 1, space = "srgb") {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const color = rgbToColor([f(5), f(3), f(1)], a, space);
  return color.c ? color : { ...color, h: grayHue(h) };
}
function rgbHue([r, g, b], max, d) {
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return wrapHue(h * 60);
}
function channelsToColor(values, format, a = 1) {
  const [x, y, z] = values.map((n, i) => clampChannel(COLOR_CHANNELS[format][i], n));
  if (format === "oklch") return { l: x, c: y, h: z, a: clamp(a) };
  if (format === "hsl") return hslToColor(x, y / 100, z / 100, a);
  return format === "rgb" ? rgbToColor([x / 255, y / 255, z / 255], a) : rgbToColor([x, y, z], a, "p3");
}
function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
var grayHue = (h) => rgbToColor(hslToRgb(h, 0.5, 0.5)).h;
function grayHslHue(h) {
  const offset = grayHue(0), target = wrapHue(h - offset);
  let lo = 0, hi = 360;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (wrapHue(grayHue(mid) - offset) < target) lo = mid;
    else hi = mid;
  }
  return lo;
}
function hslToColor(h, s, l, a) {
  const color = rgbToColor(hslToRgb(h, s, l), a);
  return color.c ? color : { ...color, h: grayHue(h) };
}
var NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(%|deg|grad|rad|turn)?$/i;
function number(value, percentScale = 1, hue = false) {
  const match2 = value.match(NUMBER);
  if (!match2) return null;
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return null;
  const unit = match2[1]?.toLowerCase();
  if (hue) return unit === "rad" ? n * 180 / Math.PI : unit === "turn" ? n * 360 : unit === "grad" ? n * 0.9 : !unit || unit === "deg" ? n : null;
  return unit === "%" ? n * percentScale / 100 : !unit ? n : null;
}
function parseColor(value) {
  const text = value.trim().toLowerCase();
  if (text === "transparent") return { l: 0, c: 0, h: 0, a: 0 };
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(text)) {
    let hex = text.slice(1);
    if (hex.length <= 4) hex = [...hex].map((c) => c + c).join("");
    const bytes = hex.match(/../g).map((c) => parseInt(c, 16) / 255);
    return rgbToColor(bytes.slice(0, 3), bytes[3] ?? 1);
  }
  const match2 = text.match(/^(oklch|rgb|rgba|hsl|hsla|color)\(([^()]*)\)$/);
  if (!match2) return null;
  const kind = match2[1];
  let body = match2[2].trim();
  const p3 = kind === "color";
  if (p3) {
    if (!body.startsWith("display-p3 ")) return null;
    body = body.slice(11).trim();
  }
  const legacy = body.includes(",");
  if (legacy && (p3 || kind === "oklch" || body.includes("/"))) return null;
  const parts = legacy ? body.split(",").map((x) => x.trim()) : body.split(/\s*\/\s*/);
  if (!legacy && parts.length > 2) return null;
  const channels = legacy ? parts.slice(0, 3) : parts[0].split(/\s+/);
  if (channels.length !== 3 || legacy && parts.length !== 3 && parts.length !== 4) return null;
  if (legacy && kind.startsWith("rgb") && channels.some((c) => c.endsWith("%")) && !channels.every((c) => c.endsWith("%"))) return null;
  const alphaText = legacy ? parts[3] : parts[1];
  const alpha = alphaText === void 0 ? 1 : number(alphaText);
  if (alpha === null) return null;
  if (kind === "oklch") {
    const l = number(channels[0]);
    const c = number(channels[1], 0.4);
    const h = number(channels[2], 1, true);
    return l === null || c === null || h === null ? null : { l: clamp(l), c: Math.max(0, c), h: wrapHue(h), a: clamp(alpha) };
  }
  if (kind.startsWith("hsl")) {
    const h = number(channels[0], 1, true);
    const s = number(channels[1]);
    const l = number(channels[2]);
    if (h === null || s === null || l === null || !channels[1].endsWith("%") || !channels[2].endsWith("%")) return null;
    return hslToColor(wrapHue(h), clamp(s), clamp(l), alpha);
  }
  const values = channels.map((c) => number(c, p3 ? 1 : 255));
  if (values.some((n) => n === null)) return null;
  return rgbToColor(values.map((n) => p3 ? n : clamp(n / 255)), alpha, p3 ? "p3" : "srgb");
}

// src/dial-pad.ts
var PAD_GRID_DIVISIONS = 6;
function padGridIntersection(x, y, width, height) {
  if (width <= 0 || height <= 0) return void 0;
  const column = Math.round(x / width * PAD_GRID_DIVISIONS);
  const row = Math.round(y / height * PAD_GRID_DIVISIONS);
  if (column < 1 || column >= PAD_GRID_DIVISIONS || row < 1 || row >= PAD_GRID_DIVISIONS) return void 0;
  const target = { x: column / PAD_GRID_DIVISIONS * width, y: row / PAD_GRID_DIVISIONS * height };
  return Math.abs(x - target.x) <= 8 && Math.abs(y - target.y) <= 8 ? target : void 0;
}
function resolvePadAxis(config = [0, -1, 1, 0.01]) {
  const [initial, min, max, suppliedStep] = config;
  const step = suppliedStep ?? (max - min) / 200;
  if (![initial, min, max, step, max - min].every(Number.isFinite) || max <= min || step <= 0) {
    throw new RangeError("DialPad axes need finite [default, min, max, step?] values, min < max, and a positive step.");
  }
  const axis = { default: initial, min, max, step };
  axis.default = snapPadAxis(initial, axis);
  return axis;
}
function snapPadAxis(value, axis) {
  if (!Number.isFinite(value)) return axis.default;
  const clamped = Math.max(axis.min, Math.min(axis.max, value));
  if (clamped === axis.min || clamped === axis.max) return clamped;
  const snapped = axis.min + Math.round((clamped - axis.min) / axis.step) * axis.step;
  return Math.max(axis.min, Math.min(axis.max, Number(snapped.toPrecision(12))));
}
function normalizePadValue(value, config = {}) {
  const axes = { x: resolvePadAxis(config.x), y: resolvePadAxis(config.y) };
  const input = typeof value === "object" && value !== null ? value : {};
  return {
    x: typeof input.x === "number" ? snapPadAxis(input.x, axes.x) : axes.x.default,
    y: typeof input.y === "number" ? snapPadAxis(input.y, axes.y) : axes.y.default
  };
}
function padValueFromPoint(x, y, config = {}) {
  const horizontal = resolvePadAxis(config.x);
  const vertical = resolvePadAxis(config.y);
  return {
    x: snapPadAxis(horizontal.min + x * (horizontal.max - horizontal.min), horizontal),
    y: snapPadAxis(vertical.max - y * (vertical.max - vertical.min), vertical)
  };
}
function padValueFromKey(value, key, shift, config = {}) {
  const axis = key === "ArrowLeft" || key === "ArrowRight" ? "x" : key === "ArrowUp" || key === "ArrowDown" ? "y" : void 0;
  if (!axis) return void 0;
  const range = resolvePadAxis(config[axis]);
  const direction = key === "ArrowRight" || key === "ArrowUp" ? 1 : -1;
  return { ...value, [axis]: snapPadAxis(value[axis] + direction * range.step * (shift ? 10 : 1), range) };
}
function padValueFromDrag(value, distance, shift, config) {
  const axis = resolvePadAxis(config);
  return Math.max(axis.min, Math.min(axis.max, value + distance * axis.step * (shift ? 10 : 1)));
}
function padAxisLabel(label, name) {
  const axis = name.toLowerCase();
  const pad = label.toLowerCase();
  return axis === pad || axis.startsWith(`${pad} `) ? name : `${label} ${name}`;
}

// src/store/shared.ts
function pageSingleton(name, create) {
  const registry = globalThis;
  const key = /* @__PURE__ */ Symbol.for(`dialkit.v2.${name}`);
  return registry[key] ?? (registry[key] = create());
}
var warned = /* @__PURE__ */ new Set();
function warnOnce(message) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[dialkit] ${message}`);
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

// src/control-keyboard.ts
function sliderKeyValue(key, value, min, max, step, shift = false) {
  if (key === "Home") return min;
  if (key === "End") return max;
  const direction = ["ArrowRight", "ArrowUp", "PageUp"].includes(key) ? 1 : ["ArrowLeft", "ArrowDown", "PageDown"].includes(key) ? -1 : 0;
  if (!direction) return void 0;
  if (!(step > 0) || max <= min) return min;
  const amount = key.startsWith("Page") || shift ? 10 : 1;
  const position = (value - min) / step;
  const nextStep = direction > 0 ? Math.floor(position + 1e-9) + amount : Math.ceil(position - 1e-9) - amount;
  const next = min + nextStep * step;
  return Math.max(min, Math.min(max, Number(next.toPrecision(14))));
}
function handleSliderKey(event, value, min, max, step, change, edit) {
  if (event.target !== event.currentTarget || event.altKey || event.metaKey || event.ctrlKey) return;
  const next = sliderKeyValue(event.key, value, min, max, step, event.shiftKey);
  if (next === void 0 && event.key !== "Enter") return;
  event.preventDefault();
  event.stopPropagation();
  if (next === void 0) edit();
  else change(next);
}
function activateOnKey(event, activate) {
  if (event.target !== event.currentTarget || !["Enter", " "].includes(event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  activate();
}
function optionKeyIndex(key, index, count, wrap = false) {
  if (!count) return void 0;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const delta = ["ArrowRight", "ArrowDown"].includes(key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(key) ? -1 : 0;
  if (!delta) return void 0;
  return wrap ? (index + delta + count) % count : Math.max(0, Math.min(count - 1, index + delta));
}
function handleSegmentKey(event) {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const group = event.currentTarget;
  const buttons = Array.from(group.querySelectorAll(".dialkit-segmented-button:not(:disabled)"));
  const next = optionKeyIndex(event.key, buttons.indexOf(event.target), buttons.length, true);
  if (next === void 0) return;
  event.preventDefault();
  event.stopPropagation();
  buttons[next].focus({ preventScroll: true });
  buttons[next].click();
}
var labelId = 0;
function labelSegmentedControl(group) {
  if (group.hasAttribute("aria-label") || group.hasAttribute("aria-labelledby")) return;
  const label = group.closest(".dialkit-labeled-control")?.querySelector(".dialkit-labeled-control-label");
  if (!label) {
    group.setAttribute("aria-label", "Options");
    return;
  }
  label.id || (label.id = `dialkit-segment-label-${++labelId}`);
  group.setAttribute("aria-labelledby", label.id);
}
function openDropdownOnKey(event, open) {
  if (!["ArrowDown", "ArrowUp"].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  event.stopPropagation();
  open();
}
function adjacentTabStop(trigger, backwards = false) {
  const candidates = Array.from(trigger.ownerDocument.querySelectorAll('a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]'));
  const stops = candidates.filter((el) => el === trigger || el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden" && !el.closest('[inert], [aria-hidden="true"], .dialkit-select-dropdown, .dialkit-preset-dropdown, .dialkit-shortcuts-dropdown, .dialkit-color-popover'));
  const index = stops.indexOf(trigger);
  return index < 0 ? void 0 : stops[index + (backwards ? -1 : 1)];
}

// src/anchor.ts
var ANCHOR_COLUMNS = ["left", "center", "right"];
var ANCHOR_ROWS = ["top", "center", "bottom"];
function oneOf(options, value, fallback) {
  return options.includes(value) ? value : fallback;
}
function normalizeAnchorValue(value, config = {}) {
  const input = typeof value === "object" && value !== null ? value : {};
  return {
    x: oneOf(ANCHOR_COLUMNS, input.x, oneOf(ANCHOR_COLUMNS, config.default?.x, "center")),
    y: oneOf(ANCHOR_ROWS, input.y, oneOf(ANCHOR_ROWS, config.default?.y, "center"))
  };
}
function anchorLabel({ x, y }) {
  const text = x === "center" && y === "center" ? "center" : `${y} ${x}`;
  return text[0].toUpperCase() + text.slice(1);
}
function anchorValueFromKey(value, key) {
  const column = ANCHOR_COLUMNS.indexOf(value.x);
  const row = ANCHOR_ROWS.indexOf(value.y);
  const vertical = key === "ArrowUp" || key === "ArrowDown";
  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  const nextColumn = vertical ? column : optionKeyIndex(key, column, ANCHOR_COLUMNS.length);
  const nextRow = horizontal ? row : optionKeyIndex(key, row, ANCHOR_ROWS.length);
  if (nextColumn === void 0 || nextRow === void 0) return void 0;
  return { x: ANCHOR_COLUMNS[nextColumn], y: ANCHOR_ROWS[nextRow] };
}

// src/easing-geometry.ts
var clampY = (value) => Math.max(-1, Math.min(2, value));
var easingPresets = {
  linear: [0, 0, 1, 1],
  easeIn: [0.42, 0, 1, 1],
  easeOut: [0, 0, 0.58, 1],
  easeInOut: [0.42, 0, 0.58, 1]
};
function parseEase(text) {
  const parts = text.split(",").map((part) => part.trim());
  if (parts.length !== 4 || parts.some((part) => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(part))) return null;
  const values = parts.map(Number);
  if (!values.every(Number.isFinite) || values[0] < 0 || values[0] > 1 || values[2] < 0 || values[2] > 1) return null;
  values[1] = clampY(values[1]);
  values[3] = clampY(values[3]);
  return values;
}
function normalizeEase(ease) {
  return ease.map((value, index) => {
    const finite2 = Number.isFinite(value) ? value : index < 2 ? 0 : 1;
    return index % 2 === 0 ? Math.max(0, Math.min(1, finite2)) : finite2;
  });
}
function fitEasingGraph(ease, width, height) {
  const value = normalizeEase(ease);
  const padding = Math.min(12, width / 4, height / 4);
  const radiusY = Math.max(0.5, Math.abs(value[1] - 0.5), Math.abs(value[3] - 0.5));
  const unit = Math.min(width - padding * 2, (height / 2 - padding) / radiusY);
  const scale = { x: unit, y: unit };
  const project = (x, y) => ({
    x: width / 2 + (x - 0.5) * scale.x,
    y: height / 2 - (y - 0.5) * scale.y
  });
  return { scale, start: project(0, 0), end: project(1, 1), handles: [project(value[0], value[1]), project(value[2], value[3])] };
}
function moveEasingHandle(ease, handle, dx, dy, scale) {
  const next = [...ease];
  if (!Number.isFinite(scale.x) || !Number.isFinite(scale.y) || scale.x <= 0 || scale.y <= 0) return next;
  const index = handle * 2;
  const x = ease[index] + dx / scale.x;
  const y = ease[index + 1] - dy / scale.y;
  if (dx !== 0) next[index] = Number(Math.max(0, Math.min(1, x)).toFixed(2));
  if (dy !== 0 && Number.isFinite(y)) next[index + 1] = Number(clampY(y).toFixed(2));
  return next;
}
function easingHandleFromKey(ease, handle, key, shift) {
  const delta = shift ? 0.1 : 0.01;
  const scale = { x: 1, y: 1 };
  if (key === "ArrowLeft") return moveEasingHandle(ease, handle, -delta, 0, scale);
  if (key === "ArrowRight") return moveEasingHandle(ease, handle, delta, 0, scale);
  if (key === "ArrowUp") return moveEasingHandle(ease, handle, 0, -delta, scale);
  if (key === "ArrowDown") return moveEasingHandle(ease, handle, 0, delta, scale);
}
function easingGuideEnd(start, handle, radius = 5) {
  const dx = handle.x - start.x;
  const dy = handle.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= radius) return { ...start };
  return { x: handle.x - dx / distance * radius, y: handle.y - dy / distance * radius };
}
function scaleEase(ease, scale) {
  const k = Math.max(0, scale);
  if (k === 1) return [...ease];
  const [x1, y1, x2, y2] = ease;
  const x = (value) => Number(Math.max(0, Math.min(1, value)).toFixed(3));
  const y = (value) => Number(Math.max(-1, Math.min(2, value)).toFixed(3));
  return [x(k * x1), y(k * y1), x(1 + k * (x2 - 1)), y(1 + k * (y2 - 1))];
}
function createEaseIntensity() {
  let base = [0, 0, 1, 1];
  let shown;
  let percent = 50;
  const read = (ease) => {
    if (!shown || shown.some((part, index) => part !== ease[index])) {
      base = [...ease];
      shown = [...ease];
      percent = 50;
    }
    return percent;
  };
  return {
    read,
    /** The curve at `next` percent, each coordinate within its range. */
    apply(ease, next) {
      read(ease);
      percent = Math.max(0, Math.min(Math.round(next), 100));
      shown = scaleEase(base, percent / 50);
      return [...shown];
    }
  };
}

// src/transition-presets.ts
var easingCurves = [
  // Named
  { name: "Glide", description: "Starts gently and glides to a long, soft stop.", ease: [0.33, 0, 0, 1] },
  { name: "Sweep", description: "Slow at both ends, with a fast sweep through the middle.", ease: [0.7, 0.101, 0.3, 0.899] },
  { name: "Settle", description: "Starts and ends softly, with a quick middle.", ease: [0.8, 0.27, 0.2, 0.75] },
  { name: "Flip", description: "A light ease in and out that arrives a little early.", ease: [0.333, 0, 0.571, 1] },
  { name: "Natural", description: "Slow at both ends and fast in the middle.", ease: [0.8, 0, 0.2, 1] },
  { name: "Coast", description: "Starts softly, then slows over a long, gentle stop.", ease: [0.4, 0, 0, 1] },
  { name: "Elastic", description: "Pulls back, overshoots the target and comes back.", ease: [0.6, -0.85, 0, 1.65] },
  { name: "Slow", description: "Fast at first, then a long, slow stop.", ease: [0, 0, 0, 1] },
  { name: "Vive", description: "Starts very slowly and speeds up to a sudden stop.", ease: [1, 0, 1, 1] },
  { name: "Anticipate", description: "Pulls back a little, then moves to the target.", ease: [1, -0.4, 0.35, 0.95] },
  { name: "Snappy Out", description: "Jumps out fast and settles slowly into place.", ease: [0.19, 1, 0.22, 1] },
  { name: "Swift Out", description: "Starts fast and overshoots the target a little.", ease: [0.175, 0.885, 0.32, 1.1] },
  // Classic
  { name: "Linear", description: "The same speed from start to end.", ease: easingPresets.linear },
  { name: "Ease In", description: "Starts slowly and speeds up.", ease: [0.33, 0, 1, 1] },
  { name: "Ease Out", description: "Starts fast and slows down to the end.", ease: [0, 0, 0.67, 1] },
  { name: "Ease In Out", description: "Slow at both ends, faster in the middle.", ease: [0.33, 0, 0.67, 1] },
  { name: "Sine In", description: "A light ease in.", ease: [0.36, 0, 0.64, 0.48] },
  { name: "Sine Out", description: "A light ease out.", ease: [0.33, 0.52, 0.64, 1] },
  { name: "Sine In Out", description: "A light ease in and out.", ease: [0.36, 0, 0.63, 1] },
  { name: "Quad In", description: "A soft ease in.", ease: [0.26, 0, 0.6, 0.2] },
  { name: "Quad Out", description: "A soft ease out.", ease: [0.4, 0.8, 0.74, 1] },
  { name: "Quad In Out", description: "A soft ease in and out.", ease: [0.48, 0.04, 0.52, 0.96] },
  { name: "Cubic In", description: "A medium ease in.", ease: [0.4, 0, 0.68, 0.06] },
  { name: "Cubic Out", description: "A medium ease out.", ease: [0.32, 0.94, 0.6, 1] },
  { name: "Cubic In Out", description: "A medium ease in and out.", ease: [0.66, 0, 0.34, 1] },
  { name: "Quart In", description: "A strong ease in.", ease: [0.52, 0, 0.74, 0] },
  { name: "Quart Out", description: "A strong ease out.", ease: [0.26, 1, 0.48, 1] },
  { name: "Quart In Out", description: "A strong ease in and out.", ease: [0.76, 0, 0.24, 1] },
  { name: "Quint In", description: "A very strong ease in.", ease: [0.64, 0, 0.78, 0] },
  { name: "Quint Out", description: "A very strong ease out.", ease: [0.22, 1, 0.36, 1] },
  { name: "Quint In Out", description: "A very strong ease in and out.", ease: [0.84, 0, 0.16, 1] },
  { name: "Expo In", description: "Almost still at first, then very fast.", ease: [0.66, 0, 0.86, 0] },
  { name: "Expo Out", description: "Very fast at first, then almost still.", ease: [0.14, 1, 0.34, 1] },
  { name: "Expo In Out", description: "Almost still at both ends, very fast in the middle.", ease: [0.9, 0, 0.1, 1] },
  { name: "Circ In", description: "Starts slowly and speeds up sharply at the end.", ease: [0.54, 0, 1, 0.44] },
  { name: "Circ Out", description: "Starts very fast and stops softly.", ease: [0, 0.56, 0.46, 1] },
  { name: "Circ In Out", description: "Slow at both ends, with a sharp middle.", ease: [0.88, 0.14, 0.12, 0.86] },
  { name: "Back In", description: "Pulls back a little before it moves.", ease: [0.6, -0.28, 0.73, 0.04] },
  { name: "Back Out", description: "Overshoots a little, then settles back.", ease: [0.17, 0.89, 0.32, 1.27] },
  { name: "Back In Out", description: "Pulls back at the start and overshoots at the end.", ease: [0.68, -0.55, 0.27, 1.55] }
];
var springPresets = [
  // React Spring
  { name: "Crisp", description: "Quick and firm, no bounce.", physics: { stiffness: 170, damping: 26, mass: 1 }, time: { visualDuration: 0.4, bounce: 0 } },
  { name: "Gentle", description: "Soft, with a little bounce.", physics: { stiffness: 120, damping: 14, mass: 1 }, time: { visualDuration: 0.5, bounce: 0.35 } },
  { name: "Wobbly", description: "Quick, with a lot of bounce.", physics: { stiffness: 180, damping: 12, mass: 1 }, time: { visualDuration: 0.4, bounce: 0.55 } },
  { name: "Stiff", description: "Fast and tight, with a short bounce.", physics: { stiffness: 210, damping: 20, mass: 1 }, time: { visualDuration: 0.35, bounce: 0.3 } },
  { name: "Slow", description: "Slow and smooth, no bounce.", physics: { stiffness: 280, damping: 60, mass: 1 }, time: { visualDuration: 1.05, bounce: 0 } },
  { name: "Molasses", description: "The slowest: about two seconds, no bounce.", physics: { stiffness: 125, damping: 55, mass: 1 }, time: { visualDuration: 2.2, bounce: 0 } },
  // More named springs
  { name: "Buoyant", description: "Heavy, with a large bounce.", physics: { stiffness: 900, damping: 80, mass: 10 }, time: { visualDuration: 0.52, bounce: 0.6 } },
  { name: "Elegant", description: "Smooth, with a small, soft bounce.", physics: { stiffness: 150, damping: 19, mass: 1.2 }, time: { visualDuration: 0.46, bounce: 0.3 } },
  { name: "Bob", description: "Very short and light, with a quick bounce.", physics: { stiffness: 131.1, damping: 2.3, mass: 0.1 }, time: { visualDuration: 0.14, bounce: 0.7 } },
  { name: "Fling", description: "Fast and heavy, with a small bounce.", physics: { stiffness: 800, damping: 80, mass: 4 }, time: { visualDuration: 0.37, bounce: 0.3 } },
  { name: "Swift", description: "Very fast, no bounce.", physics: { stiffness: 280, damping: 18, mass: 0.3 }, time: { visualDuration: 0.21, bounce: 0 } },
  { name: "Float", description: "Light, with a large bounce.", physics: { stiffness: 290, damping: 15, mass: 2 }, time: { visualDuration: 0.42, bounce: 0.7 } },
  { name: "Drift", description: "Loose and slow to settle, with almost no bounce.", physics: { stiffness: 26.7, damping: 4.1, mass: 0.2 }, time: { visualDuration: 0.46, bounce: 0.1 } },
  { name: "Snap", description: "Very fast, with a tiny bounce.", physics: { stiffness: 320, damping: 20, mass: 0.4 }, time: { visualDuration: 0.19, bounce: 0.1 } },
  { name: "Stern", description: "Fast and firm, with a clear bounce.", physics: { stiffness: 550, damping: 30, mass: 1.2 }, time: { visualDuration: 0.25, bounce: 0.4 } }
];
var TRANSITION_HINTS = {
  presets: "Ready-made curves to pick from, and the ones you saved.",
  intensity: "How strong the curve is. 50 is the curve itself, 0 is a straight line."
};
function defaultTransitionPresets(mode) {
  if (mode === "easing") {
    return easingCurves.map(({ name, description, ease }) => ({ name, description, value: { type: "easing", duration: 0.3, ease } }));
  }
  return springPresets.map(({ name, description, physics, time }) => ({
    name,
    description,
    value: { type: "spring", ...mode === "simple" ? time : physics }
  }));
}
var close = (a, b) => a !== void 0 && b !== void 0 && Math.abs(a - b) < 5e-3;
function sameTransition(a, b, mode) {
  if (mode === "easing") {
    return a.type === "easing" && b.type === "easing" && a.ease.every((part, index) => close(part, b.ease[index]));
  }
  if (a.type !== "spring" || b.type !== "spring") return false;
  const keys = mode === "simple" ? ["visualDuration", "bounce"] : ["stiffness", "damping", "mass"];
  return keys.every((key) => close(a[key], b[key]));
}
function transitionPresetName(value, mode, saved) {
  const matches = (preset) => sameTransition(preset.value, value, mode);
  return defaultTransitionPresets(mode).find(matches)?.name ?? saved.find((preset) => preset.mode === mode && matches(preset))?.name ?? "Custom";
}
function applyTransitionPreset(current2, preset, mode) {
  if (mode === "easing") {
    const duration = current2.type === "easing" ? current2.duration : 0.3;
    return { type: "easing", duration, ease: [...preset.ease] };
  }
  const spring = preset;
  return mode === "simple" ? { type: "spring", visualDuration: spring.visualDuration, bounce: spring.bounce } : { type: "spring", stiffness: spring.stiffness, damping: spring.damping, mass: spring.mass };
}

// src/background.ts
var GRADIENT_SHAPES = ["linear", "radial", "angular", "diamond"];
var MEDIA_FITS = ["fill", "fit", "stretch", "tile"];
var MEDIA_RATIOS = ["16:9", "4:3", "1:1", "4:5", "3:4", "9:16", "source"];
var MIN_GRADIENT_STOPS = 2;
var MAX_GRADIENT_STOPS = 8;
var MEDIA_ZOOM = { min: 1, max: 3, step: 0.1 };
var MEDIA_TILE_SIZE = { min: 0.05, max: 1, step: 0.01 };
var MODES = ["solid", "gradient", "media"];
var POINT_RANGE = { min: -10, max: 11 };
var COLUMNS = ["left", "center", "right"];
var ROWS = ["top", "center", "bottom"];
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var oneOf2 = (options, value, fallback) => options.includes(value) ? value : fallback;
var finite = (value) => typeof value === "number" && Number.isFinite(value);
var round2 = (n, digits) => Number(n.toFixed(digits)) || 0;
var validColor = (value) => typeof value === "string" && parseColor(value) !== null;
function defaultBackgroundValue() {
  return {
    mode: "solid",
    color: "#000000",
    gradient: {
      shape: "linear",
      handles: { start: { x: 0.5, y: 0.1 }, end: { x: 0.5, y: 0.9 }, width: { x: 0.1, y: 0.5 } },
      stops: [{ at: 0, color: "#000000" }, { at: 100, color: "#ffffff" }]
    },
    media: null,
    mediaDisplay: { fit: "fill", ratio: "source", zoom: 1, tileSize: 0.25, position: { x: "center", y: "center" } }
  };
}
function normalizePoint(value, fallback) {
  if (!isRecord(value) || !finite(value.x) || !finite(value.y)) return { ...fallback };
  return { x: round2(clamp(value.x, POINT_RANGE.min, POINT_RANGE.max), 6), y: round2(clamp(value.y, POINT_RANGE.min, POINT_RANGE.max), 6) };
}
function sortStops(stops) {
  return stops.map((stop2, i) => ({ stop: stop2, i })).sort((a, b) => a.stop.at - b.stop.at || a.i - b.i).map(({ stop: stop2 }) => stop2);
}
function normalizeGradient(value, fallback = defaultBackgroundValue().gradient) {
  const input = isRecord(value) ? value : {};
  const shape = oneOf2(GRADIENT_SHAPES, input.shape, fallback.shape);
  const handles = isRecord(input.handles) ? input.handles : {};
  const base = isRecord(input.handles) ? fallback.handles : switchGradientShape(fallback, shape).handles;
  const stops = Array.isArray(input.stops) ? input.stops.filter((stop2) => isRecord(stop2) && finite(stop2.at) && validColor(stop2.color)).map((stop2) => ({ at: round2(clamp(stop2.at, 0, 100), 2), color: stop2.color.trim() })) : [];
  return {
    shape,
    handles: {
      start: normalizePoint(handles.start, base.start),
      end: normalizePoint(handles.end, base.end),
      width: normalizePoint(handles.width, base.width)
    },
    stops: stops.length >= MIN_GRADIENT_STOPS ? capStops(sortStops(stops)) : fallback.stops.map((stop2) => ({ ...stop2 }))
  };
}
function capStops(sorted) {
  const n = sorted.length;
  if (n <= MAX_GRADIENT_STOPS) return sorted;
  return Array.from({ length: MAX_GRADIENT_STOPS }, (_, i) => sorted[Math.round(i * (n - 1) / (MAX_GRADIENT_STOPS - 1))]);
}
function normalizeMediaDisplay(value, fallback) {
  const input = isRecord(value) ? value : {};
  const position = isRecord(input.position) ? input.position : {};
  return {
    fit: oneOf2(MEDIA_FITS, input.fit, fallback.fit),
    ratio: oneOf2(MEDIA_RATIOS, input.ratio, fallback.ratio),
    zoom: finite(input.zoom) ? round2(clamp(input.zoom, MEDIA_ZOOM.min, MEDIA_ZOOM.max), 1) : fallback.zoom,
    tileSize: finite(input.tileSize) ? round2(clamp(input.tileSize, MEDIA_TILE_SIZE.min, MEDIA_TILE_SIZE.max), 2) : fallback.tileSize,
    position: { x: oneOf2(COLUMNS, position.x, fallback.position.x), y: oneOf2(ROWS, position.y, fallback.position.y) }
  };
}
function normalizeBackgroundValue(value, fallback = defaultBackgroundValue()) {
  const input = isRecord(value) ? value : {};
  const media = input.media;
  return {
    mode: oneOf2(MODES, input.mode, fallback.mode),
    color: validColor(input.color) ? input.color.trim() : fallback.color,
    gradient: normalizeGradient(input.gradient, fallback.gradient),
    media: media === null ? null : isRecord(media) && typeof media.src === "string" && media.src && (media.kind === "image" || media.kind === "video") ? { src: media.src, kind: media.kind } : fallback.media && { ...fallback.media },
    mediaDisplay: normalizeMediaDisplay(input.mediaDisplay, fallback.mediaDisplay)
  };
}
function sameGradient(a, b) {
  const point = (p, q) => p.x === q.x && p.y === q.y;
  return a.shape === b.shape && point(a.handles.start, b.handles.start) && point(a.handles.end, b.handles.end) && point(a.handles.width, b.handles.width) && a.stops.length === b.stops.length && a.stops.every((stop2, i) => stop2.at === b.stops[i].at && stop2.color === b.stops[i].color);
}
function sameBackgroundValue(a, b) {
  const p = a.mediaDisplay;
  const q = b.mediaDisplay;
  return a.mode === b.mode && a.color === b.color && sameGradient(a.gradient, b.gradient) && a.media?.src === b.media?.src && a.media?.kind === b.media?.kind && p.fit === q.fit && p.ratio === q.ratio && p.zoom === q.zoom && p.tileSize === q.tileSize && p.position.x === q.position.x && p.position.y === q.position.y;
}
function cloneGradient(gradient) {
  const { start, end, width } = gradient.handles;
  return { shape: gradient.shape, handles: { start: { ...start }, end: { ...end }, width: { ...width } }, stops: gradient.stops.map((stop2) => ({ ...stop2 })) };
}
function switchGradientShape(gradient, shape) {
  const next = { ...cloneGradient(gradient), shape };
  if (gradient.shape === "linear" === (shape === "linear")) return next;
  const { start, end, width } = gradient.handles;
  const point = (x, y) => ({ x: round2(x, 6), y: round2(y, 6) });
  if (gradient.shape === "linear") {
    const centre = point((start.x + end.x) / 2, (start.y + end.y) / 2);
    next.handles = { start: centre, end: { ...end }, width: point(centre.x - (end.y - centre.y), centre.y + (end.x - centre.x)) };
  } else {
    next.handles = { start: point(2 * start.x - end.x, 2 * start.y - end.y), end: { ...end }, width: { ...width } };
  }
  return next;
}
function rotateGradient(gradient) {
  const { start, end, width } = gradient.handles;
  const pivot = gradient.shape === "linear" ? { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } : start;
  const turn = (p) => ({ x: round2(pivot.x - (p.y - pivot.y), 6), y: round2(pivot.y + (p.x - pivot.x), 6) });
  return { ...cloneGradient(gradient), handles: { start: turn(start), end: turn(end), width: turn(width) } };
}
function moveStopColor(stops, from, to) {
  const colors = stops.map((stop2) => stop2.color);
  const [color] = colors.splice(from, 1);
  colors.splice(clamp(to, 0, colors.length), 0, color);
  return stops.map((stop2, i) => ({ at: stop2.at, color: colors[i] }));
}
function colorOpacity(color) {
  return (parseColor(color)?.a ?? 1) * 100;
}
function withOpacity(color, opacity) {
  const parsed = parseColor(color) ?? { l: 0, c: 0, h: 0, a: 1 };
  return formatColor({ ...parsed, a: clamp(opacity / 100) }, colorFormat(color));
}
function widestGapMiddle(stops) {
  let widest = 0;
  let middle = 50;
  for (let i = 0; i < stops.length - 1; i++) {
    const gap = stops[i + 1].at - stops[i].at;
    if (gap > widest) {
      widest = gap;
      middle = stops[i].at + gap / 2;
    }
  }
  return round2(middle, 2);
}
var rgba = (value) => {
  const color = parseColor(value) ?? { l: 0, c: 0, h: 0, a: 1 };
  const [r, g, b] = colorToRgb(fitGamut(color)).map((n) => clamp(n));
  return [r, g, b, color.a];
};
function gradientColorAt(stops, at) {
  const after = stops.findIndex((stop2) => stop2.at > at);
  if (after <= 0) return (after === 0 ? stops[0] : stops[stops.length - 1])?.color ?? "#000000";
  const a = stops[after - 1];
  const b = stops[after];
  if (a.at === at) return a.color;
  const t = (at - a.at) / (b.at - a.at);
  const [x, y] = [rgba(a.color), rgba(b.color)];
  const mix = x.map((n, i) => n + (y[i] - n) * t);
  return formatColor(rgbToColor([mix[0], mix[1], mix[2]], mix[3]), colorFormat(a.color));
}
function gradientFrame(handles, width, height) {
  const cx = handles.start.x * width;
  const cy = handles.start.y * height;
  let ex = handles.end.x * width - cx;
  let ey = handles.end.y * height - cy;
  let r1 = Math.hypot(ex, ey);
  if (r1 < 1e-6) {
    ex = 0;
    ey = 1;
    r1 = 1e-6;
  }
  const ax = ex / Math.hypot(ex, ey);
  const ay = ey / Math.hypot(ex, ey);
  const cross = ax * (handles.width.y * height - cy) - ay * (handles.width.x * width - cx);
  const side = cross < 0 ? -1 : 1;
  return { cx, cy, ax, ay, nx: -ay * side, ny: ax * side, r1, r2: Math.max(Math.abs(cross), 1e-6) };
}
function gradientParamAt(shape, frame, x, y) {
  const dx = x - frame.cx;
  const dy = y - frame.cy;
  const u = (dx * frame.ax + dy * frame.ay) / frame.r1;
  if (shape === "linear") return u;
  const v = (dx * frame.nx + dy * frame.ny) / frame.r2;
  if (shape === "radial") return Math.hypot(u, v);
  if (shape === "diamond") return Math.abs(u) + Math.abs(v);
  const turn = Math.atan2(v, u) / (2 * Math.PI);
  return turn < 0 ? turn + 1 : turn;
}
function gradientStrip(stops) {
  return { shape: "linear", handles: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 }, width: { x: 0, y: 1 } }, stops: stops.map((stop2) => ({ ...stop2 })) };
}
function paintGradient(canvas, gradient) {
  const context = canvas.getContext("2d");
  const { width, height } = canvas;
  if (!context || !width || !height) return;
  const table = Array.from({ length: 256 }, (_, i) => rgba(gradientColorAt(gradient.stops, i / 255 * 100)).map((n) => Math.round(n * 255)));
  const frame = gradientFrame(gradient.handles, width, height);
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = table[Math.round(clamp(gradientParamAt(gradient.shape, frame, x + 0.5, y + 0.5)) * 255)];
      image.data.set(color, (y * width + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
}
function backgroundGradientCss(gradient) {
  const list = (stops) => stops.map((stop2) => `${stop2.color} ${round2(stop2.at, 2)}%`).join(", ");
  const frame = gradientFrame(gradient.handles, 100, 100);
  const at = `${round2(frame.cx, 2)}% ${round2(frame.cy, 2)}%`;
  const angle = Math.atan2(frame.ax, -frame.ay) * 180 / Math.PI;
  if (gradient.shape === "linear") {
    const length = Math.abs(frame.ax) + Math.abs(frame.ay);
    const along = (t) => {
      const x = (frame.cx + frame.ax * frame.r1 * t) / 100 - 0.5;
      const y = (frame.cy + frame.ay * frame.r1 * t) / 100 - 0.5;
      return ((x * frame.ax + y * frame.ay) / length + 0.5) * 100;
    };
    return `linear-gradient(${round2(angle, 2)}deg, ${list(gradient.stops.map((stop2) => ({ ...stop2, at: along(stop2.at / 100) })))})`;
  }
  if (gradient.shape === "angular") {
    const clockwise = frame.ax * frame.ny - frame.ay * frame.nx > 0;
    const stops = clockwise ? gradient.stops : gradient.stops.map((stop2) => ({ ...stop2, at: 100 - stop2.at })).reverse();
    return `conic-gradient(from ${round2(angle, 2)}deg at ${at}, ${list(stops)})`;
  }
  const horizontal = Math.abs(frame.ax) >= Math.abs(frame.ay);
  return `radial-gradient(${round2(horizontal ? frame.r1 : frame.r2, 2)}% ${round2(horizontal ? frame.r2 : frame.r1, 2)}% at ${at}, ${list(gradient.stops)})`;
}
function backgroundMediaCss(media, display) {
  const position = `${display.position.x} ${display.position.y}`;
  const zoom = { transform: `scale(${display.zoom})`, "transform-origin": position };
  if (media.kind === "video") {
    return { "object-fit": display.fit === "fit" ? "contain" : display.fit === "stretch" ? "fill" : "cover", "object-position": position, ...zoom };
  }
  const size = { fill: "cover", fit: "contain", stretch: "100% 100%", tile: `auto ${round2(display.tileSize * 100, 2)}%` }[display.fit];
  return { "background-image": `url(${JSON.stringify(media.src)})`, "background-position": position, "background-repeat": display.fit === "tile" ? "repeat" : "no-repeat", "background-size": size, ...zoom };
}

// src/store/DialStore.ts
function isVisibilityWrapper(value) {
  return isRecord2(value) && "value" in value && isRecord2(value.visibleWhen) && typeof value.visibleWhen.field === "string";
}
function unwrapVisibility(value) {
  return isVisibilityWrapper(value) ? value.value : value;
}
var EMPTY_VALUES = Object.freeze({});
var TRANSITION_PRESETS_KEY = "dialkit:transition-presets";
function copyTransitionValue(value) {
  return value.type === "easing" ? { ...value, ease: [...value.ease] } : { ...value };
}
function nextTransitionPresetName(presets, mode) {
  const highest = presets.reduce((max, preset) => {
    const match2 = /^Custom (\d+)$/.exec(preset.name);
    return preset.mode === mode && match2 ? Math.max(max, Number(match2[1])) : max;
  }, 0);
  return `Custom ${highest + 1}`;
}
function isStoredTransitionPreset(preset) {
  if (!isRecord2(preset) || typeof preset.id !== "string" || typeof preset.name !== "string" || !isRecord2(preset.value)) return false;
  const value = preset.value;
  const finite2 = (...keys) => keys.every((key) => Number.isFinite(value[key]));
  switch (preset.mode) {
    case "easing":
      return value.type === "easing" && finite2("duration") && Array.isArray(value.ease) && value.ease.length === 4 && value.ease.every((n, index) => Number.isFinite(n) && (index % 2 === 1 || n >= 0 && n <= 1));
    case "simple":
      return value.type === "spring" && finite2("visualDuration", "bounce");
    case "advanced":
      return value.type === "spring" && finite2("stiffness", "damping", "mass");
    default:
      return false;
  }
}
function resolveDialValues(config, flatValues) {
  return resolveConfigValues(config, flatValues, "");
}
function flattenDialValueUpdates(config, updates) {
  const values = {};
  if (typeof updates === "object" && updates !== null) {
    flattenConfigUpdates(config, updates, "", values);
  }
  return values;
}
function resolveConfigValues(config, flatValues, prefix) {
  const result = {};
  for (const [key, rawValue] of Object.entries(config)) {
    if (isFolderMetaKey(key)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const configValue = unwrapVisibility(rawValue);
    if (isLeafConfigValue(configValue)) {
      result[key] = flatValues[path] ?? configDefaultValue(configValue);
    } else if (typeof configValue === "object" && configValue !== null && !Array.isArray(configValue)) {
      result[key] = resolveConfigValues(configValue, flatValues, path);
    }
  }
  return result;
}
function flattenConfigUpdates(config, updates, prefix, values) {
  for (const [key, rawValue] of Object.entries(config)) {
    if (isFolderMetaKey(key) || !(key in updates)) continue;
    const nextValue = updates[key];
    if (nextValue === void 0) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const configValue = unwrapVisibility(rawValue);
    if (isActionConfigValue(configValue)) {
      continue;
    }
    if (isLeafConfigValue(configValue)) {
      values[path] = nextValue;
      continue;
    }
    if (typeof configValue === "object" && configValue !== null && !Array.isArray(configValue) && typeof nextValue === "object" && nextValue !== null && !Array.isArray(nextValue)) {
      flattenConfigUpdates(configValue, nextValue, path, values);
    }
  }
}
function isFolderMetaKey(key) {
  return key === "_collapsed" || key === "_fields" || key === "_reset" || key === "_hints";
}
function canShowFields(children) {
  const axes = children.filter((child) => child.type === "slider").length;
  const locks = children.filter((child) => child.type === "toggle").length;
  return axes >= 2 && axes <= 4 && locks <= 1 && axes + locks === children.length;
}
function isLeafConfigValue(value) {
  return isSliderTuple(value) || typeof value === "number" || typeof value === "boolean" || typeof value === "string" || isSpringConfigValue(value) || isEasingConfigValue(value) || isActionConfigValue(value) || isSelectConfigValue(value) || isColorConfigValue(value) || isImageConfigValue(value) || isTextConfigValue(value) || isPadConfigValue(value) || isBackgroundConfigValue(value) || isAnchorConfigValue(value);
}
function configDefaultValue(value) {
  if (typeof value === "number" || Array.isArray(value)) return sliderRange(value).initial;
  if (isSelectConfigValue(value)) return value.default ?? getFirstOptionValue(value.options);
  if (isColorConfigValue(value)) return value.default ?? "#000000";
  if (isImageConfigValue(value)) return value.default ?? getFirstOptionValue(value.options ?? []);
  if (isTextConfigValue(value)) return value.default ?? "";
  if (isPadConfigValue(value)) return normalizePadValue(void 0, value);
  if (isAnchorConfigValue(value)) return normalizeAnchorValue(void 0, value);
  if (isBackgroundConfigValue(value)) return normalizeBackgroundValue(value.default);
  return value;
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function cloneDialValue(value) {
  if (Array.isArray(value)) return value.map(cloneDialValue);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [key, cloneDialValue(nested)])
  );
}
function sameDialValue(previous, next) {
  if (Object.is(previous, next)) return true;
  if (typeof previous !== "object" || typeof next !== "object" || previous === null || next === null) return false;
  const previousKeys = Object.keys(previous);
  if (previousKeys.length !== Object.keys(next).length) return false;
  return previousKeys.every((key) => key in next && sameDialValue(previous[key], next[key]));
}
function sameValue(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => sameValue(a[key], b[key]));
}
function hasType(value, type) {
  return typeof value === "object" && value !== null && "type" in value && value.type === type;
}
function isSpringConfigValue(value) {
  return hasType(value, "spring");
}
function isEasingConfigValue(value) {
  return hasType(value, "easing");
}
var SPRING_DEFAULTS = {
  stiffness: 100,
  damping: 10,
  mass: 1,
  visualDuration: 0.3,
  bounce: 0.3
};
function isPhysicsSpring(transition) {
  return transition.type === "spring" && (transition.stiffness !== void 0 || transition.damping !== void 0 || transition.mass !== void 0);
}
function transitionModeOf(transition) {
  if (transition.type === "easing") return "easing";
  return isPhysicsSpring(transition) ? "advanced" : "simple";
}
function isValidTransition(value) {
  const finiteOrMissing = (part) => part === void 0 || typeof part === "number" && Number.isFinite(part);
  if (isEasingConfigValue(value)) {
    return typeof value.duration === "number" && Number.isFinite(value.duration) && Array.isArray(value.ease) && value.ease.length === 4 && value.ease.every(Number.isFinite);
  }
  return isSpringConfigValue(value) && [value.stiffness, value.damping, value.mass, value.visualDuration, value.bounce].every(finiteOrMissing);
}
function isHexColor(value) {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(value);
}
function formatLabel(key) {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase()).trim();
}
function inferStep(min, max) {
  const range = max - min;
  if (range <= 1) return 0.01;
  if (range <= 10) return 0.1;
  if (range <= 100) return 1;
  return 10;
}
function isSliderTuple(value) {
  return Array.isArray(value) && value.length <= 5 && typeof value[0] === "number" && (value[4] === void 0 || typeof value[4] === "string");
}
function inferRange(value) {
  if (value >= 0 && value <= 1) return { min: 0, max: 1, step: 0.01 };
  if (value >= 0 && value <= 10) return { min: 0, max: value * 3 || 10, step: 0.1 };
  if (value >= 0 && value <= 100) return { min: 0, max: value * 3 || 100, step: 1 };
  if (value >= 0) return { min: 0, max: value * 3 || 1e3, step: 10 };
  return { min: value * 3, max: -value * 3, step: 1 };
}
function sliderRange(value, report) {
  const isFinite = (part) => typeof part === "number" && Number.isFinite(part);
  const raw = typeof value === "number" ? [value] : value;
  const seed = isFinite(raw[0]) ? raw[0] : 0;
  const inferred = inferRange(seed);
  if (typeof value === "number") return { initial: seed, ...inferred };
  let min = isFinite(raw[1]) ? raw[1] : inferred.min;
  let max = isFinite(raw[2]) ? raw[2] : inferred.max;
  if (!isFinite(raw[1]) || !isFinite(raw[2])) report?.("needs a finite min and max, so its range was inferred");
  if (min > max) {
    [min, max] = [max, min];
    report?.("has min above max, so they were swapped");
  } else if (min === max) {
    max = min + 1;
    report?.(`has an empty range, so ${min}-${max} is used`);
  }
  const explicitStep = raw[3];
  const validStep = isFinite(explicitStep) && explicitStep > 0;
  if (explicitStep !== void 0 && !validStep) report?.("needs a positive step, so one was inferred");
  const initial = Math.max(min, Math.min(max, seed));
  if (initial !== seed) report?.(`has default ${seed} outside ${min}-${max}, so ${initial} is used`);
  return { initial, min, max, step: validStep ? explicitStep : inferStep(min, max) };
}
var CONTROL_FIELDS = {
  action: ["label"],
  select: ["options", "default", "display", "hideLabel"],
  color: ["default"],
  image: ["options", "default"],
  text: ["default", "placeholder"],
  pad: ["x", "y", "labels", "hideLabel", "dragLabels"],
  anchor: ["default"],
  background: ["default", "upload"]
};
function coerceControlValue(value, control, previous) {
  switch (control.type) {
    case "anchor":
      return normalizeAnchorValue(value, control.anchor);
    case "background":
      return isRecord2(value) ? normalizeBackgroundValue(value, previous) : void 0;
    case "slider":
      if (typeof value !== "number" || !Number.isFinite(value)) return void 0;
      return roundValue(value, control.step ?? 0, control.min, control.max);
    case "toggle":
      return typeof value === "boolean" ? value : void 0;
    case "pad":
      return normalizePadValue(value, control.pad);
    case "select": {
      if (typeof value !== "string") return void 0;
      const options = control.options ?? [];
      return options.some((option) => (typeof option === "string" ? option : option.value) === value) ? value : void 0;
    }
    case "color":
    case "image":
    case "text":
      return typeof value === "string" ? value : void 0;
    case "transition":
      return isValidTransition(value) ? value : void 0;
    default:
      return void 0;
  }
}
function isActionConfigValue(value) {
  return hasType(value, "action");
}
function isSelectConfigValue(value) {
  return hasType(value, "select") && "options" in value && Array.isArray(value.options);
}
function isColorConfigValue(value) {
  return hasType(value, "color");
}
function isImageConfigValue(value) {
  return hasType(value, "image");
}
function isTextConfigValue(value) {
  return hasType(value, "text");
}
function isPadConfigValue(value) {
  return hasType(value, "pad");
}
function isAnchorConfigValue(value) {
  return hasType(value, "anchor");
}
function isBackgroundConfigValue(value) {
  return hasType(value, "background");
}
function getFirstOptionValue(options) {
  const first = options[0];
  if (first === void 0) return "";
  return typeof first === "string" ? first : first.value;
}
var DialStoreClass = class {
  constructor() {
    this.panelOpenListeners = /* @__PURE__ */ new Set();
    this.panelOpenStates = /* @__PURE__ */ new Map();
    this.panels = /* @__PURE__ */ new Map();
    this.controlsByPanel = /* @__PURE__ */ new WeakMap();
    this.resetKeysByPanel = /* @__PURE__ */ new WeakMap();
    // Full control trees of panels with visibility rules; `panel.controls` holds the visible part.
    this.allControls = /* @__PURE__ */ new WeakMap();
    this.panelsSnapshot = [];
    this.standardPanelsSnapshot = [];
    this.timelinePanelsSnapshot = [];
    this.listeners = /* @__PURE__ */ new Map();
    this.globalListeners = /* @__PURE__ */ new Set();
    this.snapshots = /* @__PURE__ */ new Map();
    this.actionListeners = /* @__PURE__ */ new Map();
    this.presets = /* @__PURE__ */ new Map();
    this.activePreset = /* @__PURE__ */ new Map();
    this.gradients = /* @__PURE__ */ new Map();
    this.baseValues = /* @__PURE__ */ new Map();
    this.baseNames = /* @__PURE__ */ new Map();
    this.defaultValues = /* @__PURE__ */ new Map();
    this.registrationCounts = /* @__PURE__ */ new Map();
    this.retainedPanels = /* @__PURE__ */ new Set();
    /** Panels declared with an `id` option. Every adapter retains exactly those, but `persist` retains others too. */
    this.explicitIds = /* @__PURE__ */ new Set();
    this.persistConfigs = /* @__PURE__ */ new Map();
    this.configSignatures = /* @__PURE__ */ new Map();
    /** Storage keys holding data from a newer DialKit, which this one must not overwrite. */
    this.frozenStorageKeys = /* @__PURE__ */ new Set();
    this.listeningToOtherTabs = false;
    /** State of panels unregistered in the current task, in release order, held out of
     * sight until a re-registration takes it back or the microtask drops it. */
    this.releasedPanels = /* @__PURE__ */ new Map();
    /** Unretained panels registered with `adoptByName`. */
    this.adoptsByName = /* @__PURE__ */ new Set();
    /** Where each panel sits in `getPanels`, so one that re-registers or is adopted keeps its place. */
    this.panelOrder = /* @__PURE__ */ new Map();
    this.nextPanelOrder = 0;
    this.panelMoveListeners = /* @__PURE__ */ new Set();
    this.transitionPresets = [];
    this.transitionStorageLoaded = /* @__PURE__ */ new Set();
    this.copiedTransition = null;
    this.transitionListeners = /* @__PURE__ */ new Set();
    /** Another tab saved this panel: show its state rather than overwrite it on our next write. */
    this.handleStorageEvent = (event) => {
      if (event.newValue === null) return;
      for (const [id, config] of this.persistConfigs) {
        if (event.key !== config.key || event.storageArea !== this.getStorage(config.storage)) continue;
        const persisted = this.loadPersistedPanel(id);
        if (persisted) this.adoptPersisted(id, persisted);
      }
    };
  }
  registerPanel(id, name, config, shortcuts, options = {}) {
    const { controls, controlsByPath: controlsByPath2, defaultValues, resetKeys, conditional } = this.parseConfig(id, config, shortcuts);
    this.restoreReleasedPanel(id, name, options, controlsByPath2);
    if (!this.panelOrder.has(id)) this.panelOrder.set(id, this.nextPanelOrder++);
    if (options.adoptByName) this.adoptsByName.add(id);
    else this.adoptsByName.delete(id);
    if (!this.panelOpenStates.has(id) && options.defaultCollapsed !== void 0) {
      this.panelOpenStates.set(id, !options.defaultCollapsed);
    }
    const existingPanel = this.panels.get(id);
    if (existingPanel && existingPanel.kind !== options.kind) {
      console.warn(
        `[dialkit] Panel id "${id}" cannot be shared by a timeline and a standard panel; the most recent registration controls where it renders.`
      );
    }
    const signature = configSignature(config);
    if (existingPanel && this.configSignatures.get(id) !== signature) {
      warnOnce(`Panel id "${id}" is registered with different configs; the most recent one is used. Keep their configs consistent.`);
    }
    this.configSignatures.set(id, signature);
    const keyChanged = this.configurePanelRetention(id, name, options);
    this.registrationCounts.set(id, (this.registrationCounts.get(id) ?? 0) + 1);
    const persisted = this.loadPersistedPanel(id);
    const moved = keyChanged ? persisted : null;
    const previous = (fromMoved, fromMemory, fromStorage) => fromMoved !== void 0 ? { state: fromMoved, defaults: moved?.defaults } : fromMemory !== void 0 ? { state: fromMemory, defaults: this.defaultValues.get(id) } : { state: fromStorage, defaults: persisted?.defaults };
    const previousValues = previous(moved?.values, this.panels.get(id)?.values ?? this.snapshots.get(id), persisted?.values);
    const values = this.reconcileValues(defaultValues, previousValues.state ?? {}, controlsByPath2, previousValues.defaults);
    const previousBaseValues = previous(moved?.baseValues, this.baseValues.get(id), persisted?.baseValues ?? persisted?.values);
    const baseValues = this.reconcileValues(defaultValues, previousBaseValues.state ?? {}, controlsByPath2, previousBaseValues.defaults);
    const existingPresets = previous(moved?.presets, this.presets.get(id), persisted?.presets);
    const panel = { id, name, controls, values, shortcuts: shortcuts ?? {}, kind: options.kind };
    this.panels.set(id, panel);
    this.controlsByPanel.set(panel, controlsByPath2);
    this.resetKeysByPanel.set(panel, resetKeys);
    if (conditional) this.setVisibleControls(panel, controls);
    this.snapshots.set(id, { ...values });
    this.baseValues.set(id, baseValues);
    this.defaultValues.set(id, defaultValues);
    if (existingPresets.state) {
      this.presets.set(id, this.reconcilePresets(existingPresets.state, defaultValues, controlsByPath2, existingPresets.defaults));
    }
    if (moved || !this.activePreset.has(id) && persisted?.activePresetId !== void 0) {
      this.activePreset.set(id, persisted?.activePresetId ?? null);
    }
    if (persisted?.baseName && (moved || !this.baseNames.has(id))) {
      this.baseNames.set(id, persisted.baseName);
    }
    if (!this.gradients.has(id) && persisted?.gradients) {
      this.gradients.set(id, persisted.gradients);
    }
    this.warnShortcutConflicts(id, shortcuts);
    this.persistPanel(id);
    this.notify(id);
    this.notifyGlobal();
  }
  /** Updates a registered panel. An unregistered id stays unregistered: a late
   * update must not bring back a panel nothing is left to release. */
  updatePanel(id, name, config, shortcuts, options = {}) {
    const existing = this.panels.get(id);
    if (!existing) return;
    const { controls, controlsByPath: controlsByPath2, defaultValues, resetKeys, conditional } = this.parseConfig(id, config, shortcuts ?? existing.shortcuts);
    this.configSignatures.set(id, configSignature(config));
    const moved = this.configurePanelRetention(id, name, options) ? this.loadPersistedPanel(id) : null;
    const previousDefaults = this.defaultValues.get(id);
    const nextValues = moved?.values ? this.reconcileValues(defaultValues, moved.values, controlsByPath2, moved.defaults) : this.reconcileValues(defaultValues, existing.values, controlsByPath2, previousDefaults);
    const nextPanel = { id, name, controls, values: nextValues, shortcuts: shortcuts ?? existing.shortcuts, kind: options.kind ?? existing.kind };
    this.panels.set(id, nextPanel);
    this.controlsByPanel.set(nextPanel, controlsByPath2);
    this.resetKeysByPanel.set(nextPanel, resetKeys);
    if (conditional) this.setVisibleControls(nextPanel, controls);
    this.snapshots.set(id, { ...nextValues });
    this.baseValues.set(id, moved?.baseValues ? this.reconcileValues(defaultValues, moved.baseValues, controlsByPath2, moved.defaults) : this.reconcileValues(defaultValues, this.baseValues.get(id) ?? {}, controlsByPath2, previousDefaults));
    this.defaultValues.set(id, defaultValues);
    this.presets.set(id, moved?.presets ? this.reconcilePresets(moved.presets, defaultValues, controlsByPath2, moved.defaults) : this.reconcilePresets(this.presets.get(id) ?? [], defaultValues, controlsByPath2, previousDefaults));
    if (moved) {
      this.activePreset.set(id, moved.activePresetId ?? null);
      if (moved.baseName) this.baseNames.set(id, moved.baseName);
    }
    this.warnShortcutConflicts(id, shortcuts);
    this.persistPanel(id);
    this.notify(id);
    this.notifyGlobal();
  }
  unregisterPanel(id) {
    const nextCount = (this.registrationCounts.get(id) ?? 1) - 1;
    if (nextCount > 0) {
      this.registrationCounts.set(id, nextCount);
      return;
    }
    const panel = this.panels.get(id);
    this.registrationCounts.delete(id);
    this.panels.delete(id);
    this.configSignatures.delete(id);
    if (this.listeners.get(id)?.size === 0) this.listeners.delete(id);
    if (this.actionListeners.get(id)?.size === 0) this.actionListeners.delete(id);
    if (!this.retainedPanels.has(id)) this.releasePanel(id, panel);
    this.adoptsByName.delete(id);
    this.notifyGlobal();
  }
  /** The state an unretained panel frees on unmount, in one list so release and restore can't drift apart. */
  releasablePanelState() {
    return [
      this.panelOpenStates,
      this.snapshots,
      this.baseValues,
      this.baseNames,
      this.defaultValues,
      this.presets,
      this.activePreset,
      this.persistConfigs,
      this.panelOrder,
      this.gradients
    ];
  }
  /**
   * Takes an unretained panel's state out of the store at once, as a real unmount
   * needs, but only frees it after the current task's synchronous work, so a hot
   * update keeps an id-less panel's tuning. React tears effects down and runs them
   * again with the same id (Fast Refresh, StrictMode), which takes the state back by
   * id. Solid, Svelte and Vue unmount every old instance and then mount new ones with
   * new generated ids, so their adapters pass `adoptByName`: such a registration with
   * no state of its own adopts the first panel released with the same option, name and
   * kind whose controls look like the same declaration (one's paths contain the
   * other's, shared paths keep their control type, and at least one is shared), so an
   * edit that adds or removes a control keeps the rest. Several like-named panels pair
   * up in release order. A different component of the same name (a route swap, an
   * `{#if}`/`{:else}`) declares other controls and starts fresh; React, plain JS and
   * Lit never adopt by name, since their ids survive a hot update or the page reloads.
   * Unmount and remount happen in one synchronous run, and a microtask is the
   * shortest window that spans it: a remount in a later task starts fresh, while one
   * in the same run that adopts (a Svelte `{#key}`, a list item replaced by one with
   * the same controls) carries the state over. A React `key` change gets a new id and
   * starts fresh.
   */
  releasePanel(id, panel) {
    const controls = panel && this.adoptsByName.has(id) ? this.controlsByPanel.get(panel) : void 0;
    const held2 = {
      name: panel?.name,
      kind: panel?.kind,
      controlTypes: controls && new Map([...controls].filter(([, control]) => control.type !== "folder").map(([path, control]) => [path, control.type])),
      state: /* @__PURE__ */ new Map()
    };
    for (const state of this.releasablePanelState()) {
      if (!state.has(id)) continue;
      held2.state.set(state, state.get(id));
      state.delete(id);
    }
    this.releasedPanels.delete(id);
    this.releasedPanels.set(id, held2);
    queueMicrotask(() => {
      if (this.releasedPanels.get(id) === held2) this.releasedPanels.delete(id);
    });
  }
  restoreReleasedPanel(id, name, options, controls) {
    let releasedId = this.releasedPanels.has(id) ? id : void 0;
    if (!releasedId && options.adoptByName && !options.retainOnUnmount && !options.persist && !this.registrationCounts.has(id) && !this.snapshots.has(id)) {
      for (const [otherId, released] of this.releasedPanels) {
        if (released.name !== name || released.kind !== options.kind || !sameDeclaration(released.controlTypes, controls)) continue;
        releasedId = otherId;
        break;
      }
    }
    const held2 = releasedId && this.releasedPanels.get(releasedId);
    if (!releasedId || !held2) return;
    this.releasedPanels.delete(releasedId);
    for (const [state, value] of held2.state) state.set(id, value);
    if (releasedId !== id) callListeners(this.panelMoveListeners, releasedId, id);
  }
  /** A panel's state was adopted under a new id (see `releasePanel`), so what is keyed by its id elsewhere can follow. */
  subscribePanelMoves(listener) {
    this.panelMoveListeners.add(listener);
    return () => {
      this.panelMoveListeners.delete(listener);
    };
  }
  /** Undefined delegates the initial state to DialRoot.defaultOpen. */
  getPanelOpen(panelId) {
    return this.panelOpenStates.get(panelId);
  }
  isPanelOpen(panelId) {
    return this.panelOpenStates.get(panelId) ?? true;
  }
  togglePanelOpen(panelId) {
    this.setPanelOpen(panelId, !this.isPanelOpen(panelId));
  }
  /** Applies a host component's own default; no-op once the panel has state. */
  initPanelOpen(panelId, open) {
    if (!this.panels.has(panelId) || this.panelOpenStates.has(panelId)) return;
    this.panelOpenStates.set(panelId, open);
    this.notify(panelId);
  }
  /** Observe open requests so a containing toolkit can reveal its requested panel. */
  subscribePanelOpen(listener) {
    this.panelOpenListeners.add(listener);
    return () => {
      this.panelOpenListeners.delete(listener);
    };
  }
  setPanelOpen(panelId, open) {
    if (!this.panels.has(panelId)) return;
    if (this.panelOpenStates.get(panelId) !== open) {
      this.panelOpenStates.set(panelId, open);
      this.notify(panelId);
    }
    callListeners(this.panelOpenListeners, panelId, open);
  }
  updateValue(panelId, path, value) {
    this.updateValues(panelId, { [path]: value });
  }
  updateValues(panelId, updates) {
    const panel = this.panels.get(panelId);
    if (!panel) return;
    const controls = this.controlsByPanel.get(panel);
    let changed = false;
    for (const [path, value] of Object.entries(updates)) {
      const control = controls?.get(path);
      if (!control || control.type === "action" || !Object.prototype.hasOwnProperty.call(panel.values, path)) {
        continue;
      }
      const next = coerceControlValue(value, control, panel.values[path]);
      if (next === void 0) {
        warnOnce(`Ignored a value that doesn't fit ${control.type} control "${path}".`);
        continue;
      }
      if (sameDialValue(panel.values[path], next)) continue;
      panel.values[path] = next;
      changed = true;
    }
    if (changed) this.commit(panelId);
  }
  resetValues(panelId) {
    const panel = this.panels.get(panelId);
    const defaults = this.defaultValues.get(panelId);
    if (!panel || !defaults) return;
    this.writeEditsToVersion(panelId);
    panel.values = cloneDialValue(defaults);
    this.baseValues.set(panelId, cloneDialValue(defaults));
    this.activePreset.set(panelId, null);
    this.commit(panelId);
  }
  /**
   * Restore the defaults behind a folder's reset button: every value inside a
   * `_reset` folder, nested folders included, or a spring, transition or
   * background's own value. Saves like any other edit.
   */
  resetFolder(panelId, path) {
    const panel = this.panels.get(panelId);
    const keys = panel && this.resetKeysByPanel.get(panel)?.get(path);
    const defaults = this.defaultValues.get(panelId);
    if (!keys || !defaults) return;
    this.updateValues(panelId, Object.fromEntries(keys.map((key) => [key, defaults[key]])));
  }
  /** True when a value that `resetFolder` restores differs from its default, so the reset button shows. */
  isFolderChanged(panelId, path) {
    const panel = this.panels.get(panelId);
    const keys = panel && this.resetKeysByPanel.get(panel)?.get(path);
    const defaults = this.defaultValues.get(panelId);
    if (!panel || !keys || !defaults) return false;
    return keys.some((key) => !sameValue(panel.values[key], defaults[key]));
  }
  /** @deprecated The mode follows the value. Write the transition to change it. */
  updateSpringMode(_panelId, _path, _mode) {
  }
  getSpringMode(panelId, path) {
    const mode = this.getTransitionMode(panelId, path);
    if (mode === "easing") return "simple";
    return mode;
  }
  /** @deprecated The mode follows the value. Write the transition to change it. */
  updateTransitionMode(_panelId, _path, _mode) {
  }
  getTransitionMode(panelId, path) {
    const value = this.panels.get(panelId)?.values[path];
    return isValidTransition(value) ? transitionModeOf(value) : "simple";
  }
  getValue(panelId, path) {
    const panel = this.panels.get(panelId);
    return panel?.values[path];
  }
  getValues(panelId) {
    return this.snapshots.get(panelId) ?? EMPTY_VALUES;
  }
  getDefaultValues(panelId) {
    return this.defaultValues.get(panelId) ?? EMPTY_VALUES;
  }
  getPanels(kind) {
    if (kind === "panel") return this.standardPanelsSnapshot;
    if (kind === "timeline") return this.timelinePanelsSnapshot;
    return this.panelsSnapshot;
  }
  getPanel(id) {
    return this.panels.get(id);
  }
  /** Looks up a control by path, including one its visibility rule hides. */
  getControl(panelId, path) {
    const panel = this.panels.get(panelId);
    return panel ? this.controlsByPanel.get(panel)?.get(path) : void 0;
  }
  subscribe(panelId, listener) {
    if (!this.listeners.has(panelId)) {
      this.listeners.set(panelId, /* @__PURE__ */ new Set());
    }
    this.listeners.get(panelId).add(listener);
    return () => {
      const listeners = this.listeners.get(panelId);
      listeners?.delete(listener);
      if (listeners?.size === 0 && !this.panels.has(panelId)) {
        this.listeners.delete(panelId);
      }
    };
  }
  subscribeGlobal(listener) {
    this.globalListeners.add(listener);
    return () => this.globalListeners.delete(listener);
  }
  subscribeActions(panelId, listener) {
    if (!this.actionListeners.has(panelId)) {
      this.actionListeners.set(panelId, /* @__PURE__ */ new Set());
    }
    this.actionListeners.get(panelId).add(listener);
    return () => {
      const listeners = this.actionListeners.get(panelId);
      listeners?.delete(listener);
      if (listeners?.size === 0 && !this.panels.has(panelId)) {
        this.actionListeners.delete(panelId);
      }
    };
  }
  triggerAction(panelId, path) {
    callListeners(this.actionListeners.get(panelId), path);
  }
  /**
   * Saves the current values as the next numbered version: "V2", "V3"…, or under its own
   * `prefix` ("Sequence 2" in a timeline). Older saves used "Version N"; both count toward the next V.
   */
  saveNewPreset(panelId, prefix) {
    const pattern = prefix ? new RegExp(`^${prefix} (\\d+)$`) : /^(?:V|Version )(\d+)$/;
    const names = [this.getBaseName(panelId), ...this.getPresets(panelId).map((preset) => preset.name)];
    const highest = names.reduce((max, name) => {
      const match2 = pattern.exec(name);
      return match2 ? Math.max(max, Number(match2[1])) : max;
    }, 1);
    return this.savePreset(panelId, prefix ? `${prefix} ${highest + 1}` : `V${highest + 1}`);
  }
  /** Edits made on the selected version go with the new one; the selected version keeps what it held. */
  savePreset(panelId, name) {
    const panel = this.panels.get(panelId);
    if (!panel) throw new Error(`Panel ${panelId} not found`);
    const id = `preset-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const preset = {
      id,
      name: this.uniqueVersionName(panelId, name),
      values: cloneDialValue(panel.values)
    };
    const existing = this.presets.get(panelId) ?? [];
    this.presets.set(panelId, [...existing, preset]);
    this.activePreset.set(panelId, id);
    this.commit(panelId);
    return id;
  }
  loadPreset(panelId, presetId) {
    const panel = this.panels.get(panelId);
    if (!panel) return;
    const presets = this.presets.get(panelId) ?? [];
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    this.writeEditsToVersion(panelId);
    panel.values = cloneDialValue(preset.values);
    this.activePreset.set(panelId, presetId);
    this.commit(panelId);
  }
  deletePreset(panelId, presetId) {
    const presets = this.presets.get(panelId);
    if (!presets) return;
    if (presets.find((p) => p.id === presetId)?.locked) return;
    this.presets.set(panelId, presets.filter((p) => p.id !== presetId));
    if (this.activePreset.get(panelId) === presetId) {
      this.activePreset.set(panelId, null);
      const panel = this.panels.get(panelId);
      const base = this.baseValues.get(panelId);
      if (panel && base) panel.values = cloneDialValue(base);
    }
    this.commit(panelId);
  }
  /** Rename a saved version. A null presetId renames the base version. */
  renamePreset(panelId, presetId, name) {
    const trimmed = name.trim();
    if (!trimmed || !this.snapshots.has(panelId)) return;
    if (presetId === null) {
      this.baseNames.set(panelId, this.uniqueVersionName(panelId, trimmed, null));
    } else {
      const presets = this.presets.get(panelId) ?? [];
      if (!presets.some((p) => p.id === presetId)) return;
      const unique = this.uniqueVersionName(panelId, trimmed, presetId);
      this.presets.set(panelId, presets.map((p) => p.id === presetId ? { ...p, name: unique } : p));
    }
    this.commit(panelId);
  }
  /** Where a panel's saved versions persist, if they do. */
  getPresetStorage(panelId) {
    const config = this.persistConfigs.get(panelId);
    return config?.presets ? { key: config.key, storage: config.storage } : null;
  }
  /** Display name of the base version (the values before any saved preset). */
  getBaseName(panelId) {
    return this.baseNames.get(panelId) ?? "V1";
  }
  setPresetLocked(panelId, presetId, locked) {
    const presets = this.presets.get(panelId) ?? [];
    const preset = presets.find((p) => p.id === presetId);
    if (!preset || !!preset.locked === locked) return;
    this.setPresets(panelId, presets.map((p) => p.id === presetId ? { ...p, locked } : p));
  }
  reorderPresets(panelId, presetIds) {
    const presets = this.presets.get(panelId) ?? [];
    const rank = new Map(presetIds.map((id, index) => [id, index]));
    const ordered = presets.map((preset, index) => ({ preset, rank: rank.get(preset.id) ?? presetIds.length + index })).sort((a, b) => a.rank - b.rank).map(({ preset }) => preset);
    if (ordered.every((preset, index) => preset === presets[index])) return;
    this.setPresets(panelId, ordered);
  }
  getPresets(panelId) {
    return this.presets.get(panelId) ?? [];
  }
  /** Saved gradients belong to the panel, and persist with it when it opts in. */
  saveGradient(panelId, gradient) {
    const id = `gradient-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.gradients.set(panelId, [...this.getSavedGradients(panelId), { id, gradient: cloneGradient(gradient) }]);
    this.persistPanel(panelId);
    this.notify(panelId);
    return id;
  }
  deleteGradient(panelId, gradientId) {
    const gradients = this.getSavedGradients(panelId);
    if (!gradients.some((saved) => saved.id === gradientId)) return;
    this.gradients.set(panelId, gradients.filter((saved) => saved.id !== gradientId));
    this.persistPanel(panelId);
    this.notify(panelId);
  }
  getSavedGradients(panelId) {
    return this.gradients.get(panelId) ?? [];
  }
  getActivePresetId(panelId) {
    return this.activePreset.get(panelId) ?? null;
  }
  clearActivePreset(panelId) {
    const panel = this.panels.get(panelId);
    const base = this.baseValues.get(panelId);
    this.writeEditsToVersion(panelId);
    if (panel && base) panel.values = cloneDialValue(base);
    this.activePreset.set(panelId, null);
    this.commit(panelId);
  }
  /** Whether the visible values differ from what the selected version holds. */
  hasEdits(panelId) {
    const panel = this.panels.get(panelId);
    const held2 = this.selectedVersionValues(panelId);
    return !!panel && !!held2 && !sameDialValue(panel.values, held2);
  }
  /** The values the panel's config declares, as last registered (or as marked by `markApplied`). Read-only. */
  getDefaults(panelId) {
    return this.defaultValues.get(panelId);
  }
  /** Whether the panel was declared with an `id` option, which then names its call site in source. */
  hasExplicitId(panelId) {
    return this.explicitIds.has(panelId);
  }
  /**
   * Values were written into the panel's source. They become its defaults and the
   * selected version's values, so the panel reads as clean for them and the hot
   * update that follows finds every version already reconciled (its previous
   * default is the new one). Other versions keep what they hold, to switch back
   * to and apply again.
   */
  markApplied(panelId, written) {
    const panel = this.panels.get(panelId);
    const defaults = this.defaultValues.get(panelId);
    const controls = panel && this.controlsByPanel.get(panel);
    if (!panel || !defaults || !controls) return;
    const applied = {};
    for (const [path, value] of Object.entries(written)) {
      if (path in defaults && controls.has(path)) applied[path] = cloneDialValue(value);
    }
    this.defaultValues.set(panelId, { ...defaults, ...applied });
    const activeId = this.activePreset.get(panelId);
    const presets = this.presets.get(panelId);
    if (activeId && presets?.some((preset) => preset.id === activeId)) {
      this.presets.set(panelId, presets.map((preset) => preset.id === activeId ? { ...preset, values: { ...preset.values, ...cloneDialValue(applied) } } : preset));
    } else if (!activeId) {
      const base = this.baseValues.get(panelId);
      if (base) this.baseValues.set(panelId, { ...base, ...cloneDialValue(applied) });
    }
    this.commit(panelId);
  }
  /** Make the current edits part of the selected version. Leaving a version does this too. */
  keepEdits(panelId) {
    if (this.writeEditsToVersion(panelId)) this.commit(panelId);
  }
  /** `modifier` is whatever is held; only a shortcut declaring exactly it matches. */
  /** Saved curves and springs, shared by every transition control. */
  getTransitionPresets() {
    return this.transitionPresets;
  }
  /** The built-in curves (Easing) or springs (Time and Physics) for a mode, each with a short description of how it moves. */
  getDefaultTransitionPresets(mode) {
    return defaultTransitionPresets(mode);
  }
  /** Saves a transition for its mode as "Custom N" and returns the new preset's id. */
  saveTransitionPreset(value, mode) {
    const presets = this.getTransitionPresets();
    const id = `transition-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    this.setTransitionPresets([...presets, { id, name: nextTransitionPresetName(presets, mode), mode, value: copyTransitionValue(value) }]);
    return id;
  }
  deleteTransitionPreset(id) {
    this.setTransitionPresets(this.getTransitionPresets().filter((preset) => preset.id !== id));
  }
  copyTransition(value, mode) {
    this.copiedTransition = { value: copyTransitionValue(value), mode };
    this.notifyTransitions();
  }
  /** A copy of the copied transition, so applying it never changes what was copied. */
  getCopiedTransition() {
    return this.copiedTransition && { value: copyTransitionValue(this.copiedTransition.value), mode: this.copiedTransition.mode };
  }
  clearCopiedTransition() {
    if (!this.copiedTransition) return;
    this.copiedTransition = null;
    this.notifyTransitions();
  }
  /** Notifies when saved transitions or the copied transition change. */
  subscribeTransitions(listener) {
    this.transitionListeners.add(listener);
    return () => this.transitionListeners.delete(listener);
  }
  resolveShortcutTarget(key, modifier) {
    for (const panel of this.panels.values()) {
      for (const [path, shortcut] of Object.entries(panel.shortcuts)) {
        if (!shortcut.key) continue;
        if (shortcut.key.toLowerCase() !== key.toLowerCase()) continue;
        const scMod = shortcut.modifier ?? void 0;
        if (scMod !== modifier) continue;
        const control = this.controlsByPanel.get(panel)?.get(path);
        if (control && this.isShown(panel, path)) {
          return { panelId: panel.id, path, control };
        }
      }
    }
    return null;
  }
  resolveScrollOnlyTargets() {
    const results = [];
    for (const panel of this.panels.values()) {
      for (const [path, shortcut] of Object.entries(panel.shortcuts)) {
        if ((shortcut.interaction ?? "scroll") !== "scroll-only") continue;
        const control = this.controlsByPanel.get(panel)?.get(path);
        if (control && this.isShown(panel, path)) {
          results.push({ panelId: panel.id, path, control, shortcut });
        }
      }
    }
    return results;
  }
  /** What the selected version holds. Edits stay in `panel.values` until the version is left,
   * so saving them as a new version leaves this one as it was. */
  selectedVersionValues(panelId) {
    const activeId = this.activePreset.get(panelId);
    return activeId ? this.presets.get(panelId)?.find((preset) => preset.id === activeId)?.values : this.baseValues.get(panelId);
  }
  writeEditsToVersion(panelId) {
    const panel = this.panels.get(panelId);
    const held2 = this.selectedVersionValues(panelId);
    if (!panel || !held2 || sameDialValue(panel.values, held2)) return false;
    const activeId = this.activePreset.get(panelId);
    if (activeId && this.presets.get(panelId)?.find((preset) => preset.id === activeId)?.locked) return false;
    Object.assign(held2, cloneDialValue(panel.values));
    return true;
  }
  /** Publish a change: every mutation of panel, preset, or version state ends here,
   * because subscribers learn about all of them from a new snapshot object. */
  commit(panelId) {
    const panel = this.panels.get(panelId);
    if (panel) {
      this.snapshots.set(panelId, { ...panel.values });
      this.updateVisibility(panel);
    }
    this.persistPanel(panelId);
    this.notify(panelId);
  }
  uniqueVersionName(panelId, name, renaming) {
    const taken = new Set(this.getPresets(panelId).filter((preset) => preset.id !== renaming).map((preset) => preset.name));
    if (renaming !== null) taken.add(this.getBaseName(panelId));
    if (!taken.has(name)) return name;
    let suffix = 2;
    while (taken.has(`${name} ${suffix}`)) suffix++;
    return `${name} ${suffix}`;
  }
  warnShortcutConflicts(id, shortcuts) {
    for (const [path, shortcut] of Object.entries(shortcuts ?? {})) {
      if (!shortcut.key) continue;
      for (const panel of this.panels.values()) {
        for (const [otherPath, other] of Object.entries(panel.shortcuts)) {
          if (panel.id === id && otherPath === path) continue;
          if (other.key?.toLowerCase() === shortcut.key.toLowerCase() && other.modifier === shortcut.modifier) {
            warnOnce(`Shortcut "${shortcut.key}" is used by both "${otherPath}" and "${path}"; the first registered wins.`);
          }
        }
      }
    }
  }
  /** Reports whether the panel moved to a different storage slot. Leaving `persist`
   * out of the options keeps the current setting; passing it as undefined or false
   * removes it, which is how a host drops the option. */
  configurePanelRetention(id, name, options) {
    const previous = this.persistConfigs.get(id);
    if (options.retainOnUnmount) this.retainedPanels.add(id);
    if (options.retainOnUnmount) this.explicitIds.add(id);
    else this.explicitIds.delete(id);
    const persistConfig = this.normalizePersistConfig(id, name, options);
    if (persistConfig) {
      this.persistConfigs.set(id, persistConfig);
      this.retainedPanels.add(id);
      this.listenToOtherTabs();
      if (persistConfig.presets) this.loadTransitionPresets(persistConfig.storage);
    } else if ("persist" in options) {
      this.persistConfigs.delete(id);
    }
    if (options.retainOnUnmount === false && !this.persistConfigs.has(id)) this.retainedPanels.delete(id);
    return Boolean(previous && persistConfig && (previous.key !== persistConfig.key || previous.storage !== persistConfig.storage));
  }
  /** `previousDefaults` are the defaults `previousValues` were reconciled against; without
   * them (a first registration, or data saved before they were stored) every value that
   * fits is kept. */
  reconcileValues(defaultValues, previousValues, controlsByPath2, previousDefaults) {
    const nextValues = {};
    for (const [path, defaultValue] of Object.entries(defaultValues)) {
      nextValues[path] = cloneDialValue(this.normalizePreservedValue(
        previousValues[path],
        defaultValue,
        controlsByPath2.get(path),
        previousDefaults?.[path]
      ));
    }
    return nextValues;
  }
  setPresets(panelId, presets) {
    this.presets.set(panelId, presets);
    const panel = this.panels.get(panelId);
    if (panel) {
      this.snapshots.set(panelId, { ...panel.values });
    }
    this.persistPanel(panelId);
    this.notify(panelId);
  }
  reconcilePresets(presets, defaultValues, controlsByPath2, previousDefaults) {
    return presets.map((preset) => ({
      ...preset,
      values: this.reconcileValues(defaultValues, preset.values, controlsByPath2, previousDefaults)
    }));
  }
  normalizePersistConfig(id, name, options) {
    const { persist } = options;
    if (!persist) return null;
    const settings = typeof persist === "object" ? persist : {};
    let key = settings.key;
    let legacyKey;
    if (!key) {
      if (options.retainOnUnmount === false) {
        warnOnce(`Panel "${name}" uses persist without an id, so it saves under its name. Pass a stable id to keep two "${name}" panels apart.`);
        key = `dialkit:${name}`;
        if (options.legacyId) legacyKey = `dialkit:${options.legacyId}`;
      } else {
        key = `dialkit:${id}`;
      }
    }
    return {
      key,
      storage: settings.storage ?? "localStorage",
      presets: settings.presets ?? true,
      legacyKey
    };
  }
  loadPersistedPanel(id) {
    const config = this.persistConfigs.get(id);
    if (!config) return null;
    const storage = this.getStorage(config.storage);
    if (!storage) return null;
    try {
      const raw = storage.getItem(config.key) ?? this.moveLegacyData(storage, config);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!isRecord2(parsed)) return null;
      if (parsed.version !== 1) {
        if (typeof parsed.version === "number" && parsed.version > 1) {
          this.frozenStorageKeys.add(config.key);
          warnOnce(`"${config.key}" was saved by a newer DialKit, so it is being left alone and changes stay in memory.`);
        }
        return null;
      }
      const values = isRecord2(parsed.values) ? parsed.values : void 0;
      const presets = config.presets && Array.isArray(parsed.presets) ? parsed.presets.filter((preset) => isRecord2(preset) && typeof preset.id === "string" && typeof preset.name === "string" && isRecord2(preset.values)) : [];
      const gradients = Array.isArray(parsed.gradients) ? parsed.gradients.filter((saved) => isRecord2(saved) && typeof saved.id === "string" && isRecord2(saved.gradient)).map((saved) => ({ id: saved.id, gradient: normalizeGradient(saved.gradient) })) : void 0;
      return {
        version: 1,
        values,
        baseValues: config.presets && isRecord2(parsed.baseValues) ? parsed.baseValues : values,
        presets,
        activePresetId: presets.some((preset) => preset.id === parsed.activePresetId) ? parsed.activePresetId : null,
        baseName: config.presets && typeof parsed.baseName === "string" ? parsed.baseName : void 0,
        defaults: isRecord2(parsed.defaults) ? parsed.defaults : void 0,
        gradients
      };
    } catch {
      return null;
    }
  }
  /** Moves what 2.1 saved under a generated id to the panel's key, so it loads once and can't come back stale later. */
  moveLegacyData(storage, config) {
    const legacyKey = config.legacyKey;
    const raw = legacyKey ? storage.getItem(legacyKey) : null;
    if (!legacyKey || !raw) return null;
    try {
      storage.setItem(config.key, raw);
      const thumbnails = storage.getItem(`${legacyKey}:thumbnails`);
      if (thumbnails) storage.setItem(`${config.key}:thumbnails`, thumbnails);
      storage.removeItem(legacyKey);
      storage.removeItem(`${legacyKey}:thumbnails`);
    } catch {
    }
    return raw;
  }
  persistPanel(id) {
    const config = this.persistConfigs.get(id);
    if (!config || this.frozenStorageKeys.has(config.key)) return;
    const storage = this.getStorage(config.storage);
    if (!storage) return;
    const values = this.snapshots.get(id) ?? this.panels.get(id)?.values;
    if (!values) return;
    const state = { version: 1, values, defaults: this.defaultValues.get(id) };
    if (config.presets) {
      state.baseValues = this.baseValues.get(id) ?? values;
      state.presets = this.presets.get(id) ?? [];
      state.activePresetId = this.activePreset.get(id) ?? null;
      const baseName = this.baseNames.get(id);
      if (baseName) state.baseName = baseName;
    }
    const gradients = this.gradients.get(id);
    if (gradients?.length) state.gradients = gradients;
    const text = JSON.stringify(state);
    try {
      storage.setItem(config.key, text);
    } catch {
      try {
        storage.removeItem(`${config.key}:thumbnails`);
        storage.setItem(config.key, text);
      } catch {
        warnOnce(`Couldn't save "${config.key}" to ${config.storage}, so recent changes only exist in memory.`);
      }
    }
  }
  listenToOtherTabs() {
    if (this.listeningToOtherTabs) return;
    const target = globalThis;
    if (typeof target.window?.addEventListener !== "function") return;
    this.listeningToOtherTabs = true;
    target.window.addEventListener("storage", this.handleStorageEvent);
  }
  adoptPersisted(id, persisted) {
    const panel = this.panels.get(id);
    const defaults = this.defaultValues.get(id);
    const controls = panel && this.controlsByPanel.get(panel);
    if (!panel || !defaults || !controls) {
      this.snapshots.delete(id);
      this.baseValues.delete(id);
      this.presets.delete(id);
      this.activePreset.delete(id);
      this.baseNames.delete(id);
      return;
    }
    panel.values = this.reconcileValues(defaults, persisted.values ?? {}, controls, persisted.defaults);
    this.baseValues.set(id, this.reconcileValues(defaults, persisted.baseValues ?? {}, controls, persisted.defaults));
    this.presets.set(id, this.reconcilePresets(persisted.presets ?? [], defaults, controls, persisted.defaults));
    this.activePreset.set(id, persisted.activePresetId ?? null);
    if (persisted.baseName) this.baseNames.set(id, persisted.baseName);
    this.snapshots.set(id, { ...panel.values });
    this.notify(id);
  }
  getStorage(kind) {
    if (typeof globalThis === "undefined" || !("window" in globalThis)) {
      return null;
    }
    try {
      return kind === "sessionStorage" ? globalThis.window?.sessionStorage ?? null : globalThis.window?.localStorage ?? null;
    } catch {
      return null;
    }
  }
  setTransitionPresets(presets) {
    this.transitionPresets = presets;
    this.transitionStorageKinds().forEach((kind) => this.persistTransitionPresets(kind));
    this.notifyTransitions();
  }
  /** Saved transitions follow panel persistence: they are stored wherever a panel persists its presets. */
  transitionStorageKinds() {
    const kinds = /* @__PURE__ */ new Set();
    this.persistConfigs.forEach((config) => {
      if (config.presets) kinds.add(config.storage);
    });
    return kinds;
  }
  /** Merges the transitions saved in a storage the first time a persisted panel uses it. */
  loadTransitionPresets(kind) {
    if (this.transitionStorageLoaded.has(kind)) return;
    const storage = this.getStorage(kind);
    if (!storage) return;
    this.transitionStorageLoaded.add(kind);
    let stored = [];
    try {
      const parsed = JSON.parse(storage.getItem(TRANSITION_PRESETS_KEY) ?? "null");
      if (isRecord2(parsed) && parsed.version === 1 && Array.isArray(parsed.presets)) {
        stored = parsed.presets.filter(isStoredTransitionPreset);
      }
    } catch {
    }
    const known = new Set(this.transitionPresets.map((preset) => preset.id));
    const added = [];
    let renamed = false;
    stored.forEach((preset) => {
      if (known.has(preset.id)) return;
      known.add(preset.id);
      const presets = [...added, ...this.transitionPresets];
      const taken = presets.some((other) => other.mode === preset.mode && other.name === preset.name);
      added.push(taken ? { ...preset, name: nextTransitionPresetName(presets, preset.mode) } : preset);
      renamed || (renamed = taken);
    });
    if (added.length) {
      this.transitionPresets = [...added, ...this.transitionPresets];
      this.notifyTransitions();
    }
    if (renamed || added.length < this.transitionPresets.length) this.persistTransitionPresets(kind);
  }
  persistTransitionPresets(kind) {
    try {
      this.getStorage(kind)?.setItem(TRANSITION_PRESETS_KEY, JSON.stringify({ version: 1, presets: this.transitionPresets }));
    } catch {
    }
  }
  notifyTransitions() {
    this.transitionListeners.forEach((fn) => fn());
  }
  /** Keeps the full tree aside and shows the controls whose rules hold. */
  setVisibleControls(panel, controls) {
    this.allControls.set(panel, controls);
    panel.controls = filterVisibleControls(controls, panel.values);
  }
  /** Re-applies visibility rules after a write. `getPanels()` snapshots are cached, so a changed tree refreshes them too. */
  updateVisibility(panel) {
    const all = this.allControls.get(panel);
    if (!all) return;
    const controls = filterVisibleControls(all, panel.values);
    if (sameControlPaths(controls, panel.controls)) return;
    panel.controls = controls;
    this.notifyGlobal();
  }
  /** Hidden controls ignore shortcuts. */
  isShown(panel, path) {
    return !this.allControls.has(panel) || hasControlPath(panel.controls, path);
  }
  notify(panelId) {
    callListeners(this.listeners.get(panelId));
  }
  notifyGlobal() {
    const order = (panel) => this.panelOrder.get(panel.id) ?? Infinity;
    this.panelsSnapshot = Array.from(this.panels.values()).sort((a, b) => order(a) - order(b));
    this.standardPanelsSnapshot = this.panelsSnapshot.filter((panel) => panel.kind !== "timeline");
    this.timelinePanelsSnapshot = this.panelsSnapshot.filter((panel) => panel.kind === "timeline");
    callListeners(this.globalListeners);
  }
  /** Compile controls, defaults, and the lookup index in one walk. */
  parseConfig(panelId, config, shortcuts) {
    const defaultValues = {};
    const controlsByPath2 = /* @__PURE__ */ new Map();
    const rules = [];
    const visit = (config2, prefix) => {
      const controls2 = [];
      const hints = config2._hints;
      for (const [key, rawValue] of Object.entries(config2)) {
        if (isFolderMetaKey(key)) continue;
        const value = unwrapVisibility(rawValue);
        if (key.includes(".")) {
          warnOnce(`Key "${key}" contains ".", which also separates nested paths, so it can collide with a nested key.`);
        }
        const path = prefix ? `${prefix}.${key}` : key;
        const label = formatLabel(key);
        const shortcut = shortcuts?.[path];
        let control;
        if (isSliderTuple(value) || typeof value === "number") {
          const { min, max, step } = sliderRange(value, (problem) => warnOnce(`Slider "${path}" ${problem}.`));
          control = { type: "slider", path, label, min, max, step, unit: Array.isArray(value) ? value[4] : void 0, shortcut };
        } else if (Array.isArray(value)) {
          warnOnce(`"${path}" is an array but not a [default, min, max, step?, unit?] tuple, so it was skipped.`);
          continue;
        } else if (typeof value === "boolean") {
          control = { type: "toggle", path, label, shortcut };
        } else if (isSpringConfigValue(value) || isEasingConfigValue(value)) {
          control = { type: "transition", path, label, reset: true };
        } else if (isActionConfigValue(value)) {
          control = { type: "action", path, label: value.label || label };
        } else if (isSelectConfigValue(value)) {
          control = { type: "select", path, label, options: value.options, display: value.display, hideLabel: value.hideLabel };
        } else if (isColorConfigValue(value)) {
          control = { type: "color", path, label };
        } else if (isImageConfigValue(value)) {
          control = { type: "image", path, label, options: value.options };
        } else if (isTextConfigValue(value)) {
          control = { type: "text", path, label, placeholder: value.placeholder };
        } else if (isPadConfigValue(value)) {
          control = { type: "pad", path, label, pad: value };
        } else if (isAnchorConfigValue(value)) {
          control = { type: "anchor", path, label, anchor: value };
        } else if (isBackgroundConfigValue(value)) {
          control = { type: "background", path, label, background: value, reset: true };
        } else if (typeof value === "string") {
          if (parseColor(value) && value !== "transparent") {
            control = { type: "color", path, label };
          } else {
            control = { type: "text", path, label };
          }
        } else if (typeof value === "object" && value !== null) {
          const folderConfig = value;
          const defaultOpen = "_collapsed" in folderConfig ? !folderConfig._collapsed : true;
          const children = visit(folderConfig, path);
          control = {
            type: "folder",
            path,
            label,
            defaultOpen,
            reset: folderConfig._reset === true,
            children
          };
          if (folderConfig._fields === true) {
            if (canShowFields(children)) {
              control.fields = true;
            } else {
              console.warn(`[dialkit] "${path}" sets _fields but needs two to four numbers and at most one boolean; showing it as a folder.`);
            }
          }
        }
        if (!control) continue;
        const fields = CONTROL_FIELDS[control.type];
        if (fields && typeof value === "object" && value !== null) {
          const ignored = Object.keys(value).filter((field2) => field2 !== "type" && !fields.includes(field2));
          if (ignored.length) {
            warnOnce(`"${path}" has type "${control.type}", so it is a control and ${ignored.join(", ")} ignored. Rename its "type" key if it should be a folder.`);
          }
        }
        if (isVisibilityWrapper(rawValue)) {
          control.visibleWhen = rawValue.visibleWhen;
          rules.push([path, rawValue.visibleWhen]);
        }
        const hint2 = hints?.[key];
        if (typeof hint2 === "string" && hint2) control.hint = hint2;
        controls2.push(control);
        controlsByPath2.set(path, control);
        if (control.type === "folder") continue;
        defaultValues[path] = cloneDialValue(configDefaultValue(value));
      }
      return controls2;
    };
    const controls = visit(config, "");
    const resetKeys = /* @__PURE__ */ new Map();
    for (const control of controlsByPath2.values()) {
      if (!control.reset) continue;
      const prefix = `${control.path}.`;
      resetKeys.set(control.path, Object.keys(defaultValues).filter((key) => key === control.path || key.startsWith(prefix)));
    }
    for (const [path, rule] of rules) {
      if (!(rule.field in defaultValues)) {
        console.warn(`[dialkit] "${path}" in panel "${panelId}" depends on "${rule.field}", which is not a control in that panel.`);
      }
    }
    return { controls, defaultValues, controlsByPath: controlsByPath2, resetKeys, conditional: rules.length > 0 };
  }
  normalizePreservedValue(existingValue, defaultValue, control, previousDefault) {
    if (existingValue === void 0 || !control || sameDialValue(existingValue, defaultValue) || previousDefault !== void 0 && sameDialValue(existingValue, previousDefault)) {
      return defaultValue;
    }
    return coerceControlValue(existingValue, control, defaultValue) ?? defaultValue;
  }
};
function sameDeclaration(released, controls) {
  if (!released) return false;
  const paths = [...controls].filter(([, control]) => control.type !== "folder").map(([path]) => path);
  const shared = paths.filter((path) => released.has(path));
  if (!shared.length || shared.some((path) => released.get(path) !== controls.get(path)?.type)) return false;
  return shared.length === paths.length || shared.length === released.size;
}
function configSignature(config) {
  try {
    return JSON.stringify(config);
  } catch {
    return "";
  }
}
function isVisible(rule, values) {
  if (!rule) return true;
  const value = values[rule.field];
  const matches = (targets) => (Array.isArray(targets) ? targets : [targets]).some((target) => target === value);
  return rule.is !== void 0 ? matches(rule.is) : !matches(rule.not);
}
function filterVisibleControls(controls, values) {
  const visible = [];
  for (const control of controls) {
    if (!isVisible(control.visibleWhen, values)) continue;
    const children = control.type === "folder" ? control.children ?? [] : [];
    if (children.length === 0) {
      visible.push(control);
      continue;
    }
    const shown = filterVisibleControls(children, values);
    if (shown.length === 0) continue;
    const unchanged = shown.length === children.length && shown.every((child, index) => child === children[index]);
    visible.push(unchanged ? control : { ...control, children: shown });
  }
  return visible;
}
function hasControlPath(controls, path) {
  return controls.some((control) => control.path === path || hasControlPath(control.children ?? [], path));
}
function sameControlPaths(a, b) {
  return a.length === b.length && a.every((control, index) => control.path === b[index].path && sameControlPaths(control.children ?? [], b[index].children ?? []));
}
var DialStore = /* @__PURE__ */ pageSingleton("DialStore", () => new DialStoreClass());

// src/lit/DialKitController.ts
var nextId = 0;
var DialKitController = class {
  constructor(host, name, config, options = {}) {
    this.host = host;
    this.connected = false;
    this.stop = [];
    this.id = options.id ?? `lit-${++nextId}`;
    this.name = name;
    this.config = config;
    this.options = options;
    host.addController(this);
  }
  // `persist` is always an explicit key, so removing the option removes persistence.
  registration() {
    return { retainOnUnmount: this.options.id !== void 0, persist: this.options.persist, defaultCollapsed: this.options.defaultCollapsed };
  }
  hostConnected() {
    if (this.connected) return;
    DialStore.registerPanel(this.id, this.name, this.config, this.options.shortcuts, this.registration());
    this.connected = true;
    this.stop = [
      DialStore.subscribe(this.id, () => this.host.requestUpdate()),
      DialStore.subscribeActions(this.id, (action) => this.options.onAction?.(action))
    ];
    this.host.requestUpdate();
  }
  hostDisconnected() {
    if (!this.connected) return;
    this.connected = false;
    this.stop.forEach((stop2) => stop2());
    this.stop = [];
    DialStore.unregisterPanel(this.id);
  }
  /** Resolved values, cached until the store publishes a new snapshot. */
  get values() {
    const flat = DialStore.getValues(this.id);
    if (!this.cache || flat !== this.cacheKey) {
      this.cacheKey = flat;
      this.cache = resolveDialValues(this.config, flat);
    }
    return this.cache;
  }
  getValues() {
    return this.values;
  }
  setValue(path, value) {
    DialStore.updateValue(this.id, path, value);
  }
  setValues(values) {
    DialStore.updateValues(this.id, flattenDialValueUpdates(this.config, values));
  }
  resetValues() {
    DialStore.resetValues(this.id);
  }
  setOpen(open) {
    DialStore.setPanelOpen(this.id, open);
  }
  getOpen() {
    return DialStore.getPanelOpen(this.id);
  }
  /** Reconcile new definitions while keeping compatible edits. A key set to undefined clears that option. */
  updateConfig(config, options = {}) {
    const { name, ...rest } = options;
    this.name = name ?? this.name;
    this.config = config;
    this.options = { ...this.options, ...rest };
    this.cache = void 0;
    if (this.connected) DialStore.updatePanel(this.id, this.name, this.config, this.options.shortcuts, this.registration());
    this.host.requestUpdate();
  }
};
function createDialKit(host, name, config, options) {
  return new DialKitController(host, name, config, options);
}
var createDialKitController = createDialKit;

// src/store/TimelineStore.ts
function loopSpan(duration, loopStart) {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(loopStart)) loopStart = 0;
  const start = Math.min(Math.max(0, loopStart), duration);
  return duration - start > 0 ? duration - start : duration;
}
function foldLoopTime(time, duration, loopStart = 0) {
  if (!Number.isFinite(time) || !Number.isFinite(duration) || duration <= 0) {
    return { time: 0, wraps: 0 };
  }
  if (time < duration) return { time, wraps: 0 };
  const span = loopSpan(duration, loopStart);
  const base = duration - span;
  const over = time - base;
  return { time: base + over % span, wraps: Math.floor(over / span) };
}
var TIMELINE_CLIP_COLORS = [
  "#E8E8E8"
  // neutral white — slightly off-white so the pure-white selection ring still reads
];
var EMPTY_TRANSPORT = Object.freeze({ time: 0, playing: false, duration: 0, wraps: 0 });
var TimelineStoreClass = class {
  constructor() {
    this.timelines = /* @__PURE__ */ new Map();
    this.transports = /* @__PURE__ */ new Map();
    this.scrubs = /* @__PURE__ */ new Map();
    this.listeners = /* @__PURE__ */ new Map();
    this.globalListeners = /* @__PURE__ */ new Set();
    this.registrationCounts = /* @__PURE__ */ new Map();
    this.listCache = null;
    /** Loop toggled in the dock, kept across updates until the authored
     * option turns looping on or off. */
    this.loopToggles = /* @__PURE__ */ new Map();
    this.rafId = null;
    this.lastTick = 0;
    this.tick = (now) => {
      this.rafId = null;
      const dt = Math.max(0, (now - this.lastTick) / 1e3);
      this.lastTick = now;
      for (const [id, transport] of this.transports) {
        if (!transport.playing) continue;
        const meta = this.timelines.get(id);
        const duration = meta?.duration ?? transport.duration;
        if (!Number.isFinite(duration) || duration <= 0) {
          this.transports.set(id, { time: 0, playing: false, duration: 0, wraps: 0 });
          this.notify(id);
          continue;
        }
        let time = transport.time + dt;
        let playing = true;
        let wraps = transport.wraps;
        if (time >= duration) {
          if (meta?.loop) {
            const folded = foldLoopTime(time, duration, meta.loopStart);
            time = folded.time;
            wraps += folded.wraps;
          } else {
            time = duration;
            playing = false;
          }
        }
        this.transports.set(id, { time, playing, duration, wraps });
        this.notify(id);
      }
      for (const transport of this.transports.values()) {
        if (transport.playing) {
          this.rafId ?? (this.rafId = window.requestAnimationFrame(this.tick));
          break;
        }
      }
    };
  }
  register(meta, options) {
    const existing = this.timelines.get(meta.id);
    if (existing && existing.name !== meta.name) {
      console.warn(
        `[dialkit] Timeline id "${meta.id}" is already registered by "${existing.name}"; "${meta.name}" will share and overwrite that transport.`
      );
    }
    this.registrationCounts.set(meta.id, (this.registrationCounts.get(meta.id) ?? 0) + 1);
    this.applyMeta(meta, options.autoplay);
  }
  update(meta) {
    if (!this.timelines.has(meta.id)) return;
    this.applyMeta(meta, false);
  }
  unregister(id) {
    const nextCount = (this.registrationCounts.get(id) ?? 1) - 1;
    if (nextCount > 0) {
      this.registrationCounts.set(id, nextCount);
      return;
    }
    this.registrationCounts.delete(id);
    this.timelines.delete(id);
    this.loopToggles.delete(id);
    this.transports.delete(id);
    this.scrubs.delete(id);
    if (this.listeners.get(id)?.size === 0) this.listeners.delete(id);
    this.listCache = null;
    this.notifyGlobal();
  }
  play(id) {
    const transport = this.transports.get(id);
    if (!transport || transport.duration <= 0 || transport.playing) return;
    const scrub = this.scrubs.get(id);
    if (scrub) {
      scrub.resume = true;
      return;
    }
    const restart = transport.time >= transport.duration;
    this.transports.set(id, {
      ...transport,
      time: restart ? 0 : transport.time,
      wraps: restart ? 0 : transport.wraps,
      playing: true
    });
    this.notify(id);
    this.ensureLoop();
  }
  pause(id) {
    const scrub = this.scrubs.get(id);
    if (scrub) scrub.resume = false;
    const transport = this.transports.get(id);
    if (!transport || !transport.playing) return;
    this.transports.set(id, { ...transport, playing: false });
    this.notify(id);
  }
  replay(id) {
    const transport = this.transports.get(id);
    if (!transport || transport.duration <= 0) return;
    const scrub = this.scrubs.get(id);
    if (scrub) scrub.resume = true;
    this.transports.set(id, { ...transport, time: 0, wraps: 0, playing: !scrub });
    this.notify(id);
    if (!scrub) this.ensureLoop();
  }
  /**
   * A scrub owns the playhead until the returned function runs: playback stops,
   * and a host's play/pause/replay during it decide what happens afterwards
   * instead of fighting the gesture. Safe to call the returned function twice.
   */
  beginScrub(id) {
    let scrub = this.scrubs.get(id);
    if (!scrub) {
      const transport = this.transports.get(id);
      scrub = { holds: 0, resume: Boolean(transport?.playing) };
      if (transport?.playing) {
        this.transports.set(id, { ...transport, playing: false });
        this.notify(id);
      }
      this.scrubs.set(id, scrub);
    }
    const held2 = scrub;
    held2.holds++;
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      if (--held2.holds > 0 || this.scrubs.get(id) !== held2) return;
      this.scrubs.delete(id);
      if (held2.resume) this.play(id);
    };
  }
  /** Turns looping on or off. A `{ from }` loop keeps its start, so turning
   * it back on wraps to the same time. */
  setLoop(id, loop) {
    const meta = this.timelines.get(id);
    if (!meta || meta.loop === loop) return;
    const authored = this.loopToggles.get(id)?.authored ?? meta.loop;
    if (loop === authored) this.loopToggles.delete(id);
    else this.loopToggles.set(id, { authored, loop });
    this.timelines.set(id, { ...meta, loop });
    this.listCache = null;
    this.notify(id);
    this.notifyGlobal();
  }
  seek(id, time) {
    const transport = this.transports.get(id);
    if (!transport || !Number.isFinite(time)) return;
    const clamped = Math.min(transport.duration, Math.max(0, time));
    this.transports.set(id, { ...transport, time: clamped, wraps: 0 });
    this.notify(id);
  }
  getTransport(id) {
    return this.transports.get(id) ?? EMPTY_TRANSPORT;
  }
  getTimeline(id) {
    return this.timelines.get(id);
  }
  getTimelines() {
    if (!this.listCache) {
      this.listCache = Array.from(this.timelines.values());
    }
    return this.listCache;
  }
  subscribe(id, listener) {
    if (!this.listeners.has(id)) {
      this.listeners.set(id, /* @__PURE__ */ new Set());
    }
    this.listeners.get(id).add(listener);
    return () => {
      const listeners = this.listeners.get(id);
      listeners?.delete(listener);
      if (listeners?.size === 0 && !this.timelines.has(id)) {
        this.listeners.delete(id);
      }
    };
  }
  subscribeGlobal(listener) {
    this.globalListeners.add(listener);
    return () => {
      this.globalListeners.delete(listener);
    };
  }
  applyMeta(meta, autoplay) {
    const duration = Number.isFinite(meta.duration) ? Math.max(0, meta.duration) : 0;
    const loopStart = Number.isFinite(meta.loopStart) ? Math.min(duration, Math.max(0, meta.loopStart)) : 0;
    const toggle = this.loopToggles.get(meta.id);
    if (toggle && toggle.authored !== meta.loop) this.loopToggles.delete(meta.id);
    const loop = this.loopToggles.get(meta.id)?.loop ?? meta.loop;
    const safeMeta = { ...meta, duration, loop, loopStart };
    const previous = this.timelines.get(meta.id);
    const existing = this.transports.get(meta.id);
    if (previous && existing && previous.name === meta.name && previous.duration === duration && previous.loop === loop && previous.loopStart === loopStart && previous.track === meta.track && previous.clips === meta.clips) {
      return;
    }
    this.timelines.set(meta.id, safeMeta);
    if (existing) {
      const previousSpan = previous ? loopSpan(previous.duration, previous.loopStart) : 0;
      const span = loopSpan(duration, loopStart);
      this.transports.set(meta.id, {
        time: Math.min(existing.time, duration),
        playing: duration > 0 && existing.playing,
        duration,
        wraps: span > 0 && previousSpan > 0 ? existing.wraps * previousSpan / span : existing.wraps
      });
    } else {
      const playing = duration > 0 && autoplay;
      this.transports.set(meta.id, { time: 0, playing, duration, wraps: 0 });
      if (playing) this.ensureLoop();
    }
    this.listCache = null;
    this.notify(meta.id);
    this.notifyGlobal();
  }
  ensureLoop() {
    if (this.rafId !== null || typeof window === "undefined") return;
    this.lastTick = performance.now();
    this.rafId = window.requestAnimationFrame(this.tick);
  }
  notify(id) {
    callListeners(this.listeners.get(id));
  }
  notifyGlobal() {
    callListeners(this.globalListeners);
  }
};
var TimelineStore = /* @__PURE__ */ pageSingleton("TimelineStore", () => new TimelineStoreClass());

// src/pointer-gesture.ts
function startPointerGesture(event, handle, handlers) {
  if (event.button !== 0) return null;
  const { pointerId } = event;
  try {
    handle?.setPointerCapture(pointerId);
  } catch {
  }
  let finished = false;
  const finish = (cancelled, last) => {
    if (finished) return;
    finished = true;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
    window.removeEventListener("keydown", onKey, true);
    try {
      if (handle?.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    } catch {
    }
    handlers.end?.(cancelled, last);
  };
  const onMove = (next) => {
    if (next.pointerId !== pointerId) return;
    next.preventDefault();
    handlers.move?.(next);
  };
  const onEnd = (next) => {
    if (next.pointerId === pointerId) finish(next.type === "pointercancel", next);
  };
  const onKey = (next) => {
    if (next.key !== "Escape") return;
    next.preventDefault();
    next.stopPropagation();
    finish(true);
  };
  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", onEnd);
  window.addEventListener("keydown", onKey, true);
  return (cancelled = true) => finish(cancelled);
}

// src/transition-math.ts
var DEFAULT_CLIP_BOUNCE = 0.2;
function round22(value) {
  return Math.round(value * 100) / 100;
}
function clamp2(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function isTransitionConfig(value) {
  return isSpringConfigValue(value) || isEasingConfigValue(value);
}
function springParams(spring) {
  if (isPhysicsSpring(spring)) {
    return {
      stiffness: spring.stiffness ?? SPRING_DEFAULTS.stiffness,
      damping: spring.damping ?? SPRING_DEFAULTS.damping,
      mass: spring.mass ?? SPRING_DEFAULTS.mass
    };
  }
  const visualDuration = Math.max(0.05, spring.visualDuration ?? SPRING_DEFAULTS.visualDuration);
  const bounce = spring.bounce ?? SPRING_DEFAULTS.bounce;
  const root = 2 * Math.PI / (visualDuration * 1.2);
  const stiffness = root * root;
  const damping = 2 * Math.min(1, Math.max(0.05, 1 - bounce)) * Math.sqrt(stiffness);
  return { stiffness, damping, mass: 1 };
}
function springProgress(t, { stiffness, damping, mass }) {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 0.9999) {
    const wd2 = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd2 * t) + zeta * w0 / wd2 * Math.sin(wd2 * t));
  }
  if (zeta < 1.0001) {
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }
  const wd = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + wd;
  const r2 = -zeta * w0 - wd;
  return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
}
function springSettleDuration(params) {
  const w0 = Math.sqrt(params.stiffness / params.mass);
  const zeta = params.damping / (2 * Math.sqrt(params.stiffness * params.mass));
  const decay = zeta >= 1 ? zeta * w0 - w0 * Math.sqrt(Math.max(0, zeta * zeta - 1)) : zeta * w0;
  const duration = Math.log(200) / Math.max(decay, 1e-6);
  return round22(clamp2(duration, 0.05, 10));
}
function springRestDuration(params, distance) {
  const size = Math.abs(distance);
  if (size === 0) return 0;
  const granular = size < 5;
  const restDelta = (granular ? 5e-3 : 0.5) / size;
  const restSpeed = (granular ? 0.01 : 2) / size;
  const bounces = params.damping < 2 * Math.sqrt(params.stiffness * params.mass);
  for (let t = 1e-3; t < 10; t += 1e-3) {
    const position = springProgress(t, params);
    if (Math.abs(1 - position) > restDelta) continue;
    if (!bounces || Math.abs(position - springProgress(t - 5e-3, params)) / 5e-3 <= restSpeed) return Math.round(t * 1e3) / 1e3;
  }
  return 10;
}
function cubicBezierProgress(p, [x1, y1, x2, y2]) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const sampleX = (t2) => bezierAxis(t2, x1, x2);
  const sampleY = (t2) => bezierAxis(t2, y1, y2);
  let t = p;
  for (let i = 0; i < 8; i++) {
    const x = sampleX(t) - p;
    if (Math.abs(x) < 1e-5) return sampleY(t);
    const dx = bezierAxisDerivative(t, x1, x2);
    if (Math.abs(dx) < 1e-6) break;
    t -= x / dx;
  }
  let lo = 0;
  let hi = 1;
  t = p;
  while (hi - lo > 1e-5) {
    if (sampleX(t) < p) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return sampleY(t);
}
function bezierAxis(t, a1, a2) {
  return (1 - 3 * a2 + 3 * a1) * t * t * t + (3 * a2 - 6 * a1) * t * t + 3 * a1 * t;
}
function bezierAxisDerivative(t, a1, a2) {
  return 3 * (1 - 3 * a2 + 3 * a1) * t * t + 2 * (3 * a2 - 6 * a1) * t + 3 * a1;
}
function resolveClipTransition(raw, clipDuration) {
  const safeDuration = Math.max(0.05, clipDuration);
  if (raw.type === "easing") {
    return {
      transition: { ...raw, duration: safeDuration },
      duration: safeDuration,
      isPhysics: false
    };
  }
  if (isPhysicsSpring(raw)) {
    return {
      transition: raw,
      duration: springSettleDuration(springParams(raw)),
      isPhysics: true
    };
  }
  return {
    transition: { type: "spring", bounce: raw.bounce ?? DEFAULT_CLIP_BOUNCE, visualDuration: safeDuration },
    duration: safeDuration,
    isPhysics: false
  };
}

// src/timeline-core.ts
var CLIP_VALUE_STEP = 0.01;
var TIMELINE_MIN_CLIP_DURATION = 0.05;
var DEFAULT_STEP_DURATION = 0.3;
var DEFAULT_CLIP_TRANSITION = { type: "spring", bounce: DEFAULT_CLIP_BOUNCE };
var RESERVED_KEYS = /* @__PURE__ */ new Set(["time", "playing", "duration", "play", "pause", "replay", "seek"]);
function isClipConfig(value) {
  return isPlainObject(value) && Number.isFinite(value.at);
}
function isGroupConfig(value) {
  if (!isPlainObject(value) || "at" in value) return false;
  const entries = Object.values(value);
  return entries.length > 0 && entries.some(isClipConfig);
}
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function nonNegativeFinite(value, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback;
}
function animatedDuration(value, fallback = DEFAULT_STEP_DURATION) {
  return Math.max(TIMELINE_MIN_CLIP_DURATION, nonNegativeFinite(value, fallback));
}
function transitionDefaultDuration(transition) {
  if (transition.type === "easing") return animatedDuration(transition.duration);
  if (isPhysicsSpring(transition)) {
    return animatedDuration(springSettleDuration(springParams(transition)));
  }
  if (transition.visualDuration !== void 0) return animatedDuration(transition.visualDuration);
  return animatedDuration(springSettleDuration(springParams(transition)));
}
function defaultStepDuration(step, inheritedTransition) {
  const curve = step.transition ?? inheritedTransition;
  if (curve && isPhysicsSpring(curve)) return transitionDefaultDuration(curve);
  if (step.duration !== void 0) return animatedDuration(step.duration);
  if (step.transition) return transitionDefaultDuration(step.transition);
  return DEFAULT_STEP_DURATION;
}
function storedSegmentDuration(authored, curve, bar) {
  return curve && isPhysicsSpring(curve) && typeof authored === "number" && Number.isFinite(authored) ? animatedDuration(authored) : bar;
}
function defaultTrackDuration(track, inheritedTransition) {
  const curve = track.transition ?? inheritedTransition;
  if (track.steps?.length) {
    return track.steps.reduce((sum, step) => sum + defaultStepDuration(step, curve), 0);
  }
  if (curve && isPhysicsSpring(curve)) return transitionDefaultDuration(curve);
  if (track.duration !== void 0) return animatedDuration(track.duration);
  if (track.transition) return transitionDefaultDuration(track.transition);
  return DEFAULT_STEP_DURATION;
}
function defaultClipDuration(clip) {
  const defaultCurve = isTransitionConfig(clip.transition) ? clip.transition : DEFAULT_CLIP_TRANSITION;
  if (clip.props) {
    return Object.values(clip.props).reduce(
      (max, track) => Math.max(
        max,
        nonNegativeFinite(track.delay) + defaultTrackDuration(track, defaultCurve)
      ),
      0
    );
  }
  if (clip.steps?.length) {
    return clip.steps.reduce((sum, step) => sum + defaultStepDuration(step, defaultCurve), 0);
  }
  const animating = Boolean(clip.transition || clip.from || clip.to);
  if (!animating) return nonNegativeFinite(clip.duration);
  if (isPhysicsSpring(defaultCurve)) return transitionDefaultDuration(defaultCurve);
  if (clip.duration !== void 0) return animatedDuration(clip.duration);
  if (isTransitionConfig(clip.transition)) return transitionDefaultDuration(clip.transition);
  return clip.from || clip.to ? transitionDefaultDuration(DEFAULT_CLIP_TRANSITION) : 0;
}
function normalizeLoopMode(value) {
  if (value === true || value === "mirror" || value === "repeat") return "repeat";
  return "off";
}
function normalizeStoredTransition(transition, clipDuration) {
  if (transition.type === "easing") {
    return { ...transition, duration: clipDuration };
  }
  if (isPhysicsSpring(transition)) {
    return transition;
  }
  return { type: "spring", bounce: transition.bounce ?? DEFAULT_CLIP_BOUNCE };
}
function collectClipEntries(config) {
  const entries = [];
  for (const [key, value] of Object.entries(config)) {
    if (key === "duration") continue;
    if (RESERVED_KEYS.has(key)) {
      console.warn(`[dialkit] Timeline key "${key}" collides with a reserved key and was skipped.`);
      continue;
    }
    if (isClipConfig(value)) {
      entries.push({ path: key, childKey: key, clip: value });
    } else if (isGroupConfig(value)) {
      for (const [childKey, childClip] of Object.entries(value)) {
        if (isClipConfig(childClip)) {
          entries.push({ path: `${key}.${childKey}`, childKey, group: key, clip: childClip });
        } else {
          console.warn(
            `[dialkit] Timeline clip "${key}.${childKey}" is missing a numeric "at" and was skipped.`
          );
        }
      }
    } else {
      console.warn(
        `[dialkit] Timeline entry "${key}" is neither a clip (needs a numeric "at") nor a group of clips and was skipped.`
      );
    }
  }
  return entries;
}
function definedValues(values) {
  if (!values) return void 0;
  const result = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== void 0) result[key] = value;
  }
  return result;
}
function setDialPath(dialConfig, path, value) {
  const segments = path.split(".");
  let node = dialConfig;
  for (const segment of segments.slice(0, -1)) {
    node = node[segment] ?? (node[segment] = {});
  }
  node[segments[segments.length - 1]] = value;
}
function parseTimelineConfig(config) {
  const entries = collectClipEntries(config);
  let maxEnd = 0;
  for (const { clip } of entries) {
    maxEnd = Math.max(maxEnd, nonNegativeFinite(clip.at) + defaultClipDuration(clip));
  }
  const duration = typeof config.duration === "number" && Number.isFinite(config.duration) && config.duration > 0 ? config.duration : maxEnd > 0 ? Math.ceil(maxEnd * 100 - 1e-4) / 100 : 1;
  const dialConfig = {};
  const clips = [];
  const timingDial = (value) => [value, 0, Math.max(duration, value), CLIP_VALUE_STEP];
  entries.forEach(({ path, childKey, group, clip }, index) => {
    const raw = clip;
    if (raw.props && (raw.steps?.length || raw.from || raw.to)) {
      console.warn(
        `[dialkit] Timeline clip "${path}": "props" is mutually exclusive with from/to/steps \u2014 using "props".`
      );
    } else if (raw.steps?.length && raw.to) {
      console.warn(
        `[dialkit] Timeline clip "${path}": "to" is ignored when "steps" is present \u2014 each leg's "to" defines its targets.`
      );
    }
    const hasSteps = Boolean(clip.steps?.length) && !clip.props;
    const hasProps = Boolean(clip.props);
    const single = isTransitionConfig(clip.transition) ? clip.transition : void 0;
    const total = defaultClipDuration(clip);
    const defaultCurve = single ?? DEFAULT_CLIP_TRANSITION;
    const clipAt = nonNegativeFinite(clip.at);
    const clipDial = {
      at: timingDial(clipAt)
    };
    if (!hasSteps && !hasProps) {
      const animating = Boolean(clip.transition || clip.from || clip.to);
      clipDial.duration = timingDial(animating ? storedSegmentDuration(clip.duration, defaultCurve, total) : total);
    }
    if (!hasSteps && !hasProps && (clip.transition || clip.from || clip.to)) {
      clipDial.transition = normalizeStoredTransition(defaultCurve, total);
    }
    let tracks;
    if (clip.props) {
      tracks = [];
      for (const [prop, track] of Object.entries(clip.props)) {
        if (TRACK_RESERVED.has(prop) || /^step\d+$/.test(prop)) {
          console.warn(`[dialkit] Timeline property "${prop}" collides with a clip field and was skipped.`);
          continue;
        }
        const trackDuration = defaultTrackDuration(track, defaultCurve);
        const trackCurve = track.transition ?? defaultCurve;
        const hasTrackSteps = Boolean(track.steps?.length);
        const trackDial = {
          delay: timingDial(nonNegativeFinite(track.delay))
        };
        if (!hasTrackSteps) {
          trackDial.duration = timingDial(storedSegmentDuration(track.duration, trackCurve, trackDuration));
          trackDial.transition = normalizeStoredTransition(trackCurve, trackDuration);
        }
        const fromValue = track.from ?? (hasTrackSteps ? void 0 : track.to);
        if (hasTrackSteps && fromValue === void 0) {
          console.warn(
            `[dialkit] Timeline clip "${path}": track "${prop}" has steps but no "from" \u2014 declare its starting value.`
          );
        }
        if (fromValue !== void 0) {
          trackDial.from = scalarDial(prop, fromValue, hasTrackSteps ? track.steps[0]?.to : track.to);
        }
        if (!hasTrackSteps && track.to !== void 0) {
          trackDial.to = scalarDial(prop, track.to, fromValue);
        }
        let trackStepKeys;
        if (hasTrackSteps) {
          trackStepKeys = [];
          let previous = fromValue;
          track.steps.forEach((step, stepIndex) => {
            const stepKey = `step${stepIndex + 1}`;
            trackStepKeys.push(stepKey);
            const stepDuration = defaultStepDuration(step, trackCurve);
            const stepDial = {
              duration: timingDial(storedSegmentDuration(step.duration, step.transition ?? trackCurve, stepDuration)),
              transition: normalizeStoredTransition(step.transition ?? trackCurve, stepDuration)
            };
            if (step.to !== void 0) {
              stepDial.to = scalarDial(prop, step.to, previous);
              previous = step.to;
            }
            trackDial[stepKey] = stepDial;
          });
        }
        clipDial[prop] = trackDial;
        tracks.push({ prop, stepKeys: trackStepKeys });
      }
    }
    if (clip.from && !hasProps) {
      clipDial.from = withFromToRanges(
        clip.from,
        hasSteps ? definedValues(clip.steps[0]?.to) : clip.to
      );
    }
    if (!hasSteps && !hasProps && clip.to) {
      clipDial.to = withFromToRanges(clip.to, clip.from);
    }
    let stepKeys;
    if (hasSteps) {
      stepKeys = [];
      let running = clip.from;
      clip.steps.forEach((step, stepIndex) => {
        const stepKey = `step${stepIndex + 1}`;
        stepKeys.push(stepKey);
        const stepDuration = defaultStepDuration(step, defaultCurve);
        const stepDial = {
          duration: timingDial(storedSegmentDuration(step.duration, step.transition ?? defaultCurve, stepDuration)),
          transition: normalizeStoredTransition(step.transition ?? defaultCurve, stepDuration)
        };
        const stepTo = definedValues(step.to);
        if (stepTo) {
          for (const prop of Object.keys(stepTo)) {
            if (!running || !(prop in running)) {
              console.warn(
                `[dialkit] Timeline clip "${path}": property "${prop}" first animates in step ${stepIndex + 1} with no starting value \u2014 declare it in "from".`
              );
            }
          }
          stepDial.to = withFromToRanges(stepTo, running);
        }
        clipDial[stepKey] = stepDial;
        running = { ...running ?? {}, ...stepTo ?? {} };
      });
    }
    setDialPath(dialConfig, path, clipDial);
    clips.push({
      key: path,
      label: typeof clip.label === "string" && clip.label ? clip.label : formatLabel(childKey),
      color: TIMELINE_CLIP_COLORS[index % TIMELINE_CLIP_COLORS.length],
      loop: normalizeLoopMode(clip.loop),
      group,
      stepKeys,
      tracks
    });
  });
  return { duration, dialConfig, clips };
}
var TRACK_RESERVED = /* @__PURE__ */ new Set(["at", "duration", "loop", "from", "to", "transition", "delay"]);
function scalarDial(prop, value, counterpart) {
  const record = withFromToRanges(
    { [prop]: value },
    counterpart === void 0 ? void 0 : { [prop]: counterpart }
  );
  return record[prop];
}
var FROM_TO_RANGE_PRESETS = [
  [/^(x|y|z|tx|ty|offsetx|offsety|translatex|translatey)$/i, { min: -100, max: 100, step: 1 }],
  [/rotat|angle|skew/i, { min: -180, max: 180, step: 1 }],
  [/^scale/i, { min: 0, max: 2, step: 0.01 }],
  [/opacity|alpha/i, { min: 0, max: 1, step: 0.01 }],
  [/blur|radius|spread/i, { min: 0, max: 100, step: 1 }]
];
function inferFromToRange(key, value, counterpart) {
  const lo = Math.min(value, counterpart ?? value);
  const hi = Math.max(value, counterpart ?? value);
  const preset = FROM_TO_RANGE_PRESETS.find(([pattern]) => pattern.test(key))?.[1];
  if (preset) {
    return [value, Math.min(preset.min, lo), Math.max(preset.max, hi), preset.step];
  }
  if (lo >= 0 && hi <= 1) {
    return [value, 0, 1, 0.01];
  }
  const extent = Math.max(Math.abs(lo), Math.abs(hi), 1);
  const min = lo < 0 ? -extent * 2 : 0;
  const max = Math.max(extent * 2, hi);
  return [value, min, max, inferStep(min, max)];
}
function withFromToRanges(config, counterpart) {
  const result = {};
  for (const [key, value] of Object.entries(config)) {
    const other = counterpart?.[key];
    if (typeof value === "number") {
      result[key] = inferFromToRange(key, value, typeof other === "number" ? other : void 0);
    } else if (isPlainObject(value) && !("type" in value)) {
      result[key] = withFromToRanges(
        value,
        isPlainObject(other) && !("type" in other) ? other : void 0
      );
    } else {
      result[key] = value;
    }
  }
  return result;
}
function curveStatic(transition, duration) {
  if (!transition) return { duration };
  if (transition.type === "easing") return { duration, ease: transition.ease };
  const spring = springParams(transition);
  return { duration, spring, settle: springSettleDuration(spring) };
}
function sampleCurve(curve, elapsed) {
  if (elapsed <= 0) return 0;
  if (curve.spring) {
    if (curve.settle !== void 0 && elapsed >= curve.settle) return 1;
    return springProgress(elapsed, curve.spring);
  }
  if (curve.ease) {
    return cubicBezierProgress(clamp2(curve.duration > 0 ? elapsed / curve.duration : 1, 0, 1), curve.ease);
  }
  return curve.duration > 0 ? Math.min(1, elapsed / curve.duration) : 1;
}
function resolvedAtPath(resolved, path) {
  let node = resolved;
  for (const segment of path.split(".")) {
    node = isPlainObject(node) ? node[segment] : void 0;
  }
  return isPlainObject(node) ? node : {};
}
function computeStaticClips(parsed, flatValues) {
  const resolved = resolveDialValues(parsed.dialConfig, flatValues);
  return parsed.clips.map(
    (clip) => buildClipStatic(resolvedAtPath(resolved, clip.key), clip, parsed.duration)
  );
}
function computeStaticTimeline(parsed, flatValues) {
  let clips = computeStaticClips(parsed, flatValues);
  const maxEnd = clips.reduce(
    (end, clip) => Math.max(end, clip.at + clip.duration),
    parsed.duration
  );
  const duration = maxEnd > parsed.duration ? Math.ceil(maxEnd * 100 - 1e-4) / 100 : parsed.duration;
  if (duration !== parsed.duration) {
    clips = clips.map(
      (clip) => clip.loop === "repeat" ? { ...clip, end: duration } : clip
    );
  }
  return { duration, clips };
}
function computeClipStaticFromValues(values, clip, timelineDuration) {
  return buildClipStatic(unflattenClipValues(values, clip.key), clip, timelineDuration);
}
function buildClipStatic(clipResolved, clip, timelineDuration) {
  {
    const at = typeof clipResolved.at === "number" ? clipResolved.at : 0;
    const from = isPlainObject(clipResolved.from) ? clipResolved.from : void 0;
    const single = isTransitionConfig(clipResolved.transition) ? clipResolved.transition : void 0;
    const staticClip = {
      key: clip.key,
      childKey: clip.group ? clip.key.slice(clip.group.length + 1) : clip.key,
      group: clip.group,
      at,
      duration: 0,
      loop: "off",
      end: 0,
      isPhysics: false,
      from,
      tracks: [],
      explicitSteps: Boolean(clip.stepKeys?.length)
    };
    if (clip.tracks?.length) {
      const tracks = clip.tracks.map(({ prop, stepKeys }) => {
        const trackResolved = isPlainObject(clipResolved[prop]) ? clipResolved[prop] : {};
        const delay = typeof trackResolved.delay === "number" ? trackResolved.delay : 0;
        const fromValue = trackResolved.from;
        let steps;
        let trackDuration = 0;
        if (stepKeys?.length) {
          let running = fromValue;
          steps = stepKeys.map((stepKey) => {
            const stepResolved = isPlainObject(trackResolved[stepKey]) ? trackResolved[stepKey] : {};
            const storedDuration = typeof stepResolved.duration === "number" ? stepResolved.duration : 0;
            const raw = isTransitionConfig(stepResolved.transition) ? stepResolved.transition : void 0;
            const effective = raw ? resolveClipTransition(raw, storedDuration) : { transition: void 0, duration: storedDuration, isPhysics: false };
            const toValue = stepResolved.to;
            const step = {
              key: stepKey,
              offset: trackDuration,
              duration: effective.duration,
              isPhysics: effective.isPhysics,
              start: running === void 0 ? {} : { [prop]: running },
              to: toValue === void 0 ? {} : { [prop]: toValue },
              curve: curveStatic(effective.transition, effective.duration)
            };
            if (toValue !== void 0) running = toValue;
            trackDuration += effective.duration;
            return step;
          });
        } else {
          const storedDuration = typeof trackResolved.duration === "number" ? trackResolved.duration : 0;
          const raw = isTransitionConfig(trackResolved.transition) ? trackResolved.transition : void 0;
          const effective = raw ? resolveClipTransition(raw, storedDuration) : { transition: void 0, duration: storedDuration, isPhysics: false };
          const toValue = trackResolved.to;
          trackDuration = effective.duration;
          steps = [
            {
              key: null,
              offset: 0,
              duration: effective.duration,
              isPhysics: effective.isPhysics,
              start: fromValue === void 0 ? {} : { [prop]: fromValue },
              to: toValue === void 0 ? {} : { [prop]: toValue },
              curve: curveStatic(effective.transition, effective.duration)
            }
          ];
        }
        return { prop, delay, duration: trackDuration, steps };
      });
      staticClip.tracks = tracks;
      staticClip.props = tracks.map((track) => track.prop);
      staticClip.duration = tracks.reduce((max, track) => Math.max(max, track.delay + track.duration), 0);
      staticClip.from = Object.fromEntries(
        tracks.map((track) => [track.prop, track.steps[0].start[track.prop]])
      );
      staticClip.to = Object.fromEntries(
        tracks.map((track) => {
          const last = track.steps[track.steps.length - 1];
          return [track.prop, last.to[track.prop] ?? last.start[track.prop]];
        })
      );
      staticClip.loop = staticClip.duration > 0 ? clip.loop : "off";
      staticClip.end = staticClip.loop === "off" ? staticClip.at + staticClip.duration : timelineDuration;
      return staticClip;
    }
    if (clip.stepKeys?.length) {
      let running = { ...from ?? {} };
      let offset = 0;
      const steps = clip.stepKeys.map((stepKey) => {
        const stepResolved = isPlainObject(clipResolved[stepKey]) ? clipResolved[stepKey] : {};
        const storedDuration = typeof stepResolved.duration === "number" ? stepResolved.duration : 0;
        const raw = isTransitionConfig(stepResolved.transition) ? stepResolved.transition : void 0;
        const effective = raw ? resolveClipTransition(raw, storedDuration) : { transition: void 0, duration: storedDuration, isPhysics: false };
        const to = isPlainObject(stepResolved.to) ? stepResolved.to : {};
        const step = {
          key: stepKey,
          offset,
          duration: effective.duration,
          isPhysics: effective.isPhysics,
          start: running,
          to,
          curve: curveStatic(effective.transition, effective.duration)
        };
        running = { ...running, ...to };
        offset += effective.duration;
        return step;
      });
      staticClip.tracks = [{ delay: 0, duration: offset, steps }];
      staticClip.duration = offset;
      staticClip.to = running;
    } else {
      const storedDuration = typeof clipResolved.duration === "number" ? clipResolved.duration : 0;
      const to = isPlainObject(clipResolved.to) ? clipResolved.to : void 0;
      if (single) {
        const effective = resolveClipTransition(single, storedDuration);
        staticClip.duration = effective.duration;
        staticClip.isPhysics = effective.isPhysics;
        staticClip.transition = effective.transition;
        staticClip.css = transitionToCss(effective.transition);
        staticClip.to = to;
        if (from && to) {
          staticClip.tracks = [
            {
              delay: 0,
              duration: effective.duration,
              steps: [
                {
                  key: null,
                  offset: 0,
                  duration: effective.duration,
                  isPhysics: effective.isPhysics,
                  start: from,
                  to,
                  curve: curveStatic(effective.transition, effective.duration)
                }
              ]
            }
          ];
        }
      } else {
        staticClip.duration = storedDuration;
        staticClip.to = to;
        if (from && to) {
          const base = resolveClipTransition(DEFAULT_CLIP_TRANSITION, storedDuration);
          staticClip.duration = base.duration;
          staticClip.tracks = [
            {
              delay: 0,
              duration: base.duration,
              steps: [
                {
                  key: null,
                  offset: 0,
                  duration: base.duration,
                  isPhysics: false,
                  start: from,
                  to,
                  curve: curveStatic(base.transition, base.duration)
                }
              ]
            }
          ];
        }
      }
    }
    if (staticClip.tracks.length) {
      const props = new Set(Object.keys(from ?? {}));
      for (const track of staticClip.tracks) {
        for (const step of track.steps) {
          for (const prop of Object.keys(step.to)) props.add(prop);
        }
      }
      staticClip.props = Array.from(props);
    }
    staticClip.loop = staticClip.duration > 0 ? clip.loop : "off";
    staticClip.end = staticClip.loop === "off" ? staticClip.at + staticClip.duration : timelineDuration;
    return staticClip;
  }
}
function stepAtPosition(steps, pos) {
  for (const step of steps) {
    if (pos < step.offset + step.duration) return step;
  }
  return steps[steps.length - 1];
}
function evalPropAtPos(steps, prop, pos) {
  const step = stepAtPosition(steps, pos);
  const within = Math.max(0, pos - step.offset);
  if (prop in step.to) {
    const eased = sampleCurve(step.curve, within);
    return interpolateResolved(step.start[prop], step.to[prop], eased);
  }
  return step.start[prop];
}
function computeClipState(clip, time, cycleTime = time) {
  const total = clip.duration;
  const looping = clip.loop === "repeat" && total > 0;
  const started = time >= clip.at || looping && cycleTime > time;
  const done = time >= clip.end;
  const elapsed = time - clip.at;
  const phaseElapsed = looping ? cycleTime - clip.at : elapsed;
  const fold = (e) => looping ? e % total : e;
  const basePos = started ? fold(Math.max(0, phaseElapsed)) : 0;
  const progress = total > 0 ? clamp2(basePos / total, 0, 1) : started ? 1 : 0;
  let current2;
  let stepIndex = 0;
  if (clip.tracks.length && clip.props?.length) {
    current2 = {};
    for (const track of clip.tracks) {
      const props = track.prop !== void 0 ? [track.prop] : clip.props;
      for (const prop of props) {
        const startValue = track.steps[0]?.start[prop];
        if (!started) {
          if (startValue !== void 0) current2[prop] = startValue;
          continue;
        }
        const phase = phaseElapsed - track.delay;
        if (phase <= 0) {
          if (startValue !== void 0) current2[prop] = startValue;
          continue;
        }
        const pos = looping && track.duration > 0 ? phase % track.duration : phase;
        const value = evalPropAtPos(track.steps, prop, pos);
        if (value !== void 0) current2[prop] = value;
      }
    }
    const shared = clip.tracks[0];
    if (started && clip.explicitSteps && shared.prop === void 0) {
      stepIndex = shared.steps.indexOf(stepAtPosition(shared.steps, basePos));
    }
  }
  return {
    at: clip.at,
    duration: clip.duration,
    loop: clip.loop,
    started,
    active: started && !done,
    done,
    progress,
    step: clip.explicitSteps ? stepIndex : void 0,
    from: clip.from,
    to: clip.to,
    animate: started ? clip.to : clip.from,
    transition: clip.transition,
    css: clip.css,
    current: current2
  };
}
function interpolateResolved(from, to, p) {
  if (typeof from === "number" && typeof to === "number") {
    return from + (to - from) * p;
  }
  if (typeof from === "string" && typeof to === "string") {
    const mixed = mixHexColors(from, to, p);
    if (mixed) return mixed;
  }
  if (isPlainObject(from) && isPlainObject(to)) {
    const result = {};
    for (const key of Object.keys(from)) {
      result[key] = key in to ? interpolateResolved(from[key], to[key], p) : from[key];
    }
    for (const key of Object.keys(to)) {
      if (!(key in from)) result[key] = to[key];
    }
    return result;
  }
  return p < 0.5 ? from : to;
}
function parseHex(hex) {
  if (!isHexColor(hex)) return null;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255
  ];
}
function mixHexColors(a, b, p) {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return null;
  const t = clamp2(p, 0, 1);
  const mixed = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  const hex = (n) => n.toString(16).padStart(2, "0");
  const rgb = `#${hex(mixed[0])}${hex(mixed[1])}${hex(mixed[2])}`;
  return mixed[3] === 255 ? rgb : `${rgb}${hex(mixed[3])}`;
}
function transitionToCss(transition) {
  if (!transition) return void 0;
  if (transition.type === "easing") {
    return {
      transitionDuration: `${round22(transition.duration)}s`,
      transitionTimingFunction: `cubic-bezier(${transition.ease.map((v) => round22(v)).join(", ")})`
    };
  }
  const params = springParams(transition);
  const dampingRatio = params.damping / (2 * Math.sqrt(params.stiffness * params.mass));
  const duration = transition.visualDuration ?? springSettleDuration(params);
  const bounce = transition.bounce ?? Math.max(0, round22(1 - dampingRatio));
  return {
    transitionDuration: `${round22(duration)}s`,
    transitionTimingFunction: bounce > 0.05 ? `cubic-bezier(0.34, ${round22(1.2 + bounce)}, 0.64, 1)` : "cubic-bezier(0.25, 0.6, 0.35, 1)"
  };
}
function timelinePopoverDisplayValues(values, clipKey, stepKeys, stepKey) {
  const display = { ...values };
  const swap = (path, duration) => {
    const raw = display[path];
    if (isTransitionConfig(raw)) display[path] = resolveClipTransition(raw, duration).transition;
  };
  if (stepKey) {
    swap(`${clipKey}.${stepKey}.transition`, numberValue(values[`${clipKey}.${stepKey}.duration`]));
    return display;
  }
  const cycle = stepKeys?.length ? stepKeys.reduce((sum, sk) => sum + numberValue(values[`${clipKey}.${sk}.duration`]), 0) : numberValue(values[`${clipKey}.duration`]);
  swap(`${clipKey}.transition`, cycle);
  return display;
}
function numberValue(value) {
  return typeof value === "number" ? value : 0;
}
function unflattenClipValues(values, clipKey) {
  const prefix = `${clipKey}.`;
  const result = {};
  const entries = Object.entries(values).filter(([path]) => path.startsWith(prefix)).map(([path, value]) => ({ segments: path.slice(prefix.length).split("."), value })).sort((a, b) => a.segments.length - b.segments.length);
  for (const { segments, value } of entries) {
    let node = result;
    for (let i = 0; i < segments.length - 1; i++) {
      const existing = node[segments[i]];
      node = isPlainObject(existing) ? existing : node[segments[i]] = {};
    }
    node[segments[segments.length - 1]] = cloneDialValue(value);
  }
  return result;
}
function clampTrackDelay(delay, at, trackDuration, timelineDuration) {
  return clamp2(round22(delay), 0, Math.max(0, round22(timelineDuration - at - trackDuration)));
}
var TIMELINE_WHEEL_ZOOM_DISTANCE = 240;
var WHEEL_LINE_HEIGHT_PX = 16;
function isTimelineWheelZoom(event) {
  return event.metaKey || event.ctrlKey;
}
function zoomTimelineFromWheel(event, lane, view) {
  const { duration, maxZoom, zoom, viewStart } = view;
  if (duration <= 0 || lane.width <= 0) return null;
  const rawDelta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
  const delta = event.deltaMode === 1 ? rawDelta * WHEEL_LINE_HEIGHT_PX : rawDelta;
  if (delta === 0) return null;
  const visibleDuration = duration / zoom;
  const ratio = clamp2((event.clientX - lane.left) / lane.width, 0, 1);
  const anchorTime = viewStart + ratio * visibleDuration;
  const nextZoom = clamp2(zoom * Math.exp(delta / TIMELINE_WHEEL_ZOOM_DISTANCE), 1, Math.max(1, maxZoom));
  const nextVisibleDuration = duration / nextZoom;
  const nextViewStart = clamp2(anchorTime - ratio * nextVisibleDuration, 0, Math.max(0, duration - nextVisibleDuration));
  if (nextZoom === zoom && nextViewStart === viewStart) return null;
  return { zoom: nextZoom, viewStart: nextViewStart };
}
function clampClipMove(at, duration, timelineDuration) {
  return clamp2(round22(at), 0, Math.max(0, timelineDuration - duration));
}
function clampClipResizeEnd(duration, at, timelineDuration) {
  return clamp2(round22(duration), TIMELINE_MIN_CLIP_DURATION, Math.max(TIMELINE_MIN_CLIP_DURATION, timelineDuration - at));
}
function clampClipResizeStart(newAt, at, duration) {
  const clampedAt = clamp2(round22(newAt), 0, Math.max(0, at + duration - TIMELINE_MIN_CLIP_DURATION));
  return { at: clampedAt, duration: Math.max(TIMELINE_MIN_CLIP_DURATION, round22(at + duration - clampedAt)) };
}
function clampStepResize(duration, at, otherStepsTotal, timelineDuration) {
  const max = Math.max(TIMELINE_MIN_CLIP_DURATION, timelineDuration - at - otherStepsTotal);
  return clamp2(round22(duration), TIMELINE_MIN_CLIP_DURATION, max);
}
function canShareTrack(clips) {
  return clips.every(
    (clip) => !clip.group && !clip.stepKeys?.length && !clip.tracks?.length && clip.loop === "off"
  );
}
function nearestWithin(candidates, wanted, min, max) {
  let best;
  for (const candidate of candidates) {
    if (candidate < min - 1e-9 || candidate > max + 1e-9) continue;
    if (best === void 0 || Math.abs(candidate - wanted) < Math.abs(best - wanted)) best = candidate;
  }
  return best;
}
function dragTimelineClip(mode, clip, delta, bounds, snap = false) {
  const { at, duration } = clip;
  if (mode === "move") {
    const max2 = Math.max(bounds.start, bounds.end - duration);
    const wanted2 = at + delta;
    const landed2 = snap ? nearestWithin(bounds.targets.flatMap((t) => [t, t - duration]), wanted2, bounds.start, max2) : void 0;
    return { at: clamp2(round22(landed2 ?? wanted2), bounds.start, max2), duration };
  }
  if (mode === "end") {
    const max2 = Math.max(TIMELINE_MIN_CLIP_DURATION, bounds.end - at);
    const wanted2 = duration + delta;
    const landed2 = snap ? nearestWithin(bounds.targets.map((t) => t - at), wanted2, TIMELINE_MIN_CLIP_DURATION, max2) : void 0;
    return { at, duration: clamp2(round22(landed2 ?? wanted2), TIMELINE_MIN_CLIP_DURATION, max2) };
  }
  const max = Math.max(bounds.start, at + duration - TIMELINE_MIN_CLIP_DURATION);
  const wanted = at + delta;
  const landed = snap ? nearestWithin(bounds.targets, wanted, bounds.start, max) : void 0;
  const next = clamp2(round22(landed ?? wanted), bounds.start, max);
  return { at: next, duration: Math.max(TIMELINE_MIN_CLIP_DURATION, round22(at + duration - next)) };
}
function normalizeTimelineValuesForCopy(values, clips) {
  const normalized = { ...values };
  const normalizeTransitionAt = (transitionPath, durationPath) => {
    const raw = normalized[transitionPath];
    if (!isTransitionConfig(raw)) return;
    if (isPhysicsSpring(raw)) {
      normalized[durationPath] = transitionDefaultDuration(raw);
    }
    normalized[transitionPath] = normalizeStoredTransition(
      raw,
      numberValue(normalized[durationPath])
    );
  };
  for (const clip of clips) {
    for (const stepKey of clip.stepKeys ?? []) {
      normalizeTransitionAt(
        `${clip.key}.${stepKey}.transition`,
        `${clip.key}.${stepKey}.duration`
      );
    }
    normalizeTransitionAt(`${clip.key}.transition`, `${clip.key}.duration`);
    for (const track of clip.tracks ?? []) {
      const trackKey = `${clip.key}.${track.prop}`;
      for (const stepKey of track.stepKeys ?? []) {
        normalizeTransitionAt(
          `${trackKey}.${stepKey}.transition`,
          `${trackKey}.${stepKey}.duration`
        );
      }
      normalizeTransitionAt(`${trackKey}.transition`, `${trackKey}.duration`);
      if (normalized[`${trackKey}.delay`] === 0) {
        delete normalized[`${trackKey}.delay`];
      }
    }
    delete normalized[`${clip.key}.loop`];
  }
  return normalized;
}
function formatClock(time, tenths = false) {
  const safe = Math.max(0, time);
  const minutes = Math.floor(safe / 60);
  const seconds = safe - minutes * 60;
  const secondsText = tenths ? seconds.toFixed(1).padStart(4, "0") : String(Math.floor(seconds)).padStart(2, "0");
  return `${String(minutes).padStart(2, "0")}:${secondsText}`;
}
function formatRulerSeconds(time, step) {
  if (step >= 1 && Number.isInteger(time)) return formatClock(time);
  const decimals = Math.min(3, Math.max(1, Math.ceil(-Math.log10(step))));
  return `${time.toFixed(decimals)}s`;
}
function formatSeconds(value) {
  return `${round22(value)}s`;
}
function formatStepLabel(stepKey) {
  const match2 = /^step(\d+)$/.exec(stepKey);
  return match2 ? `Step ${match2[1]}` : formatLabel(stepKey);
}

// src/timeline/adapter.ts
function resolveTimelineLoop(loop) {
  if (typeof loop === "object" && loop !== null) {
    return {
      enabled: true,
      start: Number.isFinite(loop.from) ? Math.max(0, loop.from) : 0
    };
  }
  return { enabled: Boolean(loop), start: 0 };
}
function buildTimelineMeta(id, name, duration, parsed, loop, track = "rows") {
  const resolvedLoop = resolveTimelineLoop(loop);
  return {
    id,
    name,
    duration,
    loop: resolvedLoop.enabled,
    loopStart: resolvedLoop.start,
    track: track === "single" && singleTrackFits(name, parsed) ? "single" : "rows",
    clips: parsed.clips
  };
}
var warnedSingleTrack = /* @__PURE__ */ new WeakSet();
function singleTrackFits(name, parsed) {
  if (canShareTrack(parsed.clips)) return true;
  if (!warnedSingleTrack.has(parsed)) {
    warnedSingleTrack.add(parsed);
    console.warn(
      `[dialkit] Timeline "${name}": track: 'single' holds plain clips only (no groups, steps, props or looping clips) \u2014 using rows.`
    );
  }
  return false;
}
function buildTimelineValues(staticClips, transport, timelineDuration, loopStart, actions) {
  var _a;
  const time = Math.min(transport.time, timelineDuration);
  const result = {
    time,
    playing: transport.playing,
    duration: timelineDuration,
    ...actions
  };
  const span = loopSpan(timelineDuration, loopStart);
  const cycleTime = (span > 0 ? transport.wraps * span : 0) + time;
  for (const clip of staticClips) {
    const state = computeClipState(clip, time, cycleTime);
    if (clip.group) {
      const bucket = result[_a = clip.group] ?? (result[_a] = {});
      bucket[clip.childKey] = state;
    } else {
      result[clip.key] = state;
    }
  }
  return result;
}
function startScrubGesture(id, event, handle, seek, onEnd) {
  let endScrub = () => {
  };
  const stop2 = startPointerGesture(event, handle, {
    move: (next) => seek(next.clientX),
    end: () => {
      endScrub();
      onEnd?.();
    }
  });
  if (!stop2) return null;
  endScrub = TimelineStore.beginScrub(id);
  seek(event.clientX);
  return stop2;
}
function wheelTimeline(event, options) {
  if (isTimelineWheelZoom(event)) {
    event.preventDefault();
    event.stopPropagation();
    const rect = options.lane?.getBoundingClientRect();
    if (!rect) return;
    const next = zoomTimelineFromWheel(event, rect, options);
    if (next) options.setView(next);
    return;
  }
  const { scroller } = options;
  if (!scroller || options.zoom <= 1) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0;
  if (delta === 0) return;
  event.preventDefault();
  scroller.scrollLeft += delta;
}
var PLAYHEAD_KEY_STEP = 1e-3;
var PLAYHEAD_SHIFT_KEY_STEP = 0.1;
function isTimeInView(time, start, end, pxPerSecond) {
  const slack = pxPerSecond > 0 ? 1 / pxPerSecond : 0;
  return time >= start - slack && time <= end + slack;
}
function seekFromKey(id, event, view) {
  const { time, duration } = TimelineStore.getTransport(id);
  const step = event.shiftKey ? PLAYHEAD_SHIFT_KEY_STEP : PLAYHEAD_KEY_STEP;
  const next = event.key === "Home" ? 0 : event.key === "End" ? duration : event.key === "ArrowLeft" ? time - step : event.key === "ArrowRight" ? time + step : void 0;
  if (next === void 0) return;
  event.preventDefault();
  const target = clamp2(next, 0, duration);
  if (!isTimeInView(target, view.start, view.end, view.pxPerSecond)) view.reveal(target);
  TimelineStore.seek(id, target);
}
var MIN_DOCK_MAX_HEIGHT = 120;
var DOCK_KEY_STEP_PX = 20;
function clampDockHeight(height) {
  return clamp2(height, MIN_DOCK_MAX_HEIGHT, Math.max(MIN_DOCK_MAX_HEIGHT, window.innerHeight - 24));
}
function resizeDockFromKey(dock, event, setHeight) {
  if (!dock || event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const step = event.key === "ArrowUp" ? DOCK_KEY_STEP_PX : -DOCK_KEY_STEP_PX;
  setHeight(clampDockHeight(dock.getBoundingClientRect().height + step));
}
function pressClipFromKey(event, press) {
  activateOnKey(event, () => {
    if (!event.repeat) press();
  });
}
var CLIP_DRAG_THRESHOLD_PX = 3;
function startClipDrag(event, bar, options) {
  const { timelineId: id, clipKey, at, duration, steps, fixedDuration, baseAt = 0, delayMode = false } = options;
  const target = event.target;
  const boundary = target.dataset?.boundary;
  const edge = fixedDuration ? void 0 : target.dataset?.edge;
  const mode = boundary !== void 0 ? "boundary" : edge ?? "move";
  const boundaryIndex = Number(boundary ?? 0);
  const stepDurations = steps?.map((step) => step.duration);
  const clickEl = target.closest?.("[data-step]") ?? null;
  const pointerX = event.clientX;
  const originals = {};
  let moved = false;
  const write = (updates) => {
    for (const path of Object.keys(updates)) {
      if (path in originals) continue;
      const original = DialStore.getValue(id, path);
      if (original !== void 0) originals[path] = original;
    }
    DialStore.updateValues(id, updates);
  };
  const startPath = delayMode ? `${clipKey}.delay` : `${clipKey}.at`;
  const startValue = (nextAt) => delayMode ? Math.max(0, nextAt - baseAt) : nextAt;
  return startPointerGesture(event, bar, {
    move(next) {
      const { pxPerSecond, timelineDuration } = options.getScale();
      if (pxPerSecond <= 0) return;
      const dx = next.clientX - pointerX;
      if (!moved) {
        if (Math.abs(dx) <= CLIP_DRAG_THRESHOLD_PX) return;
        moved = true;
        options.onDragStart?.();
      }
      const dt = dx / pxPerSecond;
      if (mode === "boundary" && steps && stepDurations) {
        const others = stepDurations.reduce((sum, value, index) => index === boundaryIndex ? sum : sum + value, 0);
        write({
          [`${clipKey}.${steps[boundaryIndex].key ?? ""}.duration`]: clampStepResize(stepDurations[boundaryIndex] + dt, at, others, timelineDuration)
        });
      } else if (options.bounds && !delayMode && mode !== "boundary" && !(mode === "start" && steps)) {
        const result = dragTimelineClip(mode, { at, duration }, dt, options.bounds, next.metaKey || next.ctrlKey);
        write({
          ...mode !== "end" && { [startPath]: result.at },
          ...mode !== "move" && { [`${clipKey}.duration`]: result.duration }
        });
      } else if (mode === "move") {
        write(delayMode ? { [startPath]: clampTrackDelay(at + dt - baseAt, baseAt, duration, timelineDuration) } : { [startPath]: clampClipMove(at + dt, duration, timelineDuration) });
      } else if (mode === "end") {
        write({ [`${clipKey}.duration`]: clampClipResizeEnd(duration + dt, at, timelineDuration) });
      } else if (steps && stepDurations) {
        const clamped = clampClipResizeStart(Math.max(at + dt, Math.max(baseAt, 0)), at, stepDurations[0]);
        write({
          [startPath]: startValue(clamped.at),
          [`${clipKey}.${steps[0].key ?? ""}.duration`]: clamped.duration
        });
      } else {
        const clamped = clampClipResizeStart(Math.max(at + dt, Math.max(baseAt, 0)), at, duration);
        write({ [startPath]: startValue(clamped.at), [`${clipKey}.duration`]: clamped.duration });
      }
    },
    end(cancelled, last) {
      if (cancelled && moved) DialStore.updateValues(id, originals);
      options.onEnd?.();
      if (!cancelled && !moved && last) options.onClick?.(clickEl?.dataset?.step, clickEl ?? bar);
    }
  });
}

// src/store/TimelineUiStore.ts
var TimelineUiStoreClass = class {
  constructor() {
    this.visible = true;
    this.initialized = false;
    this.controllers = /* @__PURE__ */ new Map();
    this.listeners = /* @__PURE__ */ new Set();
  }
  getVisible() {
    for (const controller of this.controllers.values()) {
      if (controller.visible !== void 0) return controller.visible;
    }
    return this.visible;
  }
  /** Whether a dock is mounted to show the timelines. */
  hasDock() {
    return this.controllers.size > 0;
  }
  registerController(id, controller) {
    if (this.controllers.size > 0) {
      warnOnce("More than one DialTimeline is mounted. One dock shows every registered timeline.");
    }
    if (!this.initialized) {
      this.visible = controller.defaultVisible;
      this.initialized = true;
    }
    this.controllers.set(id, controller);
    this.notify();
    return () => {
      this.controllers.delete(id);
      if (this.controllers.size === 0) this.initialized = false;
      this.notify();
    };
  }
  updateController(id, controller) {
    if (!this.controllers.has(id)) return;
    const previous = this.getVisible();
    this.controllers.set(id, controller);
    if (previous !== this.getVisible()) this.notify();
  }
  requestVisible(visible) {
    const current2 = this.getVisible();
    if (current2 === visible) return;
    const controlled = Array.from(this.controllers.values()).filter(
      (controller) => controller.visible !== void 0
    );
    if (controlled.length > 0) {
      controlled.forEach((controller) => controller.onVisibilityChange?.(visible));
      return;
    }
    this.visible = visible;
    this.controllers.forEach((controller) => controller.onVisibilityChange?.(visible));
    this.notify();
  }
  toggle() {
    this.requestVisible(!this.getVisible());
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify() {
    callListeners(this.listeners);
  }
};
var TimelineUiStore = /* @__PURE__ */ pageSingleton("TimelineUiStore", () => new TimelineUiStoreClass());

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

// src/env.ts
var isDevDefault = typeof process !== "undefined" && process?.env?.NODE_ENV ? process.env.NODE_ENV !== "production" : typeof import.meta !== "undefined" && import.meta.env?.MODE ? import.meta.env.MODE !== "production" : true;

// src/lit/DialTimelineController.ts
var nextId2 = 0;
var DialTimelineController = class {
  constructor(host, name, config, options = {}) {
    this.host = host;
    this.connected = false;
    this.stop = [];
    this.actions = {
      play: () => TimelineStore.play(this.id),
      pause: () => TimelineStore.pause(this.id),
      replay: () => TimelineStore.replay(this.id),
      seek: (time) => TimelineStore.seek(this.id, time)
    };
    this.id = options.id ?? `lit-timeline-${++nextId2}`;
    this.name = name;
    this.options = options;
    this.parsed = parseTimelineConfig(config);
    this.compiled = computeStaticTimeline(this.parsed, DialStore.getValues(this.id));
    host.addController(this);
  }
  // `persist` is always an explicit key, so removing the option removes persistence.
  registration() {
    return { retainOnUnmount: this.options.id !== void 0, persist: this.options.persist, kind: "timeline" };
  }
  meta() {
    return buildTimelineMeta(this.id, this.name, this.compiled.duration, this.parsed, this.options.loop, this.options.track);
  }
  hostConnected() {
    if (this.connected) return;
    DialStore.registerPanel(this.id, this.name, this.parsed.dialConfig, void 0, this.registration());
    this.compiled = computeStaticTimeline(this.parsed, DialStore.getValues(this.id));
    TimelineStore.register(this.meta(), { autoplay: this.options.autoplay ?? true });
    this.connected = true;
    this.stop = [
      DialStore.subscribe(this.id, () => {
        this.compiled = computeStaticTimeline(this.parsed, DialStore.getValues(this.id));
        TimelineStore.update(this.meta());
        this.host.requestUpdate();
      }),
      TimelineStore.subscribe(this.id, () => this.host.requestUpdate())
    ];
    this.host.requestUpdate();
  }
  hostDisconnected() {
    if (!this.connected) return;
    this.connected = false;
    this.stop.forEach((stop2) => stop2());
    this.stop = [];
    TimelineStore.unregister(this.id);
    DialStore.unregisterPanel(this.id);
  }
  /** Sampled clip values plus transport state and controls, cached per frame and per timing edit. */
  get values() {
    const transport = TimelineStore.getTransport(this.id);
    if (!this.cache || this.cache.compiled !== this.compiled || this.cache.transport !== transport) {
      const values = buildTimelineValues(this.compiled.clips, transport, this.compiled.duration, resolveTimelineLoop(this.options.loop).start, this.actions);
      this.cache = { compiled: this.compiled, transport, values };
    }
    return this.cache.values;
  }
  getValues() {
    return this.values;
  }
  play() {
    this.actions.play();
  }
  pause() {
    this.actions.pause();
  }
  replay() {
    this.actions.replay();
  }
  seek(time) {
    this.actions.seek(time);
  }
  /** Reconcile new clips while keeping compatible edits. A key set to undefined clears that option. */
  updateConfig(config, options = {}) {
    const { name, ...rest } = options;
    const wasAutoplay = this.options.autoplay ?? true;
    this.name = name ?? this.name;
    this.parsed = parseTimelineConfig(config);
    this.options = { ...this.options, ...rest };
    if (!this.connected) {
      this.compiled = computeStaticTimeline(this.parsed, DialStore.getValues(this.id));
      this.host.requestUpdate();
      return;
    }
    DialStore.updatePanel(this.id, this.name, this.parsed.dialConfig, void 0, this.registration());
    const autoplay = this.options.autoplay ?? true;
    if (autoplay !== wasAutoplay) {
      if (autoplay) TimelineStore.play(this.id);
      else TimelineStore.pause(this.id);
    }
  }
};
function createDialTimeline(host, name, config, options) {
  return new DialTimelineController(host, name, config, options);
}
var createDialTimelineController = createDialTimeline;

// src/lit/elements.ts
import { ReactiveElement } from "lit";

// src/panel-drag.ts
var PANEL_DRAG_THRESHOLD = 8;
var PANEL_VIEWPORT_MARGIN = 8;
var COLLAPSED_PANEL_SIZE = 42;
var PANEL_WIDTH = 280;
var DRAG_EXCLUSION_SELECTOR = [
  ".dialkit-panel-icon",
  ".dialkit-panel-toolbar",
  "button",
  "input",
  "select",
  "textarea",
  "a",
  '[role="button"]',
  '[contenteditable="true"]'
].join(",");
function getPanelDragHandle(target, panel) {
  if (!(target instanceof Element) || !panel) return null;
  const inner = target.closest(".dialkit-panel-inner");
  if (!inner || !panel.contains(inner)) return null;
  if (inner.getAttribute("data-collapsed") === "true") {
    return inner;
  }
  const header = target.closest(".dialkit-panel-header");
  if (!header || !inner.contains(header)) return null;
  if (target.closest(DRAG_EXCLUSION_SELECTOR)) return null;
  return header;
}
function getPanelDragStart(pointerX, pointerY, panel) {
  const rect = panel.getBoundingClientRect();
  return {
    pointerX,
    pointerY,
    elX: rect.left,
    elY: rect.top,
    width: rect.width
  };
}
function getPanelDragOffset(start, pointerX, pointerY) {
  return clampPanelOffset({
    x: start.elX + pointerX - start.pointerX,
    y: start.elY + pointerY - start.pointerY
  }, start.width);
}
function clampPanelOffset(offset, width = COLLAPSED_PANEL_SIZE, viewportWidth = typeof window !== "undefined" ? window.innerWidth : void 0, viewportHeight = typeof window !== "undefined" ? window.innerHeight : void 0) {
  if (!viewportWidth || !viewportHeight) return offset;
  const minX = PANEL_VIEWPORT_MARGIN - Math.max(0, width - COLLAPSED_PANEL_SIZE);
  const maxX = viewportWidth - COLLAPSED_PANEL_SIZE - PANEL_VIEWPORT_MARGIN;
  const maxY = viewportHeight - COLLAPSED_PANEL_SIZE - PANEL_VIEWPORT_MARGIN;
  return {
    x: Math.max(minX, Math.min(maxX, offset.x)),
    y: Math.max(PANEL_VIEWPORT_MARGIN, Math.min(maxY, offset.y))
  };
}
function hasPanelDragMoved(start, pointerX, pointerY) {
  const dx = pointerX - start.pointerX;
  const dy = pointerY - start.pointerY;
  return Math.hypot(dx, dy) >= PANEL_DRAG_THRESHOLD;
}
function getPanelOriginX(position, offset, viewportWidth = typeof window !== "undefined" ? window.innerWidth : void 0) {
  if (offset && viewportWidth) {
    return offset.x + COLLAPSED_PANEL_SIZE / 2 < viewportWidth / 2 ? "left" : "right";
  }
  return position.endsWith("left") ? "left" : "right";
}
function getPanelOriginY(position, offset, viewportHeight = typeof window !== "undefined" ? window.innerHeight : void 0) {
  if (offset && viewportHeight) {
    return offset.y + COLLAPSED_PANEL_SIZE / 2 < viewportHeight / 2 ? "top" : "bottom";
  }
  return position.startsWith("bottom") ? "bottom" : "top";
}
function getPanelCorner(position, offset, viewportWidth = typeof window !== "undefined" ? window.innerWidth : void 0, viewportHeight = typeof window !== "undefined" ? window.innerHeight : void 0) {
  return `${getPanelOriginY(position, offset, viewportHeight)}-${getPanelOriginX(position, offset, viewportWidth)}`;
}
function blockPanelDragClick(handle) {
  const blocker = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
  };
  handle.addEventListener("click", blocker, { capture: true, once: true });
  window.setTimeout(() => {
    handle.removeEventListener("click", blocker, true);
  }, 0);
}

// src/icons.ts
function iconPaths(icon4) {
  return typeof icon4 === "string" ? [icon4] : icon4;
}
var ICON_CHEVRON = "M6 9.5L12 15.5L18 9.5";
var ICON_CLOSE = "M6 6L18 18M18 6L6 18";
var ICON_CHECK = "M5 12.75L10 19L19 5";
var ICON_PAUSE = [
  "M6.75 3C5.23122 3 4 4.23122 4 5.75V18.25C4 19.7688 5.23122 21 6.75 21H7.25C8.76878 21 10 19.7688 10 18.25V5.75C10 4.23122 8.76878 3 7.25 3H6.75Z",
  "M16.75 3C15.2312 3 14 4.23122 14 5.75V18.25C14 19.7688 15.2312 21 16.75 21H17.25C18.7688 21 20 19.7688 20 18.25V5.75C20 4.23122 18.7688 3 17.25 3H16.75Z"
];
var ICON_PLAY = "M9.24394 2.36758C7.41419 1.18362 5 2.49701 5 4.67639V19.3238C5 21.5032 7.41419 22.8166 9.24394 21.6326L20.5624 14.3089C22.2371 13.2253 22.2372 10.775 20.5624 9.69129L9.24394 2.36758Z";
var ICON_REPLAY = [
  "M12 2.5C17.2466 2.50016 21.5 6.7534 21.5 12C21.5 17.2466 17.2466 21.4998 12 21.5C7.52191 21.5 3.76987 18.4025 2.76465 14.2344C2.63517 13.6975 2.96508 13.1578 3.50195 13.0283C4.03883 12.8988 4.57851 13.2288 4.70801 13.7656C5.5016 17.0563 8.46701 19.5 12 19.5C16.142 19.4998 19.5 16.142 19.5 12C19.5 7.85796 16.142 4.50016 12 4.5C9.32981 4.5 6.98389 5.89541 5.6543 8H7.5C8.05228 8 8.5 8.44772 8.5 9C8.5 9.55228 8.05228 10 7.5 10H3.5C2.94772 10 2.5 9.55228 2.5 9V5C2.5 4.44772 2.94772 4 3.5 4C4.05228 4 4.5 4.44772 4.5 5V6.16797C6.2376 3.93677 8.95063 2.5 12 2.5Z",
  "M10 9.94043C10 9.33379 10.6826 8.97849 11.1797 9.32617L14.1221 11.3857C14.5486 11.6843 14.5486 12.3157 14.1221 12.6143L11.1797 14.6738C10.6826 15.0215 10 14.6662 10 14.0596V9.94043Z"
];
var ICON_TIMELINE = [
  "M18.868 10C20.8517 10.0003 22.2886 11.8914 21.7577 13.8027L20.369 18.8027C20.0083 20.1012 18.826 20.9999 17.4784 21H6.51941C5.17179 21 3.98948 20.1012 3.62878 18.8027L2.24011 13.8027C1.7092 11.8913 3.14603 10.0003 5.12976 10H18.868Z",
  "M18.9989 6.5C19.5511 6.50007 19.9989 6.94776 19.9989 7.5C19.9989 8.05224 19.5511 8.49993 18.9989 8.5H4.9989C4.44661 8.5 3.9989 8.05228 3.9989 7.5C3.9989 6.94772 4.44661 6.5 4.9989 6.5H18.9989Z",
  "M16.9989 3C17.5511 3.00007 17.9989 3.44776 17.9989 4C17.9989 4.55224 17.5511 4.99993 16.9989 5H6.9989C6.44661 5 5.9989 4.55228 5.9989 4C5.9989 3.44772 6.44661 3 6.9989 3H16.9989Z"
];
var ICON_CLIPBOARD = {
  board: "M8 6C8 4.34315 9.34315 3 11 3H13C14.6569 3 16 4.34315 16 6V7H8V6Z",
  sparkle: "M19.2405 16.1852L18.5436 14.3733C18.4571 14.1484 18.241 14 18 14C17.759 14 17.5429 14.1484 17.4564 14.3733L16.7595 16.1852C16.658 16.4493 16.4493 16.658 16.1852 16.7595L14.3733 17.4564C14.1484 17.5429 14 17.759 14 18C14 18.241 14.1484 18.4571 14.3733 18.5436L16.1852 19.2405C16.4493 19.342 16.658 19.5507 16.7595 19.8148L17.4564 21.6267C17.5429 21.8516 17.759 22 18 22C18.241 22 18.4571 21.8516 18.5436 21.6267L19.2405 19.8148C19.342 19.5507 19.5507 19.342 19.8148 19.2405L21.6267 18.5436C21.8516 18.4571 22 18.241 22 18C22 17.759 21.8516 17.5429 21.6267 17.4564L19.8148 16.7595C19.5507 16.658 19.342 16.4493 19.2405 16.1852Z",
  body: "M16 5H17C18.6569 5 20 6.34315 20 8V11M8 5H7C5.34315 5 4 6.34315 4 8V18C4 19.6569 5.34315 21 7 21H12"
};
var ICON_CLIPBOARD_PLAIN = {
  board: ICON_CLIPBOARD.board,
  body: "M16 5H17C18.6569 5 20 6.34315 20 8V18C20 19.6569 18.6569 21 17 21H7C5.34315 21 4 19.6569 4 18V8C4 6.34315 5.34315 5 7 5H8"
};
var ICON_PLUS = ["M5 12H19M12 5V19"];
var ICON_COPY = [
  "M9 11a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z",
  "M5 15a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2"
];
var ICON_PASTE = [
  "M9 3h6v3H9z",
  "M15 4.5h2a2 2 0 0 1 2 2V10",
  "M9 4.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h4",
  "M14 16h7",
  "m18 13 3 3-3 3"
];
var ICON_TRASH = [
  "M5 6.5L5.80734 18.2064C5.91582 19.7794 7.22348 21 8.80023 21H15.1998C16.7765 21 18.0842 19.7794 18.1927 18.2064L19 6.5",
  "M10 11V16",
  "M14 11V16",
  "M3.5 6H20.5",
  "M8.07092 5.74621C8.42348 3.89745 10.0485 2.5 12 2.5C13.9515 2.5 15.5765 3.89745 15.9291 5.74621"
];
var ICON_MORE = ["M5 12h.01", "M12 12h.01", "M19 12h.01"];
var ICON_PENCIL = [
  "M12 20H21",
  "M16.5 3.5C17.3284 2.67157 18.6716 2.67157 19.5 3.5C20.3284 4.32843 20.3284 5.67157 19.5 6.5L7 19L3 20L4 16L16.5 3.5Z"
];
var ICON_LOCK = [
  "M6 11H18C18.5523 11 19 11.4477 19 12V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V12C5 11.4477 5.44772 11 6 11Z",
  "M7 11V7a5 5 0 0 1 10 0v4"
];
var ICON_LOCK_OPEN = [
  ICON_LOCK[0],
  "M7 11V7a5 5 0 0 1 9.9-1"
];
var ICON_RESET = ["M4.5 12a7.5 7.5 0 1 0 2.2-5.3", "M4.5 4.5v3.75h3.75"];
var ICON_PANEL = {
  path: "M6.84766 11.75C6.78583 11.9899 6.75 12.2408 6.75 12.5C6.75 12.7592 6.78583 13.0101 6.84766 13.25H2C1.58579 13.25 1.25 12.9142 1.25 12.5C1.25 12.0858 1.58579 11.75 2 11.75H6.84766ZM14 11.75C14.4142 11.75 14.75 12.0858 14.75 12.5C14.75 12.9142 14.4142 13.25 14 13.25H12.6523C12.7142 13.0101 12.75 12.7592 12.75 12.5C12.75 12.2408 12.7142 11.9899 12.6523 11.75H14ZM3.09766 7.25C3.03583 7.48994 3 7.74075 3 8C3 8.25925 3.03583 8.51006 3.09766 8.75H2C1.58579 8.75 1.25 8.41421 1.25 8C1.25 7.58579 1.58579 7.25 2 7.25H3.09766ZM14 7.25C14.4142 7.25 14.75 7.58579 14.75 8C14.75 8.41421 14.4142 8.75 14 8.75H8.90234C8.96417 8.51006 9 8.25925 9 8C9 7.74075 8.96417 7.48994 8.90234 7.25H14ZM7.59766 2.75C7.53583 2.98994 7.5 3.24075 7.5 3.5C7.5 3.75925 7.53583 4.01006 7.59766 4.25H2C1.58579 4.25 1.25 3.91421 1.25 3.5C1.25 3.08579 1.58579 2.75 2 2.75H7.59766ZM14 2.75C14.4142 2.75 14.75 3.08579 14.75 3.5C14.75 3.91421 14.4142 4.25 14 4.25H13.4023C13.4642 4.01006 13.5 3.75925 13.5 3.5C13.5 3.24075 13.4642 2.98994 13.4023 2.75H14Z",
  circles: [
    { cx: "6", cy: "8", r: "0.998596" },
    { cx: "10.4999", cy: "3.5", r: "0.998657" },
    { cx: "9.75015", cy: "12.5", r: "0.997986" }
  ]
};
var ICON_GRID = [
  "M4 6.5C4 5.11929 5.11929 4 6.5 4H8.5C9.88071 4 11 5.11929 11 6.5V8.5C11 9.88071 9.88071 11 8.5 11H6.5C5.11929 11 4 9.88071 4 8.5V6.5Z",
  "M13 6.5C13 5.11929 14.1193 4 15.5 4H17.5C18.8807 4 20 5.11929 20 6.5V8.5C20 9.88071 18.8807 11 17.5 11H15.5C14.1193 11 13 9.88071 13 8.5V6.5Z",
  "M4 15.5C4 14.1193 5.11929 13 6.5 13H8.5C9.88071 13 11 14.1193 11 15.5V17.5C11 18.8807 9.88071 20 8.5 20H6.5C5.11929 20 4 18.8807 4 17.5V15.5Z",
  "M13 15.5C13 14.1193 14.1193 13 15.5 13H17.5C18.8807 13 20 14.1193 20 15.5V17.5C20 18.8807 18.8807 20 17.5 20H15.5C14.1193 20 13 18.8807 13 17.5V15.5Z"
];
var ICON_APPLY_SOURCE = [
  "M19 9V18C19 19.6569 17.6569 21 16 21H8C6.34315 21 5 19.6569 5 18V6C5 4.34315 6.34315 3 8 3H13L19 9Z",
  "M13 3V7C13 8.10457 13.8954 9 15 9H19",
  "M12 11.5V17",
  "M9.5 14.5L12 17L14.5 14.5"
];
var ICON_LINK = [
  "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1",
  "M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"
];

// src/control-fields.ts
function element(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (el instanceof HTMLButtonElement) el.type = "button";
  return el;
}
function segmentedControl(className, label, options, pick, buttonClassName = "") {
  const root = element("div", `dialkit-segmented ${className}`);
  root.setAttribute("role", "radiogroup");
  root.setAttribute("aria-label", label);
  root.addEventListener("keydown", handleSegmentKey);
  const pill = element("div", "dialkit-segmented-pill");
  pill.setAttribute("aria-hidden", "true");
  root.append(pill);
  const buttons = options.map((option) => {
    const button2 = element("button", `dialkit-segmented-button ${buttonClassName}`.trim(), option.icon ? void 0 : option.label);
    button2.setAttribute("role", "radio");
    if (option.icon) button2.append(option.icon);
    const name = option.ariaLabel ?? (option.icon && option.label);
    if (name) button2.setAttribute("aria-label", name);
    button2.addEventListener("click", () => pick(option.value));
    root.append(button2);
    return button2;
  });
  const width = (button2) => {
    const style = getComputedStyle(button2);
    const inner = parseFloat(style.width);
    if (style.boxSizing === "border-box") return inner;
    return inner + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  };
  const place = (slide) => {
    const index = buttons.findIndex((button2) => button2.dataset.active === "true");
    if (!buttons[index]?.offsetWidth) return;
    const row = getComputedStyle(root);
    const gap = parseFloat(row.columnGap) || 0;
    let left = parseFloat(row.paddingLeft);
    for (const button2 of buttons.slice(0, index)) left += width(button2) + gap;
    if (!slide) pill.style.transition = "none";
    pill.style.left = `${left}px`;
    pill.style.width = `${width(buttons[index])}px`;
    if (!slide) {
      void pill.offsetWidth;
      pill.style.transition = "";
    }
  };
  const observer = new ResizeObserver(() => place(false));
  buttons.forEach((button2) => observer.observe(button2));
  let current2;
  return {
    root,
    buttons,
    set(value) {
      options.forEach((option, i) => {
        const active = option.value === value;
        buttons[i].setAttribute("aria-checked", String(active));
        buttons[i].tabIndex = active ? 0 : -1;
        buttons[i].dataset.active = String(active);
      });
      if (value !== current2) {
        current2 = value;
        place(true);
      }
    },
    disconnect: () => observer.disconnect()
  };
}
function textField(className, label, text, accept) {
  const root = element("label", className);
  const input = element("input", `${className}-input`);
  input.type = "text";
  input.spellcheck = false;
  input.autocomplete = "off";
  input.setAttribute("aria-label", label);
  root.append(input);
  let shown = "";
  const show2 = () => {
    input.value = shown = text();
    input.removeAttribute("aria-invalid");
  };
  const commit = () => {
    if (accept(input.value.trim())) show2();
    else input.setAttribute("aria-invalid", "true");
  };
  input.addEventListener("change", commit);
  input.addEventListener("blur", () => {
    if (input.getAttribute("aria-invalid")) show2();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    }
    if (e.key === "Escape" && input.value !== text()) {
      e.preventDefault();
      e.stopPropagation();
      show2();
    }
  });
  const sync = () => {
    const focused = document.activeElement === input;
    if (focused && input.value !== shown) return;
    const all = input.selectionStart === 0 && input.selectionEnd === input.value.length;
    show2();
    if (focused && all) input.select();
  };
  return { root, input, show: show2, sync };
}
function numberField(options) {
  const { digits, step, read } = options;
  const suffix = options.unit ?? "%";
  const parse = (text) => text ? Number(text.endsWith(suffix) ? text.slice(0, -suffix.length) : text) : NaN;
  const set = (n) => {
    const next = options.limit(Number(n.toFixed(digits)));
    if (next !== Number(read().toFixed(digits))) options.write(next);
    field2.show();
  };
  const field2 = textField(options.className, options.label, () => read().toFixed(digits), (text) => {
    const n = parse(text);
    if (Number.isFinite(n)) set(n);
    return Number.isFinite(n);
  });
  const { input } = field2;
  input.setAttribute("role", "spinbutton");
  input.inputMode = "decimal";
  input.setAttribute("aria-valuemin", String(options.min));
  if (Number.isFinite(options.max)) input.setAttribute("aria-valuemax", String(options.max));
  input.addEventListener("keydown", (e) => {
    if (!["ArrowUp", "ArrowDown"].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    e.stopPropagation();
    const draft = parse(input.value.trim());
    const position = (Number.isFinite(draft) ? draft : read()) / step;
    const steps = e.shiftKey ? 10 : 1;
    set((e.key === "ArrowUp" ? Math.floor(position + 1e-9) + steps : Math.ceil(position - 1e-9) - steps) * step);
  });
  const grips = [options.name, options.unit].map((text) => {
    if (!text) return void 0;
    const grip = element("span", `${options.className}-name`, text);
    grip.setAttribute("aria-hidden", "true");
    let drag;
    let moved = false;
    grip.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      drag = { id: e.pointerId, x: e.clientX, start: read() };
      moved = false;
      grip.setPointerCapture(e.pointerId);
      options.onScrub?.(true);
    });
    grip.addEventListener("pointermove", (e) => {
      if (e.pointerId !== drag?.id) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 3) return;
      moved = true;
      set(drag.start + dx * step * (e.shiftKey ? 10 : 1));
    });
    const end = (e) => {
      if (e.pointerId !== drag?.id) return;
      drag = void 0;
      options.onScrub?.(false);
    };
    grip.addEventListener("pointerup", end);
    grip.addEventListener("lostpointercapture", end);
    grip.addEventListener("click", (e) => {
      if (moved) e.preventDefault();
    });
    return grip;
  });
  if (grips[0]) field2.root.prepend(grips[0]);
  if (grips[1]) field2.root.append(grips[1]);
  return { ...field2, sync: () => {
    input.setAttribute("aria-valuenow", read().toFixed(digits));
    field2.sync();
  } };
}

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

// src/dropdown-position.ts
function getDropdownPosition(trigger, portalRoot, options = {}) {
  const scale = options.scale ?? 1;
  const dropdownHeight = (options.dropdownHeight ?? 0) * scale;
  const gap = (options.gap ?? 4) * scale;
  const { allowAbove = true } = options;
  const triggerRect = trigger.getBoundingClientRect();
  const rootRect = portalRoot.getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewportTop = viewport?.offsetTop ?? 0;
  const viewportLeft = viewport?.offsetLeft ?? 0;
  const viewportHeight = viewport?.height ?? window.innerHeight;
  const viewportWidth = viewport?.width ?? window.innerWidth;
  const margin = 8;
  const spaceBelow = Math.max(0, viewportTop + viewportHeight - triggerRect.bottom - gap - margin);
  const spaceAbove = Math.max(0, triggerRect.top - viewportTop - gap - margin);
  const above = allowAbove && spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
  let maxHeight = Math.min((options.maxHeight ?? 320) * scale, above ? spaceAbove : spaceBelow);
  const height = Math.min(dropdownHeight, maxHeight);
  const width = Math.min(options.width !== void 0 ? options.width * scale : triggerRect.width, Math.max(0, viewportWidth - margin * 2));
  let left = Math.max(viewportLeft + margin, Math.min(triggerRect.left, viewportLeft + viewportWidth - width - margin));
  let top = Math.max(viewportTop + margin, above ? triggerRect.top - height - gap : triggerRect.bottom + gap);
  if (options.preferSide) {
    const sideRect = trigger.closest(".dialkit-panel-inner")?.getBoundingClientRect() ?? triggerRect;
    const before = sideRect.left - width - gap;
    const after = sideRect.right + gap;
    const room = (width + gap) / scale;
    if (sideRect.left - room >= viewportLeft + margin) left = before;
    else if (sideRect.right + room <= viewportLeft + viewportWidth - margin) left = after;
    maxHeight = Math.min((options.maxHeight ?? 480) * scale, viewportHeight - margin * 2);
    top = Math.max(viewportTop + margin, Math.min(triggerRect.top - 32 * scale, viewportTop + viewportHeight - Math.min(dropdownHeight, maxHeight) - margin));
  }
  return {
    top: options.fixed ? top : top - rootRect.top + portalRoot.scrollTop - portalRoot.clientTop,
    left: options.fixed ? left : left - rootRect.left + portalRoot.scrollLeft - portalRoot.clientLeft,
    width,
    above,
    maxHeight
  };
}
function observeDropdownPosition(trigger, update, popup) {
  let frame = 0;
  let disposed = false;
  let previous = "";
  const tick = () => {
    if (disposed) return;
    const floating = popup?.();
    if (floating?.isConnected && floating.style.position === "fixed" && typeof floating.showPopover === "function" && !floating.matches(":popover-open")) {
      floating.setAttribute("popover", "manual");
      floating.showPopover();
    }
    const rect = trigger.getBoundingClientRect();
    const root = getDialKitPortalRoot(trigger)?.getBoundingClientRect();
    const viewport = window.visualViewport;
    const next = [
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      root?.x,
      root?.y,
      popup?.()?.scrollHeight,
      window.innerWidth,
      window.innerHeight,
      viewport?.height,
      viewport?.offsetTop,
      viewport?.offsetLeft
    ].join(",");
    if (next !== previous) {
      previous = next;
      update();
    }
    if (!disposed) frame = requestAnimationFrame(tick);
  };
  tick();
  window.addEventListener("scroll", update, true);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", update, true);
  };
}
function getDialKitPortalRoot(trigger) {
  return trigger?.closest(".dialkit-root") ?? null;
}
function isFloatingControlTarget(target) {
  return target instanceof Element && target.closest(".dialkit-color-popover, .dialkit-image-popover, .dialkit-select-dropdown") !== null;
}
function clipBar(section, clipKey) {
  if (!section) return null;
  for (const bar of Array.from(section.querySelectorAll("[data-clip-key]"))) {
    if (bar.dataset.clipKey === clipKey) return bar;
  }
  return null;
}
function clipAnchorRect(section, clipKey, stepKey) {
  const bar = clipBar(section, clipKey);
  if (!bar) return null;
  const anchor = stepKey && bar.querySelector(`[data-step="${stepKey}"]`) || bar;
  const { left, top, right, bottom, width, height } = anchor.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
}
function returnFocusToClip(section, clipKey) {
  const active = getActiveElement(section) ?? getActiveElement();
  if (active && active !== document.body && !active.closest(".dialkit-timeline-popover")) return;
  clipBar(section, clipKey)?.focus({ preventScroll: true });
}

// src/hints.ts
var HINT_KEY = "h";
var TIP_KEY = "dialkit-hint-tip-seen";
var GAP = 6;
var MARGIN = 8;
var FADE_MS = 120;
var FOCUSABLE = "button, input, select, textarea, [tabindex]";
var ALIGN = ".dialkit-panel-toolbar, .dialkit-panel-section-toolbar";
var HINTS = {
  panel: "Closes the panel to a small button. Click the button to open it again.",
  copy: "Copies the panel's values as text, ready to paste into code.",
  sectionReset: "Sets every control in this section back to its default.",
  saveVersion: "Saves the current values as a new version, with a picture of the page.",
  version: "Switches to this version. Double-click its name to rename it.",
  deleteVersion: "Deletes this version.",
  allVersions: "Shows every version side by side. Click one to switch to it.",
  transitionType: "Easing: a curve over a set duration. Time: a spring set by its duration and bounce. Physics: a spring set by its stiffness, damping and mass.",
  easingDuration: "How long the curve takes, in seconds.",
  springDuration: "How long the spring takes to settle, in seconds.",
  bounce: "How far the motion overshoots and swings back. 0 has no bounce.",
  stiffness: "How hard the spring pulls toward its target. Higher is faster.",
  damping: "How fast the spring slows down. Lower swings more.",
  mass: "How heavy the moving thing is. Higher is slower and swings more.",
  colorPlane: "Drag to change how light and how strong the color is.",
  colorHue: "Drag to change the hue.",
  colorOpacity: "Drag to change how see-through the color is.",
  imageUpload: "Adds an image from your computer.",
  imageClear: "Removes the image."
};
function versionHints(noun = "version") {
  return {
    versions: `Switches to another ${noun}. Rename, lock or delete a ${noun} from the list.`,
    versionActions: `Shows rename, lock and delete for this ${noun}.`
  };
}
var HintStoreClass = class {
  constructor() {
    this.tipSeen = false;
    this.listeners = /* @__PURE__ */ new Set();
  }
  /** True once a hint has shown in this browser, and on the server. */
  isTipSeen() {
    if (this.tipSeen || typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(TIP_KEY) === "1";
    } catch {
      return false;
    }
  }
  /** Called when the key is released after a hint: the tip has done its job. */
  markTipSeen() {
    if (this.tipSeen) return;
    this.tipSeen = true;
    try {
      window.localStorage.setItem(TIP_KEY, "1");
    } catch {
    }
    this.notify();
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify() {
    this.listeners.forEach((listener) => listener());
  }
};
var HintStore = /* @__PURE__ */ new HintStoreClass();
function isEditable(target) {
  const el = target;
  return !!el && (el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");
}
function isHintKey(event) {
  if (event.key?.toLowerCase() !== HINT_KEY) return false;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  if (isEditable(event.target)) return false;
  return !DialStore.resolveShortcutTarget(HINT_KEY);
}
function getHintPosition(row, root, size, viewport) {
  const above = row.top - GAP - size.height >= MARGIN;
  const left = Math.max(MARGIN, Math.min(row.left, viewport.width - size.width - MARGIN));
  const y = above ? row.top - GAP : row.bottom + GAP;
  return { left: left - root.left, y: y - root.top, above };
}
var DIM_AREAS = [
  ".dialkit-color-popover",
  ".dialkit-image-popover",
  ".dialkit-timeline-popover",
  ".dialkit-background-popover",
  ".dialkit-background-shape-menu",
  ".dialkit-panel-inner",
  ".dialkit-folder-root",
  ".dialkit-timeline-dock"
];
function areaOf(row) {
  for (const selector of DIM_AREAS) {
    const area = row.closest(selector);
    if (area) return area;
  }
  if (row.closest('[role="menu"], [role="listbox"]')) return null;
  return row.closest(".dialkit-root");
}
function radiusOf(element10, variable) {
  if (typeof getComputedStyle !== "function") return 0;
  const style = getComputedStyle(element10);
  return Number.parseFloat(variable ? style.getPropertyValue(variable) : style.borderTopLeftRadius) || 0;
}
function scaleOf(element10) {
  const box = element10.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = element10;
  return {
    x: width && Math.abs(box.width - width) >= 1 ? box.width / width : 1,
    y: height && Math.abs(box.height - height) >= 1 ? box.height / height : 1
  };
}
var users = 0;
var stop;
function mountHints() {
  if (typeof document === "undefined") return { destroy() {
  } };
  if (users++ === 0) stop ?? (stop = listen());
  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (--users === 0) queueMicrotask(() => {
        if (users > 0) return;
        stop?.();
        stop = void 0;
      });
    }
  };
}
var rows = /* @__PURE__ */ new WeakMap();
function setHint(row, hint2) {
  if (hint2) row.dataset.hint = hint2;
  else delete row.dataset.hint;
  const hints = rows.get(row);
  if (hint2 && !hints) rows.set(row, mountHints());
  else if (!hint2 && hints) {
    hints.destroy();
    rows.delete(row);
  }
}
function listen() {
  const tooltip = document.createElement("div");
  tooltip.className = "dialkit-hint";
  tooltip.id = "dialkit-hint";
  tooltip.setAttribute("role", "tooltip");
  const dim = document.createElement("div");
  dim.className = "dialkit-hint-dim";
  dim.setAttribute("aria-hidden", "true");
  const hole = document.createElement("div");
  hole.className = "dialkit-hint-dim-hole";
  dim.append(hole);
  const layer2 = document.createElement("div");
  layer2.className = "dialkit-hint-layer";
  layer2.append(dim, tooltip);
  const topLayer = typeof layer2.showPopover === "function";
  if (topLayer) layer2.setAttribute("popover", "manual");
  const raise = () => {
    if (!topLayer || !layer2.isConnected) return;
    if (layer2.matches(":popover-open")) layer2.hidePopover();
    layer2.showPopover();
  };
  let held2 = false;
  let hinted = false;
  let hovered = null;
  let shown = null;
  let area = null;
  let described = null;
  let fading;
  const observer = new ResizeObserver(() => place());
  const mutations = new MutationObserver(() => shown?.dataset.hint ? show2(shown) : hide());
  const rowOf = (target) => {
    if (!(target instanceof Element)) return null;
    const row = target.closest("[data-hint]");
    const menu = target.closest('[role="menu"], [role="listbox"]');
    if (menu && !(row && menu.contains(row))) {
      const trigger = menu.id ? document.querySelector(`[aria-controls="${menu.id}"]`) : null;
      return trigger && !menu.contains(trigger) ? rowOf(trigger) : null;
    }
    return row?.closest(".dialkit-root") ? row : null;
  };
  const describe = (row) => {
    const active = document.activeElement;
    const target = active instanceof HTMLElement && row.contains(active) ? active : row.matches(FOCUSABLE) ? row : row.querySelector(FOCUSABLE);
    if (!target) return;
    described = target;
    const ids = target.getAttribute("aria-describedby");
    target.setAttribute("aria-describedby", ids ? `${ids} ${tooltip.id}` : tooltip.id);
  };
  const undescribe = () => {
    if (!described) return;
    const ids = described.getAttribute("aria-describedby")?.split(" ").filter((id) => id !== tooltip.id).join(" ");
    if (ids) described.setAttribute("aria-describedby", ids);
    else described.removeAttribute("aria-describedby");
    described = null;
  };
  const place = () => {
    if (!shown) return;
    if (!shown.isConnected || !layer2.parentElement) return hide();
    const scale = topLayer ? scaleOf(area ?? shown) : { x: 1, y: 1 };
    layer2.style.transform = scale.x === 1 && scale.y === 1 ? "" : `scale(${scale.x}, ${scale.y})`;
    const origin = layer2.getBoundingClientRect();
    const box = shown.getBoundingClientRect();
    const { left, y, above } = getHintPosition(
      { left: shown.closest(ALIGN)?.getBoundingClientRect().left ?? box.left, top: box.top, bottom: box.bottom },
      origin,
      { width: tooltip.offsetWidth * scale.x, height: tooltip.offsetHeight * scale.y },
      { width: window.innerWidth, height: window.innerHeight }
    );
    const x = left / scale.x;
    const top = y / scale.y;
    tooltip.style.translate = above ? `${x}px calc(${top}px - 100%)` : `${x}px ${top}px`;
    tooltip.toggleAttribute("data-below", !above);
    if (!area) return;
    const outer = area.getBoundingClientRect();
    Object.assign(dim.style, {
      left: `${(outer.left - origin.left) / scale.x}px`,
      top: `${(outer.top - origin.top) / scale.y}px`,
      width: `${outer.width / scale.x}px`,
      height: `${outer.height / scale.y}px`,
      borderRadius: `${radiusOf(area)}px`
    });
    Object.assign(hole.style, {
      transform: `translate(${(box.left - outer.left) / scale.x}px, ${(box.top - outer.top) / scale.y}px)`,
      width: `${box.width / scale.x}px`,
      height: `${box.height / scale.y}px`,
      // A row can be square while the control in it is rounded: then the
      // controls' radius.
      borderRadius: `${radiusOf(shown) || radiusOf(shown, "--dial-radius")}px`
    });
  };
  const settleDim = () => {
    clearTimeout(fading);
    fading = void 0;
    dim.removeAttribute("data-leaving");
  };
  const show2 = (row) => {
    const text = row.dataset.hint;
    if (!text) return;
    settleDim();
    if (row !== shown) {
      shown?.removeAttribute("data-hint-shown");
      undescribe();
      const root = row.closest(".dialkit-root");
      if (layer2.parentElement !== root) {
        tooltip.removeAttribute("data-open");
        dim.removeAttribute("data-open");
        root.append(layer2);
        raise();
      }
      const next = areaOf(row);
      if (next !== area) {
        area?.removeAttribute("data-hinting");
        dim.removeAttribute("data-open");
      }
      area = next;
      shown = row;
      row.setAttribute("data-hint-shown", "");
      describe(row);
      observer.disconnect();
      mutations.disconnect();
      mutations.observe(row, { attributes: true, attributeFilter: ["data-hint"] });
      for (const box of [row, row.closest(".dialkit-folder-root") ?? root, row.closest(".dialkit-panel-inner"), area]) {
        if (box) observer.observe(box);
      }
    }
    tooltip.textContent = text;
    place();
    if (!tooltip.hasAttribute("data-open")) {
      tooltip.getBoundingClientRect();
      tooltip.setAttribute("data-open", "");
    }
    if (area && !dim.hasAttribute("data-open")) {
      hole.getBoundingClientRect();
      dim.setAttribute("data-open", "");
    }
    area?.setAttribute("data-hinting", "");
    hinted = true;
  };
  const hide = () => {
    if (!shown) return;
    shown.removeAttribute("data-hint-shown");
    undescribe();
    observer.disconnect();
    mutations.disconnect();
    tooltip.removeAttribute("data-open");
    if (dim.hasAttribute("data-open")) {
      dim.removeAttribute("data-open");
      dim.setAttribute("data-leaving", "");
      fading = setTimeout(settleDim, FADE_MS);
    }
    area?.removeAttribute("data-hinting");
    shown = null;
    area = null;
  };
  const release = () => {
    if (!held2) return;
    held2 = false;
    hide();
    if (hinted) HintStore.markTipSeen();
    hinted = false;
  };
  const handleKeyDown = (event) => {
    if (held2 || !isHintKey(event)) return;
    held2 = true;
    const row = (hovered?.isConnected ? hovered : null) ?? rowOf(document.activeElement);
    if (row) show2(row);
  };
  const handleKeyUp = (event) => {
    if (event.key?.toLowerCase() === HINT_KEY) release();
  };
  const handlePointerOver = (event) => {
    hovered = rowOf(event.target);
    if (!held2) return;
    if (hovered) show2(hovered);
    else if (!(event.target instanceof Node && shown && (shown.closest(".dialkit-panel") ?? area)?.contains(event.target))) hide();
  };
  const handlePointerOut = (event) => {
    if (event.relatedTarget) return;
    hovered = null;
    hide();
  };
  const handleFocusIn = (event) => {
    const row = rowOf(event.target);
    if (held2 && row) show2(row);
  };
  const handleToggle = (event) => {
    if (event.target !== layer2 && event.newState === "open" && layer2.matches(":popover-open")) raise();
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") release();
  };
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", release);
  window.addEventListener("resize", place);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  document.addEventListener("pointerover", handlePointerOver);
  document.addEventListener("pointerout", handlePointerOut);
  document.addEventListener("focusin", handleFocusIn);
  document.addEventListener("scroll", place, { capture: true, passive: true });
  if (topLayer) document.addEventListener("toggle", handleToggle, true);
  return () => {
    release();
    settleDim();
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    window.removeEventListener("blur", release);
    window.removeEventListener("resize", place);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    document.removeEventListener("pointerover", handlePointerOver);
    document.removeEventListener("pointerout", handlePointerOut);
    document.removeEventListener("focusin", handleFocusIn);
    document.removeEventListener("scroll", place, { capture: true });
    document.removeEventListener("toggle", handleToggle, true);
    observer.disconnect();
    mutations.disconnect();
    layer2.remove();
  };
}

// src/color-control.ts
var FORMATS = [
  { value: "hex", label: "Hex" },
  { value: "rgb", label: "RGB" },
  { value: "hsl", label: "HSL" },
  { value: "oklch", label: "OKLCH" },
  { value: "p3", label: "P3", ariaLabel: "Display P3" }
];
var PICKER_HINTS = {
  format: "Shows the color as hex, RGB, HSL, OKLCH or P3.",
  fields: "Type a value, or drag a letter or the % to change it.",
  eyedropper: "Picks a color from anywhere on the screen."
};
var OPACITY = { name: "%", label: "Opacity", max: 100, step: 1, digits: 0 };
function element2(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (el instanceof HTMLButtonElement) el.type = "button";
  return el;
}
function eyedropperIcon() {
  const svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg2.setAttribute("viewBox", "0 0 24 24");
  svg2.setAttribute("fill", "none");
  svg2.setAttribute("stroke", "currentColor");
  svg2.setAttribute("stroke-width", "2");
  svg2.setAttribute("stroke-linecap", "round");
  svg2.setAttribute("stroke-linejoin", "round");
  svg2.setAttribute("aria-hidden", "true");
  for (const d of ["m2 22 1-1h3l9-9", "M3 21v-3l9-9", "m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"]) {
    const path = document.createElementNS(svg2.namespaceURI, "path");
    path.setAttribute("d", d);
    svg2.append(path);
  }
  return svg2;
}
function hsvChannels(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
}
function hslChannels(h, s, l) {
  const k = s * Math.min(l, 1 - l);
  const f = (n) => {
    const t = (n + h / 30) % 12;
    return l - k * Math.max(-1, Math.min(t - 3, 9 - t, 1));
  };
  return [f(0), f(8), f(4)];
}
function mountColorControl(host, initial, presentation = "popover") {
  const inline = presentation === "inline";
  let props = initial;
  let color = parseColor(props.value) ?? { l: 0, c: 0, h: 0, a: 1 };
  let format = colorFormat(props.value);
  let popup;
  let stopPosition;
  let paintFrame = 0;
  let stopFormats;
  let eyedropperAbort;
  let updatePicker = () => {
  };
  const row = element2("div", "dialkit-color-control");
  const label = element2("span", "dialkit-color-label");
  const inputs = element2("div", "dialkit-color-inputs");
  const valueInput = element2("input", "dialkit-color-value");
  valueInput.type = "text";
  valueInput.spellcheck = false;
  valueInput.autocomplete = "off";
  const swatch = element2("button", "dialkit-color-swatch");
  swatch.setAttribute("aria-haspopup", "dialog");
  swatch.setAttribute("aria-expanded", "false");
  inputs.append(valueInput, swatch);
  row.append(label, inputs);
  host.append(row);
  if (inline) row.style.display = "none";
  const render = () => {
    label.textContent = props.label;
    setHint(row, props.hint);
    valueInput.setAttribute("aria-label", `${props.label} color value`);
    if (getActiveElement(valueInput) !== valueInput) valueInput.value = props.value;
    swatch.style.setProperty("--dial-color", props.value);
    swatch.setAttribute("aria-label", `Pick ${props.label.toLowerCase()} color`);
    updatePicker();
  };
  const commit = (next, nextFormat = format) => {
    format = nextFormat;
    color = format === "oklch" ? next : fitGamut(next, formatGamut(format));
    const value = formatColor(color, format);
    props = { ...props, value };
    render();
    props.onChange(value);
  };
  const acceptText = (input) => {
    const parsed = parseColor(input.value);
    if (!parsed) {
      input.setAttribute("aria-invalid", "true");
      return false;
    }
    input.removeAttribute("aria-invalid");
    color = parsed;
    format = colorFormat(input.value);
    const value = input.value.trim();
    props = { ...props, value };
    render();
    props.onChange(value);
    return true;
  };
  valueInput.addEventListener("focus", () => valueInput.select());
  valueInput.addEventListener("change", () => acceptText(valueInput));
  valueInput.addEventListener("blur", () => {
    if (valueInput.getAttribute("aria-invalid")) {
      valueInput.value = props.value;
      valueInput.removeAttribute("aria-invalid");
    }
  });
  valueInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      if (acceptText(valueInput)) valueInput.blur();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      valueInput.value = props.value;
      valueInput.removeAttribute("aria-invalid");
      valueInput.blur();
    }
    e.stopPropagation();
  });
  const close2 = (restoreFocus = false) => {
    stopPosition?.();
    stopPosition = void 0;
    cancelAnimationFrame(paintFrame);
    if (popup) popup.querySelectorAll("[data-hint]").forEach((part) => setHint(part, void 0));
    stopFormats?.();
    stopFormats = void 0;
    eyedropperAbort?.abort();
    eyedropperAbort = void 0;
    popup?.remove();
    popup = void 0;
    updatePicker = () => {
    };
    delete row.dataset.open;
    swatch.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside);
    stopFocus?.();
    stopFocus = void 0;
    if (restoreFocus) swatch.focus({ preventScroll: true });
  };
  let stopFocus;
  const outside = (e) => {
    if (!eventWithin(e, popup, row)) close2();
  };
  const open = () => {
    if (popup) {
      if (!inline) close2();
      return;
    }
    const root = inline ? host : getDialKitPortalRoot(host) ?? host;
    popup = element2("div", "dialkit-color-popover");
    popup.dataset.presentation = presentation;
    popup.style.position = inline ? "static" : "fixed";
    popup.setAttribute("role", inline ? "group" : "dialog");
    popup.setAttribute("aria-label", `${props.label} color picker`);
    const plane = element2("div", "dialkit-color-plane");
    plane.setAttribute("role", "group");
    plane.tabIndex = 0;
    let canvas = element2("canvas", "dialkit-color-canvas");
    canvas.width = 252;
    canvas.height = 160;
    canvas.setAttribute("aria-hidden", "true");
    const marker = element2("span", "dialkit-color-marker");
    marker.setAttribute("aria-hidden", "true");
    plane.append(canvas, marker);
    setHint(plane, HINTS.colorPlane);
    const tracks = element2("div", "dialkit-color-tracks");
    function track(name, max, step, className, hint2) {
      const line = element2("label", "dialkit-color-track-row");
      const input = element2("input", `dialkit-color-track ${className}`);
      input.type = "range";
      input.min = "0";
      input.max = String(max);
      input.step = String(step);
      input.setAttribute("aria-label", name);
      line.append(input);
      tracks.append(line);
      setHint(line, hint2);
      return input;
    }
    const hue = track("Hue", 360, 0.1, "dialkit-color-hue", HINTS.colorHue);
    const opacity = track("Opacity", 100, 1, "dialkit-color-opacity", HINTS.colorOpacity);
    hue.addEventListener("input", () => {
      const at = handle();
      commit(colorAt(at.x, at.y, Number(hue.value)));
    });
    opacity.addEventListener("input", () => commit({ ...color, a: Number(opacity.value) / 100 }));
    const formatRow = element2("div", "dialkit-labeled-control dialkit-color-format-row");
    const formats = segmentedControl("dialkit-color-formats", "Color format", FORMATS, (f) => commit(color, f), "dialkit-color-format");
    formatRow.append(formats.root);
    stopFormats = formats.disconnect;
    setHint(formats.root, PICKER_HINTS.format);
    const fieldsRow = element2("div", "dialkit-color-fields-row");
    const fields = element2("div", "dialkit-color-fields");
    setHint(fields, PICKER_HINTS.fields);
    const EyeDropper = window.EyeDropper;
    if (EyeDropper) {
      const eyedropper = element2("button", "dialkit-color-eyedropper");
      eyedropper.setAttribute("aria-label", "Pick a color from the screen");
      setHint(eyedropper, PICKER_HINTS.eyedropper);
      eyedropper.append(eyedropperIcon());
      eyedropper.addEventListener("click", async () => {
        eyedropperAbort?.abort();
        const abort = eyedropperAbort = new AbortController();
        try {
          const picked = parseColor((await new EyeDropper().open({ signal: abort.signal })).sRGBHex);
          if (picked && !abort.signal.aborted) commit({ ...picked, a: color.a });
        } catch {
        }
        if (eyedropperAbort === abort) eyedropperAbort = void 0;
      });
      fieldsRow.append(eyedropper);
    }
    fieldsRow.append(fields);
    let fieldsFormat;
    let syncFields = [];
    let typed;
    const channelKey = () => formatColor({ ...color, a: 1 }, format);
    const channelValues = (f) => typed?.key === channelKey() ? typed.values : colorChannels(color, f);
    const channelField = (channel, label2, read, write) => {
      const field2 = numberField({
        className: "dialkit-color-field",
        label: label2,
        // Opacity's % follows its number; a channel's letter leads.
        ...channel === OPACITY ? { unit: channel.name } : { name: channel.name },
        min: 0,
        max: channel.max,
        step: channel.step,
        digits: channel.digits,
        limit: (n) => clampChannel(channel, n),
        read,
        write
      });
      field2.root.dataset.channel = channel.label.toLowerCase();
      return field2;
    };
    const hexField = () => {
      const field2 = textField("dialkit-color-field", "Hex value", () => formatColor({ ...color, a: 1 }, "hex"), (text) => {
        const hex = text.replace(/^#?/, "#");
        if (/^#[\da-f]+$/i.test(hex)) {
          const parsed2 = parseColor(hex);
          if (!parsed2) return false;
          const next = { ...parsed2, a: hex.length === 5 || hex.length === 9 ? parsed2.a : color.a };
          if (formatColor(next, "hex") !== formatColor(color, "hex")) commit(next);
          return true;
        }
        const parsed = parseColor(text);
        if (parsed) commit(parsed, colorFormat(text));
        return !!parsed;
      });
      field2.root.dataset.channel = "hex";
      return field2;
    };
    const opacityField = channelField(OPACITY, "Alpha percentage", () => color.a * 100, (n) => commit({ ...color, a: n / 100 }));
    fields.append(opacityField.root);
    let channelFields = [];
    const buildFields = () => {
      const f = format;
      const mode = FORMATS.find((option) => option.value === f);
      const channels = f === "hex" ? [hexField()] : COLOR_CHANNELS[f].map((channel, i) => channelField(channel, `${mode.ariaLabel ?? mode.label} ${channel.label}`, () => channelValues(f)[i], (n) => {
        const values = channelValues(f).slice();
        values[i] = n;
        const converted = channelsToColor(values, f, color.a);
        const next = f === "oklch" || f === "hsl" || converted.c > 1e-7 ? converted : { ...converted, h: color.h };
        typed = { key: formatColor({ ...next, a: 1 }, f), values };
        commit(next);
      }));
      fieldsFormat = f;
      syncFields = [...channels, opacityField].map((field2) => field2.sync);
      const focused = channelFields.findIndex((field2) => field2.input === getActiveElement(field2.input));
      channelFields.forEach((field2) => field2.root.remove());
      opacityField.root.before(...channels.map((field2) => field2.root));
      channelFields = channels;
      if (focused >= 0) {
        const field2 = channels[focused] ?? channels[0];
        field2.show();
        field2.input.focus({ preventScroll: true });
        field2.input.select();
      }
    };
    const planeKind = () => format === "oklch" ? "oklch" : format === "hsl" ? "hsl" : "hsv";
    const gamut = () => formatGamut(format);
    const PLANE_LABEL = {
      hsv: "Color field; use arrow keys to adjust saturation and brightness",
      hsl: "Color field; use arrow keys to adjust saturation and lightness",
      oklch: "Color field; use arrow keys to adjust chroma and lightness"
    };
    let saturation = 0;
    const planeHue = () => planeKind() === "oklch" ? color.h : planeKind() === "hsl" ? colorChannels(color, "hsl")[0] : colorToHsv(color, gamut())[0];
    const handle = () => {
      if (planeKind() === "hsv") {
        const [, s, v] = colorToHsv(color, gamut());
        if (v > 0) saturation = s;
        return { x: saturation, y: 1 - v };
      }
      if (planeKind() === "hsl") {
        const [, s, l] = colorChannels(color, "hsl");
        if (l > 0 && l < 100) saturation = s / 100;
        return { x: saturation, y: 1 - l / 100 };
      }
      const max = maxChroma(color.l, color.h, gamut());
      if (max > 0) saturation = clamp(color.c / max);
      return { x: saturation, y: 1 - color.l };
    };
    const colorAt = (x, y, h = planeHue()) => {
      saturation = x;
      if (planeKind() === "hsv") return hsvToColor(h, x, 1 - y, color.a, gamut());
      if (planeKind() === "hsl") return channelsToColor([h, x * 100, (1 - y) * 100], "hsl", color.a);
      return { ...color, l: 1 - y, c: x * maxChroma(1 - y, h, gamut()), h };
    };
    let lastPaint = "";
    let lastHueTrack = "";
    let ctx = null;
    let ctxGamut;
    let canvasSpace = "srgb";
    const context = (space) => {
      if (ctxGamut === space) return ctx;
      if (ctxGamut) {
        const next = canvas.cloneNode();
        canvas.replaceWith(next);
        canvas = next;
      }
      ctxGamut = space;
      ctx = canvas.getContext("2d", { colorSpace: space === "p3" ? "display-p3" : "srgb" });
      canvasSpace = ctx?.getContextAttributes?.().colorSpace === "display-p3" ? "p3" : "srgb";
      return ctx;
    };
    const paint = () => {
      const kind = planeKind(), space = gamut(), h = planeHue();
      const key = `${kind}:${space}:${h}`;
      if (key === lastPaint) return;
      const target = context(space);
      if (!target) return;
      lastPaint = key;
      const pixels = target.createImageData(canvas.width, canvas.height);
      for (let y = 0; y < canvas.height; y++) {
        const t = 1 - y / (canvas.height - 1);
        const max = kind === "oklch" ? maxChroma(t, h, space) : 0;
        for (let x = 0; x < canvas.width; x++) {
          const u = x / (canvas.width - 1);
          const rgb = kind === "hsv" && canvasSpace === space ? hsvChannels(h, u, t) : kind === "hsl" && canvasSpace === "srgb" ? hslChannels(h, u, t) : colorToRgb(kind === "hsv" ? hsvToColor(h, u, t, 1, space) : kind === "hsl" ? channelsToColor([h, u * 100, t * 100], "hsl") : { l: t, c: u * max, h, a: 1 }, canvasSpace);
          const index = (y * canvas.width + x) * 4;
          rgb.forEach((n, i) => {
            pixels.data[index + i] = Math.round(clamp(n) * 255);
          });
          pixels.data[index + 3] = 255;
        }
      }
      target.putImageData(pixels, 0, 0);
    };
    const hueTrack = (at) => {
      const kind = planeKind(), space = gamut();
      const stops = Array.from({ length: 73 }, (_, i) => {
        const h = i * 5;
        if (kind === "hsl") return `hsl(${h} ${(at.x * 100).toFixed(2)}% ${((1 - at.y) * 100).toFixed(2)}%)`;
        if (kind === "hsv") return formatColor(hsvToColor(h, at.x, 1 - at.y, 1, space), space === "p3" ? "p3" : "rgb");
        return formatColor({ l: color.l, c: at.x * maxChroma(color.l, h, space), h, a: 1 }, "oklch");
      });
      const interpolation = kind === "oklch" ? " in oklab" : space === "p3" ? " in display-p3" : "";
      return `linear-gradient(to right${interpolation}, ${stops.join(", ")})`;
    };
    updatePicker = () => {
      popup?.setAttribute("aria-label", `${props.label} color picker`);
      plane.setAttribute("aria-label", PLANE_LABEL[planeKind()]);
      const at = handle();
      const h = planeHue();
      marker.style.left = `${at.x * 100}%`;
      marker.style.top = `${at.y * 100}%`;
      marker.style.background = formatColor({ ...color, a: 1 }, "oklch");
      hue.value = String(h);
      opacity.value = String(color.a * 100);
      hue.setAttribute("aria-valuetext", `${Math.round(h)} degrees`);
      opacity.setAttribute("aria-valuetext", `${Math.round(color.a * 100)} percent`);
      const hueTrackKey = `${planeKind()}:${gamut()}:${at.x.toFixed(5)}:${at.y.toFixed(5)}:${color.l.toFixed(5)}`;
      if (hueTrackKey !== lastHueTrack) {
        lastHueTrack = hueTrackKey;
        hue.style.setProperty("--dial-color-track-bg", hueTrack(at));
      }
      hue.style.setProperty("--dial-color-thumb", formatColor({ ...color, a: 1 }, "oklch"));
      opacity.style.setProperty("--dial-color-thumb", formatColor(color, "oklch"));
      opacity.style.setProperty("--dial-color-opaque", formatColor({ ...color, a: 1 }, "oklch"));
      formats.set(format);
      if (fieldsFormat !== format) buildFields();
      syncFields.forEach((sync) => sync());
      cancelAnimationFrame(paintFrame);
      paintFrame = requestAnimationFrame(paint);
    };
    const move = (e) => {
      const rect = plane.getBoundingClientRect();
      commit(colorAt(clamp((e.clientX - rect.left) / rect.width), clamp((e.clientY - rect.top) / rect.height)));
    };
    plane.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      plane.focus({ preventScroll: true });
      plane.setPointerCapture(e.pointerId);
      move(e);
    });
    plane.addEventListener("keydown", (e) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.01;
      const at = handle();
      const x = clamp(at.x + (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0));
      const y = clamp(at.y + (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0));
      commit(colorAt(x, y));
    });
    plane.addEventListener("pointermove", (e) => {
      if (plane.hasPointerCapture(e.pointerId)) move(e);
    });
    plane.addEventListener("pointerup", (e) => {
      if (plane.hasPointerCapture(e.pointerId)) plane.releasePointerCapture(e.pointerId);
    });
    popup.addEventListener("keydown", (e) => {
      if (inline) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close2(true);
      }
      if (e.key === "Tab") {
        const first = formats.buttons.find((button2) => button2.tabIndex === 0);
        const active = getActiveElement(opacityField.input);
        if (e.shiftKey && active === first || !e.shiftKey && active === opacityField.input) {
          swatch.focus({ preventScroll: true });
          close2();
        }
      }
      if (!isHintKey(e)) e.stopPropagation();
    });
    popup.append(formatRow, plane, tracks, fieldsRow);
    root.append(popup);
    const updatePosition = () => {
      if (!popup) return;
      if (!host.isConnected || row.getClientRects().length === 0) {
        close2();
        return;
      }
      const p = getDropdownPosition(row, root, { dropdownHeight: popup.scrollHeight + 2, width: 280, maxHeight: 480, preferSide: true, fixed: true, gap: 8 });
      Object.assign(popup.style, { left: `${p.left}px`, top: `${p.top}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px`, transformOrigin: p.above ? "bottom" : "top" });
    };
    updatePicker();
    if (inline) return;
    stopPosition = observeDropdownPosition(row, updatePosition, () => popup);
    row.dataset.open = "true";
    swatch.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", outside);
    stopFocus = onFocusOutside([popup, row], () => close2());
    formats.buttons.find((button2) => button2.getAttribute("aria-checked") === "true")?.focus({ preventScroll: true });
  };
  swatch.addEventListener("click", open);
  render();
  if (inline) open();
  return {
    update(next) {
      const parsed = parseColor(next.value);
      if (parsed && next.value !== props.value) {
        color = { ...parsed, h: parsed.c < 1e-7 && colorFormat(next.value) !== "hsl" ? color.h : parsed.h };
        format = colorFormat(next.value);
      }
      props = next;
      render();
    },
    /** Closes the popover picker. */
    close() {
      if (!inline) close2();
    },
    destroy() {
      close2();
      setHint(row, void 0);
      row.remove();
    }
  };
}

// src/image-control.ts
var imageControlId = 0;
var MAX_FILE_SIZE = 10 * 1024 * 1024;
function element3(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (tag === "button") el.type = "button";
  return el;
}
function icon(kind) {
  const svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg2.setAttribute("viewBox", "0 0 24 24");
  svg2.setAttribute("fill", "none");
  svg2.setAttribute("stroke", "currentColor");
  svg2.setAttribute("stroke-width", "1.5");
  svg2.setAttribute("stroke-linecap", "round");
  svg2.setAttribute("stroke-linejoin", "round");
  svg2.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg2.namespaceURI, "path");
  path.setAttribute("d", kind === "upload" ? "M12 16V3m-4 4 4-4 4 4M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" : "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 13 5-5 4 4 3-3 6 6M15 7h.01");
  svg2.append(path);
  return svg2;
}
function imageLabel(value) {
  if (!value) return "No image";
  if (value.startsWith("data:") || value.startsWith("blob:")) return "Uploaded image";
  const name = value.split(/[?#]/)[0].split("/").filter(Boolean).pop();
  try {
    return name ? decodeURIComponent(name) : "Image";
  } catch {
    return name || "Image";
  }
}
function imageOptions(options = [], uploaded = [], value = "") {
  const unique = /* @__PURE__ */ new Map();
  for (const option of [...options, ...uploaded]) {
    const item = typeof option === "string" ? { value: option, label: imageLabel(option) } : option;
    if (item.value && !unique.has(item.value)) unique.set(item.value, item);
  }
  if (value && !unique.has(value)) unique.set(value, { value, label: imageLabel(value) });
  return [...unique.values()];
}
function preview(className) {
  const frame = element3("span", `dialkit-image-frame ${className}`);
  const fallback = element3("span", "dialkit-image-fallback");
  fallback.append(icon("image"));
  const img = element3("img", "dialkit-image-img");
  img.alt = "";
  img.draggable = false;
  img.decoding = "async";
  img.hidden = true;
  frame.append(fallback, img);
  let current2;
  img.addEventListener("load", () => {
    img.hidden = false;
    fallback.hidden = true;
  });
  img.addEventListener("error", () => {
    img.hidden = true;
    fallback.hidden = false;
  });
  return {
    frame,
    update(value) {
      if (value === current2) return;
      current2 = value;
      img.hidden = true;
      fallback.hidden = false;
      if (value) img.src = value;
      else img.removeAttribute("src");
    }
  };
}
function mountImageControl(host, initial, presentation = "popover") {
  const inline = presentation === "inline";
  let props = initial;
  const uploaded = [];
  let popup;
  let stopPosition;
  let updatePicker = () => {
  };
  let resetUpload = () => {
  };
  let reader;
  let uploadRequest = 0;
  const popupId = `dialkit-image-picker-${++imageControlId}`;
  const trigger = element3("button", "dialkit-image-control");
  const label = element3("span", "dialkit-image-label");
  const name = element3("span", "dialkit-image-value");
  const thumbnail2 = preview("dialkit-image-thumbnail");
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.append(label, name, thumbnail2.frame);
  const fileInput = element3("input", "dialkit-image-file");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.hidden = true;
  host.append(trigger, fileInput);
  if (inline) trigger.style.display = "none";
  const choices = () => imageOptions(props.options, uploaded, props.value);
  const render = () => {
    label.textContent = props.label;
    setHint(trigger, props.hint);
    name.textContent = choices().find((item) => item.value === props.value)?.label ?? "No image";
    trigger.setAttribute("aria-label", `Choose ${props.label.toLowerCase()} image: ${name.textContent}`);
    thumbnail2.update(props.value);
    updatePicker();
  };
  const commit = (value) => {
    props = { ...props, value };
    render();
    props.onChange(value);
  };
  const close2 = (restoreFocus = false) => {
    uploadRequest++;
    reader?.abort();
    reader = void 0;
    fileInput.onchange = null;
    stopPosition?.();
    stopPosition = void 0;
    if (popup) popup.querySelectorAll("[data-hint]").forEach((part) => setHint(part, void 0));
    popup?.remove();
    popup = void 0;
    updatePicker = () => {
    };
    resetUpload = () => {
    };
    delete trigger.dataset.open;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-controls");
    document.removeEventListener("pointerdown", outside);
    stopFocus?.();
    stopFocus = void 0;
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };
  let stopFocus;
  const outside = (event) => {
    if (!eventWithin(event, popup, trigger, fileInput)) close2();
  };
  const open = () => {
    if (popup) {
      if (!inline) close2();
      return;
    }
    const root = inline ? host : getDialKitPortalRoot(host) ?? host;
    popup = element3("div", "dialkit-image-popover");
    popup.dataset.presentation = presentation;
    popup.style.position = inline ? "static" : "fixed";
    popup.id = popupId;
    popup.setAttribute("role", inline ? "group" : "dialog");
    const heading = element3("div", "dialkit-image-heading");
    const title = element3("span", "dialkit-image-title");
    const clear = element3("button", "dialkit-image-clear", "Remove");
    clear.addEventListener("click", () => {
      commit("");
      if (!inline) close2(true);
    });
    heading.append(title, clear);
    setHint(clear, HINTS.imageClear);
    const grid = element3("div", "dialkit-image-grid");
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Available images");
    const empty = element3("div", "dialkit-image-empty", "Choose an image to get started.");
    const upload = element3("button", "dialkit-button dialkit-image-upload");
    const uploadText = element3("span", "", "Upload image");
    upload.append(icon("upload"), uploadText);
    setHint(upload, HINTS.imageUpload);
    const status = element3("div", "dialkit-image-status");
    status.setAttribute("role", "status");
    status.hidden = true;
    upload.addEventListener("click", () => {
      if (!busy) fileInput.click();
    });
    let buttons = [];
    let previousItems = [];
    let busy = false;
    const setBusy = (next) => {
      busy = next;
      upload.setAttribute("aria-disabled", String(next));
      uploadText.textContent = next ? "Loading image\u2026" : "Upload image";
      grid.setAttribute("aria-busy", String(next));
    };
    resetUpload = () => {
      uploadRequest++;
      reader?.abort();
      reader = void 0;
      setBusy(false);
      status.hidden = true;
    };
    const acceptFile = (file) => {
      if (busy) return;
      status.hidden = true;
      if (!file.type.startsWith("image/") || file.size > MAX_FILE_SIZE) {
        status.textContent = file.size > MAX_FILE_SIZE ? "Choose an image smaller than 10 MB." : "Choose an image file, such as PNG, JPG, WebP, GIF, or SVG.";
        status.hidden = false;
        return;
      }
      const request2 = ++uploadRequest;
      setBusy(true);
      const fail = () => {
        if (request2 !== uploadRequest) return;
        setBusy(false);
        status.textContent = "This image could not be opened. Try another file.";
        status.hidden = false;
      };
      reader = new FileReader();
      reader.addEventListener("error", fail);
      reader.addEventListener("load", () => {
        if (request2 !== uploadRequest) return;
        const value = reader?.result;
        reader = void 0;
        if (typeof value !== "string") {
          fail();
          return;
        }
        const check = new Image();
        check.onerror = fail;
        check.onload = () => {
          if (request2 !== uploadRequest) return;
          setBusy(false);
          if (!uploaded.some((item) => item.value === value)) uploaded.push({ value, label: file.name });
          commit(value);
          buttons.find((button2) => button2.getAttribute("aria-pressed") === "true")?.focus({ preventScroll: true });
        };
        check.src = value;
      });
      reader.readAsDataURL(file);
    };
    fileInput.onchange = () => {
      const file = fileInput.files?.[0];
      fileInput.value = "";
      if (file) acceptFile(file);
    };
    popup.addEventListener("dragover", (event) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      popup.dataset.dragging = "true";
    });
    popup.addEventListener("dragleave", (event) => {
      if (!popup?.contains(event.relatedTarget)) delete popup.dataset.dragging;
    });
    popup.addEventListener("drop", (event) => {
      event.preventDefault();
      delete popup.dataset.dragging;
      const file = event.dataTransfer?.files[0];
      if (file) acceptFile(file);
    });
    grid.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const index = buttons.indexOf(getActiveElement(grid));
      if (index < 0) return;
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "ArrowDown" ? index + columns : event.key === "ArrowUp" ? index - columns : event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : void 0;
      if (next === void 0) return;
      event.preventDefault();
      const button2 = buttons[Math.max(0, Math.min(buttons.length - 1, next))];
      buttons.forEach((item) => {
        item.tabIndex = item === button2 ? 0 : -1;
      });
      button2.focus({ preventScroll: true });
      button2.scrollIntoView({ block: "nearest" });
    });
    popup.addEventListener("keydown", (event) => {
      if (inline) return;
      if (!isHintKey(event)) event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        close2(true);
      }
      if (event.key === "Tab") {
        const first = clear.hidden ? buttons.find((button2) => button2.tabIndex === 0) ?? upload : clear;
        const active = getActiveElement(upload);
        if (event.shiftKey && active === first || !event.shiftKey && active === upload) {
          const next = adjacentTabStop(trigger, event.shiftKey);
          close2(true);
          if (next) {
            event.preventDefault();
            next.focus();
          }
        }
      }
    });
    updatePicker = () => {
      popup?.setAttribute("aria-label", `${props.label} image picker`);
      title.textContent = props.label;
      clear.hidden = !props.value;
      clear.setAttribute("aria-label", `Remove ${props.label.toLowerCase()} image`);
      const items = choices();
      empty.hidden = items.length > 0;
      grid.hidden = items.length === 0;
      if (items.length !== previousItems.length || items.some((item, i) => item.value !== previousItems[i].value || item.label !== previousItems[i].label)) {
        const focusedIndex = buttons.indexOf(getActiveElement(grid));
        previousItems = items;
        buttons = items.map((item) => {
          const button2 = element3("button", "dialkit-image-option");
          button2.setAttribute("aria-label", item.label);
          const thumb = preview("dialkit-image-option-preview");
          thumb.update(item.value);
          button2.append(thumb.frame);
          button2.addEventListener("click", () => {
            resetUpload();
            commit(item.value);
          });
          return button2;
        });
        grid.replaceChildren(...buttons);
        if (focusedIndex >= 0) buttons[Math.min(focusedIndex, buttons.length - 1)]?.focus({ preventScroll: true });
      }
      const selected = items.findIndex((item) => item.value === props.value);
      buttons.forEach((button2, index) => {
        button2.setAttribute("aria-pressed", String(index === selected));
        button2.tabIndex = index === Math.max(0, selected) ? 0 : -1;
      });
    };
    popup.append(heading, grid, empty, upload, status);
    root.append(popup);
    render();
    const position = () => {
      if (!popup) return;
      if (!host.isConnected || trigger.getClientRects().length === 0) {
        close2();
        return;
      }
      const p = getDropdownPosition(trigger, root, { dropdownHeight: popup.scrollHeight + 2, width: 320, maxHeight: 560, preferSide: true, fixed: true, gap: 8 });
      Object.assign(popup.style, { left: `${p.left}px`, top: `${p.top}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px`, transformOrigin: p.above ? "bottom" : "top" });
    };
    if (inline) return;
    stopPosition = observeDropdownPosition(trigger, position, () => popup);
    trigger.dataset.open = "true";
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", popupId);
    document.addEventListener("pointerdown", outside);
    stopFocus = onFocusOutside([popup, trigger, fileInput], () => close2());
    (buttons.find((button2) => button2.tabIndex === 0) ?? upload).focus({ preventScroll: true });
  };
  trigger.addEventListener("click", open);
  trigger.addEventListener("keydown", (event) => {
    if (!isHintKey(event)) event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      close2();
    }
    if (event.key === "ArrowDown" && !popup) {
      event.preventDefault();
      open();
    }
  });
  render();
  if (inline) open();
  return {
    update(next) {
      if (next.value !== props.value) resetUpload();
      props = next;
      render();
    },
    destroy() {
      close2();
      fileInput.onchange = null;
      setHint(trigger, void 0);
      trigger.remove();
      fileInput.remove();
    }
  };
}

// src/dial-pad-control.ts
var nextId3 = 0;
function element4(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
function mountDialPad(host, initial) {
  let props = initial;
  let value = normalizePadValue(props.value, props);
  let drag;
  let labelDrag;
  let suppressClick = false;
  const root = element4("div", "dialkit-pad");
  const fields = element4("div", "dialkit-pad-fields");
  const caption = element4("div", "dialkit-pad-caption");
  const label = element4("span", "dialkit-pad-label");
  caption.append(label);
  fields.append(caption);
  const surface = element4("div", "dialkit-pad-surface");
  surface.tabIndex = 0;
  surface.setAttribute("role", "group");
  const plane = element4("div", "dialkit-pad-plane");
  plane.setAttribute("aria-hidden", "true");
  const grid = element4("div", "dialkit-pad-grid");
  grid.setAttribute("aria-hidden", "true");
  for (let index = 1; index < PAD_GRID_DIVISIONS; index++) {
    const vertical = element4("span", "dialkit-pad-grid-line dialkit-pad-grid-vertical");
    const horizontal = element4("span", "dialkit-pad-grid-line dialkit-pad-grid-horizontal");
    vertical.style.left = `${index / PAD_GRID_DIVISIONS * 100}%`;
    horizontal.style.top = `${index / PAD_GRID_DIVISIONS * 100}%`;
    grid.append(vertical, horizontal);
  }
  const center = element4("span", "dialkit-pad-center");
  const point = element4("span", "dialkit-pad-point");
  plane.append(center, point);
  surface.append(grid, plane);
  const instructions = element4("span", "dialkit-pad-instructions", "Arrow keys adjust each axis. Shift adjusts by ten steps. Home resets both axes. Hold Shift while dragging to lock an axis.");
  instructions.id = `dialkit-pad-help-${++nextId3}`;
  surface.setAttribute("aria-describedby", instructions.id);
  const inputs = ["x", "y"].map((axis) => {
    const field2 = element4("label", "dialkit-pad-field");
    const name = element4("span", "dialkit-pad-axis");
    const input = element4("input", "dialkit-pad-value");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("role", "spinbutton");
    field2.append(name, input);
    fields.append(field2);
    input.addEventListener("focus", () => input.select());
    name.addEventListener("pointerdown", (event) => {
      suppressClick = false;
      if (!props.dragLabels || event.button !== 0 || labelDrag) return;
      event.preventDefault();
      if (getActiveElement(input) === input) input.blur();
      labelDrag = { axis, name, field: field2, id: event.pointerId, x: event.clientX, start: value[axis], value: value[axis], moved: false, cancelled: false };
      name.setPointerCapture(event.pointerId);
      window.addEventListener("keydown", cancelLabelDrag, true);
    });
    name.addEventListener("pointermove", (event) => {
      if (event.pointerId !== labelDrag?.id || labelDrag.cancelled) return;
      if (!labelDrag.moved && Math.abs(event.clientX - labelDrag.x) < 3) return;
      labelDrag.moved = true;
      field2.dataset.dragging = "true";
      labelDrag.value = padValueFromDrag(labelDrag.value, event.clientX - labelDrag.x, event.shiftKey, props[axis]);
      labelDrag.x = event.clientX;
      commit({ ...value, [axis]: labelDrag.value });
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      name.addEventListener(type, (event) => {
        if (event.pointerId === labelDrag?.id) endLabelDrag();
      });
    }
    name.addEventListener("click", (event) => {
      if (suppressClick) event.preventDefault();
      suppressClick = false;
    });
    input.addEventListener("blur", () => {
      const number2 = input.value.trim() === "" ? NaN : Number(input.value);
      if (Number.isFinite(number2)) commit({ ...value, [axis]: number2 });
      input.value = String(value[axis]);
    });
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter" || event.key === "Escape") {
        event.preventDefault();
        if (event.key === "Escape") input.value = String(value[axis]);
        input.blur();
        surface.focus({ preventScroll: true });
      } else if (!event.altKey && !event.metaKey && !event.ctrlKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        const range = resolvePadAxis(props[axis]);
        const draft = input.value.trim() === "" ? NaN : Number(input.value);
        const current2 = Number.isFinite(draft) ? draft : value[axis];
        const direction = event.key === "ArrowUp" ? 1 : -1;
        commit({ ...value, [axis]: snapPadAxis(current2 + direction * range.step * (event.shiftKey ? 10 : 1), range) });
        input.value = String(value[axis]);
      }
    });
    return { axis, name, input };
  });
  root.append(fields, surface, instructions);
  host.append(root);
  function render() {
    label.textContent = props.label;
    setHint(root, props.hint);
    if (props.hideLabel) root.dataset.hideLabel = "true";
    else delete root.dataset.hideLabel;
    if (props.dragLabels) root.dataset.dragLabels = "true";
    else delete root.dataset.dragLabels;
    const names = { x: props.labels?.x ?? "X", y: props.labels?.y ?? "Y" };
    const axes = `${names.x} ${value.x}, ${names.y} ${value.y}`;
    const named = padAxisLabel(props.label, names.x) === names.x && padAxisLabel(props.label, names.y) === names.y;
    surface.setAttribute("aria-label", named ? axes : `${props.label}: ${axes}`);
    inputs.forEach(({ axis, name, input }) => {
      const range = resolvePadAxis(props[axis]);
      name.textContent = names[axis];
      input.setAttribute("aria-label", padAxisLabel(props.label, names[axis]));
      input.setAttribute("aria-valuemin", String(range.min));
      input.setAttribute("aria-valuemax", String(range.max));
      input.setAttribute("aria-valuenow", String(value[axis]));
      if (getActiveElement(input) !== input) input.value = String(value[axis]);
      const fraction = (value[axis] - range.min) / (range.max - range.min);
      point.style[axis === "x" ? "left" : "top"] = `${(axis === "x" ? fraction : 1 - fraction) * 100}%`;
    });
  }
  function commit(next) {
    const normalized = normalizePadValue(next, props);
    if (normalized.x === value.x && normalized.y === value.y) return;
    value = normalized;
    render();
    props.onChange({ ...value });
  }
  function endLabelDrag() {
    if (!labelDrag) return;
    const { name, field: field2, id, moved, cancelled } = labelDrag;
    labelDrag = void 0;
    suppressClick = moved || cancelled;
    delete field2.dataset.dragging;
    window.removeEventListener("keydown", cancelLabelDrag, true);
    if (name.hasPointerCapture(id)) name.releasePointerCapture(id);
  }
  function cancelLabelDrag(event) {
    if (event.key !== "Escape" || !labelDrag) return;
    event.preventDefault();
    event.stopPropagation();
    labelDrag.cancelled = true;
    delete labelDrag.field.dataset.dragging;
    window.removeEventListener("keydown", cancelLabelDrag, true);
    commit({ ...value, [labelDrag.axis]: labelDrag.start });
  }
  function endDrag() {
    const id = drag?.id;
    drag = void 0;
    delete surface.dataset.dragging;
    if (id !== void 0 && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }
  function move(event, released = false) {
    if (!drag || event.pointerId !== drag.id) return;
    if (Math.max(Math.abs(event.clientX - drag.start.x), Math.abs(event.clientY - drag.start.y)) >= 3) {
      drag.moved = true;
      surface.dataset.dragging = "true";
    }
    const bounds = plane.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    let x = event.clientX - drag.offset.x;
    let y = event.clientY - drag.offset.y;
    if (released && !drag.moved && !event.shiftKey) {
      const gridBounds = grid.getBoundingClientRect();
      const intersection = padGridIntersection(event.clientX - gridBounds.left, event.clientY - gridBounds.top, gridBounds.width, gridBounds.height);
      if (intersection) {
        x = gridBounds.left + intersection.x;
        y = gridBounds.top + intersection.y;
      }
    }
    const next = padValueFromPoint(
      (x - bounds.left) / bounds.width,
      (y - bounds.top) / bounds.height,
      props
    );
    if (event.shiftKey) {
      if (!drag.lock) {
        const dx = Math.abs(event.clientX - drag.start.x);
        const dy = Math.abs(event.clientY - drag.start.y);
        if (Math.max(dx, dy) < 3) return;
        drag.lock = dx >= dy ? "x" : "y";
        drag.lockValue = { ...value };
      }
      const fixed = drag.lock === "x" ? "y" : "x";
      next[fixed] = drag.lockValue[fixed];
    } else {
      drag.lock = void 0;
      drag.lockValue = void 0;
    }
    commit(next);
  }
  surface.addEventListener("dblclick", () => commit(normalizePadValue(void 0, props)));
  surface.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    surface.focus({ preventScroll: true });
    const bounds = point.getBoundingClientRect();
    const onPoint = event.target === point;
    drag = {
      id: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      value: { ...value },
      offset: onPoint ? { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 } : { x: 0, y: 0 },
      moved: false
    };
    surface.setPointerCapture(event.pointerId);
    move(event);
  });
  surface.addEventListener("pointermove", move);
  surface.addEventListener("pointerup", (event) => {
    if (event.pointerId !== drag?.id) return;
    move(event, true);
    endDrag();
  });
  surface.addEventListener("pointercancel", (event) => {
    if (event.pointerId === drag?.id) endDrag();
  });
  surface.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === drag?.id) endDrag();
  });
  surface.addEventListener("keydown", (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const next = padValueFromKey(value, event.key, event.shiftKey, props);
    if (next || event.key === "Home" || event.key === "Escape" && drag) {
      event.preventDefault();
      event.stopPropagation();
      if (next) commit(next);
      else if (event.key === "Home") {
        endDrag();
        commit(normalizePadValue(void 0, props));
      } else if (drag) {
        const start = drag.value;
        endDrag();
        commit(start);
      }
    }
  });
  render();
  return {
    update(next) {
      props = next;
      const incoming = normalizePadValue(next.value, props);
      if (labelDrag && !props.dragLabels) endLabelDrag();
      if (labelDrag && incoming[labelDrag.axis] !== value[labelDrag.axis]) {
        labelDrag.start = labelDrag.value = incoming[labelDrag.axis];
      }
      value = incoming;
      render();
    },
    destroy() {
      endDrag();
      endLabelDrag();
      setHint(root, void 0);
      root.remove();
    }
  };
}

// src/anchor-control.ts
function element5(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
var PILL_SPRING = springParams({ type: "spring", visualDuration: 0.3, bounce: 0 });
var PILL_OMEGA = Math.sqrt(PILL_SPRING.stiffness / PILL_SPRING.mass);
var PILL_DURATION = 0.55;
function slideAxis(from, velocity, to, t) {
  const offset = from - to;
  const b = velocity + PILL_OMEGA * offset;
  const decay = Math.exp(-PILL_OMEGA * t);
  return [to + (offset + b * t) * decay, (velocity - PILL_OMEGA * b * t) * decay];
}
function mountAnchorControl(host, initial) {
  let props = initial;
  let value = normalizeAnchorValue(props.value);
  let at;
  let slide;
  const grid = element5("div", "dialkit-anchor");
  grid.setAttribute("role", "radiogroup");
  const pill = element5("span", "dialkit-anchor-pill");
  pill.setAttribute("aria-hidden", "true");
  grid.append(pill);
  const cells = ANCHOR_ROWS.flatMap((y) => ANCHOR_COLUMNS.map((x) => {
    const cell = element5("button", "dialkit-anchor-cell");
    const option = { x, y };
    cell.type = "button";
    cell.setAttribute("role", "radio");
    cell.setAttribute("aria-label", anchorLabel(option));
    cell.append(element5("span", "dialkit-anchor-dot"));
    cell.addEventListener("click", () => commit(option));
    grid.append(cell);
    return { cell, option };
  }));
  host.append(grid);
  function move(to) {
    const from = at;
    at = to;
    pill.style.translate = `${to[0] * 100}% ${to[1] * 100}%`;
    if (!from || from[0] === to[0] && from[1] === to[1]) return;
    if (typeof pill.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = from;
    let velocity = [0, 0];
    if (slide?.animation.playState === "running") {
      const t = Number(slide.animation.currentTime ?? 0) / 1e3;
      const { from: prev, velocity: v, to: target } = slide;
      const [x, vx] = slideAxis(prev[0], v[0], target[0], t);
      const [y, vy] = slideAxis(prev[1], v[1], target[1], t);
      start = [x, y];
      velocity = [vx, vy];
    }
    slide?.animation.cancel();
    const count = Math.ceil(PILL_DURATION * 60);
    const frames = Array.from({ length: count + 1 }, (_, index) => {
      const t = index / count * PILL_DURATION;
      const x = index === count ? to[0] : slideAxis(start[0], velocity[0], to[0], t)[0];
      const y = index === count ? to[1] : slideAxis(start[1], velocity[1], to[1], t)[0];
      return { translate: `${x * 100}% ${y * 100}%` };
    });
    slide = { from: start, velocity, to, animation: pill.animate(frames, { duration: PILL_DURATION * 1e3, easing: "linear" }) };
  }
  function render() {
    setHint(grid, props.hint);
    grid.setAttribute("aria-label", props.label);
    move([ANCHOR_COLUMNS.indexOf(value.x), ANCHOR_ROWS.indexOf(value.y)]);
    for (const { cell, option } of cells) {
      const checked = option.x === value.x && option.y === value.y;
      cell.setAttribute("aria-checked", String(checked));
      cell.tabIndex = checked ? 0 : -1;
    }
  }
  function commit(next) {
    if (next.x === value.x && next.y === value.y) return;
    value = next;
    render();
    props.onChange({ ...value });
  }
  grid.addEventListener("keydown", (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const next = anchorValueFromKey(value, event.key);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    commit(next);
    cells.find(({ option }) => option.x === value.x && option.y === value.y)?.cell.focus({ preventScroll: true });
  });
  render();
  return {
    update(next) {
      props = next;
      value = normalizeAnchorValue(next.value);
      render();
    },
    destroy() {
      slide?.animation.cancel();
      setHint(grid, void 0);
      grid.remove();
    }
  };
}

// src/animation.ts
function animateSpring(node, frame, spring = { visualDuration: 0.35, bounce: 0.1 }) {
  if (typeof node.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const params = springParams({ type: "spring", ...spring });
  const duration = springSettleDuration(params);
  const count = Math.max(2, Math.ceil(duration * 60));
  const frames = Array.from({ length: count + 1 }, (_, index) => frame(index === count ? 1 : springProgress(index / count * duration, params)));
  return node.animate(frames, { duration: duration * 1e3, easing: "linear" });
}

// src/dropdown-keyboard.ts
var dropdownId = 0;
var PRESET_MENU_MAX_WIDTH = 280;
function observeDropdownKeyboard(trigger, getPopup, close2, kind = "select") {
  let frame = 0;
  let dispose;
  let stopped = false;
  const connect = () => {
    if (stopped) return;
    const popup = getPopup();
    if (!popup?.isConnected) {
      frame = requestAnimationFrame(connect);
      return;
    }
    popup.inert = false;
    popup.removeAttribute("aria-hidden");
    popup.id || (popup.id = `dialkit-dropdown-${++dropdownId}`);
    popup.setAttribute("role", kind === "select" ? "listbox" : kind === "presets" ? "menu" : "dialog");
    popup.setAttribute("aria-label", trigger.getAttribute("aria-label") || trigger.querySelector(".dialkit-select-label")?.textContent?.trim() || trigger.getAttribute("title") || trigger.textContent?.trim() || "Options");
    popup.tabIndex = -1;
    trigger.setAttribute("aria-controls", popup.id);
    const selector = kind === "select" ? ".dialkit-select-option" : ".dialkit-preset-name, .dialkit-preset-more, .dialkit-preset-rename, .dialkit-preset-lock, .dialkit-preset-delete, .dialkit-preset-create";
    let active;
    let activeIndex = 0;
    let query = "";
    let typedAt = 0;
    let leaving = false;
    const items = () => Array.from(popup.querySelectorAll(selector)).filter((el) => !el.hasAttribute("disabled"));
    const focusItem = (index) => {
      const options = items();
      activeIndex = Math.max(0, Math.min(options.length - 1, index));
      active = options[activeIndex];
      (active ?? popup).focus({ preventScroll: true });
      active?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    const refresh = () => {
      if (trigger.matches(":disabled")) {
        leaving = true;
        const previous = adjacentTabStop(trigger, true);
        close2();
        queueMicrotask(() => previous?.focus());
        return;
      }
      const options = items();
      options.forEach((el) => {
        el.tabIndex = -1;
        el.setAttribute("role", kind === "select" ? "option" : !el.classList.contains("dialkit-preset-name") ? "menuitem" : "menuitemradio");
        if (kind === "select") el.setAttribute("aria-selected", el.dataset.selected ?? "false");
        else if (el.classList.contains("dialkit-preset-name")) el.setAttribute("aria-checked", el.parentElement?.dataset.active ?? "false");
      });
      if (active && !leaving && !popup.contains(getActiveElement(popup))) focusItem(activeIndex);
    };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(popup, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-active", "data-selected"] });
    const restore = () => {
      leaving = true;
      trigger.focus({ preventScroll: true });
    };
    const keydown = (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.isComposing) return;
      if (event.target instanceof HTMLInputElement && event.key !== "Tab") return;
      if (event.key === "Tab") {
        const next2 = adjacentTabStop(trigger, event.shiftKey);
        restore();
        close2();
        if (next2) {
          event.preventDefault();
          event.stopPropagation();
          queueMicrotask(() => next2.focus());
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        restore();
        close2();
        return;
      }
      const options = items();
      const index = options.indexOf(getActiveElement(popup));
      const next = optionKeyIndex(event.key, Math.max(0, index), options.length);
      if (next !== void 0) {
        event.preventDefault();
        event.stopPropagation();
        focusItem(next);
        return;
      }
      if (["Enter", " "].includes(event.key) && index >= 0) {
        event.preventDefault();
        event.stopPropagation();
        options[index].click();
        return;
      }
      if (event.key.length === 1 && event.key !== " " && !isHintKey(event)) {
        const now = Date.now();
        query = now - typedAt < 700 ? query + event.key.toLocaleLowerCase() : event.key.toLocaleLowerCase();
        typedAt = now;
        const search = [...query].every((c) => c === query[0]) ? query[0] : query;
        for (let offset = search.length > 1 ? 0 : 1; offset <= options.length; offset++) {
          const candidate = (Math.max(0, index) + offset) % options.length;
          if (options[candidate]?.textContent?.trim().toLocaleLowerCase().startsWith(search)) {
            focusItem(candidate);
            break;
          }
        }
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const click = (event) => {
      const target = event.target.closest(selector);
      if (target && (target.classList.contains("dialkit-preset-lock") || !target.closest(".dialkit-preset-actions"))) restore();
    };
    const stopFocus = onFocusOutside([popup, trigger], () => {
      if (!leaving) {
        leaving = true;
        close2();
      }
    });
    const trackFocus = (event) => {
      const index = items().indexOf(event.target);
      if (index >= 0) {
        active = event.target;
        activeIndex = index;
      }
    };
    popup.addEventListener("focusin", trackFocus);
    popup.addEventListener("keydown", keydown);
    popup.addEventListener("click", click, true);
    let stopPosition;
    if (kind !== "select") {
      const root = getDialKitPortalRoot(trigger);
      if (root) {
        popup.dataset.theme = root.dataset.theme ?? "dark";
        const styles = getComputedStyle(root);
        for (const property of Array.from(styles)) {
          if (property.startsWith("--dial-")) popup.style.setProperty(property, styles.getPropertyValue(property));
        }
      }
      const position = () => {
        const pos = getDropdownPosition(trigger, root ?? document.body, { fixed: true, dropdownHeight: popup.scrollHeight + 2, width: kind === "help" ? 280 : trigger.getBoundingClientRect().width });
        Object.assign(popup.style, { position: "fixed", top: `${pos.top}px`, left: `${pos.left}px`, right: "auto", maxHeight: `${pos.maxHeight}px` });
        if (kind === "presets") {
          const maxWidth = Math.max(pos.width, Math.min(PRESET_MENU_MAX_WIDTH, window.innerWidth - pos.left - 8));
          Object.assign(popup.style, { width: "auto", minWidth: `${pos.width}px`, maxWidth: `${maxWidth}px` });
        } else Object.assign(popup.style, { width: `${pos.width}px`, minWidth: "0" });
      };
      stopPosition = observeDropdownPosition(trigger, position, () => popup);
    }
    const selected = items().findIndex((el) => el.dataset.selected === "true" || el.classList.contains("dialkit-preset-name") && el.parentElement?.dataset.active === "true");
    focusItem(Math.max(0, selected));
    dispose = () => {
      leaving = true;
      if (popup.contains(getActiveElement(popup))) trigger.focus({ preventScroll: true });
      popup.inert = true;
      popup.setAttribute("aria-hidden", "true");
      observer.disconnect();
      stopPosition?.();
      popup.removeEventListener("keydown", keydown);
      popup.removeEventListener("click", click, true);
      stopFocus();
      popup.removeEventListener("focusin", trackFocus);
      trigger.removeAttribute("aria-controls");
    };
  };
  frame = requestAnimationFrame(connect);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    dispose?.();
  };
}

// src/shortcut-utils.ts
function getEffectiveStep(control, shortcut) {
  const range = (control.max ?? 1) - (control.min ?? 0);
  const step = control.step ?? 1;
  const mode = shortcut.mode ?? "normal";
  return mode === "fine" ? Math.max(step, range * 0.01) : mode === "coarse" ? Math.max(step, range * 0.1) : step;
}
function applySliderDelta(panelId, path, control, effectiveStep, direction) {
  const currentValue = DialStore.getValue(panelId, path);
  if (typeof currentValue !== "number") return;
  DialStore.updateValue(panelId, path, currentValue + direction * effectiveStep);
}
function snapToDecile(rawValue, min, max) {
  const normalized = (rawValue - min) / (max - min);
  const nearest2 = Math.round(normalized * 10) / 10;
  if (Math.abs(normalized - nearest2) <= 0.03125) {
    return min + nearest2 * (max - min);
  }
  return rawValue;
}
function isInputFocused() {
  const el = getActiveElement();
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
}
var CONTROL_SELECTOR = 'button, [role="slider"], [role="radio"], [role="listbox"], [role="menu"], [role="menuitem"], [role="menuitemradio"], [role="button"], [role="separator"]';
var CONTROL_KEYS = /* @__PURE__ */ new Set(["Enter", " ", "Tab", "Escape", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
function focusedControlUsesKey(key) {
  return CONTROL_KEYS.has(key) && getActiveElement()?.closest(CONTROL_SELECTOR) != null;
}
function getActiveModifier(e) {
  const held2 = [e.altKey && "alt", e.shiftKey && "shift", e.metaKey && "meta", e.ctrlKey && "ctrl"].filter(Boolean);
  if (held2.length === 0) return void 0;
  return held2.length === 1 && held2[0] !== "ctrl" ? held2[0] : "other";
}
function findControl(controls, path) {
  for (const control of controls) {
    if (control.path === path) return control;
    if (control.type === "folder" && control.children) {
      const found = findControl(control.children, path);
      if (found) return found;
    }
  }
  return null;
}
var DRAG_SENSITIVITY = 4;
function formatInteractionLabel(interaction) {
  switch (interaction) {
    case "drag":
      return "Drag";
    case "move":
      return "Move";
    case "scroll-only":
      return "Scroll";
    default:
      return "Scroll";
  }
}
function formatSliderShortcut(sc) {
  const interaction = sc.interaction ?? "scroll";
  const actionLabel = formatInteractionLabel(interaction);
  if (!sc.key) return actionLabel;
  const mod = formatModifier(sc.modifier);
  return `${mod}${sc.key.toUpperCase()}+${actionLabel}`;
}
function formatToggleShortcut(sc) {
  if (!sc.key) return "Press";
  const mod = formatModifier(sc.modifier);
  return `${mod}${sc.key.toUpperCase()}`;
}
function formatModifier(modifier) {
  return modifier === "alt" ? "\u2325" : modifier === "shift" ? "\u21E7" : modifier === "meta" ? "\u2318" : "";
}
var shortcutState = /* @__PURE__ */ pageSingleton("Shortcuts", () => ({
  users: 0,
  active: null,
  listeners: /* @__PURE__ */ new Set()
}));
function subscribeShortcut(listener) {
  shortcutState.listeners.add(listener);
  listener(shortcutState.active);
  return () => {
    shortcutState.listeners.delete(listener);
  };
}
function setActiveShortcut(target) {
  const { active } = shortcutState;
  if (active?.panelId === target?.panelId && active?.path === target?.path) return;
  shortcutState.active = target;
  callListeners(shortcutState.listeners, target);
}
function mountShortcutListener() {
  if (shortcutState.users++ === 0) shortcutState.stop = listenForShortcuts();
  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (--shortcutState.users === 0) {
        shortcutState.stop?.();
        shortcutState.stop = void 0;
      }
    }
  };
}
function shortcutKeyOf(event) {
  if (event.altKey || event.shiftKey) {
    const match2 = /^(?:Key([A-Z])|Digit(\d))$/.exec(event.code);
    if (match2) return (match2[1] ?? match2[2]).toLowerCase();
  }
  return event.key.toLowerCase();
}
function isShortcutKey(key) {
  return DialStore.getPanels().some((panel) => Object.values(panel.shortcuts).some((shortcut) => shortcut.key?.toLowerCase() === key));
}
function listenForShortcuts() {
  const held2 = /* @__PURE__ */ new Map();
  let dragging = false;
  let lastX;
  let accumulator = 0;
  const sliderTarget = (modifier, ...interactions) => {
    for (const key of held2.values()) {
      const target = DialStore.resolveShortcutTarget(key, modifier);
      if (target?.control.type === "slider" && interactions.includes(target.control.shortcut?.interaction ?? "scroll")) {
        return target;
      }
    }
    return null;
  };
  const nudge = (target, direction) => {
    applySliderDelta(target.panelId, target.path, target.control, getEffectiveStep(target.control, target.control.shortcut), direction);
  };
  const resetMouse = () => {
    dragging = false;
    lastX = void 0;
    accumulator = 0;
  };
  const refreshActive = (modifier) => {
    for (const key of held2.values()) {
      const target = DialStore.resolveShortcutTarget(key, modifier);
      if (target) {
        setActiveShortcut({ panelId: target.panelId, path: target.path });
        return;
      }
    }
    setActiveShortcut(null);
  };
  const keydown = (event) => {
    if (isInputFocused() || focusedControlUsesKey(event.key)) return;
    const modifier = getActiveModifier(event);
    if (event.key.startsWith("Arrow") && held2.size) {
      const target2 = sliderTarget(modifier, "scroll", "drag", "move");
      if (target2) {
        event.preventDefault();
        nudge(target2, event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1);
        return;
      }
    }
    const key = shortcutKeyOf(event);
    if (!isShortcutKey(key)) {
      refreshActive(modifier);
      return;
    }
    const physical = event.code || key;
    const wasHeld = held2.has(physical);
    held2.set(physical, key);
    refreshActive(modifier);
    const target = DialStore.resolveShortcutTarget(key, modifier);
    if (target?.control.type === "toggle" && !wasHeld && !event.repeat) {
      DialStore.updateValue(target.panelId, target.path, !DialStore.getValue(target.panelId, target.path));
    }
    if (!wasHeld) {
      lastX = void 0;
      accumulator = 0;
    }
  };
  const keyup = (event) => {
    held2.delete(event.code || shortcutKeyOf(event));
    if (event.key === "Meta" || event.key === "OS") held2.clear();
    const modifier = getActiveModifier(event);
    if (!sliderTarget(modifier, dragging ? "drag" : "move")) resetMouse();
    refreshActive(modifier);
  };
  const wheel = (event) => {
    if (isInputFocused()) return;
    const target = sliderTarget(getActiveModifier(event), "scroll") ?? DialStore.resolveScrollOnlyTargets().find((candidate) => candidate.control.type === "slider");
    if (!target) return;
    event.preventDefault();
    nudge(target, event.deltaY > 0 ? -1 : 1);
  };
  const mousedown = (event) => {
    if (event.button !== 0 || isInputFocused()) return;
    if (sliderTarget(getActiveModifier(event), "drag")) {
      dragging = true;
      lastX = event.clientX;
      accumulator = 0;
      event.preventDefault();
    }
  };
  const mousemove = (event) => {
    if (isInputFocused()) return;
    const target = sliderTarget(getActiveModifier(event), dragging ? "drag" : "move");
    if (!target) return;
    if (lastX === void 0) {
      lastX = event.clientX;
      return;
    }
    accumulator += event.clientX - lastX;
    lastX = event.clientX;
    const steps = Math.trunc(accumulator / DRAG_SENSITIVITY);
    if (steps) {
      accumulator -= steps * DRAG_SENSITIVITY;
      nudge(target, steps);
    }
  };
  const release = () => {
    held2.clear();
    resetMouse();
    setActiveShortcut(null);
  };
  const visibility = () => {
    if (document.visibilityState === "hidden") release();
  };
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("wheel", wheel, { passive: false });
  window.addEventListener("mousedown", mousedown);
  window.addEventListener("mousemove", mousemove);
  window.addEventListener("mouseup", resetMouse);
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    window.removeEventListener("keydown", keydown);
    window.removeEventListener("keyup", keyup);
    window.removeEventListener("wheel", wheel);
    window.removeEventListener("mousedown", mousedown);
    window.removeEventListener("mousemove", mousemove);
    window.removeEventListener("mouseup", resetMouse);
    window.removeEventListener("blur", release);
    document.removeEventListener("visibilitychange", visibility);
    release();
  };
}

// src/text-autosize.ts
function observeTextSize(input) {
  const row = input.parentElement;
  const mirror = input.ownerDocument.createElement("textarea");
  mirror.className = input.className;
  mirror.rows = 1;
  mirror.tabIndex = -1;
  mirror.readOnly = true;
  mirror.inert = true;
  mirror.setAttribute("aria-hidden", "true");
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    top: "0",
    left: "0",
    height: "0",
    minHeight: "0",
    maxHeight: "none",
    overflow: "hidden",
    transition: "none"
  });
  row.append(mirror);
  let frame = 0;
  let width = 0;
  let disposed = false;
  const update = () => {
    if (disposed || !input.isConnected || !input.offsetWidth) return;
    const style = getComputedStyle(input);
    const lineHeight = parseFloat(style.lineHeight);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const gutter = Math.max(0, input.offsetWidth - input.clientWidth - border);
    row.style.setProperty("--dial-text-gutter", `${gutter}px`);
    mirror.style.width = style.width;
    mirror.value = input.value || input.placeholder;
    const minimum = lineHeight + padding + border;
    const maximum = lineHeight * 5 + padding + border;
    const contentHeight = mirror.scrollHeight + border;
    const height = Math.max(minimum, Math.min(maximum, contentHeight));
    input.style.height = `${height}px`;
    input.style.overflowY = contentHeight > maximum ? "auto" : "hidden";
    if (contentHeight <= maximum) input.scrollTop = 0;
    const rowStyle = getComputedStyle(row);
    const rowInsets = parseFloat(rowStyle.paddingTop) + parseFloat(rowStyle.paddingBottom) + parseFloat(rowStyle.borderTopWidth) + parseFloat(rowStyle.borderBottomWidth);
    row.style.height = `${height + rowInsets}px`;
    if (!row.hasAttribute("data-autosized")) {
      void row.offsetHeight;
      row.setAttribute("data-autosized", "true");
    }
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  const resize = new ResizeObserver(() => {
    if (input.offsetWidth === width) return;
    width = input.offsetWidth;
    schedule();
  });
  resize.observe(input);
  input.addEventListener("input", update);
  input.ownerDocument.fonts?.addEventListener("loadingdone", schedule);
  update();
  return {
    update,
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      input.removeEventListener("input", update);
      input.ownerDocument.fonts?.removeEventListener("loadingdone", schedule);
      mirror.remove();
      row.removeAttribute("data-autosized");
      row.style.removeProperty("height");
      row.style.removeProperty("--dial-text-gutter");
    }
  };
}

// src/panel-size.ts
function measurePanelHeight(content) {
  const panel = content.parentElement;
  if (!panel) return content.offsetHeight;
  const style = getComputedStyle(panel);
  const chrome = style.boxSizing === "border-box" ? [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth].reduce((total, value) => total + (parseFloat(value) || 0), 0) : 0;
  return content.offsetHeight + chrome;
}
function observePanelHeader(folder) {
  const header = folder.firstElementChild;
  if (!header) return () => {
  };
  const update = () => {
    folder.style.setProperty("--dial-panel-header-height", `${header.offsetHeight}px`);
  };
  const observer = new ResizeObserver(update);
  observer.observe(header);
  update();
  return () => {
    observer.disconnect();
    folder.style.removeProperty("--dial-panel-header-height");
  };
}
function observeScrollFades(root) {
  const scroller = root.parentElement;
  if (!scroller || typeof CSS === "undefined" || CSS.supports("container-type", "scroll-state")) return () => {
  };
  let frame = 0;
  const update = () => {
    frame = 0;
    const headers = Array.from(root.querySelectorAll(".dialkit-folder-header"));
    const stuck = headers.map((header) => {
      if (header.parentElement === root) return scroller.scrollTop > 0;
      const folder = header.parentElement;
      return header.getBoundingClientRect().top - folder.getBoundingClientRect().top - folder.clientTop > 0.5;
    });
    const more = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1;
    headers.forEach((header, index) => header.toggleAttribute("data-stuck", stuck[index]));
    scroller.toggleAttribute("data-more", more);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const resize = new ResizeObserver(schedule);
  resize.observe(root);
  resize.observe(scroller);
  scroller.addEventListener("scroll", schedule, { passive: true });
  schedule();
  return () => {
    resize.disconnect();
    scroller.removeEventListener("scroll", schedule);
    cancelAnimationFrame(frame);
    for (const header of root.querySelectorAll("[data-stuck]")) header.removeAttribute("data-stuck");
    scroller.removeAttribute("data-more");
  };
}
var panelFolds = /* @__PURE__ */ new WeakMap();
function finishSectionFold(section) {
  for (const element10 of [section.content, section.toolbar]) {
    element10.style.display = section.open ? "" : "none";
    element10.style.removeProperty("height");
    element10.inert = !section.open;
  }
}
function createPanelSectionTransition(folder, initiallyOpen) {
  const content = folder.querySelector(":scope > .dialkit-folder-content");
  const toolbar = folder.querySelector(":scope > .dialkit-folder-header > .dialkit-panel-section-toolbar-clip");
  if (!content || !toolbar) return { setOpen() {
  }, destroy() {
  } };
  let open = initiallyOpen;
  let panel = null;
  const stopHeader = observePanelHeader(folder);
  finishSectionFold({ content, toolbar, open });
  return {
    setOpen(next) {
      if (next === open) return;
      open = next;
      panel = folder.closest(".dialkit-panel-inner");
      if (!panel) {
        finishSectionFold({ content, toolbar, open });
        return;
      }
      const root = panel.querySelector(":scope > .dialkit-folder-root");
      if (!root) {
        finishSectionFold({ content, toolbar, open });
        return;
      }
      const shell = panel.closest(".dialkit-panel");
      const inline = panel.classList.contains("dialkit-panel-inline");
      let group = panelFolds.get(panel);
      if (!group) {
        group = { sections: /* @__PURE__ */ new Map(), frame: 0 };
        panelFolds.set(panel, group);
      }
      cancelAnimationFrame(group.frame);
      const panelFrom = parseFloat(getComputedStyle(panel).height);
      const scrollFrom = panel.scrollTop;
      const section = group.sections.get(folder) ?? {
        content,
        toolbar,
        open,
        fromContent: 0,
        toContent: 0,
        fromToolbar: 0,
        toToolbar: 0
      };
      section.open = open;
      group.sections.set(folder, section);
      for (const fold of group.sections.values()) {
        fold.fromContent = fold.content.offsetHeight;
        fold.fromToolbar = fold.toolbar.offsetHeight;
        for (const [element10, height] of [[fold.content, fold.fromContent], [fold.toolbar, fold.fromToolbar]]) {
          element10.style.height = `${height}px`;
          element10.style.display = "";
          element10.inert = !fold.open;
        }
        fold.toContent = fold.open ? fold.content.firstElementChild.offsetHeight : 0;
        fold.toToolbar = fold.open ? fold.toolbar.firstElementChild.offsetHeight : 0;
      }
      const fullTarget = measurePanelHeight(root) + [...group.sections.values()].reduce(
        (delta, fold) => delta + fold.toContent - fold.fromContent + fold.toToolbar - fold.fromToolbar,
        0
      );
      const limits = [window.innerHeight - 32, parseFloat(getComputedStyle(panel).maxHeight)];
      if (shell) limits.push(parseFloat(getComputedStyle(shell).maxHeight));
      const panelTo = Math.min(fullTarget, ...limits.filter(Number.isFinite));
      const scrollTo = Math.min(scrollFrom, Math.max(0, fullTarget - panelTo));
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260;
      const started = performance.now();
      const activePanel = panel;
      const activeGroup = group;
      const heightHost = activePanel.parentElement ?? activePanel;
      activePanel.setAttribute("data-folding", "true");
      const tick = (now) => {
        const time = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - started) / duration));
        const progress = 1 - (1 - time) ** 3;
        for (const fold of activeGroup.sections.values()) {
          fold.content.style.height = `${fold.fromContent + (fold.toContent - fold.fromContent) * progress}px`;
          fold.toolbar.style.height = `${fold.fromToolbar + (fold.toToolbar - fold.fromToolbar) * progress}px`;
        }
        if (!inline) {
          heightHost.style.setProperty("--dial-panel-fold-height", `${panelFrom + (panelTo - panelFrom) * progress}px`);
          activePanel.scrollTop = scrollFrom + (scrollTo - scrollFrom) * progress;
        }
        if (time < 1) {
          activeGroup.frame = requestAnimationFrame(tick);
          return;
        }
        for (const fold of activeGroup.sections.values()) finishSectionFold(fold);
        activeGroup.sections.clear();
        activeGroup.frame = requestAnimationFrame(() => {
          if (!inline && activePanel.dataset.collapsed !== "true") activePanel.style.height = `${panelTo}px`;
          activePanel.removeAttribute("data-folding");
          heightHost.style.removeProperty("--dial-panel-fold-height");
          panelFolds.delete(activePanel);
        });
      };
      tick(started);
    },
    destroy() {
      stopHeader();
      if (!panel) return;
      const group = panelFolds.get(panel);
      group?.sections.delete(folder);
      if (group && group.sections.size === 0) {
        cancelAnimationFrame(group.frame);
        panel.removeAttribute("data-folding");
        panel.parentElement?.style.removeProperty("--dial-panel-fold-height");
        panelFolds.delete(panel);
      }
    }
  };
}

// src/truncated-title.ts
function syncTruncatedTitle(node, text) {
  if (!node) return;
  if (node.scrollWidth > node.clientWidth) node.title = text;
  else node.removeAttribute("title");
}

// src/vanilla/dom.ts
function element6(tag, className = "", text) {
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
function icon2(paths, className = "", viewBox = "0 0 24 24") {
  const node = svg("svg", { class: className, viewBox, fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  for (const d of typeof paths === "string" ? [paths] : paths)
    node.append(svg("path", { d }));
  return node;
}
function button(title, paths, onClick) {
  const node = element6("button", "dialkit-toolbar-add");
  node.setAttribute("aria-label", title);
  node.append(icon2(paths));
  node.addEventListener("click", onClick);
  return node;
}

// src/vanilla/animation.ts
function animateSpring2(node, frame, spring = { visualDuration: 0.35, bounce: 0.1 }) {
  if (typeof node.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const params = springParams({ type: "spring", ...spring });
  const duration = springSettleDuration(params);
  const count = Math.max(2, Math.ceil(duration * 60));
  const frames = Array.from({ length: count + 1 }, (_, index) => frame(index === count ? 1 : springProgress(index / count * duration, params)));
  return node.animate(frames, { duration: duration * 1e3, easing: "linear" });
}

// src/vanilla/controls.ts
function mountFolder(host, initial) {
  let props = initial;
  let open = props.open ?? props.defaultOpen ?? true;
  const folder = element6("div", `dialkit-folder${props.isRoot ? " dialkit-folder-root" : props.isSection ? " dialkit-folder-section" : ""}`);
  const header = element6("div", `dialkit-folder-header${props.isRoot ? " dialkit-panel-header" : ""}`);
  const top = element6("div", "dialkit-folder-header-top");
  const titleRow = element6("div", "dialkit-folder-title-row");
  const title = element6("span", `dialkit-folder-title${props.isRoot ? " dialkit-folder-title-root" : ""}`);
  const meta = element6("span", "dialkit-folder-meta");
  titleRow.append(title);
  top.append(titleRow);
  const glyph = props.isRoot ? svg("svg", { class: "dialkit-panel-icon", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }) : icon2(ICON_CHEVRON, "dialkit-folder-icon");
  if (!props.inline || !props.isRoot)
    top.append(glyph);
  const toolbar = element6("div", props.isRoot ? "dialkit-panel-toolbar" : "dialkit-panel-section-toolbar");
  toolbar.addEventListener("click", (event) => event.stopPropagation());
  header.append(top);
  let reset;
  if (!props.isRoot && props.onReset) {
    reset = element6("button", "dialkit-folder-reset");
    reset.append(icon2(ICON_RESET));
    setHint(reset, HINTS.sectionReset);
    reset.addEventListener("click", (event) => {
      event.stopPropagation();
      top.focus();
      props.onReset?.();
    });
    header.append(reset);
  }
  const actions = element6("div", "dialkit-folder-actions");
  actions.addEventListener("click", (event) => event.stopPropagation());
  if (!props.isRoot && props.withActions)
    header.append(actions);
  if (props.isSection) {
    const toolbarClip = element6("div", "dialkit-panel-section-toolbar-clip");
    toolbarClip.append(toolbar);
    header.append(toolbarClip);
  } else if (props.isRoot)
    header.append(toolbar);
  const content = element6("div", "dialkit-folder-content");
  const body = element6("div", "dialkit-folder-inner");
  content.append(body);
  folder.append(header, content);
  const node = props.isRoot ? element6("div", `dialkit-panel-inner${props.inline ? " dialkit-panel-inline" : ""}`) : folder;
  if (props.isRoot) {
    node.tabIndex = -1;
    node.append(folder);
  }
  host.append(node);
  let renderedOpen = open;
  let animation;
  let sectionTransition;
  const render = () => {
    const changed = renderedOpen !== open;
    const before = (props.isRoot ? node : content).getBoundingClientRect();
    if (changed)
      animation?.cancel();
    const wasOpen = renderedOpen;
    renderedOpen = open;
    folder.dataset.open = String(open);
    title.textContent = props.title;
    if (!props.isRoot && props.meta) {
      meta.textContent = props.meta;
      if (!meta.isConnected)
        titleRow.append(meta);
    } else
      meta.remove();
    top.setAttribute("aria-label", !props.isRoot && props.meta ? `${props.title}, ${props.meta}` : props.title);
    setHint(top, props.hint ?? (props.isRoot && !props.inline ? HINTS.panel : void 0));
    if (reset) {
      reset.setAttribute("aria-label", `Reset ${props.title}`);
      reset.dataset.changed = String(!!props.changed);
    }
    top.setAttribute("aria-expanded", String(open));
    if (!(props.inline && props.isRoot)) {
      top.setAttribute("role", "button");
      top.tabIndex = 0;
    }
    if (!props.isSection) {
      content.style.display = open ? "" : "none";
      content.inert = !open;
      toolbar.style.display = open ? "" : "none";
    }
    if (props.isRoot) {
      glyph.setAttribute("viewBox", open ? "0 0 24 24" : "0 0 16 16");
      glyph.replaceChildren();
      if (open) {
        glyph.append(svg("path", { d: ICON_CLOSE, stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }));
      } else {
        glyph.append(svg("path", { d: ICON_PANEL.path, fill: "currentColor", opacity: 0.5 }));
        ICON_PANEL.circles.forEach((c) => glyph.append(svg("circle", { ...c, fill: "currentColor", stroke: "currentColor", "stroke-width": 1.25 })));
      }
      titleRow.style.display = open ? "" : "none";
      node.dataset.collapsed = String(!open);
      if (!props.inline)
        Object.assign(node.style, open ? { width: `${PANEL_WIDTH}px`, height: "auto", maxHeight: "calc(100dvh - 32px)", borderRadius: "14px", boxShadow: "var(--dial-shadow)", overflowX: "hidden", overflowY: "auto", cursor: "" } : { width: `${COLLAPSED_PANEL_SIZE}px`, height: `${COLLAPSED_PANEL_SIZE}px`, maxHeight: `${COLLAPSED_PANEL_SIZE}px`, borderRadius: "50%", boxShadow: "var(--dial-shadow-collapsed)", overflow: "hidden", cursor: "pointer" });
    } else {
      glyph.style.transform = open ? "rotate(180deg)" : "";
      glyph.style.transition = "transform 250ms ease";
    }
    if (changed && before.width > 0) {
      if (props.isRoot && !props.inline) {
        const after = node.getBoundingClientRect();
        node.style.maxHeight = "calc(100dvh - 32px)";
        animation = animateSpring2(node, (p) => ({ width: `${before.width + (after.width - before.width) * p}px`, height: `${before.height + (after.height - before.height) * p}px`, borderRadius: `${(wasOpen ? 14 : 21) + (open ? -7 : 7) * p}px` }));
      } else if (!props.isRoot && !props.isSection) {
        content.style.display = "";
        const targetHeight = open ? content.scrollHeight : 0;
        animation = animateSpring2(content, (p) => ({ height: `${before.height + (targetHeight - before.height) * p}px` }));
        if (!open) {
          if (animation)
            animation.onfinish = () => {
              if (!open)
                content.style.display = "none";
            };
          else
            content.style.display = "none";
        }
      }
    }
    sectionTransition?.setOpen(open);
  };
  const toggle = () => {
    if (props.inline && props.isRoot)
      return;
    open = !open;
    render();
    props.onOpenChange?.(open);
  };
  header.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  });
  top.addEventListener("keydown", (event) => activateOnKey(event, toggle));
  if (props.isRoot)
    node.addEventListener("click", () => {
      if (!open)
        toggle();
    });
  render();
  if (props.isSection) sectionTransition = createPanelSectionTransition(folder, open);
  const stopHeader = props.isRoot ? observePanelHeader(folder) : void 0;
  const stopFades = props.isRoot ? observeScrollFades(folder) : void 0;
  return {
    element: node,
    body,
    toolbar,
    actions,
    update(next) {
      props = next;
      open = next.open ?? open;
      render();
    },
    destroy() {
      animation?.cancel();
      stopHeader?.();
      stopFades?.();
      setHint(top, void 0);
      if (reset)
        setHint(reset, void 0);
      sectionTransition?.destroy();
      node.remove();
    }
  };
}
function mountSegmentedControl(host, initial) {
  let props = initial;
  const group = element6("div", "dialkit-segmented");
  group.setAttribute("role", "radiogroup");
  group.addEventListener("keydown", handleSegmentKey);
  const pill = element6("div", "dialkit-segmented-pill");
  pill.style.transition = "left 200ms ease, width 200ms ease";
  pill.setAttribute("aria-hidden", "true");
  group.append(pill);
  host.append(group);
  labelSegmentedControl(group);
  let buttons = [];
  let signature = "";
  function render() {
    const nextSignature = JSON.stringify(props.options);
    if (signature !== nextSignature) {
      signature = nextSignature;
      buttons.forEach((b) => b.remove());
      buttons = props.options.map((option) => {
        const b = element6("button", "dialkit-segmented-button", option.icon ? void 0 : option.label);
        if (option.icon) {
          b.setAttribute("aria-label", option.label);
          b.append(icon2(iconPaths(option.icon), "dialkit-segmented-icon"));
        }
        b.setAttribute("role", "radio");
        b.addEventListener("click", () => props.onChange(option.value));
        group.append(b);
        return b;
      });
    }
    if (props.label)
      group.setAttribute("aria-label", props.label);
    else
      group.removeAttribute("aria-label");
    const groupRect = group.getBoundingClientRect();
    buttons.forEach((b, i) => {
      const active = props.options[i].value === props.value;
      b.dataset.active = String(active);
      b.setAttribute("aria-checked", String(active));
      b.tabIndex = active ? 0 : -1;
      if (active && groupRect.width) {
        const rect = b.getBoundingClientRect();
        pill.style.left = `${(rect.left - groupRect.left) / groupRect.width * 100}%`;
        pill.style.width = `${rect.width / groupRect.width * 100}%`;
      }
    });
  }
  const observer = new ResizeObserver(render);
  observer.observe(group);
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      observer.disconnect();
      group.remove();
    }
  };
}
function mountToggle(host, initial) {
  let props = initial;
  const row = element6("div", "dialkit-labeled-control");
  const label = element6("span", "dialkit-labeled-control-label");
  row.append(label);
  host.append(row);
  const segmentProps = () => ({ options: [{ value: "off", label: "Off" }, { value: "on", label: "On" }], value: props.checked ? "on" : "off", onChange: (value) => props.onChange(value === "on") });
  const segmented = mountSegmentedControl(row, segmentProps());
  function render() {
    label.textContent = props.label;
    appendShortcut(label, props.shortcut, props.shortcutActive, true);
    setHint(row, props.hint);
    segmented.update(segmentProps());
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      setHint(row, void 0);
      segmented.destroy();
      row.remove();
    }
  };
}
function appendShortcut(label, shortcut, active = false, toggle = false) {
  if (!shortcut)
    return;
  label.append(element6("span", `dialkit-shortcut-pill${active ? " dialkit-shortcut-pill-active" : ""}`, toggle ? formatToggleShortcut(shortcut) : formatSliderShortcut(shortcut)));
}
function mountSlider(host, initial) {
  let props = initial;
  const wrapper = element6("div", "dialkit-slider-wrapper");
  const track = element6("div", "dialkit-slider");
  track.tabIndex = 0;
  track.setAttribute("role", "slider");
  const hashes = element6("div", "dialkit-slider-hashmarks");
  const fill = element6("div", "dialkit-slider-fill");
  const handle = element6("div", "dialkit-slider-handle");
  const label = element6("span", "dialkit-slider-label");
  const labelText = element6("span", "dialkit-slider-label-text");
  labelText.addEventListener("mouseenter", () => syncTruncatedTitle(labelText, props.label));
  const display = element6("span", "dialkit-slider-value");
  const unit = element6("span", "dialkit-slider-unit");
  const input = element6("input", "dialkit-slider-input");
  input.type = "text";
  input.inputMode = "decimal";
  input.style.display = "none";
  track.append(hashes, fill, handle, label, display, input);
  wrapper.append(track);
  host.append(wrapper);
  let editing = false, hovered = false, editable = false;
  let interacting = false, dragging = false;
  let timer;
  let hashSignature = "";
  let stopGesture = null;
  let wrapperRect = null;
  let scale = 1;
  let fillPercent = 0;
  let fillSpring = [];
  let springTarget = null;
  let stretch = 0;
  let stretchSpring;
  let seenResetCount = props.resetCount ?? 0;
  const range = () => ({ min: props.min ?? 0, max: props.max ?? 1, step: props.step ?? 0.01 });
  const formatted = () => {
    const { min, max, step } = range();
    return props.value.toFixed(decimalsForStep(step, min, max));
  };
  const percentFromValue = (value) => {
    const { min, max } = range();
    return max > min ? Math.max(0, Math.min(100, (value - min) / (max - min) * 100)) : 0;
  };
  const handleLeft = (percent) => `max(5px, calc(${percent}% - 9px))`;
  const setFill = (percent) => {
    fillPercent = percent;
    fill.style.width = `${percent}%`;
    handle.style.left = handleLeft(percent);
  };
  const stopSpring = () => {
    fillSpring.forEach((animation) => animation.cancel());
    fillSpring = [];
  };
  const springFillTo = (target) => {
    const from = fillSpring.length ? fill.getBoundingClientRect().width / (track.getBoundingClientRect().width || 1) * 100 : fillPercent;
    stopSpring();
    setFill(target);
    springTarget = target;
    const spring = { stiffness: 300, damping: 25, mass: 0.8 };
    const position = (progress) => from + (target - from) * progress;
    const animations = [
      animateSpring2(fill, (p) => ({ width: `${position(p)}%` }), spring),
      animateSpring2(handle, (p) => ({ left: handleLeft(position(p)) }), spring)
    ].filter((animation) => animation !== void 0);
    fillSpring = animations;
    animations[0]?.addEventListener("finish", () => {
      fillSpring = [];
    });
  };
  const stretchStyle = (px) => ({ width: `calc(100% + ${Math.abs(px)}px)`, transform: `translateX(${Math.min(0, px)}px)` });
  const setStretch = (px) => {
    stretchSpring?.cancel();
    stretchSpring = void 0;
    stretch = px;
    Object.assign(track.style, px ? stretchStyle(px) : { width: "", transform: "" });
  };
  const rubberStretch = (clientX) => {
    if (!wrapperRect)
      return 0;
    const sign = clientX < wrapperRect.left ? -1 : clientX > wrapperRect.right ? 1 : 0;
    const past = sign < 0 ? wrapperRect.left - clientX : clientX - wrapperRect.right;
    return sign * 8 * Math.sqrt(Math.min(Math.max(0, past - 32) / 200, 1));
  };
  const positionToValue = (clientX) => {
    const { min, max } = range();
    if (!wrapperRect)
      return props.value;
    const percent = Math.max(0, Math.min(1, (clientX - wrapperRect.left) / scale / (wrapper.offsetWidth || 1)));
    return min + percent * (max - min);
  };
  function render() {
    const { min, max, step } = range();
    const pct = percentFromValue(props.value);
    const isReset = (props.resetCount ?? 0) !== seenResetCount;
    seenResetCount = props.resetCount ?? 0;
    if (!interacting) {
      if (isReset && fillPercent !== pct)
        springFillTo(pct);
      else if (!fillSpring.length || springTarget !== pct) {
        stopSpring();
        setFill(pct);
      }
    }
    const active = hovered || interacting;
    const width = wrapper.offsetWidth;
    const dodge = width > 0 && (pct < (18 + label.offsetWidth) / width * 100 || pct > (width - 20 - display.offsetWidth) / width * 100);
    handle.style.opacity = active ? String(dodge ? 0.1 : dragging ? 0.9 : 0.5) : "0";
    handle.style.transform = `translateY(-50%) scale(${active ? 1 : 0.25}, ${active && dodge ? 0.75 : 1})`;
    handle.style.transition = "opacity 150ms, transform 200ms";
    track.classList.toggle("dialkit-slider-active", active);
    track.setAttribute("aria-label", props.label);
    track.setAttribute("aria-valuemin", String(min));
    track.setAttribute("aria-valuemax", String(max));
    track.setAttribute("aria-valuenow", String(props.value));
    track.setAttribute("aria-valuetext", `${formatted()}${props.unit ? ` ${props.unit}` : ""}`);
    labelText.textContent = props.label;
    label.replaceChildren(labelText);
    appendShortcut(label, props.shortcut, props.shortcutActive);
    if (props.unit) {
      unit.textContent = props.unit;
      if (isWordUnit(props.unit))
        unit.dataset.spaced = "true";
      else
        delete unit.dataset.spaced;
      display.replaceChildren(formatted(), unit);
    } else
      display.textContent = formatted();
    setHint(wrapper, props.hint);
    input.setAttribute("aria-label", `${props.label} value`);
    const signature = `${min}:${max}:${step}`;
    if (signature !== hashSignature) {
      hashSignature = signature;
      hashes.replaceChildren();
      const count = (max - min) / step;
      for (let i = 1; i < (count <= 10 ? count : 10); i++) {
        const hash = element6("div", "dialkit-slider-hashmark");
        hash.style.left = `${count <= 10 ? i / count * 100 : i * 10}%`;
        hashes.append(hash);
      }
    }
  }
  const commit = (value) => {
    props = { ...props, value };
    render();
    props.onChange(value);
  };
  function edit() {
    editing = true;
    input.value = formatted();
    input.style.display = "";
    display.style.display = "none";
    track.tabIndex = -1;
    input.focus();
    input.select();
  }
  function finishEdit(cancel = false) {
    if (!editing)
      return;
    editing = false;
    const value = parseFloat(input.value);
    if (!cancel && !Number.isNaN(value)) {
      const { min, max, step } = range();
      commit(roundValue(Math.max(min, Math.min(max, value)), step, min, max));
    }
    input.style.display = "none";
    display.style.display = "";
    track.tabIndex = 0;
    editable = false;
    display.classList.remove("dialkit-slider-value-editable");
  }
  track.addEventListener("keydown", (event) => {
    const { min, max, step } = range();
    handleSliderKey(event, props.value, min, max, step, (next) => {
      stopSpring();
      commit(next);
    }, edit);
  });
  track.addEventListener("pointerdown", (event) => {
    if (editing || stopGesture)
      return;
    const startValue = props.value;
    const startX = event.clientX, startY = event.clientY;
    let isClick = true;
    stopGesture = startPointerGesture(event, track, {
      move(next) {
        if (isClick && Math.hypot(next.clientX - startX, next.clientY - startY) > 3) {
          isClick = false;
          dragging = true;
        }
        if (isClick)
          return;
        setStretch(rubberStretch(next.clientX));
        const { min, max, step } = range();
        const value = positionToValue(next.clientX);
        stopSpring();
        setFill(percentFromValue(value));
        commit(roundValue(value, step, min, max));
      },
      end(cancelled, last) {
        stopGesture = null;
        if (cancelled) {
          setStretch(0);
          if (!isClick)
            commit(startValue);
        } else {
          if (isClick && last) {
            const { min, max, step } = range();
            const raw = positionToValue(last.clientX);
            const snapped = (max - min) / step <= 10 ? Math.max(min, Math.min(max, min + Math.round((raw - min) / step) * step)) : snapToDecile(raw, min, max);
            const committed = roundValue(snapped, step, min, max);
            springFillTo(percentFromValue(committed));
            commit(committed);
          }
          if (stretch !== 0) {
            const from = stretch;
            setStretch(0);
            stretchSpring = animateSpring2(track, (p) => stretchStyle(from * (1 - p)), { visualDuration: 0.35, bounce: 0.15 });
          }
        }
        interacting = false;
        dragging = false;
        render();
      }
    });
    if (!stopGesture)
      return;
    event.preventDefault();
    track.focus({ preventScroll: true });
    interacting = true;
    wrapperRect = wrapper.getBoundingClientRect();
    scale = wrapperRect.width / (wrapper.offsetWidth || 1) || 1;
    render();
  });
  track.addEventListener("mouseenter", () => {
    hovered = true;
    render();
  });
  track.addEventListener("mouseleave", () => {
    hovered = false;
    render();
  });
  display.addEventListener("mouseenter", () => {
    timer = setTimeout(() => {
      editable = true;
      display.classList.add("dialkit-slider-value-editable");
    }, 800);
  });
  display.addEventListener("mouseleave", () => {
    clearTimeout(timer);
    editable = false;
    display.classList.remove("dialkit-slider-value-editable");
  });
  display.addEventListener("pointerdown", (event) => {
    if (editable)
      event.stopPropagation();
  });
  display.addEventListener("click", (event) => {
    if (editable) {
      event.stopPropagation();
      edit();
    }
  });
  input.addEventListener("pointerdown", (event) => event.stopPropagation());
  input.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      finishEdit(event.key === "Escape");
      track.focus({ preventScroll: true });
    }
  });
  input.addEventListener("blur", () => finishEdit());
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      clearTimeout(timer);
      stopGesture?.(false);
      stopSpring();
      stretchSpring?.cancel();
      setHint(wrapper, void 0);
      wrapper.remove();
    }
  };
}
function mountTextControl(host, initial) {
  let props = initial;
  const row = element6("label", "dialkit-text-control");
  const label = element6("span", "dialkit-text-label");
  const input = element6("textarea", "dialkit-text-input");
  input.rows = 1;
  row.append(label, input);
  host.append(row);
  const size = observeTextSize(input);
  function render() {
    label.textContent = props.label;
    if (input.value !== props.value)
      input.value = props.value;
    input.placeholder = props.placeholder ?? "";
    setHint(row, props.hint);
    size.update();
  }
  input.addEventListener("input", () => {
    props = { ...props, value: input.value };
    size.update();
    props.onChange(input.value);
  });
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      size.destroy();
      setHint(row, void 0);
      row.remove();
    }
  };
}
function mountButtonGroup(host, initial) {
  const group = element6("div", "dialkit-button-group");
  host.append(group);
  function update(props) {
    group.replaceChildren(...props.buttons.map((item) => {
      const b = element6("button", "dialkit-button", item.label);
      b.addEventListener("click", item.onClick);
      return b;
    }));
  }
  update(initial);
  return {
    update,
    destroy() {
      group.remove();
    }
  };
}

// src/background-control.ts
var MODES2 = [{ value: "solid", label: "Solid" }, { value: "gradient", label: "Gradient" }, { value: "media", label: "Media" }];
var SHAPE_LABELS = { linear: "Linear", radial: "Radial", angular: "Angular", diamond: "Diamond" };
var FIT_LABELS = { fill: "Fill", fit: "Fit", stretch: "Stretch", tile: "Tile" };
var COLUMNS2 = ["left", "center", "right"];
var ROWS2 = ["top", "center", "bottom"];
var COLUMN_NAMES = ["Left", "Center", "Right"];
var ROW_NAMES = ["Top", "Middle", "Bottom"];
var ICON_FLIP = ["M7 7h13", "M16 3l4 4-4 4", "M17 17H4", "M8 13l-4 4 4 4"];
var ICON_ROTATE = ["M19.5 12a7.5 7.5 0 1 1-2.2-5.3", "M19.5 4.5v3.75h-3.75"];
var ICON_MINUS = "M5 12H19";
var ICON_GRIP = ["M12 5h.01", "M12 12h.01", "M12 19h.01"];
var ICON_UPLOAD = "M12 16V3m-4 4 4-4 4 4M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5";
var ICON_SOURCE = ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M4 16l4.5-4.5 4 4 2.5-2.5L20 18", "M15 9.5h.01"];
var REMOVE_DISTANCE = 24;
var DRAG_THRESHOLD = 3;
var STRIP_HANDLES = { start: { x: 0.5, y: 0.5 }, end: { x: 1, y: 0.5 }, width: { x: 0.5, y: 0 } };
var MAX_FILE_SIZE2 = 10 * 1024 * 1024;
var BG_HINTS = {
  mode: {
    solid: "Fills the background with one color.",
    gradient: "Fills the background with a gradient.",
    media: "Fills the background with an image or a video."
  },
  shapeTrigger: "Changes how the colors spread.",
  shape: {
    linear: "The colors run along a straight line.",
    radial: "The colors grow out from a point, in circles.",
    angular: "The colors turn around a point.",
    diamond: "The colors grow out from a point, as a diamond."
  },
  flip: "Reverses the order of the stops.",
  rotate: "Turns the gradient a quarter turn clockwise.",
  bar: "Click to add a stop here.",
  handle: "Drag to move this stop. Drag it off the bar to remove it. Double-click to change its color.",
  add: "Adds a stop in the middle of the widest gap.",
  grip: "Drag to change the order of the stops.",
  position: "Where the stop sits along the gradient, from 0 to 100%.",
  save: "Keeps this gradient in your list.",
  saved: "Click to use this gradient.",
  savedDelete: "Deletes this saved gradient.",
  drop: "Drop an image or a video here, or click to pick one.",
  preview: "Opens the options for how the media fills the background.",
  sizing: "How the media fills the background.",
  fit: {
    fill: "Covers the whole background. The media's edges may be cut off.",
    fit: "Shows all of the media inside the background.",
    stretch: "Fills the background and does not keep the media's shape.",
    tile: "Repeats the media across the background."
  },
  ratioSection: "The shape the media is cropped to.",
  ratio: (ratio) => ratio === "source" ? "Keeps the media's own shape." : `Crops the media to ${ratio}.`,
  tileSize: "How large each repeated tile is.",
  zoom: "Scales the media inside the background.",
  pin: "Which part of the media stays in view when it is cut off."
};
var hint = (part, text) => {
  part.dataset.hint = text;
};
function element7(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (el instanceof HTMLButtonElement) el.type = "button";
  return el;
}
function icon3(paths) {
  const svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg2.setAttribute("viewBox", "0 0 24 24");
  svg2.setAttribute("fill", "none");
  svg2.setAttribute("stroke", "currentColor");
  svg2.setAttribute("stroke-width", "2");
  svg2.setAttribute("stroke-linecap", "round");
  svg2.setAttribute("stroke-linejoin", "round");
  svg2.setAttribute("aria-hidden", "true");
  for (const d of typeof paths === "string" ? [paths] : paths) {
    const path = document.createElementNS(svg2.namespaceURI, "path");
    path.setAttribute("d", d);
    svg2.append(path);
  }
  return svg2;
}
function iconButton(className, label, paths) {
  const button2 = element7("button", `dialkit-background-icon-button ${className}`);
  button2.setAttribute("aria-label", label);
  button2.append(icon3(paths));
  return button2;
}
function field(options) {
  return numberField({
    ...options,
    className: "dialkit-background-field",
    digits: decimalsForStep(options.step),
    limit: (n) => roundValue(n, options.step, options.min, options.max)
  });
}
var LAYOUT_SPRING = { visualDuration: 0.25, bounce: 0.1 };
var layoutSpring = (node, frame, bounce = LAYOUT_SPRING.bounce) => animateSpring(node, frame, { visualDuration: LAYOUT_SPRING.visualDuration, bounce });
function revealRow(row) {
  let shown;
  let animation;
  row.style.overflow = "clip";
  const set = (show2) => {
    if (show2 === shown) return;
    const first = shown === void 0;
    shown = show2;
    if (first || !row.isConnected) {
      row.hidden = !show2;
      return;
    }
    const from = row.hidden ? 0 : row.getBoundingClientRect().height;
    animation?.cancel();
    row.hidden = false;
    const full = row.offsetHeight;
    const to = show2 ? full : 0;
    const gap = Number.parseFloat(getComputedStyle(row.parentElement).rowGap) || 0;
    animation = layoutSpring(row, (p) => {
      const open = clamp((from + (to - from) * p) / full, 0, 1);
      return { height: `${Math.max(0, from + (to - from) * p)}px`, opacity: String(open), marginBottom: `${-gap * (1 - open)}px` };
    });
    if (show2) return;
    if (animation) animation.onfinish = () => {
      if (!shown) row.hidden = true;
    };
    else row.hidden = true;
  };
  return { set, cancel: () => animation?.cancel() };
}
function mountBackgroundControl(host, initial) {
  let props = initial;
  let value = normalizeBackgroundValue(props.value);
  let destroyed = false;
  const emit2 = (next) => {
    if (sameBackgroundValue(next, value)) {
      render();
      return;
    }
    value = next;
    render();
    props.onChange(value);
  };
  const setGradient = (gradient) => emit2({ ...value, gradient });
  const root = element7("div", "dialkit-background");
  const hints = mountHints();
  const modes = segmentedControl("dialkit-background-modes", "Background type", MODES2, (mode) => emit2({ ...value, mode }));
  modes.buttons.forEach((button2, i) => hint(button2, BG_HINTS.mode[MODES2[i].value]));
  root.append(modes.root);
  const solidPane = element7("div", "dialkit-background-pane");
  const solidHost = element7("div", "dialkit-color-host");
  solidPane.append(solidHost);
  const solidProps = () => ({ label: "Color", value: value.color, onChange: (color) => emit2({ ...value, color }) });
  const solid = mountColorControl(solidHost, solidProps());
  const gradientPane = element7("div", "dialkit-background-pane");
  const shapeRow = element7("div", "dialkit-background-shape-row");
  const shapeTrigger = element7("button", "dialkit-select-trigger dialkit-background-shape-trigger");
  shapeTrigger.setAttribute("aria-label", "Gradient type");
  shapeTrigger.setAttribute("aria-haspopup", "listbox");
  shapeTrigger.setAttribute("aria-expanded", "false");
  const shapeValue = element7("span", "dialkit-select-value");
  const chevron = icon3(ICON_CHEVRON);
  chevron.classList.add("dialkit-select-chevron");
  shapeTrigger.append(shapeValue, chevron);
  const flipButton = iconButton("dialkit-background-flip", "Flip stops", ICON_FLIP);
  const rotateButton = iconButton("dialkit-background-rotate", "Rotate 90\xB0 clockwise", ICON_ROTATE);
  shapeRow.append(shapeTrigger, flipButton, rotateButton);
  hint(shapeTrigger, BG_HINTS.shapeTrigger);
  hint(flipButton, BG_HINTS.flip);
  hint(rotateButton, BG_HINTS.rotate);
  flipButton.addEventListener("click", () => commitEntries(entries().map(({ id, stop: stop2 }) => ({ id, stop: { ...stop2, at: Number((100 - stop2.at).toFixed(2)) } }))));
  rotateButton.addEventListener("click", () => setGradient(rotateGradient(value.gradient)));
  let shapeMenu;
  let stopShapeMenu;
  const outsideShapeMenu = (event) => {
    if (!shapeMenu?.contains(event.target) && !shapeTrigger.contains(event.target)) closeShapeMenu();
  };
  function closeShapeMenu() {
    stopShapeMenu?.();
    stopShapeMenu = void 0;
    shapeMenu?.remove();
    shapeMenu = void 0;
    shapeTrigger.dataset.open = "false";
    shapeTrigger.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outsideShapeMenu);
  }
  const openShapeMenu = () => {
    if (shapeMenu) return;
    const portal = getDialKitPortalRoot(host) ?? document.body;
    const menu = shapeMenu = element7("div", "dialkit-select-dropdown dialkit-background-shape-menu");
    menu.style.position = "fixed";
    for (const shape of GRADIENT_SHAPES) {
      const option = element7("button", "dialkit-select-option", SHAPE_LABELS[shape]);
      option.dataset.selected = String(shape === value.gradient.shape);
      hint(option, BG_HINTS.shape[shape]);
      option.addEventListener("click", () => {
        closeShapeMenu();
        setGradient(switchGradientShape(value.gradient, shape));
      });
      menu.append(option);
    }
    portal.append(menu);
    shapeTrigger.dataset.open = "true";
    shapeTrigger.setAttribute("aria-expanded", "true");
    const stopPosition = observeDropdownPosition(shapeTrigger, () => {
      if (!shapeTrigger.isConnected || !shapeTrigger.getClientRects().length) {
        closeShapeMenu();
        return;
      }
      const p = getDropdownPosition(shapeTrigger, portal, { fixed: true, dropdownHeight: menu.scrollHeight + 2 });
      Object.assign(menu.style, { top: `${p.top}px`, left: `${p.left}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px` });
    }, () => shapeMenu);
    const stopKeyboard = observeDropdownKeyboard(shapeTrigger, () => shapeMenu, closeShapeMenu);
    stopShapeMenu = () => {
      stopPosition();
      stopKeyboard();
    };
    document.addEventListener("pointerdown", outsideShapeMenu);
  };
  shapeTrigger.addEventListener("click", () => {
    if (shapeMenu) closeShapeMenu();
    else openShapeMenu();
  });
  shapeTrigger.addEventListener("keydown", (event) => openDropdownOnKey(event, openShapeMenu));
  const bar = element7("div", "dialkit-background-bar");
  const track = element7("div", "dialkit-background-track");
  const paint = element7("div", "dialkit-background-track-paint");
  paint.setAttribute("aria-hidden", "true");
  track.append(paint);
  const handleLayer = element7("div", "dialkit-background-handles");
  bar.append(track, handleLayer);
  let canvas;
  hint(bar, BG_HINTS.bar);
  let painted = "";
  const paintTrack = () => {
    const { shape, stops } = value.gradient;
    if (shape === "linear") {
      canvas?.remove();
      canvas = void 0;
      painted = "";
      paint.style.backgroundImage = backgroundGradientCss(gradientStrip(stops));
      return;
    }
    paint.style.backgroundImage = "";
    const scale = Math.min(globalThis.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(track.clientWidth * scale));
    const height2 = Math.max(1, Math.round(track.clientHeight * scale));
    const key = JSON.stringify([width, height2, shape, stops]);
    if (canvas && key === painted) return;
    painted = key;
    canvas ?? (canvas = paint.appendChild(element7("canvas", "dialkit-background-track-canvas")));
    canvas.width = width;
    canvas.height = height2;
    paintGradient(canvas, { shape, handles: STRIP_HANDLES, stops });
  };
  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(paintTrack) : void 0;
  resize?.observe(track);
  const stopsHeader = element7("div", "dialkit-background-stops-header");
  const addButton = iconButton("dialkit-background-add", "Add stop", ICON_PLUS);
  stopsHeader.append(element7("span", "dialkit-background-stops-title", "Stops"), addButton);
  hint(addButton, BG_HINTS.add);
  const stopList = element7("div", "dialkit-background-stops");
  const saveButton = element7("button", "dialkit-background-save", "Save gradient");
  hint(saveButton, BG_HINTS.save);
  const savedList = element7("div", "dialkit-background-saved");
  savedList.setAttribute("role", "group");
  savedList.setAttribute("aria-label", "Saved gradients");
  gradientPane.append(shapeRow, bar, stopsHeader, stopList, saveButton, savedList);
  let nextId5 = 0;
  let ids = value.gradient.stops.map(() => ++nextId5);
  let selectedId = ids[0];
  const reconcileIds = () => {
    const count = value.gradient.stops.length;
    if (ids.length > count) ids = ids.slice(0, count);
    while (ids.length < count) ids = [...ids, ++nextId5];
    if (!ids.includes(selectedId)) selectedId = ids[0];
  };
  const entries = () => value.gradient.stops.map((stop2, i) => ({ id: ids[i], stop: stop2 }));
  const selectedIndex = () => Math.max(0, ids.indexOf(selectedId));
  const commitEntries = (list, select2 = selectedId) => {
    const sorted = list.map((entry, i) => ({ entry, i })).sort((a, b) => a.entry.stop.at - b.entry.stop.at || a.i - b.i).map(({ entry }) => entry);
    ids = sorted.map((entry) => entry.id);
    selectedId = ids.includes(select2) ? select2 : ids[0];
    setGradient({ ...value.gradient, stops: sorted.map((entry) => entry.stop) });
  };
  const updateStop = (id, patch) => {
    commitEntries(entries().map((entry) => entry.id === id ? { id, stop: { ...entry.stop, ...patch } } : entry));
  };
  const addStop = (at) => {
    if (value.gradient.stops.length >= MAX_GRADIENT_STOPS) return;
    const position = Number(clamp(at, 0, 100).toFixed(2));
    const entry = { id: ++nextId5, stop: { at: position, color: gradientColorAt(value.gradient.stops, position) } };
    commitEntries([...entries(), entry], entry.id);
  };
  const removeStop = (id) => {
    if (value.gradient.stops.length <= MIN_GRADIENT_STOPS) return;
    const list = entries();
    const index = list.findIndex((entry) => entry.id === id);
    const select2 = id === selectedId ? (list[index - 1] ?? list[index + 1]).id : selectedId;
    commitEntries(list.filter((entry) => entry.id !== id), select2);
  };
  const select = (id) => {
    if (id === selectedId) return;
    selectedId = id;
    renderSelection();
  };
  addButton.addEventListener("click", () => addStop(widestGapMiddle(value.gradient.stops)));
  let handles = [];
  let stems = [];
  let drag;
  const fractionAt = (clientX) => {
    const rect = handleLayer.getBoundingClientRect();
    return rect.width ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
  };
  const startDrag = (event, moved) => {
    try {
      bar.setPointerCapture(event.pointerId);
    } catch {
      return;
    }
    drag = { pointer: event.pointerId, id: selectedId, x: event.clientX, y: event.clientY, moved, off: false };
    bar.dataset.dragging = "true";
  };
  const endDrag = (event, release = false) => {
    if (!drag || event && event.pointerId !== drag.pointer) return;
    const { pointer, id, off } = drag;
    drag = void 0;
    delete bar.dataset.dragging;
    if (bar.hasPointerCapture(pointer)) bar.releasePointerCapture(pointer);
    if (release && off) removeStop(id);
    else render();
  };
  bar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    const handle = event.target.closest(".dialkit-background-handle");
    if (handle) {
      select(ids[handles.indexOf(handle)]);
      handle.focus({ preventScroll: true });
      startDrag(event, false);
      return;
    }
    if (value.gradient.stops.length >= MAX_GRADIENT_STOPS) return;
    addStop(Math.round(fractionAt(event.clientX) * 100));
    handles[selectedIndex()]?.focus({ preventScroll: true });
    startDrag(event, true);
  });
  bar.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const rect = bar.getBoundingClientRect();
    drag.off = Math.max(rect.top - event.clientY, event.clientY - rect.bottom) > REMOVE_DISTANCE && value.gradient.stops.length > MIN_GRADIENT_STOPS;
    updateStop(drag.id, { at: Math.round(fractionAt(event.clientX) * 100) });
    handles[selectedIndex()]?.focus({ preventScroll: true });
  });
  bar.addEventListener("pointerup", (event) => endDrag(event, true));
  bar.addEventListener("pointercancel", (event) => endDrag(event));
  bar.addEventListener("lostpointercapture", (event) => endDrag(event));
  bar.addEventListener("dblclick", (event) => {
    const handle = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.classList.contains("dialkit-background-handle"));
    const row = handle ? rows2.get(ids[handles.indexOf(handle)]) : void 0;
    row?.root.querySelector(".dialkit-color-control:not([data-open]) .dialkit-color-swatch")?.click();
  });
  const buildHandles = () => {
    stems = value.gradient.stops.map(() => {
      const stem = element7("span", "dialkit-background-stem");
      stem.setAttribute("aria-hidden", "true");
      return stem;
    });
    handles = value.gradient.stops.map(() => {
      const handle = element7("button", "dialkit-background-handle");
      handle.setAttribute("role", "slider");
      handle.setAttribute("aria-valuemin", "0");
      handle.setAttribute("aria-valuemax", "100");
      handle.append(element7("span", "dialkit-background-handle-chip"));
      hint(handle, BG_HINTS.handle);
      handle.addEventListener("focus", () => select(ids[handles.indexOf(handle)]));
      handle.addEventListener("keydown", (event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        const id = ids[handles.indexOf(handle)];
        const at = value.gradient.stops[handles.indexOf(handle)]?.at ?? 0;
        const step = event.shiftKey ? 10 : 1;
        const next = event.key === "ArrowLeft" || event.key === "ArrowDown" ? at - step : event.key === "ArrowRight" || event.key === "ArrowUp" ? at + step : event.key === "Home" ? 0 : event.key === "End" ? 100 : void 0;
        const remove = (event.key === "Delete" || event.key === "Backspace") && value.gradient.stops.length > MIN_GRADIENT_STOPS;
        if (next === void 0 && !remove) return;
        event.preventDefault();
        event.stopPropagation();
        if (remove) removeStop(id);
        else updateStop(id, { at: clamp(Math.round(next), 0, 100) });
        handles[selectedIndex()]?.focus({ preventScroll: true });
      });
      return handle;
    });
    handleLayer.replaceChildren(...stems, ...handles);
  };
  const rows2 = /* @__PURE__ */ new Map();
  const leaving = /* @__PURE__ */ new Map();
  const slides = /* @__PURE__ */ new Map();
  let scrubbing;
  let rowDrag;
  const buildRow = (id) => {
    const index = () => ids.indexOf(id);
    const stop2 = () => value.gradient.stops[index()];
    const rowRoot = element7("div", "dialkit-background-stop");
    rowRoot.addEventListener("pointerdown", () => select(id));
    rowRoot.addEventListener("focusin", () => select(id));
    const grip = iconButton("dialkit-background-stop-grip", `Reorder stop ${index() + 1}`, ICON_GRIP);
    grip.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
    grip.firstElementChild.setAttribute("viewBox", "9 0 6 24");
    grip.firstElementChild.setAttribute("stroke-width", "3");
    hint(grip, BG_HINTS.grip);
    const position = field({
      unit: "%",
      label: `Stop ${index() + 1} position`,
      min: 0,
      max: 100,
      step: 1,
      read: () => stop2()?.at ?? 0,
      write: (at) => updateStop(id, { at }),
      onScrub: (active) => {
        scrubbing = active ? id : void 0;
      }
    });
    position.root.classList.add("dialkit-background-stop-position");
    hint(position.root, BG_HINTS.position);
    const colorHost = element7("div", "dialkit-color-host dialkit-background-stop-color");
    const color = mountColorControl(colorHost, { label: `Stop ${index() + 1}`, value: stop2().color, onChange: (next) => updateStop(id, { color: next }) });
    const opacity = field({
      unit: "%",
      label: `Stop ${index() + 1} opacity`,
      min: 0,
      max: 100,
      step: 1,
      read: () => stop2() ? colorOpacity(stop2().color) : 100,
      write: (n) => updateStop(id, { color: withOpacity(stop2().color, n) })
    });
    opacity.root.classList.add("dialkit-background-stop-opacity");
    const remove = iconButton("dialkit-background-stop-remove", "Remove stop", ICON_MINUS);
    remove.addEventListener("click", () => {
      removeStop(id);
      const next = rows2.get(selectedId);
      (next?.remove.disabled ? next.grip : next?.remove)?.focus({ preventScroll: true });
    });
    rowRoot.append(grip, position.root, colorHost, opacity.root, remove);
    const row = { id, root: rowRoot, grip, position, color, opacity, remove };
    bindRowDrag(row);
    return row;
  };
  const reorder = (base, from, to) => {
    const moved = base.map((entry) => entry.id);
    moved.splice(to, 0, ...moved.splice(from, 1));
    ids = moved;
    setGradient({ ...value.gradient, stops: moveStopColor(base.map((entry) => entry.stop), from, to) });
  };
  const paintRowDrag = () => {
    if (!rowDrag) return;
    const { id, from, to, offset, step, base } = rowDrag;
    base.forEach((entry, k) => {
      const shift = entry.id === id ? offset : from < to && k > from && k <= to ? -step : to < from && k >= to && k < from ? step : 0;
      const row = rows2.get(entry.id);
      if (row) row.root.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };
  const finishRowDrag = () => {
    if (!rowDrag) return;
    rowDrag = void 0;
    delete stopList.dataset.dragging;
    render();
    rows2.forEach((row) => {
      row.root.style.transform = "";
      delete row.root.dataset.dragging;
    });
  };
  function bindRowDrag(row) {
    row.grip.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || rowDrag) return;
      event.preventDefault();
      rowDrag = { id: row.id, pointer: event.pointerId, y: event.clientY, lifted: false, from: ids.indexOf(row.id), to: ids.indexOf(row.id), offset: 0, step: 0, base: entries() };
      row.grip.setPointerCapture(event.pointerId);
    });
    row.grip.addEventListener("pointermove", (event) => {
      if (!rowDrag || rowDrag.id !== row.id || rowDrag.pointer !== event.pointerId) return;
      const dy = event.clientY - rowDrag.y;
      if (!rowDrag.lifted) {
        if (Math.abs(dy) <= DRAG_THRESHOLD) return;
        rowDrag.lifted = true;
        rowDrag.base.forEach((entry) => stopSlide(rows2.get(entry.id).root));
        const [first, second] = rowDrag.base.map((entry) => rows2.get(entry.id).root.getBoundingClientRect());
        rowDrag.step = second ? second.top - first.top : first.height;
        stopList.dataset.dragging = "true";
        row.root.dataset.dragging = "true";
      }
      const count = rowDrag.base.length;
      rowDrag.offset = clamp(dy, -rowDrag.from * rowDrag.step, (count - 1 - rowDrag.from) * rowDrag.step);
      const to = clamp(Math.round(rowDrag.from + rowDrag.offset / rowDrag.step), 0, count - 1);
      if (to !== rowDrag.to) {
        rowDrag.to = to;
        reorder(rowDrag.base, rowDrag.from, to);
      }
      paintRowDrag();
    });
    const release = (event) => {
      if (rowDrag?.id === row.id && rowDrag.pointer === event.pointerId) finishRowDrag();
    };
    row.grip.addEventListener("pointerup", release);
    row.grip.addEventListener("pointercancel", release);
    row.grip.addEventListener("lostpointercapture", release);
    row.grip.addEventListener("keydown", (event) => {
      if (!event.altKey || event.metaKey || event.ctrlKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const from = ids.indexOf(row.id);
      const to = from + (event.key === "ArrowUp" ? -1 : 1);
      if (to < 0 || to >= ids.length) return;
      reorder(entries(), from, to);
      row.grip.focus({ preventScroll: true });
    });
  }
  const placeRows = () => {
    const list = ids.map((id) => rows2.get(id));
    const active = document.activeElement;
    const held2 = list.find((row) => row.id === scrubbing) ?? list.find((row) => row.root.contains(active)) ?? list[0];
    if (!held2.root.parentNode) stopList.append(held2.root);
    const at = list.indexOf(held2);
    for (let i = at - 1, next = held2.root; i >= 0; next = list[i--].root) {
      if (list[i].root.nextElementSibling !== next) stopList.insertBefore(list[i].root, next);
    }
    for (let i = at + 1, previous = held2.root; i < list.length; previous = list[i++].root) {
      if (previous.nextElementSibling !== list[i].root) previous.after(list[i].root);
    }
  };
  const dropRow = (row) => {
    leaving.delete(row);
    slides.delete(row.root);
    row.color.destroy();
    row.root.remove();
  };
  const syncRows = (before) => {
    for (const [id, row] of rows2) {
      if (ids.includes(id)) continue;
      rows2.delete(id);
      const top = before?.tops.get(row.root);
      stopSlide(row.root);
      if (top === void 0) {
        dropRow(row);
        continue;
      }
      row.color.close();
      row.root.inert = true;
      row.root.setAttribute("aria-hidden", "true");
      row.root.dataset.leaving = "true";
      row.root.style.top = `${top}px`;
      stopList.append(row.root);
      const fade = layoutSpring(row.root, (p) => ({ opacity: String(clamp(1 - p, 0, 1)), transform: `scale(${1 - 0.04 * clamp(p, 0, 1)})` }));
      if (!fade) {
        dropRow(row);
        continue;
      }
      leaving.set(row, fade);
      fade.onfinish = () => dropRow(row);
    }
    const entering = [];
    for (const id of ids) {
      if (rows2.has(id)) continue;
      const row = buildRow(id);
      rows2.set(id, row);
      entering.push(row);
    }
    if (!rowDrag) placeRows();
    return entering;
  };
  const renderSelection = () => {
    const index = selectedIndex();
    handles.forEach((handle, i) => {
      handle.toggleAttribute("data-selected", i === index);
      handle.style.zIndex = i === index ? "2" : "1";
    });
    stems.forEach((stem, i) => stem.toggleAttribute("data-selected", i === index));
    rows2.forEach((row) => row.root.toggleAttribute("data-selected", row.id === selectedId));
  };
  let savedSignature = "";
  const renderSaved = () => {
    const saved = DialStore.getSavedGradients(props.panelId);
    const signature = JSON.stringify(saved);
    if (signature !== savedSignature) {
      savedSignature = signature;
      savedList.replaceChildren(...saved.map(({ id, gradient }, i) => {
        const item = element7("div", "dialkit-background-saved-item");
        const swatch = element7("button", "dialkit-background-saved-swatch");
        swatch.setAttribute("aria-label", `Use saved gradient ${i + 1}`);
        swatch.style.setProperty("--dial-gradient", backgroundGradientCss(gradient));
        swatch.addEventListener("click", () => emit2({ ...value, mode: "gradient", gradient: cloneGradient(gradient) }));
        hint(swatch, BG_HINTS.saved);
        const remove = iconButton("dialkit-background-saved-delete", `Delete saved gradient ${i + 1}`, ICON_CLOSE);
        hint(remove, BG_HINTS.savedDelete);
        remove.addEventListener("click", () => DialStore.deleteGradient(props.panelId, id));
        item.append(swatch, remove);
        return item;
      }));
    }
    savedList.hidden = saved.length === 0;
    saved.forEach(({ gradient }, i) => savedList.children[i]?.firstElementChild?.setAttribute("aria-pressed", String(sameGradient(gradient, value.gradient))));
  };
  saveButton.addEventListener("click", () => DialStore.saveGradient(props.panelId, value.gradient));
  const onStore = () => {
    if (JSON.stringify(DialStore.getSavedGradients(props.panelId)) !== savedSignature) render();
  };
  let unsubscribe = DialStore.subscribe(props.panelId, onStore);
  const mediaPane = element7("div", "dialkit-background-pane dialkit-background-media");
  const fileInput = element7("input", "dialkit-background-file");
  fileInput.type = "file";
  fileInput.accept = "image/*,video/*";
  fileInput.hidden = true;
  const drop = element7("button", "dialkit-background-drop");
  const dropText = element7("span", "");
  drop.append(icon3(ICON_UPLOAD), dropText);
  hint(drop, BG_HINTS.drop);
  const preview2 = element7("button", "dialkit-background-media-preview");
  preview2.setAttribute("aria-label", "Media options");
  preview2.setAttribute("aria-haspopup", "dialog");
  preview2.setAttribute("aria-expanded", "false");
  const frame = element7("span", "dialkit-background-media-frame");
  hint(preview2, BG_HINTS.preview);
  const badge = element7("span", "dialkit-background-media-badge");
  badge.setAttribute("aria-hidden", "true");
  preview2.append(frame, badge);
  const actions = element7("div", "dialkit-background-media-actions");
  const replaceButton = element7("button", "dialkit-button", "Replace");
  const removeButton = element7("button", "dialkit-button", "Remove");
  actions.append(replaceButton, removeButton);
  const status = element7("div", "dialkit-background-status");
  status.setAttribute("role", "status");
  mediaPane.append(drop, preview2, actions, status, fileInput);
  let loading = false;
  let request2 = 0;
  let shownMedia = "";
  const setStatus = (text) => {
    status.textContent = text;
    status.hidden = !text;
  };
  const readFile = (file) => new Promise((resolve, reject) => {
    if (file.size > MAX_FILE_SIZE2) {
      reject(new Error("Choose a file smaller than 10 MB."));
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error()));
    reader.addEventListener("error", () => reject(new Error()));
    reader.readAsDataURL(file);
  });
  const acceptFile = async (file) => {
    if (!file || loading) return;
    const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : void 0;
    if (!kind) {
      setStatus("Choose an image or a video file.");
      return;
    }
    const current2 = ++request2;
    loading = true;
    setStatus("");
    render();
    try {
      const src = await (props.upload ?? readFile)(file);
      if (current2 !== request2) return;
      loading = false;
      emit2({ ...value, media: { src, kind } });
    } catch (error) {
      if (current2 !== request2) return;
      setStatus(error instanceof Error && error.message ? error.message : "This file could not be opened. Try another one.");
    } finally {
      if (current2 === request2 && !destroyed) {
        loading = false;
        render();
      }
    }
  };
  const chooseFile = () => {
    if (!loading) fileInput.click();
  };
  drop.addEventListener("click", chooseFile);
  replaceButton.addEventListener("click", chooseFile);
  removeButton.addEventListener("click", () => {
    closeOptions();
    emit2({ ...value, media: null });
    drop.focus({ preventScroll: true });
  });
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    void acceptFile(file);
  });
  mediaPane.addEventListener("dragover", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    mediaPane.dataset.dragging = "true";
  });
  mediaPane.addEventListener("dragleave", (event) => {
    if (!mediaPane.contains(event.relatedTarget)) delete mediaPane.dataset.dragging;
  });
  mediaPane.addEventListener("drop", (event) => {
    event.preventDefault();
    delete mediaPane.dataset.dragging;
    void acceptFile(event.dataTransfer?.files[0]);
  });
  let mediaElement;
  let sourceRatio;
  const renderMedia = () => {
    const media = value.media;
    const key = media ? `${media.kind}:${media.src}` : "";
    if (key !== shownMedia) {
      shownMedia = key;
      sourceRatio = void 0;
      mediaElement?.remove();
      mediaElement = void 0;
      const measured = (width2, height3) => {
        if (shownMedia !== key || !width2 || !height3) return;
        sourceRatio = width2 / height3;
        renderMedia();
      };
      if (media?.kind === "video") {
        const video = mediaElement = element7("video", "dialkit-background-media-element");
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.autoplay = true;
        video.addEventListener("loadedmetadata", () => measured(video.videoWidth, video.videoHeight));
        video.src = media.src;
      } else if (media) {
        mediaElement = element7("span", "dialkit-background-media-element");
        const image = new Image();
        image.addEventListener("load", () => measured(image.naturalWidth, image.naturalHeight));
        image.src = media.src;
      }
      if (mediaElement) frame.append(mediaElement);
    }
    if (!media || !mediaElement) return;
    const { ratio } = value.mediaDisplay;
    const [w, h] = ratio === "source" ? [sourceRatio ?? 16 / 9, 1] : ratio.split(":").map(Number);
    const box = preview2.clientWidth / preview2.clientHeight || 16 / 9;
    const width = Math.min(1, w / h / box) * 100;
    const height2 = Math.min(1, box / (w / h)) * 100;
    Object.assign(frame.style, { width: `${width}%`, height: `${height2}%`, left: `${(100 - width) / 2}%`, top: `${(100 - height2) / 2}%` });
    mediaElement.removeAttribute("style");
    for (const [property, css] of Object.entries(backgroundMediaCss(media, value.mediaDisplay))) mediaElement.style.setProperty(property, css);
  };
  const setDisplay = (patch) => emit2({ ...value, mediaDisplay: { ...value.mediaDisplay, ...patch } });
  let popup;
  let stopOptions;
  let syncOptions = () => {
  };
  const outside = (event) => {
    if (!popup?.contains(event.target) && !preview2.contains(event.target)) closeOptions();
  };
  function closeOptions(restoreFocus = false) {
    stopOptions?.();
    stopOptions = void 0;
    popup?.remove();
    popup = void 0;
    syncOptions = () => {
    };
    delete preview2.dataset.open;
    preview2.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside);
    document.removeEventListener("focusin", outside);
    if (restoreFocus) preview2.focus({ preventScroll: true });
  }
  const openOptions = (event) => {
    if (popup) {
      closeOptions();
      return;
    }
    const portal = getDialKitPortalRoot(host) ?? host;
    const shell = popup = element7("div", "dialkit-background-popover");
    shell.style.position = "fixed";
    shell.tabIndex = -1;
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-label", `${props.label} media options`);
    const section = (title, control) => {
      const wrap = element7("div", "dialkit-background-popover-section");
      wrap.append(element7("div", "dialkit-background-popover-label", title), control);
      shell.append(wrap);
      return wrap;
    };
    const fits = segmentedControl("dialkit-background-fits", "Sizing", MEDIA_FITS.map((fit) => ({ value: fit, label: FIT_LABELS[fit] })), (fit) => setDisplay({ fit }));
    fits.buttons.forEach((button2, i) => hint(button2, BG_HINTS.fit[MEDIA_FITS[i]]));
    hint(section("Sizing", fits.root), BG_HINTS.sizing);
    const tileSizeWrap = element7("div", "dialkit-background-tile-size");
    const tileSizeProps = () => ({
      label: "Tile Size",
      unit: "%",
      min: Math.round(MEDIA_TILE_SIZE.min * 100),
      max: Math.round(MEDIA_TILE_SIZE.max * 100),
      step: Math.round(MEDIA_TILE_SIZE.step * 100),
      value: Math.round(value.mediaDisplay.tileSize * 100),
      seekOnPress: true,
      hint: BG_HINTS.tileSize,
      onChange: (size) => setDisplay({ tileSize: size / 100 })
    });
    const tileSize = mountSlider(tileSizeWrap, tileSizeProps());
    shell.append(tileSizeWrap);
    const tileSizeRow = revealRow(tileSizeWrap);
    const ratios = segmentedControl("dialkit-background-ratios", "Ratio", MEDIA_RATIOS.map((ratio) => ratio === "source" ? { value: ratio, label: "Source", icon: icon3(ICON_SOURCE) } : { value: ratio, label: ratio }), (ratio) => setDisplay({ ratio }));
    ratios.buttons.forEach((button2, i) => hint(button2, BG_HINTS.ratio(MEDIA_RATIOS[i])));
    hint(section("Ratio", ratios.root), BG_HINTS.ratioSection);
    const zoomProps = () => ({ label: "Zoom", unit: "\xD7", ...MEDIA_ZOOM, value: value.mediaDisplay.zoom, seekOnPress: true, hint: BG_HINTS.zoom, onChange: (zoom2) => setDisplay({ zoom: zoom2 }) });
    const zoom = mountSlider(shell, zoomProps());
    const grid = element7("div", "dialkit-background-position");
    grid.setAttribute("role", "radiogroup");
    grid.setAttribute("aria-label", "Pin");
    const pill = element7("span", "dialkit-background-position-pill");
    pill.setAttribute("aria-hidden", "true");
    grid.append(pill);
    const cells = ROWS2.flatMap((y, row) => COLUMNS2.map((x, column) => {
      const cell = element7("button", "dialkit-background-position-cell");
      cell.setAttribute("role", "radio");
      cell.setAttribute("aria-label", `${ROW_NAMES[row]}, ${COLUMN_NAMES[column]}`);
      cell.append(element7("span", "dialkit-background-position-dot"));
      cell.addEventListener("click", () => setDisplay({ position: { x, y } }));
      grid.append(cell);
      return cell;
    }));
    grid.addEventListener("keydown", (event2) => {
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event2.key];
      if (!move || event2.altKey || event2.metaKey || event2.ctrlKey) return;
      event2.preventDefault();
      event2.stopPropagation();
      const { x, y } = value.mediaDisplay.position;
      const column = clamp(COLUMNS2.indexOf(x) + move[0], 0, 2);
      const row = clamp(ROWS2.indexOf(y) + move[1], 0, 2);
      setDisplay({ position: { x: COLUMNS2[column], y: ROWS2[row] } });
      cells[row * 3 + column].focus({ preventScroll: true });
    });
    hint(section("Pin", grid), BG_HINTS.pin);
    syncOptions = () => {
      const display = value.mediaDisplay;
      fits.set(display.fit);
      tileSizeRow.set(display.fit === "tile");
      tileSize.update(tileSizeProps());
      ratios.set(display.ratio);
      zoom.update(zoomProps());
      const picked = ROWS2.indexOf(display.position.y) * 3 + COLUMNS2.indexOf(display.position.x);
      pill.style.transform = `translate(${picked % 3 * 100}%, ${Math.floor(picked / 3) * 100}%)`;
      cells.forEach((cell, i) => {
        cell.setAttribute("aria-checked", String(i === picked));
        cell.tabIndex = i === picked ? 0 : -1;
      });
    };
    shell.addEventListener("keydown", (event2) => {
      if (event2.key === "Escape") {
        event2.preventDefault();
        event2.stopPropagation();
        closeOptions(true);
        return;
      }
      if (event2.key === "Tab") {
        const stops = Array.from(shell.querySelectorAll('button, input, [tabindex="0"]')).filter((el) => el.tabIndex >= 0 && el.getClientRects().length > 0);
        if (event2.shiftKey && document.activeElement === stops[0] || !event2.shiftKey && document.activeElement === stops[stops.length - 1]) {
          event2.preventDefault();
          closeOptions(true);
          return;
        }
      }
      if (!isHintKey(event2)) event2.stopPropagation();
    });
    portal.append(shell);
    syncOptions();
    const stopPosition = observeDropdownPosition(preview2, () => {
      if (!popup) return;
      if (!host.isConnected || !preview2.getClientRects().length) {
        closeOptions();
        return;
      }
      const scale = preview2.getBoundingClientRect().width / preview2.offsetWidth || 1;
      const p = getDropdownPosition(preview2, portal, { dropdownHeight: popup.scrollHeight + 2, width: 280, maxHeight: 480, preferSide: true, fixed: true, gap: 8, scale });
      Object.assign(popup.style, { width: `${p.width / scale}px`, maxHeight: `${p.maxHeight / scale}px`, scale: scale === 1 ? "" : String(scale), transformOrigin: p.above ? "bottom" : "top" });
      const width = popup.offsetWidth;
      const height2 = popup.offsetHeight;
      Object.assign(popup.style, { left: `${p.left - width * (1 - scale) / 2}px`, top: `${p.top - (p.above ? height2 * (1 - scale) : 0)}px` });
    }, () => popup);
    stopOptions = () => {
      stopPosition();
      tileSizeRow.cancel();
      tileSize.destroy();
      zoom.destroy();
      fits.disconnect();
      ratios.disconnect();
    };
    preview2.dataset.open = "true";
    preview2.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    if (event.detail > 0) shell.focus({ preventScroll: true });
    else shell.querySelector('.dialkit-background-fits [data-active="true"]')?.focus({ preventScroll: true });
  };
  preview2.addEventListener("click", openOptions);
  root.append(solidPane, gradientPane, mediaPane);
  host.append(root);
  const panes = { solid: solidPane, gradient: gradientPane, media: mediaPane };
  let shownMode;
  let height;
  let paneFade;
  const blocks = () => [...Object.values(panes).flatMap((pane) => [...pane.children]).filter((el) => el !== stopList), ...[...rows2.values()].map((row) => row.root)];
  const topIn = (el) => {
    let top = 0;
    let node = el;
    while (node instanceof HTMLElement && node !== root) {
      top += node.offsetTop;
      node = node.offsetParent;
    }
    return top;
  };
  const measure = () => {
    if (!shownMode || !root.getClientRects().length) return;
    const tops = /* @__PURE__ */ new Map();
    for (const el of blocks()) if (el.getClientRects().length) tops.set(el, topIn(el));
    return { height: root.offsetHeight, mode: shownMode, tops };
  };
  function stopSlide(el) {
    slides.get(el)?.animation.cancel();
    slides.delete(el);
  }
  const slide = (el, from) => {
    const to = topIn(el);
    const running = slides.get(el);
    if (running?.to === to && running.animation.playState === "running") return;
    stopSlide(el);
    const offset = from - to;
    if (Math.abs(offset) < 0.5) return;
    const animation = layoutSpring(el, (p) => ({ transform: `translateY(${offset * (1 - p)}px)` }));
    if (!animation) return;
    slides.set(el, { animation, to });
    if (!el.classList.contains("dialkit-background-stop")) return;
    el.dataset.moving = "true";
    const settle = () => {
      const now = slides.get(el)?.animation;
      if (!now || now === animation || now.playState !== "running") delete el.dataset.moving;
    };
    animation.addEventListener("finish", settle);
    animation.addEventListener("cancel", settle);
  };
  const springHeight = (from) => {
    const pane = panes[value.mode];
    const to = pane.offsetTop + pane.offsetHeight;
    if (height?.to === to && height.animation.playState === "running") return;
    height?.animation.cancel();
    height = void 0;
    delete root.dataset.resizing;
    if (Math.abs(from - to) < 0.5) return;
    const animation = layoutSpring(root, (p) => ({ height: `${from + (to - from) * p}px` }));
    if (!animation) return;
    root.dataset.resizing = "true";
    height = { animation, to };
    animation.onfinish = () => {
      if (height?.animation !== animation) return;
      height = void 0;
      delete root.dataset.resizing;
    };
  };
  const animateLayout = (before, entering) => {
    if (value.mode !== before.mode) {
      paneFade?.cancel();
      paneFade = layoutSpring(panes[value.mode], (p) => ({ opacity: String(clamp(p, 0, 1)) }), 0);
    } else {
      if (!rowDrag) for (const el of blocks()) {
        const from = before.tops.get(el);
        if (from !== void 0 && el.getClientRects().length) slide(el, from);
      }
      for (const row of entering) {
        const animation = layoutSpring(row.root, (p) => ({ opacity: String(clamp(p, 0, 1)), transform: `scale(${0.96 + 0.04 * clamp(p, 0, 1)})` }));
        if (animation) slides.set(row.root, { animation, to: topIn(row.root) });
      }
    }
    springHeight(before.height);
  };
  function render() {
    if (destroyed) return;
    const before = measure();
    modes.root.setAttribute("aria-label", `${props.label} type`);
    modes.set(value.mode);
    solidPane.hidden = value.mode !== "solid";
    gradientPane.hidden = value.mode !== "gradient";
    mediaPane.hidden = value.mode !== "media";
    if (value.mode !== "gradient") closeShapeMenu();
    if (value.mode !== "media" || !value.media) closeOptions();
    solid.update(solidProps());
    const stops = value.gradient.stops;
    reconcileIds();
    shapeValue.textContent = SHAPE_LABELS[value.gradient.shape];
    shapeMenu?.querySelectorAll(".dialkit-select-option").forEach((option, i) => {
      option.dataset.selected = String(GRADIENT_SHAPES[i] === value.gradient.shape);
    });
    if (!gradientPane.hidden) paintTrack();
    if (handles.length !== stops.length) buildHandles();
    handles.forEach((handle, i) => {
      const stop2 = stops[i];
      handle.style.setProperty("--dial-stop-at", `${stop2.at}%`);
      handle.style.setProperty("--dial-color", stop2.color);
      stems[i].style.setProperty("--dial-stop-at", `${stop2.at}%`);
      handle.setAttribute("aria-label", `Stop ${i + 1}`);
      handle.setAttribute("aria-valuenow", String(stop2.at));
      handle.setAttribute("aria-valuetext", `${stop2.at}%, ${stop2.color}`);
      handle.toggleAttribute("data-off", drag?.off === true && ids[i] === drag.id);
    });
    bar.toggleAttribute("data-full", stops.length >= MAX_GRADIENT_STOPS);
    const entering = syncRows(before);
    ids.forEach((id, i) => {
      const row = rows2.get(id);
      row.position.input.setAttribute("aria-label", `Stop ${i + 1} position`);
      row.position.sync();
      row.grip.setAttribute("aria-label", `Reorder stop ${i + 1}`);
      row.color.update({ label: `Stop ${i + 1}`, value: stops[i].color, onChange: (next) => updateStop(id, { color: next }) });
      row.opacity.input.setAttribute("aria-label", `Stop ${i + 1} opacity`);
      row.opacity.sync();
      row.remove.disabled = stops.length <= MIN_GRADIENT_STOPS;
      row.remove.setAttribute("aria-label", `Remove stop ${i + 1}`);
    });
    renderSelection();
    addButton.disabled = stops.length >= MAX_GRADIENT_STOPS;
    renderSaved();
    const media = value.media;
    drop.hidden = !!media;
    drop.disabled = loading;
    dropText.textContent = loading ? "Loading\u2026" : "Upload or drop an image or a video";
    preview2.hidden = actions.hidden = !media;
    replaceButton.disabled = removeButton.disabled = loading;
    renderMedia();
    const display = value.mediaDisplay;
    const fit = display.fit === "tile" ? `Tile ${Math.round(display.tileSize * 100)}%` : FIT_LABELS[display.fit];
    badge.textContent = `${fit} \xB7 ${display.ratio === "source" ? "Source" : display.ratio} \xB7 ${display.zoom}\xD7`;
    if (!status.textContent) status.hidden = true;
    syncOptions();
    if (before) animateLayout(before, entering);
    shownMode = value.mode;
  }
  render();
  return {
    update(next) {
      if (next.panelId !== props.panelId) {
        unsubscribe();
        unsubscribe = DialStore.subscribe(next.panelId, onStore);
      }
      props = next;
      const incoming = normalizeBackgroundValue(next.value);
      if (!sameBackgroundValue(incoming, value)) {
        endDrag();
        finishRowDrag();
        value = incoming;
      }
      render();
    },
    destroy() {
      destroyed = true;
      request2++;
      unsubscribe();
      resize?.disconnect();
      endDrag();
      closeShapeMenu();
      closeOptions();
      modes.disconnect();
      slides.forEach(({ animation }) => animation.cancel());
      height?.animation.cancel();
      paneFade?.cancel();
      solid.destroy();
      rows2.forEach((row) => row.color.destroy());
      leaving.forEach((fade, row) => {
        fade.cancel();
        dropRow(row);
      });
      hints.destroy();
      root.remove();
    }
  };
}

// src/fields-control.ts
function scaleFields(ranges, values, index, next) {
  const base = values.map((value, i) => Math.max(ranges[i].min, Math.min(ranges[i].max, value)));
  const from = base[index];
  const ratio = from !== 0;
  let low = -Infinity;
  let high = Infinity;
  ranges.forEach(({ min, max }, i) => {
    const value = base[i];
    if (!ratio) {
      low = Math.max(low, min - value);
      high = Math.min(high, max - value);
    } else if (value !== 0) {
      low = Math.max(low, Math.min(min / value, max / value));
      high = Math.min(high, Math.max(min / value, max / value));
    }
  });
  const amount = Math.max(low, Math.min(high, ratio ? next / from : next - from));
  return base.map((value, i) => {
    const { min, max, step } = ranges[i];
    return roundValue(ratio ? value * amount : value + amount, step, min, max);
  });
}
function createFieldLock() {
  let anchor;
  return {
    /** Every field's value after moving field `index` to `next`. */
    change(ranges, current2, index, next) {
      if (!anchor || anchor.index !== index || anchor.written.some((value, i) => value !== current2[i])) {
        anchor = { index, base: current2, written: current2 };
      }
      anchor.written = scaleFields(ranges, anchor.base, index, next);
      return anchor.written;
    },
    /**
     * Ends a scrub or a committed edit. A field that started at 0 moved the
     * others by an amount, not a ratio, so its next edit starts again from
     * the values it reached.
     */
    settle() {
      if (anchor && anchor.base[anchor.index] === 0) anchor = void 0;
    },
    reset() {
      anchor = void 0;
    }
  };
}
function resetFields(controls, values, defaults) {
  const updates = {};
  for (const { path } of controls) {
    if (path in defaults && values[path] !== defaults[path]) updates[path] = defaults[path];
  }
  return updates;
}
function element8(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (tag === "button") el.type = "button";
  return el;
}
function strokeIcon(paths) {
  const svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg2.setAttribute("viewBox", "0 0 24 24");
  svg2.setAttribute("fill", "none");
  svg2.setAttribute("stroke", "currentColor");
  svg2.setAttribute("stroke-width", "2");
  svg2.setAttribute("stroke-linecap", "round");
  svg2.setAttribute("stroke-linejoin", "round");
  svg2.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS(svg2.namespaceURI, "path");
    path.setAttribute("d", d);
    svg2.append(path);
  }
  return svg2;
}
function rangeOf(control) {
  return { min: control.min ?? 0, max: control.max ?? 1, step: control.step ?? 0.01 };
}
function mountFields(host, initial) {
  let props = initial;
  let values = props.values;
  let signature = "";
  const fieldLock = createFieldLock();
  let scrub;
  let fields = [];
  const root = element8("div", "dialkit-fields");
  root.setAttribute("role", "group");
  const caption = element8("div", "dialkit-fields-caption");
  const label = element8("span", "dialkit-fields-label");
  const reset = element8("button", "dialkit-fields-reset");
  reset.append(strokeIcon(ICON_RESET));
  const lock = element8("button", "dialkit-fields-lock");
  lock.append(strokeIcon(ICON_LINK));
  caption.append(label, reset);
  const row = element8("div", "dialkit-fields-row");
  root.append(caption, row);
  host.append(root);
  const axes = () => props.controls.filter((control) => control.type === "slider");
  const lockControl = () => props.controls.find((control) => control.type === "toggle");
  const locked = () => {
    const control = lockControl();
    return control ? values[control.path] === true : false;
  };
  const read = (control) => {
    const value = values[control.path];
    return typeof value === "number" ? value : rangeOf(control).min;
  };
  const format = (control) => {
    const { min, max, step } = rangeOf(control);
    return read(control).toFixed(decimalsForStep(step, min, max));
  };
  function emit2(updates) {
    if (Object.keys(updates).length === 0) return;
    values = { ...values, ...updates };
    render();
    props.onChange(updates);
  }
  function change(index, next) {
    const controls = axes();
    const ranges = controls.map(rangeOf);
    const current2 = controls.map(read);
    let result;
    if (locked()) {
      result = fieldLock.change(ranges, current2, index, next);
    } else {
      const { min, max, step } = ranges[index];
      result = current2.map((value, i) => i === index ? roundValue(next, step, min, max) : value);
    }
    const updates = {};
    controls.forEach((control, i) => {
      if (result[i] !== current2[i]) updates[control.path] = result[i];
    });
    emit2(updates);
    return result[index];
  }
  function commit(index, next) {
    change(index, next);
    fieldLock.settle();
  }
  function endScrub() {
    const id = scrub?.id;
    if (scrub?.moved) fieldLock.settle();
    scrub = void 0;
    fields.forEach(({ field: field2, axis }) => {
      delete field2.dataset.scrubbing;
      if (id !== void 0 && axis.hasPointerCapture(id)) axis.releasePointerCapture(id);
    });
  }
  function createField(index) {
    const field2 = element8("div", "dialkit-fields-field");
    const axis = element8("span", "dialkit-fields-axis");
    axis.setAttribute("aria-hidden", "true");
    const value = element8("button", "dialkit-fields-value");
    field2.append(axis, value);
    const state = { field: field2, axis, value };
    const control = () => axes()[index];
    let scrubbed = false;
    const finish = (apply) => {
      const input = state.input;
      if (!input) return;
      state.input = void 0;
      const text = input.value.trim();
      const number2 = text === "" ? NaN : Number(text);
      if (apply && text !== format(control()) && Number.isFinite(number2)) commit(index, number2);
      input.replaceWith(value);
      render();
    };
    value.addEventListener("click", () => {
      if (state.input) return;
      const input = element8("input", "dialkit-fields-input");
      input.type = "text";
      input.inputMode = "decimal";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", `${props.label} ${control().label}`);
      input.value = input.defaultValue = format(control());
      input.addEventListener("blur", () => finish(true));
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key === "Enter" || event.key === "Escape") {
          event.preventDefault();
          finish(event.key === "Enter");
          return;
        }
        if (event.altKey || event.metaKey || event.ctrlKey || !["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(event.key)) return;
        event.preventDefault();
        const { min, max, step } = rangeOf(control());
        const draft = input.value.trim() === "" ? NaN : Number(input.value);
        const next = sliderKeyValue(event.key, Number.isFinite(draft) ? draft : read(control()), min, max, step, event.shiftKey);
        if (next !== void 0) commit(index, next);
        input.value = input.defaultValue = format(control());
        input.select();
      });
      state.input = input;
      value.replaceWith(input);
      input.focus();
      input.select();
    });
    axis.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || scrub) return;
      event.preventDefault();
      const active = document.activeElement;
      if (active instanceof HTMLElement && root.contains(active)) active.blur();
      const current2 = read(control());
      scrub = { id: event.pointerId, index, x: event.clientX, value: current2, applied: current2, moved: false };
      scrubbed = false;
      axis.setPointerCapture(event.pointerId);
    });
    axis.addEventListener("pointermove", (event) => {
      if (!scrub || event.pointerId !== scrub.id) return;
      const dx = event.clientX - scrub.x;
      if (!scrub.moved && Math.abs(dx) < 3) return;
      scrub.moved = true;
      scrubbed = true;
      field2.dataset.scrubbing = "true";
      scrub.x = event.clientX;
      const { min, max, step } = rangeOf(control());
      const target = Math.max(min, Math.min(max, scrub.value + dx * step * (event.shiftKey ? 10 : 1)));
      scrub.applied = change(index, target);
      scrub.value = Math.abs(scrub.applied - target) > step / 2 ? scrub.applied : target;
    });
    axis.addEventListener("pointerup", (event) => {
      if (event.pointerId === scrub?.id) endScrub();
    });
    axis.addEventListener("pointercancel", (event) => {
      if (event.pointerId === scrub?.id) endScrub();
    });
    axis.addEventListener("lostpointercapture", (event) => {
      if (event.pointerId === scrub?.id) endScrub();
    });
    axis.addEventListener("click", (event) => {
      if (scrubbed) event.preventDefault();
      scrubbed = false;
    });
    row.append(field2);
    return state;
  }
  reset.addEventListener("click", () => {
    fieldLock.reset();
    emit2(resetFields(props.controls, values, props.defaults));
  });
  lock.addEventListener("click", () => {
    const control = lockControl();
    if (!control) return;
    fieldLock.reset();
    emit2({ [control.path]: !locked() });
  });
  function build() {
    const next = axes().map((control) => control.path).join("\n");
    if (next === signature) return;
    signature = next;
    endScrub();
    fieldLock.reset();
    fields.forEach(({ field: field2 }) => {
      setHint(field2, void 0);
      field2.remove();
    });
    fields = axes().map((_, index) => createField(index));
  }
  function render() {
    root.setAttribute("aria-label", props.label);
    setHint(root, props.hint);
    label.textContent = props.label;
    reset.setAttribute("aria-label", `Reset ${props.label}`);
    if (Object.keys(resetFields(props.controls, values, props.defaults)).length > 0) {
      reset.dataset.changed = "true";
    } else {
      if (document.activeElement === reset) fields[0]?.value.focus();
      delete reset.dataset.changed;
    }
    const lockMeta = lockControl();
    if (lockMeta) {
      if (lock.parentNode !== caption) caption.append(lock);
      lock.setAttribute("aria-label", `${lockMeta.label} ${props.label}`);
      lock.setAttribute("aria-pressed", String(locked()));
    } else {
      lock.remove();
    }
    axes().forEach((control, index) => {
      const { field: field2, axis, value, input } = fields[index];
      const text = format(control);
      axis.textContent = control.label;
      setHint(field2, control.hint);
      value.textContent = text;
      value.setAttribute("aria-label", `${props.label} ${control.label}: ${text}`);
      if (input && input.value === input.defaultValue && input.value !== text) {
        input.value = input.defaultValue = text;
        if (document.activeElement === input) input.select();
      }
    });
  }
  build();
  render();
  return {
    update(next) {
      props = next;
      values = next.values;
      build();
      const scrubbed = scrub && axes()[scrub.index];
      if (scrub && scrubbed && read(scrubbed) !== scrub.applied) {
        scrub.value = scrub.applied = read(scrubbed);
      }
      render();
    },
    destroy() {
      endScrub();
      fields.forEach(({ field: field2 }) => setHint(field2, void 0));
      setHint(root, void 0);
      root.remove();
    }
  };
}

// src/control-presence.ts
function mergeControls(rendered, controls) {
  const present = new Set(controls.map((control) => control.path));
  const rows2 = [...controls];
  let previous;
  for (const row of rendered) {
    if (!present.has(row.path)) {
      rows2.splice(previous === void 0 ? 0 : rows2.findIndex((control) => control.path === previous) + 1, 0, row);
    }
    previous = row.path;
  }
  return rows2;
}

// src/preset-menu.ts
var ROW = ".dialkit-preset-item[data-preset-id]";
var DRAG_THRESHOLD_PX = 3;
var GLIDE_MS = 200;
var LONG_PRESS_MS = 400;
function versionNamePrefix(noun = "version") {
  return noun === "sequence" ? "Sequence" : void 0;
}
function observePresetMenu(getPopup, reorder) {
  let frame = 0;
  let dispose;
  let stopped = false;
  const connect = () => {
    if (stopped) return;
    const popup = getPopup();
    if (!popup?.isConnected) {
      frame = requestAnimationFrame(connect);
      return;
    }
    const rows2 = () => Array.from(popup.querySelectorAll(ROW));
    const move = (id, to) => {
      const ids = rows2().map((row) => row.dataset.presetId).filter((other) => other !== id);
      ids.splice(to, 0, id);
      reorder(ids);
    };
    const reset = () => {
      delete popup.dataset.dragging;
      for (const row of rows2()) {
        row.style.transform = "";
        delete row.dataset.dragging;
      }
    };
    const layout = ({ from, to, offset, step }) => rows2().forEach((row, index) => {
      const shift = index === from ? offset : from < to && index > from && index <= to ? -step : to < from && index >= to && index < from ? step : 0;
      row.style.transform = shift ? `translateY(${shift}px)` : "";
    });
    let drag;
    const stopDrag = () => {
      if (drag) clearTimeout(drag.hold);
      drag = void 0;
      document.removeEventListener("pointermove", pointermove);
      document.removeEventListener("pointerup", pointerup);
      document.removeEventListener("pointercancel", pointercancel);
    };
    const swallow = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const lift = (current2) => {
      const [first, second] = rows2().map((row) => row.getBoundingClientRect().top);
      if (second === void 0) {
        stopDrag();
        return;
      }
      current2.lifted = true;
      current2.scale = popup.offsetHeight ? popup.getBoundingClientRect().height / popup.offsetHeight || 1 : 1;
      current2.step = (second - first) / current2.scale;
      popup.dataset.dragging = "true";
      current2.row.dataset.dragging = "true";
    };
    const pointermove = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dy = event.clientY - drag.startY;
      if (!drag.lifted) {
        if (event.pointerType === "touch") {
          if (Math.hypot(event.clientX - drag.startX, dy) > DRAG_THRESHOLD_PX) stopDrag();
          return;
        }
        if (Math.abs(dy) <= DRAG_THRESHOLD_PX) return;
        lift(drag);
        if (!drag?.lifted) return;
      }
      const last = rows2().length - 1;
      drag.offset = Math.min(Math.max(dy / drag.scale, -drag.from * drag.step), (last - drag.from) * drag.step);
      drag.to = Math.min(Math.max(Math.round(drag.from + drag.offset / drag.step), 0), last);
      layout(drag);
    };
    const pointerup = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const done = drag;
      stopDrag();
      if (!done.lifted) return;
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, true));
      const end = (done.to - done.from) * done.step;
      const glide = done.row.animate(
        [{ transform: `translateY(${done.offset}px)` }, { transform: `translateY(${end}px)` }],
        { duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : GLIDE_MS, easing: "cubic-bezier(0.25, 1, 0.5, 1)", fill: "forwards" }
      );
      glide.onfinish = () => {
        glide.cancel();
        reset();
        if (done.to !== done.from) move(done.id, done.to);
      };
    };
    const pointercancel = (event) => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const done = drag;
      stopDrag();
      if (done.lifted) reset();
    };
    const touchmove = (event) => {
      if (drag?.lifted) event.preventDefault();
    };
    const contextmenu = (event) => {
      if (drag) event.preventDefault();
    };
    const pointerdown = (event) => {
      const target = event.target;
      const row = target.closest(ROW);
      if (drag || popup.dataset.dragging || event.button !== 0 || !row || target.closest("input, .dialkit-preset-actions")) return;
      const current2 = { row, id: row.dataset.presetId, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, from: rows2().indexOf(row), to: 0, offset: 0, step: 0, scale: 1, lifted: false, hold: 0 };
      if (event.pointerType === "touch") current2.hold = window.setTimeout(() => {
        if (drag === current2) lift(current2);
      }, LONG_PRESS_MS);
      drag = current2;
      document.addEventListener("pointermove", pointermove);
      document.addEventListener("pointerup", pointerup);
      document.addEventListener("pointercancel", pointercancel);
    };
    const keydown = (event) => {
      const target = event.target;
      const row = target.closest(ROW);
      if (!event.altKey || event.metaKey || event.ctrlKey || !["ArrowUp", "ArrowDown"].includes(event.key) || !row || target instanceof HTMLInputElement) return;
      event.preventDefault();
      event.stopPropagation();
      const id = row.dataset.presetId;
      const list = rows2();
      const to = Math.min(Math.max(list.indexOf(row) + (event.key === "ArrowUp" ? -1 : 1), 0), list.length - 1);
      if (list[to] === row) return;
      move(id, to);
      queueMicrotask(() => popup.querySelector(`${ROW}[data-preset-id="${CSS.escape(id)}"] .dialkit-preset-name`)?.focus({ preventScroll: true }));
    };
    const click = (event) => {
      event.target.closest(".dialkit-preset-more")?.focus({ preventScroll: true });
    };
    popup.addEventListener("pointerdown", pointerdown);
    popup.addEventListener("touchmove", touchmove, { passive: false });
    popup.addEventListener("contextmenu", contextmenu);
    popup.addEventListener("keydown", keydown);
    popup.addEventListener("click", click);
    dispose = () => {
      if (drag?.lifted) reset();
      stopDrag();
      popup.removeEventListener("pointerdown", pointerdown);
      popup.removeEventListener("touchmove", touchmove);
      popup.removeEventListener("contextmenu", contextmenu);
      popup.removeEventListener("keydown", keydown);
      popup.removeEventListener("click", click);
    };
  };
  frame = requestAnimationFrame(connect);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    dispose?.();
  };
}

// src/versions/spring.ts
function bakedSpring(easing, duration) {
  const stops = easing.replace(/^linear\(|\)$/g, "").split(",").map((part) => {
    const [value, position] = part.trim().split(/\s+/);
    return { value: parseFloat(value), at: position ? parseFloat(position) / 100 : NaN };
  });
  if (isNaN(stops[0].at)) stops[0].at = 0;
  if (isNaN(stops[stops.length - 1].at)) stops[stops.length - 1].at = 1;
  for (let i = 1; i < stops.length; i++) {
    if (!isNaN(stops[i].at)) continue;
    let j = i;
    while (isNaN(stops[j].at)) j++;
    const step = (stops[j].at - stops[i - 1].at) / (j - i + 1);
    for (let n = i; n < j; n++) stops[n].at = stops[i - 1].at + step * (n - i + 1);
  }
  return {
    easing,
    duration,
    timeAt: (p) => {
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1];
        const b = stops[i];
        if (b.value < p) continue;
        const t = b.value === a.value ? b.at : a.at + (p - a.value) / (b.value - a.value) * (b.at - a.at);
        return Math.max(0, t) * duration;
      }
      return duration;
    }
  };
}
var GALLERY_SPRING = bakedSpring(
  "linear(0, 0.0043, 0.0162 1.83%, 0.0853 4.56%, 0.5106 15.52%, 0.6846 20.99%, 0.7529 23.73%, 0.8258 27.38%, 0.8684 30.12%, 0.9118, 0.9428 37.42%, 0.9686, 0.9842 46.55%, 0.9944, 0.9992 57.5%, 1.0013 64.8%, 1.0002 99.48%)",
  0.4681
);

// src/versions/grid.ts
var CARD_RADIUS = 14;
var SETTLE_FADE_MS = 140;
var current = null;
function openVersionGrid(options) {
  current?.close();
  registerSceneProperties();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let versions = options.versions;
  let activeKey = options.activeKey;
  let focusKey = activeKey;
  let closing = false;
  let animations = [];
  const overlay = element6("div", "dialkit-version-overlay");
  overlay.dataset.theme = options.theme ?? "system";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Versions");
  const scroller = element6("div", "dialkit-version-overlay-scroll");
  const grid = element6("div", "dialkit-version-overlay-grid");
  const close2 = element6("button", "dialkit-version-overlay-close");
  close2.setAttribute("aria-label", "Close versions");
  close2.append(icon2(ICON_CLOSE));
  scroller.append(grid);
  overlay.append(scroller, close2);
  const cards = /* @__PURE__ */ new Map();
  const focusCard = (key, opts) => cards.get(key)?.querySelector(".dialkit-version-card-frame")?.focus(opts);
  const render = () => {
    grid.textContent = "";
    cards.clear();
    grid.style.setProperty("--dialkit-version-aspect", String(window.innerWidth / window.innerHeight));
    grid.style.setProperty("--dialkit-version-columns", String(columnsFor(versions.length)));
    for (const version of versions) {
      const card = element6("div", "dialkit-version-card");
      card.dataset.key = version.key;
      const frame = element6("button", "dialkit-version-card-frame");
      frame.setAttribute("aria-label", version.name);
      if (version.thumbnail) {
        const img = element6("img");
        img.src = version.thumbnail.src;
        img.alt = "";
        img.draggable = false;
        img.decoding = "sync";
        frame.append(img);
      }
      const label = element6("span", "dialkit-version-card-label");
      label.textContent = version.name;
      label.title = "Double-click to rename";
      label.addEventListener("dblclick", () => editLabel(version.key, label, frame));
      card.append(frame, label);
      frame.addEventListener("click", () => choose(version.key));
      frame.addEventListener("focus", () => {
        focusKey = version.key;
      });
      cards.set(version.key, card);
      grid.append(card);
    }
    reserveDialKitSpace();
  };
  const editLabel = (key, label, frame) => {
    if (closing || !options.onRename) return;
    const previous = versions.find((v) => v.key === key)?.name ?? label.textContent ?? "";
    const input = element6("input", "dialkit-version-card-input");
    input.value = previous;
    input.setAttribute("aria-label", "Version name");
    let done = false;
    const end = (save) => {
      if (done) return;
      done = true;
      const name = input.value.trim();
      if (save && name && name !== previous) {
        options.onRename(key, name);
        versions = versions.map((v) => v.key === key ? { ...v, name } : v);
        label.textContent = name;
        frame.setAttribute("aria-label", name);
      }
      input.replaceWith(label);
      frame.focus({ preventScroll: true });
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        end(true);
      } else if (e.key === "Escape") {
        e.preventDefault();
        end(false);
      }
    });
    input.addEventListener("blur", () => end(true));
    label.replaceWith(input);
    input.focus();
    input.select();
  };
  const reserveDialKitSpace = () => {
    const panel = document.querySelector('.dialkit-panel:not([data-mode="inline"])');
    const rect = panel?.getBoundingClientRect();
    const gutter = 32;
    scroller.style.paddingRight = "";
    scroller.style.paddingLeft = "";
    if (!rect || rect.width === 0) return;
    if (rect.left > window.innerWidth / 2) scroller.style.paddingRight = `${window.innerWidth - rect.left + gutter}px`;
    else scroller.style.paddingLeft = `${rect.right + gutter}px`;
  };
  const zoomedInto = (key) => {
    const frame = cards.get(key)?.querySelector(".dialkit-version-card-frame");
    if (!frame) return null;
    const prev = grid.style.transform;
    grid.style.transform = "none";
    const home = frame.getBoundingClientRect();
    const origin = grid.getBoundingClientRect();
    grid.style.transform = prev;
    const s = window.innerWidth / home.width;
    const tx = -origin.x - s * (home.x - origin.x);
    const ty = -origin.y - s * (home.y - origin.y);
    return `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
  };
  const animateTo = (transform, scene) => {
    const style = getComputedStyle(grid);
    const from = {
      transform: style.transform === "none" ? "translate3d(0px, 0px, 0) scale(1)" : style.transform,
      scene: parseFloat(getComputedStyle(overlay).getPropertyValue("--dialkit-scene")) || 0,
      radius: style.getPropertyValue("--dialkit-card-radius").trim() || "0px"
    };
    animations.forEach((a) => a.cancel());
    const scale = scaleOf2(transform);
    const timing = {
      duration: reduceMotion ? 0 : GALLERY_SPRING.duration * 1e3,
      easing: GALLERY_SPRING.easing,
      fill: "forwards"
    };
    overlay.dataset.animating = "true";
    animations = [
      grid.animate([
        { transform: from.transform, "--dialkit-card-radius": from.radius },
        { transform, "--dialkit-card-radius": `${CARD_RADIUS * scene / scale}px` }
      ], timing),
      overlay.animate([{ "--dialkit-scene": from.scene }, { "--dialkit-scene": scene }], timing)
    ];
    return Promise.all(animations.map((a) => a.finished)).then(
      () => {
        delete overlay.dataset.animating;
      },
      () => {
      }
      // superseded by a newer transition
    );
  };
  const finish = () => {
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onResize);
    if (current === handle) current = null;
    const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reduceMotion ? 0 : SETTLE_FADE_MS,
      easing: "linear",
      fill: "forwards"
    });
    fade.onfinish = () => overlay.remove();
    options.onClose?.();
  };
  const choose = (requested) => {
    if (closing) return;
    const key = versions.some((v) => v.key === requested) ? requested : activeKey;
    closing = true;
    overlay.dataset.closing = "true";
    if (key !== activeKey) {
      options.onSelect(key);
      activeKey = key;
    }
    const target = zoomedInto(key);
    if (!target) {
      finish();
      return;
    }
    let done = false;
    const settle = () => {
      if (!done) {
        done = true;
        finish();
      }
    };
    animateTo(target, 0).then(settle);
    setTimeout(settle, GALLERY_SPRING.duration * 750);
  };
  const onKey = (e) => {
    if (e.target instanceof HTMLInputElement && overlay.contains(e.target)) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      choose(activeKey);
      return;
    }
    const columns = columnsFor(versions.length);
    const arrows = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
    if (e.key in arrows) {
      e.preventDefault();
      const index = versions.findIndex((v) => v.key === focusKey);
      const next = versions[Math.max(0, Math.min(versions.length - 1, (index < 0 ? 0 : index) + arrows[e.key]))];
      focusCard(next.key);
    }
  };
  const onResize = () => {
    if (closing) return;
    animations.forEach((a) => a.cancel());
    delete overlay.dataset.animating;
    render();
  };
  close2.addEventListener("click", () => choose(activeKey));
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("resize", onResize);
  overlay.style.setProperty("--dialkit-scene", "0");
  overlay.style.visibility = "hidden";
  document.body.append(overlay);
  render();
  const anchor = cards.get(activeKey);
  if (anchor) scroller.scrollTop = Math.max(0, anchor.offsetTop - (scroller.clientHeight - anchor.offsetHeight) / 2);
  const start = zoomedInto(activeKey);
  if (start) {
    grid.style.transform = start;
    grid.style.setProperty("--dialkit-card-radius", "0px");
  }
  overlay.style.visibility = "";
  animateTo("translate3d(0px, 0px, 0) scale(1)", 1).then(() => {
    if (closing) return;
    overlay.style.setProperty("--dialkit-scene", "1");
    grid.style.transform = "";
    grid.style.removeProperty("--dialkit-card-radius");
    animations.forEach((a) => a.cancel());
    animations = [];
  });
  focusCard(activeKey, { preventScroll: true });
  const handle = {
    select: (key) => choose(key),
    dismiss: () => choose(activeKey),
    close: () => {
      if (closing) return;
      closing = true;
      animations.forEach((a) => a.cancel());
      finish();
    },
    update: (next, nextActive) => {
      versions = next;
      activeKey = nextActive;
      for (const [key, card] of cards) {
        if (versions.some((v) => v.key === key)) continue;
        card.remove();
        cards.delete(key);
      }
      if (versions.some((v) => !cards.has(v.key)) && !closing) {
        render();
        return;
      }
      for (const version of versions) {
        const card = cards.get(version.key);
        const img = card?.querySelector("img");
        if (img && version.thumbnail && img.src !== version.thumbnail.src) img.src = version.thumbnail.src;
        const label = card?.querySelector(".dialkit-version-card-label");
        if (label && label.textContent !== version.name) label.textContent = version.name;
      }
    }
  };
  current = handle;
  return handle;
}
function scaleOf2(transform) {
  const match2 = /scale\(([^)]+)\)/.exec(transform);
  return match2 ? parseFloat(match2[1]) : 1;
}
var registered = false;
function registerSceneProperties() {
  if (registered || typeof CSS === "undefined" || !("registerProperty" in CSS)) return;
  registered = true;
  for (const [name, syntax, initialValue] of [
    ["--dialkit-scene", "<number>", "1"],
    ["--dialkit-card-radius", "<length>", `${CARD_RADIUS}px`]
  ]) {
    try {
      CSS.registerProperty({ name, syntax, inherits: true, initialValue });
    } catch {
    }
  }
}
function columnsFor(count) {
  const width = window.innerWidth;
  const max = width >= 1100 ? 3 : width >= 680 ? 2 : 1;
  return Math.max(1, Math.min(max, Math.max(count, 2)));
}

// src/versions/capture.ts
var SKIP_TAGS = /* @__PURE__ */ new Set(["SCRIPT", "NOSCRIPT", "TEMPLATE", "IFRAME", "LINK", "META"]);
var FROZEN = "animation: none !important; transition: none !important; caret-color: transparent !important;";
async function rasterizeViewport({ ignore, scale }) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const canvasFrames = await snapshotCanvases(ignore);
  const root = document.documentElement;
  const clone = root.cloneNode(true);
  const pairs = [];
  collectPairs(root, clone, pairs);
  const pseudoRules = [];
  const resources = [];
  let pseudoId = 0;
  for (const [source, copy] of pairs) {
    if (SKIP_TAGS.has(source.tagName) || source !== root && source.matches(ignore)) {
      copy.remove();
      continue;
    }
    const style = getComputedStyle(source);
    if (style.display === "none") {
      copy.remove();
      continue;
    }
    let css = inlineStyle(style) + FROZEN;
    copy.removeAttribute("class");
    for (const pseudo of ["::before", "::after"]) {
      const ps = getComputedStyle(source, pseudo);
      if (ps.content && ps.content !== "none" && ps.content !== "normal") {
        const cls = `dk-capture-${pseudoId++}`;
        copy.classList.add(cls);
        pseudoRules.push(`.${cls}${pseudo}{${inlineStyle(ps)}${FROZEN}}`);
      }
    }
    if (source instanceof HTMLCanvasElement) {
      const img = document.createElement("img");
      img.src = canvasFrames.get(source) ?? "";
      img.setAttribute("style", css);
      copy.replaceWith(img);
      continue;
    }
    if (source instanceof HTMLVideoElement) {
      const img = document.createElement("img");
      img.src = videoFrame(source);
      img.setAttribute("style", css);
      copy.replaceWith(img);
      continue;
    }
    if (source instanceof HTMLImageElement && copy instanceof HTMLImageElement) {
      const src = source.currentSrc || source.src;
      copy.removeAttribute("srcset");
      copy.removeAttribute("loading");
      if (src && !src.startsWith("data:")) {
        resources.push(toDataUrl(src).then((data) => {
          copy.src = data;
        }));
      }
    }
    if (source instanceof HTMLInputElement || source instanceof HTMLTextAreaElement) {
      copy.setAttribute("value", source.value);
      if (copy instanceof HTMLTextAreaElement) copy.textContent = source.value;
    }
    const urls = [...css.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]).filter((u) => !u.startsWith("data:"));
    if (urls.length) {
      resources.push(Promise.all(urls.map(async (u) => [u, await toDataUrl(u)])).then((pairs2) => {
        for (const [u, data] of pairs2) css = css.split(u).join(data);
        copy.setAttribute("style", css);
      }));
    }
    copy.setAttribute("style", css);
  }
  await Promise.all(resources);
  const body = clone.querySelector("body");
  body?.setAttribute("style", `${body.getAttribute("style") ?? ""}; margin-top: ${-window.scrollY}px; margin-left: ${-window.scrollX}px;`);
  clone.querySelectorAll("style").forEach((node) => node.remove());
  const styleEl = document.createElement("style");
  styleEl.textContent = pseudoRules.join("\n");
  clone.querySelector("head")?.append(styleEl);
  clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
  const markup = new XMLSerializer().serializeToString(clone);
  const svg2 = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject x="0" y="0" width="100%" height="100%">${markup}</foreignObject></svg>`;
  const image = new Image();
  image.decoding = "async";
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg2)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = pageBackground();
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
function collectPairs(source, copy, out) {
  out.push([source, copy]);
  const a = source.children;
  const b = copy.children;
  for (let i = 0; i < a.length; i++) collectPairs(a[i], b[i], out);
}
function inlineStyle(style) {
  let css = "";
  for (let i = 0; i < style.length; i++) {
    const name = style[i];
    css += `${name}:${style.getPropertyValue(name)};`;
  }
  return css;
}
function snapshotCanvases(ignore) {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      const frames = /* @__PURE__ */ new Map();
      for (const canvas of Array.from(document.querySelectorAll("canvas"))) {
        if (canvas.width === 0 || canvas.height === 0 || canvas.closest(ignore)) continue;
        try {
          const copy = document.createElement("canvas");
          copy.width = canvas.width;
          copy.height = canvas.height;
          copy.getContext("2d").drawImage(canvas, 0, 0);
          frames.set(canvas, copy.toDataURL("image/webp", 0.92));
        } catch {
        }
      }
      resolve(frames);
    });
  });
}
function videoFrame(video) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvas.toDataURL("image/webp", 0.9);
  } catch {
    return video.poster || "";
  }
}
var dataUrlCache = /* @__PURE__ */ new Map();
function toDataUrl(url) {
  let cached = dataUrlCache.get(url);
  if (!cached) {
    cached = fetch(url).then((res) => res.blob()).then((blob) => new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    })).catch(() => "");
    dataUrlCache.set(url, cached);
  }
  return cached;
}
function pageBackground() {
  for (const el of [document.body, document.documentElement]) {
    const color = getComputedStyle(el).backgroundColor;
    if (color && color !== "transparent" && !/rgba\(.*,\s*0\)$/.test(color)) return color;
  }
  return "#ffffff";
}

// src/versions/thumbnails.ts
var BASE_VERSION = "base";
var THUMBNAIL_WIDTH = 720;
var THUMBNAIL_QUALITY = 0.8;
var IGNORE_SELECTOR = ".dialkit-root, .dialkit-version-overlay, [data-dialkit-ignore]";
var MAX_STORED_CHARS = 15e5;
function versionKey(presetId) {
  return presetId ?? BASE_VERSION;
}
var ThumbnailStoreImpl = class {
  constructor() {
    this.cache = /* @__PURE__ */ new Map();
    this.stale = /* @__PURE__ */ new Map();
    /** Stale versions to recapture once the page settles, kept across a remount under a new id. */
    this.due = /* @__PURE__ */ new Map();
    this.listeners = /* @__PURE__ */ new Set();
    DialStore.subscribePanelMoves?.((from, to) => this.move(from, to));
  }
  /** A hot update remounted the panel under a new id (Solid, Svelte, Vue); its captures go with it. */
  move(from, to) {
    const cached = this.cache.get(cacheKey(from, to));
    if (cached) {
      this.cache.delete(cacheKey(from, to));
      this.cache.set(cacheKey(to), cached);
    }
    for (const byPanel of [this.stale, this.due]) {
      const keys = byPanel.get(from);
      byPanel.delete(from);
      if (keys) byPanel.set(to, keys);
    }
    if (cached) callListeners(this.listeners);
  }
  get(panelId, key) {
    return this.read(panelId)[key];
  }
  getAll(panelId) {
    return this.read(panelId);
  }
  set(panelId, key, thumbnail2) {
    this.stale.get(panelId)?.delete(key);
    this.due.get(panelId)?.delete(key);
    const next = { ...this.read(panelId), [key]: thumbnail2 };
    this.write(panelId, next);
  }
  /** The version's values changed since its thumbnail was captured. */
  markStale(panelId, key) {
    let keys = this.stale.get(panelId);
    if (!keys) this.stale.set(panelId, keys = /* @__PURE__ */ new Set());
    keys.add(key);
  }
  isStale(panelId, key) {
    return this.stale.get(panelId)?.has(key) ?? false;
  }
  /** Recapture this stale version once the page settles; a watcher started later for the panel picks it up. */
  markDue(panelId, key) {
    let keys = this.due.get(panelId);
    if (!keys) this.due.set(panelId, keys = /* @__PURE__ */ new Set());
    keys.add(key);
  }
  isDue(panelId, key) {
    return this.due.get(panelId)?.has(key) ?? false;
  }
  delete(panelId, key) {
    this.stale.get(panelId)?.delete(key);
    this.due.get(panelId)?.delete(key);
    const current2 = this.read(panelId);
    if (!(key in current2)) return;
    const next = { ...current2 };
    delete next[key];
    this.write(panelId, next);
  }
  /** Drop thumbnails whose versions no longer exist. */
  prune(panelId, keys) {
    const current2 = this.read(panelId);
    const keep2 = new Set(keys);
    if (Object.keys(current2).every((key) => keep2.has(key))) return;
    const next = {};
    for (const key of keys) if (current2[key]) next[key] = current2[key];
    this.write(panelId, next);
  }
  /** The panel and its versions are gone for good, so its captures can go too. */
  forget(panelId) {
    this.cache.delete(cacheKey(panelId));
    this.stale.delete(panelId);
    this.due.delete(panelId);
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  read(panelId) {
    const key = cacheKey(panelId);
    const cached = this.cache.get(key);
    if (cached) return cached;
    let parsed = {};
    try {
      const raw = storageFor(panelId)?.getItem(storageKey(panelId));
      if (raw) parsed = JSON.parse(raw);
    } catch {
    }
    this.cache.set(key, parsed);
    return parsed;
  }
  write(panelId, value) {
    this.cache.set(cacheKey(panelId), value);
    this.persist(panelId, value);
    callListeners(this.listeners);
  }
  persist(panelId, value) {
    const storage = storageFor(panelId);
    if (!storage) return;
    const entries = Object.entries(value).sort((a, b) => b[1].capturedAt - a[1].capturedAt);
    for (let keep2 = entries.length; keep2 >= 0; keep2--) {
      const text = JSON.stringify(Object.fromEntries(entries.slice(0, keep2)));
      if (text.length > MAX_STORED_CHARS && keep2 > 0) continue;
      try {
        storage.setItem(storageKey(panelId), text);
        return;
      } catch {
      }
    }
  }
};
function storageFor(panelId) {
  const config = DialStore.getPresetStorage(panelId);
  if (!config || typeof window === "undefined") return null;
  try {
    return config.storage === "sessionStorage" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}
function storageKey(panelId) {
  return `${DialStore.getPresetStorage(panelId).key}:thumbnails`;
}
function cacheKey(panelId, slotOf = panelId) {
  return `${panelId}\0${DialStore.getPresetStorage(slotOf)?.key ?? ""}`;
}
var ThumbnailStore = /* @__PURE__ */ pageSingleton("ThumbnailStore", () => new ThumbnailStoreImpl());
async function captureViewport() {
  if (typeof window === "undefined") return null;
  try {
    const canvas = await rasterizeViewport({
      ignore: IGNORE_SELECTOR,
      scale: Math.min(window.devicePixelRatio || 1, 2)
    });
    return { canvas, thumbnail: toThumbnail(canvas, window.innerWidth, window.innerHeight) };
  } catch {
    return null;
  }
}
function toThumbnail(canvas, width, height) {
  const scale = Math.min(1, THUMBNAIL_WIDTH / width);
  const out = document.createElement("canvas");
  out.width = Math.round(width * scale);
  out.height = Math.round(height * scale);
  const ctx = out.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return {
    src: out.toDataURL("image/webp", THUMBNAIL_QUALITY),
    width,
    height,
    capturedAt: Date.now()
  };
}

// src/versions/controller.ts
var SETTLE_DELAY_MS = 900;
function listVersions(panelId) {
  const thumbnails = ThumbnailStore.getAll(panelId);
  const presets = DialStore.getPresets(panelId);
  return [
    { key: BASE_VERSION, presetId: null, name: DialStore.getBaseName(panelId), thumbnail: thumbnails[BASE_VERSION] },
    ...presets.map((preset) => ({
      key: preset.id,
      presetId: preset.id,
      name: preset.name,
      locked: preset.locked,
      thumbnail: thumbnails[preset.id]
    }))
  ];
}
function selectVersion(panelId, key) {
  if (key === BASE_VERSION) DialStore.clearActivePreset(panelId);
  else DialStore.loadPreset(panelId, key);
}
function renameVersion(panelId, key, name) {
  DialStore.renamePreset(panelId, key === BASE_VERSION ? null : key, name);
}
function deleteVersion(panelId, key) {
  if (key === BASE_VERSION || DialStore.getPresets(panelId).find((p) => p.id === key)?.locked) return;
  DialStore.deletePreset(panelId, key);
  ThumbnailStore.delete(panelId, key);
}
function watchVersionThumbnails(panelId) {
  const activeKey = () => versionKey(DialStore.getActivePresetId(panelId));
  const valuesOf = () => JSON.stringify(DialStore.getValues(panelId));
  let timer;
  let lastValues = valuesOf();
  let lastKey = activeKey();
  let lastEdits = DialStore.hasEdits(panelId);
  let capturing = null;
  let stopped = false;
  const missing = (key) => {
    const thumbnail2 = ThumbnailStore.get(panelId, key);
    return !thumbnail2 || thumbnail2.values !== void 0 && thumbnail2.values !== valuesOf();
  };
  const capture = () => {
    capturing ?? (capturing = (async () => {
      const key = activeKey();
      const values = valuesOf();
      const result = await captureViewport();
      if (!result || stopped || key !== activeKey()) return;
      ThumbnailStore.set(panelId, key, { ...result.thumbnail, values });
      if (valuesOf() !== values) ThumbnailStore.markStale(panelId, key);
    })().finally(() => {
      capturing = null;
    }));
    return capturing;
  };
  const flush = async () => {
    await capturing;
    const key = activeKey();
    if (missing(key) || ThumbnailStore.isStale(panelId, key)) await capture();
    DialStore.keepEdits(panelId);
  };
  const captureMissingSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const key = activeKey();
      if (stopped || !missing(key) && !ThumbnailStore.isDue(panelId, key) || DialStore.hasEdits(panelId)) return;
      if (document.querySelector(".dialkit-version-overlay, .dialkit-appshot")) {
        captureMissingSoon();
        return;
      }
      void capture();
    }, SETTLE_DELAY_MS);
  };
  const unsubscribe = DialStore.subscribe(panelId, () => {
    const values = valuesOf();
    const key = activeKey();
    const edits = DialStore.hasEdits(panelId);
    if (key !== lastKey) captureMissingSoon();
    else if (values !== lastValues) ThumbnailStore.markStale(panelId, key);
    else if (lastEdits && !edits && ThumbnailStore.isStale(panelId, key)) {
      ThumbnailStore.markDue(panelId, key);
      captureMissingSoon();
    }
    lastValues = values;
    lastKey = key;
    lastEdits = edits;
  });
  ThumbnailStore.prune(panelId, [BASE_VERSION, ...DialStore.getPresets(panelId).map((p) => p.id)]);
  ThumbnailStore.markStale(panelId, lastKey);
  captureMissingSoon();
  return {
    flush,
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      unsubscribe();
      queueMicrotask(() => {
        const gone = !DialStore.getPanel(panelId) && Object.keys(DialStore.getValues(panelId)).length === 0;
        if (gone) ThumbnailStore.forget(panelId);
      });
    }
  };
}
function openVersionsOverview(panelId, theme, onClose) {
  const key = versionKey(DialStore.getActivePresetId(panelId));
  const handle = openVersionGrid({
    versions: listVersions(panelId),
    activeKey: key,
    theme,
    onSelect: (next) => selectVersion(panelId, next),
    onRename: (next, name) => renameVersion(panelId, next, name),
    onClose: () => {
      stopThumbnails();
      stopVersions();
      onClose?.();
    }
  });
  const refresh = () => handle.update(listVersions(panelId), versionKey(DialStore.getActivePresetId(panelId)));
  const stopThumbnails = ThumbnailStore.subscribe(refresh);
  const stopVersions = DialStore.subscribe(panelId, refresh);
  return handle;
}

// src/vanilla/menus.ts
function popupMenu(trigger, className, kind, populate, observe) {
  let popup;
  let stopKeyboard, stopPosition, stopObserve;
  const outside = (event) => {
    if (!eventWithin(event, trigger, popup))
      close2();
  };
  function close2() {
    stopKeyboard?.();
    stopPosition?.();
    stopObserve?.();
    stopKeyboard = stopPosition = stopObserve = void 0;
    popup?.remove();
    popup = void 0;
    trigger.dataset.open = "false";
    trigger.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside);
  }
  function open() {
    if (popup || trigger.disabled)
      return;
    const root = getDialKitPortalRoot(trigger) ?? document.body;
    popup = element6("div", className);
    popup.style.position = "fixed";
    root.append(popup);
    populate(popup);
    trigger.dataset.open = "true";
    trigger.setAttribute("aria-expanded", "true");
    stopPosition = observeDropdownPosition(trigger, () => {
      if (!popup)
        return;
      if (!trigger.isConnected || !trigger.getClientRects().length) {
        close2();
        return;
      }
      const p = getDropdownPosition(trigger, root, { fixed: true, dropdownHeight: popup.scrollHeight + 2, ...kind === "help" ? { width: 280 } : {} });
      Object.assign(popup.style, { top: `${p.top}px`, left: `${p.left}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px` });
    }, () => popup);
    stopKeyboard = observeDropdownKeyboard(trigger, () => popup, close2, kind);
    stopObserve = observe?.(() => popup);
    document.addEventListener("pointerdown", outside);
  }
  const click = () => {
    if (popup)
      close2();
    else
      open();
  };
  const key = (e) => openDropdownOnKey(e, open);
  trigger.setAttribute("aria-haspopup", kind === "select" ? "listbox" : kind === "presets" ? "menu" : "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.addEventListener("click", click);
  trigger.addEventListener("keydown", key);
  return {
    close: close2,
    refresh() {
      if (popup)
        populate(popup);
    },
    destroy() {
      close2();
      trigger.removeEventListener("click", click);
      trigger.removeEventListener("keydown", key);
    }
  };
}
var normalizeOptions = (options) => options.map((option) => typeof option === "string" ? { value: option, label: option.replace(/\b\w/g, (c) => c.toUpperCase()) } : option);
function mountSegmentedSelect(host, initial) {
  let props = initial;
  const row = element6("div", "dialkit-labeled-control");
  const label = element6("span", "dialkit-labeled-control-label");
  host.append(row);
  const segmentProps = () => ({ options: normalizeOptions(props.options), value: props.value, onChange: props.onChange, label: props.label });
  const segmented = mountSegmentedControl(row, segmentProps());
  function render() {
    label.textContent = props.label;
    if (props.hideLabel) {
      row.dataset.hideLabel = "true";
      label.remove();
    } else {
      delete row.dataset.hideLabel;
      if (!label.isConnected)
        row.prepend(label);
    }
    setHint(row, props.hint);
    segmented.update(segmentProps());
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      setHint(row, void 0);
      segmented.destroy();
      row.remove();
    }
  };
}
function mountSelectControl(host, initial) {
  return initial.display === "segmented" ? mountSegmentedSelect(host, initial) : mountSelectDropdown(host, initial);
}
function mountSelectDropdown(host, initial) {
  let props = initial;
  const row = element6("div", "dialkit-select-row");
  const trigger = element6("button", "dialkit-select-trigger");
  const label = element6("span", "dialkit-select-label");
  const right = element6("div", "dialkit-select-right");
  const value = element6("span", "dialkit-select-value");
  right.append(value, icon2(ICON_CHEVRON, "dialkit-select-chevron"));
  trigger.append(label, right);
  row.append(trigger);
  host.append(row);
  const options = () => normalizeOptions(props.options);
  const menu = popupMenu(trigger, "dialkit-select-dropdown", "select", (popup) => {
    popup.replaceChildren(...options().map((option) => {
      const b = element6("button", "dialkit-select-option", option.label);
      b.dataset.selected = String(option.value === props.value);
      b.addEventListener("click", () => {
        props.onChange(option.value);
        menu.close();
      });
      return b;
    }));
  });
  function render() {
    label.textContent = props.label;
    value.textContent = options().find((o) => o.value === props.value)?.label ?? props.value;
    trigger.disabled = !props.options.length;
    setHint(row, props.hint);
    menu.refresh();
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      menu.destroy();
      setHint(row, void 0);
      row.remove();
    }
  };
}
function mountPresetManager(host, initial) {
  let props = initial;
  let editingId = null;
  const row = element6("div", "dialkit-preset-manager");
  const trigger = element6("button", "dialkit-preset-trigger");
  const label = element6("span", "dialkit-preset-label");
  trigger.setAttribute("aria-label", "Versions");
  trigger.append(label, icon2(ICON_CHEVRON, "dialkit-select-chevron"));
  row.append(trigger);
  host.append(row);
  const iconButton2 = (className, ariaLabel, paths, onClick) => {
    const b = element6("button", className);
    b.setAttribute("aria-label", ariaLabel);
    b.append(icon2(paths));
    if (onClick)
      b.addEventListener("click", onClick);
    return b;
  };
  const presetRow = (preset) => {
    const item = element6("div", "dialkit-preset-item");
    item.dataset.active = String(preset.id === props.activePresetId);
    item.dataset.presetId = preset.id;
    item.dataset.locked = String(!!preset.locked);
    item.addEventListener("click", (event) => {
      if (event.target.closest("input, .dialkit-preset-actions"))
        return;
      DialStore.loadPreset(props.panelId, preset.id);
      menu.close();
    });
    item.append(icon2(preset.id === props.activePresetId ? ICON_CHECK : [], "dialkit-preset-check"));
    if (editingId === preset.id) {
      const input = element6("input", "dialkit-preset-input");
      input.value = preset.name;
      input.setAttribute("aria-label", `${props.noun === "sequence" ? "Sequence" : "Version"} name`);
      let done = false;
      const finish = (commit) => {
        if (done)
          return;
        done = true;
        editingId = null;
        if (commit)
          DialStore.renamePreset(props.panelId, preset.id, input.value);
        menu.refresh();
      };
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key !== "Enter" && event.key !== "Escape")
          return;
        event.preventDefault();
        finish(event.key === "Enter");
      });
      input.addEventListener("blur", () => finish(true));
      item.append(input);
      requestAnimationFrame(() => {
        input.focus();
        input.select();
      });
      return item;
    }
    const lock = () => iconButton2("dialkit-preset-lock", `${preset.locked ? "Unlock" : "Lock"} ${preset.name}`, preset.locked ? ICON_LOCK : ICON_LOCK_OPEN, () => DialStore.setPresetLocked(props.panelId, preset.id, !preset.locked));
    const actions = element6("div", "dialkit-preset-actions");
    if (preset.locked)
      actions.append(lock());
    else {
      const more = iconButton2("dialkit-preset-more", `More actions for ${preset.name}`, ICON_MORE);
      setHint(more, versionHints(props.noun).versionActions);
      actions.append(more);
    }
    actions.append(iconButton2("dialkit-preset-rename", `Rename ${preset.name}`, ICON_PENCIL, () => {
      editingId = preset.id;
      menu.refresh();
    }));
    if (!preset.locked)
      actions.append(lock(), iconButton2("dialkit-preset-delete", `Delete ${preset.name}`, ICON_TRASH, () => deleteVersion(props.panelId, preset.id)));
    item.append(element6("button", "dialkit-preset-name", preset.name), actions);
    return item;
  };
  const menu = popupMenu(trigger, "dialkit-preset-dropdown", "presets", (popup) => {
    popup.querySelectorAll("[data-hint]").forEach((node) => setHint(node, void 0));
    const base = element6("div", "dialkit-preset-item");
    base.dataset.active = String(props.activePresetId === null);
    base.addEventListener("click", () => {
      DialStore.clearActivePreset(props.panelId);
      menu.close();
    });
    base.append(icon2(props.activePresetId === null ? ICON_CHECK : [], "dialkit-preset-check"), element6("button", "dialkit-preset-name", DialStore.getBaseName(props.panelId)));
    const divider = element6("div", "dialkit-preset-divider");
    divider.setAttribute("role", "separator");
    const create = element6("button", "dialkit-preset-create");
    create.append(icon2(ICON_PLUS, "dialkit-preset-check"), document.createTextNode(`New ${props.noun ?? "version"}`));
    create.addEventListener("click", () => {
      if (props.onAdd) props.onAdd();
      else DialStore.saveNewPreset(props.panelId, versionNamePrefix(props.noun));
      menu.close();
      trigger.focus();
    });
    popup.replaceChildren(base, ...props.presets.map(presetRow), divider, create);
  }, (getPopup) => observePresetMenu(getPopup, (ids) => DialStore.reorderPresets(props.panelId, ids)));
  function render() {
    const active = props.presets.find((p) => p.id === props.activePresetId);
    label.textContent = active?.name ?? DialStore.getBaseName(props.panelId);
    trigger.dataset.hasPreset = String(!!active);
    setHint(trigger, versionHints(props.noun).versions);
    if (!editingId)
      menu.refresh();
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      menu.destroy();
      setHint(trigger, void 0);
      row.remove();
    }
  };
}
function mountShortcutsMenu(host, initial) {
  let props = initial;
  const trigger = element6("button", "dialkit-shortcuts-trigger");
  trigger.setAttribute("aria-label", "Keyboard shortcuts");
  trigger.append(icon2(["M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z", "M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"]));
  host.append(trigger);
  const menu = popupMenu(trigger, "dialkit-shortcuts-dropdown", "help", (popup) => {
    const panel = DialStore.getPanel(props.panelId);
    popup.replaceChildren(element6("div", "dialkit-shortcuts-title", "Keyboard Shortcuts"));
    const list = element6("div", "dialkit-shortcuts-list");
    for (const [path, shortcut] of Object.entries(panel?.shortcuts ?? {})) {
      const row = element6("div", "dialkit-shortcuts-row");
      const interaction = shortcut.interaction ?? "scroll";
      row.append(element6("span", "dialkit-shortcuts-row-key", formatToggleShortcut(shortcut)), element6("span", "dialkit-shortcuts-row-label", findControl(panel.controls, path)?.label ?? path), element6("span", "dialkit-shortcuts-row-mode", interaction === "scroll-only" ? "scroll" : `key+${interaction}`));
      list.append(row);
    }
    popup.append(list, element6("div", "dialkit-shortcuts-hint", "See pill badges on controls for keys"));
  });
  const render = () => {
    trigger.style.display = Object.keys(DialStore.getPanel(props.panelId)?.shortcuts ?? {}).length ? "" : "none";
    menu.refresh();
  };
  const stop2 = DialStore.subscribeGlobal(render);
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      stop2();
      menu.destroy();
      trigger.remove();
    }
  };
}

// src/easing-control.ts
var nextId4 = 0;
var MORPH_MS = 250;
function mountEasingVisualization(host, initial) {
  let props = initial;
  let value = normalizeEase(props.easing.ease);
  let width = 256;
  let height = 180;
  let shown;
  let morphFrame = 0;
  let lastOutsideChange = -Infinity;
  let drag;
  const root = document.createElement("div");
  root.className = "dialkit-easing-viz";
  root.setAttribute("aria-label", "B\xE9zier easing curve");
  const svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg2.setAttribute("aria-hidden", "true");
  const shape = (tag, className) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    node.setAttribute("class", className);
    svg2.append(node);
    return node;
  };
  const reference = shape("line", "dialkit-easing-reference");
  const tangents = [shape("line", "dialkit-easing-tangent"), shape("line", "dialkit-easing-tangent")];
  const path = shape("path", "dialkit-easing-curve");
  const endpoints = [shape("circle", "dialkit-easing-endpoint"), shape("circle", "dialkit-easing-endpoint")];
  const help = document.createElement("span");
  help.className = "dialkit-easing-instructions";
  help.id = `dialkit-easing-help-${++nextId4}`;
  help.textContent = "Drag to adjust X from 0 to 1 and Y from -1 to 2. Arrow keys adjust by 0.01. Shift adjusts by 0.1. Escape cancels a drag.";
  root.append(svg2, help);
  const handles = [0, 1].map((handle) => {
    const button2 = document.createElement("button");
    button2.type = "button";
    button2.className = "dialkit-easing-handle";
    button2.setAttribute("aria-describedby", help.id);
    button2.addEventListener("pointerdown", (event) => {
      if (!props.onChange || event.button !== 0 || drag) return;
      event.preventDefault();
      event.stopPropagation();
      button2.focus({ preventScroll: true });
      stopMorph();
      measure();
      const bounds = root.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      drag = { id: event.pointerId, handle, x: event.clientX, y: event.clientY, scale: fitEasingGraph(value, width, height).scale, ratioX: width / bounds.width, ratioY: height / bounds.height, value: [...value] };
      button2.setPointerCapture(event.pointerId);
      button2.dataset.dragging = "true";
    });
    button2.addEventListener("pointermove", move);
    button2.addEventListener("pointerup", (event) => {
      if (event.pointerId !== drag?.id) return;
      move(event);
      endDrag();
    });
    button2.addEventListener("pointercancel", (event) => {
      if (event.pointerId === drag?.id) cancelDrag();
    });
    button2.addEventListener("lostpointercapture", (event) => {
      if (event.pointerId === drag?.id) endDrag();
    });
    button2.addEventListener("keydown", (event) => {
      if (!props.onChange || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "Escape" && drag) {
        event.preventDefault();
        event.stopPropagation();
        cancelDrag();
        return;
      }
      const next = easingHandleFromKey(value, handle, event.key, event.shiftKey);
      if (next) {
        event.preventDefault();
        event.stopPropagation();
        endDrag();
        commit(next);
      }
    });
    root.append(button2);
    return button2;
  });
  host.append(root);
  function line(node, a, b) {
    node.setAttribute("x1", String(a.x));
    node.setAttribute("y1", String(a.y));
    node.setAttribute("x2", String(b.x));
    node.setAttribute("y2", String(b.y));
  }
  function render() {
    const graph = fitEasingGraph(shown ?? value, width, height);
    svg2.setAttribute("viewBox", `0 0 ${width} ${height}`);
    line(reference, graph.start, graph.end);
    [graph.start, graph.end].forEach((point, index) => {
      line(tangents[index], point, easingGuideEnd(point, graph.handles[index]));
      endpoints[index].setAttribute("cx", String(point.x));
      endpoints[index].setAttribute("cy", String(point.y));
      endpoints[index].setAttribute("r", "2.5");
      const button2 = handles[index];
      button2.style.left = `${graph.handles[index].x / width * 100}%`;
      button2.style.top = `${graph.handles[index].y / height * 100}%`;
      button2.disabled = !props.onChange;
      button2.setAttribute("aria-label", `B\xE9zier handle ${index + 1}: X ${value[index * 2]}, Y ${value[index * 2 + 1]}`);
    });
    root.setAttribute("role", props.onChange ? "group" : "img");
    const { start, end, handles: [a, b] } = graph;
    path.setAttribute("d", `M ${start.x} ${start.y} C ${a.x} ${a.y}, ${b.x} ${b.y}, ${end.x} ${end.y}`);
  }
  function measure() {
    width = root.clientWidth || width;
    height = root.clientHeight || height;
    render();
  }
  function commit(next) {
    if (next.every((part, index) => part === value[index])) return;
    stopMorph();
    value = next;
    render();
    props.onChange?.([...value]);
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    commit(moveEasingHandle(drag.value, drag.handle, (event.clientX - drag.x) * drag.ratioX, (event.clientY - drag.y) * drag.ratioY, drag.scale));
  }
  function endDrag() {
    if (!drag) return;
    const { id, handle } = drag;
    drag = void 0;
    delete handles[handle].dataset.dragging;
    if (handles[handle].hasPointerCapture(id)) handles[handle].releasePointerCapture(id);
  }
  function morph(from) {
    cancelAnimationFrame(morphFrame);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      shown = void 0;
      return;
    }
    const target = value;
    let start;
    const step = (now) => {
      start ?? (start = now);
      const t = Math.min(1, (now - start) / MORPH_MS);
      const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      shown = t < 1 ? from.map((part, index) => part + (target[index] - part) * k) : void 0;
      render();
      if (shown) morphFrame = requestAnimationFrame(step);
    };
    shown = from;
    morphFrame = requestAnimationFrame(step);
  }
  function stopMorph() {
    cancelAnimationFrame(morphFrame);
    shown = void 0;
  }
  function cancelDrag() {
    if (!drag) return;
    const original = drag.value;
    endDrag();
    commit(original);
  }
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  measure();
  return {
    update(next) {
      const incoming = normalizeEase(next.easing.ease);
      const changed = incoming.some((part, index) => part !== value[index]);
      const from = drag ? void 0 : shown ?? value;
      if (!next.onChange || changed) endDrag();
      props = next;
      value = incoming;
      if (changed) {
        const now = performance.now();
        if (from && now - lastOutsideChange >= MORPH_MS) morph(from);
        else stopMorph();
        lastOutsideChange = now;
      }
      render();
    },
    destroy() {
      endDrag();
      stopMorph();
      observer.disconnect();
      root.remove();
    }
  };
}
var EASE_FIELDS = [
  { name: "X1", min: 0, max: 1 },
  { name: "Y1", min: -1, max: 2 },
  { name: "X2", min: 0, max: 1 },
  { name: "Y2", min: -1, max: 2 }
];
var SCRUB_THRESHOLD = 3;
var formatEasePart = (value) => String(Number(value.toFixed(2)) || 0);
var EASE_FIELDS_HINT = "The two handles of the curve: the start point (X, Y) and the end point (X, Y). Drag a field or click it to type.";
function mountEaseFields(host, initial) {
  let props = initial;
  let value = normalizeEase(props.ease);
  let press;
  const root = document.createElement("div");
  root.className = "dialkit-ease-fields";
  const commitAll = (ease) => {
    if (ease.every((part, index) => part === value[index])) return;
    value = ease;
    render();
    props.onChange([...value]);
  };
  const commit = (index, next) => {
    const { min, max } = EASE_FIELDS[index];
    const ease = [...value];
    ease[index] = Number(Math.max(min, Math.min(max, next)).toFixed(3));
    commitAll(ease);
  };
  const fields = EASE_FIELDS.map((field2, index) => {
    const input = document.createElement("input");
    input.className = "dialkit-ease-field";
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("role", "spinbutton");
    input.setAttribute("aria-label", field2.name);
    input.setAttribute("aria-valuemin", String(field2.min));
    input.setAttribute("aria-valuemax", String(field2.max));
    root.append(input);
    input.addEventListener("focus", () => input.select());
    input.addEventListener("input", () => {
      fields[index].draft = true;
    });
    const accept = () => {
      if (!fields[index].draft) return;
      fields[index].draft = false;
      const curve = parseEase(input.value);
      const number2 = input.value.trim() === "" ? NaN : Number(input.value);
      if (curve) commitAll(curve);
      else if (Number.isFinite(number2)) commit(index, number2);
      input.value = formatEasePart(value[index]);
    };
    input.addEventListener("blur", accept);
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter" || event.key === "Escape") {
        event.preventDefault();
        if (event.key === "Enter") accept();
        fields[index].draft = false;
        input.value = formatEasePart(value[index]);
        input.select();
      } else if (!event.altKey && !event.metaKey && !event.ctrlKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        const draft = input.value.trim() === "" ? NaN : Number(input.value);
        const current2 = Number.isFinite(draft) ? draft : value[index];
        fields[index].draft = false;
        commit(index, current2 + (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 0.1 : 0.01));
        input.value = formatEasePart(value[index]);
        input.select();
      }
    });
    input.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || press || document.activeElement === input) return;
      event.preventDefault();
      press = { id: event.pointerId, index, x: event.clientX, start: value[index], shift: event.shiftKey, last: event.clientX, moved: false };
      input.setPointerCapture(event.pointerId);
    });
    input.addEventListener("pointermove", (event) => {
      if (event.pointerId !== press?.id) return;
      if (!press.moved) {
        if (Math.abs(event.clientX - press.x) < SCRUB_THRESHOLD) return;
        press.moved = true;
        input.dataset.scrubbing = "true";
      }
      if (event.shiftKey !== press.shift) press = { ...press, x: press.last, start: value[index], shift: event.shiftKey };
      press.last = event.clientX;
      commit(index, press.start + (event.clientX - press.x) * (press.shift ? 0.1 : 0.01));
    });
    input.addEventListener("pointerup", (event) => {
      if (event.pointerId !== press?.id) return;
      const moved = press.moved;
      endPress();
      if (!moved) input.focus();
    });
    input.addEventListener("pointercancel", (event) => {
      if (event.pointerId === press?.id) endPress();
    });
    return { input, draft: false };
  });
  host.append(root);
  setHint(root, EASE_FIELDS_HINT);
  function endPress() {
    if (!press) return;
    const { id, index } = press;
    press = void 0;
    const { input } = fields[index];
    delete input.dataset.scrubbing;
    if (input.hasPointerCapture(id)) input.releasePointerCapture(id);
  }
  function render() {
    fields.forEach(({ input, draft }, index) => {
      input.setAttribute("aria-valuenow", String(value[index]));
      const focused = document.activeElement === input;
      if (focused && draft) return;
      const all = input.selectionStart === 0 && input.selectionEnd === input.value.length;
      input.value = formatEasePart(value[index]);
      if (focused && all) input.select();
    });
  }
  render();
  return {
    update(next) {
      props = next;
      value = normalizeEase(next.ease);
      render();
    },
    destroy() {
      endPress();
      setHint(root, void 0);
      root.remove();
    }
  };
}

// src/transition-presets-control.ts
function element9(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  if (el instanceof HTMLButtonElement) el.type = "button";
  return el;
}
function svgIcon(paths, className, strokeWidth = 2) {
  const icon4 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon4.setAttribute("class", className);
  icon4.setAttribute("viewBox", "0 0 24 24");
  icon4.setAttribute("fill", "none");
  icon4.setAttribute("stroke", "currentColor");
  icon4.setAttribute("stroke-width", String(strokeWidth));
  icon4.setAttribute("stroke-linecap", "round");
  icon4.setAttribute("aria-hidden", "true");
  for (const d of paths) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    icon4.append(path);
  }
  return icon4;
}
var THUMB_WIDTH = 24;
var THUMB_HEIGHT = 16;
function thumbnail(value) {
  const pad = 1.5;
  let points;
  if (value.type === "easing") {
    const [x1, y1, x2, y2] = value.ease;
    points = [[0, 0], [x1, y1], [x2, y2], [1, 1]];
  } else {
    const params = springParams(value);
    const end = springSettleDuration(params);
    points = Array.from({ length: 25 }, (_, i) => [i / 24, springProgress(i / 24 * end, params)]);
  }
  const low = Math.min(0, ...points.map(([, y]) => y));
  const high = Math.max(1, ...points.map(([, y]) => y));
  const coords = points.map(([x, y]) => `${pad + x * (THUMB_WIDTH - pad * 2)} ${THUMB_HEIGHT - pad - (y - low) / (high - low) * (THUMB_HEIGHT - pad * 2)}`);
  const icon4 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon4.setAttribute("class", "dialkit-transition-preset-thumb");
  icon4.setAttribute("viewBox", `0 0 ${THUMB_WIDTH} ${THUMB_HEIGHT}`);
  icon4.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", value.type === "easing" ? `M ${coords[0]} C ${coords.slice(1).join(", ")}` : `M ${coords.join(" L ")}`);
  icon4.append(path);
  return icon4;
}
function mountTransitionPresets(host, initial) {
  let props = initial;
  const saved = () => DialStore.getTransitionPresets().filter((preset) => preset.mode === props.mode);
  let tab = saved().some((preset) => sameTransition(preset.value, props.value, props.mode)) && !defaultTransitionPresets(props.mode).some((preset) => sameTransition(preset.value, props.value, props.mode)) ? "custom" : "defaults";
  let signature = "";
  let items = [];
  const root = element9("div", "dialkit-transition-presets");
  const tabs = element9("div", "dialkit-segmented dialkit-transition-preset-tabs");
  tabs.setAttribute("role", "radiogroup");
  tabs.setAttribute("aria-label", "Preset source");
  tabs.addEventListener("keydown", handleSegmentKey);
  const pill = element9("div", "dialkit-segmented-pill");
  pill.setAttribute("aria-hidden", "true");
  tabs.append(pill);
  const tabButtons = ["defaults", "custom"].map((value) => {
    const button2 = element9("button", "dialkit-segmented-button dialkit-transition-preset-tab", value === "defaults" ? "Defaults" : "Custom");
    button2.setAttribute("role", "radio");
    button2.addEventListener("click", () => {
      tab = value;
      render();
    });
    tabs.append(button2);
    return button2;
  });
  const list = element9("div", "dialkit-transition-preset-list");
  list.setAttribute("role", "group");
  const fade = () => {
    list.toggleAttribute("data-above", list.scrollTop > 0);
    list.toggleAttribute("data-below", list.scrollTop + list.clientHeight < list.scrollHeight - 1);
  };
  list.addEventListener("scroll", fade, { passive: true });
  const resize = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(fade);
  resize?.observe(list);
  const empty = element9("p", "dialkit-transition-preset-empty");
  const save = element9("button", "dialkit-transition-preset-save");
  save.addEventListener("click", () => DialStore.saveTransitionPreset(props.value, props.mode));
  root.append(tabs, list, empty, save);
  host.append(root);
  const presetNoun = () => props.mode === "easing" ? "curve" : "spring";
  const unhintItems = () => list.querySelectorAll("[data-hint]").forEach((part) => setHint(part, void 0));
  function buildItems(options) {
    unhintItems();
    items = options.map((option) => {
      const item = element9("div", "dialkit-transition-preset");
      const pick = element9("button", "dialkit-transition-preset-pick");
      pick.append(thumbnail(option.value), element9("span", "dialkit-transition-preset-name", option.name));
      setHint(pick, option.description ?? `Uses this ${presetNoun()}.`);
      pick.addEventListener("click", () => props.onChange(applyTransitionPreset(props.value, option.value, props.mode)));
      item.append(pick);
      if (option.id) {
        const id = option.id;
        const remove = element9("button", "dialkit-transition-preset-delete");
        remove.setAttribute("aria-label", `Delete ${option.name}`);
        setHint(remove, `Deletes this saved ${presetNoun()}.`);
        remove.append(svgIcon([ICON_CLOSE], ""));
        remove.addEventListener("click", () => DialStore.deleteTransitionPreset(id));
        item.append(remove);
      }
      return { root: item, pick, option };
    });
    list.replaceChildren(...items.map((item) => item.root));
  }
  function render() {
    const custom = saved();
    const options = tab === "defaults" ? defaultTransitionPresets(props.mode) : custom.map(({ id, name, value }) => ({ id, name, value }));
    const nextSignature = `${props.mode}:${tab}:${tab === "custom" ? custom.map((preset) => preset.id).join(",") : ""}`;
    if (signature !== nextSignature) {
      const focused = items.findIndex((item) => item.root.contains(document.activeElement));
      signature = nextSignature;
      buildItems(options);
      if (focused >= 0) (items[Math.min(focused, items.length - 1)]?.pick ?? save).focus({ preventScroll: true });
    }
    tabButtons.forEach((button2, index) => {
      const active = index === 0 === (tab === "defaults");
      button2.dataset.active = String(active);
      button2.setAttribute("aria-checked", String(active));
      button2.tabIndex = active ? 0 : -1;
      if (active) pill.style.transform = `translateX(${index * 100}%)`;
    });
    for (const item of items) {
      const active = sameTransition(item.option.value, props.value, props.mode);
      item.root.dataset.active = String(active);
      item.pick.setAttribute("aria-pressed", String(active));
    }
    const noun = props.mode === "easing" ? "curve" : "spring";
    setHint(tabs, `Defaults: the ready-made ${noun}s. Custom: the ${noun}s you saved.`);
    list.setAttribute("aria-label", `${tab === "defaults" ? "Default" : "Custom"} ${noun}s`);
    list.hidden = !items.length;
    empty.hidden = tab === "defaults" || items.length > 0;
    empty.textContent = `No custom ${noun}s yet. Shape a ${noun}, then save it.`;
    save.hidden = tab === "defaults";
    const savedAs = custom.find((preset) => sameTransition(preset.value, props.value, props.mode));
    save.disabled = !!savedAs;
    save.textContent = savedAs ? `Saved as ${savedAs.name}` : `Save current ${noun}`;
    fade();
  }
  const stop2 = DialStore.subscribeTransitions(render);
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      stop2();
      resize?.disconnect();
      unhintItems();
      setHint(tabs, void 0);
      root.remove();
    }
  };
}
var COPY_DONE_MS = 1200;
var COPY_GROUP_SPRING = { visualDuration: 0.15, bounce: 0 };
var COPY_ICON_SPRING = { visualDuration: 0.2, bounce: 0.35 };
var COPY_ICON_STAGGER_MS = 45;
var COPY_ICON_HIDDEN = { scale: 0.6, x: 2 };
function playSpring(node, frame, spring, distance, delay = 0) {
  const params = springParams({ type: "spring", ...spring });
  const duration = springRestDuration(params, distance);
  const count = Math.max(2, Math.ceil(duration * 60));
  const frames = Array.from({ length: count + 1 }, (_, index) => frame(index === count ? 1 : springProgress(index / count * duration, params)));
  return node.animate(frames, { duration: duration * 1e3, delay, easing: "linear", fill: "backwards" });
}
var COPY_HINTS = {
  dots: "Shows copy and paste for this transition.",
  copy: "Copies this transition and its tab (Easing, Time or Physics).",
  paste: "Pastes the transition you copied, with its tab."
};
var TAB_NAMES = { easing: "Easing", simple: "Time", advanced: "Physics" };
function mountTransitionCopy(host, initial) {
  let props = initial;
  let open = false;
  let quiet = false;
  let opening = false;
  let doneTimer;
  let motion = [];
  const root = element9("div", "dialkit-copy-actions");
  const group = element9("div", "dialkit-copy-group");
  const action = (label, paths, run) => {
    const button2 = element9("button", "dialkit-copy-action");
    button2.setAttribute("aria-label", label);
    button2.append(svgIcon(paths, ""));
    button2.addEventListener("click", () => {
      run();
      finish();
    });
    return button2;
  };
  const copy = action("Copy transition", ICON_COPY, () => DialStore.copyTransition(props.value, props.mode));
  const paste = action("Paste transition", ICON_PASTE, () => {
    const copied = DialStore.getCopiedTransition();
    if (copied) props.onPaste(copied);
  });
  const dots = element9("button", "dialkit-copy-button");
  dots.setAttribute("aria-label", "Copy or paste");
  setHint(dots, COPY_HINTS.dots);
  setHint(copy, COPY_HINTS.copy);
  group.append(copy, paste);
  root.append(group, dots);
  host.append(root);
  function render() {
    root.dataset.open = String(open);
    group.inert = !open;
    dots.setAttribute("aria-expanded", String(open));
    const copied = DialStore.getCopiedTransition();
    paste.disabled = !copied;
    setHint(paste, copied ? `${COPY_HINTS.paste} Now: ${TAB_NAMES[copied.mode]} \xB7 ${transitionPresetName(copied.value, copied.mode, DialStore.getTransitionPresets())}.` : COPY_HINTS.paste);
  }
  function animateGroup() {
    const toIcon = open ? { scale: 1, x: 0 } : COPY_ICON_HIDDEN;
    const settle = () => {
      group.style.width = open ? "" : "0px";
      group.style.opacity = open ? "" : "0";
      for (const icon4 of [copy, paste]) icon4.style.transform = open ? "" : `translateX(${toIcon.x}px) scale(${toIcon.scale})`;
    };
    if (typeof group.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const animation of motion) animation.cancel();
      settle();
      group.hidden = !open;
      return;
    }
    const shown = !group.hidden;
    const style = getComputedStyle(group);
    const fromWidth = shown ? parseFloat(style.width) : 0;
    const fromOpacity = shown ? Number(style.opacity) : 0;
    const icons = [copy, paste].map((icon4) => {
      if (!shown) return { icon: icon4, ...COPY_ICON_HIDDEN };
      const matrix = new DOMMatrixReadOnly(getComputedStyle(icon4).transform);
      return { icon: icon4, scale: matrix.a, x: matrix.e };
    });
    for (const animation of motion) animation.cancel();
    group.hidden = false;
    group.style.width = "";
    const toWidth = open ? parseFloat(getComputedStyle(group).width) : 0;
    const toOpacity = open ? 1 : 0;
    settle();
    motion = [
      playSpring(group, (p) => ({ width: `${fromWidth + (toWidth - fromWidth) * p}px` }), COPY_GROUP_SPRING, toWidth - fromWidth),
      playSpring(group, (p) => ({ opacity: String(fromOpacity + (toOpacity - fromOpacity) * p) }), COPY_GROUP_SPRING, toOpacity - fromOpacity)
    ];
    (open ? [...icons].reverse() : icons).forEach(({ icon: icon4, scale, x }, index) => {
      motion.push(playSpring(icon4, (p) => ({
        transform: `translateX(${x + (toIcon.x - x) * p}px) scale(${scale + (toIcon.scale - scale) * p})`
      }), COPY_ICON_SPRING, Math.max(Math.abs(toIcon.x - x), Math.abs(toIcon.scale - scale)), index * COPY_ICON_STAGGER_MS));
    });
    if (open) return;
    const closing = motion;
    Promise.all(closing.map((animation) => animation.finished)).then(() => {
      if (motion === closing) group.hidden = true;
    }, () => {
    });
  }
  function setOpen(next) {
    if (open === next) return;
    if (!next && group.contains(document.activeElement)) focusDots();
    open = next;
    opening = false;
    if (open) document.addEventListener("pointerdown", pointerOutside, true);
    else document.removeEventListener("pointerdown", pointerOutside, true);
    render();
    animateGroup();
  }
  function pointerOutside(event) {
    if (!event.composedPath().includes(root)) setOpen(false);
  }
  function showDots(done) {
    dots.replaceChildren(done ? svgIcon([ICON_CHECK], "") : svgIcon(ICON_MORE, "", 3));
  }
  function focusDots() {
    quiet = true;
    dots.focus({ preventScroll: true });
    quiet = false;
  }
  function finish() {
    setOpen(false);
    showDots(true);
    clearTimeout(doneTimer);
    doneTimer = setTimeout(() => showDots(false), COPY_DONE_MS);
  }
  root.addEventListener("click", (event) => event.stopPropagation());
  dots.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || open) return;
    setOpen(true);
    opening = true;
  });
  dots.addEventListener("pointerdown", () => {
    if (!open) opening = true;
  });
  root.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse" && !root.contains(document.activeElement)) setOpen(false);
  });
  dots.addEventListener("focus", () => {
    if (quiet) return;
    const keep2 = opening;
    setOpen(true);
    opening = keep2;
  });
  dots.addEventListener("click", () => {
    const toggle = open && !opening;
    opening = false;
    setOpen(!toggle);
  });
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget) && !root.matches(":hover")) setOpen(false);
  });
  root.addEventListener("keydown", (event) => {
    if (!open) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
    }
  });
  showDots(false);
  group.hidden = true;
  render();
  const stop2 = DialStore.subscribeTransitions(render);
  return {
    update(next) {
      props = next;
    },
    destroy() {
      stop2();
      clearTimeout(doneTimer);
      for (const animation of motion) animation.cancel();
      document.removeEventListener("pointerdown", pointerOutside, true);
      [dots, copy, paste].forEach((part) => setHint(part, void 0));
      root.remove();
    }
  };
}

// src/vanilla/transitions.ts
function mountSpringVisualization(host, initial) {
  const root = svg("svg", { viewBox: "0 0 256 140", class: "dialkit-spring-viz", role: "img", "aria-label": "Spring response curve" });
  for (let i = 1; i < 4; i++) {
    root.append(svg("line", { x1: i * 64, y1: 0, x2: i * 64, y2: 140, stroke: "var(--dial-surface-active)" }), svg("line", { x1: 0, y1: i * 35, x2: 256, y2: i * 35, stroke: "var(--dial-surface-active)" }));
  }
  root.append(svg("line", { x1: 0, y1: 70, x2: 256, y2: 70, stroke: "var(--dial-border-hover)", "stroke-dasharray": "4,4" }));
  const path = svg("path", { fill: "none", stroke: "var(--dial-text-label)", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
  root.append(path);
  host.append(root);
  function update({ spring, isSimpleMode }) {
    const params = springParams(isSimpleMode ? { type: "spring", visualDuration: spring.visualDuration, bounce: spring.bounce } : { type: "spring", stiffness: spring.stiffness ?? SPRING_DEFAULTS.stiffness, damping: spring.damping, mass: spring.mass });
    const values = Array.from({ length: 101 }, (_, i) => springProgress(i / 50, params));
    const min = Math.min(...values), range = Math.max(...values) - min || 1;
    path.setAttribute("d", values.map((v, i) => `${i ? "L" : "M"} ${i * 2.56} ${140 - ((v - min) / range * 84 + 28)}`).join(" "));
  }
  update(initial);
  return {
    update,
    destroy() {
      root.remove();
    }
  };
}
function mountTransitionControl(host, initial, springOnly = false) {
  let props = initial;
  const folderProps = () => ({ title: props.label, hint: props.hint, onReset: props.onReset, changed: props.changed, withActions: !springOnly });
  const folder = mountFolder(host, folderProps());
  const body = element6("div");
  Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "6px" });
  folder.body.append(body);
  let mode;
  let controls = [];
  let refresh = () => {
  };
  const cache = {
    easing: props.value.type === "easing" ? props.value : { type: "easing", duration: 0.3, ease: [1, -0.4, 0.5, 1] },
    simple: props.value.type === "spring" && props.value.visualDuration !== void 0 ? props.value : { type: "spring", visualDuration: 0.3, bounce: 0.2 },
    advanced: props.value.type === "spring" && props.value.stiffness !== void 0 ? props.value : { type: "spring", stiffness: 200, damping: 25, mass: 1 }
  };
  const currentMode = () => springOnly ? DialStore.getSpringMode(props.panelId, props.path) : DialStore.getTransitionMode(props.panelId, props.path);
  const change = (value) => props.onChange(value);
  const current2 = () => mode === "easing" ? cache.easing : cache[mode];
  const typeRow = element6("div", "dialkit-labeled-control dialkit-transition-type");
  typeRow.append(element6("span", "dialkit-labeled-control-label", "Type"));
  if (!springOnly)
    setHint(typeRow, HINTS.transitionType);
  body.append(typeRow);
  const typeProps = () => ({
    options: [...springOnly ? [] : [{ value: "easing", label: "Easing" }], { value: "simple", label: "Time" }, { value: "advanced", label: "Physics" }],
    value: mode,
    label: "Type",
    onChange: (next) => change(cache[next])
  });
  const modeArea = element6("div");
  Object.assign(modeArea.style, { display: "contents" });
  body.append(modeArea);
  let segment;
  let presetsFolder;
  let presets;
  let copy;
  const presetsFolderProps = () => ({ title: "Presets", defaultOpen: false, hint: TRANSITION_HINTS.presets, meta: transitionPresetName(current2(), mode, DialStore.getTransitionPresets()) });
  const presetsProps = () => ({ mode, value: current2(), onChange: change });
  const copyProps = () => ({
    mode,
    value: current2(),
    onPaste: (copied) => {
      DialStore.updateTransitionMode(props.panelId, props.path, copied.mode);
      change(copied.value);
    }
  });
  const intensity = createEaseIntensity();
  function render() {
    if (props.value.type === "easing")
      cache.easing = props.value;
    else
      cache[transitionModeOf(props.value)] = props.value;
    const nextMode = currentMode();
    if (mode !== nextMode) {
      mode = nextMode;
      rebuild();
    }
    folder.update(folderProps());
    segment?.update(typeProps());
    presetsFolder?.update(presetsFolderProps());
    presets?.update(presetsProps());
    copy?.update(copyProps());
    refresh();
  }
  function rebuild() {
    controls.forEach((c) => c.destroy());
    controls = [];
    modeArea.replaceChildren();
    const updates = [];
    if (mode === "easing") {
      const vizProps = () => ({ easing: cache.easing, onChange: (ease) => change({ ...cache.easing, ease }) });
      const viz = mountEasingVisualization(modeArea, vizProps());
      controls.push(viz);
      updates.push(() => viz.update(vizProps()));
    } else {
      const vizProps = () => ({ spring: cache[mode], isSimpleMode: mode === "simple" });
      const viz = mountSpringVisualization(modeArea, vizProps());
      controls.push(viz);
      updates.push(() => viz.update(vizProps()));
    }
    function slider(label, key, fallback, min, max, step, hint2, duration = false) {
      const getProps = () => {
        const value = cache[mode];
        const external = duration ? props.durationControl : void 0;
        return {
          label,
          value: external?.value ?? value[key] ?? fallback,
          min: external?.min ?? min,
          max: external?.max ?? max,
          step: external?.step ?? step,
          unit: duration ? "s" : void 0,
          hint: hint2,
          onChange: external?.onChange ?? ((v) => {
            const next = { ...cache[mode], [key]: v };
            if (mode === "simple") {
              delete next.stiffness;
              delete next.damping;
              delete next.mass;
            } else if (mode === "advanced") {
              delete next.visualDuration;
              delete next.bounce;
            }
            change(next);
          })
        };
      };
      const control = mountSlider(modeArea, getProps());
      controls.push(control);
      updates.push(() => control.update(getProps()));
    }
    if (mode === "easing") {
      const fieldsProps = () => ({ ease: cache.easing.ease, onChange: (ease) => change({ ...cache.easing, ease }) });
      const fields = mountEaseFields(modeArea, fieldsProps());
      controls.push(fields);
      updates.push(() => fields.update(fieldsProps()));
      const intensityProps = () => ({
        label: "Intensity",
        value: intensity.read(cache.easing.ease),
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
        hint: TRANSITION_HINTS.intensity,
        onChange: (v) => change({ ...cache.easing, ease: intensity.apply(cache.easing.ease, v) })
      });
      const intensitySlider = mountSlider(modeArea, intensityProps());
      controls.push(intensitySlider);
      updates.push(() => intensitySlider.update(intensityProps()));
    } else if (mode === "simple") {
      if (springOnly && !props.hideDuration)
        slider("Duration", "visualDuration", SPRING_DEFAULTS.visualDuration, 0.1, 5, 0.05, HINTS.springDuration, true);
      slider("Bounce", "bounce", SPRING_DEFAULTS.bounce, 0, 1, 0.05, HINTS.bounce);
    } else {
      slider("Stiffness", "stiffness", SPRING_DEFAULTS.stiffness, 1, 1e3, 10, HINTS.stiffness);
      slider("Damping", "damping", SPRING_DEFAULTS.damping, 1, 100, 1, HINTS.damping);
      slider("Mass", "mass", SPRING_DEFAULTS.mass, 0.1, 10, 0.1, HINTS.mass);
    }
    if (!springOnly && !props.hideDuration && mode !== "advanced")
      slider("Duration", mode === "easing" ? "duration" : "visualDuration", SPRING_DEFAULTS.visualDuration, 0.1, mode === "easing" ? 2 : 5, 0.05, mode === "easing" ? HINTS.easingDuration : HINTS.springDuration, true);
    refresh = () => updates.forEach((update) => update());
  }
  mode = currentMode();
  rebuild();
  segment = mountSegmentedControl(typeRow, typeProps());
  let stopTransitions = () => {
  };
  if (!springOnly) {
    presetsFolder = mountFolder(body, presetsFolderProps());
    presets = mountTransitionPresets(presetsFolder.body, presetsProps());
    copy = mountTransitionCopy(folder.actions, copyProps());
    stopTransitions = DialStore.subscribeTransitions(() => presetsFolder?.update(presetsFolderProps()));
  }
  render();
  return {
    update(next) {
      props = next;
      render();
    },
    destroy() {
      stopTransitions();
      controls.forEach((c) => c.destroy());
      segment?.destroy();
      presets?.destroy();
      presetsFolder?.destroy();
      copy?.destroy();
      setHint(typeRow, void 0);
      folder.destroy();
    }
  };
}
function mountSpringControl(host, props) {
  const convert = (p) => ({ ...p, value: p.spring, onChange: (value) => p.onChange(value) });
  const mounted2 = mountTransitionControl(host, convert(props), true);
  return {
    update(next) {
      mounted2.update(convert(next));
    },
    destroy: mounted2.destroy
  };
}

// src/vanilla/ControlRenderer.ts
var PRESENCE_SPRING = { visualDuration: 0.25, bounce: 0.1 };
var HIDDEN_MARGIN = "calc(var(--dial-row-gap) * -1)";
var SHOWN_MARGIN = "calc(var(--dial-row-gap) * 0)";
var signatureOf = (control) => JSON.stringify(control.type === "folder" && !control.fields ? { ...control, children: void 0 } : control);
function mountControlRenderer(host, initial) {
  let props = initial;
  let active = null;
  let resetCount = 0;
  const top = { host, rows: /* @__PURE__ */ new Map(), rendered: [] };
  const resetProps = (control) => control.reset ? {
    changed: DialStore.isFolderChanged(props.panelId, control.path),
    onReset: () => {
      resetCount++;
      DialStore.resetFolder(props.panelId, control.path);
    }
  } : {};
  function createView(control, target, topLevel) {
    const value = () => props.values[control.path];
    const change = (v) => DialStore.updateValue(props.panelId, control.path, v);
    const shortcut = () => ({ shortcut: control.shortcut, shortcutActive: active?.panelId === props.panelId && active?.path === control.path });
    function mount(factory, getProps) {
      const instance = factory(target, getProps());
      return { update: () => instance.update(getProps()), destroy: () => instance.destroy() };
    }
    switch (control.type) {
      case "folder": {
        if (control.fields)
          return mount(mountFields, () => ({ label: control.label, controls: control.children ?? [], values: props.values, defaults: DialStore.getDefaultValues(props.panelId), hint: control.hint, onChange: (v) => DialStore.updateValues(props.panelId, v) }));
        const accordion = () => topLevel && props.openFolder !== void 0;
        const folderProps = () => ({
          title: control.label,
          defaultOpen: control.defaultOpen ?? true,
          hint: control.hint,
          ...resetProps(control),
          open: accordion() ? props.openFolder === control.path : void 0,
          onOpenChange: (open) => {
            if (accordion())
              props.onOpenFolderChange?.(open ? control.path : null);
          }
        });
        const folder = mountFolder(target, folderProps());
        const level = { host: folder.body, rows: /* @__PURE__ */ new Map(), rendered: [] };
        sync(level, control.children ?? [], false, false);
        return {
          children: level,
          update() {
            folder.update(folderProps());
          },
          destroy() {
            destroyLevel(level);
            folder.destroy();
          }
        };
      }
      case "slider":
        return mount(mountSlider, () => ({ label: control.label, hint: control.hint, value: value(), min: control.min, max: control.max, step: control.step, unit: control.unit, resetCount, onChange: change, ...shortcut() }));
      case "toggle":
        return mount(mountToggle, () => ({ label: control.label, hint: control.hint, checked: value(), onChange: change, ...shortcut() }));
      case "text":
        return mount(mountTextControl, () => ({ label: control.label, hint: control.hint, value: value(), placeholder: control.placeholder, onChange: change }));
      case "select":
        return mount(mountSelectControl, () => ({ label: control.label, hint: control.hint, value: value(), options: control.options ?? [], display: control.display, hideLabel: control.hideLabel, onChange: change }));
      case "color":
        return mount(mountColorControl, () => ({ label: control.label, hint: control.hint, value: value(), onChange: change }));
      case "image":
        return mount(mountImageControl, () => ({ label: control.label, hint: control.hint, value: value(), options: control.options, onChange: change }));
      case "pad":
        return mount(mountDialPad, () => ({ ...control.pad, label: control.label, hint: control.hint, value: value(), onChange: change }));
      case "anchor":
        return mount(mountAnchorControl, () => ({ label: control.label, hint: control.hint, value: value(), onChange: change }));
      case "background": {
        const folderProps = () => ({ title: control.label, defaultOpen: true, hint: control.hint, ...resetProps(control) });
        const folder = mountFolder(target, folderProps());
        const backgroundProps = () => ({ panelId: props.panelId, label: control.label, value: value(), upload: control.background?.upload, onChange: change });
        const background = mountBackgroundControl(folder.body, backgroundProps());
        return {
          update() {
            folder.update(folderProps());
            background.update(backgroundProps());
          },
          destroy() {
            background.destroy();
            folder.destroy();
          }
        };
      }
      case "transition":
        return mount(mountTransitionControl, () => ({ panelId: props.panelId, path: control.path, label: control.label, hint: control.hint, value: value(), durationControl: props.transitionDuration, ...resetProps(control), onChange: change }));
      case "action": {
        const b = element6("button", "dialkit-button", control.label);
        b.addEventListener("click", () => DialStore.triggerAction(props.panelId, control.path));
        setHint(b, control.hint);
        target.append(b);
        return {
          update() {
          },
          destroy() {
            setHint(b, void 0);
            b.remove();
          }
        };
      }
    }
  }
  function slide(row, show2, onDone) {
    const { node } = row;
    const from = row.animation ? node.getBoundingClientRect().height : show2 ? 0 : node.offsetHeight;
    const fromOpacity = row.animation ? Number(getComputedStyle(node).opacity) : show2 ? 0 : 1;
    row.animation?.cancel();
    Object.assign(node.style, { height: "", opacity: "", marginBottom: "", overflowY: "" });
    const to = show2 ? node.offsetHeight : 0;
    const animation = animateSpring2(node, (p) => ({
      height: `${from + (to - from) * p}px`,
      opacity: String(fromOpacity + ((show2 ? 1 : 0) - fromOpacity) * p),
      marginBottom: p >= 1 && show2 ? SHOWN_MARGIN : `calc(var(--dial-row-gap) * ${show2 ? p - 1 : -p})`,
      overflowY: "clip"
    }), PRESENCE_SPRING);
    row.animation = animation;
    const finish = () => {
      if (row.animation !== animation)
        return;
      row.animation = void 0;
      if (!show2)
        Object.assign(node.style, { height: "0px", opacity: "0", marginBottom: HIDDEN_MARGIN, overflowY: "clip" });
      onDone?.();
    };
    if (animation)
      animation.addEventListener("finish", finish);
    else
      finish();
  }
  function removeRow(level, row) {
    row.animation?.cancel();
    row.view.destroy();
    row.node.remove();
    level.rows.delete(row.control.path);
  }
  function destroyLevel(level) {
    level.rows.forEach((row) => removeRow(level, row));
    level.rendered = [];
  }
  function createRow(level, control, topLevel) {
    const node = element6("div", "dialkit-control-wrapper");
    const rows2 = [...level.rows.values()];
    const last = rows2[rows2.length - 1]?.node;
    if (last)
      last.after(node);
    else
      level.host.append(node);
    return { control, signature: signatureOf(control), node, view: createView(control, node, topLevel), leaving: false };
  }
  function sync(level, controls, animate, topLevel) {
    const present = new Set(controls.map((control) => control.path));
    for (const control of controls) {
      let row = level.rows.get(control.path);
      if (row && row.signature !== signatureOf(control)) {
        const view = row.view;
        const node = row.node;
        view.destroy();
        node.replaceChildren();
        row.signature = signatureOf(control);
        row.control = control;
        row.view = createView(control, node, topLevel);
      }
      if (!row) {
        row = createRow(level, control, topLevel);
        level.rows.set(control.path, row);
        if (animate)
          slide(row, true);
      } else if (row.leaving) {
        row.leaving = false;
        slide(row, true);
      }
      row.control = control;
      row.view.update();
      if (row.view.children)
        sync(row.view.children, control.children ?? [], animate, false);
    }
    for (const row of level.rows.values()) {
      if (present.has(row.control.path) || row.leaving)
        continue;
      if (!animate) {
        removeRow(level, row);
        continue;
      }
      row.leaving = true;
      slide(row, false, () => {
        if (row.leaving) {
          removeRow(level, row);
          level.rendered = level.rendered.filter((control) => control.path !== row.control.path);
        }
      });
    }
    level.rendered = mergeControls(level.rendered.filter((control) => level.rows.has(control.path)), controls);
    const nodes = level.rendered.map((control) => level.rows.get(control.path)?.node).filter((node) => !!node);
    const rowNodes = new Set(nodes);
    let expected = Array.from(level.host.children).find((child) => rowNodes.has(child)) ?? null;
    for (const node of nodes) {
      if (node !== expected)
        level.host.insertBefore(node, expected);
      expected = node.nextSibling;
    }
  }
  function render(animate) {
    sync(top, props.controls, animate, true);
  }
  const stopShortcut = subscribeShortcut((next) => {
    active = next;
    render(false);
  });
  render(false);
  return {
    update(next) {
      const samePanel = next.panelId === props.panelId;
      if (!samePanel)
        destroyLevel(top);
      props = next;
      render(samePanel && !!props.animateControls);
    },
    destroy() {
      stopShortcut();
      destroyLevel(top);
    }
  };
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

// src/versions/appshot.ts
var APPSHOT = {
  shutterFadeIn: 150,
  // ms, ease-in-out
  moveFallbackDelay: 200,
  // ms; the flight starts when the shutter is in, or after this
  imageFadeIn: 180,
  // ms, ease-in, over the opaque shutter
  arcOvershoot: 50,
  // px the path swings past the target, vertically
  sizeBump: 0.06,
  // peak extra size mid-flight
  paddingX: 20,
  // px of shadow room around the flying frame
  paddingTop: 10,
  minCornerRadius: 2,
  landingAt: 0.75,
  // progress at which the real thumbnail shows underneath
  labelAt: 0.95
  // progress at which the thumbnail's label fades in
};
var EASE_IN = "cubic-bezier(0.42, 0, 1, 1)";
var EASE_IN_OUT = "cubic-bezier(0.42, 0, 0.58, 1)";
var lerp = (a, b, t) => a + (b - a) * t;
var clamp01 = (v) => Math.min(1, Math.max(0, v));
function frameAt(source, target, p) {
  const sx = source.x + source.width / 2;
  const sy = source.y + source.height / 2;
  const tx = target.x + target.width / 2;
  const ty = target.y + target.height / 2;
  const my = ty + (ty < sy ? -1 : 1) * APPSHOT.arcOvershoot;
  const cx = 2 * ((sx + tx) / 2 - 0.25 * sx - 0.25 * tx);
  const cy = 2 * (my - 0.25 * sy - 0.25 * ty);
  const q = 1 - p;
  const x = q * q * sx + 2 * p * q * cx + p * p * tx;
  const y = q * q * sy + 2 * p * q * cy + p * p * ty;
  const swell = 1 + q * Math.sin(Math.PI * p) * APPSHOT.sizeBump;
  const width = lerp(source.width, target.width, p) * swell;
  const height = lerp(source.height, target.height, p) * swell;
  return { x: x - width / 2, y: y - height / 2, width, height };
}
function startAppshot() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const source = { x: 0, y: 0, width: W, height: H };
  const container = layer("dialkit-appshot");
  const shadow = layer("dialkit-appshot-shadow");
  const card = layer("dialkit-appshot-card");
  const shutter = layer("dialkit-appshot-shutter");
  const image = layer("dialkit-appshot-image");
  card.append(shutter, image);
  container.append(shadow, card);
  for (const node of [card, shutter, image]) {
    node.style.width = `${W}px`;
    node.style.height = `${H}px`;
  }
  document.body.append(container);
  const shutterIn = shutter.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: APPSHOT.shutterFadeIn,
    easing: EASE_IN_OUT,
    fill: "forwards"
  });
  const ready = Promise.race([
    shutterIn.finished.catch(() => {
    }),
    new Promise((resolve) => setTimeout(resolve, APPSHOT.moveFallbackDelay))
  ]);
  const cancel = () => container.remove();
  const fly = async (frame, slot, { onLanding, onLabel }) => {
    await ready;
    const rect = slot?.getBoundingClientRect();
    if (!slot || !rect || rect.width === 0) {
      const out = shutter.animate([{ opacity: 1 }, { opacity: 0 }], { duration: APPSHOT.imageFadeIn, easing: EASE_IN, fill: "forwards" });
      await out.finished.catch(() => {
      });
      cancel();
      return;
    }
    const target = {
      x: rect.x - APPSHOT.paddingX,
      y: rect.y - APPSHOT.paddingTop,
      width: rect.width + APPSHOT.paddingX * 2,
      height: rect.height + APPSHOT.paddingTop
    };
    const slotRadius = Math.min(parseFloat(getComputedStyle(slot).borderRadius) || 0, rect.width / 2, rect.height / 2);
    const steps = 48;
    const samples = Array.from({ length: steps + 1 }, (_, i) => {
      const p = i / steps;
      const f = frameAt(source, target, p);
      const padX = Math.min(Math.floor((f.width - 1) / 2), APPSHOT.paddingX * p);
      const padTop = APPSHOT.paddingTop * p;
      const boxW = f.width - padX * 2;
      const boxH = f.height - padTop;
      const k = Math.min(boxW / W, boxH / H);
      const frameRadius = lerp(0, slotRadius, p);
      return {
        p,
        k,
        x: f.x + padX + (boxW - W * k) / 2,
        y: f.y + padTop,
        radius: lerp(frameRadius, Math.max(APPSHOT.minCornerRadius, slotRadius), p),
        fade: clamp01((p - APPSHOT.landingAt) * 4)
      };
    });
    const end = samples[steps];
    shadow.style.width = `${W * end.k}px`;
    shadow.style.height = `${H * end.k}px`;
    shadow.style.borderRadius = `${slotRadius}px`;
    frame.className = "dialkit-appshot-frame";
    image.append(frame);
    container.dataset.flying = "true";
    shutterIn.finish();
    image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: APPSHOT.imageFadeIn, easing: EASE_IN, fill: "forwards" });
    const timing = { duration: GALLERY_SPRING.duration * 1e3, easing: GALLERY_SPRING.easing, fill: "forwards" };
    const flight = card.animate(samples.map((s) => ({
      offset: s.p,
      transform: `translate3d(${s.x}px, ${s.y}px, 0) scale(${s.k})`
    })), timing);
    card.animate(samples.map((s) => ({ offset: s.p, borderRadius: `${s.radius / s.k}px` })), timing);
    shadow.animate(samples.map((s) => ({
      offset: s.p,
      transform: `translate3d(${s.x}px, ${s.y}px, 0) scale(${s.k / end.k})`,
      opacity: s.p * (1 - 0.8 * s.fade)
    })), timing);
    let landed = false;
    let labeled = false;
    const land = () => {
      if (!landed) {
        landed = true;
        onLanding();
      }
    };
    const label = () => {
      land();
      if (!labeled) {
        labeled = true;
        onLabel();
      }
    };
    const landTimer = setTimeout(land, GALLERY_SPRING.timeAt(APPSHOT.landingAt) * 1e3);
    const labelTimer = setTimeout(label, GALLERY_SPRING.timeAt(APPSHOT.labelAt) * 1e3);
    await flight.finished.catch(() => {
    });
    clearTimeout(landTimer);
    clearTimeout(labelTimer);
    label();
    container.remove();
  };
  return { fly, cancel };
}
var ArrivalStoreImpl = class {
  constructor() {
    this.arrivals = /* @__PURE__ */ new Map();
    /** Panels remounted under a new id mid-flight: the flight still reports under the old one. */
    this.movedTo = /* @__PURE__ */ new Map();
    this.listeners = /* @__PURE__ */ new Set();
    DialStore.subscribePanelMoves?.((from, to) => {
      const arrival = this.arrivals.get(from);
      if (!arrival) return;
      this.arrivals.delete(from);
      for (const [old, current2] of this.movedTo) if (current2 === from) this.movedTo.set(old, to);
      this.movedTo.set(from, to);
      this.set(to, arrival);
    });
  }
  get(panelId) {
    return this.arrivals.get(panelId) ?? null;
  }
  set(panelId, arrival) {
    const id = this.movedTo.get(panelId) ?? panelId;
    if (arrival) this.arrivals.set(id, arrival);
    else {
      this.arrivals.delete(id);
      this.movedTo.delete(panelId);
    }
    callListeners(this.listeners);
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
};
var ArrivalStore = /* @__PURE__ */ pageSingleton("ArrivalStore", () => new ArrivalStoreImpl());
async function saveVersionWithAppshot(panelId, resolveSlot) {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const previousKey = versionKey(DialStore.getActivePresetId(panelId));
  const capturedValues = JSON.stringify(DialStore.getValues(panelId));
  const appshot = reduceMotion ? null : startAppshot();
  const capture = await captureViewport();
  if (!DialStore.getPanel(panelId)) {
    appshot?.cancel();
    return null;
  }
  const edited = DialStore.hasEdits(panelId);
  let id;
  try {
    id = DialStore.saveNewPreset(panelId);
  } catch (error) {
    appshot?.cancel();
    throw error;
  }
  if (appshot && capture) ArrivalStore.set(panelId, { key: id, stage: "pending" });
  if (capture) {
    const matches = JSON.stringify(DialStore.getValues(panelId)) === capturedValues;
    const thumbnail2 = { ...capture.thumbnail, values: capturedValues };
    ThumbnailStore.set(panelId, id, thumbnail2);
    if (!matches) ThumbnailStore.markStale(panelId, id);
    if (matches && !edited && (!ThumbnailStore.get(panelId, previousKey) || ThumbnailStore.isStale(panelId, previousKey))) {
      ThumbnailStore.set(panelId, previousKey, thumbnail2);
    }
  }
  if (!appshot || !capture) {
    appshot?.cancel();
    return id;
  }
  try {
    await appshot.fly(capture.canvas, await resolveSlot(id), {
      onLanding: () => ArrivalStore.set(panelId, { key: id, stage: "landing" }),
      onLabel: () => ArrivalStore.set(panelId, null)
    });
  } finally {
    ArrivalStore.set(panelId, null);
  }
  return id;
}
function layer(className) {
  const node = document.createElement("div");
  node.className = className;
  node.dataset.dialkitIgnore = "";
  return node;
}

// src/versions/gallery.ts
function warnVersionsMenu(versions) {
  if (versions !== "menu") return;
  const flag = /* @__PURE__ */ Symbol.for("dialkit.versionsMenuWarned");
  const registry = globalThis;
  if (registry[flag]) return;
  registry[flag] = true;
  console.warn('[dialkit] versions="menu" is no longer supported and is ignored; panels show the version gallery.');
}
function mountVersionGallery(host, initial) {
  let props = initial;
  let overview = null;
  let opening = false;
  let saving = false;
  let editing = null;
  let switchingTo = null;
  let destroyed = false;
  const root = element6("div", "dialkit-versions");
  const actions = element6("div", "dialkit-versions-actions");
  const save = element6("button", "dialkit-versions-button");
  save.dataset.primary = "true";
  save.append(icon2(ICON_PLUS, "", "0 0 24 24"), "New version");
  setHint(save, HINTS.saveVersion);
  const toggle = element6("button", "dialkit-versions-button");
  toggle.dataset.icon = "true";
  const grid = svg("svg", { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true" });
  for (const d of ICON_GRID) grid.append(svg("path", { d }));
  toggle.append(grid);
  setHint(toggle, HINTS.allVersions);
  actions.append(save, toggle);
  const strip = element6("div", "dialkit-versions-strip");
  strip.setAttribute("role", "listbox");
  strip.setAttribute("aria-label", "Versions");
  root.append(actions, strip);
  host.prepend(root);
  const thumbs = /* @__PURE__ */ new Map();
  const syncCopy = (disabled) => {
    const panel = root.closest(".dialkit-folder");
    panel?.toggleAttribute("data-version-overview", disabled);
    panel?.querySelectorAll("button[data-version-action]").forEach((button2) => {
      button2.disabled = disabled;
    });
  };
  const stopWriter = subscribeSourceWriter(() => requestAnimationFrame(() => {
    if (!destroyed) syncCopy(!!overview);
  }));
  const busy = () => !!overview || opening || saving;
  const render = () => {
    const { panelId } = props;
    const versions = listVersions(panelId);
    const activeKey = versionKey(DialStore.getActivePresetId(panelId));
    const arrival = ArrivalStore.get(panelId);
    const many = versions.length > 1;
    root.dataset.panel = panelId;
    toggle.hidden = !many;
    toggle.setAttribute("aria-pressed", String(!!overview || opening));
    root.toggleAttribute("data-overview", !!overview);
    syncCopy(!!overview);
    save.disabled = busy();
    toggle.setAttribute("aria-label", `All versions (${versions.length})`);
    strip.hidden = !many;
    const keys = new Set(versions.map((v) => v.key));
    for (const [key, node] of thumbs) {
      if (!keys.has(key)) {
        removeThumb(node);
        thumbs.delete(key);
      }
    }
    versions.forEach((version, index) => {
      const node = thumbs.get(version.key) ?? createThumb(version.key);
      const frame = node.firstElementChild;
      node.dataset.active = String(version.key === activeKey);
      node.dataset.locked = String(!!version.locked);
      frame.setAttribute("aria-selected", String(version.key === activeKey));
      frame.setAttribute("aria-label", version.name);
      if (arrival?.key === version.key) node.dataset.arrival = arrival.stage;
      else delete node.dataset.arrival;
      const img = frame.querySelector("img");
      if (version.thumbnail && img?.getAttribute("src") !== version.thumbnail.src) {
        const next = img ?? element6("img");
        next.alt = "";
        next.draggable = false;
        next.src = version.thumbnail.src;
        if (!img) frame.append(next);
      }
      const label = node.querySelector(".dialkit-version-thumb-label");
      if (label && editing !== version.key) label.textContent = version.name;
      const remove = node.querySelector(".dialkit-version-thumb-delete");
      if (remove) remove.setAttribute("aria-label", `Delete ${version.name}`);
      if (strip.children[index] !== node) strip.insertBefore(node, strip.children[index] ?? null);
    });
  };
  const createThumb = (key) => {
    const node = element6("div", "dialkit-version-thumb");
    node.dataset.version = key;
    setHint(node, HINTS.version);
    const frame = element6("button", "dialkit-version-thumb-frame");
    frame.setAttribute("role", "option");
    frame.addEventListener("click", () => {
      if (overview) overview.select(key);
      else void switchTo(key);
    });
    const label = element6("span", "dialkit-version-thumb-label");
    label.addEventListener("dblclick", () => rename(key, label));
    node.append(frame, label);
    if (key !== versionKey(null)) {
      const remove = element6("button", "dialkit-version-thumb-delete");
      remove.append(icon2(ICON_CLOSE));
      setHint(remove, HINTS.deleteVersion);
      remove.addEventListener("click", () => {
        if (!busy()) deleteVersion(props.panelId, key);
      });
      node.append(remove);
    }
    thumbs.set(key, node);
    return node;
  };
  const removeThumb = (node) => {
    setHint(node, void 0);
    const remove = node.querySelector(".dialkit-version-thumb-delete");
    if (remove) setHint(remove, void 0);
    node.remove();
  };
  const rename = (key, label) => {
    const current2 = listVersions(props.panelId).find((v) => v.key === key)?.name ?? "";
    const input = element6("input", "dialkit-version-thumb-label dialkit-version-thumb-input");
    input.value = current2;
    input.setAttribute("aria-label", "Version name");
    editing = key;
    let done = false;
    const end = (commit) => {
      if (done) return;
      done = true;
      editing = null;
      input.replaceWith(label);
      if (commit) renameVersion(props.panelId, key, input.value);
      render();
    };
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") end(true);
      else if (e.key === "Escape") end(false);
    });
    input.addEventListener("blur", () => end(true));
    label.replaceWith(input);
    input.focus();
    input.select();
  };
  const switchTo = async (key) => {
    if (switchingTo !== null) {
      switchingTo = key;
      return;
    }
    if (saving || opening) return;
    if (key === versionKey(DialStore.getActivePresetId(props.panelId))) return;
    switchingTo = key;
    await watcher.flush();
    const next = switchingTo;
    switchingTo = null;
    if (!destroyed) selectVersion(props.panelId, next);
  };
  save.addEventListener("click", async () => {
    if (busy()) return;
    saving = true;
    render();
    try {
      await saveVersionWithAppshot(props.panelId, async (key) => {
        await new Promise(requestAnimationFrame);
        const slot = thumbs.get(key)?.querySelector(".dialkit-version-thumb-frame") ?? null;
        slot?.scrollIntoView({ block: "nearest", inline: "nearest" });
        return slot;
      });
    } finally {
      saving = false;
      if (!destroyed) render();
    }
  });
  toggle.addEventListener("click", async () => {
    if (overview) {
      overview.dismiss();
      return;
    }
    if (opening || saving) return;
    opening = true;
    render();
    await watcher.flush();
    opening = false;
    if (destroyed) return;
    overview = openVersionsOverview(props.panelId, props.theme, () => {
      overview = null;
      render();
    });
    render();
  });
  const syncAspect = () => root.style.setProperty("--dialkit-version-aspect", String(window.innerWidth / window.innerHeight));
  syncAspect();
  window.addEventListener("resize", syncAspect);
  let watcher = watchVersionThumbnails(props.panelId);
  let stopStore = DialStore.subscribe(props.panelId, render);
  const stopThumbnails = ThumbnailStore.subscribe(render);
  const stopArrivals = ArrivalStore.subscribe(render);
  render();
  return {
    update(next) {
      if (next.panelId !== props.panelId) {
        watcher.stop();
        stopStore();
        thumbs.forEach(removeThumb);
        thumbs.clear();
        watcher = watchVersionThumbnails(next.panelId);
        stopStore = DialStore.subscribe(next.panelId, render);
      }
      props = next;
      render();
    },
    destroy() {
      destroyed = true;
      overview?.close();
      syncCopy(false);
      stopWriter();
      watcher.stop();
      stopStore();
      stopThumbnails();
      stopArrivals();
      window.removeEventListener("resize", syncAspect);
      thumbs.forEach(removeThumb);
      setHint(save, void 0);
      setHint(toggle, void 0);
      root.remove();
    }
  };
}

// src/accordion.ts
function getDefaultOpenFolder(controls) {
  return controls.find((control) => control.type === "folder" && (control.defaultOpen ?? true))?.path ?? null;
}
function pruneOpenFolders(openFolders, ids) {
  const kept = Object.entries(openFolders).filter(([id]) => ids.includes(id));
  return kept.length === Object.keys(openFolders).length ? openFolders : Object.fromEntries(kept);
}
function resolveOpenFolder(controls, openFolder) {
  if (openFolder === null) return null;
  if (openFolder !== void 0 && controls.some((control) => control.type === "folder" && control.path === openFolder)) return openFolder;
  return getDefaultOpenFolder(controls);
}

// src/pointer-focus.ts
var MODIFIERS = /* @__PURE__ */ new Set(["Alt", "Control", "Meta", "Shift"]);
var observers = 0;
var fromPointer = false;
var unobserve;
function fitSliderInput(target) {
  const input = target;
  if (input?.classList?.contains("dialkit-slider-input")) input.style.width = `${Math.max(input.value.length, 1)}ch`;
}
function observePointerFocus() {
  if (typeof document === "undefined") return () => {
  };
  if (observers++ === 0) {
    const pointerDown = () => {
      fromPointer = true;
    };
    const keyDown = (event) => {
      if (!MODIFIERS.has(event.key)) fromPointer = false;
    };
    const focusIn = (event) => {
      const target = event.target;
      if (fromPointer && target.closest?.(".dialkit-root")) target.setAttribute("data-pointer-focus", "");
      fitSliderInput(target);
    };
    const input = (event) => fitSliderInput(event.target);
    const click = (event) => {
      const header = event.target.closest?.(".dialkit-root .dialkit-folder-header-top");
      if (event.detail > 0 && header && header === document.activeElement) header.blur();
    };
    const focusOut = (event) => {
      const target = event.target;
      if (target !== document.activeElement) target.removeAttribute?.("data-pointer-focus");
    };
    document.addEventListener("pointerdown", pointerDown, true);
    document.addEventListener("keydown", keyDown, true);
    document.addEventListener("focusin", focusIn, true);
    document.addEventListener("focusout", focusOut, true);
    document.addEventListener("input", input, true);
    document.addEventListener("click", click, true);
    unobserve = () => {
      document.removeEventListener("pointerdown", pointerDown, true);
      document.removeEventListener("keydown", keyDown, true);
      document.removeEventListener("focusin", focusIn, true);
      document.removeEventListener("focusout", focusOut, true);
      document.removeEventListener("input", input, true);
      document.removeEventListener("click", click, true);
      fromPointer = false;
    };
  }
  let observing = true;
  return () => {
    if (!observing) return;
    observing = false;
    if (--observers === 0) {
      unobserve?.();
      unobserve = void 0;
    }
  };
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
var sameView = (a, b) => a.announcement === b.announcement && ["save", "copy"].every((part) => Object.keys(a[part]).concat(Object.keys(b[part])).every((field2) => a[part][field2] === b[part][field2]));
function createSourceApplyControl(panelId, options) {
  let lastKey = null;
  const key = () => lastKey = heldKey(panelId) ?? lastKey;
  let current2;
  let offer;
  let offerValues;
  const listeners = /* @__PURE__ */ new Set();
  let stop2;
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
    if (!current2 || !sameView(current2, next)) current2 = next;
    return current2;
  };
  const emit2 = () => callListeners(listeners);
  const onValues = () => {
    const k = key();
    const shown = k ? held.requests.get(k)?.shown.copy?.feedback : void 0;
    if (k && shown?.offer && shown === offer && !sameDialValue(offerValues, DialStore.getValues(panelId))) show(k, { copy: void 0 });
    else emit2();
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
        held.listeners.add(emit2);
        const stopValues = DialStore.subscribe(panelId, onValues);
        stop2 = () => {
          held.listeners.delete(emit2);
          stopValues();
        };
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stop2?.();
          stop2 = void 0;
        }
      };
    }
  };
}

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
function setSaveIconState(icon4, state) {
  if (icon4.dataset.state === state) return;
  const pinned = /* @__PURE__ */ new Map();
  const running = typeof icon4.getAnimations === "function" ? icon4.getAnimations({ subtree: true }) : [];
  for (const animation of running) {
    const target = animation.effect?.target;
    if (!target || animation.playState !== "running") continue;
    if (!pinned.has(target)) pinned.set(target, target.style.cssText);
    try {
      animation.commitStyles();
    } catch {
    }
  }
  icon4.dataset.state = state;
  if (!pinned.size) return;
  icon4.getBoundingClientRect();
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
    const node = element6("button", "dialkit-action");
    node.dataset.action = action;
    if (wide) node.dataset.versionAction = "";
    const stack = element6("span", "dialkit-action-stack");
    node.append(stack);
    node.addEventListener("click", onClick);
    return { node, stack, face: null, leaving: null };
  };
  const copy = make("copy", () => control.copy());
  let save = null;
  const status = element6("span", "dialkit-visually-hidden");
  status.setAttribute("role", "status");
  host.append(copy.node, status);
  const renderFace = (view, labelled, live2) => {
    const layer2 = element6("span", "dialkit-action-face");
    if (!live2) {
      layer2.append(icon2(ICONS[view.icon], "dialkit-action-icon"));
      if (labelled) layer2.append(element6("span", "dialkit-action-label", view.label));
      return { key: labelled ? `${view.icon}|${view.label}` : view.icon, layer: layer2 };
    }
    const mark = createSaveIcon("dialkit-action-icon", saveIconState(view));
    const label = labelled ? element6("span", "dialkit-action-label dialkit-morph") : null;
    layer2.append(mark);
    if (label) {
      morphText(label, view.label);
      layer2.append(label);
    }
    return { key: LIVE_KEY, layer: layer2, live: { icon: mark, label } };
  };
  const setShape = (button2, labelled, name) => {
    if (labelled) {
      button2.node.dataset.wide = "";
      button2.node.removeAttribute("aria-label");
    } else {
      delete button2.node.dataset.wide;
      if (button2.node.getAttribute("aria-label") !== name) button2.node.setAttribute("aria-label", name);
    }
  };
  const setFace = (button2, view, labelled, animate) => {
    const live2 = isLive(button2.node.dataset.action, view);
    const key = live2 ? LIVE_KEY : labelled ? `${view.icon}|${view.label}` : view.icon;
    if (button2.face?.key === key) {
      const parts = button2.face.live;
      if (!parts) return;
      setSaveIconState(parts.icon, saveIconState(view));
      if (parts.label) morphText(parts.label, view.label, animate ? void 0 : { duration: 0 });
      return;
    }
    const face = renderFace(view, labelled, live2);
    const next = face.layer;
    const prev = button2.face?.layer;
    button2.face = face;
    if (!prev || !animate || typeof next.animate !== "function") {
      button2.leaving = null;
      button2.stack.replaceChildren(next);
      return;
    }
    button2.leaving?.remove();
    button2.leaving = prev;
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
      if (button2.leaving === prev) button2.leaving = null;
      prev.remove();
    };
    out.onfinish = drop;
    out.oncancel = drop;
    button2.stack.append(next);
    next.animate([away(1), rest], { duration, easing });
  };
  const setFlag2 = (node, name, on) => {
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
      setFlag2(save.node, "aria-disabled", view.save.disabled);
      setFlag2(save.node, "aria-busy", view.save.busy);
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

// src/vanilla/DialRoot.ts
function mountPanelToolbar(host, id, hookName = "createDialKit", versions) {
  void versions;
  const actionsHost = element6("span", "dialkit-actions-host");
  host.append(actionsHost);
  const actions = mountSourceActions(actionsHost, { panelId: id, hookName });
  return {
    destroy() {
      actions.destroy();
      actionsHost.remove();
    }
  };
}
function createDialRoot(options = {}) {
  const root = element6("div", "dialkit-root");
  const inline = options.mode === "inline";
  root.dataset.mode = inline ? "inline" : "popover";
  root.dataset.theme = options.theme ?? "system";
  if (options.productionEnabled === false)
    return { element: root, destroy() {
      root.remove();
    } };
  warnVersionsMenu(options.versions);
  const shell = element6("div", "dialkit-panel");
  root.append(shell);
  shell.dataset.mode = root.dataset.mode;
  const accordion = !!options.accordion;
  if (accordion)
    shell.dataset.accordion = "true";
  let openFolders = {};
  const stopPointerFocus = observePointerFocus();
  const position = options.position ?? "top-right";
  const defaultOpen = inline || (options.defaultOpen ?? true);
  let activePosition = position;
  let offset = null;
  let lastDragOffset = null;
  let stopDrag = null;
  const setOffset = (next) => {
    offset = next;
    if (inline)
      return;
    if (offset) {
      delete shell.dataset.position;
      Object.assign(shell.style, { left: `${offset.x}px`, top: `${offset.y}px`, right: "auto", bottom: "auto" });
    } else {
      shell.dataset.position = activePosition;
      Object.assign(shell.style, { left: "", top: "", right: "", bottom: "" });
    }
    shell.dataset.originX = getPanelOriginX(activePosition, offset);
    shell.dataset.originY = getPanelOriginY(activePosition, offset);
  };
  setOffset(null);
  let panels = [];
  let timelineCount = 0;
  let shellOpen = defaultOpen;
  let wasOpen = shellOpen;
  let reported = null;
  let layout = null;
  let signature = "";
  let children = [];
  let shellFolder;
  let destroyed = false;
  const isVisible2 = () => panels.length > 0 || timelineCount > 0;
  const rootOpen = () => panels.length === 1 ? DialStore.getPanelOpen(panels[0].id) ?? defaultOpen : shellOpen;
  function carryOpenAcrossLayouts() {
    if (!isVisible2() || !layout || layout.count === panels.length || layout.open === rootOpen())
      return;
    if (panels.length !== 1)
      shellOpen = layout.open;
    else if (layout.count > 1)
      DialStore.setPanelOpen(panels[0].id, layout.open);
    else if (DialStore.getPanelOpen(panels[0].id) === void 0)
      DialStore.initPanelOpen(panels[0].id, layout.open);
  }
  function settleOpen() {
    if (!isVisible2())
      return;
    const open = rootOpen();
    layout = { count: panels.length, open };
    if (wasOpen !== open && !inline) {
      if (open) {
        lastDragOffset = offset ?? lastDragOffset;
        activePosition = offset ? getPanelCorner(position, offset) : position;
        setOffset(null);
      } else if (offset)
        lastDragOffset = offset;
      else if (lastDragOffset)
        setOffset(lastDragOffset);
    }
    wasOpen = open;
    const changed = reported !== null && reported !== open;
    reported = open;
    if (changed)
      options.onOpenChange?.(open);
  }
  function setShellOpen(open) {
    shellOpen = open;
    shellFolder?.update({ title: "DialKit", open, isRoot: true, inline, onOpenChange: setShellOpen });
    settleOpen();
  }
  function timelineToggle(host) {
    if (!timelineCount)
      return;
    const toggle = button("Toggle timeline", [], () => TimelineUiStore.toggle());
    const glyph = svg("svg", { viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" });
    ICON_TIMELINE.forEach((d) => glyph.append(svg("path", { d, fill: "currentColor" })));
    toggle.replaceChildren(glyph);
    host.append(toggle);
    const sync = () => toggle.setAttribute("aria-pressed", String(TimelineUiStore.getVisible()));
    const stop2 = TimelineUiStore.subscribe(sync);
    sync();
    children.push({
      destroy() {
        stop2();
        toggle.remove();
      }
    });
  }
  function panelView(panel, host, isRoot) {
    DialStore.initPanelOpen(panel.id, isRoot ? defaultOpen : true);
    const folderProps = () => ({
      title: DialStore.getPanel(panel.id)?.name ?? panel.name,
      open: DialStore.getPanelOpen(panel.id),
      isRoot,
      isSection: !isRoot,
      inline: isRoot && inline,
      onOpenChange: (open) => DialStore.setPanelOpen(panel.id, open)
    });
    const folder = mountFolder(host, folderProps());
    const toolbar = folder.toolbar;
    const toolbarView = mountPanelToolbar(toolbar, panel.id, "createDialKit");
    if (isRoot)
      timelineToggle(toolbar);
    const hints = mountHints();
    const controls = () => DialStore.getPanel(panel.id)?.controls ?? [];
    const rendererProps = () => ({
      panelId: panel.id,
      controls: controls(),
      values: DialStore.getValues(panel.id),
      animateControls: true,
      openFolder: accordion ? resolveOpenFolder(controls(), openFolders[panel.id]) : void 0,
      onOpenFolderChange: (path) => {
        openFolders = { ...openFolders, [panel.id]: path };
        renderer.update(rendererProps());
      }
    });
    const renderer = mountControlRenderer(folder.body, rendererProps());
    const gallery = mountVersionGallery(folder.body, { panelId: panel.id, theme: options.theme });
    const tip = element6("p", "dialkit-hint-tip");
    tip.append("Hold ", element6("kbd", "dialkit-hint-tip-key", "H"), " over a control to see what it does.");
    const syncTip = () => {
      if (HintStore.isTipSeen())
        tip.remove();
      else if (!tip.isConnected)
        folder.body.append(tip);
    };
    const stopTip = HintStore.subscribe(syncTip);
    syncTip();
    const update = () => {
      folder.update(folderProps());
      renderer.update(rendererProps());
      if (isRoot)
        settleOpen();
    };
    const stop2 = DialStore.subscribe(panel.id, update);
    children.push({
      destroy() {
        stop2();
        stopTip();
        tip.remove();
        hints.destroy();
        toolbarView.destroy();
        gallery.destroy();
        renderer.destroy();
        folder.destroy();
      }
    });
  }
  function render() {
    if (destroyed)
      return;
    panels = DialStore.getPanels("panel");
    openFolders = pruneOpenFolders(openFolders, panels.map((panel) => panel.id));
    timelineCount = TimelineUiStore.hasDock() ? TimelineStore.getTimelines().length : 0;
    carryOpenAcrossLayouts();
    root.style.display = isVisible2() ? "" : "none";
    const next = JSON.stringify([panels.map((p) => [p.id, p.name, p.controls]), timelineCount > 0]);
    if (next !== signature) {
      signature = next;
      children.forEach((child) => child.destroy());
      children = [];
      shell.replaceChildren();
      shellFolder = void 0;
      if (isVisible2()) {
        const wrapper = element6("div", "dialkit-panel-wrapper");
        shell.append(wrapper);
        shell.dataset.multiple = String(panels.length > 1);
        if (panels.length === 1)
          panelView(panels[0], wrapper, true);
        else {
          shellFolder = mountFolder(wrapper, { title: "DialKit", open: shellOpen, isRoot: true, inline, onOpenChange: setShellOpen });
          children.push(shellFolder);
          timelineToggle(shellFolder.toolbar);
          panels.forEach((panel) => panelView(panel, shellFolder.body, false));
          if (!panels.length)
            shellFolder.body.append(element6("div", "dialkit-timeline-toolkit-only", "Timeline"));
        }
      }
    }
    settleOpen();
  }
  const onResize = () => {
    if (offset)
      setOffset(clampPanelOffset(offset, shell.getBoundingClientRect().width));
    if (lastDragOffset)
      lastDragOffset = clampPanelOffset(lastDragOffset);
  };
  if (!inline) {
    shell.addEventListener("pointerdown", (event) => {
      const handle = getPanelDragHandle(event.target, shell);
      if (!handle || stopDrag)
        return;
      const start = getPanelDragStart(event.clientX, event.clientY, shell);
      const startOffset = offset;
      let moved = false;
      stopDrag = startPointerGesture(event, handle, {
        move(next) {
          if (!moved && !hasPanelDragMoved(start, next.clientX, next.clientY))
            return;
          moved = true;
          setOffset(getPanelDragOffset(start, next.clientX, next.clientY));
        },
        end(cancelled) {
          stopDrag = null;
          if (!moved)
            return;
          if (cancelled)
            setOffset(startOffset);
          else
            blockPanelDragClick(handle);
        }
      });
    });
    window.addEventListener("resize", onResize);
  }
  (options.target ?? document.body).append(root);
  const shortcuts = mountShortcutListener();
  const stopGlobal = DialStore.subscribeGlobal(render);
  const stopTimelines = TimelineStore.subscribeGlobal(render);
  const stopDock = TimelineUiStore.subscribe(render);
  const stopOpen = DialStore.subscribePanelOpen((id, open) => {
    if (open && panels.length > 1 && panels.some((p) => p.id === id))
      setShellOpen(true);
  });
  render();
  return {
    element: root,
    destroy() {
      if (destroyed)
        return;
      destroyed = true;
      stopDrag?.(false);
      window.removeEventListener("resize", onResize);
      stopGlobal();
      stopTimelines();
      stopDock();
      stopOpen();
      stopPointerFocus();
      shortcuts.destroy();
      children.forEach((child) => child.destroy());
      root.remove();
    }
  };
}

// src/vanilla/DialTimeline.ts
var DRAG_THRESHOLD_PX2 = 3;
var MAJOR_TICK_TARGET_PX = 140;
var MILLISECOND_STEP = 1e-3;
var MIN_TIMELINE_MAX_ZOOM = 8;
var POPOVER_WIDTH = 280;
var ZOOM_DRAG_DISTANCE = 180;
function createDialTimelineRoot(initial = {}) {
  let options = initial;
  let destroyed = false;
  const root = element6("div", "dialkit-root dialkit-timeline");
  root.dataset.theme = options.theme ?? "system";
  if (options.productionEnabled === false)
    return { element: root, setVisible() {
    }, update() {
    }, destroy() {
      root.remove();
    } };
  const resize = element6("div", "dialkit-timeline-resize-handle");
  resize.setAttribute("role", "separator");
  resize.setAttribute("aria-label", "Resize timeline height");
  resize.setAttribute("aria-orientation", "horizontal");
  resize.tabIndex = 0;
  const dock = element6("div", "dialkit-timeline-dock");
  root.append(resize, dock);
  let height = 400;
  const size = () => {
    dock.style.maxHeight = `min(${height}px, calc(100vh - 24px))`;
  };
  size();
  let stopResize = null;
  resize.addEventListener("pointerdown", (event) => {
    if (stopResize)
      return;
    event.preventDefault();
    event.stopPropagation();
    const pointerY = event.clientY;
    const startHeight = dock.getBoundingClientRect().height;
    stopResize = startPointerGesture(event, resize, {
      move(next) {
        height = clampDockHeight(startHeight + pointerY - next.clientY);
        size();
      },
      end() {
        stopResize = null;
      }
    });
  });
  resize.addEventListener("keydown", (event) => {
    resizeDockFromKey(dock, event, (next) => {
      height = next;
      size();
    });
  });
  const sections = /* @__PURE__ */ new Map();
  const visibilityId = /* @__PURE__ */ Symbol("vanilla-timeline");
  const controller = () => ({ visible: options.visible, defaultVisible: options.defaultVisible ?? true, onVisibilityChange: options.onVisibilityChange });
  function render() {
    const timelines = TimelineStore.getTimelines();
    root.hidden = !timelines.length || !TimelineUiStore.getVisible();
    for (const [id, section] of sections)
      if (!timelines.some((t) => t.id === id)) {
        section.destroy();
        sections.delete(id);
      }
    for (const meta of timelines) {
      let section = sections.get(meta.id);
      if (!section) {
        section = mountSection(dock, meta, options);
        sections.set(meta.id, section);
      } else
        section.update(meta, options.theme ?? "system");
      if (root.hidden)
        section.closeEditor();
    }
  }
  const stopController = TimelineUiStore.registerController(visibilityId, controller());
  const stopGlobal = TimelineStore.subscribeGlobal(render);
  const stopVisible = TimelineUiStore.subscribe(render);
  (options.target ?? document.body).append(root);
  render();
  return {
    element: root,
    setVisible(visible) {
      if (!destroyed)
        TimelineUiStore.requestVisible(visible);
    },
    update(next) {
      if (destroyed)
        return;
      options = { ...options, ...next };
      root.dataset.theme = options.theme ?? "system";
      TimelineUiStore.updateController(visibilityId, controller());
      render();
    },
    destroy() {
      if (destroyed)
        return;
      destroyed = true;
      stopResize?.(false);
      stopGlobal();
      stopVisible();
      stopController();
      sections.forEach((s) => s.destroy());
      sections.clear();
      root.remove();
    }
  };
}
function setFlag(node, name, on) {
  if (on)
    node.dataset[name] = "";
  else
    delete node.dataset[name];
}
function clampViewStart(start, duration, visibleDuration) {
  return clamp2(start, 0, Math.max(0, duration - visibleDuration));
}
function popoverExclusions(clip) {
  return /* @__PURE__ */ new Set([...clip.stepKeys ?? [], ...clip.tracks?.map((track) => track.prop) ?? []]);
}
function controlAt(panelId, path) {
  const panel = DialStore.getPanel(panelId);
  return panel ? findControl(panel.controls, path) : null;
}
function clipControls(panelId, path, exclude) {
  return controlAt(panelId, path)?.children?.filter((control) => {
    const childKey = control.path.slice(path.length + 1);
    return childKey !== "at" && childKey !== "duration" && !exclude?.has(childKey);
  }) ?? [];
}
function mountSection(host, initial, options) {
  let meta = initial;
  let theme = options.theme ?? "system";
  let open = options.defaultOpen ?? true;
  let zoom = 1, viewStart = 0, laneWidth = 0;
  const groups = /* @__PURE__ */ new Set(), tracks = /* @__PURE__ */ new Set();
  const section = element6("div", "dialkit-timeline-section");
  const header = element6("div", "dialkit-timeline-header");
  const identity = element6("div", "dialkit-timeline-identity");
  const title = element6("span", "dialkit-timeline-title");
  identity.append(title);
  const overview = element6("div", "dialkit-timeline-overview");
  const viewport = element6("div", "dialkit-timeline-overview-viewport");
  const progress = element6("div", "dialkit-timeline-overview-progress");
  const marker = element6("div", "dialkit-timeline-overview-playhead");
  overview.append(viewport, progress, marker);
  const actions = element6("div", "dialkit-timeline-actions");
  header.append(identity, overview, actions);
  const play = button("Play timeline", ICON_PLAY, () => {
    if (TimelineStore.getTransport(meta.id).playing)
      TimelineStore.pause(meta.id);
    else
      TimelineStore.play(meta.id);
  });
  const replay = button("Replay timeline", ICON_REPLAY, () => {
    viewStart = 0;
    render();
    TimelineStore.replay(meta.id);
  });
  actions.append(play, replay);
  const presetProps = () => ({ panelId: meta.id, presets: DialStore.getPresets(meta.id), activePresetId: DialStore.getActivePresetId(meta.id) });
  const presets = mountPresetManager(actions, presetProps());
  let destroyed = false;
  const sourceActionsHost = element6("span", "dialkit-actions-host");
  actions.append(sourceActionsHost);
  const sourceActions = mountSourceActions(sourceActionsHost, { panelId: meta.id, hookName: "createDialTimeline", normalizeCopy: (values) => normalizeTimelineValuesForCopy(values, meta.clips), layout: "dock" });
  const collapse = element6("button", "dialkit-timeline-chevron");
  collapse.append(icon2(ICON_CHEVRON));
  collapse.addEventListener("click", () => {
    open = !open;
    render();
  });
  actions.append(collapse);
  const body = element6("div", "dialkit-timeline-body");
  const grid = element6("div", "dialkit-timeline-grid");
  const rulerRow = element6("div", "dialkit-timeline-row dialkit-timeline-ruler-row");
  const ruler = element6("div", "dialkit-timeline-ruler");
  ruler.title = "Drag to seek \xB7 Option-drag or Cmd-scroll to zoom \xB7 Shift-drag to reset zoom";
  rulerRow.append(element6("div", "dialkit-timeline-label"), ruler);
  grid.append(rulerRow);
  const playhead = element6("div", "dialkit-timeline-playhead-control");
  playhead.setAttribute("role", "slider");
  playhead.tabIndex = 0;
  playhead.setAttribute("aria-label", "Timeline current time");
  const stem = element6("div", "dialkit-timeline-playhead-stem");
  const anchor = element6("div", "dialkit-timeline-playhead-anchor");
  const flag = element6("div", "dialkit-timeline-playhead-flag");
  anchor.append(flag);
  playhead.append(stem, anchor);
  grid.append(playhead);
  const scrollRow = element6("div", "dialkit-timeline-scroll-row");
  const scroll = element6("div", "dialkit-timeline-horizontal-scroll");
  scroll.setAttribute("aria-label", "Timeline horizontal scroll");
  const spacer = element6("div");
  scroll.append(spacer);
  scrollRow.append(element6("div", "dialkit-timeline-label"), scroll);
  body.append(grid, scrollRow);
  section.append(header, body);
  host.append(section);
  const rows2 = /* @__PURE__ */ new Map();
  let popover = null;
  let popoverView = "";
  const visibleDuration = () => meta.duration / zoom;
  const pxPerSecond = () => {
    const visible = visibleDuration();
    return visible > 0 && laneWidth > 0 ? laneWidth / visible : 0;
  };
  const maxZoom = () => Math.max(MIN_TIMELINE_MAX_ZOOM, laneWidth > 0 && meta.duration > 0 ? MAJOR_TICK_TARGET_PX * meta.duration / (MILLISECOND_STEP * 10 * laneWidth) : MIN_TIMELINE_MAX_ZOOM);
  const centerViewAt = (time) => {
    viewStart = clampViewStart(time - visibleDuration() / 2, meta.duration, visibleDuration());
  };
  const resetView = () => {
    zoom = 1;
    viewStart = 0;
    render();
  };
  function scrubber() {
    let stop2 = null;
    return {
      start(event, handle, seek) {
        if (stop2)
          return false;
        stop2 = startScrubGesture(meta.id, event, handle, seek, () => {
          stop2 = null;
        });
        return stop2 !== null;
      },
      stop() {
        stop2?.(false);
      }
    };
  }
  const playheadScrub = scrubber(), overviewScrub = scrubber(), rulerScrub = scrubber(), trackScrub = scrubber();
  let stopZoom = null;
  function transport() {
    const state = TimelineStore.getTransport(meta.id);
    play.setAttribute("aria-label", state.playing ? "Pause timeline" : "Play timeline");
    play.title = state.playing ? "Pause timeline" : "Play timeline";
    if (play.dataset.playing !== String(state.playing)) {
      play.dataset.playing = String(state.playing);
      play.replaceChildren(icon2(state.playing ? ICON_PAUSE : ICON_PLAY));
    }
    const percent = meta.duration > 0 ? state.time / meta.duration * 100 : 0;
    progress.style.width = marker.style.left = `${percent}%`;
    viewport.style.left = `${meta.duration > 0 ? viewStart / meta.duration * 100 : 0}%`;
    viewport.style.width = `${100 / zoom}%`;
    if (zoom > 1)
      viewport.dataset.zoomed = "";
    else
      delete viewport.dataset.zoomed;
    const x = clamp2((state.time - viewStart) * pxPerSecond(), 0, laneWidth);
    const flagOffset = clamp2(x, 25, Math.max(25, laneWidth - 25)) - x;
    playhead.style.display = !isTimeInView(state.time, viewStart, viewStart + visibleDuration(), pxPerSecond()) || pxPerSecond() <= 0 ? "none" : "";
    playhead.style.left = `calc(var(--dial-timeline-label-w) + ${x}px)`;
    playhead.style.setProperty("--dial-timeline-playhead-flag-offset", `${flagOffset}px`);
    playhead.dataset.edge = flagOffset > 0.5 ? "start" : flagOffset < -0.5 ? "end" : "center";
    flag.textContent = state.time.toFixed(2);
    playhead.setAttribute("aria-valuemin", "0");
    playhead.setAttribute("aria-valuemax", String(meta.duration));
    playhead.setAttribute("aria-valuenow", String(state.time));
  }
  playhead.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = ruler.getBoundingClientRect();
    const shouldReset = event.shiftKey;
    const start = shouldReset ? 0 : viewStart;
    const end = shouldReset ? meta.duration : viewStart + visibleDuration();
    const started = playheadScrub.start(event, null, (clientX) => {
      if (rect.width > 0)
        TimelineStore.seek(meta.id, clamp2(start + (clientX - rect.left) / rect.width * (end - start), start, end));
    });
    if (started && shouldReset)
      resetView();
  });
  overview.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const rect = overview.getBoundingClientRect();
    const duration = meta.duration;
    overviewScrub.start(event, overview, (clientX) => {
      if (rect.width <= 0 || duration <= 0)
        return;
      const time = clamp2((clientX - rect.left) / rect.width * duration, 0, duration);
      TimelineStore.seek(meta.id, time);
      if (zoom > 1 && meta.duration > 0) {
        centerViewAt(time);
        render();
      }
    });
  });
  ruler.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = ruler.getBoundingClientRect();
    if (rect.width <= 0)
      return;
    if (!event.altKey) {
      const shouldReset = event.shiftKey;
      const start = shouldReset ? 0 : viewStart;
      const span = shouldReset ? meta.duration : visibleDuration();
      const started = rulerScrub.start(event, ruler, (clientX) => {
        TimelineStore.seek(meta.id, clamp2(start + (clientX - rect.left) / rect.width * span, start, start + span));
      });
      if (started && shouldReset)
        resetView();
      return;
    }
    if (stopZoom)
      return;
    const pointerX = event.clientX;
    const startZoom = zoom, startView = viewStart, duration = meta.duration, limit = maxZoom();
    const ratio = clamp2((pointerX - rect.left) / rect.width, 0, 1);
    const anchorTime = viewStart + ratio * visibleDuration();
    let moved = false;
    stopZoom = startPointerGesture(event, ruler, {
      move(next) {
        if (duration <= 0)
          return;
        const dx = next.clientX - pointerX;
        if (!moved && Math.abs(dx) <= DRAG_THRESHOLD_PX2)
          return;
        moved = true;
        zoom = clamp2(startZoom * Math.exp(dx / ZOOM_DRAG_DISTANCE), 1, limit);
        viewStart = clampViewStart(anchorTime - ratio * (duration / zoom), duration, duration / zoom);
        render();
      },
      end(cancelled) {
        stopZoom = null;
        if (cancelled && moved) {
          zoom = startZoom;
          viewStart = startView;
          render();
        }
      }
    });
  });
  playhead.addEventListener("keydown", (event) => {
    const before = viewStart;
    seekFromKey(meta.id, event, { start: viewStart, end: viewStart + visibleDuration(), pxPerSecond: pxPerSecond(), reveal: centerViewAt });
    if (viewStart !== before)
      render();
  });
  body.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (target.closest(".dialkit-timeline-label, .dialkit-timeline-scroll-row, button"))
      return;
    if (!event.shiftKey && target.closest(".dialkit-timeline-clip"))
      return;
    event.preventDefault();
    const rect = ruler.getBoundingClientRect();
    const shouldReset = event.shiftKey;
    const start = shouldReset ? 0 : viewStart;
    const span = shouldReset ? meta.duration : visibleDuration();
    const started = trackScrub.start(event, body, (clientX) => {
      if (rect.width > 0)
        TimelineStore.seek(meta.id, clamp2(start + (clientX - rect.left) / rect.width * span, start, start + span));
    });
    if (!started)
      return;
    if (shouldReset)
      resetView();
    closeEditor();
  });
  scroll.addEventListener("scroll", () => {
    const px = pxPerSecond();
    if (px <= 0)
      return;
    const next = clampViewStart(scroll.scrollLeft / px, meta.duration, visibleDuration());
    if (Math.abs(next - viewStart) < 1e-3)
      return;
    viewStart = next;
    render();
  });
  body.addEventListener("wheel", (event) => {
    wheelTimeline(event, {
      duration: meta.duration,
      maxZoom: maxZoom(),
      zoom,
      viewStart,
      lane: ruler,
      scroller: scroll,
      setView(view) {
        zoom = view.zoom;
        viewStart = view.viewStart;
        render();
      }
    });
  }, { passive: false });
  function toggleTracks(clipKey) {
    if (!tracks.delete(clipKey))
      tracks.add(clipKey);
    render();
  }
  function toggleGroup(group) {
    if (!groups.delete(group))
      groups.add(group);
    render();
  }
  function rowSpecs() {
    if (!open)
      return [];
    const specs = [];
    const values = DialStore.getValues(meta.id);
    let lastGroup;
    for (const clip of meta.clips) {
      if (clip.group && clip.group !== lastGroup) {
        const group = clip.group;
        const isOpen = !groups.has(group);
        specs.push({ key: `group:${group}`, label: formatLabel(group), className: "dialkit-timeline-group-row", grouped: false, disclosure: { open: isOpen, label: isOpen ? "Collapse layer" : "Expand layer", toggle: () => toggleGroup(group) } });
      }
      lastGroup = clip.group;
      if (clip.group && groups.has(clip.group))
        continue;
      const stat = computeClipStaticFromValues(values, clip, meta.duration);
      const composite = !!clip.tracks?.length;
      const tracksOpen = composite && tracks.has(clip.key);
      specs.push({
        key: clip.key,
        label: clip.label,
        className: "",
        grouped: !!clip.group,
        disclosure: composite ? { open: tracksOpen, label: tracksOpen ? "Collapse properties" : "Expand properties", toggle: () => toggleTracks(clip.key) } : void 0,
        bar: { clip, at: stat.at, duration: stat.duration, loop: stat.loop, steps: clip.stepKeys?.length ? stat.tracks[0]?.steps : void 0, fixedDuration: composite || stat.isPhysics, composite, baseAt: 0, delayMode: false }
      });
      if (!tracksOpen)
        continue;
      for (const trackRef of clip.tracks) {
        const track = stat.tracks.find((t) => t.prop === trackRef.prop);
        if (!track)
          continue;
        const key = `${clip.key}.${trackRef.prop}`;
        const trackMeta = { ...clip, key, label: `${clip.label} \xB7 ${formatLabel(trackRef.prop)}`, tracks: void 0, stepKeys: trackRef.stepKeys };
        specs.push({
          key,
          label: formatLabel(trackRef.prop),
          className: "dialkit-timeline-track-row",
          grouped: !!clip.group,
          bar: { clip: trackMeta, at: stat.at + track.delay, duration: track.duration, loop: stat.loop, steps: trackRef.stepKeys?.length ? track.steps : void 0, fixedDuration: !trackRef.stepKeys?.length && track.steps[0]?.isPhysics === true, composite: false, baseAt: stat.at, delayMode: true }
        });
      }
    }
    return specs;
  }
  function renderRows() {
    const specs = rowSpecs();
    const wanted = new Set(specs.map((spec) => spec.key));
    for (const [key, row] of rows2)
      if (!wanted.has(key)) {
        row.destroy();
        rows2.delete(key);
      }
    let cursor = rulerRow;
    for (const spec of specs) {
      let row = rows2.get(spec.key);
      if (!row) {
        row = mountRow();
        rows2.set(spec.key, row);
      }
      row.update(spec);
      if (cursor.nextElementSibling !== row.root)
        grid.insertBefore(row.root, cursor.nextElementSibling);
      cursor = row.root;
    }
  }
  function render() {
    if (destroyed)
      return;
    title.textContent = meta.name;
    body.style.display = open ? "" : "none";
    overview.style.display = open ? "none" : "";
    if (open)
      header.dataset.open = "";
    else
      delete header.dataset.open;
    collapse.dataset.open = String(open);
    collapse.setAttribute("aria-expanded", String(open));
    collapse.title = open ? "Collapse timeline" : "Expand timeline";
    collapse.setAttribute("aria-label", collapse.title);
    if (open)
      laneWidth = ruler.getBoundingClientRect().width;
    zoom = clamp2(zoom, 1, maxZoom());
    viewStart = clampViewStart(viewStart, meta.duration, visibleDuration());
    const px = pxPerSecond();
    ruler.replaceChildren();
    const tickSteps = [1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    let major = tickSteps.find((t) => t >= MAJOR_TICK_TARGET_PX / (px || 1)) ?? 600;
    if (zoom < 1.5 && meta.duration >= 1)
      major = Math.max(1, major);
    for (let i = Math.ceil(viewStart / (major / 10)); i <= Math.floor((viewStart + visibleDuration()) / (major / 10)); i++) {
      const tick = element6("div", `dialkit-timeline-tick${i % 10 === 0 ? "" : i % 5 === 0 ? " dialkit-timeline-tick-medium" : " dialkit-timeline-tick-fine"}`);
      tick.style.left = `${(i * major / 10 - viewStart) * px}px`;
      if (i % 10 === 0)
        tick.append(element6("span", "dialkit-timeline-tick-label", formatRulerSeconds(Number((i * major / 10).toFixed(4)), major)));
      ruler.append(tick);
    }
    renderRows();
    scrollRow.style.display = zoom > 1 ? "" : "none";
    spacer.style.width = `${laneWidth * zoom}px`;
    if (open && zoom > 1 && Math.abs(scroll.scrollLeft - viewStart * px) > 0.5)
      scroll.scrollLeft = viewStart * px;
    transport();
    presets.update(presetProps());
    syncPopover(px);
  }
  function syncPopover(px) {
    if (!popover)
      return;
    if (!clipAnchorRect(section, popover.clip.key, popover.stepKey)) {
      closeEditor();
      return;
    }
    popover.update();
    const view = `${px}:${viewStart}`;
    if (view !== popoverView) {
      popoverView = view;
      popover.follow();
    }
  }
  function mountRow() {
    const root = element6("div", "dialkit-timeline-row");
    const caption = element6("div", "dialkit-timeline-label");
    const text = document.createTextNode("");
    const lane = element6("div", "dialkit-timeline-lane");
    caption.append(text);
    root.append(caption, lane);
    let toggle;
    let onToggle = () => {
    };
    let bar;
    return {
      root,
      update(spec) {
        root.className = `dialkit-timeline-row ${spec.className}`;
        setFlag(root, "grouped", spec.grouped);
        text.data = spec.label;
        if (spec.disclosure) {
          if (!toggle) {
            toggle = element6("button", "dialkit-timeline-group-toggle");
            toggle.append(icon2(ICON_CHEVRON));
            toggle.addEventListener("click", () => onToggle());
            caption.prepend(toggle);
          }
          onToggle = spec.disclosure.toggle;
          toggle.title = spec.disclosure.label;
          toggle.setAttribute("aria-label", spec.disclosure.label);
          toggle.setAttribute("aria-expanded", String(spec.disclosure.open));
          toggle.dataset.open = String(spec.disclosure.open);
        } else {
          toggle?.remove();
          toggle = void 0;
        }
        if (spec.bar) {
          bar ?? (bar = mountBar(lane));
          bar.update(spec.bar);
        } else {
          bar?.destroy();
          bar = void 0;
        }
      },
      markSelected() {
        bar?.markSelected();
      },
      destroy() {
        bar?.destroy();
        root.remove();
      }
    };
  }
  function mountBar(lane) {
    const node = element6("div", "dialkit-timeline-clip");
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    lane.append(node);
    const infinity = element6("span", "dialkit-timeline-loop-infinity", "\u221E");
    let props;
    let stop2 = null;
    let gone = false;
    let shape = "";
    let ghosts = [];
    let segments = [];
    let boundaries = [];
    let durationLabel;
    const edge = (side) => {
      const handle = element6("div", "dialkit-timeline-clip-handle");
      handle.dataset.edge = side;
      node.append(handle);
    };
    function buildShape({ steps, composite, resizable }) {
      const next = JSON.stringify([composite, resizable, steps?.map((step) => [step.key, step.isPhysics])]);
      if (next === shape)
        return;
      shape = next;
      node.replaceChildren();
      segments = [];
      boundaries = [];
      durationLabel = void 0;
      if (steps?.length && !composite) {
        segments = steps.map((step) => {
          const segment = element6("div", "dialkit-timeline-clip-segment");
          if (step.key !== null)
            segment.dataset.step = step.key;
          const label = element6("span", "dialkit-timeline-clip-duration");
          segment.append(label);
          node.append(segment);
          return { node: segment, label };
        });
        boundaries = steps.map((step, index) => {
          if (step.isPhysics)
            return void 0;
          const handle = element6("div", "dialkit-timeline-clip-handle");
          handle.dataset.boundary = String(index);
          node.append(handle);
          return handle;
        });
        if (!steps[0].isPhysics)
          edge("start");
      } else {
        if (resizable)
          edge("start");
        durationLabel = element6("span", "dialkit-timeline-clip-duration");
        node.append(durationLabel);
        if (resizable)
          edge("end");
      }
    }
    function renderGhosts(looping, at, duration, steps, color, px) {
      let used = 0;
      if (looping)
        for (let index = Math.max(1, Math.floor((viewStart - at) / duration)), count = 0; at + duration * index < meta.duration && count < 256; index++, count++) {
          let ghost = ghosts[used];
          if (!ghost) {
            ghost = element6("div", "dialkit-timeline-clip-ghost");
            ghost.setAttribute("aria-hidden", "true");
            lane.insertBefore(ghost, node);
            ghosts.push(ghost);
          }
          Object.assign(ghost.style, { left: `${(at + duration * index - viewStart) * px + 1}px`, width: `${Math.max(1, Math.min(duration, meta.duration - at - duration * index) * px - 2)}px`, background: color });
          setFlag(ghost, "steps", !!steps?.length);
          while (ghost.children.length > (steps?.length ?? 0))
            ghost.lastElementChild.remove();
          steps?.forEach((step, stepIndex) => {
            const segment = ghost.children[stepIndex] ?? ghost.appendChild(element6("span", "dialkit-timeline-clip-ghost-segment"));
            segment.style.width = `${step.duration * px}px`;
          });
          used++;
        }
      ghosts.splice(used).forEach((ghost) => ghost.remove());
    }
    node.addEventListener("keydown", (event) => pressClipFromKey(event, () => handleBarClick(props.clip, node.getBoundingClientRect())));
    node.addEventListener("pointerdown", (event) => {
      if (event.shiftKey)
        return;
      event.stopPropagation();
      if (stop2)
        return;
      stop2 = startClipDrag(event, node, {
        timelineId: meta.id,
        clipKey: props.clip.key,
        at: props.at,
        duration: props.duration,
        steps: props.steps,
        fixedDuration: props.fixedDuration,
        baseAt: props.baseAt,
        delayMode: props.delayMode,
        getScale: () => ({ pxPerSecond: pxPerSecond(), timelineDuration: meta.duration }),
        onDragStart() {
          setFlag(node, "dragging", true);
          closeEditor();
        },
        onClick(stepKey, anchorEl) {
          if (!gone)
            handleBarClick(props.clip, anchorEl.getBoundingClientRect(), stepKey);
        },
        onEnd() {
          stop2 = null;
          setFlag(node, "dragging", false);
        }
      });
    });
    const markSelected = () => {
      const selected = popover?.clip.key === props.clip.key;
      setFlag(node, "selected", selected);
      segments.forEach((segment, index) => setFlag(segment.node, "selected", selected && popover?.stepKey === props.steps?.[index]?.key));
    };
    return {
      markSelected,
      update(next) {
        props = next;
        const { clip, at, duration, steps, fixedDuration, composite, delayMode } = next;
        const px = pxPerSecond();
        const width = Math.max(duration * px, 14);
        const resizable = duration > 0 && !fixedDuration && !composite;
        const looping = next.loop === "repeat" && duration > 0;
        const durationText = `${fixedDuration && !composite ? "~" : ""}${formatSeconds(duration)}`;
        renderGhosts(looping, at, duration, steps, clip.color, px);
        buildShape({ steps, composite, resizable });
        node.dataset.clipKey = clip.key;
        node.setAttribute("aria-label", `Edit ${clip.label}`);
        node.title = composite ? `${clip.label} \u2014 composite of its property tracks${looping ? " \xB7 repeats through timeline" : ""} \xB7 click to expand` : `${clip.label} \u2014 ${formatSeconds(at)} for ${durationText}${fixedDuration ? " (duration set by spring physics)" : ""}${looping ? " \xB7 repeats through timeline" : ""}${delayMode ? " \xB7 drag to phase-shift" : ""}`;
        Object.assign(node.style, { left: `${(at - viewStart) * px}px`, width: `${width}px`, background: composite ? `${clip.color}80` : clip.color });
        setFlag(node, "steps", !!steps?.length);
        setFlag(node, "composite", composite);
        let offset = 0;
        segments.forEach((segment, index) => {
          const step = steps[index];
          const segmentWidth = step.duration * px;
          segment.node.style.width = `${segmentWidth}px`;
          segment.label.textContent = formatSeconds(step.duration);
          segment.label.style.display = segmentWidth > 52 ? "" : "none";
          offset += step.duration;
          const boundary = boundaries[index];
          if (boundary)
            boundary.style.left = `${offset * px - 4}px`;
        });
        if (durationLabel) {
          durationLabel.textContent = durationText;
          durationLabel.style.display = width > 56 ? "" : "none";
        }
        if (!looping)
          infinity.remove();
        else if (!infinity.isConnected)
          lane.append(infinity);
        markSelected();
      },
      destroy() {
        gone = true;
        stop2?.(false);
        ghosts.forEach((ghost) => ghost.remove());
        infinity.remove();
        node.remove();
      }
    };
  }
  function handleBarClick(clip, rect, stepKey) {
    if (!stepKey && clip.tracks?.length) {
      toggleTracks(clip.key);
      return;
    }
    const path = stepKey ? `${clip.key}.${stepKey}` : clip.key;
    if (!clipControls(meta.id, path, stepKey ? void 0 : popoverExclusions(clip)).length)
      return;
    const same = popover?.clip.key === clip.key && popover.stepKey === stepKey;
    closeEditor();
    if (same)
      return;
    popover = mountPopover(clip, stepKey, rect);
    popoverView = `${pxPerSecond()}:${viewStart}`;
    rows2.forEach((row) => row.markSelected());
  }
  function dismissEditor() {
    if (popover)
      returnFocusToClip(section, popover.clip.key);
    closeEditor();
  }
  function closeEditor() {
    if (!popover)
      return;
    popover.destroy();
    popover = null;
    rows2.forEach((row) => row.markSelected());
  }
  function mountPopover(clip, stepKey, rect) {
    const path = stepKey ? `${clip.key}.${stepKey}` : clip.key;
    const heading = stepKey ? `${clip.label} \xB7 ${formatStepLabel(stepKey)}` : clip.label;
    const root = element6("div", "dialkit-root");
    root.dataset.theme = theme;
    const popup = element6("div", "dialkit-timeline-popover");
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-label", `Edit ${heading}`);
    const header2 = element6("div", "dialkit-timeline-popover-header");
    header2.append(element6("span", "dialkit-timeline-popover-title", heading));
    const close2 = element6("button", "dialkit-timeline-popover-close");
    close2.title = "Close editor";
    close2.setAttribute("aria-label", close2.title);
    close2.append(icon2("M6 6l12 12M18 6 6 18"));
    close2.addEventListener("click", dismissEditor);
    header2.append(close2);
    const content = element6("div", "dialkit-timeline-popover-body");
    popup.append(header2, content);
    root.append(popup);
    getPopupContainer(section).append(root);
    const controls = () => {
      if (!stepKey)
        return clipControls(meta.id, path, popoverExclusions(clip));
      const list = clipControls(meta.id, path);
      const from = stepKey === clip.stepKeys?.[0] ? controlAt(meta.id, `${clip.key}.from`) : null;
      if (!from)
        return list;
      const toIndex = list.findIndex((control) => control.path === `${path}.to`);
      return toIndex >= 0 ? [...list.slice(0, toIndex), from, ...list.slice(toIndex)] : [...list, from];
    };
    const rendererProps = () => {
      const values = DialStore.getValues(meta.id);
      const durationMeta = controlAt(meta.id, `${path}.duration`);
      const duration = durationMeta ? values[durationMeta.path] : void 0;
      return {
        panelId: meta.id,
        controls: controls(),
        values: timelinePopoverDisplayValues(values, clip.key, clip.stepKeys, stepKey),
        transitionDuration: durationMeta?.type === "slider" && typeof duration === "number" ? { value: duration, onChange: (next) => DialStore.updateValue(meta.id, durationMeta.path, next), min: Math.max(TIMELINE_MIN_CLIP_DURATION, durationMeta.min ?? 0), max: durationMeta.max, step: durationMeta.step } : void 0
      };
    };
    const renderer = mountControlRenderer(content, rendererProps());
    let anchorRect = rect;
    let naturalHeight = 0;
    const place = () => {
      const visual = window.visualViewport;
      const viewWidth = visual?.width ?? window.innerWidth;
      const viewHeight = visual?.height ?? window.innerHeight;
      const offsetLeft = visual?.offsetLeft ?? 0;
      const offsetTop = visual?.offsetTop ?? 0;
      const width = Math.min(POPOVER_WIDTH, Math.max(220, viewWidth - 24));
      const left = clamp2(anchorRect.left + anchorRect.width / 2 - width / 2, offsetLeft + 12, Math.max(offsetLeft + 12, offsetLeft + viewWidth - width - 12));
      const spaceAbove = Math.max(0, anchorRect.top - offsetTop - 22);
      const spaceBelow = Math.max(0, offsetTop + viewHeight - anchorRect.bottom - 22);
      const above = naturalHeight === 0 ? spaceAbove >= spaceBelow : naturalHeight <= spaceAbove || naturalHeight > spaceBelow && spaceAbove >= spaceBelow;
      const available = above ? spaceAbove : spaceBelow;
      const height = Math.min(naturalHeight || available, available);
      const top = clamp2(above ? anchorRect.top - 10 - height : anchorRect.bottom + 10, offsetTop + 12, Math.max(offsetTop + 12, offsetTop + viewHeight - height - 12));
      Object.assign(popup.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, maxHeight: `${available}px`, visibility: naturalHeight > 0 ? "visible" : "hidden" });
      popup.dataset.placement = above ? "above" : "below";
    };
    const measure = () => {
      naturalHeight = popup.scrollHeight + 2;
      place();
    };
    const follow = () => {
      const next = clipAnchorRect(section, clip.key, stepKey);
      if (next) {
        anchorRect = next;
        place();
      }
    };
    place();
    measure();
    const observer2 = new ResizeObserver(measure);
    observer2.observe(content);
    const outside = (event) => {
      const target = eventOrigin(event);
      if (eventWithin(event, popup) || isFloatingControlTarget(target) || target?.closest(".dialkit-timeline-clip, .dialkit-timeline-label"))
        return;
      closeEditor();
    };
    const key = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented)
        dismissEditor();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    close2.focus({ preventScroll: true });
    return {
      clip,
      stepKey,
      follow,
      update() {
        root.dataset.theme = theme;
        const next = rendererProps();
        popup.style.display = next.controls.length ? "" : "none";
        renderer.update(next);
      },
      destroy() {
        observer2.disconnect();
        document.removeEventListener("pointerdown", outside, true);
        document.removeEventListener("keydown", key);
        window.removeEventListener("scroll", follow, true);
        window.removeEventListener("resize", follow);
        window.visualViewport?.removeEventListener("resize", place);
        window.visualViewport?.removeEventListener("scroll", place);
        renderer.destroy();
        root.remove();
      }
    };
  }
  const stopValues = DialStore.subscribe(meta.id, render);
  const stopTransport = TimelineStore.subscribe(meta.id, transport);
  const observer = new ResizeObserver(render);
  observer.observe(ruler);
  render();
  return {
    update(next, nextTheme) {
      meta = next;
      theme = nextTheme;
      render();
    },
    closeEditor,
    destroy() {
      destroyed = true;
      sourceActions.destroy();
      stopValues();
      stopTransport();
      observer.disconnect();
      playheadScrub.stop();
      overviewScrub.stop();
      rulerScrub.stop();
      trackScrub.stop();
      stopZoom?.(false);
      closeEditor();
      rows2.forEach((row) => row.destroy());
      rows2.clear();
      presets.destroy();
      section.remove();
    }
  };
}

// src/lit/styles.ts
import { unsafeCSS } from "lit";

// src/lit/theme-css.ts
var themeCSS = `@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap');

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

/* Transition mode tabs, B\xE9zier fields, copy and paste, and presets */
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

/* Anchor: a 3 \xD7 3 grid of positions, shared across frameworks. */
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

/* \u2500\u2500 Light Theme \u2500\u2500 */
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

/* \u2500\u2500 System preference: light \u2500\u2500 */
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

/* \u2500\u2500 Timeline dock \u2500\u2500 */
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
  box-sizing: border-box; /* indent padding must not widen the column \u2014 every lane starts at the same x */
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

/* \u2500\u2500 Layer groups \u2500\u2500 */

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

/* \u2500\u2500 Single track \u2500\u2500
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

/* \u2500\u2500 Sequence segments \u2500\u2500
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

/* \u2500\u2500 Property tracks \u2500\u2500
   A props clip's row is a read-only composite \u2014 click to expand. Each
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

/* \u2500\u2500 Timeline clip popover \u2500\u2500 */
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

   saving     0ms   arrow presses 1.5px into the page \xB7 stem sinks into the head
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

/* Saving: the top line, 9,13 \u2192 15,13. */
.dialkit-save-icon[data-state="saving"] .dialkit-save-long {
  transform: translate(-2px, -4px) rotate(48.37deg);
  stroke-dashoffset: 0;
  transition-delay: 90ms;
  animation: dialkit-save-line-top 1300ms 640ms infinite;
}

/* Saving: the bottom line, 9,16.5 \u2192 12.5,16.5. */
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

// src/lit/styles.ts
var THEME_ID = "dialkit-theme";
var dialKitStyles = unsafeCSS(themeCSS.replace(/^@import[^\n]*\n/m, ""));
function createStyle(doc) {
  const style = doc.createElement("style");
  const nonce = globalThis.litNonce;
  if (nonce !== void 0) style.setAttribute("nonce", nonce);
  return style;
}
function ensureDocumentStyles(doc = document) {
  if (doc.getElementById(THEME_ID)) return;
  const style = createStyle(doc);
  style.id = THEME_ID;
  style.textContent = themeCSS;
  doc.head.appendChild(style);
}
function ensureShadowStyles(root) {
  const sheet = dialKitStyles.styleSheet;
  if (sheet && "adoptedStyleSheets" in root) {
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return;
  }
  if (root.querySelector(`style[data-${THEME_ID}]`)) return;
  const style = createStyle(root.ownerDocument);
  style.setAttribute(`data-${THEME_ID}`, "");
  style.textContent = dialKitStyles.cssText;
  root.prepend(style);
}

// src/lit/elements.ts
var booleanAttribute = {
  fromAttribute: (value) => value !== null && value !== "false",
  toAttribute: (value) => value ? "" : null
};
var optionalBooleanAttribute = {
  fromAttribute: (value) => value === null ? void 0 : value !== "false",
  toAttribute: (value) => value ? "" : null
};
var emit = (target, type, detail) => target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
var DialRoot = class extends ReactiveElement {
  constructor() {
    super();
    this.position = "top-right";
    this.mode = "popover";
    this.theme = "system";
    this.versions = void 0;
    this.defaultOpen = true;
    this.productionEnabled = isDevDefault;
  }
  /** Light DOM: a slot-less shadow root would hide the inline panel. */
  createRenderRoot() {
    return this;
  }
  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) this.mount();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.unmount();
  }
  updated(changed) {
    if (this.root && changed.size === 1 && changed.has("theme")) {
      this.root.element.dataset.theme = this.theme;
      return;
    }
    this.mount();
  }
  mount() {
    this.unmount();
    if (!this.isConnected) return;
    const inline = this.mode === "inline";
    this.style.display = inline ? "block" : "contents";
    if (!this.productionEnabled) return;
    ensureDocumentStyles();
    const tree = this.getRootNode();
    if (inline && tree instanceof ShadowRoot) ensureShadowStyles(tree);
    this.root = createDialRoot({
      position: this.position,
      mode: this.mode,
      theme: this.theme,
      versions: this.versions,
      defaultOpen: this.defaultOpen,
      productionEnabled: true,
      target: inline ? this : void 0,
      onOpenChange: (open) => emit(this, "dialkit-open-change", { open })
    });
  }
  unmount() {
    this.root?.destroy();
    this.root = void 0;
  }
};
DialRoot.properties = {
  position: { type: String },
  mode: { type: String },
  theme: { type: String },
  versions: { type: String },
  defaultOpen: { attribute: "default-open", converter: booleanAttribute },
  productionEnabled: { attribute: "production-enabled", converter: booleanAttribute }
};
var DialTimeline = class extends ReactiveElement {
  constructor() {
    super();
    this.onVisibilityChange = (visible) => emit(this, "dialkit-visibility-change", { visible });
    this.theme = "system";
    this.visible = void 0;
    this.defaultVisible = true;
    this.defaultOpen = true;
    this.productionEnabled = isDevDefault;
  }
  createRenderRoot() {
    return this;
  }
  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) this.mount();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.unmount();
  }
  updated(changed) {
    if (this.dock && !changed.has("defaultVisible") && !changed.has("defaultOpen") && !changed.has("productionEnabled")) {
      this.dock.update({ theme: this.theme, visible: this.visible, onVisibilityChange: this.onVisibilityChange });
      return;
    }
    this.mount();
  }
  setVisible(visible) {
    this.dock?.setVisible(visible);
  }
  mount() {
    this.unmount();
    if (!this.isConnected) return;
    this.style.display = "contents";
    if (!this.productionEnabled) return;
    ensureDocumentStyles();
    this.dock = createDialTimelineRoot({
      theme: this.theme,
      visible: this.visible,
      defaultVisible: this.defaultVisible,
      defaultOpen: this.defaultOpen,
      productionEnabled: true,
      onVisibilityChange: this.onVisibilityChange
    });
  }
  unmount() {
    this.dock?.destroy();
    this.dock = void 0;
  }
};
DialTimeline.properties = {
  theme: { type: String },
  visible: { converter: optionalBooleanAttribute },
  defaultVisible: { attribute: "default-visible", converter: booleanAttribute },
  defaultOpen: { attribute: "default-open", converter: booleanAttribute },
  productionEnabled: { attribute: "production-enabled", converter: booleanAttribute }
};
function defineDialKitElements(registry = globalThis.customElements) {
  if (!registry) return;
  for (const [tag, element10] of [["dialkit-root", DialRoot], ["dialkit-timeline", DialTimeline]]) {
    const existing = registry.get(tag);
    if (!existing) registry.define(tag, element10);
    else if (existing !== element10 && isDevDefault)
      console.warn(`DialKit: <${tag}> is already defined by another copy of dialkit. Import dialkit/lit from one package instance only.`);
  }
}
defineDialKitElements();
export {
  DialKitController,
  DialRoot,
  DialStore,
  DialTimeline,
  DialTimelineController,
  TimelineStore,
  booleanAttribute,
  createDialKit,
  createDialKitController,
  createDialRoot,
  createDialTimeline,
  createDialTimelineController,
  createDialTimelineRoot,
  defineDialKitElements,
  dialKitStyles,
  formatClock,
  mountButtonGroup,
  mountColorControl,
  mountControlRenderer,
  mountDialPad,
  mountEasingVisualization,
  mountFolder,
  mountImageControl,
  mountPresetManager,
  mountSegmentedControl,
  mountSelectControl,
  mountShortcutListener,
  mountShortcutsMenu,
  mountSlider,
  mountSpringControl,
  mountSpringVisualization,
  mountTextControl,
  mountToggle,
  mountTransitionControl,
  mountVersionGallery
};
//# sourceMappingURL=index.js.map