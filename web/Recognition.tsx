import { useState, useEffect, useRef } from 'react'
import { Download, Share2, Printer } from 'lucide-react'
import { draw } from './certificate.js'
import { unit, type Certificate } from '../shared/model'
export default function Recognition({ record: r, demo }: { record: Certificate; demo: boolean }) {
  const [share, setShare] = useState(false),
    [named, name] = useState(false),
    [file, setFile] = useState<File>(),
    [msg, say] = useState('')
  const ref = useRef<HTMLCanvasElement>(null)
  const caption =
    (demo ? 'Demo · ' : '') +
    unit(r.qty, r.item) +
    ' · ' +
    r.role +
    ' contribution to the Raahat winter drive. #Raahat #WinterDrive'
  useEffect(() => {
    let current = true
    setFile(undefined)
    say('')
    const canvas = ref.current!
    draw(canvas, r, share, named, demo)
    canvas.toBlob((b) => {
      if (b && current)
        setFile(
          new File([b], 'Raahat-' + r.role + (share ? '-card' : '-certificate') + '.png', {
            type: 'image/png',
          }),
        )
    })
    return () => {
      current = false
    }
  }, [share, named, r.id, demo])
  function save() {
    if (!file) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  return (
    <>
      <div className="seg">
        {['Certificate', 'Social card'].map((label, i) => (
          <button
            key={label}
            className={Boolean(i) === share ? 'on' : ''}
            onClick={() => {
              setShare(!!i)
              name(false)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <canvas className="award" ref={ref} aria-label={r.role + ' · ' + unit(r.qty, r.item)} />
      {share ? (
        <>
          <label className="check">
            <input type="checkbox" checked={named} onChange={(e) => name(e.target.checked)} /> Include{' '}
            {r.name} on the card
          </label>
          <textarea aria-label="Caption" readOnly value={caption} onFocus={(e) => e.target.select()} />
        </>
      ) : (
        <p>Choose Social card for an anonymous version. This acknowledgment records a handoff only.</p>
      )}
      <div className="actions">
        <button className="primary" disabled={!file} onClick={save}>
          <Download /> Save PNG
        </button>
        {share ? (
          <>
            {' '}
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(caption)
                  say('Caption copied.')
                } catch {
                  say('Select the caption to copy it manually.')
                }
              }}
            >
              Copy caption
            </button>
            {file && navigator.canShare?.({ files: [file] }) && (
              <button
                className="secondary"
                onClick={async () => {
                  try {
                    await navigator.share({ files: [file] })
                    name(false)
                  } catch {
                    say('Save the card to share later.')
                  }
                }}
              >
                <Share2 /> Share
              </button>
            )}
          </>
        ) : (
          <button className="secondary" onClick={() => window.print()}>
            <Printer /> Print / PDF
          </button>
        )}
      </div>
      {msg && <p role="status">{msg}</p>}
    </>
  )
}
