// Prueba de punta a punta real de la épica E10 (indicadores): navegador + backend + blockchain, sin
// simulaciones. DRA-87: el Director y el Administrador ven la pantalla "Indicadores" con el resumen,
// los tiempos, la calidad y el volumen de documentos reales (uno firmado con la billetera de
// prueba, uno observado y uno pendiente). Los demás roles no la tienen.
// DRA-88: las verificaciones del portal público se guardan sin datos de quien consulta y se
// cuentan en un bloque más de la pantalla.
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { getAddress } = require('ethers')
const { instalarBilletera } = require('./billetera-de-prueba.cjs')

const [out, PLATAFORMA = 'http://localhost:5173/', ADMIN_TEMPORAL = 'Admin2026!'] = process.argv.slice(2)
const BESU = process.env.BESU_RPC_URL ?? 'http://localhost:8545'
const PORTAL = process.env.E2E_PORTAL ?? 'http://localhost:5174'
const CONTENEDOR_PG = process.env.E2E_CONTENEDOR_PG ?? 'e2e-pg'
const DESPLIEGUE = JSON.parse(fs.readFileSync(process.env.E2E_DESPLIEGUE ?? `${__dirname}/.despliegue.json`, 'utf8'))
const B = DESPLIEGUE.billeteras
const ADMIN_CLAVE = 'AdminPropia26'
const TEMPORAL = 'Demo2026'
const PROPIA = 'Propia2026'
const AREA = 'Área de Administración'
const resultados = []
const paso = async (nombre, fn) => {
  await fn()
  resultados.push('✓ ' + nombre)
  console.log('✓ ' + nombre)
}

