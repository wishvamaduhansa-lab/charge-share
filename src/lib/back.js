import { useEffect, useRef } from 'react'

// Makes the phone's Back button work inside the app.
// Every screen layer that opens on top of another (a sheet, the charger details, a tab, the map) adds one history entry.
// Back then closes the top layer instead of leaving the app.
const stack = []        // open layers, last one is on top
let depth = 0           // history entries we have added for layers
let ignore = 0          // popstate events caused by our own history.go(), not by the person
let scheduled = false
let counter = 0
let guard = null        // "press back again to exit" (installed Android app only)

function pushSentinel() { history.pushState({ root: true }, ''); guard.armed = true }
function armGuardIfIdle() {
  if (guard && !guard.armed && stack.length === 0 && Date.now() >= guard.windowUntil) pushSentinel()
}

// After layers are closed by the app itself, remove their history entries so Back does not hit a "ghost" screen.
function reconcile() {
  if (scheduled) return
  scheduled = true
  setTimeout(() => {
    scheduled = false
    const extra = depth - stack.length
    if (extra > 0) {
      ignore++
      const mine = ignore
      depth -= extra
      history.go(-extra)
      setTimeout(() => { if (ignore === mine) ignore = 0 }, 600) // safety, in case no event arrives
    }
    armGuardIfIdle()
  }, 0)
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignore > 0) { ignore--; return }
    const top = stack[stack.length - 1]
    if (top) { stack.pop(); depth = Math.max(0, depth - 1); top.close(); return }
    if (guard && guard.armed) { // Back pressed on the main screen: warn first, exit on the second press
      guard.armed = false
      guard.windowUntil = Date.now() + 2500
      guard.onExit()
      guard.timer = setTimeout(armGuardIfIdle, 2600)
    }
  })
}

// While `open` is true, Back calls `close` (and the layer's history entry is cleaned up automatically).
export function useBackClose(open, close) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => {
    if (!open) return undefined
    const entry = { id: ++counter, close: () => ref.current && ref.current() }
    stack.push(entry); depth++
    history.pushState({ layer: entry.id }, '')
    return () => { const i = stack.indexOf(entry); if (i !== -1) stack.splice(i, 1); reconcile() }
  }, [open])
}

// Installed Android app only: the first Back on the main screen shows a message, the second exits.
export function enableRootGuard(onExit) {
  if (guard) { guard.onExit = onExit; return () => {} }
  guard = { onExit, armed: false, windowUntil: 0, timer: null }
  pushSentinel()
  return () => { clearTimeout(guard && guard.timer); guard = null }
}
