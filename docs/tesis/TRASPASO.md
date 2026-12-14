# Traspaso: estado de la tesis y del proyecto (14/12/2026)

Este archivo complementa el `CLAUDE.md` de la raíz. Es para que **otro agente, de esta u otra cuenta, pueda seguir el trabajo sin perder nada** si la sesión actual se corta. Léelo completo después del `CLAUDE.md`.

Lo que vive solo en una sesión (la carpeta temporal, la conversación) **se pierde**. Todo lo necesario para continuar está aquí o en el repositorio.

## 1. Cómo trabajar con el usuario

- El usuario es **Garyn Fernando Huarhuachi Ramos**, el equipo de desarrollo. **Jefferson Ventura** es el Scrum Master y escribió la redacción, los resultados y la estadística de la tesis (capítulo IV).
- Todo en español. El usuario pide respuestas **cortas y directas** ("en concreto", "sin floro", "defrente"). Una pregunta a la vez; no saturarlo de opciones.
- Antes de cambiar algo fuera del repositorio (Jira, AWS, el Word), confirmar con él, salvo que ya lo haya pedido.
- **AWS:** en la misma cuenta hay **otro proyecto (de clipeo)**. Solo se toca lo del ambiente `dra-satipo-qa`.

## 2. La tesis

### Contexto académico

- UNMSM, FISI, Ingeniería de Software. La tesis va en dos etapas: el **curso de Tesis 2** y la **sustentación** después del bachillerato.
- En Tesis 2, **los datos y las fechas son simulados**: el documento es una plantilla lista para reemplazar los valores reales cuando toque sustentar. Por eso **no se corrigen como errores**: las fechas de los sprints, los datos del capítulo IV ni la frase de producción del Sprint 8 (es plantilla).
- **La validación del PO de los Sprints 3 a 8 sí fue real** (registrada en DRA-89), aunque no se anotó en su momento.

### Versión actual del Word

- La última versión es **`Tesis-corregido-v2.docx`** (13/12/2026). **No está en el repositorio** (es público): la tiene el usuario. Si hace falta, pedírsela.
- Se generó con `figuras/aplicar-cambios-al-word.py` sobre la versión que el usuario pasó (`Tesis-corregido.docx`). Ese script queda como referencia de qué se cambió y cómo (es específico de esa versión del Word; no se vuelve a ejecutar tal cual).
- La v2 aplica **todo** `correcciones-de-formato.md` **salvo su sección "Capítulo IV"**. Resumen:
  - **Capturas del sistema:** 23 pantallas nuevas, cada una en la sección del sprint donde se construyó (observación del docente: faltaban pantallas). Salen de `docs/evidencias/`. La tesis pasó de 30 a 54 figuras; las del capítulo IV pasaron de 17–30 a 41–54.
  - **Arquitectura y despliegue separados** (otra observación del docente): Fig. 7 = arquitectura lógica con la notación **C4 de contenedores**; Fig. 8 = despliegue en AWS con los íconos oficiales. El párrafo cita la **ISO/IEC/IEEE 42010** y el **modelo 4+1 de Kruchten (1995)**. C4 **no** es una norma ISO: no escribir eso.
  - **Indicadores en el Sprint 6:** la épica E10 se incorporó como si hubiera estado desde el inicio: **HU31** (indicadores de gestión y tiempos, 8 puntos) y **HU32** (verificaciones públicas, 5 puntos), en la épica E5, con RF52 y RF53. Totales: **32 historias, 169 puntos de alcance base, 206 en total, 53 requerimientos, velocidad promedio 25.8, Sprint 6 con 32 puntos**. Se regeneraron la velocidad, el burndown y el DER (15 tablas, 26 relaciones, con `verificacion_publica`).
  - **Tabla 26 (Sprint 8):** las filas ahora coinciden con Jira (DRA-66 respaldos, DRA-68 monitoreo, DRA-70 "¿Cómo verificar?", DRA-71 preguntas frecuentes, DRA-74 guía de operación, DRA-75 manual general). Se adaptó la tesis, no Jira.
  - **Tabla 31:** "Equipo de desarrollo" como responsable (la Tabla 25 es la verdad: Jefferson es Scrum Master).
  - Cifras de pruebas: 295 del servidor y 225 de la plataforma (CI del 13/12/2026). Errata "novel" y pie duplicado de la Fig. 10.
  - El formato de las 37 tablas, los estilos, los encabezados y los pies **no cambiaron** (se comprobó).

