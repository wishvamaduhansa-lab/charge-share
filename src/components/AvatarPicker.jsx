import { useRef, useState } from 'react'
import { checkFace } from '../lib/face.js'
import { useBackClose } from '../lib/back.js'

const MESSAGES = {
  none: 'We could not find a face in that photo. Please use a clear selfie or a photo of your face in good light.',
  many: 'We found more than one person. Please use a photo of just you.',
  small: 'Your face is too small or too far away. Please move closer, or crop the photo.',
}

export default function AvatarPicker({ current, name, onSave, onClose }) {
  useBackClose(true, onClose)
  const [state, setState] = useState('idle') // idle | checking | preview | saving
  const [err, setErr] = useState('')
  const [pick, setPick] = useState(null) // { blob, url }
  const selfie = useRef(null), gallery = useRef(null)

  const choose = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setErr(''); setState('checking')
    try {
      const r = await checkFace(file)
      if (r.status !== 'ok') { setErr(MESSAGES[r.status]); setState('idle'); return }
      setPick({ blob: r.blob, url: URL.createObjectURL(r.blob) }); setState('preview')
    } catch {
      setErr('Could not check that photo. Please try a JPG or PNG, or check your internet connection.'); setState('idle')
    }
  }
  const save = async () => {
    setState('saving')
    const e = await onSave(pick.blob)
    if (e) { setErr(e); setState('preview') } else onClose()
  }

  return (
    <div className="sheetbg" onClick={state === 'saving' ? undefined : onClose}>
      <div className="sheet" role="dialog" aria-label="Profile photo" onClick={(e) => e.stopPropagation()}>
        <div className="title">Profile photo</div>
        <div className="muted">Use a clear selfie or a photo of your face. Hosts and drivers you book with can see it. The face check happens on your phone, and nothing is uploaded until you tap Use this photo.</div>

        <div className="pickpreview">
          {state === 'preview' || state === 'saving'
            ? <img className="av" style={{ width: 160, height: 160 }} src={pick.url} alt="Your new profile photo" />
            : current ? <img className="av" style={{ width: 160, height: 160 }} src={current} alt="Your current profile photo" /> : <span className="av ini" style={{ width: 160, height: 160, fontSize: 64 }}>{(name || '?').slice(0, 1).toUpperCase()}</span>}
        </div>

        {state === 'checking' && <div className="notice" role="status">Checking your photo...</div>}
        {err && <div className="err" role="alert">{err}</div>}

        {(state === 'idle' || state === 'checking') && (
          <>
            <input ref={selfie} type="file" accept="image/*" capture="user" hidden onChange={choose} data-testid="selfie-input" />
            <input ref={gallery} type="file" accept="image/*" hidden onChange={choose} data-testid="gallery-input" />
            <button className="btn" disabled={state === 'checking'} onClick={() => selfie.current.click()}>Take a selfie</button>
            <button className="ghost full" disabled={state === 'checking'} onClick={() => gallery.current.click()}>Choose a photo</button>
            <button className="link" onClick={onClose}>Cancel</button>
          </>
        )}
        {(state === 'preview' || state === 'saving') && (
          <>
            <button className="btn" disabled={state === 'saving'} onClick={save}>{state === 'saving' ? 'Saving...' : 'Use this photo'}</button>
            <button className="ghost full" disabled={state === 'saving'} onClick={() => { setPick(null); setErr(''); setState('idle') }}>Choose another</button>
          </>
        )}
      </div>
    </div>
  )
}
