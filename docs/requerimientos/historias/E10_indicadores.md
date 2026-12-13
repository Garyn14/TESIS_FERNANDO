# E10: Indicadores de gestión y de verificación

**Objetivo:** que el Director y el Administrador vean, en una sola pantalla, cuántos documentos se emiten, cuánto tardan en cada paso, cuántos se observan, rechazan o anulan, y cuánto se usa la verificación pública.
**Épica Jira:** DRA-86 · **Fuera del backlog original** de la tesis: se agregó el 13/12/2026.
**Decisiones del equipo (13/12/2026):** solo para el Director y el Administrador (permiso `INDICADORES_VER`); sin metas ni plazos objetivo, solo los datos; una sola pantalla "Indicadores" con filtros de periodo, área y tipo; solo cifras agregadas, sin datos personales.

---

## DRA-87: Indicadores de gestión y tiempos de los documentos

**Como** Director o Administrador, **quiero** una pantalla con los indicadores de gestión de los documentos, **para** saber cuántos se emiten, cuánto demoran en cada paso y dónde se observan o anulan más.

**Contexto**

La plataforma ya guarda cada paso de cada documento con su fecha en `documento_historial`: registrado, revisado, observado, corregido, rechazado, firmado, anulado y reemitido. Con eso se calculan los indicadores sin pedir nada nuevo a los usuarios. Hoy no hay ninguna pantalla que los resuma.

**Qué es un "tiempo":** cuánto demora un documento en pasar de un paso a otro. Por ejemplo, registrado el lunes a las 9:00, revisado el miércoles a las 11:00 y firmado el jueves a las 16:00:
* registro → revisión: 2 días y 2 horas;
* revisión → firma: 1 día y 5 horas;
* total: 3 días y 7 horas.

Para muchos documentos se muestran la **mediana** (la mitad tardó menos que eso) y el **90 %** (casi todos tardaron menos que eso). No se usa el promedio, porque un solo documento olvidado lo distorsiona.

**Criterios de aceptación**

**Acceso**
- [ ] Permiso nuevo `INDICADORES_VER`, asignado al **Director** y al **Administrador**. Una migración de Flyway lo crea.
- [ ] Opción "Indicadores" en el menú, solo para quien tiene el permiso. Los demás reciben 403 en la API.

**Filtros**
- [ ] Periodo: últimos 30 días por defecto. También últimos 7 días, este mes, mes anterior, este año y un rango libre.
- [ ] Área y tipo de documento: "Todos" por defecto.
- [ ] Todos los bloques responden a los filtros.

**Bloque 1 · Resumen** (tarjetas)
- [ ] Documentos **emitidos** (firmados) en el periodo.
- [ ] **Pendientes de revisión ahora**: una foto del momento, que no depende del periodo.
- [ ] **Observados por corregir ahora**: también una foto del momento.
- [ ] **Anulados** y **reemitidos** en el periodo.
- [ ] Cada cifra del periodo muestra su variación frente al periodo anterior de la misma duración, como dato y sin colores de bien o mal.

**Bloque 2 · Tiempos**
- [ ] Mediana y 90 % de cuatro tiempos: registro → revisión, revisión → firma, total del registro a la firma, y observado → corregido.
- [ ] Los mismos tiempos por área, en una tabla.
- [ ] Se cuentan los documentos firmados (o corregidos, para el último tramo) dentro del periodo. Un documento observado y corregido mide su total desde el primer registro.
- [ ] Se muestran en días y horas ("2 d 4 h"). Si hay menos de 5 documentos, se aclara que la cifra es poco representativa.
- [ ] **Documentos en espera:** los 10 pendientes de revisión más antiguos, con su código, área, tipo y días esperando, y un enlace a su ficha.

**Bloque 3 · Calidad**
- [ ] Porcentaje de documentos observados, rechazados, anulados y reemitidos sobre los registrados en el periodo, por área y por tipo de documento.

**Bloque 4 · Volumen**
- [ ] Barras por semana (o por mes, si el periodo es mayor a 3 meses) de los documentos emitidos, con la opción de verlos por área o por tipo.

