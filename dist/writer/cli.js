#!/usr/bin/env node

// src/writer/cli.ts
import { spawn } from "child_process";
import path from "path";
import { WRITER_ENV, saveOffLine, saveOnLine, startSavedWriter } from "../host/index.js";
var USAGE = `usage: dialkit [--no-save] [--port <n>] [--origin <url>] [--root <dir>] [-- <dev command...>]`;
function parse(argv) {
  const options = { root: process.cwd(), command: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === void 0) fail(`${arg} needs a value`);
      return v;
    };
    if (arg === "--") {
      options.command = argv.slice(i + 1);
      break;
    } else if (arg === "--port") {
      options.port = Number(value());
      if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) fail("--port must be a port number");
    } else if (arg === "--origin") options.origin = value();
    else if (arg === "--root") options.root = path.resolve(value());
    else if (arg === "--no-save") options.save = false;
    else if (arg === "--save") options.save = true;
    else if (arg.startsWith("--save=")) options.save = !/^(0|false|off|no)$/i.test(arg.slice(7));
    else if (arg === "-h" || arg === "--help") {
      console.log(USAGE);
      process.exit(0);
    } else fail(`unknown argument ${arg}
${USAGE}`);
  }
  return options;
}
function fail(message) {
  console.error(`[dialkit] ${message}`);
  process.exit(2);
}
async function main() {
  const options = parse(process.argv.slice(2));
  const wrapping = options.command.length > 0;
  let writer = null;
  try {
    writer = await startSavedWriter({ root: options.root, port: options.port, origin: options.origin, token: wrapping ? true : false, save: options.save, saveOptionName: "--no-save" });
  } catch (error) {
    console.error(saveOffLine(`could not start the source writer: ${error instanceof Error ? error.message : error}`));
    if (!wrapping) process.exit(1);
  }
  if (!wrapping && !writer) process.exit(0);
  if (!wrapping) {
    console.log(saveOnLine(`source writer at http://127.0.0.1:${writer.port} for ${options.root}`));
    console.log(`[dialkit] no token in this mode; it accepts ${options.origin ?? "the first local page that saves"} only.`);
    console.log(`[dialkit] pages find it with ${WRITER_ENV}="${writer.config}" (inlined by the bundler, or globalThis.${WRITER_ENV} = '${writer.config}' in the page). Ctrl-C to stop.`);
    const keepAlive = setInterval(() => {
    }, 1 << 30);
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => {
      clearInterval(keepAlive);
      void writer.close().then(() => process.exit(0));
    });
    return;
  }
  if (writer) console.log(saveOnLine(`source writer at http://127.0.0.1:${writer.port} for ${options.root}`));
  const [command, ...args] = options.command;
  const child = spawn(command, args, {
    stdio: "inherit",
    // Off means off: an inherited DIALKIT_WRITER (a wrapper around a wrapper) is dropped too.
    env: writer ? { ...process.env, [WRITER_ENV]: writer.config } : Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== WRITER_ENV)),
    // npm scripts on Windows run .cmd shims, which need a shell.
    shell: process.platform === "win32"
  });
  const forward = (signal) => () => {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
  };
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, forward(signal));
  child.on("error", (error) => {
    console.error(`[dialkit] could not run ${command}: ${error.message}`);
    process.exit(127);
  });
  child.on("exit", (code, signal) => {
    void writer?.close();
    if (signal) {
      process.removeAllListeners(signal);
      process.kill(process.pid, signal);
    } else process.exit(code ?? 0);
  });
}
void main();
//# sourceMappingURL=cli.js.map