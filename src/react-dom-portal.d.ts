declare module "react-dom" {
  export function createPortal(children: import("react").ReactNode, container: Element | DocumentFragment, key?: string | null): import("react").ReactPortal;
  export function flushSync<R>(callback: () => R): R;
}
declare module "react-dom/client" {
  export interface Root { render(node: import("react").ReactNode): void; unmount(): void; }
  export function createRoot(container: Element | DocumentFragment, options?: {onUncaughtError?: (error: unknown, info: unknown) => void; onCaughtError?: (error: unknown, info: unknown) => void}): Root;
}
