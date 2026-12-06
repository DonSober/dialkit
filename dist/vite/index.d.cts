import { Plugin } from 'vite';
export { i as isLoopback } from '../shared-BCMlQj2H.cjs';

/** The client's module id. The plugin adds it by itself; importing it by hand is only needed when DialKit is loaded from outside the project (node_modules, a CDN). */
declare const SOURCE_WRITER_ID = "virtual:dialkit/source-writer";
interface DialkitPluginOptions {
    /**
     * Save tuned values to source. On by default. `false` turns the feature off: no socket handler, no client in the
     * page (DialKit shows Copy prompt only), no module transform. The `DIALKIT_SAVE` environment variable wins over
     * this: `0`, `false` or `off` turns it off for one developer without touching shared config.
     */
    save?: boolean;
    /**
     * Accept save requests from other machines. Off by default: with `vite --host`, anything on the network can
     * reach the dev server's socket, and a client that sends no Origin header needs no token. Turn this on only on
     * a network you trust.
     */
    allowRemote?: boolean;
}

/** The first patched releases for GHSA-vg6x-rcgg-rjx6 (any site could connect to the HMR socket before them). */
declare const MIN_VITE = "5.4.12 (5.x) or 6.0.9 and later";
/** Vite versions whose HMR socket has no token check: any website the developer visits could drive the writer. */
declare function isVulnerableVite(version: string): boolean;
/**
 * Where the client import can go without changing what the module means: after a hashbang, leading comments and
 * the directive prologue ('use client', 'use strict'), which must stay first. Returns the offset and whether a
 * directive precedes it (then a `;` keeps an unterminated directive from running into the import).
 */
declare function insertionPoint(code: string): {
    at: number;
    afterDirective: boolean;
};
declare function dialkit(options?: DialkitPluginOptions): Plugin[];

export { type DialkitPluginOptions, MIN_VITE, SOURCE_WRITER_ID, dialkit as default, dialkit, insertionPoint, isVulnerableVite };
