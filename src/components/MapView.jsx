import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export default function MapView({ chargers, selectedId, onSelect, locateSignal, onLocateError }) {
  const el = useRef(null), map = useRef(null), layer = useRef(null), me = useRef(null)

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: false }).setView([7.8731, 80.7718], 8)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap contributors',
    }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    layer.current.clearLayers()
    chargers.forEach((c) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="pin ${c.kind} ${c.id === selectedId ? 'sel' : ''}">Rs ${c.price}</div>`,
        iconSize: [64, 28], iconAnchor: [32, 14],
      })
      L.marker([c.lat, c.lng], { icon }).on('click', () => onSelect(c.id)).addTo(layer.current)
    })
  }, [chargers, selectedId, onSelect])

  useEffect(() => {
    const c = chargers.find((x) => x.id === selectedId)
    if (c) map.current.panTo([c.lat, c.lng])
  }, [selectedId]) // eslint-disable-line

  useEffect(() => {
    if (!locateSignal) return
    if (!navigator.geolocation) return onLocateError('Location is not supported on this device.')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = [pos.coords.latitude, pos.coords.longitude]
        if (me.current) me.current.remove()
        me.current = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(map.current)
        map.current.flyTo(ll, 13)
      },
      () => onLocateError('Could not get your location. Please allow location access.')
    )
  }, [locateSignal]) // eslint-disable-line

  return <div ref={el} className="map" />
}