### Pendientes de la tesis

| Pendiente | Quién |
|---|---|
| Aplicar `correcciones-capitulo-IV.md` (hipótesis HE4 y HE5 invertidas, resúmenes de Minitab que no salen de la Tabla 32, tasa de inmutabilidad 0 % frente a 44.44 %, metas sin definir, población y diseño cuasiexperimental, borradores de Minitab, títulos) | Jefferson |
| Agregar a las referencias: Kruchten, P. (1995). *The 4+1 View Model of Architecture*. IEEE Software, 12(6), 42-50; e ISO/IEC/IEEE 42010:2022 | Garyn, a mano |
| Corregir las referencias duplicadas (dos listas de antecedentes nacionales con datos distintos) | Garyn, a mano |
| Al abrir el Word, aceptar "Actualizar campos" (índice, lista de figuras y de tablas) | Garyn |

### Lo que se decidió **no** tocar

- Las fechas de los sprints, el origen de los datos del capítulo IV y la producción del Sprint 8: son plantilla (ver arriba).
- "Análisis estático (Slither/SonarQube)" en la Tabla 30 del Sprint 3: el usuario lo deja así ("se implementó, no estamos mintiendo").
- Las validaciones del PO en el texto de la tesis: se dejan para después.

### Figuras (cómo regenerarlas)

En `figuras/`:

| Archivo | Genera | Requisitos |
|---|---|---|
| `arquitectura.py` | `arquitectura.svg` (C4) | Python 3 |
| `despliegue.py` | `despliegue.svg` (AWS) | Íconos en `./iconos`: `npm pack aws-icons@3.3.0` descomprimido en `iconos/pkg/` y `npm pack simple-icons` en `iconos/si/` (licencia MIT y CC0) |
| `render.cjs` | Los PNG de las dos anteriores | Playwright: `NODE_PATH=$(npm root -g) node render.cjs` |
| `graficos.py` | `velocidad.png` y `burndown.png` | matplotlib |
| `der.png` | El DER con `verificacion_publica` (editado sobre la imagen original del Word) | — |

Ejecutar los scripts desde la carpeta `figuras/`.

## 3. La plataforma (estado al 14/12/2026)

