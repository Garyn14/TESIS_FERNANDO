import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MENU, opcionesPermitidas } from '../estructura/menu'
import {
  duracion,
  etiquetaDeBarra,
  fechasDe,
  hoyEnLima,
  porcentaje,
  type Indicadores,
  type Tramo,
} from './api'
import { seriesDe } from './series'
import PaginaIndicadores from './PaginaIndicadores'

afterEach(() => vi.restoreAllMocks())

const tramo = (mediana: number | null, p90: number | null, cantidad: number): Tramo => ({
  mediana,
  p90,
  cantidad,
})

const HORA = 3600
const DIA = 24 * HORA

const INDICADORES: Indicadores = {
  periodo: {
    desde: '2026-11-13',
    hasta: '2026-12-12',
    anteriorDesde: '2026-10-14',
    anteriorHasta: '2026-11-12',
  },
  resumen: {
    emitidos: { actual: 42, anterior: 30 },
    anulados: { actual: 2, anterior: 2 },
    reemitidos: { actual: 1, anterior: 3 },
    pendientesDeRevision: 7,
    observadosPorCorregir: 3,
  },
  tiempos: {
    registroARevision: tramo(2 * DIA + 4 * HORA, 5 * DIA, 42),
    revisionAFirma: tramo(5 * HORA + 20 * 60, DIA, 42),
    total: tramo(3 * DIA, 6 * DIA, 42),
    observadoACorregido: tramo(45 * 60, 2 * HORA, 3),
  },
  tiemposPorArea: [
    {
      area: 'Área de Capacitación',
      tiempos: {
        registroARevision: tramo(DIA, DIA, 10),
        revisionAFirma: tramo(HORA, HORA, 10),
        total: tramo(DIA + HORA, 2 * DIA, 10),
        observadoACorregido: tramo(null, null, 0),
      },
    },
  ],
  enEspera: [
    {
      codigo: 'DRA-2026-F8R2MA',
      area: 'Área de Administración',
      tipo: 'Certificado de Trabajo',
      esperaDesde: '2026-12-01T14:00:00Z',
    },
  ],
  calidadPorArea: [
    {
      nombre: 'Área de Administración',
      registrados: 8,
      observados: 1,
      rechazados: 0,
      anulados: 0,
      reemitidos: 0,
    },
  ],
  calidadPorTipo: [
    {
      nombre: 'Certificado de Trabajo',
      registrados: 8,
      observados: 1,
      rechazados: 0,
      anulados: 0,
      reemitidos: 0,
    },
  ],
  volumen: {
    agrupacion: 'SEMANA',
    barras: [
      {
        inicio: '2026-11-09',
        total: 3,
        porArea: { 'Área de Capacitación': 2, 'Área de Administración': 1 },
        porTipo: { 'Certificado de Trabajo': 3 },
      },
      { inicio: '2026-11-16', total: 0, porArea: {}, porTipo: {} },
    ],
  },
  verificaciones: {
    total: { actual: 20, anterior: 12 },
    porQr: 15,
    porCodigo: 5,
    porResultado: { VALIDO: 14, ANULADO: 1, VENCIDO: 1, NO_VALIDO: 3, NO_DISPONIBLE: 1 },
    porTipo: [
      { nombre: 'Certificado de Trabajo', cantidad: 12 },
      { nombre: 'Constancia de Capacitación', cantidad: 5 },
    ],
    volumen: {
      agrupacion: 'SEMANA',
      barras: [
        { inicio: '2026-11-09', total: 8, porArea: {}, porTipo: {} },
        { inicio: '2026-11-16', total: 12, porArea: {}, porTipo: {} },
      ],
    },
  },
}

const FILTROS = {
  areas: [
    { id: 1, nombre: 'Área de Administración' },
    { id: 2, nombre: 'Área de Capacitación' },
  ],
  tipos: [{ id: 5, nombre: 'Certificado de Trabajo' }],
}

function simularServidor(indicadores: unknown = INDICADORES, estado = 200) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((ruta) =>
    Promise.resolve(
      new Response(JSON.stringify(String(ruta).includes('/filtros') ? FILTROS : indicadores), {
        status: String(ruta).includes('/filtros') ? 200 : estado,
      }),
    ),
  )
}

const consultas = (fetch: ReturnType<typeof simularServidor>) =>
  fetch.mock.calls.map(([r]) => String(r)).filter((r) => !r.includes('/filtros'))

