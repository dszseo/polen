// Tipos de polen, umbrales y lectura de la previsión de Copernicus (CAMS) que sirve Open-Meteo.

export type Nivel = 'nulo' | 'bajo' | 'moderado' | 'alto'

export interface TipoPolen {
  id: string
  nombre: string
  // nombre botánico, el que suele traer el informe de alergia
  tecnico: string
  // cómo suele aparecer en las pruebas de alergia (extractos habituales del prick)
  informe: string
  // foto de la planta (public/plantas/<foto>.webp) y, si el informe nombra especies sueltas, cada una con la suya
  foto?: string
  especies?: { nombre: string; tecnico: string; foto: string }[]
  // variable de Open-Meteo (CAMS) si hay previsión; si no, solo se informa de la temporada
  variable?: string
  // umbrales de granos/m³ (media del día): bajo hasta `moderado`, alto desde `alto`
  moderado: number
  alto: number
  // meses de temporada habitual en el centro peninsular (1 = enero)
  temporada: number[]
  temporadaTexto: string
}

// Umbrales de la Red Palinocam (Comunidad de Madrid), los mismos que cita la REA:
// gramíneas 1-25 bajo, 26-50 moderado, >50 alto; olivo, plátano y cupresáceas 1-50, 51-200, >200.
export const TIPOS: TipoPolen[] = [
  { id: 'gramineas', nombre: 'Gramíneas', foto: 'phleum', especies: [{ nombre: 'Ballico', tecnico: 'Lolium perenne', foto: 'lolium' }, { nombre: 'Grama', tecnico: 'Cynodon dactylon', foto: 'cynodon' }, { nombre: 'Centeno', tecnico: 'Secale cereale', foto: 'secale' }, { nombre: 'Fleo', tecnico: 'Phleum pratense', foto: 'phleum' }], tecnico: 'Poaceae', informe: 'gramíneas, Phleum pratense, Lolium perenne (ballico), Cynodon dactylon (grama), Secale cereale (centeno)', variable: 'grass_pollen', moderado: 26, alto: 51, temporada: [4, 5, 6, 7], temporadaTexto: 'abril a julio, sobre todo mayo y junio' },
  { id: 'olivo', nombre: 'Olivo', foto: 'olivo', tecnico: 'Olea europaea', informe: 'olivo, Olea europaea', variable: 'olive_pollen', moderado: 51, alto: 201, temporada: [5, 6], temporadaTexto: 'mayo y junio' },
  { id: 'arizonica', nombre: 'Arizónica (cupresáceas)', foto: 'arizonica', tecnico: 'Cupressus arizonica (Cupressaceae)', informe: 'arizónica, Cupressus arizonica, cupresáceas', moderado: 51, alto: 201, temporada: [1, 2, 3], temporadaTexto: 'enero a marzo' },
  { id: 'platano', nombre: 'Plátano de sombra', foto: 'platano', tecnico: 'Platanus × hispanica', informe: 'plátano de sombra, Platanus hispanica, Platanus acerifolia', moderado: 51, alto: 201, temporada: [3, 4], temporadaTexto: 'marzo y abril' },
  // Parietaria y Salsola: Palinocam las mide (ortigas y parietarias; quenopodiáceas/amarantáceas) pero CAMS no da previsión.
  // Temporada según Madrid Salud: urticáceas, máximo en primavera y principio del verano; quenopodiáceas, en verano y principio del otoño.
  { id: 'parietaria', nombre: 'Parietaria (ortigas y parietarias)', foto: 'parietaria', tecnico: 'Parietaria judaica (Urticaceae)', informe: 'Parietaria, Parietaria judaica, Parietaria officinalis', moderado: 51, alto: 201, temporada: [3, 4, 5, 6, 7], temporadaTexto: 'primavera y principio del verano' },
  { id: 'salsola', nombre: 'Salsola (quenopodiáceas)', foto: 'salsola', tecnico: 'Salsola kali (Amaranthaceae)', informe: 'Salsola, Salsola kali, cenizo, quenopodiáceas', moderado: 51, alto: 201, temporada: [7, 8, 9, 10], temporadaTexto: 'verano y principio del otoño' },
  { id: 'abedul', nombre: 'Abedul', tecnico: 'Betula pendula', informe: 'abedul, Betula', variable: 'birch_pollen', moderado: 51, alto: 201, temporada: [3, 4], temporadaTexto: 'marzo y abril' },
  { id: 'artemisa', nombre: 'Artemisa', tecnico: 'Artemisia vulgaris', informe: 'artemisa, Artemisia vulgaris', variable: 'mugwort_pollen', moderado: 51, alto: 201, temporada: [8, 9], temporadaTexto: 'agosto y septiembre' },
]

export const tipo = (id: string) => TIPOS.find((t) => t.id === id)

export function nivel(t: TipoPolen, granos: number): Nivel {
  if (!(granos >= 0.5)) return 'nulo'
  if (granos >= t.alto) return 'alto'
  if (granos >= t.moderado) return 'moderado'
  return 'bajo'
}

export const ORDEN: Nivel[] = ['nulo', 'bajo', 'moderado', 'alto']
export const peor = (a: Nivel, b: Nivel): Nivel => (ORDEN.indexOf(a) >= ORDEN.indexOf(b) ? a : b)

