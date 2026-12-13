import { etiquetaDeBarra, type Barra } from './api'
import { COLOR_OTROS, seriesDe, type Desglose, type Serie } from './series'

function valoresDe(barra: Barra, desglose: Desglose, series: Serie[]): number[] {
  if (desglose === 'TOTAL') return [barra.total]
  const partes = desglose === 'AREA' ? barra.porArea : barra.porTipo
  const conNombre = series.filter((s) => s.color !== COLOR_OTROS)
  const valores = conNombre.map((s) => partes[s.nombre] ?? 0)
  if (conNombre.length < series.length) {
    valores.push(barra.total - valores.reduce((suma, v) => suma + v, 0))
  }
  return valores
}

const ALTO = 160
const ANCHO_MINIMO = 28

/**
 * DRA-87: barras apiladas en SVG, sin librería de gráficos. Cada barra lleva su cifra encima y su
 * detalle al pasar el cursor; debajo va la leyenda de las series.
 */
export default function GraficoDeBarras({
  barras,
  agrupacion,
  desglose,
  titulo,
}: {
  barras: Barra[]
  agrupacion: 'SEMANA' | 'MES'
  desglose: Desglose
  titulo: string
}) {
  const series = seriesDe(barras, desglose)
  const maximo = Math.max(1, ...barras.map((b) => b.total))
  const ancho = Math.max(ANCHO_MINIMO * barras.length, 280)
  const paso = ancho / Math.max(1, barras.length)
  const grosor = Math.min(36, paso * 0.7)

  return (
    <figure className="m-0">
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label={titulo}
          viewBox={`0 0 ${ancho} ${ALTO + 40}`}
          className="h-auto w-full min-w-[280px]"
          style={{ maxHeight: 260 }}
        >
          <line x1={0} x2={ancho} y1={ALTO} y2={ALTO} stroke="#e5e1d8" />
          {barras.map((b, i) => {
            const valores = valoresDe(b, desglose, series)
            const x = i * paso + (paso - grosor) / 2
            let y = ALTO
            const etiqueta = etiquetaDeBarra(b.inicio, agrupacion)
            return (
              <g key={b.inicio} data-testid="barra">
                <title>
                  {`${agrupacion === 'MES' ? 'Mes de' : 'Semana del'} ${etiqueta}: ${b.total}`}
                </title>
                {valores.map((v, j) => {
                  const alto = (v / maximo) * (ALTO - 20)
                  y -= alto
                  return v > 0 ? (
                    <rect
                      key={series[j].nombre}
                      x={x}
                      y={y}
                      width={grosor}
                      height={alto}
                      fill={series[j].color}
                      rx={2}
                    />
                  ) : null
                })}
                {b.total > 0 && (
                  <text
                    x={x + grosor / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize={11}
                    fill="#1f2a22"
                  >
                    {b.total}
                  </text>
                )}
                <text
                  x={x + grosor / 2}
                  y={ALTO + 16}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#68736a"
                >
                  {etiqueta}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      {desglose !== 'TOTAL' && series.length > 0 && (
        <figcaption>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {series.map((s) => (
              <li key={s.nombre} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{ background: s.color }}
                />
                {s.nombre}
              </li>
            ))}
          </ul>
        </figcaption>
      )}
    </figure>
  )
}
