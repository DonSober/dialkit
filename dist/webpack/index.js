// src/webpack/index.ts
import path from "path";
import { WRITER_ENV, saveOffLine, saveOffReason, saveOnLine, startSavedWriter } from "../host/index.js";
var NAME = "dialkit";
var WRITERS = /* @__PURE__ */ Symbol.for("dialkit.webpack.writers");
function writerFor(root, options) {
  const g = globalThis;
  const writers = g[WRITERS] ??= /* @__PURE__ */ new Map();
  let entry = writers.get(root);
  if (!entry) {
    const promise = startSavedWriter({ root, port: options.port, save: true }).then((writer) => {
      if (writer) console.log(saveOnLine(`source writer at http://127.0.0.1:${writer.port} for ${root}`));
      return writer;
    }).catch((error) => {
      console.warn(saveOffLine(`could not start the source writer: ${error instanceof Error ? error.message : error}`));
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
        const off = saveOffReason(options.save, "dialkit({ save: false })") ?? (compiler.options.mode !== "development" ? `the compiler's mode is not "development"` : null);
        if (off) {
          if (!offLogged) console.log(saveOffLine(off));
          offLogged = true;
          return;
        }
        const Define = compiler.webpack?.DefinePlugin;
        if (!Define) {
          console.warn(saveOffLine("this compiler has no DefinePlugin; dialkit/webpack needs webpack 5 or Rspack"));
          return;
        }
        root = path.resolve(options.root ?? compiler.options.context ?? process.cwd());
        const writer = await writerFor(root, options).promise;
        if (!writer) return;
        new Define({ [`process.env.${WRITER_ENV}`]: JSON.stringify(writer.config) }).apply(compiler);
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
export {
  webpack_default as default,
  dialkit
};
//# sourceMappingURL=index.js.map