;(async () => {
  const b = await chromium.launch()
  const billeteras = new Map()
  const nueva = async () => {
    const c = await b.newContext({ viewport: { width: 1366, height: 900 } })
    const p = await c.newPage()
    billeteras.set(p, await instalarBilletera(c, BESU))
    await p.goto(PLATAFORMA)
    return p
  }
  const campo = (p, etiqueta) => p.getByLabel(etiqueta, { exact: true })
  const ingresar = async (p, u, c) => {
    await campo(p, 'Usuario').fill(u)
    await campo(p, 'Contraseña').fill(c)
    await p.getByRole('button', { name: 'Ingresar' }).click()
  }
  const primerIngreso = async (p, u, temporal, propia) => {
    await ingresar(p, u, temporal)
    await p.getByRole('heading', { name: 'Cambie su contraseña' }).waitFor()
    await campo(p, 'Contraseña temporal').fill(temporal)
    await campo(p, 'Contraseña nueva').fill(propia)
    await campo(p, 'Repita la contraseña nueva').fill(propia)
    await p.getByRole('button', { name: 'Cambiar contraseña' }).last().click()
    await p.getByRole('navigation', { name: 'Menú principal' }).waitFor()
  }
  const menu = (p) => p.getByRole('navigation', { name: 'Menú principal' }).getByRole('link').allTextContents()
  const bloque = (p, titulo) => p.getByRole('region', { name: titulo })
  const psql = (sql) =>
    execFileSync('docker', ['exec', CONTENEDOR_PG, 'psql', '-U', 'plataforma', '-d', 'plataforma', '-At', '-F', '|', '-c', sql])
      .toString()
      .trim()
  /** La cifra grande de una tarjeta de un bloque (por defecto, el resumen). */
  const cifra = async (p, titulo, enBloque = 'Resumen') => {
    const tarjeta = bloque(p, enBloque).locator('div.rounded-xl', { has: p.getByText(titulo, { exact: true }) })
    return (await tarjeta.locator('p').nth(1).textContent()).trim()
  }
  const abrirIndicadores = async (p) => {
    await p.getByRole('navigation', { name: 'Menú principal' }).getByRole('link', { name: 'Indicadores' }).click()
    await bloque(p, 'Resumen').waitFor()
  }

  const admin = await nueva()
  await paso('Preparación: cuentas reales y la billetera del Director habilitada', async () => {
    await primerIngreso(admin, 'admin', ADMIN_TEMPORAL, ADMIN_CLAVE)
    await admin.getByRole('link', { name: 'Usuarios' }).click()
    for (const [u, n, rol, area] of [
      ['pmorales', 'Pedro Morales Ccanto', 'AREA_ENCARGADA', 'ADMINISTRACION'],
      ['cmendoza', 'Ing. Carlos Mendoza Rivera', 'DIRECTOR', null],
      ['ltorres', 'Luz Torres Rojas', 'CONSULTA_INTERNA', null],
    ]) {
      await admin.getByRole('button', { name: 'Nueva cuenta' }).click()
      await campo(admin, 'Nombre de usuario').fill(u)
      await campo(admin, 'Nombre completo').fill(n)
      await campo(admin, 'Rol').selectOption(rol)
      if (area) await campo(admin, 'Área').selectOption(area)
      await campo(admin, 'Contraseña temporal').fill(TEMPORAL)
      await admin.getByRole('button', { name: 'Crear cuenta' }).click()
      await admin.getByRole('status').getByText(`Se creó la cuenta "${u}"`).waitFor()
    }
    await admin.getByRole('link', { name: 'Billetera del director' }).click()
    await admin.getByRole('button', { name: 'Registrar la billetera de cmendoza' }).click()
    const ventana = admin.getByRole('dialog', { name: 'Billetera del director' })
    await campo(ventana, 'Dirección de la billetera').fill(B.director.direccion)
    await ventana.getByRole('button', { name: 'Guardar billetera' }).click()
    const fila = admin.locator('tr', { hasText: 'cmendoza' })
    await fila.getByText(getAddress(B.director.direccion)).waitFor()
    billeteras.get(admin).usar(B.administrador.clave)
    await admin.getByRole('button', { name: 'Otorgar el rol de firmante a cmendoza' }).click()
    const otorgar = admin.getByRole('dialog', { name: 'Otorgar rol de firmante' })
    await otorgar.getByRole('button', { name: 'Conectar billetera y continuar' }).click()
    await otorgar.getByRole('button', { name: 'Confirmar en la billetera' }).click()
    await otorgar.getByText('Rol de firmante otorgado', { exact: false }).waitFor({ timeout: 60_000 })
    await otorgar.getByRole('button', { name: 'Listo' }).click()
    await fila.getByText('✓ Firmante activo').waitFor()
  })

  await paso('DRA-87 · El Administrador tiene "Indicadores" en su menú; sin documentos, todo está en cero', async () => {
    assert.ok((await menu(admin)).includes('Indicadores'))
    await abrirIndicadores(admin)
    assert.equal(await cifra(admin, 'Documentos emitidos'), '0')
    assert.equal(await cifra(admin, 'Pendientes de revisión'), '0')
    await bloque(admin, 'Tiempos').getByText('No hay documentos firmados en el periodo.').waitFor()
    await bloque(admin, 'Calidad').getByText('No se registraron documentos en el periodo.').waitFor()
    await admin.screenshot({ path: `${out}/dra87_01_sin_documentos.png`, fullPage: true })
  })

  // Tres documentos reales del Área de Administración: uno se firmará, otro se observará y el
  // último queda pendiente.
  const pedro = await nueva()
  await primerIngreso(pedro, 'pmorales', TEMPORAL, PROPIA)
  const codigos = []
  const registrar = async (dni, nombres, apellidos, expediente) => {
    await pedro.getByRole('link', { name: 'Nuevo documento' }).click()
    await pedro.getByRole('link', { name: /Certificado de Trabajo/ }).click()
    await pedro.getByRole('heading', { name: 'Certificado de Trabajo' }).waitFor()
    await pedro.getByLabel(/^N\.° de expediente/).fill(expediente)
    await campo(pedro, 'DNI').fill(dni)
    await campo(pedro, 'Nombres').fill(nombres)
    await campo(pedro, 'Apellidos').fill(apellidos)
    await pedro.getByLabel(/^Cargo/).fill('asistente administrativa')
    await campo(pedro, 'Fecha de inicio').fill('02/01/2025')
    await campo(pedro, 'Fecha de fin').fill('30/09/2026')
    await pedro.getByRole('button', { name: 'Continuar a vista previa' }).click()
    await pedro.getByRole('button', { name: 'Enviar a revisión' }).click()
    await pedro.getByRole('dialog', { name: '¿Enviar a revisión?' }).getByRole('button', { name: 'Enviar' }).click()
    const aviso = pedro.getByRole('status')
    await aviso.getByText('Documento enviado a revisión').waitFor()
    const codigo = await aviso.locator('strong').textContent()
    assert.match(codigo, /^DRA-\d{4}-[A-Z0-9]{6}$/)
    codigos.push(codigo)
  }
  await paso('DRA-87 · El Emisor de área registra 3 documentos y no tiene los indicadores', async () => {
    await registrar('45829364', 'Lucía', 'Paredes Quinto', 'EXP-2026-009001')
    await registrar('41236587', 'Mario', 'Huamán Rojas', 'EXP-2026-009002')
    await registrar('47851236', 'Rosa', 'Quispe Lazo', 'EXP-2026-009003')
    assert.ok(!(await menu(pedro)).includes('Indicadores'))
    await pedro.goto(PLATAFORMA + '#/indicadores')
    await pedro.getByText('No tiene permiso para ver esta sección').waitFor()
    assert.equal(await pedro.getByRole('region', { name: 'Resumen' }).count(), 0)
  })

  const carlos = await nueva()
  await paso('Preparación: el Director firma el primero y observa el segundo', async () => {
    await primerIngreso(carlos, 'cmendoza', TEMPORAL, PROPIA)
    billeteras.get(carlos).usar(B.director.clave)
    await carlos.goto(PLATAFORMA + '#/por-revisar/' + codigos[0])
    await carlos.getByRole('heading', { name: 'Revisión – Certificado de Trabajo' }).waitFor()
    await carlos.getByRole('button', { name: 'Firmar' }).click()
    const dialogo = carlos.getByRole('dialog', { name: 'Firmar con su billetera' })
    await dialogo.getByRole('button', { name: 'Confirmar' }).click()
    await dialogo.getByText('Se firmó 1 documento.').waitFor({ timeout: 60_000 })
    await carlos.goto(PLATAFORMA + '#/por-revisar/' + codigos[1])
    await carlos.getByRole('heading', { name: 'Revisión – Certificado de Trabajo' }).waitFor()
    await carlos.getByRole('button', { name: 'Observar' }).click()
    const ventana = carlos.getByRole('dialog', { name: 'Observar documento' })
    await ventana.getByLabel('Motivo').fill('El cargo no coincide con el contrato de trabajo')
    await ventana.getByRole('button', { name: 'Confirmar' }).click()
    await carlos.getByRole('status').getByText('El documento fue observado y volvió al área.').waitFor()
    await carlos.goto(PLATAFORMA + '#/inicio')
  })

  await paso('DRA-87 · El Director ve el resumen: 1 emitido, 1 pendiente y 1 observado', async () => {
    assert.ok((await menu(carlos)).includes('Indicadores'))
    await abrirIndicadores(carlos)
    // La firma se confirma leyendo la blockchain: se espera a que el documento cuente como emitido.
    for (let i = 0; i < 20 && (await cifra(carlos, 'Documentos emitidos')) !== '1'; i++) {
      await carlos.waitForTimeout(3_000)
      await carlos.reload()
      await bloque(carlos, 'Resumen').waitFor()
    }
    assert.equal(await cifra(carlos, 'Documentos emitidos'), '1')
    assert.equal(await cifra(carlos, 'Pendientes de revisión'), '1')
    assert.equal(await cifra(carlos, 'Observados por corregir'), '1')
    assert.equal(await cifra(carlos, 'Anulados'), '0')
    await bloque(carlos, 'Resumen').getByText('Periodo anterior: 0 (+1)').waitFor()
  })

  await paso('DRA-87 · Los tiempos y la lista de espera, sin datos personales', async () => {
    const tiempos = bloque(carlos, 'Tiempos')
    // Un solo documento firmado: cada tramo avisa que son pocos documentos.
    assert.equal(await tiempos.getByText('De 1 documento').count(), 3)
    assert.equal(await tiempos.getByText('Pocos documentos: tómelo solo como referencia.').count(), 3)
    // La tabla por área: el área con 1 firmado.
    const fila = tiempos.locator('table').first().locator('tbody tr', { hasText: AREA })
    assert.equal((await fila.locator('td').nth(1).textContent()).trim(), '1')
    // El pendiente aparece en la lista de espera, con enlace a su revisión para el Director.
    const espera = tiempos.locator('tr', { hasText: codigos[2] })
    assert.equal(await espera.getByRole('link', { name: codigos[2] }).getAttribute('href'), `#/por-revisar/${codigos[2]}`)
    await espera.getByText('Menos de 1 día').waitFor()
    // Ni DNI ni nombres en ninguna parte de la pantalla.
    const texto = await carlos.locator('main').textContent()
    for (const dato of ['45829364', '41236587', '47851236', 'Lucía', 'Mario', 'Rosa', 'Paredes'])
      assert.ok(!texto.includes(dato), `aparece "${dato}" en los indicadores`)
    await carlos.screenshot({ path: `${out}/dra87_02_director_resumen_y_tiempos.png`, fullPage: true })
  })

  await paso('DRA-87 · La calidad por área y por tipo, y el volumen por semana', async () => {
    const calidad = bloque(carlos, 'Calidad')
    const fila = calidad.locator('tbody tr', { hasText: AREA })
    const celdas = (await fila.locator('td').allTextContents()).map((t) => t.trim())
    assert.deepEqual(celdas.slice(1, 3), ['3', '33.3 % (1)'])
    await calidad.getByRole('button', { name: 'Por tipo de documento' }).click()
    await calidad.locator('tbody tr', { hasText: 'Certificado de Trabajo' }).waitFor()
    const volumen = bloque(carlos, 'Volumen')
    const barras = volumen.getByTestId('barra')
    assert.ok((await barras.count()) >= 1)
    await volumen.getByText('Documentos emitidos por semana (de lunes a domingo).').waitFor()
    await volumen.getByRole('button', { name: 'Por área' }).click()
    await volumen.getByText(AREA).first().waitFor()
    await carlos.screenshot({ path: `${out}/dra87_03_director_calidad_y_volumen.png`, fullPage: true })
  })

  await paso('DRA-87 · Los filtros: otra área deja el resumen en cero; "Este año" agrupa por mes', async () => {
    const filtros = carlos.getByRole('form', { name: 'Filtros' })
    const opciones = await filtros.getByLabel('Área').locator('option').allTextContents()
    const otra = opciones.find((o) => o !== AREA && o !== 'Todas')
    await filtros.getByLabel('Área').selectOption({ label: otra })
    await bloque(carlos, 'Calidad').getByText('No se registraron documentos en el periodo.').waitFor()
    assert.equal(await cifra(carlos, 'Documentos emitidos'), '0')
    assert.equal(await cifra(carlos, 'Pendientes de revisión'), '0')
    await filtros.getByLabel('Área').selectOption({ label: 'Todas' })
    await filtros.getByLabel('Periodo').selectOption('ANIO')
    await bloque(carlos, 'Volumen').getByText('Documentos emitidos por mes.').waitFor()
    await carlos.locator('[aria-busy="false"]').waitFor()
    assert.equal(await cifra(carlos, 'Documentos emitidos'), '1')
    await carlos.screenshot({ path: `${out}/dra87_04_filtro_del_anio.png`, fullPage: true })
  })

  await paso('DRA-87 · El Administrador ve las mismas cifras, sin enlace a la revisión', async () => {
    await admin.reload()
    await bloque(admin, 'Resumen').waitFor()
    assert.equal(await cifra(admin, 'Documentos emitidos'), '1')
    const espera = bloque(admin, 'Tiempos').locator('tr', { hasText: codigos[2] })
    await espera.waitFor()
    assert.equal(await espera.getByRole('link').count(), 0)
    await admin.screenshot({ path: `${out}/dra87_05_administrador.png`, fullPage: true })
  })

  await paso('DRA-87 · Mesa de Partes no tiene los indicadores', async () => {
    const luz = await nueva()
    await primerIngreso(luz, 'ltorres', TEMPORAL, PROPIA)
    assert.ok(!(await menu(luz)).includes('Indicadores'))
    await luz.goto(PLATAFORMA + '#/indicadores')
    await luz.getByText('No tiene permiso para ver esta sección').waitFor()
    await luz.screenshot({ path: `${out}/dra87_06_mesa_de_partes_sin_permiso.png` })
  })

  // ------------------------------------------------ DRA-88: verificaciones públicas
  const VERIFICACIONES = 'Verificaciones públicas'
  await paso('DRA-88 · Sin verificaciones, el bloque está en cero', async () => {
    await carlos.goto(PLATAFORMA + '#/inicio')
    await abrirIndicadores(carlos)
    assert.equal(await cifra(carlos, 'Verificaciones en el periodo', VERIFICACIONES), '0')
    await bloque(carlos, VERIFICACIONES).getByText('No se verificó ningún documento de la plataforma en el periodo.').waitFor()
    assert.equal(psql('SELECT count(*) FROM verificacion_publica'), '0')
  })

  await paso('DRA-88 · En el portal: el QR y el código del firmado son válidos; un código inventado, no', async () => {
    const portal = await b.newPage({ viewport: { width: 1280, height: 900 } })
    const token = psql(`SELECT token_qr FROM documento WHERE codigo = '${codigos[0]}'`)
    await portal.goto(`${PORTAL}/verificar/${token}`)
    await portal.getByRole('heading', { name: 'Documento válido', level: 1 }).waitFor()
    for (const [codigo, titulo] of [
      [codigos[0], 'Documento válido'],
      ['DRA-2026-ZZZZZZ', 'Documento no válido'],
    ]) {
      await portal.goto(PORTAL)
      await portal.getByLabel('Código de verificación').fill(codigo)
      await portal.getByRole('button', { name: 'Verificar' }).click()
      await portal.getByRole('region', { name: titulo }).waitFor()
    }
    await portal.close()
  })

  await paso('DRA-88 · Se guardan 3 verificaciones, sin nada de quien consulta; ver el PDF no cuenta', async () => {
    // El QR muestra el PDF del documento: esa descarga no es una verificación más.
    assert.equal(
      psql('SELECT medio, resultado, documento_id IS NOT NULL FROM verificacion_publica ORDER BY id'),
      'QR|VALIDO|t\nCODIGO|VALIDO|t\nCODIGO|NO_VALIDO|f',
    )
    assert.equal(
      psql("SELECT string_agg(column_name, ',' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_name = 'verificacion_publica'"),
      'id,realizada_en,medio,resultado,documento_id',
    )
  })

  await paso('DRA-88 · El Director ve el total, los medios, los resultados y los tipos', async () => {
    await carlos.reload()
    await bloque(carlos, VERIFICACIONES).waitFor()
    assert.equal(await cifra(carlos, 'Verificaciones en el periodo', VERIFICACIONES), '3')
    assert.equal(await cifra(carlos, 'Con el código QR', VERIFICACIONES), '1')
    assert.equal(await cifra(carlos, 'Con el código de verificación', VERIFICACIONES), '2')
    assert.equal(await cifra(carlos, 'No válido', VERIFICACIONES), '1')
    const verificaciones = bloque(carlos, VERIFICACIONES)
    const filas = (await verificaciones.getByRole('row').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim())
    for (const fila of ['Válido2 (66.7 %)', 'No válido1 (33.3 %)', 'Anulado0 (0 %)', 'Certificado de Trabajo2'])
      assert.ok(filas.includes(fila), `falta la fila "${fila}" en ${filas.join(' | ')}`)
    assert.ok((await verificaciones.getByTestId('barra').count()) >= 1)
    await carlos.screenshot({ path: `${out}/dra88_01_verificaciones.png`, fullPage: true })
  })

  await paso('DRA-88 · Con el filtro del área, las No válido no se cuentan', async () => {
    await carlos.getByRole('form', { name: 'Filtros' }).getByLabel('Área').selectOption({ label: AREA })
    await bloque(carlos, VERIFICACIONES).getByText('No se cuentan con un filtro de área o de tipo', { exact: false }).waitFor()
    await carlos.locator('[aria-busy="false"]').waitFor()
    assert.equal(await cifra(carlos, 'Verificaciones en el periodo', VERIFICACIONES), '2')
    assert.equal(await cifra(carlos, 'No válido', VERIFICACIONES), '0')
    await bloque(carlos, VERIFICACIONES).screenshot({ path: `${out}/dra88_02_filtro_del_area.png` })
  })

  await b.close()
  console.log(`\n${resultados.length} pasos correctos`)
})().catch((e) => {
  console.error('✗ FALLÓ:', e.message || String(e))
  process.exit(1)
})
