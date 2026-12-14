# Traspaso a la sesión local (Claude Code en la PC del usuario)

**Para quién:** la sesión de Claude Code que corre en la PC del usuario (WSL, en `~/tesis_fernando`), con el navegador de pruebas. Escrito el 14/12/2026 por la sesión en la nube, que sigue disponible para código, PR, Jira y AWS.

## 1. Antes de nada

1. Leer `CLAUDE.md` y `docs/tesis/TRASPASO.md` completos. Este archivo solo agrega lo propio de la sesión local.
2. `git pull` en `main`. Configurar la autoría como dice `CLAUDE.md` ("Autoría de los commits"): sin líneas de coautoría.
3. Comprobar el navegador (guía: `docs/arquitectura/navegador-de-pruebas.md`):
   - `curl -s http://localhost:9225/json/version` responde;
   - `claude mcp list` muestra `playwright … ✔ Connected`;
   - `browser_tabs list`: reutilizar la pestaña de PROD si ya está abierta.
4. Si algo falla, detenerse y decírselo al usuario con el paso exacto (sección 6 de la guía).

## 2. Cómo trabajar con el usuario

- Español, respuestas **cortas y directas**, una pregunta a la vez.
- **El usuario inicia sesión** en la plataforma y **firma con MetaMask**. La sesión local nunca escribe contraseñas, no lee cookies ni tokens y no toca MetaMask.
- Cada cambio de código o documentación sigue el flujo de `CLAUDE.md` (ticket, rama, PR, CI, registro, fusión, Jira). Hacer `git pull` antes de empezar: la sesión en la nube también puede estar trabajando, cada una en su propia rama.

## 3. Estado al 14/12/2026

| Tema | Estado |
|---|---|
| PROD | Desplegado y vacío. Plataforma https://d3mn8k34zrn3aw.cloudfront.net, portal https://d2vpr5ni8b0nya.cloudfront.net. El usuario ya entró como `admin` |
| QA | Apagado. Encender con "QA – Encender" solo si se pide |
| Tickets en revisión | DRA-65 (PROD), DRA-85, DRA-87, DRA-88, DRA-89 y DRA-90 (logo en la pestaña, ya publicado en PROD) |

## 4. La tarea: datos para la demo del cliente en PROD

El cliente verá una demo **en PROD**. Después, PROD se reinicia entero (sección 5).

**Antes de cargar, acordar con el usuario** (no inventar el alcance):
1. Las áreas y tipos de documento: renombrar las tres que vienen de fábrica (Capacitación, Desarrollo Agrario, Administración) o crear otras, desde "Áreas y documentos".
2. Los usuarios de la demo: un Director, un Emisor por área y una Mesa de Partes como mínimo.
3. Cuántos documentos y en qué estados: pendientes, observados, firmados, anulados y una reemisión, para que la pantalla "Indicadores" tenga cifras.

**Reglas de los datos:**
- Parecidos a los reales pero **inventados**: nombres, DNI y empresas ficticios. Nunca datos de personas reales (DRA-67 sigue bloqueado).
- Lo firmado queda en la blockchain hasta el reinicio de PROD: firmar solo lo que haga falta para la demo.
- Las firmas las hace el usuario con la MetaMask del Director. El Director necesita antes el permiso de firma (lo da un administrador del contrato desde la plataforma).
- Para la carga por lista está la plantilla Excel (paso "Beneficiarios" de los tipos de emisión por lista).

**Llevar la cuenta** de lo creado (usuarios, códigos de documento, estados) en un archivo **fuera del repositorio**, para el informe al usuario y para comprobar el reinicio.

## 5. Después de la demo: reiniciar PROD

- Lo decide el usuario: **confirmar con él antes**.
- Va en un **ticket nuevo**. Hay que dejar vacíos la base de datos, el IPFS y la blockchain, y desplegar un contrato nuevo. CloudFront no se toca, así que las direcciones no cambian. Los QR de la demo pasarán a "No válido".
- No dejar un disparador de borrado en PROD: se hace una sola vez, a mano.
- Requiere acceso a AWS. Desde la PC, con `aws login` (perfil propio de la DRA, no el de clipeo). **La cuenta la comparte el proyecto de clipeo: tocar solo recursos `dra-satipo-prod`.** Si no hay acceso, pedírselo a la sesión en la nube.

## 6. Qué no hacer

- No usar el perfil ni el puerto del navegador de otros proyectos (9222 a 9224).
- No cerrar el navegador ni sus pestañas.
- No subir al repositorio capturas con datos de la demo, contraseñas ni claves: el repositorio es público.
- No tocar el capítulo IV de la tesis: es del compañero.
