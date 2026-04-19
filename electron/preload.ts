import { contextBridge, ipcRenderer } from 'electron'

export interface FileDialogFilter {
  name: string
  extensions: string[]
}

export interface OpenFileOptions {
  filters?: FileDialogFilter[]
}

export interface ElectronConfig {
  openAIApiKey?: string
}

export interface ElectronAPI {
  openFile: (options?: OpenFileOptions) => Promise<{ canceled: boolean; filePath?: string; content?: string }>
  saveFile: (params: { content: string; defaultPath?: string }) => Promise<{ canceled: boolean; filePath?: string }>
  readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>
  getConfig: () => Promise<ElectronConfig>
}

const api: ElectronAPI = {
  openFile: (options) => ipcRenderer.invoke('dialog:openFile', options),
  saveFile: (params) => ipcRenderer.invoke('dialog:saveFile', params),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
  getConfig: () => ipcRenderer.invoke('config:get'),
}

contextBridge.exposeInMainWorld('electronAPI', api)

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
