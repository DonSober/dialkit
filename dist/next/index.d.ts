interface WithDialKitOptions {
    /** Project root the writer may write under. Default: the directory `next dev` runs in. */
    root?: string;
    /** Fixed port for the writer. Default: the one this project used last, else a free one. */
    port?: number;
    /**
     * `false`: no writer, no port, nothing added to the config; the panel offers Copy prompt only. Default true.
     * DIALKIT_SAVE=0|false|off in the environment wins over this option, so one developer can turn it off alone.
     */
    save?: boolean;
}
type ConfigContext = {
    defaultConfig?: unknown;
    [key: string]: unknown;
};
type ConfigInput<C> = C | Promise<C> | ((phase: string, context: ConfigContext) => C | Promise<C>);
/**
 * Wrap the exported Next config: `export default withDialKit(nextConfig)`. Accepts a config object, a promise of
 * one, or a config function (phase, context) => config, and returns a config function.
 */
declare function withDialKit<C extends object>(config?: ConfigInput<C>, options?: WithDialKitOptions): (phase: string, context: ConfigContext) => Promise<C>;

export { type WithDialKitOptions, withDialKit as default, withDialKit };
