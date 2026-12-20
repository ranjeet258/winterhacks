import { useState } from 'react'
import { ArrowRight, Camera, MapPin, LocateFixed } from 'lucide-react'
import {
  items,
  sizes,
  neighborhoods,
  coarse,
  sized,
  unit,
  type Input,
  type Point,
  type Post,
} from '../shared/model'
import { photo } from './client'
import { Garment } from './Art'

export type Area = Point & { name: string }
export function LocationField({ value, onChange }: { value: Area; onChange: (v: Area) => void }) {
  const [msg, set] = useState('')
  const custom = !neighborhoods.some((a) => a.name === value.name)
  function locate() {
    set('Locating…')
    if (!navigator.geolocation) {
      set('Location unavailable. Choose an area.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        onChange({
          name: 'My neighborhood',
          ...coarse({ lat: p.coords.latitude, lng: p.coords.longitude }),
        })
        set('Using a rounded location. Enter a neighborhood name below.')
      },
      () => set('Location unavailable. Use an area or enter rounded coordinates.'),
      { timeout: 10000 },
    )
  }
  return (
    <>
      <label>
        Neighborhood
        <select
          value={custom ? 'custom' : value.name}
          onChange={(e) =>
            onChange(
              neighborhoods.find((a) => a.name === e.target.value) || {
                ...value,
                name: 'My neighborhood',
              },
            )
          }
        >
          {neighborhoods.map((a) => (
            <option key={a.name}>{a.name}</option>
          ))}
          <option value="custom">Other area…</option>
        </select>
      </label>
      <button className="textBtn" type="button" onClick={locate}>
        <LocateFixed /> Use my location
      </button>
      {msg && <p>{msg}</p>}
      {custom && (
        <>
          <label>
            Public area name
            <input
              required
              maxLength={40}
              value={value.name}
              onChange={(e) => onChange({ ...value, name: e.target.value })}
            />
          </label>
          <div className="pair">
            {(['lat', 'lng'] as const).map((k) => (
              <label key={k}>
                {k === 'lat' ? 'Latitude' : 'Longitude'}
                <input
                  type="number"
                  step="any"
                  required
                  min={k === 'lat' ? -85 : -180}
                  max={k === 'lat' ? 85 : 180}
                  value={Number.isNaN(value[k]) ? '' : value[k]}
                  onChange={(e) => onChange({ ...value, [k]: e.target.valueAsNumber })}
                />
              </label>
            ))}
          </div>
        </>
      )}
    </>
  )
}
export function PostForm({
  offer,
  area,
  submit,
  vision,
  busy,
  initial,
}: {
  offer: boolean
  area: Area
  submit: (data: Input) => void
  vision: boolean
  busy: boolean
  initial?: Post
}) {
  const [kind, setKind] = useState<Input['kind']>(offer ? 'offer' : 'street'),
    [item, setItem] = useState<Input['item']>(initial?.item || 'Jacket'),
    [size, setSize] = useState<Input['size']>(
      initial && initial.size !== 'One size' ? initial.size : 'Adult M',
    ),
    [loc, choose] = useState(area),
    [message, say] = useState(''),
    [thinking, wait] = useState(false)
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const d = new FormData(e.currentTarget)
        submit({
          kind,
          item,
          size: sized(item) ? size : 'One size',
          area: loc.name,
          location: coarse(loc),
          name: String(d.get('name')),
          meeting: String(d.get('meeting')),
          confirmed: true,
          qty: Number(d.get('qty')),
          urgent: d.has('urgent'),
          hours: Number(d.get('hours')) as Input['hours'],
        })
      }}
    >
      {!offer && (
        <div className="seg">
          <button
            type="button"
            className={kind === 'street' ? 'on' : ''}
            onClick={() => setKind('street')}
          >
            Direct outreach
          </button>
          <button type="button" className={kind === 'ngo' ? 'on' : ''} onClick={() => setKind('ngo')}>
            NGO request
          </button>
        </div>
      )}
      {offer && vision && (
        <>
          <label className="secondary file">
            <Camera />
            {thinking ? 'Checking garment…' : 'Suggest from a garment photo'}
            <input
              type="file"
              accept="image/*"
              disabled={thinking}
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                wait(true)
                try {
                  const r = await photo(file)
                  if (r.item && items.includes(r.item as Input['item'])) setItem(r.item as Input['item'])
                  if (r.size && r.size !== 'One size' && sizes.includes(r.size as Input['size']))
                    setSize(r.size as Input['size'])
                  say(
                    'Suggested item: ' +
                      (r.item || 'unknown') +
                      '. Label: ' +
                      (r.size || 'unreadable') +
                      '. Confirm manually.',
                  )
                } catch {
                  say('Cannot read this image. Choose the item manually.')
                } finally {
                  wait(false)
                }
              }}
            />
          </label>
          <p>{message || 'Garments only. Photo sent to AWS for analysis. No photos of people.'}</p>
        </>
      )}
      <div className="pair">
        <label>
          Warm clothing
          <select value={item} onChange={(e) => setItem(e.target.value as Input['item'])}>
            {items.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <label>
          Quantity
          <input
            name="qty"
            type="number"
            required
            min="1"
            max="50"
            defaultValue={initial ? Math.max(1, initial.qty - initial.reserved - initial.received) : 1}
          />
        </label>
      </div>
      <div className="pair">
        {sized(item) && (
          <label>
            Size
            <select value={size} onChange={(e) => setSize(e.target.value as Input['size'])}>
              {sizes.slice(0, -1).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Open for
          <select name="hours" defaultValue="24">
            {[2, 6, 24, 48].map((n) => (
              <option key={n} value={n}>
                {n} hours
              </option>
            ))}
          </select>
        </label>
      </div>
      <LocationField value={loc} onChange={choose} />
      <div className="info">
        Only the approximate area appears on the map. Use a public meeting point. Never post someone’s
        sleeping spot, name or private address.
      </div>
      <label>
        {kind === 'ngo' ? 'Organization name' : 'Your display name'}
        <input
          required
          name="name"
          minLength={2}
          maxLength={55}
          placeholder={kind === 'ngo' ? 'Outreach team' : 'First name or alias'}
        />
      </label>
      <label>
        Meeting instructions for the volunteer
        <textarea
          name="meeting"
          maxLength={180}
          minLength={4}
          required
          placeholder="Meet me at the library entrance near the blue sign."
        />
      </label>
      {!offer && (
        <label className="check">
          <input type="checkbox" name="urgent" />
          Urgent need
        </label>
      )}
      <label className="check">
        <input required type="checkbox" />
        {offer
          ? 'I confirm the clothes are clean, usable and ready for pickup.'
          : kind === 'street'
            ? 'I confirmed this need with consent and can meet the volunteer.'
            : 'I represent this organization and can receive the items.'}
      </label>
      <button className="primary" disabled={busy || thinking}>
        {offer ? 'Post donation' : 'Post need'}
        <ArrowRight />
      </button>
    </form>
  )
}
export function PostSummary({ p }: { p: Post }) {
  return (
    <div className="summary">
      <Garment name={p.item} />
      <div>
        <small>
          {p.kind === 'offer' ? 'Donation' : p.kind === 'street' ? 'Direct outreach' : 'NGO request'} ·{' '}
          {p.size}
        </small>
        <h3>{unit(p.qty, p.item)}</h3>
        <p>
          <MapPin size={14} />
          {p.area}
        </p>
      </div>
    </div>
  )
}
