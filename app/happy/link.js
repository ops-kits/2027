// Links for friends. The name is hidden in a short code with a check on it, so changing the address breaks it.
// Everything runs in the browser, so this stops people, not an expert who reads the code.
const salt = 'chma-2027',
  enc = new TextEncoder()
const hash = (bytes) => {
  let h = 2166136261
  for (const b of [...enc.encode(salt), ...bytes]) h = Math.imul(h ^ b, 16777619) >>> 0
  return h
}
const mask = (bytes, seed) => bytes.map((b, i) => b ^ (hash([seed, i]) >>> 9))
export function writeCode(name) {
  const n = enc.encode(name),
    h = hash(n),
    seed = h & 255
  return (
    '?c=' +
    btoa(String.fromCharCode(h & 255, (h >>> 8) & 255, (h >>> 16) & 255, h >>> 24, ...mask(n, seed)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
  )
}
export function readCode(search) {
  try {
    const b = Uint8Array.from(atob(new URLSearchParams(search).get('c').replace(/-/g, '+').replace(/_/g, '/')), (c) =>
        c.charCodeAt(0),
      ),
      n = mask(b.slice(4), b[0]),
      h = hash(n)
    if ([0, 8, 16, 24].every((s, i) => ((h >>> s) & 255) === b[i]))
      return new TextDecoder().decode(n).trim().slice(0, 12)
  } catch {}
  return ''
}
// Only the owner can write names: on this computer, or once with ?me=<my-key.txt>, which this browser then remembers.
export async function isMaker(sha, search) {
  if (location.hostname === 'localhost') return true
  try {
    const given = new URLSearchParams(search).get('me'),
      key = given || localStorage.getItem('chma') || ''
    const ok =
      [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(key)))]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('') === sha
    if (ok) localStorage.setItem('chma', key)
    return ok
  } catch {
    return false
  }
}
