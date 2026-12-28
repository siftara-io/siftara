import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import {
  channels,
  type ConnectionState,
  type WindowApi,
} from "../shared/window-api.ts";

const api: WindowApi = {
  getConnection: () =>
    ipcRenderer.invoke(channels.getConnection) as Promise<ConnectionState>,
  connect: () => ipcRenderer.invoke(channels.connect) as Promise<void>,
  onConnection: (listener) => {
    // The event is kept back, because it would give the page access to Electron.
    const pass = (_event: IpcRendererEvent, state: ConnectionState) => {
      listener(state);
    };
    ipcRenderer.on(channels.connectionChanged, pass);
    return () => ipcRenderer.off(channels.connectionChanged, pass);
  },
};

contextBridge.exposeInMainWorld("siftara", api);
