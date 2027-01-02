import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron";
import {
  channels,
  type ConnectionState,
  type Inbox,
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
  getInbox: () => ipcRenderer.invoke(channels.getInbox) as Promise<Inbox>,
  sort: () => ipcRenderer.invoke(channels.sort) as Promise<void>,
  saveProfile: (profile) =>
    ipcRenderer.invoke(channels.saveProfile, profile) as Promise<void>,
  openInWhatsApp: (messageId) =>
    ipcRenderer.invoke(channels.openInWhatsApp, messageId) as Promise<void>,
  findInWhatsApp: (messageId) =>
    ipcRenderer.invoke(channels.findInWhatsApp, messageId) as Promise<void>,
  setDone: (messageIds, isDone) =>
    ipcRenderer.invoke(channels.setDone, messageIds, isDone) as Promise<void>,
  setPinned: (messageId, isPinned) =>
    ipcRenderer.invoke(
      channels.setPinned,
      messageId,
      isPinned,
    ) as Promise<void>,
  setFollowed: (chatId, isFollowed) =>
    ipcRenderer.invoke(
      channels.setFollowed,
      chatId,
      isFollowed,
    ) as Promise<void>,
  blockSender: (messageId) =>
    ipcRenderer.invoke(channels.blockSender, messageId) as Promise<void>,
  unblock: (personId) =>
    ipcRenderer.invoke(channels.unblock, personId) as Promise<void>,
  eraseDone: () => ipcRenderer.invoke(channels.eraseDone) as Promise<void>,
  saveMarkRead: (settings) =>
    ipcRenderer.invoke(channels.saveMarkRead, settings) as Promise<void>,
  onInboxChange: (listener) => {
    const pass = () => {
      listener();
    };
    ipcRenderer.on(channels.inboxChanged, pass);
    return () => ipcRenderer.off(channels.inboxChanged, pass);
  },
};

contextBridge.exposeInMainWorld("siftara", api);
