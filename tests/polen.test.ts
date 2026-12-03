import { describe, it, expect } from 'vitest'
import { tipo, nivel, resumirDias, franjas } from '../src/lib/polen'
import { aEnlace, deEnlace, VACIA } from '../src/lib/config'

describe('niveles (umbrales Palinocam)', () => {
  const g = tipo('gramineas')!
  const o = tipo('olivo')!
  it('gramíneas: 1-25 bajo, 26-50 moderado, >50 alto', () => {
    expect(nivel(g, 0)).toBe('nulo')
    expect(nivel(g, 1)).toBe('bajo')
    expect(nivel(g, 25)).toBe('bajo')
    expect(nivel(g, 26)).toBe('moderado')
    expect(nivel(g, 50)).toBe('moderado')
    expect(nivel(g, 51)).toBe('alto')
  })
  it('olivo: 1-50 bajo, 51-200 moderado, >200 alto', () => {
    expect(nivel(o, 50)).toBe('bajo')
    expect(nivel(o, 51)).toBe('moderado')
    expect(nivel(o, 200)).toBe('moderado')
    expect(nivel(o, 201)).toBe('alto')
  })
  it('un dato raro no da nivel', () => {
    expect(nivel(g, NaN)).toBe('nulo')
  })
})

describe('resumen por días', () => {
  const g = tipo('gramineas')!
  const tiempos = Array.from({ length: 30 }, (_, i) => `2027-05-${i < 24 ? '10' : '11'}T${String(i % 24).padStart(2, '0')}:00`)
  const valores = tiempos.map((_, i) => (i >= 12 && i <= 15 ? 80 : 10))
  const dias = resumirDias(g, tiempos, valores)
  it('media, pico y horas altas del día', () => {
    expect(dias).toHaveLength(1) // el 11 solo trae 6 horas: se descarta
    expect(dias[0].fecha).toBe('2027-05-10')
    expect(dias[0].media).toBeCloseTo((4 * 80 + 20 * 10) / 24)
    expect(dias[0].pico).toBe(80)
    expect(dias[0].horaPico).toBe(12)
    expect(dias[0].horasAltas).toEqual([12, 13, 14, 15])
  })
  it('franjas de horas', () => {
    expect(franjas([12, 13, 14, 15])).toBe('12 a 16 h')
    expect(franjas([9, 10, 17])).toBe('9 a 11 h y 17 a 18 h')
    expect(franjas(Array.from({ length: 24 }, (_, i) => i))).toBe('todo el día')
  })
})

describe('enlace de configuración', () => {
  it('ida y vuelta con tildes', () => {
    const c = { ...VACIA, zonas: [{ nombre: 'Almuñécar', lat: 36.73, lon: -3.69 }], pauta: 'Si pican los ojos: colirio' }
    expect(deEnlace(aEnlace(c))).toEqual({ ...c, zonaActiva: 0 })
  })
  it('basura → null', () => {
    expect(deEnlace('%%%')).toBeNull()
  })
})
