import type { WorkspaceLocator } from "../directory-adapter";
import type { Session } from "../protocol";
export type Target = { botId: string; chatId: string; sessionId: string };
export function collect(rows: readonly Session[], workspaces: readonly WorkspaceLocator[]): Map<string,{title?:string; target?:Target}>;
