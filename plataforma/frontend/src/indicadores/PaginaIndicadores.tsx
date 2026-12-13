import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ErrorApi } from '../api/cliente'
import { CAMPO } from '../comun/estilos'
import {
  diasDesde,
  duracion,
  fecha,
  fechasDe,
  hoyEnLima,
  obtenerFiltros,
  obtenerIndicadores,
  PERIODOS,
  POCOS_DOCUMENTOS,
  porcentaje,
  RESULTADOS,
  type Calidad,
  type Cifra,
  type ClavePeriodo,
  type Filtros,
  type Indicadores,
  type Tiempos,
  type Tramo,
  type Verificaciones,
} from './api'
import GraficoDeBarras from './GraficoDeBarras'
import type { Desglose } from './series'

const TARJETA = 'rounded-xl border border-line bg-card p-4 shadow-sm'
const CELDA = 'px-3 py-2'

function Bloque({
  titulo,
  ayuda,
  children,
}: {
  titulo: string
  ayuda?: string
  children: ReactNode
}) {
  return (
    <section className="mt-6" aria-label={titulo}>
      <h2 className="text-lg font-semibold text-institutional">{titulo}</h2>
      {ayuda && <p className="mt-1 text-sm text-muted">{ayuda}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

/** La variación frente al periodo anterior, como dato: sin colores de bien o mal. */
function variacion(c: Cifra): string {
  const diferencia = c.actual - c.anterior
  const signo = diferencia > 0 ? '+' : ''
  return `Periodo anterior: ${c.anterior} (${diferencia === 0 ? 'igual' : `${signo}${diferencia}`})`
}

function TarjetaDeCifra({ titulo, valor, nota }: { titulo: string; valor: number; nota: string }) {
  return (
    <div className={TARJETA}>
      <p className="text-sm text-muted">{titulo}</p>
      <p className="mt-1 text-3xl font-semibold text-ink">{valor}</p>
      <p className="mt-1 text-xs text-muted">{nota}</p>
    </div>
  )
}

const TRAMOS: { clave: keyof Tiempos; titulo: string; ayuda: string }[] = [
  {
    clave: 'registroARevision',
    titulo: 'Registro → revisión',
    ayuda: 'Desde que el área lo registra hasta que el Director lo abre por primera vez.',
  },
  {
    clave: 'revisionAFirma',
    titulo: 'Revisión → firma',
    ayuda: 'Desde la primera revisión hasta la firma. Incluye la corrección, si fue observado.',
  },
  {
    clave: 'total',
    titulo: 'Total, del registro a la firma',
    ayuda: 'Lo que esperó el solicitante por su documento.',
  },
  {
    clave: 'observadoACorregido',
    titulo: 'Observado → corregido',
    ayuda: 'Lo que tardó el área en corregir y reenviar un documento observado.',
  },
]

const documentos = (n: number) => (n === 1 ? '1 documento' : `${n} documentos`)

function TarjetaDeTramo({ titulo, ayuda, tramo }: { titulo: string; ayuda: string; tramo: Tramo }) {
  return (
    <div className={TARJETA}>
      <p className="text-sm font-medium text-ink">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{duracion(tramo.mediana)}</p>
      <p className="text-sm text-muted">
        Mediana · 90 %: <span className="text-ink">{duracion(tramo.p90)}</span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {tramo.cantidad === 0 ? 'Sin documentos en el periodo' : `De ${documentos(tramo.cantidad)}`}
      </p>
      {tramo.cantidad > 0 && tramo.cantidad < POCOS_DOCUMENTOS && (
        <p className="mt-1 text-xs text-amber">Pocos documentos: tómelo solo como referencia.</p>
      )}
      <p className="mt-2 text-xs text-muted">{ayuda}</p>
    </div>
  )
}

function TablaDeCalidad({ filas, columna }: { filas: Calidad[]; columna: string }) {
  if (filas.length === 0)
    return <p className="text-sm text-muted">No se registraron documentos en el periodo.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-card">
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-pale text-muted">
          <tr>
            <th className={CELDA}>{columna}</th>
            <th className={CELDA}>Registrados</th>
            <th className={CELDA}>Observados</th>
            <th className={CELDA}>Rechazados</th>
            <th className={CELDA}>Anulados</th>
            <th className={CELDA}>Reemitidos</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.nombre} className="border-t border-line">
              <td className={`${CELDA} font-medium`}>{f.nombre}</td>
              <td className={CELDA}>{f.registrados}</td>
              {[f.observados, f.rechazados, f.anulados, f.reemitidos].map((n, i) => (
                <td key={i} className={CELDA}>
                  {porcentaje(n, f.registrados)} <span className="text-muted">({n})</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * DRA-88: las verificaciones del portal público. Las "No válido" no tienen documento, así que con
 * un filtro de área o de tipo no se cuentan.
 */
function BloqueDeVerificaciones({ v, filtrado }: { v: Verificaciones; filtrado: boolean }) {
  const total = v.total.actual
  return (
    <Bloque
      titulo="Verificaciones públicas"
      ayuda="Cuántas veces se verificaron documentos en el portal público, con el QR o con el código, y con qué resultado. Se cuentan desde que se activó este registro (diciembre de 2026)."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaDeCifra
          titulo="Verificaciones en el periodo"
          valor={total}
          nota={variacion(v.total)}
        />
        <TarjetaDeCifra
          titulo="Con el código QR"
          valor={v.porQr}
          nota={`${porcentaje(v.porQr, total)} del total`}
        />
        <TarjetaDeCifra
          titulo="Con el código de verificación"
          valor={v.porCodigo}
          nota={`${porcentaje(v.porCodigo, total)} del total`}
        />
        <TarjetaDeCifra
          titulo="No válido"
          valor={v.porResultado.NO_VALIDO}
          nota={
            filtrado
              ? 'No se cuentan con un filtro de área o de tipo: no tienen documento.'
              : 'Pueden ser documentos falsos o códigos mal escritos.'
          }
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div>
          <h3 className="font-medium">Por resultado</h3>
          <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-card">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-pale text-muted">
                <tr>
                  <th className={CELDA}>Resultado</th>
                  <th className={CELDA}>Verificaciones</th>
                </tr>
              </thead>
              <tbody>
                {RESULTADOS.map((r) => (
                  <tr key={r.clave} className="border-t border-line">
                    <td className={`${CELDA} font-medium`}>{r.titulo}</td>
                    <td className={CELDA}>
                      {v.porResultado[r.clave]}{' '}
                      <span className="text-muted">
                        ({porcentaje(v.porResultado[r.clave], total)})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h3 className="font-medium">Tipos de documento más verificados</h3>
          {v.porTipo.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No se verificó ningún documento de la plataforma en el periodo.
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-pale text-muted">
                  <tr>
                    <th className={CELDA}>Tipo de documento</th>
                    <th className={CELDA}>Verificaciones</th>
                  </tr>
                </thead>
                <tbody>
                  {v.porTipo.map((t) => (
                    <tr key={t.nombre} className="border-t border-line">
                      <td className={`${CELDA} font-medium`}>{t.nombre}</td>
                      <td className={CELDA}>{t.cantidad}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className={`${TARJETA} mt-5`}>
        <GraficoDeBarras
          barras={v.volumen.barras}
          agrupacion={v.volumen.agrupacion}
          desglose="TOTAL"
          titulo="Verificaciones en el periodo"
        />
      </div>
    </Bloque>
  )
}

function Selector<T extends string>({
  etiqueta,
  opciones,
  valor,
  onCambiar,
}: {
  etiqueta: string
  opciones: { valor: T; titulo: string }[]
  valor: T
  onCambiar: (v: T) => void
}) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex rounded-lg border border-line">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          onClick={() => onCambiar(o.valor)}
          className={`px-3 py-1 text-sm first:rounded-l-lg last:rounded-r-lg ${
            o.valor === valor ? 'bg-institutional text-white' : 'bg-card text-ink'
          }`}
        >
          {o.titulo}
        </button>
      ))}
    </div>
  )
}

/**
 * DRA-87 (E10): indicadores de gestión y tiempos, para el Director y el Administrador. Solo
 * muestra los datos: no hay metas ni colores de bien o mal. DRA-88 agrega las verificaciones del
 * portal público.
 */
export default function PaginaIndicadores({ conRevision = false }: { conRevision?: boolean }) {
  const hoy = hoyEnLima()
  const [clave, setClave] = useState<ClavePeriodo>('30')
  const [libre, setLibre] = useState(() => fechasDe('30', hoy))
  const [area, setArea] = useState('')
  const [tipo, setTipo] = useState('')
  const [filtros, setFiltros] = useState<Filtros>({ areas: [], tipos: [] })
  const [datos, setDatos] = useState<Indicadores | null>(null)
  const [error, setError] = useState('')
  // La consulta que ya respondió: si no es la actual, se está cargando.
  const [respondida, setRespondida] = useState('')
  const [calidadPor, setCalidadPor] = useState<'AREA' | 'TIPO'>('AREA')
  const [desglose, setDesglose] = useState<Desglose>('TOTAL')
  const ultima = useRef(0)

  const { desde, hasta } = clave === 'LIBRE' ? libre : fechasDe(clave, hoy)
  const actual = [desde, hasta, area, tipo].join('|')
  const cargando = respondida !== actual

  useEffect(() => {
    obtenerFiltros()
      .then(setFiltros)
      .catch(() => setFiltros({ areas: [], tipos: [] }))
  }, [])

  useEffect(() => {
    if (!desde || !hasta) return
    const numero = ++ultima.current
    obtenerIndicadores({ desde, hasta, area, tipo })
      .then((d) => {
        if (numero !== ultima.current) return
        setDatos(d)
        setError('')
      })
      .catch((e: unknown) => {
        if (numero !== ultima.current) return
        setError(
          e instanceof ErrorApi
            ? (Object.values(e.campos)[0] ?? e.message)
            : 'No se pudieron cargar los indicadores.',
        )
      })
      .finally(() => {
        if (numero === ultima.current) setRespondida(actual)
      })
  }, [desde, hasta, area, tipo, actual])

  return (
    <section className="mx-auto w-full max-w-6xl p-6">
      <p className="text-muted">
        Cifras de los documentos de la plataforma, sin datos personales. Use los filtros para ver un
        periodo, un área o un tipo de documento.
      </p>

      <form
        className={`${TARJETA} mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4`}
        onSubmit={(e) => e.preventDefault()}
        aria-label="Filtros"
      >
        <label className="text-sm font-medium">
          Periodo
          <select
            className={CAMPO}
            value={clave}
            onChange={(e) => setClave(e.target.value as ClavePeriodo)}
          >
            {PERIODOS.map((p) => (
              <option key={p.clave} value={p.clave}>
                {p.titulo}
              </option>
            ))}
          </select>
        </label>
        {clave === 'LIBRE' && (
          <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
            <label className="text-sm font-medium">
              Desde
              <input
                type="date"
                className={CAMPO}
                value={libre.desde}
                max={hoy}
                onChange={(e) => setLibre((l) => ({ ...l, desde: e.target.value }))}
              />
            </label>
            <label className="text-sm font-medium">
              Hasta
              <input
                type="date"
                className={CAMPO}
                value={libre.hasta}
                max={hoy}
                onChange={(e) => setLibre((l) => ({ ...l, hasta: e.target.value }))}
              />
            </label>
          </div>
        )}
        <label className="text-sm font-medium">
          Área
          <select className={CAMPO} value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">Todas</option>
            {filtros.areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Tipo de documento
          <select className={CAMPO} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos</option>
            {filtros.tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </label>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-orange-pale p-3 text-orange">
          {error}
        </p>
      )}
      {cargando && !datos && !error && <p className="mt-4 text-muted">Cargando indicadores…</p>}

      {datos && (
        <div aria-busy={cargando}>
          <p className="mt-4 text-sm text-muted">
            Del {fecha(datos.periodo.desde)} al {fecha(datos.periodo.hasta)}, comparado con el
            periodo anterior: del {fecha(datos.periodo.anteriorDesde)} al{' '}
            {fecha(datos.periodo.anteriorHasta)}.
          </p>

          <Bloque titulo="Resumen">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <TarjetaDeCifra
                titulo="Documentos emitidos"
                valor={datos.resumen.emitidos.actual}
                nota={variacion(datos.resumen.emitidos)}
              />
              <TarjetaDeCifra
                titulo="Pendientes de revisión"
                valor={datos.resumen.pendientesDeRevision}
                nota="Ahora, sin importar el periodo"
              />
              <TarjetaDeCifra
                titulo="Observados por corregir"
                valor={datos.resumen.observadosPorCorregir}
                nota="Ahora, sin importar el periodo"
              />
              <TarjetaDeCifra
                titulo="Anulados"
                valor={datos.resumen.anulados.actual}
                nota={variacion(datos.resumen.anulados)}
              />
              <TarjetaDeCifra
                titulo="Reemitidos"
                valor={datos.resumen.reemitidos.actual}
                nota={variacion(datos.resumen.reemitidos)}
              />
            </div>
          </Bloque>

          <Bloque
            titulo="Tiempos"
            ayuda="Cuánto demora un documento en cada paso. La mediana: la mitad de los documentos tardó menos que eso. El 90 %: casi todos tardaron menos que eso."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TRAMOS.map((t) => (
                <TarjetaDeTramo
                  key={t.clave}
                  titulo={t.titulo}
                  ayuda={t.ayuda}
                  tramo={datos.tiempos[t.clave]}
                />
              ))}
            </div>

            <h3 className="mt-5 font-medium">Por área (mediana)</h3>
            {datos.tiemposPorArea.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No hay documentos firmados en el periodo.</p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-pale text-muted">
                    <tr>
                      <th className={CELDA}>Área</th>
                      <th className={CELDA}>Firmados</th>
                      {TRAMOS.map((t) => (
                        <th key={t.clave} className={CELDA}>
                          {t.titulo}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {datos.tiemposPorArea.map((f) => (
                      <tr key={f.area} className="border-t border-line">
                        <td className={`${CELDA} font-medium`}>{f.area}</td>
                        <td className={CELDA}>{f.tiempos.total.cantidad}</td>
                        {TRAMOS.map((t) => (
                          <td key={t.clave} className={CELDA}>
                            {duracion(f.tiempos[t.clave].mediana)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="mt-5 font-medium">Documentos que más esperan revisión</h3>
            {datos.enEspera.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No hay documentos pendientes de revisión.</p>
            ) : (
              <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-pale text-muted">
                    <tr>
                      <th className={CELDA}>Código</th>
                      <th className={CELDA}>Área</th>
                      <th className={CELDA}>Tipo</th>
                      <th className={CELDA}>Esperando</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.enEspera.map((d) => {
                      const dias = diasDesde(d.esperaDesde)
                      return (
                        <tr key={d.codigo} className="border-t border-line">
                          <td className={`${CELDA} font-mono`}>
                            {conRevision ? (
                              <a
                                className="text-institutional underline"
                                href={`#/por-revisar/${d.codigo}`}
                              >
                                {d.codigo}
                              </a>
                            ) : (
                              d.codigo
                            )}
                          </td>
                          <td className={CELDA}>{d.area}</td>
                          <td className={CELDA}>{d.tipo}</td>
                          <td className={CELDA}>
                            {dias === 0 ? 'Menos de 1 día' : dias === 1 ? '1 día' : `${dias} días`}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Bloque>

          <Bloque
            titulo="Calidad"
            ayuda="De los documentos registrados en el periodo, cuántos se observaron, rechazaron, anularon o reemitieron."
          >
            <Selector
              etiqueta="Calidad por"
              opciones={[
                { valor: 'AREA', titulo: 'Por área' },
                { valor: 'TIPO', titulo: 'Por tipo de documento' },
              ]}
              valor={calidadPor}
              onCambiar={setCalidadPor}
            />
            <div className="mt-3">
              <TablaDeCalidad
                filas={calidadPor === 'AREA' ? datos.calidadPorArea : datos.calidadPorTipo}
                columna={calidadPor === 'AREA' ? 'Área' : 'Tipo de documento'}
              />
            </div>
          </Bloque>

          <Bloque
            titulo="Volumen"
            ayuda={`Documentos emitidos por ${datos.volumen.agrupacion === 'MES' ? 'mes' : 'semana (de lunes a domingo)'}.`}
          >
            <Selector
              etiqueta="Ver"
              opciones={[
                { valor: 'TOTAL', titulo: 'Total' },
                { valor: 'AREA', titulo: 'Por área' },
                { valor: 'TIPO', titulo: 'Por tipo' },
              ]}
              valor={desglose}
              onCambiar={setDesglose}
            />
            <div className={`${TARJETA} mt-3`}>
              <GraficoDeBarras
                barras={datos.volumen.barras}
                agrupacion={datos.volumen.agrupacion}
                desglose={desglose}
                titulo="Documentos emitidos en el periodo"
              />
            </div>
          </Bloque>

          <BloqueDeVerificaciones v={datos.verificaciones} filtrado={area !== '' || tipo !== ''} />
        </div>
      )}
    </section>
  )
}
