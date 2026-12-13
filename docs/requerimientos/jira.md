# Backlog en Jira

**Sitio:** https://dra-satipo.atlassian.net · **Proyecto:** Dra-Web (`DRA`) · **Tablero:** SCRUM board

Cargado el 28/10/2026 a partir de [historias_de_usuario.md](historias_de_usuario.md). Cada historia lleva en Jira su descripción, sus criterios de aceptación, la prioridad, los puntos (`Story point estimate`), la épica como padre y las etiquetas `E#` y `HU##`.

## Calendario de sprints (reprogramado)

Las fechas de la Tabla 26 de la tesis ya habían pasado, así que el calendario se reprogramó conservando la duración relativa: sprints de 1 semana y el Sprint 3 de dos semanas. El 29/10/2026, al cerrar el Sprint 0 antes de lo previsto, se **adelantó todo el calendario** y el Sprint 1 se inició ese mismo día. El 01/11/2026, tras cerrar el Sprint 1 el 31/10 (4 días antes de lo previsto), se **volvió a adelantar el calendario**: el Sprint 2 empieza el 01/11 y los siguientes se corren 4 días, con la misma duración. El 03/11/2026, al cerrar el Sprint 2 cuatro días antes, se **adelantó una vez más**: el Sprint 3 empieza el 03/11 y el Sprint 6 termina el 07/12. El 05/11/2026 se cerraron los Sprints 3 y 4 y se **adelantó otra vez**: el Sprint 5 va del 05/11 al 12/11 y el Sprint 6, del 12/11 al 19/11. El 08/11/2026, tras cerrar el Sprint 5 el 07/11, el **Sprint 6 se inició ese día**: va del 08/11 al 15/11.

| Sprint | Fechas | Estado | Objetivo | Historias | Puntos |
|---|---|---|---|---|---|
| 0 | 28/10 – 29/10 | Cerrado | Infraestructura: red Besu, IPFS privado y entorno de desarrollo | Tareas DRA-42, DRA-43, DRA-45, DRA-46, DRA-47 | — |
| 1 | 29/10 – 31/10 | Cerrado (24 de 24 puntos) | Usuarios, roles, áreas y billetera del director | HU01–HU06 | 24 |
| 2 | 01/11 – 03/11 | Cerrado (23 de 23 puntos) | Solicitudes individuales y por lista | HU07–HU09 | 23 |
| 3 | 03/11 – 05/11 | Cerrado (47 de 47 puntos; validación del PO en el Sprint 5) | Revisión y firma con registro en la blockchain | HU10–HU12, HU16–HU18 | 47 |
| 4 | 04/11 – 05/11 | Cerrado (27 de 27 puntos; validación del PO en el Sprint 5) | Observar, rechazar, corregir, anular y reemitir | HU13–HU15, HU29–HU30 | 27 |
| 5 | 05/11 – 07/11 | Cerrado (16 de 16 puntos; validación del PO al final, en DRA-48) | Verificación pública de autenticidad | HU19–HU21 | 16 |
| 6 | 08/11 – 08/11 | Cerrado (19 de 19 puntos; validación del PO al final, en DRA-48) | Consulta interna, auditoría y notificaciones | HU22–HU28 | 19 |
| | | | | **Total del backlog original** | **156** |
| 7 | 11/11 – 11/11 | Cerrado (16 de 16 puntos; validación del PO al final, en DRA-48) | Ajustar roles y áreas a la organización y agregar la vigencia opcional de los documentos | DRA-59, DRA-60, DRA-61, DRA-58, DRA-62 | 16 |
| 8 | 13/11 – 14/11 | Cerrado (21 de 21 puntos; validación del PO al final, en DRA-48) | Preparar la operación de PROD y dar la primera ayuda a los usuarios | DRA-66, DRA-68, DRA-70, DRA-71, DRA-75, DRA-74 | 21 |

**Avance:** 156 de 156 puntos cerrados (100 %): todas las historias del backlog. De ellos, 47 (Sprints 1 y 2) están aprobados por el PO; los 109 de los Sprints 3 a 6 esperan la validación final del PO (DRA-48). Velocidad: 24 puntos en el Sprint 1, 23 en el Sprint 2, 47 en el Sprint 3, 27 en el Sprint 4, 16 en el Sprint 5 y 19 en el Sprint 6.

