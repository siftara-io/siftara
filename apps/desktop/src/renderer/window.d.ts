import type { WindowApi } from "../shared/window-api.ts";

declare global {
  interface Window {
    siftara: WindowApi;
  }
}
