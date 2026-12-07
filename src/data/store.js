// Saves chargers added by hosts in this browser. Phase 4 will replace this with a real database.
const KEY = 'chargeshare-lk:my-chargers'
export function loadMine() {
  try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
}
export function saveMine(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* storage unavailable */ }
}
