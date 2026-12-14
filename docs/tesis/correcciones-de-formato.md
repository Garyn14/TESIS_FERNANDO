# Correcciones de formato de la tesis (para aplicar al final)

Lista acumulada. Se aplica toda junta en la versión final del Word.

> **Estado (13/12/2026):** aplicado en `Tesis-corregido-v2.docx` todo lo de este archivo, **salvo** la sección "Capítulo IV" (queda para el compañero). Pendiente a mano: agregar a las referencias **Kruchten, P. (1995). The 4+1 View Model of Architecture. IEEE Software, 12(6), 42-50** y **ISO/IEC/IEEE 42010:2022, Software, systems and enterprise — Architecture description**, que ahora se citan en el capítulo III. Al abrir el Word, aceptar "Actualizar campos" para que se renueven el índice, la lista de figuras y la de tablas.


## Figuras

- [ ] **Numeración corrida en uno.** El texto cita un número y el pie de la figura tiene el siguiente:
  - "La Figura 2 presenta el proceso de emisión propuesto" → el pie dice **Fig. 3**.
  - "La Figura 3 presenta el proceso de verificación propuesto" → el pie dice **Fig. 4**.
  - "la Figura 4 presenta el gráfico de velocidad" → el pie dice **Fig. 5**.
  - "la Figura 5 muestra el Release Burndown Chart" → el pie dice **Fig. 6**.
  - "La Figura 6 ilustra la arquitectura técnica" → el pie dice **Fig. 7**.
  - "la Figura 7 presenta el modelo entidad-relación" → el pie dice **Fig. 8**.
  - Desde la Figura 9 en adelante las citas ya coinciden con su pie. Las Fig. 1, 2 y de la 17 a la 30 no se citan en el texto: no es obligatorio, pero conviene citarlas.
  - Lo más seguro es usar referencias cruzadas de Word (Insertar → Referencia cruzada → Figura), que se renumeran solas.
- [ ] **Pie duplicado en la Fig. 10:** dice "Vista previa del registro por listaVista previa del registro por lista". Dejar una sola vez.

## Tablas

- [ ] **Tabla 4, errata:** "medición del novel de satisfacción" → "medición del **nivel** de satisfacción".

## Capítulo IV (también está en el archivo del compañero: que lo aplique uno solo)

- [ ] **Textos de borrador** en HE1, HE2 y HE4: "(Insertar captura de Minitab de la prueba T de 2 muestras…)". Borrarlos.
- [ ] **Títulos:** "Prueba e Hipótesis" está vacío y las contrastaciones (HE1 a HE5) están en su mismo nivel. Pasarlas a subtítulos suyos.
- [ ] **HE3:** el literal "Decisión estadística" quedó como "a." en lugar de "d.".

## Contenido por adaptar a Jira

- [ ] **Tabla 26, filas del Sprint 8.** Cada código tenía el tema de otro ticket. Reemplazar por (el total sigue en 21 puntos):

| Código | Historia de usuario | Épica | Prioridad | Puntos | Sprint |
|---|---|---|---|---|---|
| DRA-66 | Automatizar respaldos de la base de datos y del IPFS | Operación | Alta | 5 | 8 |
| DRA-68 | Configurar monitoreo y alertas automáticas | Operación | Alta | 5 | 8 |
| DRA-70 | Sección "¿Cómo verificar un documento?" en el portal público | E4 (Emergente) | Media | 2 | 8 |
| DRA-71 | Preguntas frecuentes en el portal público | E4 (Emergente) | Media | 3 | 8 |
| DRA-74 | Elaborar la guía de operación del Administrador | Operación | Media | 3 | 8 |
| DRA-75 | Elaborar el manual de usuario general | Operación | Media | 3 | 8 |

- [ ] **Tabla 31 (Sprint 7), columna "Responsable":** cambiar "Garyn Huarhuachi -- Jefferson Ventura" por **"Equipo de desarrollo"** en las 5 filas (T7.1 a T7.5), igual que en la Tabla 30. La Tabla 25 es la correcta: Jefferson es Scrum Master y el equipo de desarrollo es Garyn.

## Indicadores (épica E10) dentro del Sprint 6, como parte del planteamiento original

Decisión: los indicadores debieron estar en el planteamiento, así que entran al **Product Backlog inicial** como **HU31** y **HU32**, en el **Sprint 6**, épica **E5 (Consulta y trazabilidad interna)**. En Jira son DRA-87 y DRA-88.

