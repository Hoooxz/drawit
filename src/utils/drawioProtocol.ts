const DRAWIO_ORIGIN = 'https://embed.diagrams.net'

type DrawioActionMessage =
  | { action: 'configure'; config: Record<string, unknown> }
  | { action: 'load'; xml: string; autosave: 0; modified: string }
  | { action: 'export'; format: 'xml' | 'png' | 'svg'; spinKey: string; xml?: string }
  | { action: 'select'; ids: string[] }
  | { action: 'lock'; ids: string[] }
  | { action: 'unlock'; ids: string[] }
  | { action: 'zoomIn' }
  | { action: 'zoomOut' }
  | { action: 'fit' }

interface DrawioEventBase {
  event?: string
}

interface DrawioExportEvent extends DrawioEventBase {
  event: 'export'
  data?: string
  xml?: string
  spinKey?: string
}

interface DrawioSaveEvent extends DrawioEventBase {
  event: 'save'
  xml?: string
}

interface DrawioSelectEvent extends DrawioEventBase {
  event: 'select'
  ids?: string[]
  cells?: Array<{ id?: string }>
}

type DrawioInboundMessage = DrawioEventBase | DrawioExportEvent | DrawioSaveEvent | DrawioSelectEvent
type Unsubscribe = () => void

export interface DrawioAPI {
  init(iframe: HTMLIFrameElement): void
  destroy(): void
  load(xml: string): Promise<void>
  getXml(): Promise<string>
  setXml(xml: string): Promise<void>
  selectCells(ids: string[]): Promise<void>
  lockCells(ids: string[]): Promise<void>
  unlockCells(ids: string[]): Promise<void>
  zoomIn(): void
  zoomOut(): void
  resetView(): void
  export(format: 'png' | 'svg' | 'xml'): Promise<string>
  onInit(callback: () => void): Unsubscribe
  onSave(callback: (xml: string) => void): Unsubscribe
  onSelect(callback: (ids: string[]) => void): Unsubscribe
}

type QueueTask = () => void

const parseMessage = (data: unknown): DrawioInboundMessage | null => {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data) as DrawioInboundMessage
    } catch {
      return null
    }
  }

  if (typeof data === 'object' && data !== null) {
    return data as DrawioInboundMessage
  }

  return null
}

class DrawioProtocol implements DrawioAPI {
  private iframe: HTMLIFrameElement | null = null
  private ready = false
  private queue: QueueTask[] = []
  private initCallbacks = new Set<() => void>()
  private saveCallbacks = new Set<(xml: string) => void>()
  private selectCallbacks = new Set<(ids: string[]) => void>()
  private exportResolvers = new Map<string, (value: string) => void>()
  private exportCounter = 0
  private boundMessageHandler = (event: MessageEvent) => {
    this.handleMessage(event)
  }

  public init(iframe: HTMLIFrameElement): void {
    if (this.iframe === iframe) {
      return
    }

    this.destroy()
    this.iframe = iframe
    this.ready = false
    this.queue = []
    window.addEventListener('message', this.boundMessageHandler)
  }

  public destroy(): void {
    window.removeEventListener('message', this.boundMessageHandler)
    this.iframe = null
    this.ready = false
    this.queue = []
    this.exportResolvers.clear()
  }

  public onInit(callback: () => void): Unsubscribe {
    this.initCallbacks.add(callback)
    return () => {
      this.initCallbacks.delete(callback)
    }
  }

  public onSave(callback: (xml: string) => void): Unsubscribe {
    this.saveCallbacks.add(callback)
    return () => {
      this.saveCallbacks.delete(callback)
    }
  }

  public onSelect(callback: (ids: string[]) => void): Unsubscribe {
    this.selectCallbacks.add(callback)
    return () => {
      this.selectCallbacks.delete(callback)
    }
  }

  public async load(xml: string): Promise<void> {
    await this.enqueue(() => {
      this.postMessage({
        action: 'load',
        autosave: 0,
        modified: 'unsavedChanges',
        xml,
      })
    })
  }

  public async getXml(): Promise<string> {
    return this.export('xml')
  }

  public async setXml(xml: string): Promise<void> {
    await this.load(xml)
  }