**Sprints 7 y 8 (fuera del backlog original):** 16 puntos cerrados el 11/11/2026 y 21 el 14/11/2026, también a la espera de la validación del PO (DRA-48). En total, 193 puntos cerrados.

> Pendiente: actualizar la Tabla 26 de la tesis con estas fechas.

### Sprint 7 (desde el 11/11/2026)

- **Fuera del backlog original de la tesis:** son propuestas del equipo surgidas al revisar los flujos con el negocio (`docs/negocio/flujos-del-sistema.md`). Las aprobó el responsable del proyecto el 11/11/2026, sin esperar la reunión con el negocio.
- **Historias, en orden de construcción** (por dependencias):

  | Orden | Ticket | Historia | Puntos |
  |---|---|---|---|
  | 1 | DRA-59 | Renombrar los roles: "Área encargada" → "Emisor de área" y "Consulta interna" → "Mesa de Partes" | 2 |
  | 2 | DRA-60 | El Administrador configura qué tipos de documento emite cada área | 3 |
  | 3 | DRA-61 | El Administrador crea, renombra, deshabilita y reactiva áreas | 3 |
  | 4 | DRA-58 | Nuevo rol "Mesa de Partes de área" | 3 |
  | 5 | DRA-62 | Vigencia opcional por tipo de documento (la fecha va en el PDF) | 5 |

- **Fuera del Sprint:** DRA-63 (spike de seguridad de la billetera del Director) y DRA-65 (PROD en AWS).
- **En Jira,** "DRA Sprint 7" se creó e inició el 11/11, con fin planificado el 18/11.

### Cierre del Sprint 7 (11/11/2026)

- **Finalizadas sin la validación del PO**, por decisión del equipo: DRA-59, DRA-60, DRA-61, DRA-58 y DRA-62, 16 puntos. Cada ticket tiene su comentario de cierre de la historia y el del cierre del Sprint.
- **Acta y guion:** [revisión](../scrum/sprint-7/revision.md) y [guion de pruebas](../scrum/sprint-7/guion-de-pruebas.md).
- **DRA-48** ahora incluye la validación del Sprint 7.
- **Quedan en el backlog:** DRA-48, DRA-63 (spike de la billetera del Director) y DRA-65 (PROD en AWS).

### Requisitos antes de PROD (creados el 12/11/2026)

Surgieron al revisar la madurez del proyecto. Son tareas del backlog, sin sprint, enlazadas a DRA-65 (etiqueta `antes-de-prod`):

| Ticket | Tarea | Estado |
|---|---|---|
| DRA-66 | Respaldos automáticos y recuperación de la base de datos y del IPFS (**solo PROD**) | Por hacer. Se define en el módulo de Terraform `modulos/ambiente` detrás de la variable `respaldos_activos`, se prueba en QA y luego se desactiva |
| DRA-67 | Protección de datos personales (Ley 29733): base para la revisión del área legal | **Bloqueado** hasta el final del proyecto (etiqueta `bloqueado`) |
| DRA-68 | Monitoreo y alertas del servidor, el portal, la red Besu y el IPFS | Por hacer, igual que DRA-66, con la variable `monitoreo_activo` |
| DRA-69 | **Épica E8 · Ayuda y documentación para usuarios** (era la tarea de manuales) | Ver abajo |

### Épica E8 · Ayuda y documentación para usuarios (DRA-69, 13/11/2026)

El contenido se escribe en el repositorio y la plataforma y el portal lo muestran. No se usa Confluence: el sitio lo tiene activado, pero vacío. Conviene construirla después de DRA-48.

| Orden | Ticket | Historia | Dónde se ve |
|---|---|---|---|
| 1 | DRA-70 | "¿Cómo verificar un documento?" | Portada del portal |
| 2 | DRA-71 | Preguntas frecuentes para ciudadanos y empleadores | Portal |
| 3 | DRA-72 | Manual de usuario de cada rol | Inicio de la plataforma |
| 4 | DRA-73 | Preguntas frecuentes generales y por rol | Inicio de la plataforma |
| 5 | DRA-74 | Guía de operación del Administrador (depende de DRA-66) | Inicio del Administrador |

El 13/11 se agregó **DRA-75, el manual general (versión 1)**: un solo manual que explica los flujos, con pocas capturas, para no rehacerlo tras la validación del PO. **DRA-72** pasó a ser la **versión 2**, por rol y con capturas, después de DRA-48. DRA-73 también queda para después de DRA-48.

