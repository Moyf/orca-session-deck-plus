import "orca";
declare module "orca" {
  interface PluginRequests {
    "deck.avatar": { input: { id: string }; output: { src: string | null } };
  }
}
