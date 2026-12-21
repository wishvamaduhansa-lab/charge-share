import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './lib/install.js'
import { unlockSound } from './lib/chime.js'
import './styles.css'

window.addEventListener('pointerdown', unlockSound, { once: true })
window.addEventListener('keydown', unlockSound, { once: true })

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