- **Épica E10 · Indicadores (DRA-86)** construida el 13/12: DRA-87 (indicadores de gestión y tiempos, PR #35) y DRA-88 (verificaciones públicas, PR #36). Pantalla "Indicadores" solo para el Director y el Administrador.
- **DRA-85** (apagado de QA, PR #34) y **DRA-89** (registro de la validación del PO, PR #37).
- **En Jira esperan que el usuario los pase a Listo:** DRA-85, DRA-87, DRA-88 y DRA-89.
- No queda nada por construir que dependa solo del equipo. Lo demás de Jira está en `CLAUDE.md` (DRA-48, DRA-65, DRA-72, DRA-73, DRA-63 y DRA-67).

### Respuestas ya dadas al usuario (para responder igual si vuelve a preguntar)

- **Cancelar un envío:** el Emisor de área **no puede** retirar un documento enviado. Si aún no está firmado, el Director lo **observa** y el área usa "Corregir y reenviar" (mismo código). Si ya está firmado, el área usa **"Reemitir con corrección"**: documento nuevo con otro código, vinculado al original (`reemplaza_a`); el original se anula solo **cuando se firma el nuevo**. Un "retirar envío" sería un ticket nuevo (no se pidió).
- **Código del documento:** `DRA-AAAA-XXXXXX`, lo genera la plataforma al registrar; es el código de verificación impreso bajo el QR. El N.° de expediente es el del trámite del área.
- **QR frente a código en el portal (RF40, HU20):** el QR lleva un token largo e imposible de adivinar, por eso muestra el PDF. El código es corto y está a la vista: solo muestra el resultado, el tipo, el titular, la fecha y el estado, para proteger los datos personales. Límite de 10 consultas por minuto por IP (RNF04).
- **Indicadores:**
  - Tiempos: los tres primeros tramos cuentan solo documentos **firmados** en el periodo; "Observado → corregido" cuenta las correcciones del periodo.
  - **Percentil 90** (`percentile_cont(0.9)` de PostgreSQL): el tiempo dentro del cual terminó el 90 % de los documentos. Puesto = 1 + 0,9 × (n − 1), interpolando. Se usa con la mediana en vez del promedio porque los tiempos son asimétricos y el promedio se deja arrastrar por casos raros.
  - Calidad: sobre los documentos **registrados** en el periodo. Volumen: documentos **firmados** por semana.
  - Los filtros de la cabecera afectan a **todo** el dashboard, salvo "Pendientes de revisión" y "Observados por corregir" (foto del momento) y las verificaciones "No válido" (no tienen documento: solo cuentan sin filtro de área ni tipo).
- **El manual de usuario** es el mismo para todos los roles (el general, DRA-75); el Inicio enlaza a la sección del rol. El manual por rol es la DRA-72.
- **Carga desde Excel:** solo en los tipos "De oficio" (Certificado de Capacitación y de Reconocimiento). Los "A solicitud de parte" se registran uno por uno.

## 4. QA en AWS

- **Apagado** desde el 13/12/2026 (QA – Apagar manual, correcto). Las direcciones son fijas: plataforma https://d1px0ea1324c4y.cloudfront.net, portal https://d3u5jxvc0sbgm7.cloudfront.net.
- **Apagar y encender conserva los datos** (el EC2 se detiene, no se borra; `ignore_changes = [ami, user_data]`). Solo "QA – Destruir" borra todo y cambia las direcciones.
- **El apagado automático** (00:17 de Lima, todos los días) casi nunca llega de madrugada y se salta: QA estuvo encendido del 13/11 al 03/12. **Apagar QA a mano después de usarlo.** Un ticket para hacerlo confiable se ofreció y no se pidió.
- **Cuentas de prueba:** `docs/scrum/qa/guion-de-pruebas-qa.md`, sección "Cuentas del guion". El usuario cambió las contraseñas y olvidó la de `admin`.

### Recuperar la contraseña de `admin` en QA (sin borrar datos)

La plataforma no tiene recuperación de contraseña y `admin` solo se crea si no hay ningún Administrador. Con QA **encendido**, en la consola de AWS (región us-east-2): Systems Manager → Run Command → `AWS-RunShellScript` → instancia **dra-satipo-qa** (no la del proyecto de clipeo) → comando:

```
docker exec $(docker ps -qf name=postgres) psql -U plataforma -d plataforma -c "CREATE EXTENSION IF NOT EXISTS pgcrypto; UPDATE usuario SET contrasena_hash = '{bcrypt}' || crypt('<CLAVE_TEMPORAL>', gen_salt('bf', 10)), debe_cambiar_contrasena = true, intentos_fallidos = 0, bloqueada_hasta = NULL WHERE nombre_usuario = 'admin';"
```

`<CLAVE_TEMPORAL>` se elige en el momento y **no se escribe en el repositorio** (es público). Debe responder `UPDATE 1`. Luego se entra con `admin` y esa clave, y el sistema pide una contraseña nueva. Las demás cuentas se restablecen desde Usuarios → "Restablecer". Las columnas y el usuario de la base se comprobaron en el repositorio; **el 14/12 el usuario iba a ejecutarlo y no se confirmó el resultado**. Recomendación dada: crear una segunda cuenta de Administrador de respaldo.

## 5. PROD en AWS (DRA-65): decisiones del 14/12/2026

El usuario dio el OK para crear PROD (fase 1) con estas decisiones:

| Tema | Decisión |
|---|---|
| Dominio | Ninguno por ahora: direcciones `*.cloudfront.net`, como QA. El dominio se agrega después a las **mismas** distribuciones, así la dirección `cloudfront.net` sigue funcionando y los QR ya emitidos no se rompen. **No destruir las distribuciones de PROD** |
| Tamaño | Como QA, buscando bajo costo: t4g.medium, disco de 30 GB, encendido las 24 horas, **sin apagado automático** (los QR deben responder siempre). Unos US$30–35 al mes |
| Respaldos y monitoreo | Encendidos (DRA-66 y DRA-68). Falta el correo que recibe las alertas |
| Datos personales (DRA-67) | Sin datos aún: no bloquea esta fase. Vuelve a aplicar cuando haya datos reales |
| Billetera del Director (DRA-63) | **Riesgo aceptado por el usuario.** Mitigación: MetaMask solo en la PC de trabajo del Director, con contraseña fuerte; las 12 palabras en papel; las billeteras de administrador del contrato las guarda otra persona; si se roba la billetera, un administrador ejecuta `revocarFirmante` y `otorgarFirmante` con una nueva |
| Validación del PO (DRA-48) | El usuario da el OK para pasar a PROD sin esperarla |

**Cómo quedó (14/12/2026):** raíz `plataforma/infra/aws/prod/`, disparadores `prod-*.yml` (PR #39) que usan el **ambiente `qa` de GitHub** (misma clave, sin aprobación previa): el usuario lo aceptó, porque desde la sesión en la nube no se pueden crear ambientes ni secretos de GitHub. Guía: `docs/arquitectura/despliegue-aws.md`, sección 9.

**Desplegado el 14/12/2026** (ejecución 49239971102): plataforma https://d3mn8k34zrn3aw.cloudfront.net, portal https://d2vpr5ni8b0nya.cloudfront.net. Alarmas en OK y copia diaria activa. Falta: primer ingreso de `admin`, segundo Administrador, billetera de administrador en MetaMask y la MetaMask propia del Director con su permiso de firma. Evidencia: `docs/evidencias/infra/DRA-65/README.md`.

**Demo con el cliente en PROD (decisión del 14/12/2026, opción B):** el cliente verá una demo en PROD con datos parecidos a los reales pero **inventados** (DRA-67 sigue bloqueado). Después de la demo, PROD se **reinicia entero** (base de datos, IPFS y blockchain con un contrato nuevo), una sola vez y con un ticket nuevo, sin dejar un disparador de borrado en PROD. Las direcciones de CloudFront no cambian; los QR de la demo pasarán a "No válido". Antes de reiniciar, confirmar con el usuario.

**Navegador de pruebas (14/12/2026):** para que el agente maneje un navegador con la sesión iniciada por el usuario (por ejemplo, la demo en PROD), se usa una sesión de Claude Code **en la PC del usuario** (WSL) con Chrome en el puerto 9225 y el Playwright MCP. Guía: `docs/arquitectura/navegador-de-pruebas.md`. Desde la nube no se puede.

**Acceso a AWS desde la sesión:** con `aws login --remote` (AWS CLI v2): la sesión muestra un enlace, el usuario inicia sesión en su navegador y pega en el chat el código de autorización (de un solo uso, ligado a la sesión por PKCE). Da credenciales temporales del rol de consola. **Las variables `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` del ambiente de la nube son de `clipeo-pc` (el otro proyecto): no usarlas**; se excluyen en cada comando (`env -u`).

**Alertas:** el 14/12 el tema `dra-satipo-alertas` no tenía ninguna suscripción (la confirmación había vencido). Se volvió a suscribir el correo de la pila y el usuario ya la confirmó. El asunto de cada alerta dice `dra-satipo-prod` o `dra-satipo-qa`.

## 6. Sesión local del 14/12/2026 (PC del usuario, Windows): áreas, demo y dominio

Se hizo desde Claude Code en **Windows** (no WSL), con el navegador de pruebas conectado a PROD. Todo lo que sigue estaba solo en la conversación; aquí queda para quien continúe.

### 6.1 Áreas y documentos de PROD (hecho)

Con el organigrama de la Agencia Agraria Satipo como referencia, el usuario pidió corregir las áreas que venían de fábrica. Se hizo desde "Áreas y documentos" con la sesión del Administrador. **Los tipos de documento no se pueden crear desde la pantalla**: solo existen los 5 de fábrica y se asignan a las áreas (un mismo tipo puede ir en varias áreas).

| Área (activa) | Documentos |
|---|---|
| Unidad de Administración (era "Área de Administración") | Certificado de Prácticas, Certificado de Trabajo |
| Unidad de Desarrollo Agropecuario (era "Área de Desarrollo Agrario") | Constancia de Productor Activo, Certificado de Capacitación, Certificado de Reconocimiento |
| Unidad de Titulación de Tierras y Catastro Rural (nueva) | Constancia de Productor Activo |
| Unidad de Estadística e Información Agraria (nueva) | Certificado de Prácticas, Certificado de Trabajo |
| Unidad de Gestión Forestal, Fauna Silvestre y Recursos Agrarios (nueva) | Certificado de Capacitación, Certificado de Reconocimiento |
| Oficina Agraria Pangoa (nueva) | Certificado de Capacitación, Constancia de Productor Activo |
| Oficina Agraria Mazamari (nueva) | Certificado de Capacitación, Constancia de Productor Activo |

- **"Área de Capacitación" quedó deshabilitada** (era de la plantilla y no está en el organigrama). Se puede reactivar desde "Áreas deshabilitadas".
- Dirección y Secretaría no se crearon como áreas emisoras.
- **Esto vive solo en la base de datos de PROD.** Si PROD se reinicia después de la demo, vuelven las tres áreas de fábrica y hay que repetir esta tabla.

### 6.2 Demo del cliente (pendiente)

- Faltan los **usuarios**: el usuario iba a pasar los nombres ficticios sobre esta plantilla. Mínimo: Director, un Emisor de área, Mesa de Partes. Completo: un Director, un Emisor por cada una de las 7 áreas, una Mesa de Partes, una Mesa de Partes de área y un Administrador de respaldo.
- **El agente no escribe contraseñas en PROD**: las contraseñas temporales (8 a 20 caracteres) las escribe el usuario en cada formulario; el agente llena usuario, nombre, rol y área.
- Falta acordar cuántos documentos y en qué estados. La cuenta de lo creado va **fuera del repositorio**.

### 6.3 Dominio de PROD (decidido; falta el ticket)

- La DRA no tiene presupuesto: el usuario pone el dominio y el soporte sin costo, como agradecimiento por la tesis. **No puede ser `.gob.pe`** (solo entidades del Estado).
- **Decisión:** plan piloto de un año con **`drasatipo.org.pe`** (S/ 20 el año en https://punto.pe, el registro oficial del `.pe`, a nombre del usuario). Si el piloto procede, se compra `drasatipo.pe` y se agrega como dominio adicional. **Se sigue renovando el `.org.pe`**: los QR ya emitidos llevan esa dirección y se romperían si se deja vencer. Al 14/12/2026 el usuario estaba en el último paso de la compra; **verificar que se pagó** y la fecha exacta de vencimiento (~14/12/2027).
- **Estructura:** un dominio con dos subdominios (opción A): `plataforma.drasatipo.org.pe` y `verificacion.drasatipo.org.pe`, cada uno a su distribución de CloudFront. No se usa un solo nombre para ambas: la plataforma interna (sesión del personal, firma) no debe compartir origen con el portal público.
- **Trabajo técnico pendiente (ticket nuevo, enlazado a DRA-65):**
  1. Certificado de ACM en **us-east-1** para los dos subdominios (CloudFront solo acepta esa región), validado con un registro DNS.
  2. Terraform: `aliases` en las dos distribuciones y `viewer_certificate` con el certificado de ACM (`plataforma/infra/aws/modulos/ambiente/cloudfront.tf`, hoy `cloudfront_default_certificate = true`). Las direcciones `cloudfront.net` siguen respondiendo.
  3. DNS: un CNAME de cada subdominio a su distribución.
  4. `PLATAFORMA_PORTAL_URL` (la dirección que va en el QR) se arma hoy con el nombre `cloudfront.net` del portal (`cloudfront.tf`, `aws_ssm_parameter`): cambiarla al dominio nuevo y redesplegar.
  - **Sin confirmar:** si el panel de DNS de Punto.pe permite registros CNAME. Si no, el DNS se aloja en Route 53 (~US$ 0,50 al mes) y solo se cambian los servidores de nombres en el registro.
- **Conviene tener el dominio antes del reinicio de PROD** posterior a la demo, para que los QR reales nazcan con la dirección definitiva.
- **Precios revisados el 14/12/2026** para el `.pe` (1 año): Punto.pe S/ 110 (3 años S/ 295, 5 años S/ 465); Dominios Perú US$ 19,90 con renovación a US$ 29,90; Yachay S/ 103 (renovación igual); Latinoamérica Hosting S/ 90 con renovación a S/ 110; Tecnoweb S/ 93,23 + IGV; DonDominio 34,95 €; Marcaria US$ 54; Gandi 45,98 € con renovación a **96,80 €** (evitar). `.org.pe`, `.net.pe` y `.nom.pe` cuestan S/ 20 el año en Punto.pe (S/ 85 por 5 años) y también S/ 20 en Tecnoweb, así que parece tarifa normal y no promoción. Hosting Labs tenía el certificado SSL inválido. Los precios cambian: reconfirmar antes de comprar.
- **Riesgos conocidos:** el titular responde personalmente por el uso del dominio; la renovación no es automática (hay que pagar; si vence, se suspende y 30 días después se elimina y cualquiera puede registrarlo); la política de Punto.pe reserva "los nombres de los organismos públicos", así que un nombre muy parecido al de la DRA podría observarse; el cambio de titular cuesta 1 año de renovación; los avisos llegan solo al correo y celular registrados.
- Recordatorio de renovación creado para el 14/11/2027, pero en el calendario de **otra cuenta del usuario** (la de trabajo), no en el de Gmail.

### 6.4 Costo de PROD en AWS (sin resolver)

PROD encendido las 24 horas cuesta unos US$ 30–35 al mes y se paga con los US$ 100 de crédito, que vencen el próximo año. **Quién lo cubre después no está definido**; se le preguntó al usuario y no respondió.

### 6.5 Navegador y AWS en esta PC

- El navegador de pruebas está montado en **Windows**: acceso directo `Chrome - DRA pruebas` en el escritorio (perfil `dra-pruebas`, puerto 9225) y Playwright MCP registrado con `claude mcp add -s local` solo para `D:\TESIS_FERNANDO`. Pasos en `docs/arquitectura/navegador-de-pruebas.md`, sección 2.4.
- La carpeta `.playwright-mcp/` que el MCP crea en la raíz del repositorio guarda capturas y registros de PROD: **no se sube** (está excluida en `.git/info/exclude`).
- En la plataforma, los clics por referencia pueden agotar el tiempo: sirve navegar por URL (`#/areas`, `#/usuarios`) y usar selectores por rol.
- El `401` de `/api/sesion` en la consola es normal: es la consulta de sesión al cargar la página antes de iniciar sesión.
- **AWS:** esta PC solo tiene perfiles del proyecto de clipeo (`default`, `clipeo`, `clipeo-admin`, `clipeo-pc`), que **no se usan**. No hay perfil de la DRA conectado: se necesita `aws login` con un perfil propio. El conector `aws-mcp` no conecta.

## 7. Otros pendientes (fuera de la tesis)

- Eliminar la clave temporal de AWS `claude-sesion` (permisos de administrador).
- Ofrecido y **no** pedido (no hacer sin que lo pida): flujo "QA – Restablecer admin", ticket de apagado confiable, cuenta de Mesa de Partes de área en el guion de QA, opción "retirar envío", mensaje en el gráfico de Volumen vacío.
