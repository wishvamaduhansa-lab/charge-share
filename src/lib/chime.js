// A short two-note chime and a buzz, for when an alert arrives while the app is open.
let ctx = null
export function unlockSound() { // browsers only allow sound after the person has tapped something once
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume() } catch { /* no sound available */ }
}
export function chime() {
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]) } catch { /* ignore */ }
  try {
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()
    const t = ctx.currentTime
    ;[[880, 0], [1175, 0.17]].forEach(([f, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.28)
      o.connect(g); g.connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.32)
    })
  } catch { /* ignore */ }
}
