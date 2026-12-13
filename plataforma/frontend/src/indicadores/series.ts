import type { Barra } from './api'

/** Colores de la guía visual para las series; desde la séptima se juntan en "Otros". */
export const COLORES = ['#1b5e20', '#1d5fa8', '#c28119', '#d45b18', '#7c3aed', '#0f766e']
export const COLOR_OTROS = '#9ca3af'
const MAXIMO_DE_SERIES = COLORES.length

export type Desglose = 'TOTAL' | 'AREA' | 'TIPO'

export interface Serie {
  nombre: string
  color: string
}

/** Las series de un desglose: las de más documentos primero, y el resto como "Otros". */
export function seriesDe(barras: Barra[], desglose: Desglose): Serie[] {
  if (desglose === 'TOTAL') return [{ nombre: 'Emitidos', color: COLORES[0] }]
  const totales = new Map<string, number>()
  for (const b of barras) {
    const partes = desglose === 'AREA' ? b.porArea : b.porTipo
    for (const [nombre, n] of Object.entries(partes)) {
      totales.set(nombre, (totales.get(nombre) ?? 0) + n)
    }
  }
  const nombres = [...totales.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([nombre]) => nombre)
  const series = nombres
    .slice(0, MAXIMO_DE_SERIES)
    .map((nombre, i) => ({ nombre, color: COLORES[i] }))
  if (nombres.length > MAXIMO_DE_SERIES) series.push({ nombre: 'Otros', color: COLOR_OTROS })
  return series
}