**General**
- [ ] Solo cifras agregadas: ni DNI ni nombres de beneficiarios. La lista de documentos en espera muestra el código, no el beneficiario.
- [ ] Responde en menos de 2 segundos con 10 000 documentos.
- [ ] Se adapta al celular y a la computadora, con la guía visual de la plataforma.
- [ ] Se agrega al manual de usuario.

**Fuera del alcance**

| Tema | Dónde se resuelve |
|---|---|
| Metas o plazos objetivo (verde o rojo) | No se usan, por decisión del equipo |
| Indicadores de la verificación pública | Historia de verificaciones públicas de esta épica |
| Exportar a Excel o PDF | Ticket aparte, si se pide |
| Ver los indicadores el Emisor de área o Mesa de Partes | No, por decisión del equipo |

**Notas técnicas**

* Endpoint `GET /api/indicadores?desde&hasta&area&tipo`, con consultas SQL de agregación sobre `documento` y `documento_historial` (`percentile_cont` de PostgreSQL para la mediana y el 90 %).
* Si hace falta, índices nuevos sobre `documento_historial (evento, realizado_en)`.
* Gráficos con SVG y Tailwind, sin librería de gráficos.
* Pruebas del backend con documentos en fechas conocidas (`RelojDePrueba`), una prueba por indicador. Prueba de punta a punta con el Director y el Administrador.

| Prioridad | Puntos |
|---|---|
| Media | 8 |

---

## DRA-88: Registro e indicadores de las verificaciones públicas

**Como** Director o Administrador, **quiero** saber cuántas veces se verifican los documentos en el portal público y con qué resultado, **para** conocer el uso real de la verificación con blockchain y detectar intentos con documentos falsos.

**Contexto**

El portal público (HU19 y HU20) responde a cada verificación por QR o por código, pero **no guarda ningún registro de ellas**. Hoy no se puede saber cuántas verificaciones hubo, ni cuántas dieron "No válido". Lo que no se registre desde ahora no se podrá contar después.

**Criterios de aceptación**

**Registro**
- [ ] Cada verificación del portal se guarda en una tabla nueva, `verificacion_publica`, con:
  * la fecha y hora;
  * el medio: **QR** o **código**;
  * el resultado: Válido, Anulado, Vencido, No válido o "No se pudo verificar" (blockchain o IPFS sin respuesta);
  * el documento, solo si se encontró (para contar por área y por tipo).
- [ ] **No se guarda nada de quien consulta:** ni su IP, ni el navegador, ni el código o el token que escribió.
- [ ] Las consultas rechazadas por el límite de 10 por minuto **no se guardan**.
- [ ] Guardar el registro no hace más lenta la verificación ni la hace fallar: si el guardado falla, la verificación responde igual y el error queda en el registro del servidor.
- [ ] La descarga del documento desde el portal no cuenta como una verificación nueva.

**Indicadores** (bloque 5 de la pantalla "Indicadores")
- [ ] Total de verificaciones en el periodo y su variación frente al periodo anterior.
- [ ] Cuántas por QR y cuántas por código.
- [ ] Cuántas por resultado. Las "No válido" se muestran aparte, porque pueden ser intentos con documentos falsos o códigos mal escritos.
- [ ] Barras por semana (o por mes) de las verificaciones.
- [ ] Los documentos más verificados, por tipo de documento (no por documento ni por persona).
- [ ] Responde a los filtros de periodo, área y tipo. Las "No válido" no tienen área ni tipo, y solo se cuentan con el filtro "Todos".

**Fuera del alcance**

| Tema | Dónde se resuelve |
|---|---|
| Verificaciones hechas antes de esta historia | No existen: no se guardaban |
| Bloquear direcciones IP que prueban muchos códigos | Ya existe el límite por IP (HU20) |
| Mostrar las verificaciones a quien emitió el documento | No, por decisión del equipo |

**Notas técnicas**

* Migración de Flyway con la tabla `verificacion_publica` e índices por fecha.
* Se registra en `VerificacionController`, después de calcular el resultado, en una transacción aparte.
* La tabla solo crece: se evalúa en PROD (DRA-65) si conviene borrar lo que tenga más de un tiempo.
* Depende de la historia de gestión y tiempos, que crea la pantalla y el permiso.

| Prioridad | Puntos |
|---|---|
| Media | 5 |