- [ ] **Nuevas historias** (capítulo III, "Historias de Usuario" y Tabla 26):

| Código | Historia de usuario | Épica | Prioridad | Puntos | Sprint |
|---|---|---|---|---|---|
| HU31 | Ver los indicadores de gestión y tiempos | E5 | Media | 8 | 6 |
| HU32 | Registrar y ver los indicadores de las verificaciones públicas | E5 | Media | 5 | 6 |

  - HU31: como Director o Administrador, quiero ver en una pantalla los documentos emitidos, pendientes, observados, anulados y reemitidos, los tiempos de cada etapa (mediana y 90 %), las tasas de observación, rechazo, anulación y reemisión, y el volumen por semana o mes, filtrando por periodo, área y tipo de documento, para conocer el desempeño del proceso.
  - HU32: como Director o Administrador, quiero que cada verificación del portal público quede registrada (fecha, medio QR o código y resultado, sin datos de quien consulta) y ver sus cifras en la misma pantalla, para saber cuánto se usa la verificación y cuántas consultas resultan "No válido".
- [ ] **Requerimientos funcionales de E5:** agregar los que atienden HU31 y HU32 (indicadores de gestión y registro de verificaciones), y su fila en la trazabilidad RF → HU.
- [ ] **Totales que cambian** (buscar y reemplazar en todo el documento):
  - "30 historias" → **"32 historias"**; "HU01 a HU30" → **"HU01 a HU32"**.
  - "156 puntos" (alcance base) → **"169 puntos"**.
  - "41 ítems y 193 puntos" → **"43 ítems y 206 puntos"** (los 37 puntos emergentes no cambian).
  - Velocidad promedio "24.1 puntos por sprint" → **"25.8"** (206 / 8).
- [ ] **Tabla 27 (Planificación), Sprint 6:** historias "HU22 -- HU28, HU31 -- HU32", puntos **19 → 32**; objetivo: "Implementar la consulta interna, la auditoría, las notificaciones y los indicadores".
- [ ] **Tabla 28 (Incremento), Sprint 6:** "Consulta interna de documentos, historial de auditoría, notificaciones e indicadores de gestión y de verificación".
- [ ] **Sección "Sprint 6":** título "Consulta interna, auditoría, notificaciones e indicadores"; encabezado "HU22 -- HU28, HU31 -- HU32 · 32 puntos"; en el incremento, agregar "la pantalla de indicadores para el Director y el Administrador, y el registro de las verificaciones del portal público". Agregar una figura con la pantalla de Indicadores (capturas en el repositorio: `docs/evidencias/e10/DRA-87/` y `docs/evidencias/e10/DRA-88/`).
- [ ] **Figuras de velocidad y burndown:** regenerarlas con el Sprint 6 en 32 puntos y el alcance base en 169.
- [ ] **Modelo entidad-relación:** "14 tablas y 25 relaciones" → **"15 tablas y 26 relaciones"** (se agrega `verificacion_publica`, con su relación a `documento`), y actualizar la figura del DER.
- [ ] **"Pruebas y Aseguramiento de la Calidad":** cambiar las cifras a **295** pruebas del servidor, **225** de la plataforma interna, 28 del portal y 28 del smart contract, y la fecha a "13 de diciembre de 2026" (ejecución 49120414747 de la CI).

## Diagramas de arquitectura y de despliegue (separarlos)

- [ ] Hoy hay una sola figura, la **Fig. 7 "Arquitectura técnica y diagrama de despliegue de la plataforma"**, que mezcla las dos cosas y se hizo rápido. El texto que la cita dice "La Figura 6 ilustra la arquitectura técnica y de despliegue de la plataforma en Amazon Web Services…". Reemplazarla por **dos figuras**, cada una citada en su párrafo:
  1. **Diagrama de arquitectura (lógico, sin AWS).** Los cinco componentes de la Tabla 29 y cómo se comunican: la plataforma interna y el portal público (React) llaman al servidor (Spring Boot); el servidor usa PostgreSQL, guarda y lee los PDF en el IPFS privado y lee la blockchain (Besu, 4 validadores QBFT, contrato `RegistroDocumentos`); el Director firma desde el navegador con MetaMask, que envía la transacción a Besu; el ciudadano verifica desde el portal. Dejar claro que el servidor nunca firma.
  2. **Diagrama de despliegue (físico, en AWS, región us-east-2).** Dos distribuciones de CloudFront con HTTPS: la de la plataforma (`/*` → S3; `/api/*` y `/rpc` → EC2) y la del portal (`/*` → S3; `/api/verificacion/*` → EC2). Dos buckets de S3 (plataforma y portal). Un EC2 t4g.medium con Docker Compose: nginx (puerto 80), el servidor, PostgreSQL, los 4 nodos Besu y el IPFS. Secretos en Parameter Store. Infraestructura definida con Terraform. Mismo esquema para QA y producción.
