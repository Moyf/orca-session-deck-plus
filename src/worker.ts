import { createDeckWorker } from "./plus/deck-worker";
import { createPlusAdapter } from "./plus/adapter";
const worker = createDeckWorker(createPlusAdapter);
export default worker.activate;
export const deactivate = worker.deactivate;
