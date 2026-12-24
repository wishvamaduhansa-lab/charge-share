// A round profile picture, or the first letter of the name when there is no photo.
export default function Avatar({ url, name, size = 40 }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) }
  return url ? <img className="av" style={style} src={url} alt="" /> : <span className="av ini" style={style} aria-hidden="true">{(name || '?').slice(0, 1).toUpperCase()}</span>
}
