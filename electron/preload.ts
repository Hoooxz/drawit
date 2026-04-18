import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  openFile: () => Promise<{ canceled: boolean; filePath?: string; content?: string }>
  saveFile: (params: { content: string; defaultPath?: string }) => Promise<{ canceled: boolean; filePath?: string }>
  readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>
}

const api: ElectronAPI = {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (params) => ipcRenderer.invoke('dialog:saveFile', params),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
}

contextBridge.exposeInMainWorld('electronAPI', api)

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