export interface Dia {
  fecha: string // AAAA-MM-DD
  media: number
  pico: number
  horaPico: number // 0-23
  horasAltas: number[] // horas con concentración de nivel moderado o más
  horas: number // horas con dato
}

export interface Prevision {
  lat: number
  lon: number
  bajada: number // Date.now() de la consulta
  porTipo: Record<string, Dia[]>
}

interface RespuestaOM {
  hourly?: Record<string, (number | null)[]> & { time: string[] }
}

export function resumirDias(t: TipoPolen, tiempos: string[], valores: (number | null)[]): Dia[] {
  const dias = new Map<string, { suma: number; n: number; pico: number; horaPico: number; altas: number[] }>()
  tiempos.forEach((ts, i) => {
    const v = valores[i]
    if (v === null || v === undefined || Number.isNaN(v)) return
    const fecha = ts.slice(0, 10)
    const hora = Number(ts.slice(11, 13))
    const d = dias.get(fecha) ?? { suma: 0, n: 0, pico: -1, horaPico: 0, altas: [] }
    d.suma += v
    d.n += 1
    if (v > d.pico) { d.pico = v; d.horaPico = hora }
    if (v >= t.moderado) d.altas.push(hora)
    dias.set(fecha, d)
  })
  return [...dias.entries()]
    .filter(([, d]) => d.n >= 12) // días casi completos; el último de la previsión puede venir cortado
    .map(([fecha, d]) => ({ fecha, media: d.suma / d.n, pico: Math.max(0, d.pico), horaPico: d.horaPico, horasAltas: d.altas, horas: d.n }))
}

export async function bajarPrevision(lat: number, lon: number, ids: string[]): Promise<Prevision> {
  const tipos = ids.map(tipo).filter((t): t is TipoPolen => !!t?.variable)
  const porTipo: Record<string, Dia[]> = {}
  if (!tipos.length) return { lat, lon, bajada: Date.now(), porTipo }
  const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality')
  url.searchParams.set('latitude', lat.toFixed(4))
  url.searchParams.set('longitude', lon.toFixed(4))
  url.searchParams.set('hourly', tipos.map((t) => t.variable).join(','))
  url.searchParams.set('forecast_days', '4')
  url.searchParams.set('timezone', 'Europe/Madrid')
  const r = await fetch(url, { referrerPolicy: 'no-referrer' })
  if (!r.ok) throw new Error(`El servicio de polen respondió ${r.status}`)
  const j = (await r.json()) as RespuestaOM
  const h = j.hourly
  if (!h?.time) throw new Error('Respuesta sin datos')
  for (const t of tipos) porTipo[t.id] = resumirDias(t, h.time, h[t.variable!] ?? [])
  return { lat, lon, bajada: Date.now(), porTipo }
}

export function enTemporada(t: TipoPolen, fecha = new Date()) {
  return t.temporada.includes(fecha.getMonth() + 1)
}

// Franjas de horas seguidas: [9,10,11,15] → «9 a 12 h y 15 a 16 h»
export function franjas(horas: number[]): string {
  if (!horas.length) return ''
  if (new Set(horas).size >= 23) return 'todo el día'
  const s = [...horas].sort((a, b) => a - b)
  const tramos: [number, number][] = []
  for (const h of s) {
    const u = tramos[tramos.length - 1]
    if (u && h === u[1] + 1) u[1] = h
    else tramos.push([h, h])
  }
  const txt = tramos.map(([a, b]) => `${a} a ${b + 1} h`)
  return txt.length > 1 ? `${txt.slice(0, -1).join(', ')} y ${txt[txt.length - 1]}` : txt[0]
}

// Fotos de Wikimedia Commons con licencia libre (autor y licencia, como piden).
export const CREDITOS = [
  { foto: 'olivo', autor: 'Vvlasenko', licencia: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Air_Olive_1.JPG' },
  { foto: 'arizonica', autor: 'Cricket Raspet (iNaturalist)', licencia: 'CC BY 4.0', url: 'https://commons.wikimedia.org/wiki/File:Hesperocyparis_arizonica_-_Cricket_Raspet_01.jpg' },
  { foto: 'platano', autor: 'Bogdan', licencia: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Platanus_x_hispanica_leaves_fruit_bgiu.jpg' },
  { foto: 'parietaria', autor: 'Krzysztof Ziarnek, Kenraiz', licencia: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Parietaria_judaica_kz01.jpg' },
  { foto: 'salsola', autor: 'Krzysztof Ziarnek, Kenraiz', licencia: 'CC BY-SA 4.0', url: 'https://commons.wikimedia.org/wiki/File:Salsola_kali_subsp._kali_kz04.jpg' },
  { foto: 'lolium', autor: 'Rasbak', licencia: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Lolium_perenne_Engels_raaigras_doorschietend.jpg' },
  { foto: 'cynodon', autor: 'Bidgee', licencia: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Cynodon_dactylon_2.jpg' },
  { foto: 'secale', autor: 'LSDSL', licencia: 'CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Ear_of_rye.jpg' },
  { foto: 'phleum', autor: 'Blokenearexeter', licencia: 'CC0', url: 'https://commons.wikimedia.org/wiki/File:Timothy_grass.jpg' },
]

export const rutaFoto = (f: string) => `${import.meta.env.BASE_URL}plantas/${f}.webp`
