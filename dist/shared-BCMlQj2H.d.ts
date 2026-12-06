interface Logger {
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
}
declare const SAVE_ENV = "DIALKIT_SAVE";
/** 127.0.0.0/8, ::1, and their IPv4-mapped IPv6 forms. */
declare function isLoopback(address: string | undefined): boolean;

export { type Logger as L, SAVE_ENV as S, isLoopback as i };
