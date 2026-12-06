// src/next/index.ts
import path from "path";
import { WRITER_ENV, saveOffLine, saveOnLine, startSavedWriter } from "../host/index.js";
var PHASE_DEVELOPMENT_SERVER = "phase-development-server";
var SINGLETON = /* @__PURE__ */ Symbol.for("dialkit.next.writer");
function isDevServerProcess() {
  if (process.env.NEXT_PRIVATE_WORKER === "1") return true;
  return /[\\/]start-server\.js$/.test(process.argv[1] ?? "");
}
function startOnce(options) {
  const g = globalThis;
  return g[SINGLETON] ??= (async () => {
    const root = path.resolve(options.root ?? process.cwd());
    const writer = await startSavedWriter({ root, port: options.port, save: options.save, saveOptionName: "withDialKit(config, { save: false })" });
    if (!writer) return null;
    console.log(saveOnLine(`source writer at http://127.0.0.1:${writer.port} for ${root}`));
    return writer;
  })().catch((error) => {
    console.warn(saveOffLine(`could not start the source writer: ${error instanceof Error ? error.message : error}`));
    return null;
  });
}
function withDialKit(config = {}, options = {}) {
  return async (phase, context) => {
    const base = typeof config === "function" ? await config(phase, context) : await config;
    if (phase !== PHASE_DEVELOPMENT_SERVER || !isDevServerProcess()) return base;
    const writer = await startOnce(options);
    if (!writer) return base;
    return { ...base, env: { ...base.env, [WRITER_ENV]: writer.config } };
  };
}
var next_default = withDialKit;
export {
  next_default as default,
  withDialKit
};
//# sourceMappingURL=index.js.map