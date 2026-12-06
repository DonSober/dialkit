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

// src/webpack/index.ts
var webpack_exports = {};
__export(webpack_exports, {
  default: () => webpack_default,
  dialkit: () => dialkit
});
module.exports = __toCommonJS(webpack_exports);
var import_node_path = __toESM(require("path"), 1);
var import_host = require("../host/index.cjs");
var NAME = "dialkit";
var WRITERS = /* @__PURE__ */ Symbol.for("dialkit.webpack.writers");
function writerFor(root, options) {
  const g = globalThis;
  const writers = g[WRITERS] ??= /* @__PURE__ */ new Map();
  let entry = writers.get(root);
  if (!entry) {
    const promise = (0, import_host.startSavedWriter)({ root, port: options.port, save: true }).then((writer) => {
      if (writer) console.log((0, import_host.saveOnLine)(`source writer at http://127.0.0.1:${writer.port} for ${root}`));
      return writer;
    }).catch((error) => {
      console.warn((0, import_host.saveOffLine)(`could not start the source writer: ${error instanceof Error ? error.message : error}`));
      return null;
    });
    entry = { promise, users: 0 };
    writers.set(root, entry);
  }
  entry.users++;
  return entry;
}
function release(root) {
  const writers = globalThis[WRITERS];
  const entry = writers?.get(root);
  if (!entry || --entry.users > 0) return;
  writers.delete(root);
  void entry.promise.then((writer) => writer?.close());
}
var offLogged = false;
function dialkit(options = {}) {
  return {
    name: NAME,
    apply(compiler) {
      let started = false;
      let root = null;
      compiler.hooks.watchRun.tapPromise(NAME, async () => {
        if (started) return;
        started = true;
        const off = (0, import_host.saveOffReason)(options.save, "dialkit({ save: false })") ?? (compiler.options.mode !== "development" ? `the compiler's mode is not "development"` : null);
        if (off) {
          if (!offLogged) console.log((0, import_host.saveOffLine)(off));
          offLogged = true;
          return;
        }
        const Define = compiler.webpack?.DefinePlugin;
        if (!Define) {
          console.warn((0, import_host.saveOffLine)("this compiler has no DefinePlugin; dialkit/webpack needs webpack 5 or Rspack"));
          return;
        }
        root = import_node_path.default.resolve(options.root ?? compiler.options.context ?? process.cwd());
        const writer = await writerFor(root, options).promise;
        if (!writer) return;
        new Define({ [`process.env.${import_host.WRITER_ENV}`]: JSON.stringify(writer.config) }).apply(compiler);
      });
      const stop = () => {
        if (root) release(root);
        root = null;
      };
      compiler.hooks.watchClose.tap(NAME, stop);
      compiler.hooks.shutdown?.tapPromise(NAME, async () => stop());
    }
  };
}
var webpack_default = dialkit;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  dialkit
});
//# sourceMappingURL=index.cjs.map