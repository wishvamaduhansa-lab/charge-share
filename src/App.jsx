import { useState, useCallback } from 'react'
import MapView from './components/MapView.jsx'
import ChargerCard from './components/ChargerCard.jsx'
import ChargerDetail from './components/ChargerDetail.jsx'
import AddCharger from './components/AddCharger.jsx'
import { chargers as sample, filters } from './data/chargers.js'
import { loadMine, saveMine } from './data/store.js'

export default function App() {
  const [mine, setMine] = useState(loadMine)
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [locate, setLocate] = useState(0)
  const [toast, setToast] = useState('')

  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2500) }, [])
  const all = [...sample, ...mine]
  const visible = all.filter(filters.find((f) => f.id === filter).test)
  const selected = visible.find((c) => c.id === selectedId)
  const detail = all.find((c) => c.id === detailId)

  const update = (list) => { setMine(list); saveMine(list) }
  const add = (c) => { update([...mine, c]); setFilter('all'); setAdding(false); setSelectedId(c.id); say('Charger saved. It is on the map now.') }
  const remove = (id) => { update(mine.filter((c) => c.id !== id)); setDetailId(null); setSelectedId(null); say('Charger removed.') }

  return (
    <div className="app">
      <MapView chargers={visible} selectedId={selectedId} onSelect={setSelectedId} locateSignal={locate} onLocateError={say} />
      <div className="top">
        <div className="search">ChargeShare LK · {visible.length} chargers</div>
        <div className="chips">
          {filters.map((f) => (
            <button key={f.id} className={'chip' + (filter === f.id ? ' on' : '')} onClick={() => { setFilter(f.id); setSelectedId(null) }}>{f.label}</button>
          ))}
        </div>
      </div>
      <button className="locate" onClick={() => setLocate((n) => n + 1)}>My location</button>
      {!selected && <button className="addfab" onClick={() => setAdding(true)}>+ Add my charger</button>}
      {selected && <ChargerCard charger={selected} onDetails={() => setDetailId(selected.id)} />}
      {detail && <ChargerDetail charger={detail} onBack={() => setDetailId(null)} onRequest={() => say('Booking requests are coming in Phase 5.')} onRemove={() => remove(detail.id)} />}
      {adding && <AddCharger onSave={add} onCancel={() => setAdding(false)} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
