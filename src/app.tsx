import { useEffect, useState } from 'preact/hooks'
import { leer, guardar, guardarPrevision, leerPrevisionGuardada, type Config, type Zona } from './lib/config'
import { TIPOS, tipo, nivel, peor, bajarPrevision, enTemporada, franjas, type Prevision, type Nivel, type Dia } from './lib/polen'
import { MEDIDAS, CONSEJO_LLUVIA } from './lib/medidas'

type Pestana = 'hoy' | 'hacer' | 'ajustes'

const TEXTO: Record<Nivel, string> = { nulo: 'Nada', bajo: 'Bajo', moderado: 'Moderado', alto: 'Alto' }
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const VIGENCIA = 3 * 3600 * 1000 // se vuelve a pedir la previsión pasadas 3 horas

function nombreDia(fecha: string, hoy: string) {
  if (fecha === hoy) return 'Hoy'
  const d = new Date(fecha + 'T12:00:00')
  const manana = new Date(hoy + 'T12:00:00')
  manana.setDate(manana.getDate() + 1)
  if (d.toDateString() === manana.toDateString()) return 'Mañana'
  return DIAS[d.getDay()][0].toUpperCase() + DIAS[d.getDay()].slice(1)
}

function hoyISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function App() {
  const [cfg, setCfg] = useState<Config>(leer)
  const [pest, setPest] = useState<Pestana>(cfg.zonas.length ? 'hoy' : 'ajustes')
  const [prev, setPrev] = useState<Prevision | null>(() => leerPrevisionGuardada<Prevision>())
  const [aqui, setAqui] = useState<Zona | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const zona: Zona | undefined = aqui ?? cfg.zonas[cfg.zonaActiva]

  const cambiar = (c: Config) => {
    guardar(c)
    setCfg(c)
  }

  async function pedir(z: Zona, forzar = false) {
    const vale = prev && Math.abs(prev.lat - z.lat) < 1e-4 && Math.abs(prev.lon - z.lon) < 1e-4 && Date.now() - prev.bajada < VIGENCIA
    if (vale && !forzar) return
    setCargando(true)
    setError('')
    try {
      const p = await bajarPrevision(z.lat, z.lon, cfg.polenes)
      setPrev(p)
      guardarPrevision(p)
    } catch {
      setError('No se ha podido consultar el polen. Revisa la conexión y vuelve a intentarlo.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    if (zona) pedir(zona)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zona?.lat, zona?.lon, cfg.polenes.join(',')])

  // al volver a la app después de un rato, refresca
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && zona && pedir(zona)
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  })

  function usarUbicacion() {
    if (!navigator.geolocation) return setError('Este móvil no deja usar la ubicación.')
    setCargando(true)
    navigator.geolocation.getCurrentPosition(
      (p) => setAqui({ nombre: 'Donde estoy', lat: p.coords.latitude, lon: p.coords.longitude }),
      () => {
        setCargando(false)
        setError('No se ha podido saber dónde estás. Mira que la ubicación esté activada.')
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    )
  }

  const datosZona = zona && prev && Math.abs(prev.lat - zona.lat) < 1e-4 && Math.abs(prev.lon - zona.lon) < 1e-4 ? prev : null
  const hoy = hoyISO()
  const nivelHoy = (id: string): Nivel => {
    const t = tipo(id)
    const d = datosZona?.porTipo[id]?.find((x) => x.fecha === hoy)
    return t && d ? nivel(t, d.media) : 'nulo'
  }
  const peorHoy = cfg.polenes.reduce<Nivel>((a, id) => peor(a, nivelHoy(id)), 'nulo')

  return (
    <div class="app">
      <header>
        <h1>Mi polen</h1>
        {cfg.zonas.length > 0 && (
          <div class="zonas">
            {cfg.zonas.map((z, i) => (
              <button class={!aqui && i === cfg.zonaActiva ? 'chip activo' : 'chip'} onClick={() => { setAqui(null); cambiar({ ...cfg, zonaActiva: i }) }}>
                {z.nombre}
              </button>
            ))}
            <button class={aqui ? 'chip activo' : 'chip'} onClick={usarUbicacion} title="Usar dónde estoy ahora">📍 Aquí</button>
          </div>
        )}
      </header>

      <main>
        {error && <p class="error">{error}</p>}
        {pest === 'hoy' && (
          <Hoy cfg={cfg} zona={zona} datos={datosZona} hoy={hoy} cargando={cargando} peorHoy={peorHoy} recargar={() => zona && pedir(zona, true)} irHacer={() => setPest('hacer')} irAjustes={() => setPest('ajustes')} />
        )}
        {pest === 'hacer' && <Hacer cfg={cfg} peorHoy={peorHoy} />}
        {pest === 'ajustes' && <Ajustes cfg={cfg} cambiar={cambiar} />}
      </main>

      <nav>
        <button class={pest === 'hoy' ? 'activo' : ''} onClick={() => setPest('hoy')}>🌾<span>Hoy</span></button>
        <button class={pest === 'hacer' ? 'activo' : ''} onClick={() => setPest('hacer')}>🩺<span>Qué hacer</span></button>
        <button class={pest === 'ajustes' ? 'activo' : ''} onClick={() => setPest('ajustes')}>⚙️<span>Ajustes</span></button>
      </nav>
    </div>
  )
}

function Hoy(p: { cfg: Config; zona?: Zona; datos: Prevision | null; hoy: string; cargando: boolean; peorHoy: Nivel; recargar: () => void; irHacer: () => void; irAjustes: () => void }) {
  if (!p.zona) {
    return (
      <div class="vacio">
        <p>Añade tus sitios en Ajustes para ver el polen.</p>
        <button class="boton" onClick={p.irAjustes}>Ir a Ajustes</button>
      </div>
    )
  }
  const conPrevision = p.cfg.polenes.map(tipo).filter((t) => t?.variable)
  const sinPrevision = p.cfg.polenes.map(tipo).filter((t) => t && !t.variable)
  const hora = p.datos ? new Date(p.datos.bajada).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : ''

  return (
    <>
      <section class={`resumen n-${p.peorHoy}`}>
        <div class="sitio">{p.zona.nombre}</div>
        <div class="grande">{p.cargando && !p.datos ? 'Mirando…' : p.peorHoy === 'nulo' ? 'Sin polen de lo tuyo' : `Polen ${TEXTO[p.peorHoy].toLowerCase()}`}</div>
        {p.peorHoy !== 'nulo' && p.peorHoy !== 'bajo' && (
          <button class="boton claro" onClick={p.irHacer}>Ver qué hacer</button>
        )}
      </section>

      {conPrevision.map((t) => {
        const dias: Dia[] = p.datos?.porTipo[t!.id] ?? []
        const d0 = dias.find((d) => d.fecha === p.hoy)
        const n = d0 ? nivel(t!, d0.media) : 'nulo'
        return (
          <section class="tarjeta">
            <div class="fila">
              <h2>{t!.nombre}<small class="tecnico">{t!.tecnico}</small></h2>
              <span class={`nivel n-${n}`}>{d0 ? TEXTO[n] : '—'}</span>
            </div>
            {d0 && (
              <p class="detalle">
                Media de hoy: {Math.round(d0.media)} granos/m³
                {d0.horasAltas.length > 0 && <> · {franjas(d0.horasAltas) === 'todo el día' ? 'Así todo el día' : `Más polen de ${franjas(d0.horasAltas)}`}</>}
              </p>
            )}
            {!d0 && !p.cargando && <p class="detalle">Sin datos de hoy.</p>}
            {!enTemporada(t!) && n === 'nulo' && <p class="detalle suave">Fuera de temporada (suele ser de {t!.temporadaTexto}).</p>}
            <div class="dias">
              {dias.filter((d) => d.fecha > p.hoy).map((d) => {
                const nd = nivel(t!, d.media)
                return (
                  <div class={`dia n-${nd}`}>
                    <span>{nombreDia(d.fecha, p.hoy)}</span>
                    <b>{TEXTO[nd]}</b>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      {sinPrevision.length > 0 && (
        <section class="tarjeta">
          <h2>Sin previsión diaria</h2>
          {sinPrevision.map((t) => (
            <p class="detalle">
              <b>{t!.nombre}</b> <i class="tecnico">({t!.tecnico})</i>: {enTemporada(t!) ? <span class="aviso">en temporada ahora</span> : 'fuera de temporada'} (suele ser de {t!.temporadaTexto}).
            </p>
          ))}
        </section>
      )}

      <p class="pie">
        Previsión de Copernicus (servicio europeo del aire) vía Open-Meteo{hora && <>, consultada a las {hora}</>}.{' '}
        Es una previsión: el polen real puede ser distinto.{' '}
        <button class="enlace" onClick={p.recargar}>Actualizar</button>
      </p>
    </>
  )
}

function Hacer(p: { cfg: Config; peorHoy: Nivel }) {
  const n = p.peorHoy === 'nulo' ? 'bajo' : p.peorHoy
  return (
    <>
      <section class={`tarjeta n-borde-${n}`}>
        <h2>Hoy, con polen {TEXTO[p.peorHoy].toLowerCase()}</h2>
        <ul>
          {MEDIDAS[n].map((m) => <li>{m}</li>)}
        </ul>
        <p class="detalle suave">{CONSEJO_LLUVIA}</p>
      </section>

      <section class="tarjeta">
        <h2>Si tienes síntomas: tu pauta</h2>
        {p.cfg.pauta ? (
          <>
            <div class="pauta">{p.cfg.pauta}</div>
            {p.cfg.pautaOrigen && <p class="detalle suave">De: {p.cfg.pautaOrigen}</p>}
          </>
        ) : (
          <p class="detalle">Aún no hay pauta guardada. Se escribe en Ajustes, copiando lo que puso el médico.</p>
        )}
        <p class="aviso-medico">
          Esto solo recuerda lo que te mandó el médico. Si tienes dudas, si empeoras o si te cuesta respirar, díselo a un adulto y llamad al pediatra o al 112.
        </p>
      </section>
    </>
  )
}

function Ajustes(p: { cfg: Config; cambiar: (c: Config) => void }) {
  const { cfg, cambiar } = p
  const [busca, setBusca] = useState('')
  const [resultados, setResultados] = useState<(Zona & { zona: string })[]>([])
  const [msg, setMsg] = useState('')

  async function buscar(e: Event) {
    e.preventDefault()
    if (busca.trim().length < 2) return
    setMsg('Buscando…')
    try {
      const u = new URL('https://geocoding-api.open-meteo.com/v1/search')
      u.searchParams.set('name', busca.trim())
      u.searchParams.set('count', '8')
      u.searchParams.set('language', 'es')
      const r = await fetch(u, { referrerPolicy: 'no-referrer' })
      const j = await r.json()
      const lista = (j.results ?? []).map((x: { name: string; latitude: number; longitude: number; admin1?: string; admin2?: string; country?: string }) => ({
        nombre: x.name,
        lat: x.latitude,
        lon: x.longitude,
        zona: [x.admin2, x.admin1, x.country].filter(Boolean).join(', '),
      }))
      setResultados(lista)
      setMsg(lista.length ? '' : 'No sale ningún sitio con ese nombre.')
    } catch {
      setMsg('No se ha podido buscar. Revisa la conexión.')
    }
  }

  const togglePolen = (id: string) =>
    cambiar({ ...cfg, polenes: cfg.polenes.includes(id) ? cfg.polenes.filter((x) => x !== id) : [...cfg.polenes, id] })

  return (
    <>
      <section class="tarjeta">
        <h2>Mis sitios</h2>
        {cfg.zonas.length === 0 && <p class="detalle">Añade los sitios donde sueles estar.</p>}
        <ul class="lista">
          {cfg.zonas.map((z, i) => (
            <li>
              <span>{z.nombre}</span>
              <span>
                <button class="mini" disabled={i === 0} onClick={() => { const zs = [...cfg.zonas]; [zs[i - 1], zs[i]] = [zs[i], zs[i - 1]]; cambiar({ ...cfg, zonas: zs, zonaActiva: 0 }) }} aria-label="Subir">↑</button>
                <button class="mini" onClick={() => cambiar({ ...cfg, zonas: cfg.zonas.filter((_, j) => j !== i), zonaActiva: 0 })} aria-label="Quitar">✕</button>
              </span>
            </li>
          ))}
        </ul>
        <form onSubmit={buscar} class="buscar">
          <input value={busca} onInput={(e) => setBusca((e.target as HTMLInputElement).value)} placeholder="Añadir sitio (pueblo o ciudad)" />
          <button class="boton">Buscar</button>
        </form>
        {msg && <p class="detalle">{msg}</p>}
        <ul class="lista">
          {resultados.map((r) => (
            <li>
              <span>{r.nombre}<small>{r.zona}</small></span>
              <button class="mini" onClick={() => { cambiar({ ...cfg, zonas: [...cfg.zonas, { nombre: r.nombre, lat: r.lat, lon: r.lon }] }); setResultados([]); setBusca('') }}>Añadir</button>
            </li>
          ))}
        </ul>
        <p class="detalle suave">Si viajas, también puedes tocar «📍 Aquí» arriba sin guardar el sitio. La previsión cubre Europa.</p>
      </section>

      <section class="tarjeta">
        <h2>Mis alergias</h2>
        {TIPOS.map((t) => (
          <label class="check">
            <input type="checkbox" checked={cfg.polenes.includes(t.id)} onChange={() => togglePolen(t.id)} />
            <span>
              {t.nombre} <i class="tecnico">({t.tecnico})</i>
              <small>En el informe: {t.informe}</small>
              {!t.variable && <small>sin previsión diaria: solo temporada</small>}
            </span>
          </label>
        ))}
      </section>

      <section class="tarjeta">
        <h2>Pauta del médico</h2>
        <p class="detalle suave">Cópiala tal cual del informe.</p>
        <textarea rows={8} value={cfg.pauta} onInput={(e) => cambiar({ ...cfg, pauta: (e.target as HTMLTextAreaElement).value })} />
        <input value={cfg.pautaOrigen} placeholder="De dónde es (p. ej. Alergología, diciembre de 2026)" onInput={(e) => cambiar({ ...cfg, pautaOrigen: (e.target as HTMLInputElement).value })} />
      </section>

      <p class="pie">Todo esto se guarda solo en este móvil.</p>
    </>
  )
}
