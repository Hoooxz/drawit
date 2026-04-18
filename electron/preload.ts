import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // 预留 IPC 通道
})
