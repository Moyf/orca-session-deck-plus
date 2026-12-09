import type { Target } from "./metadata.cjs";
export function packagedCli(): string | null;
export function focusBot(target: Target, signal: AbortSignal): Promise<boolean>;
