import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export default function MapView({ chargers, selectedId, onSelect, onMapClick, locateSignal, onLocateError, route }) {
  const el = useRef(null), map = useRef(null), layer = useRef(null), me = useRef(null), routeLayer = useRef(null), clickRef = useRef(onMapClick)

  clickRef.current = onMapClick // always the latest handler

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: false }).setView([7.8731, 80.7718], 8)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap contributors',
    }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    routeLayer.current = L.layerGroup().addTo(map.current)
    map.current.on('click', () => clickRef.current && clickRef.current()) // tap on empty map
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    layer.current.clearLayers()
    chargers.forEach((c) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="pin ${c.kind} ${c.id === selectedId ? 'sel' : ''}"><svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>${c.price}</div>`,
        iconSize: [64, 28], iconAnchor: [32, 14],
      })
      L.marker([c.lat, c.lng], { icon }).on('click', () => onSelect(c.id)).addTo(layer.current)
    })
  }, [chargers, selectedId, onSelect])

  useEffect(() => {
    routeLayer.current.clearLayers()
    if (!route || route.length < 2) return
    const line = L.polyline(route, { color: '#0A5C4B', weight: 6, opacity: 0.9 }).addTo(routeLayer.current)
    L.circleMarker(route[0], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(routeLayer.current)
    L.circleMarker(route[route.length - 1], { radius: 9, color: '#fff', weight: 3, fillColor: '#B42318', fillOpacity: 1 }).addTo(routeLayer.current)
    map.current.fitBounds(line.getBounds(), { paddingTopLeft: [30, 130], paddingBottomRight: [30, 340] })
  }, [route])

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
