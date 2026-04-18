import { useRef, useEffect, useState } from 'react'
import { Lock, Unlock, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&configure=1&splash=0'

export default function CanvasPanel() {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [locked, setLocked] = useState(false)
  const [status, setStatus] = useState('ready')

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.origin !== 'https://embed.diagrams.net') return
      const msg = e.data
      if (typeof msg === 'string') {
        try {
          const data = JSON.parse(msg)
          if (data.event === 'init') {
            setStatus('connected')
            // 发送初始化配置
            iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ action: 'load', autosave: 0 }), '*')
          }
        } catch {}
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])

  const sendAction = (action: string, data?: unknown) => {
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ action, ...data }), '*')
  }

  return (
    <div className="flex flex-col h-full">
      <div className="h-10 flex items-center px-3 border-b border-gray-700 bg-gray-800 justify-between">
        <div className="text-xs text-gray-400">画布 — {status}</div>
        <div className="flex gap-1">
          <button onClick={() => sendAction('zoomIn')} className="p-1.5 hover:bg-gray-700 rounded" title="放大"><ZoomIn size={14} /></button>
          <button onClick={() => sendAction('zoomOut')} className="p-1.5 hover:bg-gray-700 rounded" title="缩小"><ZoomOut size={14} /></button>
          <button onClick={() => sendAction('resetView')} className="p-1.5 hover:bg-gray-700 rounded" title="重置视图"><RotateCcw size={14} /></button>
          <div className="w-px bg-gray-600 mx-1" />
          <button onClick={() => setLocked(!locked)} className={`p-1.5 rounded ${locked ? 'bg-amber-600/20 text-amber-400' : 'hover:bg-gray-700'}`} title={locked ? '解锁' : '锁定'}>
            {locked ? <Lock size={14} /> : <Unlock size={14} />}
          </button>
        </div>
      </div>
      <div className="flex-1 relative bg-gray-950">
        <iframe
          ref={iframeRef}
          src={DRAWIO_URL}
          className="w-full h-full border-0"
          allow="fullscreen"
        />
      </div>
    </div>
  )
}
