import { useRef, useState, useEffect } from 'react'
import QRCode from 'qrcode'
import { Camera } from 'lucide-react'
export function Code({ value }: { value: string }) {
  const [img, set] = useState('')
  useEffect(() => {
    void QRCode.toDataURL(value, { width: 170, margin: 2 }).then(set)
  }, [value])
  return (
    <div className="qr">
      {img && <img src={img} alt="Handoff QR" />}
      <b>{value}</b>
      <p>Show only at handoff. Valid for 10 minutes.</p>
    </div>
  )
}
function CameraInput({ onValue }: { onValue: (v: string) => void }) {
  const video = useRef<HTMLVideoElement>(null),
    [msg, set] = useState('Point your camera at the QR code.')
  useEffect(() => {
    let stop = false,
      stream: MediaStream | undefined,
      timer = 0
    async function start() {
      try {
        const { default: scan } = await import('jsqr')
        if (stop) return
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        })
        if (stop) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const v = video.current!
        v.srcObject = stream
        await v.play()
        const c = document.createElement('canvas')
        c.width = 480
        c.height = 360
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        function tick() {
          if (stop) return
          ctx.drawImage(v, 0, 0, 480, 360)
          const result = scan(ctx.getImageData(0, 0, 480, 360).data, 480, 360)
          if (result && /^\d{6}$/.test(result.data)) {
            onValue(result.data)
            return
          }
          timer = window.setTimeout(tick, 160)
        }
        tick()
      } catch {
        set('Camera unavailable. Enter the six digits instead.')
      }
    }
    void start()
    return () => {
      stop = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])
  return (
    <>
      <video muted playsInline ref={video} />
      <p>{msg}</p>
    </>
  )
}
export function Verify({
  confirm,
  busy,
  label,
}: {
  confirm: (code: string) => void
  busy: boolean
  label: string
}) {
  const [val, set] = useState(''),
    [camera, toggle] = useState(false)
  return (
    <div className="stack">
      <label>
        Partner’s six-digit code
        <input
          placeholder="000000"
          value={val}
          autoComplete="off"
          maxLength={6}
          inputMode="numeric"
          onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
        />
      </label>
      {camera && (
        <CameraInput
          onValue={(v) => {
            set(v)
            toggle(false)
          }}
        />
      )}
      <div className="actions">
        <button className="secondary" onClick={() => toggle(!camera)}>
          <Camera />
          {camera ? 'Stop' : 'Scan QR'}
        </button>
        <button className="primary" disabled={busy || val.length !== 6} onClick={() => confirm(val)}>
          {label}
        </button>
      </div>
    </div>
  )
}
