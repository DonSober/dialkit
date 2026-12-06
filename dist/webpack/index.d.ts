interface DialkitWebpackOptions {
    /**
     * Save tuned values to source. On by default. `false`: no writer, nothing defined; the panel offers Copy prompt
     * only. DIALKIT_SAVE=0|false|off in the environment wins over this option.
     */
    save?: boolean;
    /** Project root the writer may write under. Default: the compiler's `context` (where the config lives, usually). */
    root?: string;
    /** Fixed port for the writer on 127.0.0.1. Default: the one this project used last, else a free one. */
    port?: number;
}
type Tap = {
    tap(name: string, fn: (...args: unknown[]) => void): void;
};
type AsyncTap = Tap & {
    tapPromise(name: string, fn: (...args: unknown[]) => Promise<void>): void;
};
/** The part of a webpack 5 or Rspack compiler this plugin uses. */
interface CompilerLike {
    options: {
        mode?: string;
        context?: string;
    };
    webpack?: {
        DefinePlugin?: new (definitions: Record<string, string>) => {
            apply(compiler: CompilerLike): void;
        };
    };
    hooks: {
        watchRun: AsyncTap;
        watchClose: Tap;
        shutdown?: AsyncTap;
    };
}
declare function dialkit(options?: DialkitWebpackOptions): {
    name: string;
    apply(compiler: CompilerLike): void;
};

export { type DialkitWebpackOptions, dialkit as default, dialkit };
