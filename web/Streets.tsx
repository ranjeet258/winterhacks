import { useEffect, useRef } from 'react'
import maplibre from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Geo } from './Map'
export default function Streets(p: Geo & { fallback: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(p)
  latest.current = p
  useEffect(() => {
    const key = import.meta.env.VITE_MAP_KEY
    let map: maplibre.Map
    try {
      map = new maplibre.Map({
        container: ref.current!,
        center: [p.center.lng, p.center.lat],
        zoom: 12.7 + p.zoom,
        style: key
          ? 'https://maps.geo.' +
            (import.meta.env.VITE_MAP_REGION || 'ap-south-1') +
            '.amazonaws.com/v2/styles/Standard/descriptor?key=' +
            encodeURIComponent(key)
          : {
              version: 8,
              sources: {
                osm: {
                  type: 'raster',
                  tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                  tileSize: 256,
                  attribution:
                    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
                },
              },
              layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
            },
      })
    } catch {
      p.fallback()
      return
    }
    let errors = 0
    map.on('error', () => {
      if (++errors >= 3 || !map.isStyleLoaded()) latest.current.fallback()
    })
    map.on('load', () => {
      const coords = p.road.length ? p.road : p.links.map((q) => [q.lng, q.lat])
      if (coords.length > 1) {
        map.addSource('run', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: coords },
          },
        })
        map.addLayer({
          id: 'run',
          type: 'line',
          source: 'run',
          paint: {
            'line-color': '#ea612a',
            'line-width': 5,
            ...(p.road.length ? {} : { 'line-dasharray': [2, 2] }),
          },
        })
      }
    })
    for (const post of p.posts) {
      const el = document.createElement('button')
      el.className = 'streetPin ' + post.kind
      el.innerText = post.kind === 'offer' ? '↑' : '♡'
      el.title = post.area + ' ' + post.item
      el.onclick = () => latest.current.onSelect(post)
      new maplibre.Marker({ element: el }).setLngLat([post.location.lng, post.location.lat]).addTo(map)
    }
    const dot = document.createElement('div')
    dot.className = 'streetDot'
    new maplibre.Marker({ element: dot }).setLngLat([p.center.lng, p.center.lat]).addTo(map)
    return () => map.remove()
  }, [
    p.zoom,
    p.center.lat,
    p.center.lng,
    JSON.stringify(p.links),
    JSON.stringify(p.road),
    p.posts.map((s) => s.id).join(),
  ])
  return <div ref={ref} className="street" />
}