  public async selectCells(ids: string[]): Promise<void> {
    await this.enqueue(() => {
      this.postMessage({ action: 'select', ids })
    })
  }

  public async lockCells(ids: string[]): Promise<void> {
    await this.enqueue(() => {
      this.postMessage({ action: 'lock', ids })
    })
  }

  public async unlockCells(ids: string[]): Promise<void> {
    await this.enqueue(() => {
      this.postMessage({ action: 'unlock', ids })
    })
  }

  public zoomIn(): void {
    void this.enqueue(() => {
      this.postMessage({ action: 'zoomIn' })
    })
  }

  public zoomOut(): void {
    void this.enqueue(() => {
      this.postMessage({ action: 'zoomOut' })
    })
  }

  public resetView(): void {
    void this.enqueue(() => {
      this.postMessage({ action: 'fit' })
    })
  }

  public async export(format: 'png' | 'svg' | 'xml'): Promise<string> {
    return this.enqueueWithResult<string>((resolve) => {
      const spinKey = `export-${this.exportCounter + 1}`
      this.exportCounter += 1
      this.exportResolvers.set(spinKey, resolve)
      this.postMessage({ action: 'export', format, spinKey })
    })
  }

  private handleMessage(event: MessageEvent): void {
    if (event.origin !== DRAWIO_ORIGIN) {
      return
    }

    const message = parseMessage(event.data)
    if (!message?.event) {
      return
    }

    if (message.event === 'configure') {
      this.postMessage({
        action: 'configure',
        config: {},
      })
      return
    }

    if (message.event === 'init') {
      this.ready = true
      this.flushQueue()
      this.initCallbacks.forEach((callback) => callback())
      return
    }

    if (message.event === 'save') {
      const saveMsg = message as DrawioSaveEvent
      const xml = saveMsg.xml
      if (typeof xml === 'string') {
        this.saveCallbacks.forEach((callback) => callback(xml))
      }
      return
    }

    if (message.event === 'select') {
      const selectMsg = message as DrawioSelectEvent
      const ids = Array.isArray(selectMsg.ids)
        ? selectMsg.ids
        : Array.isArray(selectMsg.cells)
          ? selectMsg.cells.flatMap((cell: { id?: string }) => (typeof cell.id === 'string' ? [cell.id] : []))
          : []

      this.selectCallbacks.forEach((callback) => callback(ids))
      return
    }

    if (message.event === 'export') {
      const exportEvent = message as DrawioExportEvent
      const resolver = this.findExportResolver(exportEvent.spinKey)
      if (resolver) {
        resolver(exportEvent.data ?? exportEvent.xml ?? '')
      }
    }
  }

  private findExportResolver(spinKey?: string): ((value: string) => void) | null {
    if (typeof spinKey === 'string') {
      const resolver = this.exportResolvers.get(spinKey) ?? null
      if (resolver) {
        this.exportResolvers.delete(spinKey)
      }
      return resolver
    }

    const firstEntry = this.exportResolvers.entries().next()
    if (firstEntry.done) {
      return null
    }

    const [pendingSpinKey, resolver] = firstEntry.value
    this.exportResolvers.delete(pendingSpinKey)
    return resolver
  }

  private postMessage(message: DrawioActionMessage): void {
    this.iframe?.contentWindow?.postMessage(JSON.stringify(message), DRAWIO_ORIGIN)
  }

  private flushQueue(): void {
    const tasks = [...this.queue]
    this.queue = []
    tasks.forEach((task) => task())
  }

  private async enqueue(task: QueueTask): Promise<void> {
    if (this.ready) {
      task()
      return
    }

    await new Promise<void>((resolve) => {
      this.queue.push(() => {
        task()
        resolve()
      })
    })
  }

  private async enqueueWithResult<T>(task: (resolve: (value: T) => void) => void): Promise<T> {
    if (this.ready) {
      return new Promise<T>((resolve) => {
        task(resolve)
      })
    }

    return new Promise<T>((resolve) => {
      this.queue.push(() => {
        task(resolve)
      })
    })
  }
}

export const drawioProtocol = new DrawioProtocol()
export { DRAWIO_ORIGIN }
