// Remembers the browser's "install app" offer so the Profile screen can show an Install button.
let deferred = null
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e })
window.addEventListener('appinstalled', () => { deferred = null })
export const canInstall = () => !!deferred
export async function promptInstall() {
  if (!deferred) return false
  deferred.prompt()
  const { outcome } = await deferred.userChoice
  deferred = null
  return outcome === 'accepted'
}
