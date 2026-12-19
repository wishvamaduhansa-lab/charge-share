// Shrinks a phone photo to at most 1280 px and re-saves it as a JPEG, so uploads are fast and small.
export async function compress(file, max = 1280, quality = 0.8) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read this photo'))), 'image/jpeg', quality))
}