### Autoría del repositorio (DRA-76, 14/11/2026)

- Por indicación del asesor de la tesis, el historial de git se reescribió con **Garyn Fernando Huarhuachi Ramos** como autor y committer, sin líneas de coautoría del asistente de IA. Su uso se declara en el documento de la tesis y en el README.
- El contenido de los 306 commits no cambió. Se borraron del remoto las 70 ramas antiguas. Queda En revisión.

### Épica E9 · Mejora y revisión estática del código (DRA-77, 14/11/2026)

Revisión estática gratuita para repositorios públicos: **SonarQube Cloud** (calidad, seguridad y cobertura), **Slither** (contrato) y **gitleaks** (claves filtradas). Se evaluó ZeroPath y no entra en la épica. Para no frenar el avance, primero solo informa y luego bloquea únicamente lo grave del código nuevo.

| Orden | Ticket | Qué | Puntos | Estado (cerrada el 15/11/2026) |
|---|---|---|---|---|
| 1 | DRA-78 | Revisión estática en la CI, en modo informativo, y medición inicial | 5 | Listo: 107 hallazgos en SonarQube, 5 en Slither y 3 en gitleaks, clasificados |
| 2 | DRA-80 | Excluir los falsos positivos y aceptados, con su justificación (propuesta C) | 2 | Listo: quedan los 12 reales |
| 3 | DRA-81 | Ajustes del backend y de las pruebas (propuesta A) | 2 | Listo: quedan 3 |
| 4 | DRA-82 | Buckets de S3 solo con HTTPS (propuesta B) | 1 | Listo: **0 hallazgos abiertos** |
| 5 | DRA-79 | Bloquear en la CI solo lo grave del código nuevo, con fusión por pull request | 3 | Listo: bloquea lo grave; ensayo en el PR #18 |
| 6 | DRA-83 | Clasificar las alertas de Dependabot (las dependencias) | 1 | Listo: ninguna afecta a lo que se despliega; las 9 alertas, descartadas con su justificación |

**Épica cerrada el 15/11/2026** (14 puntos, con la DRA-83), sin la validación del PO por ser una mejora técnica: los 115 hallazgos de la medición inicial quedaron en 0 (12 corregidos y el resto excluidos con su justificación), con calificación A en SonarQube. El proyecto de SonarQube Cloud (plan gratuito) lo preparó el dueño del repositorio, con el token en el secreto `SONAR_TOKEN` de GitHub. El plan gratuito solo analiza `main` y los pull requests.

### Épica E10 · Indicadores de gestión y de verificación (DRA-86, 13/12/2026)

Pedida por el equipo el 13/12/2026, fuera del backlog original: una pantalla "Indicadores" solo para el Director y el Administrador, con cifras agregadas y sin metas. Refinamiento en [E10_indicadores.md](historias/E10_indicadores.md); prueba de punta a punta en `plataforma/e2e/sprint9.cjs` (`./e2e/regresion.sh 9`).

| Orden | Ticket | Qué | Puntos | Estado |
|---|---|---|---|---|
| 1 | DRA-87 | Indicadores de gestión y tiempos: resumen, tiempos (mediana y 90 %), calidad y volumen | 8 | En revisión: PR #35 fusionado el 13/12 |
| 2 | DRA-88 | Registro e indicadores de las verificaciones públicas (tabla `verificacion_publica`, sin datos de quien consulta) | 5 | En revisión: PR #36 |

También del 13/12/2026: **DRA-89** (tarea, 1 punto) registra a posteriori que el PO validó los Sprints 3 a 8 durante el desarrollo, sin fechas exactas; cada acta tiene ahora su sección "Validación del PO".