- [ ] Ajustar el texto: un párrafo para cada figura, y renumerar las figuras siguientes (se agrega una).

## Capturas del sistema (observación del docente)

El docente observó que la tesis muestra pocas pantallas del sistema (hoy son 8: Fig. 9 a 16) y que faltan, entre otras, el inicio de sesión, la generación de documentos, la verificación y la pantalla de Indicadores.

- [ ] Agregar capturas de **todo el sistema**, una o dos por módulo, cada una con su pie y citada en el texto del sprint que corresponde.
- [ ] **Fuente:** casi todas ya existen en el repositorio, en `docs/evidencias/` (unas 250, tomadas en las pruebas de punta a punta). Si alguna falta o se ve con datos de prueba poco presentables, encender QA (GitHub Actions → "QA – Encender"), tomarla allí y apagar QA al terminar ("QA – Apagar").
- [ ] Propuesta por módulo (captura existente):

| Módulo | Captura sugerida |
|---|---|
| Inicio de sesión | `sprint-1/HU03/hu03_01_login.png` |
| Menú por rol | `sprint-1/HU03/hu03_06_menu_director.png` |
| Cambio de contraseña | `sprint-1/HU04/hu04_01_cambio_obligatorio.png` |
| Billetera del Director | `sprint-1/HU06/hu06_03_billetera_registrada.png` |
| Registro individual | `sprint-2/HU07/hu07_05_registro_individual.png` |
| Registro por lista (lote) | `sprint-2/HU09/hu09_03_lista_corregida.png` |
| Vista previa del PDF | `sprint-2/HU08/hu08_02_vista_previa.png` |
| Mis documentos | `sprint-2/HU08/hu08_05_mis_documentos.png` |
| Bandeja de revisión | `sprint-3/HU10/hu10_02_revision_de_documento.png` |
| Firma con MetaMask | `sprint-3/HU11/hu11_01_confirmar_firma.png` |
| PDF final con código QR | `sprint-3/HU17/hu17_01_pdf_final_desde_ipfs.png` |
| Observar y corregir | `sprint-4/HU13/hu13_01_ventana_observar_documento.png`, `sprint-4/HU15/hu15_01_correccion_precargada.png` |
| Reemisión | `sprint-4/HU30/hu30_01_formulario_de_reemision.png` |
| Portal: válido (celular) | `sprint-5/HU19/hu19_02_valido_celular.png` |
| Portal: verificación por código | `sprint-5/HU20/hu20_01_valido_con_codigo.png` |
| Portal: anulado y no válido | `sprint-5/HU19/hu19_04_anulado_celular.png`, `hu19_05_no_valido_celular.png` |
| Historial y auditoría | `sprint-6/HU24/hu24_01_historial.png` |
| Entrega e impresión | `sprint-6/HU25/hu25_01_listos_para_entregar.png` |
| Avisos | `sprint-6/HU26/hu26_01_avisos_del_director.png` |
| **Indicadores (HU31)** | `e10/DRA-87/dra87_02_director_resumen_y_tiempos.png`, `dra87_03_director_calidad_y_volumen.png` |
| **Verificaciones públicas (HU32)** | `e10/DRA-88/dra88_01_verificaciones.png` |
| Vigencia en el portal | `sprint-7/DRA-62/dra62_03_portal_vigente_hasta.png` |
| Manual de usuario | `sprint-8/DRA-75/dra75_01_manual_inicio.png` |

- [ ] Si las capturas son muchas para el cuerpo, dejar en el capítulo las principales y el resto en un **anexo** ("Anexo: pantallas del sistema").
- [ ] Renumerar las figuras siguientes.

## Índices

- [ ] Al terminar, actualizar la tabla de contenido, el índice de figuras y el índice de tablas (clic derecho → Actualizar campos → Actualizar toda la tabla).
