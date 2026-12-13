import { solicitar } from '../api/cliente'

/** DRA-87 (E10): lo que devuelve GET /api/indicadores. Los tiempos van en segundos. */
export interface Periodo {
  desde: string
  hasta: string
  anteriorDesde: string
  anteriorHasta: string
}

export interface Cifra {
  actual: number
  anterior: number
}

export interface Resumen {
  emitidos: Cifra
  anulados: Cifra
  reemitidos: Cifra
  pendientesDeRevision: number
  observadosPorCorregir: number
}

export interface Tramo {
  mediana: number | null
  p90: number | null
  cantidad: number
}

export interface Tiempos {
  registroARevision: Tramo
  revisionAFirma: Tramo
  total: Tramo
  observadoACorregido: Tramo
}

export interface EnEspera {
  codigo: string
  area: string
  tipo: string
  esperaDesde: string
}

export interface Calidad {
  nombre: string
  registrados: number
  observados: number
  rechazados: number
  anulados: number
  reemitidos: number
}

export interface Barra {
  inicio: string
  total: number
  porArea: Record<string, number>
  porTipo: Record<string, number>
}

export interface Indicadores {
  periodo: Periodo
  resumen: Resumen
  tiempos: Tiempos
  tiemposPorArea: { area: string; tiempos: Tiempos }[]
  enEspera: EnEspera[]
  calidadPorArea: Calidad[]
  calidadPorTipo: Calidad[]
  volumen: Volumen
  verificaciones: Verificaciones
}

export interface Volumen {
  agrupacion: 'SEMANA' | 'MES'
  barras: Barra[]
}

/** DRA-88: los resultados de una verificación del portal, en el orden en que se muestran. */
export const RESULTADOS = [
  { clave: 'VALIDO', titulo: 'Válido' },
  { clave: 'ANULADO', titulo: 'Anulado' },
  { clave: 'VENCIDO', titulo: 'Vencido' },
  { clave: 'NO_VALIDO', titulo: 'No válido' },
  { clave: 'NO_DISPONIBLE', titulo: 'No se pudo verificar' },
] as const

export type Resultado = (typeof RESULTADOS)[number]['clave']

/** DRA-88: las verificaciones del portal público en el periodo. */
export interface Verificaciones {
  total: Cifra
  porQr: number
  porCodigo: number
  porResultado: Record<Resultado, number>
  porTipo: { nombre: string; cantidad: number }[]
  volumen: Volumen
}

export interface Opcion {
  id: number
  nombre: string
}

export interface Filtros {
  areas: Opcion[]
  tipos: Opcion[]
}

export interface Consulta {
  desde: string
  hasta: string
  area: string
  tipo: string
}

export function obtenerIndicadores(c: Consulta): Promise<Indicadores> {
  const parametros = new URLSearchParams({ desde: c.desde, hasta: c.hasta })
  if (c.area) parametros.set('area', c.area)
  if (c.tipo) parametros.set('tipo', c.tipo)
  return solicitar<Indicadores>(`/api/indicadores?${parametros}`)
}

export const obtenerFiltros = () => solicitar<Filtros>('/api/indicadores/filtros')

/** Debajo de esta cantidad, la mediana y el 90 % se aclaran como poco representativos. */
export const POCOS_DOCUMENTOS = 5

/** "2 d 4 h", "5 h 20 min" o "45 min": un tiempo en segundos, en palabras cortas. */
export function duracion(segundos: number | null): string {
  if (segundos === null) return '—'
  const minutos = Math.round(segundos / 60)
  const dias = Math.floor(minutos / 1440)
  const horas = Math.floor((minutos % 1440) / 60)
  const resto = minutos % 60
  if (dias > 0) return horas > 0 ? `${dias} d ${horas} h` : `${dias} d`
  if (horas > 0) return resto > 0 ? `${horas} h ${resto} min` : `${horas} h`
  return `${resto} min`
}

/** El porcentaje de una parte, con un decimal si hace falta ("12,5 %"). */
export function porcentaje(parte: number, total: number): string {
  if (total === 0) return '—'
  const valor = Math.round((parte * 1000) / total) / 10
  return `${valor.toLocaleString('es-PE')} %`
}

/** Hoy en Lima, como AAAA-MM-DD. */
export function hoyEnLima(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(ahora)
}

const sumarDias = (fecha: string, dias: number) => {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export type ClavePeriodo = '7' | '30' | 'MES' | 'MES_ANTERIOR' | 'ANIO' | 'LIBRE'

export const PERIODOS: { clave: ClavePeriodo; titulo: string }[] = [
  { clave: '7', titulo: 'Últimos 7 días' },
  { clave: '30', titulo: 'Últimos 30 días' },
  { clave: 'MES', titulo: 'Este mes' },
  { clave: 'MES_ANTERIOR', titulo: 'Mes anterior' },
  { clave: 'ANIO', titulo: 'Este año' },
  { clave: 'LIBRE', titulo: 'Otro rango' },
]

/** Las fechas de un periodo predefinido, contadas desde hoy en Lima. */
export function fechasDe(clave: ClavePeriodo, hoy: string): { desde: string; hasta: string } {
  const [anio, mes] = hoy.split('-')
  switch (clave) {
    case '7':
      return { desde: sumarDias(hoy, -6), hasta: hoy }
    case 'MES':
      return { desde: `${anio}-${mes}-01`, hasta: hoy }
    case 'MES_ANTERIOR': {
      const fin = sumarDias(`${anio}-${mes}-01`, -1)
      return { desde: `${fin.slice(0, 7)}-01`, hasta: fin }
    }
    case 'ANIO':
      return { desde: `${anio}-01-01`, hasta: hoy }
    default:
      return { desde: sumarDias(hoy, -29), hasta: hoy }
  }
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']

/** "3 mar" (semana) o "mar 2025" (mes): la etiqueta de una barra. */
export function etiquetaDeBarra(inicio: string, agrupacion: 'SEMANA' | 'MES'): string {
  const [anio, mes, dia] = inicio.split('-').map(Number)
  return agrupacion === 'MES' ? `${MESES[mes - 1]} ${anio}` : `${dia} ${MESES[mes - 1]}`
}

/** "12/03/2025": una fecha AAAA-MM-DD en el formato de la plataforma. */
export const fecha = (aaaammdd: string) => aaaammdd.split('-').reverse().join('/')

/** Días enteros entre un instante y ahora. */
export function diasDesde(instante: string, ahora: Date = new Date()): number {
  return Math.max(0, Math.floor((ahora.getTime() - new Date(instante).getTime()) / 86_400_000))
}
