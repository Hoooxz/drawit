import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import path from 'path'
import fs from 'fs'

let mainWindow: BrowserWindow | null

interface FileDialogFilter {
  name: string
  extensions: string[]
}

interface OpenFileOptions {
  filters?: FileDialogFilter[]
}

const defaultOpenFilters: FileDialogFilter[] = [
  { name: 'Draw.io files', extensions: ['drawio', 'xml'] },
  { name: 'Images', extensions: ['png', 'svg', 'jpg', 'jpeg', 'webp'] },
  { name: 'Text files', extensions: ['txt', 'md'] },
  { name: 'All files', extensions: ['*'] },
]

const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp'])

const readFileForRenderer = (filePath: string): string => {
  const extension = path.extname(filePath).toLowerCase()
  if (imageExtensions.has(extension)) {
    const mimeType = extension === '.png' ? 'image/png' : extension === '.webp' ? 'image/webp' : 'image/jpeg'
    const base64 = fs.readFileSync(filePath).toString('base64')
    return `data:${mimeType};base64,${base64}`
  }

  return fs.readFileSync(filePath, 'utf-8')
}

const writeRendererContent = (filePath: string, content: string): void => {
  if (content.startsWith('data:image/png;base64,')) {
    const base64 = content.replace('data:image/png;base64,', '')
    fs.writeFileSync(filePath, Buffer.from(base64, 'base64'))
    return
  }

  fs.writeFileSync(filePath, content, 'utf-8')
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, '../electron/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

// IPC handlers
ipcMain.handle('dialog:openFile', async (_event, options?: OpenFileOptions) => {
  if (!mainWindow) return { canceled: true }
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: options?.filters ?? defaultOpenFilters,
  })
  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true }
  }
  const filePath = result.filePaths[0]
  const content = readFileForRenderer(filePath)
  return { canceled: false, filePath, content }
})

ipcMain.handle('dialog:saveFile', async (_event, { content, defaultPath }: { content: string; defaultPath?: string }) => {
  if (!mainWindow) return { canceled: true }
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultPath || 'diagram.drawio',
    filters: [
      { name: 'Draw.io file', extensions: ['drawio'] },
      { name: 'XML', extensions: ['xml'] },
      { name: 'SVG', extensions: ['svg'] },
      { name: 'PNG', extensions: ['png'] },
    ],
  })
  if (result.canceled || !result.filePath) {
    return { canceled: true }
  }
  writeRendererContent(result.filePath, content)
  return { canceled: false, filePath: result.filePath }
})

ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  try {
    const content = readFileForRenderer(filePath)
    return { success: true, content }
  } catch (error) {
    return { success: false, error: String(error) }
  }
})

ipcMain.handle('config:get', async () => ({
  openAIApiKey: process.env.VITE_OPENAI_API_KEY ?? process.env.OPENAI_API_KEY,
}))

app.whenReady().then(createWindow)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
app.on('activate', () => {
  if (mainWindow === null) createWindow()
})
