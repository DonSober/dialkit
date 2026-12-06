import { L as Logger } from '../shared-BCMlQj2H.cjs';
export { S as SAVE_ENV } from '../shared-BCMlQj2H.cjs';

interface FsHostOptions {
    /** Extra directories (relative to root) never read or written: a custom build output, say. */
    exclude?: string[];
}

interface WriterOptions extends FsHostOptions {
    /** Project root: nothing outside it (after resolving symlinks) is read or written. */
    root: string;
    /** Port on 127.0.0.1; 0 or undefined picks a free one. A busy port is an error, never silently replaced. */
    port?: number;
    /** The secret the page must send. `true` (default) makes a random one; `false` runs without (bare CLI). */
    token?: string | boolean;
    /** Without a token: the only origin allowed (e.g. 'http://localhost:8080'). Unset: the first loopback origin that writes. */
    origin?: string;
    logger?: Logger;
    /**
     * `false`: start nothing (resolves to null) and say so in one line. DIALKIT_SAVE=0|false|off in the environment
     * wins over this option.
     */
    save?: boolean;
    /** @internal How the caller spells the option, for that line. */
    saveOptionName?: string;
    /** @internal Interface to listen on (tests only: the peer check is what refuses other machines then). */
    listenHost?: string;
}
interface Writer {
    port: number;
    token: string | null;
    /** The value pages need, as `process.env.DIALKIT_WRITER`: "<port>:<token>" or "<port>". */
    config: string;
    close(): Promise<void>;
}
/** An Origin header the writer accepts: http(s), a loopback hostname, nothing but scheme://host[:port]. */
declare function loopbackOrigin(origin: string | undefined): string | null;
declare function startWriter(options: WriterOptions): Promise<Writer | null>;

/**
 * The one value a page needs to reach the standalone writer: `"<port>:<token>"`, or `"<port>"` for a writer that
 * runs without a token (bare CLI, pinned to one origin). Bundlers inline it as `process.env.DIALKIT_WRITER`:
 * withDialKit() sets it through Next's `env`, the webpack plugin defines it, `dialkit -- <dev command>` puts it in
 * the command's environment (for a bundler that inlines it).
 */
declare const WRITER_ENV = "DIALKIT_WRITER";
interface WriterConfig {
    port: number;
    token: string | null;
}
declare function parseWriterConfig(value: unknown): WriterConfig | null;
declare function formatWriterConfig(config: WriterConfig): string;

export { WRITER_ENV, type Writer, type WriterConfig, type WriterOptions, formatWriterConfig, loopbackOrigin, parseWriterConfig, startWriter };
