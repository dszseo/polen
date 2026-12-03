// Configuración guardada solo en el móvil (localStorage). Se puede cargar con un enlace
// `#config=<base64>`: el fragmento (#…) no se envía a ningún servidor.

export interface Zona {
  nombre: string
  lat: number
  lon: number
}

export interface Config {
  zonas: Zona[]
  zonaActiva: number
  polenes: string[]
  pauta: string // texto libre: lo que mandó el médico
  pautaOrigen: string // p. ej. «Alergología, diciembre de 2026»
}

const CLAVE = 'polen.config'
const CLAVE_PREV = 'polen.prevision'

export const VACIA: Config = { zonas: [], zonaActiva: 0, polenes: ['gramineas', 'olivo'], pauta: '', pautaOrigen: '' }

function valida(c: unknown): Config | null {
  if (!c || typeof c !== 'object') return null
  const o = c as Partial<Config>
  const zonas = Array.isArray(o.zonas)
    ? o.zonas.filter((z): z is Zona => !!z && typeof z.nombre === 'string' && Number.isFinite(z.lat) && Number.isFinite(z.lon)).slice(0, 20)
    : []
  return {
    zonas,
    zonaActiva: Number.isInteger(o.zonaActiva) && o.zonaActiva! >= 0 && o.zonaActiva! < zonas.length ? o.zonaActiva! : 0,
    polenes: Array.isArray(o.polenes) ? o.polenes.filter((p) => typeof p === 'string').slice(0, 20) : VACIA.polenes,
    pauta: typeof o.pauta === 'string' ? o.pauta.slice(0, 4000) : '',
    pautaOrigen: typeof o.pautaOrigen === 'string' ? o.pautaOrigen.slice(0, 200) : '',
  }
}

export function leer(): Config {
  try {
    return valida(JSON.parse(localStorage.getItem(CLAVE) ?? 'null')) ?? { ...VACIA }
  } catch {
    return { ...VACIA }
  }
}

export function guardar(c: Config) {
  localStorage.setItem(CLAVE, JSON.stringify(c))
}

// base64 de UTF-8 (para tildes y ñ)
export function aEnlace(c: Config): string {
  const bytes = new TextEncoder().encode(JSON.stringify(c))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function deEnlace(s: string): Config | null {
  try {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0))
    return valida(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

// Si la página se abre con #config=…, se guarda y se limpia la dirección.
export function cargarDeDireccion(): boolean {
  const m = location.hash.match(/config=([A-Za-z0-9_-]+)/)
  if (!m) return false
  const c = deEnlace(m[1])
  history.replaceState(null, '', location.pathname + location.search)
  if (!c) return false
  guardar(c)
  localStorage.removeItem(CLAVE_PREV)
  return true
}

export function leerPrevisionGuardada<T>(): T | null {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_PREV) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function guardarPrevision(p: unknown) {
  try {
    localStorage.setItem(CLAVE_PREV, JSON.stringify(p))
  } catch {
    /* sin espacio: no pasa nada, se vuelve a pedir */
  }
}
