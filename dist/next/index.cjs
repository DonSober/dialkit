"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/next/index.ts
var next_exports = {};
__export(next_exports, {
  default: () => next_default,
  withDialKit: () => withDialKit
});
module.exports = __toCommonJS(next_exports);
var import_node_path = __toESM(require("path"), 1);
var import_host = require("../host/index.cjs");
var PHASE_DEVELOPMENT_SERVER = "phase-development-server";
var SINGLETON = /* @__PURE__ */ Symbol.for("dialkit.next.writer");
function isDevServerProcess() {
  if (process.env.NEXT_PRIVATE_WORKER === "1") return true;
  return /[\\/]start-server\.js$/.test(process.argv[1] ?? "");
}
function startOnce(options) {
  const g = globalThis;
  return g[SINGLETON] ??= (async () => {
    const root = import_node_path.default.resolve(options.root ?? process.cwd());
    const writer = await (0, import_host.startSavedWriter)({ root, port: options.port, save: options.save, saveOptionName: "withDialKit(config, { save: false })" });
    if (!writer) return null;
    console.log((0, import_host.saveOnLine)(`source writer at http://127.0.0.1:${writer.port} for ${root}`));
    return writer;
  })().catch((error) => {
    console.warn((0, import_host.saveOffLine)(`could not start the source writer: ${error instanceof Error ? error.message : error}`));
    return null;
  });
}
function withDialKit(config = {}, options = {}) {
  return async (phase, context) => {
    const base = typeof config === "function" ? await config(phase, context) : await config;
    if (phase !== PHASE_DEVELOPMENT_SERVER || !isDevServerProcess()) return base;
    const writer = await startOnce(options);
    if (!writer) return base;
    return { ...base, env: { ...base.env, [import_host.WRITER_ENV]: writer.config } };
  };
}
var next_default = withDialKit;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  withDialKit
});
//# sourceMappingURL=index.cjs.map