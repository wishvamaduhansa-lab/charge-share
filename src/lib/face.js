// Checks on the phone, before anything is uploaded, that a photo shows one clear face, then crops around it.
let loading = null
function load() {
  if (!loading) {
    loading = (async () => {
      const faceapi = await import('@vladmandic/face-api') // loaded only when someone picks a photo
      const ok = await faceapi.tf.setBackend('webgl').catch(() => false)
      if (!ok) await faceapi.tf.setBackend('cpu')
      await faceapi.tf.ready()
      await faceapi.nets.tinyFaceDetector.loadFromUri('/models')
      return faceapi
    })().catch((e) => { loading = null; throw e })
  }
  return loading
}

async function toCanvas(file, max = 1024) {
  const bmp = await createImageBitmap(file) // also applies the phone's rotation
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return c
}

// Returns { status: 'ok', blob } or { status: 'none' | 'many' | 'small' }
export async function checkFace(file) {
  const faceapi = await load()
  const canvas = await toCanvas(file)
  const found = await faceapi.detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }))
  const big = found.filter((f) => f.box.width >= canvas.width * 0.08) // tiny faces far in the background do not count
  if (big.length === 0) return { status: found.length ? 'small' : 'none' }
  if (big.length > 1) return { status: 'many' }
  const { x, y, width, height } = big[0].box
  if (Math.max(width, height) < Math.min(canvas.width, canvas.height) * 0.14) return { status: 'small' }

  // square crop around the face, with room for hair and shoulders
  const side = Math.min(Math.max(width, height) * 2.4, canvas.width, canvas.height)
  const sx = Math.min(Math.max(x + width / 2 - side / 2, 0), canvas.width - side)
  const sy = Math.min(Math.max(y + height / 2 - side / 2, 0), canvas.height - side)
  const out = document.createElement('canvas')
  out.width = out.height = Math.round(Math.min(512, side))
  out.getContext('2d').drawImage(canvas, sx, sy, side, side, 0, 0, out.width, out.height)
  const blob = await new Promise((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error('Could not read this photo'))), 'image/jpeg', 0.85))
  return { status: 'ok', blob }
}