También del 13/12/2026: **DRA-85** (tarea, 1 punto), la corrección del apagado de QA que no desconectaba CloudFront desde la DRA-82 (PR #34), en revisión.

### Cierre del Sprint 8 (14/11/2026)

- **Las 6 historias se construyeron** del 13 al 14/11, con la CI en verde y la prueba de punta a punta del Sprint (17 pasos). Acta en [docs/scrum/sprint-8/revision.md](../scrum/sprint-8/revision.md).
- **Se cerró sin la validación del PO**, como los Sprints 3 a 7: queda para DRA-48.
- **En Jira**, las 6 historias pasaron a Listo con su comentario de cierre, y el Sprint 8 (id 37) se cerró el 14/11. El conector estuvo desconectado del 13 al 14/11: lo pendiente se guardó en [docs/scrum/sprint-8/pendiente-jira.md](../scrum/sprint-8/pendiente-jira.md) y se registró cuando volvió.
- **Quedan en el backlog:**
  - DRA-48 (validación del PO);
  - DRA-63 (spike de la billetera);
  - DRA-65 (PROD en AWS);
  - DRA-67 (datos personales, bloqueado);
  - DRA-72 y DRA-73 (después de DRA-48).

### Sprint 8 (desde el 13/11/2026)

- **Objetivo:** preparar la operación de PROD (respaldos y monitoreo probados en QA) y dar la primera ayuda a los usuarios.
- **Historias, en orden de construcción:**

  | Orden | Ticket | Qué | Puntos |
  |---|---|---|---|
  | 1 | DRA-66 | Respaldos (en la plantilla, probados en QA y luego desactivados) | 5 |
  | 2 | DRA-68 | Monitoreo y alertas (igual que DRA-66) | 5 |
  | 3 | DRA-70 | "¿Cómo verificar un documento?" en el portal | 2 |
  | 4 | DRA-71 | Preguntas frecuentes del portal | 3 |
  | 5 | DRA-75 | Manual de usuario general, versión 1 | 3 |
  | 6 | DRA-74 | Guía de operación del Administrador | 3 |

- **Fuera del Sprint:** DRA-72 y DRA-73 (después de DRA-48), DRA-67 (bloqueado), DRA-63, DRA-65 y DRA-48.
- **En Jira,** "DRA Sprint 8" se creó e inició el 13/11, con fin planificado el 20/11. Los puntos son la estimación inicial; se confirman al refinar cada ticket.

**Trabajo futuro, sin ticket (decisión del 13/11/2026):** distribuir los validadores de la red Besu en máquinas de instituciones distintas. Hoy los 4 validadores están en un mismo servidor, así que la red tiene un solo operador. La tesis lo menciona como limitación y trabajo futuro.

### Ambiente QA en AWS (desde el 08/11/2026)

- **DRA-44 pasó a En curso**, con el alcance limitado a QA. PROD queda por definir.
- Se dividió en cuatro subtareas:
  - DRA-51: plantilla de infraestructura con Terraform;
  - DRA-52: disparadores Encender, Apagar y Destruir, con apagado automático a medianoche;
  - DRA-53: presupuesto, alertas y preparación de la cuenta;
  - DRA-54: direcciones fijas con HTTPS mediante CloudFront.
- No suman puntos al backlog de historias: son tareas de infraestructura, como las del Sprint 0.
- **En revisión el 08/11:** DRA-51, DRA-54, DRA-52 y DRA-53, todas construidas, probadas sin AWS e integradas a `main` con la CI en verde. Evidencia en `docs/evidencias/infra/DRA-5x/`.
- **08/11: QA encendido en AWS por primera vez** (DRA-55 región us-east-2, DRA-56 acceso con usuario de IAM y correcciones del primer encendido): plataforma https://d1px0ea1324c4y.cloudfront.net y portal https://d3u5jxvc0sbgm7.cloudfront.net. La cuenta pasó al plan de pago, con un límite de gasto de $20 al mes.
- **Antes de eso faltaba:**
  - que el dueño de la cuenta siga los pasos 1 a 3 de [despliegue-aws.md](../arquitectura/despliegue-aws.md);
  - el primer **QA – Encender** real.

### Cierre del Sprint 6 (08/11/2026)

- **Finalizadas sin la validación del PO**, por decisión del equipo: HU22 a HU28 (DRA-35 a DRA-41), 19 puntos. Cada ticket tiene su comentario de cierre de la historia y el del cierre del Sprint.
- **Con este Sprint se completan las 30 historias del backlog** (156 de 156 puntos).
- **Validación del PO al final del proyecto:** DRA-48 pasó a llamarse "Validación final del PO de los Sprints 3 a 6" y quedó en el backlog, con los guiones de los Sprints 3 a 6. Cada observación del PO será un ticket nuevo. Material en la [revisión del Sprint 6](../scrum/sprint-6/revision.md) y su [guion de pruebas](../scrum/sprint-6/guion-de-pruebas.md).
- **En el backlog:** DRA-44 (infraestructura en AWS), que sigue diferida. No hay un Sprint 7 planificado en la tesis.
- **En Jira,** el Sprint 6 se cerró el 08/11, con su fecha de fin planificada (15/11) sin cambios.

### Avance del Sprint 6 (08/11/2026)

- **Iniciado en Jira** el 08/11, con fin el 15/11 y el objetivo "Implementar la consulta interna, la auditoría y las notificaciones".
- **En revisión:** HU22 (DRA-35), Buscar documentos, 3 puntos; HU23 (DRA-36), Ver el estado de un documento, 2 puntos; HU24 (DRA-37), Consultar el historial y la auditoría, 5 puntos; HU25 (DRA-38), Descargar o imprimir un documento, 3 puntos; HU26 (DRA-39), Aviso de documento pendiente al director, 2 puntos; HU27 (DRA-40), Avisos de resultado al Área encargada, 2 puntos; y HU28 (DRA-41), Avisos de entrega y rechazo a Mesa de Partes, 2 puntos (19 en total: todas las historias del sprint). Cada una está integrada a `main`, con la CI en verde (6 jobs) y un comentario de cierre en su ticket. Evidencia en [HU22](../evidencias/sprint-6/HU22/README.md), [HU23](../evidencias/sprint-6/HU23/README.md), [HU24](../evidencias/sprint-6/HU24/README.md), [HU25](../evidencias/sprint-6/HU25/README.md), [HU26](../evidencias/sprint-6/HU26/README.md), [HU27](../evidencias/sprint-6/HU27/README.md) y [HU28](../evidencias/sprint-6/HU28/README.md).

### Cierre del Sprint 5 (07/11/2026)

- **Finalizadas sin la validación del PO**, por decisión del equipo: HU21, HU19 y HU20 (DRA-34, DRA-32 y DRA-33), 16 puntos. Cada ticket tiene un comentario de cierre.
- **Validación del PO al final del proyecto:** DRA-48 se amplió a los Sprints 3, 4 y 5 y pasó al Sprint 6. Cada observación del PO será un ticket nuevo.
- **Movida al Sprint 6:** DRA-44 (infraestructura en AWS), que sigue diferida.
- **En Jira,** el Sprint 5 se cerró el 07/11, con su fecha de fin planificada (12/11) sin cambios.

### Avance del Sprint 5 (05/11/2026)

- **En revisión:** HU21, HU19 y HU20 (DRA-34, DRA-32 y DRA-33), 16 puntos. Se hizo HU21 primero porque el portal muestra su resultado. Cada una está integrada a `main`, con la CI en verde (6 jobs) y un comentario de cierre en su ticket.
- **Revisión:** material en el [guion de pruebas](../scrum/sprint-5/guion-de-pruebas.md) y en [revision.md](../scrum/sprint-5/revision.md). El PO prueba el portal con su celular. En la misma sesión se puede hacer la validación pendiente de los Sprints 3 y 4 (DRA-48).
- **Sigue diferida:** DRA-44 (infraestructura en AWS). La necesita el portal para publicarse en internet.

### Cierre de los Sprints 3 y 4 (05/11/2026)

- **Finalizadas sin la validación del PO**, por decisión del equipo:
  - Sprint 3: HU10, HU16, HU17, HU11, HU12 y HU18 (DRA-21 a DRA-26), 47 puntos;
  - Sprint 4: HU13, HU14, HU15, HU29 y HU30 (DRA-27 a DRA-31), 27 puntos.
- **Cómo se cerraron:** cada historia estaba integrada a `main`, con la CI en verde y verificada con su prueba de punta a punta. Cada ticket tiene un comentario que deja constancia de que la validación del PO está pendiente.
- **Validación del PO:** queda para el Sprint 5, en la tarea **DRA-48**, con los guiones de pruebas del [Sprint 3](../scrum/sprint-3/guion-de-pruebas.md) y del [Sprint 4](../scrum/sprint-4/guion-de-pruebas.md). Actas en la [revisión del Sprint 3](../scrum/sprint-3/revision.md#acta) y la [del Sprint 4](../scrum/sprint-4/revision.md#acta).
- **En Jira,** el Sprint 4 se inició y se cerró el mismo día, con las fechas reales del trabajo (04/11 al 05/11). El Sprint 5 empezó el 05/11.
- **Movida al Sprint 5:** DRA-44 (infraestructura en AWS), que sigue diferida.

### Cierre del Sprint 2 (03/11/2026)

- **Finalizadas:** HU07, HU08 y HU09 (DRA-18 a DRA-20). Son 23 de 23 puntos, aprobadas con el [guion de pruebas](../scrum/sprint-2/guion-de-pruebas.md). Acta en [revision.md](../scrum/sprint-2/revision.md#acta).
- **Observación atendida:** las fechas se muestran ahora en día/mes/año (DRA-19 y DRA-20).
- **Movida al Sprint 3:** DRA-44 (infraestructura en AWS), que sigue diferida.

### Cierre del Sprint 1 (31/10/2026)

- **Finalizadas:** las 6 historias, de HU01 a HU06 (DRA-12 a DRA-17). Son 24 de 24 puntos, aprobadas con el [guion de pruebas](../scrum/sprint-1/guion-de-pruebas.md). Acta en [revision.md](../scrum/sprint-1/revision.md#acta).
- **Movida al Sprint 2:** DRA-44 (infraestructura en AWS), que sigue diferida hasta que se necesite para la demostración.
- **Pendientes para el Sprint 2:** las 3 preguntas abiertas al PO (áreas, nombre oficial y custodia del respaldo) y los insumos para las plantillas.

### Cierre del Sprint 0 (29/10/2026)

- **Finalizadas:** DRA-42 (stack técnico), DRA-43 (repositorio y CI), DRA-45 (red Besu), DRA-46 (IPFS privado) y DRA-47 (inicialización, RF09).
- **Diferida:** DRA-44 (infraestructura en AWS). Se movió al Sprint 1 por decisión: durante la construcción todo corre en local y sin costo, y AWS se usa recién cuando se necesite. Estimación de costos en [docs/arquitectura/estimacion-costos-aws.md](../arquitectura/estimacion-costos-aws.md).

## Épicas

| Épica | Jira |
|---|---|
| E1 Gestión de usuarios, roles y áreas | DRA-5 |
| E2 Registro de solicitudes de documentos | DRA-6 |
| E3 Revisión y autorización de emisión | DRA-7 |
| E4 Verificación pública de autenticidad | DRA-8 |
| E5 Consulta y trazabilidad interna | DRA-9 |
| E6 Notificaciones | DRA-10 |
| E7 Anulación y reemisión | DRA-11 |

## Historias de usuario

| HU | Jira | HU | Jira | HU | Jira |
|---|---|---|---|---|---|
| HU01 | DRA-12 | HU11 | DRA-22 | HU21 | DRA-34 |
| HU02 | DRA-13 | HU12 | DRA-23 | HU22 | DRA-35 |
| HU03 | DRA-14 | HU13 | DRA-27 | HU23 | DRA-36 |
| HU04 | DRA-15 | HU14 | DRA-28 | HU24 | DRA-37 |
| HU05 | DRA-16 | HU15 | DRA-29 | HU25 | DRA-38 |
| HU06 | DRA-17 | HU16 | DRA-24 | HU26 | DRA-39 |
| HU07 | DRA-18 | HU17 | DRA-25 | HU27 | DRA-40 |
| HU08 | DRA-19 | HU18 | DRA-26 | HU28 | DRA-41 |
| HU09 | DRA-20 | HU19 | DRA-32 | HU29 | DRA-30 |
| HU10 | DRA-21 | HU20 | DRA-33 | HU30 | DRA-31 |

## Tareas del Sprint 0

| Jira | Tarea |
|---|---|
| DRA-42 | Definir el stack técnico |
| DRA-43 | Configurar el repositorio, la estructura del proyecto y la integración continua |
| DRA-44 | Provisionar la infraestructura en AWS (diferida durante los Sprints 1 a 6; en curso desde el 08/11/2026 con el ambiente QA, subtareas DRA-51 a DRA-54) |
| DRA-45 | Desplegar la red Hyperledger Besu (QBFT, 4 validadores) |
| DRA-46 | Desplegar el nodo IPFS privado |
| DRA-47 | Procedimiento de inicialización del sistema (RF09) |

## Convención con GitHub

Usar la clave de Jira en ramas y commits para que queden enlazados (con la app "GitHub for Jira"):

- Rama: `DRA-14-login-por-rol`
- Commit: `DRA-14 Bloqueo de cuenta tras 3 intentos fallidos`
