interface Mounted<P> {
    update(props: P): void;
    destroy(): void;
}

export type { Mounted as M };