describe('Indicadores (DRA-87)', () => {
  it('están en el menú solo con el permiso INDICADORES_VER', () => {
    expect(MENU.find((o) => o.ruta === 'indicadores')).toMatchObject({
      titulo: 'Indicadores',
      permiso: 'INDICADORES_VER',
    })
    const titulos = (permisos: string[]) => opcionesPermitidas(permisos).map((o) => o.titulo)
    expect(titulos(['CUENTA_PROPIA', 'INDICADORES_VER'])).toContain('Indicadores')
    expect(titulos(['CUENTA_PROPIA', 'DOCUMENTO_BUSCAR'])).not.toContain('Indicadores')
  })

  it('muestra los tiempos en días, horas y minutos', () => {
    expect(duracion(2 * DIA + 4 * HORA)).toBe('2 d 4 h')
    expect(duracion(3 * DIA)).toBe('3 d')
    expect(duracion(5 * HORA + 20 * 60)).toBe('5 h 20 min')
    expect(duracion(2 * HORA)).toBe('2 h')
    expect(duracion(45 * 60)).toBe('45 min')
    expect(duracion(null)).toBe('—')
    expect(porcentaje(1, 8)).toBe('12.5 %')
    expect(porcentaje(0, 0)).toBe('—')
  })

  it('calcula los periodos desde hoy en Lima', () => {
    expect(hoyEnLima(new Date('2026-12-13T03:00:00Z'))).toBe('2026-12-12')
    expect(fechasDe('30', '2026-12-12')).toEqual({ desde: '2026-11-13', hasta: '2026-12-12' })
    expect(fechasDe('7', '2026-12-12')).toEqual({ desde: '2026-12-06', hasta: '2026-12-12' })
    expect(fechasDe('MES', '2026-12-12')).toEqual({ desde: '2026-12-01', hasta: '2026-12-12' })
    expect(fechasDe('MES_ANTERIOR', '2026-03-12')).toEqual({
      desde: '2026-02-01',
      hasta: '2026-02-28',
    })
    expect(fechasDe('ANIO', '2026-12-12')).toEqual({ desde: '2026-01-01', hasta: '2026-12-12' })
    expect(etiquetaDeBarra('2026-11-09', 'SEMANA')).toBe('9 nov')
    expect(etiquetaDeBarra('2026-09-01', 'MES')).toBe('set 2026')
  })

  it('pide los últimos 30 días y muestra el resumen con su variación, sin colores de bien o mal', async () => {
    const fetch = simularServidor()
    render(<PaginaIndicadores />)
    const resumen = await screen.findByRole('region', { name: 'Resumen' })
    expect(consultas(fetch)[0]).toMatch(/^\/api\/indicadores\?desde=\d{4}-\d\d-\d\d&hasta=/)

    expect(within(resumen).getByText('Documentos emitidos').parentElement).toHaveTextContent(
      '42Periodo anterior: 30 (+12)',
    )
    expect(within(resumen).getByText('Anulados').parentElement).toHaveTextContent(
      'Periodo anterior: 2 (igual)',
    )
    expect(within(resumen).getByText('Reemitidos').parentElement).toHaveTextContent(
      'Periodo anterior: 3 (-2)',
    )
    expect(within(resumen).getByText('Pendientes de revisión').parentElement).toHaveTextContent(
      '7Ahora, sin importar el periodo',
    )
    expect(screen.getByText(/Del 13\/11\/2026 al 12\/12\/2026/)).toBeInTheDocument()
  })

  it('muestra la mediana y el 90 % de cada tramo, y avisa cuando hay pocos documentos', async () => {
    simularServidor()
    render(<PaginaIndicadores />)
    const tiempos = await screen.findByRole('region', { name: 'Tiempos' })
    const registro = within(tiempos).getByText('Registro → revisión', {
      selector: 'p',
    }).parentElement!
    expect(registro).toHaveTextContent('2 d 4 h')
    expect(registro).toHaveTextContent('90 %: 5 d')
    expect(registro).toHaveTextContent('De 42 documentos')
    const correccion = within(tiempos).getByText('Observado → corregido', {
      selector: 'p',
    }).parentElement!
    expect(correccion).toHaveTextContent('45 min')
    expect(correccion).toHaveTextContent('Pocos documentos')

    const porArea = within(tiempos).getAllByRole('table')[0]
    expect(within(porArea).getByText('Área de Capacitación').closest('tr')).toHaveTextContent(
      'Área de Capacitación101 d1 h1 d 1 h—',
    )
  })

  it('lista los documentos en espera, con enlace a la revisión solo para el Director', async () => {
    simularServidor()
    const { unmount } = render(<PaginaIndicadores conRevision />)
    expect(await screen.findByRole('link', { name: 'DRA-2026-F8R2MA' })).toHaveAttribute(
      'href',
      '#/por-revisar/DRA-2026-F8R2MA',
    )
    unmount()
    render(<PaginaIndicadores />)
    await screen.findAllByText('DRA-2026-F8R2MA')
    expect(screen.queryByRole('link', { name: 'DRA-2026-F8R2MA' })).not.toBeInTheDocument()
  })

  it('muestra la calidad por área o por tipo, en porcentaje', async () => {
    simularServidor()
    render(<PaginaIndicadores />)
    const calidad = await screen.findByRole('region', { name: 'Calidad' })
    expect(within(calidad).getByRole('row', { name: /Área de Administración/ })).toHaveTextContent(
      '812.5 % (1)0 % (0)',
    )
    fireEvent.click(within(calidad).getByRole('button', { name: 'Por tipo de documento' }))
    expect(within(calidad).getByRole('row', { name: /Certificado de Trabajo/ })).toBeInTheDocument()
  })

  it('dibuja las barras del volumen y su leyenda por área', async () => {
    simularServidor()
    render(<PaginaIndicadores />)
    const volumen = await screen.findByRole('region', { name: 'Volumen' })
    expect(within(volumen).getAllByTestId('barra')).toHaveLength(2)
    expect(
      within(volumen).getByRole('img', { name: 'Documentos emitidos en el periodo' }),
    ).toBeInTheDocument()
    fireEvent.click(within(volumen).getByRole('button', { name: 'Por área' }))
    expect(within(volumen).getByText('Área de Capacitación')).toBeInTheDocument()
    expect(seriesDe(INDICADORES.volumen.barras, 'AREA').map((s) => s.nombre)).toEqual([
      'Área de Capacitación',
      'Área de Administración',
    ])
  })

  it('vuelve a pedir con el área, el tipo y un rango libre', async () => {
    const fetch = simularServidor()
    render(<PaginaIndicadores />)
    await screen.findByRole('region', { name: 'Resumen' })
    await screen.findByRole('option', { name: 'Área de Capacitación' })
    fireEvent.change(screen.getByLabelText('Área'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Tipo de documento'), { target: { value: '5' } })
    fireEvent.change(screen.getByLabelText('Periodo'), { target: { value: 'LIBRE' } })
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-01-01' } })
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-03-31' } })
    await waitFor(() =>
      expect(consultas(fetch).at(-1)).toBe(
        '/api/indicadores?desde=2026-01-01&hasta=2026-03-31&area=2&tipo=5',
      ),
    )
  })

  it('muestra el error del servidor junto a los filtros', async () => {
    simularServidor(
      {
        mensaje: 'Datos inválidos',
        campos: { desde: 'La fecha inicial debe ser anterior o igual a la final.' },
      },
      400,
    )
    render(<PaginaIndicadores />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La fecha inicial debe ser anterior o igual a la final.',
    )
  })
})

describe('Verificaciones públicas en los indicadores (DRA-88)', () => {
  it('muestra el total, los medios, los resultados, los tipos y las barras', async () => {
    simularServidor()
    render(<PaginaIndicadores />)
    const bloque = await screen.findByRole('region', { name: 'Verificaciones públicas' })
    expect(
      within(bloque).getByText('Verificaciones en el periodo', { selector: 'p' }).parentElement,
    ).toHaveTextContent('Verificaciones en el periodo20Periodo anterior: 12 (+8)')
    expect(within(bloque).getByText('Con el código QR').parentElement).toHaveTextContent(
      '1575 % del total',
    )
    expect(
      within(bloque).getByText('Con el código de verificación').parentElement,
    ).toHaveTextContent('525 % del total')
    // Las No válido, aparte.
    const noValido = within(bloque).getAllByText('No válido')[0].parentElement
    expect(noValido).toHaveTextContent('3Pueden ser documentos falsos o códigos mal escritos.')
    const filas = within(bloque)
      .getAllByRole('row')
      .map((f) => f.textContent)
    expect(filas).toContain('Válido14 (70 %)')
    expect(filas).toContain('No se pudo verificar1 (5 %)')
    expect(filas).toContain('Certificado de Trabajo12')
    expect(within(bloque).getAllByTestId('barra')).toHaveLength(2)
    expect(
      within(bloque).getByRole('img', { name: 'Verificaciones en el periodo' }),
    ).toBeInTheDocument()
  })

  it('con un filtro de área avisa que las No válido no se cuentan', async () => {
    simularServidor()
    render(<PaginaIndicadores />)
    await screen.findByRole('option', { name: 'Área de Capacitación' })
    fireEvent.change(screen.getByLabelText('Área'), { target: { value: '2' } })
    const bloque = await screen.findByRole('region', { name: 'Verificaciones públicas' })
    await waitFor(() =>
      expect(within(bloque).getAllByText('No válido')[0].parentElement).toHaveTextContent(
        'No se cuentan con un filtro de área o de tipo',
      ),
    )
  })

  it('sin verificaciones de documentos lo dice en vez de una tabla vacía', async () => {
    simularServidor({
      ...INDICADORES,
      verificaciones: {
        ...INDICADORES.verificaciones,
        porTipo: [],
      },
    })
    render(<PaginaIndicadores />)
    const bloque = await screen.findByRole('region', { name: 'Verificaciones públicas' })
    expect(
      within(bloque).getByText('No se verificó ningún documento de la plataforma en el periodo.'),
    ).toBeInTheDocument()
  })
})
