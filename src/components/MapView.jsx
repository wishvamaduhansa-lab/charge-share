import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'

const bolt = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>'
const clock = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
const pinIcon = (c, sel) => L.divIcon({ className: '', html: `<div class="pin ${c.kind} ${c.busy ? 'busy' : ''} ${sel ? 'sel' : ''}">${c.busy ? clock : bolt}${c.price}</div>`, iconSize: [64, 28], iconAnchor: [32, 14] })
// Pins that would overlap are grouped into one circle showing how many are inside.
const clusterIcon = (cluster) => L.divIcon({ className: '', html: `<div class="cluster" aria-label="${cluster.getChildCount()} chargers"><span>${cluster.getChildCount()}</span></div>`, iconSize: [46, 46] })

export default function MapView({ chargers, selectedId, onSelect, onMapClick, locateSignal, onLocateError, route, focus, userLoc }) {
  const el = useRef(null), map = useRef(null), group = useRef(null), me = useRef(null), routeLayer = useRef(null)
  const markers = useRef(new Map()), prevSel = useRef(null)
  const selectRef = useRef(onSelect), clickRef = useRef(onMapClick), selRef = useRef(selectedId)
  selectRef.current = onSelect // always the latest handlers, so markers never go stale
  clickRef.current = onMapClick
  selRef.current = selectedId

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: false }).setView([7.8731, 80.7718], 8)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap contributors',
    }).addTo(map.current)
    group.current = L.markerClusterGroup({ maxClusterRadius: 56, showCoverageOnHover: false, spiderfyOnMaxZoom: true, zoomToBoundsOnClick: true, iconCreateFunction: clusterIcon }).addTo(map.current)
    routeLayer.current = L.layerGroup().addTo(map.current)
    map.current.on('click', () => clickRef.current && clickRef.current()) // tap on empty map
    return () => { markers.current.clear(); prevSel.current = null; map.current.remove() }
  }, [])

  // add, update and remove markers without rebuilding all of them
  useEffect(() => {
    const next = new Set(chargers.map((c) => c.id))
    markers.current.forEach((m, id) => { if (!next.has(id)) { group.current.removeLayer(m.marker); markers.current.delete(id) } })
    const fresh = []
    chargers.forEach((c) => {
      const key = `${c.kind}|${c.price}|${c.busy ? 1 : 0}`, cur = markers.current.get(c.id)
      if (cur) {
        if (cur.key !== key) { cur.marker.setIcon(pinIcon(c, c.id === selRef.current)); cur.key = key }
        return
      }
      const marker = L.marker([c.lat, c.lng], { icon: pinIcon(c, c.id === selRef.current) }).on('click', () => selectRef.current(c.id))
      markers.current.set(c.id, { marker, key })
      fresh.push(marker)
    })
    if (fresh.length) group.current.addLayers(fresh)
  }, [chargers])

  // blue dot for the person's own location
  useEffect(() => {
    if (me.current) { me.current.remove(); me.current = null }
    if (userLoc && userLoc.gps) me.current = L.circleMarker([userLoc.lat, userLoc.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(map.current)
  }, [userLoc])

  // open zoomed in on the person and the chargers closest to them
  useEffect(() => {
    if (!focus || !focus.points.length) return
    map.current.invalidateSize()
    if (focus.points.length === 1) map.current.setView(focus.points[0], Math.min(focus.maxZoom, 14), { animate: false })
    else map.current.fitBounds(L.latLngBounds(focus.points), { paddingTopLeft: [40, 130], paddingBottomRight: [40, 90], maxZoom: focus.maxZoom, animate: false })
  }, [focus])

  // highlight the selected pin
  useEffect(() => {
    const paint = (id, sel) => {
      const m = markers.current.get(id), c = chargers.find((x) => x.id === id)
      if (m && c) m.marker.setIcon(pinIcon(c, sel))
    }
    if (prevSel.current !== selectedId) {
      if (prevSel.current) paint(prevSel.current, false)
      if (selectedId) paint(selectedId, true)
      prevSel.current = selectedId
    }
  }, [selectedId, chargers])

  // bring the selected charger into view, opening any group it is hidden in
  useEffect(() => {
    const m = selectedId && markers.current.get(selectedId)
    if (m) group.current.zoomToShowLayer(m.marker, () => map.current.panTo(m.marker.getLatLng()))
  }, [selectedId]) // eslint-disable-line

  useEffect(() => {
    routeLayer.current.clearLayers()
    if (!route || route.length < 2) return
    const line = L.polyline(route, { color: '#0A5C4B', weight: 6, opacity: 0.9 }).addTo(routeLayer.current)
    L.circleMarker(route[0], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).addTo(routeLayer.current)
    L.circleMarker(route[route.length - 1], { radius: 9, color: '#fff', weight: 3, fillColor: '#B42318', fillOpacity: 1 }).addTo(routeLayer.current)
    map.current.fitBounds(line.getBounds(), { paddingTopLeft: [30, 130], paddingBottomRight: [30, 340] })
  }, [route])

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
