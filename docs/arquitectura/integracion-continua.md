# Integración continua

- **Tarea Jira:** DRA-43
- **Configuración:** [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
- **Resultados:** pestaña **Actions** del repositorio (https://github.com/Garyn14/TESIS_FERNANDO/actions)

## 1. Propósito

La integración continua (CI) comprueba de forma automática que cada cambio subido al repositorio compila, respeta el formato acordado y pasa sus pruebas. Así `main` siempre queda en un estado funcional y cada incremento del sprint se integra sin errores con los anteriores, que es uno de los criterios de culminación de la sección 3.2.4.5 de la tesis.

## 2. Cuándo se ejecuta

| Evento | Ramas |
|---|---|
| `push` | `main` y cualquier rama que empiece con `DRA-` (por ejemplo `DRA-14-login-por-rol`) |
| `pull_request` | Cualquier pull request hacia el repositorio. Desde la DRA-79, cada historia llega a `main` por un PR: es la ejecución que cuenta, porque incluye SonarQube |

Una ejecución completa tarda unos 2 minutos. Los jobs más lentos son el de la red Besu, que levanta 4 nodos, y el del backend, que levanta un PostgreSQL real para las pruebas.

## 3. Flujo

```mermaid
flowchart LR
    A[git push a main o DRA-*] --> W[GitHub Actions: workflow CI]
    W --> B[Job Backend]
    W --> F[Job Frontend]
    W --> P[Job Portal]
    W --> C[Job Contratos]
    W --> RB[Job Red Besu]
    W --> IP[Job IPFS privado]
    W --> AW[Job Infraestructura AWS]
    W --> CS[Job Revisión estática: contrato y secretos]
    B --> B1[Spotless: formato Java] --> B2[Compilación] --> B3[Pruebas con PostgreSQL 17 en Testcontainers] --> B4[Empaquetado JAR]
    F --> F1[npm ci] --> F2[oxlint] --> F3[Prettier] --> F4[Vitest] --> F5[Build de Vite]
    P --> P1[npm ci] --> P2[oxlint, Prettier, Vitest y build]
    C --> C1[npm ci] --> C2[Prettier + plugin Solidity] --> C3[Compilación Hardhat] --> C4[Pruebas Hardhat]
    RB --> RB1[Generar claves y génesis] --> RB2[Levantar 4 validadores] --> RB3[Esperar bloques] --> RB4[Desplegar PruebaRed y leer evento]
    IP --> IP1[Generar clave de enjambre] --> IP2[Levantar nodo] --> IP3[Subir y recuperar por CID] --> IP4[Prueba de aislamiento]
    AW --> AW0[Plantilla de la cuenta: cfn-lint y pruebas] --> AW1[terraform fmt y validate] --> AW2[terraform test sin AWS] --> AW2b[Función de CloudFront] --> AW3[shellcheck] --> AW3b[Scripts de los disparadores y actionlint] --> AW4[Servidor de AWS en Docker]
    CS --> CS1[Slither sobre el contrato] --> CS2[gitleaks sobre todo el historial] --> CS3[SARIF a la pestaña Security]
    B4 & F5 & P2 --> SQ[Job Revisión estática: SonarQube Cloud, solo main y PR] --> SQ1[Análisis con las clases y la cobertura]
    B4 & F5 & P2 & C4 & RB4 & IP4 & AW4 --> R{¿Los siete en verde?}
    CS3 & SQ1 -. bloquean solo lo grave .-> R
    R -- Sí --> OK[Cambio integrable a main]
    R -- No --> KO[Se corrige en la misma rama]
```

Los siete jobs corren **en paralelo** y son independientes: si falla uno, los otros terminan igual y se ve qué parte del proyecto tiene el problema.

Desde la DRA-78 hay **dos jobs más de revisión estática** (nueve en total). Desde la DRA-79 **bloquean solo lo grave**: una clave nueva, un aviso nuevo medio o alto en el contrato y, en un pull request, un hallazgo nuevo de seguridad o fiabilidad alto o bloqueante; lo demás queda como aviso. El de SonarQube Cloud espera al backend, al frontend y al portal y usa sus artefactos; corre solo en `main` y en los pull requests, porque el plan gratuito no muestra otras ramas (en una rama `DRA-*` aparece omitido). Detalle en [`docs/calidad/README.md`](../calidad/README.md).

## 4. Qué valida cada job

### Backend (Java + Spring Boot)

| Paso | Comando | Qué asegura |
|---|---|---|
| Preparación | `actions/setup-java@v5` (Temurin 21) con caché de Maven | Misma versión de Java que en desarrollo (ADR-001) |
| Formato, compilación y pruebas | `./mvnw -B verify` | **Spotless** falla si el código no sigue el formato de Google Java Format. Compila con Java 21 y ejecuta las pruebas de JUnit. Las pruebas levantan un **PostgreSQL 17 real con Testcontainers**, así se validan las migraciones de Flyway contra el mismo motor que se usa en producción. |

### Frontend (React + Vite)

| Paso | Comando | Qué asegura |
|---|---|---|
| Instalación | `npm ci` | Instala exactamente las versiones de `package-lock.json` |
| Linter | `npm run lint` (oxlint) | Errores comunes de React y TypeScript |
| Formato | `npm run format:check` (Prettier) | Formato uniforme |
| Pruebas | `npm test` (Vitest + Testing Library) | Comportamiento de los componentes |
| Build | `npm run build` | Revisión de tipos de TypeScript y build de producción de Vite |

### Contratos (Hardhat)

| Paso | Comando | Qué asegura |
|---|---|---|
| Instalación | `npm ci` | Versiones exactas de Hardhat y OpenZeppelin |
| Formato | `npm run format:check` | Formato uniforme, incluido Solidity (`prettier-plugin-solidity`) |
| Compilación | `npm run compile` | El contrato compila con Solidity 0.8.30 |
| Pruebas | `npm test` | Pruebas del contrato en la red simulada de Hardhat |

### Red Besu (QBFT, 4 validadores)

Agregado en DRA-45.

| Paso | Comando | Qué asegura |
|---|---|---|
| Generar la red | `plataforma/infra/besu/generar-red.sh` | Claves de 4 validadores, génesis QBFT y lista de nodos permitidos, nuevas en cada ejecución |
| Levantar nodos | `docker compose --profile besu up -d besu-nodo1 … besu-nodo4` | La configuración de `docker-compose.yml` arranca |
| Esperar bloques | Consulta `eth_blockNumber` hasta el bloque 3 (máximo 2 minutos) | El consenso QBFT funciona entre los 4 nodos |
| Prueba de humo | `npm run probar:besu` (`scripts/probar-red-besu.ts`) | `chainId` 20260; 4 validadores; una cuenta nueva **sin saldo** despliega `PruebaRed.sol` y envía una transacción con `gasPrice` 0; el evento se lee y el saldo sigue en 0 (RNF11) |
| Contrato de la plataforma | `npm run probar:registro` (`scripts/probar-registro-besu.ts`) | Agregado en DRA-17: `RegistroDocumentos` se despliega con dos administradores; el Administrador otorga el rol de firmante y el respaldo lo revoca, en la red real y sin saldo |
| Si falla | `docker compose logs` | Deja en el registro los últimos mensajes de los nodos |

### IPFS privado

Agregado en DRA-46.

| Paso | Comando | Qué asegura |
|---|---|---|
| Generar la clave | `plataforma/infra/ipfs/generar-clave.sh` | Clave de enjambre nueva en cada ejecución |
| Levantar el nodo | `docker compose --profile ipfs up -d --wait ipfs` | El nodo arranca en modo privado (`LIBP2P_FORCE_PNET=1`) |
| Prueba de humo | `./ipfs/probar-ipfs.sh` | 0 nodos de arranque y 0 pares; un archivo subido con CIDv1 se recupera idéntico y queda fijado |
| Aislamiento | `./ipfs/probar-aislamiento.sh` | Un nodo sin la clave es rechazado y uno con la misma clave se conecta (RNF03) |
| Si falla | `docker compose logs` | Deja en el registro los últimos mensajes del nodo |

### Revisión estática (DRA-78)

| Job | Paso | Qué asegura |
|---|---|---|
| SonarQube Cloud | `SonarSource/sonarqube-scan-action` con `sonar-project.properties` | Errores, vulnerabilidades, puntos sensibles de seguridad, duplicación, mantenibilidad y cobertura del backend, la plataforma interna, el portal, la infraestructura y las pruebas de punta a punta. Usa las clases y el informe de JaCoCo del job Backend y el `lcov.info` de Vitest de los jobs Frontend y Portal |
| Contrato y secretos | Slither 0.11.6 (solc 0.8.30) | Problemas conocidos de seguridad en el contrato |
| Contrato y secretos | gitleaks 8.30.1 sobre todo el historial | Claves o contraseñas subidas al repositorio en cualquier commit |
| Contrato y secretos | `github/codeql-action/upload-sarif` | Los hallazgos de Slither y gitleaks en la pestaña **Security** (solo en los push) |

Además, los jobs Backend, Frontend y Portal miden la **cobertura**: JaCoCo dentro de `./mvnw verify` y `npm test -- --coverage` con `@vitest/coverage-v8`.

## 5. Cómo leer un resultado

1. En GitHub, abre la pestaña **Actions** o el ícono ✓/✗ que aparece junto a cada commit.
2. Cada ejecución muestra los cinco jobs. Uno en rojo indica qué parte falló.
3. Al entrar al job se ve el paso exacto que falló y su registro.
4. Con **GitHub for Jira** instalado, el estado del build también aparece dentro de cada historia en Jira.

## 6. Qué hacer si falla

Se reproduce en local con el mismo comando del paso que falló y se corrige en la misma rama:

| Falla en | Reproducir | Corrección habitual |
|---|---|---|
| Formato del backend | `./mvnw spotless:check` | `./mvnw spotless:apply` |
| Pruebas del backend | `./mvnw verify` (requiere Docker) | Revisar `target/surefire-reports/` |
| Linter o formato del frontend | `npm run lint` / `npm run format:check` | `npm run format` |
| Pruebas del frontend | `npm test` | — |
| Contratos | `npm run compile` / `npm test` | `npm run format` para el formato |
| Red Besu | `./besu/generar-red.sh` + `docker compose --profile besu up -d` + `npm run probar:besu` | Revisar `docker compose --profile besu logs` |
| IPFS privado | `./ipfs/generar-clave.sh` + `docker compose --profile ipfs up -d` + `./ipfs/probar-ipfs.sh` | Revisar `docker compose --profile ipfs logs` |

Un cambio no se integra a `main` mientras alguno de los jobs esté en rojo.

## 7. Decisiones

| Decisión | Motivo |
|---|---|
| Un solo workflow con tres jobs en paralelo | Es más simple de mantener y da una vista única del estado del proyecto |
| Testcontainers con PostgreSQL 17 en lugar de una base en memoria (H2) | Las migraciones de Flyway y las consultas se prueban contra el mismo motor de producción |
| Maven Wrapper (`mvnw`) | Fija la versión de Maven (3.9.16) sin que haya que instalarla en el runner ni en local |
| `npm ci` con `package-lock.json` | Builds reproducibles con las mismas versiones en CI y en local |
| Compilar el contrato en CI | El compilador de Solidity se descarga en el runner de GitHub. En entornos con la red restringida esa descarga puede estar bloqueada, y la CI queda como la verificación de referencia |
| Actions en `@v5` (`checkout`, `setup-java`, `setup-node`) | Las versiones `@v4` usan Node.js 20, que GitHub marcó como obsoleto |

## 8. Evidencia (para el Capítulo III)

| Fecha | Ejecución | Rama | Resultado |
|---|---|---|---|
| 29/10/2026 | [40792393119](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40792393119) | `DRA-43-estructura-ci` | ✓ Los tres jobs en verde (con avisos de actions obsoletas) |
| 29/10/2026 | [40792574492](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40792574492) | `DRA-43-estructura-ci` | ✓ Los tres jobs en verde, sin avisos, tras actualizar a `@v5` |
| 29/10/2026 | [40797880888](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40797880888) | `DRA-45-red-besu` | ✓ Cuatro jobs en verde, incluido el nuevo job Red Besu |
| 29/10/2026 | [40814310340](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40814310340) | `DRA-46-ipfs-privado` | ✓ Cinco jobs en verde, incluido el nuevo job IPFS privado |
| 29/10/2026 | [40898899824](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40898899824) | `DRA-12-crear-cuentas` | ✓ Cinco jobs en verde con la primera historia (HU01) |
| 29/10/2026 | [40903595082](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40903595082) | `DRA-13-editar-desactivar-cuentas` | ✓ Cinco jobs en verde con HU02 |
| 29/10/2026 | [40913715547](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40913715547) | `DRA-14-inicio-de-sesion` | ✓ Cinco jobs en verde con HU03 (53 pruebas de backend, 31 de frontend) |
| 29/10/2026 | [40928314920](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40928314920) | `DRA-15-cambiar-restablecer-contrasena` | ✓ Cinco jobs en verde con HU04 (63 pruebas de backend, 44 de frontend) |
| 29/10/2026 | [40940857854](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40940857854) | `DRA-16-area-de-usuario` | ✓ Cinco jobs en verde con HU05 (74 pruebas de backend, 49 de frontend) |
| 29/10/2026 | [40944693594](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/40944693594) | `DRA-17-billetera-y-firmante` | ✓ Cinco jobs en verde con HU06: contrato compilado con el compilador oficial, 15 pruebas de Hardhat y RegistroDocumentos probado en la red Besu real (92 pruebas de backend, 59 de frontend) |
| 01/11/2026 | [41333365036](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41333365036) | `DRA-18-tipo-de-documento` | ✓ Cinco jobs en verde con HU07, la primera del Sprint 2 (99 pruebas de backend, 66 de frontend) |
| 01/11/2026 | [41335816519](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41335816519) | `DRA-19-solicitud-de-parte` | ✓ Cinco jobs en verde con HU08: migración V10 de documentos validada contra PostgreSQL 17 real (111 pruebas de backend, 76 de frontend) |
| 01/11/2026 | [41347416010](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41347416010) | `DRA-20-emision-por-lista` | ✓ Cinco jobs en verde con HU09: migración V11 de lotes y lectura de Excel con Apache POI (123 pruebas de backend, 85 de frontend) |
| 03/11/2026 | [41677224185](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41677224185) | `DRA-19-fechas-dia-mes-anio` | ✓ Cinco jobs en verde con la corrección de la revisión del Sprint 2: fechas en día/mes/año (123 pruebas de backend, 90 de frontend) |
| 03/11/2026 | [41743421533](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41743421533) | `DRA-21-por-revisar` | ✓ Cinco jobs en verde con HU10, la primera del Sprint 3: migración V12 y revisión atómica (129 pruebas de backend, 95 de frontend) |
| 03/11/2026 | [41745602040](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41745602040) | `DRA-24-pdf-final` | ✓ Cinco jobs en verde con HU16: PDF final con OpenPDF, QR con ZXing y SHA-256 (135 pruebas de backend, 95 de frontend) |
| 03/11/2026 | [41749276488](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41749276488) | `DRA-25-almacenar-pdf-ipfs` | ✓ Cinco jobs en verde con HU17: migración V13 y PDF final en IPFS, con pruebas del backend contra un nodo Kubo real en Testcontainers (142 pruebas de backend, 97 de frontend) |
| 03/11/2026 | [41753614314](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41753614314) | `DRA-22-firmar-documentos` | ✓ Cinco jobs en verde con HU11: `registrarDocumentos` en el contrato (22 pruebas de Hardhat y 50 documentos en una transacción en la red Besu real), migración V14 y firma con la billetera (154 pruebas de backend, 107 de frontend) |
| 03/11/2026 | [41758193909](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41758193909) | `DRA-23-firmar-lote` | ✓ Cinco jobs en verde con HU12: migración V15, observar y rechazar certificados de un lote y firmar el resto (158 pruebas de backend, 113 de frontend) |
| 04/11/2026 | [41779637849](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41779637849) | `DRA-26-sincronizar-blockchain` | ✓ Cinco jobs en verde con HU18, la última del Sprint 3: migración V16 y sincronización con los eventos del contrato (164 pruebas de backend, 113 de frontend) |
| 04/11/2026 | [41784094378](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41784094378) | `DRA-27-observar-documento` | ✓ Cinco jobs en verde con HU13, la primera del Sprint 4: observar un documento y migración V17 (168 pruebas de backend, 114 de frontend) |
| 04/11/2026 | [41786330073](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41786330073) | `DRA-28-rechazar-documento` | ✓ Cinco jobs en verde con HU14: rechazar un documento (171 pruebas de backend, 115 de frontend) |
| 04/11/2026 | [41789172913](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41789172913) | `DRA-29-corregir-y-reenviar` | ✓ Cinco jobs en verde con HU15: corregir y reenviar un observado, migración V18 (175 pruebas de backend, 120 de frontend) |
| 04/11/2026 | [41793444955](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41793444955) | `DRA-30-anular-documento` | ✓ Cinco jobs en verde con HU29: anular un documento firmado, `anularDocumento` en el contrato y migración V19 (25 pruebas del contrato, 181 de backend, 124 de frontend) |
| 04/11/2026 | [41841771480](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41841771480) | `DRA-31-reemitir-documento` | ✓ Cinco jobs en verde con HU30: reemitir un documento firmado, `registrarReemisiones` en el contrato (50 reemisiones en una transacción en Besu) y migración V20 (28 pruebas del contrato, 186 de backend, 130 de frontend). El primer intento se canceló porque el paso del contrato en Besu quedó colgado sin salida (antes había tardado 14 s); el segundo intento pasó completo |
| 04/11/2026 | [41897054361](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41897054361) | `DRA-43-timeout-ci` | ✓ Cinco jobs en verde con límite de tiempo: `timeout-minutes` de 10 a 15 por job y de 5 en los dos pasos que usan la red Besu, para que un cuelgue falle rápido en lugar de consumir hasta 6 horas |
| 05/11/2026 | [41967370698](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41967370698) | `DRA-34-comprobar-autenticidad` | ✓ Cinco jobs en verde con HU21, la primera del Sprint 5: comprobación de autenticidad con el contrato y el PDF en IPFS, y su API pública (191 pruebas de backend, 130 de frontend, 28 del contrato) |
| 05/11/2026 | [41969603568](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41969603568) | `DRA-32-verificar-con-qr` | ✓ **Seis** jobs en verde con HU19: portal público de verificación (job nuevo "Portal (React + Vite)"), la ruta del QR y el documento verificado (192 pruebas de backend, 6 del portal, 130 de frontend, 28 del contrato) |
| 05/11/2026 | [41972278652](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/41972278652) | `DRA-33-verificar-con-codigo` | ✓ Seis jobs en verde con HU20, la última del Sprint 5: verificación con el código y límite de 10 consultas por minuto por IP con Bucket4j (195 pruebas de backend, 11 del portal, 130 de frontend, 28 del contrato) |
| 08/11/2026 | [42438087410](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42438087410) | `DRA-35-buscar-documentos` | ✓ Seis jobs en verde con HU22, la primera del Sprint 6: Buscar documentos para Mesa de Partes, por nombre, DNI, código, expediente o lote y con filtros por estado (205 pruebas de backend, 11 del portal, 139 de frontend, 28 del contrato) |
| 08/11/2026 | [42439796088](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42439796088) | `DRA-36-estado-de-un-documento` | ✓ Seis jobs en verde con HU23: ficha de un documento para Mesa de Partes, con su estado explicado, sus datos básicos y las reemisiones enlazadas (211 pruebas de backend, 11 del portal, 153 de frontend, 28 del contrato) |
| 08/11/2026 | [42441312094](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42441312094) | `DRA-37-historial-y-auditoria` | ✓ Seis jobs en verde con HU24: historial con fecha, hora y responsable y detalle técnico de auditoría plegado, en la ficha del documento (217 pruebas de backend, 11 del portal, 161 de frontend, 28 del contrato) |
| 08/11/2026 | [42443272623](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42443272623) | `DRA-38-descargar-o-imprimir` | ✓ Seis jobs en verde con HU25: ver, descargar e imprimir el PDF firmado comprobado con la blockchain, duplicados en el historial (V21) y filtro Listos para entregar (224 pruebas de backend, 11 del portal, 168 de frontend, 28 del contrato) |
| 08/11/2026 | [42444614347](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42444614347) | `DRA-39-aviso-pendiente-al-director` | ✓ Seis jobs en verde con HU26: avisos dentro de la plataforma (V22) y aviso al Director de cada documento o lote pendiente, con la campana del encabezado (230 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42446007661](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42446007661) | `DRA-40-avisos-al-area` | ✓ Seis jobs en verde con HU27: avisos de firmado, observado, rechazado y anulado al Área encargada, con el motivo y un solo aviso por lote (V23) (236 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42448485785](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42448485785) | `DRA-41-avisos-a-mesa-de-partes` | ✓ Seis jobs en verde con HU28, la última del Sprint 6: avisos Listo para entregar y Rechazado (con expediente y motivo) a Mesa de Partes (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42483487092](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42483487092) | `DRA-49-dependabot` | ✓ Seis jobs en verde con DRA-49: configuración de Dependabot y nota sobre las pruebas con Besu, sin cambios de código (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42485036386](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42485036386) | `DRA-50-actualizaciones-dependabot` | ✓ Seis jobs en verde con DRA-50: primeras actualizaciones de Dependabot (acciones de la CI, hardhat, menores del backend, del frontend y del portal, jsdom 31) y el formato del Spotless 3.11. Pruebas de punta a punta de los Sprints 1 a 6 con 32, 23, 34, 32, 17 y 30 pasos (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42489409504](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42489409504) | `DRA-51-plantilla-qa` | ✓ **Siete jobs** en verde con DRA-51: plantilla de QA en AWS con Terraform y el nuevo job "Infraestructura AWS (Terraform y servidor)", con 6 pruebas de la plantilla (`terraform test`, sin cuenta de AWS) y 16 comprobaciones del servidor en Docker (nginx, `/rpc`, HU20 y persistencia). El mensaje del commit dice 17 comprobaciones por error: el registro muestra 16 (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42492338983](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42492338983) | `DRA-54-cloudfront` | ✓ Siete jobs en verde con DRA-54: CloudFront para QA. En el job Infraestructura AWS: 9 pruebas de la plantilla (`terraform test`), 4 de la función de rutas del portal (`node --test`) y 16 comprobaciones del servidor. Fuera de la CI, los Sprints 1 a 6 contra el servidor de AWS en Docker detrás de un CloudFront simulado: 32, 23, 34, 32, 17 y 30 pasos, más 7 comprobaciones de CloudFront y del aviso de apagado (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42500364211](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42500364211) | `DRA-52-disparadores-qa` | ✓ Siete jobs en verde con DRA-52: disparadores QA – Encender, Apagar y Destruir. En el job Infraestructura AWS: 9 pruebas de la plantilla, 4 de la función del portal, 15 comprobaciones de los scripts de los disparadores con un `aws` simulado, actionlint sin observaciones y 16 comprobaciones del servidor (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42501095760](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42501095760) | `DRA-53-cuenta-y-presupuesto` | ✓ Siete jobs en verde con DRA-53: plantilla de la cuenta (OIDC, bucket del estado y presupuesto) y guía de despliegue. En el job Infraestructura AWS: cfn-lint y 10 pruebas de la plantilla de la cuenta, 10 pruebas de la plantilla de Terraform, 4 de la función del portal, los scripts de los disparadores y el servidor en Docker (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42507905036](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42507905036) | `DRA-55-region-us-east-2` | ✓ Siete jobs en verde con DRA-55: QA en us-east-2 y guía para la cuenta de la experiencia nueva de AWS. El primer intento no arrancó porque se agotaron los 2 000 minutos mensuales de Actions del plan gratuito para repositorios privados. Se volvió a ejecutar tras hacer **público** el repositorio, donde los minutos son gratuitos (10 pruebas de la plantilla de la cuenta, 10 de Terraform, 4 de la función del portal, scripts de los disparadores y servidor en Docker; 240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42514223997](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42514223997) | `DRA-56-acceso-github-iam` | ✓ Siete jobs en verde con DRA-56: acceso de GitHub con un usuario de IAM en lugar de OIDC. En el job Infraestructura AWS: 11 pruebas de la plantilla de la cuenta (cfn-lint sin observaciones), 10 de Terraform, 4 de la función del portal, scripts de los disparadores y servidor en Docker (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42515883755](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42515883755) | `DRA-56-acceso-github-iam` | ✓ Siete jobs en verde con la corrección de los disparadores: el primer **QA – Encender** real ([42515701053](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42515701053)) falló porque los pasos corrían en `plataforma/` antes de descargar el código. Ahora el primer paso de cada flujo es la descarga, y `probar-acciones.sh` lo comprueba (18 comprobaciones; 240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42516408557](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42516408557) | `DRA-56-acceso-github-iam` | ✓ Siete jobs en verde con la segunda corrección del primer encendido. El encendido [42516176672](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42516176672) falló porque AWS rechazó una descripción con tildes, y porque el plan gratuito no permite el t4g.medium. Hay una nueva prueba de Terraform, `descripciones_que_acepta_aws`, con 11 pruebas en total (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42518732294](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42518732294) | `DRA-56-acceso-github-iam` | ✓ Siete jobs en verde con la tercera corrección del primer encendido: créditos de CPU `unlimited` y más margen para que arranque Besu. En el encendido [42517577853](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42517577853) el servidor arrancó sin créditos y quedó limitado al 20 % (11 pruebas de Terraform; 240 de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 08/11/2026 | [42522889153](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42522889153) | `DRA-57-guion-qa` | ✓ Siete jobs en verde con DRA-57: guion de pruebas de punta a punta en QA. Es un cambio solo de documentación (240 pruebas de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 11/11/2026 | [42963593056](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42963593056) | `DRA-64-apagado-fuera-de-horario` | ✓ Siete jobs en verde con DRA-64: el apagado programado de QA pasa a las 00:17 de Lima y no apaga fuera de la madrugada. Las comprobaciones de los disparadores suben de 18 a 26; las del servidor siguen en 16 (11 pruebas de Terraform, 11 de la plantilla de la cuenta y 4 de la función de CloudFront; 240 de backend, 11 del portal, 180 de frontend, 28 del contrato) |
| 11/11/2026 | [42968075589](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42968075589) | `DRA-59-renombrar-roles` | ✓ Siete jobs en verde con DRA-59 (Sprint 7): los roles se llaman "Emisor de área" y "Mesa de Partes" (migración V24). El backend pasa de 240 a 241 pruebas por la prueba nueva de los nombres de los roles (11 del portal, 180 de frontend, 28 del contrato; infraestructura sin cambios: 11 de Terraform, 11 de la cuenta, 4 de CloudFront, 26 de los disparadores y 16 del servidor) |
| 11/11/2026 | [42971967758](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/42971967758) | `DRA-60-areas-y-documentos` | ✓ Siete jobs en verde con DRA-60 (Sprint 7): pantalla "Áreas y documentos" (migración V25) y la corrección y la reemisión validan con el tipo del propio documento. El backend pasa de 241 a 249 pruebas (`ConfiguracionDeAreasTest` y `TipoQuitadoDelAreaTest`) y el frontend, de 180 a 186 (`PaginaAreas.test.tsx`); portal 11 y contrato 28; infraestructura sin cambios (11 de Terraform, 11 de la cuenta, 4 de CloudFront, 26 de los disparadores y 16 del servidor) |
| 11/11/2026 | [43039211874](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43039211874) | `DRA-61-gestionar-areas` | ✓ Siete jobs en verde con DRA-61 (Sprint 7): crear, renombrar, deshabilitar y reactivar áreas (migración V26). El backend pasa de 249 a 260 pruebas (`GestionDeAreasTest` y `AreaDeshabilitadaTest`) y el frontend, de 186 a 191 (`PaginaAreas.test.tsx`); portal 11 y contrato 28; infraestructura sin cambios (11 de Terraform, 11 de la cuenta, 4 de CloudFront, 26 de los disparadores y 16 del servidor). La ejecución anterior ([43038284554](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43038284554)) falló en `AreaDeUsuarioTest`: según el orden de las clases, las áreas creadas por las pruebas seguían activas; ahora quedan deshabilitadas al restaurar |
| 11/11/2026 | [43052543667](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43052543667) | `DRA-58-mesa-de-partes-de-area` | ✓ Siete jobs en verde con DRA-58 (Sprint 7): rol "Mesa de Partes de área" y la columna `rol.limitado_al_area` (migración V27). El backend pasa de 260 a 266 pruebas (`MesaDePartesDeAreaTest`) y el frontend, de 191 a 192 (`FormularioCuenta.test.tsx`); portal 11 y contrato 28; infraestructura sin cambios (11 de Terraform, 11 de la cuenta, 4 de CloudFront, 26 de los disparadores y 16 del servidor) |
| 11/11/2026 | [43076723574](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43076723574) | `DRA-62-vigencia-de-documentos` | ✓ Siete jobs en verde con DRA-62 (Sprint 7): vigencia opcional por tipo de documento, con la fecha impresa en el PDF y contrastada al verificar (migración V28). El backend pasa de 266 a 272 pruebas (`VigenciaDeDocumentosTest`), el frontend de 192 a 199 y el portal de 11 a 13; contrato 28; infraestructura sin cambios (11 de Terraform, 11 de la cuenta, 4 de CloudFront, 26 de los disparadores y 16 del servidor) |
| 13/11/2026 | [43363379389](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43363379389) | `DRA-66-respaldos` | ✓ Siete jobs en verde con DRA-66 (Sprint 8): copia diaria del disco con Data Lifecycle Manager detrás del interruptor `respaldos_activos` (apagado), volcado de PostgreSQL y disparadores para respaldar y restaurar. Infraestructura: Terraform pasa de 11 a 14 pruebas, la cuenta de 11 a 12, los disparadores de 26 a 45 comprobaciones y el servidor de 16 a 19; CloudFront 4. Sin cambios en backend 272, frontend 199, portal 13 y contrato 28 |
| 13/11/2026 | [43365027715](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43365027715) | `DRA-66-respaldos` | ✓ Siete jobs en verde con el ajuste de DRA-66 encontrado en QA: "Respaldar ahora" fallaba porque el disco ya trae la etiqueta `Ambiente` y AWS rechaza la repetida. Las copias llevan ahora sus propias etiquetas, y los disparadores de respaldos usan `shell: bash` (con `pipefail`), porque el error quedaba oculto tras `| tee`. Terraform 14 (con una comprobación más de las etiquetas), cuenta 12, CloudFront 4, disparadores de 45 a 46 comprobaciones y servidor 19; backend 272, frontend 199, portal 13 y contrato 28 |
| 14/11/2026 | [43439220037](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43439220037) | `DRA-68-monitoreo` | ✓ Siete jobs en verde con DRA-68 (Sprint 8): vigilante del servidor, alarmas de CloudWatch y regla de copias fallidas detrás del interruptor `monitoreo_activo` (apagado), y tema de alertas en la cuenta. Infraestructura: Terraform de 14 a 18 pruebas, la cuenta de 12 a 14, el servidor de 19 a 27 comprobaciones (el vigilante con cada parte detenida); disparadores 46 y CloudFront 4. Sin cambios en backend 272, frontend 199, portal 13 y contrato 28 |
| 14/11/2026 | [43441320683](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43441320683) | `DRA-68-monitoreo` | ✓ Siete jobs en verde con el ajuste de DRA-68 encontrado en QA: el vigilante corre cada minuto y no cada 5, porque con ventanas de 5 minutos un retraso de segundos dejaba una vacía y la alarma de la plataforma la contaba como falla. Mismas cantidades: Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27; backend 272, frontend 199, portal 13 y contrato 28 |
| 14/11/2026 | [43619753637](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43619753637) | `DRA-70-como-verificar` | ✓ Siete jobs en verde con DRA-70 (Sprint 8): guía "¿Cómo verificar un documento?" en el portal (`/como-verificar`). El portal pasa de 13 a 20 pruebas (`ayuda/ComoVerificar.test.tsx` y el enlace desde "Documento no válido"); backend 272, frontend 199 y contrato 28; infraestructura sin cambios (Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27). La ejecución anterior ([43619262197](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43619262197)) falló en el formato del portal: un archivo sin Prettier |
| 14/11/2026 | [43621453585](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43621453585) | `DRA-71-preguntas-frecuentes` | ✓ Siete jobs en verde con DRA-71 (Sprint 8): preguntas frecuentes del portal (`/preguntas-frecuentes`, 15 preguntas en tres grupos). El portal pasa de 20 a 28 pruebas (`ayuda/PreguntasFrecuentes.test.tsx`); backend 272, frontend 199 y contrato 28; infraestructura sin cambios (Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27) |
| 14/11/2026 | [43623215214](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43623215214) | `DRA-75-manual-general` | ✓ Siete jobs en verde con DRA-75 (Sprint 8): manual de usuario general (versión 1) en la plataforma, con `react-markdown` y `remark-gfm`. El frontend pasa de 199 a 205 pruebas (`ayuda/Manual.test.tsx`, que también compara las negritas del manual con los textos de las pantallas); portal 28, backend 272 y contrato 28; infraestructura sin cambios (Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27) |
| 14/11/2026 | [43627117530](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43627117530) | `DRA-74-guia-de-operacion` | ✓ Siete jobs en verde con DRA-74 (Sprint 8): guía de operación del Administrador en la plataforma. El frontend pasa de 205 a 212 pruebas (`ayuda/GuiaDeOperacion.test.tsx`, que compara los nombres de los disparadores con `.github/workflows` y comprueba que la guía no tiene claves ni correos); portal 28, backend 272 y contrato 28; infraestructura sin cambios (Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27). La ejecución anterior ([43626951698](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43626951698)) también pasó; esta incluye el ajuste de la prueba de punta a punta |
| 14/11/2026 | [43634466438](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43634466438) | `DRA-76-autoria-del-repositorio` | ✓ Siete jobs en verde con DRA-76: historial reescrito con Garyn Huarhuachi como autor y committer, sin líneas de coautoría (el contenido de los 306 commits no cambió), `CLAUDE.md` con la nueva regla de autoría y el commit citado en el acta del Sprint 2 con su nuevo identificador. Sin cambios en las pruebas: backend 272, frontend 212, portal 28 y contrato 28; Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27 |
| 14/11/2026 | [43645912775](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43645912775) | `DRA-78-revision-estatica` | ✓ Ocho jobs en verde y el de SonarQube Cloud omitido, como corresponde en una rama `DRA-*` (DRA-78). Nuevos: cobertura con JaCoCo y `@vitest/coverage-v8` (backend 90,7 % de líneas medido en local; frontend 90,05 % y portal 90,78 % de líneas, del registro) y el job "Revisión estática (contrato y secretos)": Slither con 5 avisos en el contrato y gitleaks con 3 coincidencias en el historial, a clasificar en la medición inicial. La primera ejecución de la rama ([43645342153](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43645342153)) analizó con SonarQube Cloud (`ANALYSIS SUCCESSFUL`: el token y la configuración funcionan), pero el plan gratuito no muestra otras ramas que `main`, así que el job pasó a correr solo en `main` y en los PR. Duración: 3 min 22 s en la rama (antes 3 min 39 s, sin cambio apreciable); con SonarQube, 4 min 29 s (el job tarda 1 min 50 s después del backend). Sin cambios en las pruebas: backend 272, frontend 212, portal 28 y contrato 28; Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27 |
| 14/11/2026 | [43646320191](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43646320191) | `main` | ✓ Nueve jobs en verde tras fusionar la DRA-78. Primer análisis de `main` en SonarQube Cloud (`ANALYSIS SUCCESSFUL`): 23 449 líneas, cobertura 88,3 %, 107 hallazgos; gitleaks con 3 coincidencias y Slither con 5 avisos, todos clasificados en `docs/calidad/medicion-inicial.md`. Duración: 5 min 47 s (el job de SonarQube, 2 min 20 s después del backend). Sin cambios en las pruebas: backend 272, frontend 212, portal 28 y contrato 28 |
| 14/11/2026 | [43650742016](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43650742016) | `DRA-80-clasificar-falsos-positivos` | ✓ Ocho jobs en verde y SonarQube omitido en la rama (DRA-80). Con las exclusiones justificadas, Slither pasa de 5 avisos a **0** (`slither.db.json`) y gitleaks de 3 coincidencias a **0** (`.gitleaksignore`). Las 20 exclusiones de `sonar-project.properties` se comprueban en el análisis de `main`. Duración: 4 min 2 s. Sin cambios en las pruebas: backend 272, frontend 212, portal 28 y contrato 28; Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27 |
| 14/11/2026 | [43651154555](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43651154555) | `main` | ✓ Nueve jobs en verde tras fusionar la DRA-80. SonarQube muestra **12 hallazgos abiertos**, exactamente los reales de la medición inicial (antes 107); Slither y gitleaks en 0. Pruebas sin cambios |
| 14/11/2026 | [43651423512](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43651423512) | `DRA-81-ajustes-revision-estatica` | ✓ Ocho jobs en verde y SonarQube omitido en la rama (DRA-81): `Textos` sin expresiones regulares, *records* `PdfFinal` y `Comprobacion` que comparan el contenido del PDF, y ajustes en `e2e/sprint6.cjs` y `infra/aws/pruebas/cloudfront.cjs`. **Backend 277** (5 pruebas nuevas: `TextosTest` 3 y `PdfFinalTest` 2); frontend 212, portal 28 y contrato 28; Terraform 18, cuenta 14, CloudFront 4, disparadores 46 y servidor 27. Duración: 4 min 26 s. La regresión del Sprint 6 en local pasó con sus 30 pasos |
| 14/11/2026 | [43651865765](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43651865765) | `main` | ✓ Nueve jobs en verde tras fusionar la DRA-81. SonarQube pasa de 12 a **3 hallazgos abiertos** (los de la DRA-82). Backend 277 |
| 14/11/2026 | [43652049553](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43652049553) | `DRA-82-buckets-solo-https` | ✓ Ocho jobs en verde y SonarQube omitido en la rama (DRA-82): cada bucket niega todo acceso sin HTTPS. **Terraform 19** (nueva: `buckets_solo_https`); backend 277, frontend 212, portal 28 y contrato 28; cuenta 14, CloudFront 4, disparadores 46 y servidor 27. Duración: 3 min 45 s |
| 14/11/2026 | [43652415219](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43652415219) | `main` | ✓ Nueve jobs en verde tras fusionar la DRA-82, pero **SonarQube seguía marcando los 3 buckets**: la regla terraform:S6249 no sigue una política generada con `for_each` sobre un mapa |
| 14/11/2026 | [43653054841](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43653054841) | `DRA-82-buckets-solo-https` | ✓ Ocho jobs en verde y SonarQube omitido en la rama (DRA-82, ajuste): una política explícita por bucket, con el mismo contenido. Terraform 19, backend 277, frontend 212, portal 28 y contrato 28 |
| 14/11/2026 | [43653460612](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43653460612) | `main` | ✓ Nueve jobs en verde tras el ajuste de la DRA-82. **SonarQube: 0 hallazgos abiertos** (eran 107 en la medición inicial); Slither y gitleaks en 0. Backend 277 y Terraform 19 |
| 14/11/2026 | [43655076104](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43655076104) | PR #17 `DRA-79-bloquear-lo-grave` | ✗ Primera ejecución con la revisión estática bloqueante (DRA-79). gitleaks marcó `curl -u` con la variable del secreto en el script de SonarQube (`curl-auth-user`): falso positivo, corregido mandando el token en un encabezado y con su huella en `.gitleaksignore` |
| 14/11/2026 | [43655120576](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43655120576) | PR #18 `DRA-79-ensayo-bloqueo` (ensayo) | ✗ **Ensayo esperado en rojo:** gitleaks detectó la clave falsa sembrada y SonarQube la inyección de SQL sembrada (`javasecurity:S3649`); el umbral "Sonar way" solo avisó |
| 14/11/2026 | [43655545568](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43655545568) | PR #18 `DRA-79-ensayo-bloqueo` (ensayo) | ✗ Ensayo tras quitar lo sembrado: SonarQube en verde; gitleaks sigue en rojo porque la clave quedó en el historial de la rama (una clave subida a un repositorio público ya está expuesta). El PR se cerró sin fusionar |
| 14/11/2026 | [43655513560](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43655513560) | PR #17 `DRA-79-bloquear-lo-grave` | ✓ Nueve jobs en verde en el pull request (DRA-79): SonarQube "umbral OK, 0 hallazgos graves", gitleaks sin hallazgos, Slither en 0 y los 5 casos de `probar-revisar-sonarqube.sh`. Backend 277, frontend 212, portal 28 y contrato 28; Terraform 19, cuenta 14, CloudFront 4, disparadores 46 y servidor 27. Duración: 4 min 32 s |
| 15/11/2026 | [43656001563](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43656001563) | `main` | ✓ Nueve jobs en verde tras fusionar la DRA-79 con fast-forward (GitHub marcó el PR #17 como fusionado). SonarQube en `main`: "umbral OK, 0 hallazgos graves", sin bloquear |
| 15/11/2026 | [43742622338](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/43742622338) | PR #19 `DRA-83-alertas-de-dependencias` | ✓ Nueve jobs en verde (DRA-83, solo documentación: las alertas de Dependabot clasificadas). SonarQube "umbral OK, 0 hallazgos graves" y gitleaks sin hallazgos. Pruebas sin cambios: backend 277, frontend 212, portal 28 y contrato 28 |
| 13/12/2026 | [49071501115](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49071501115) | PR #34 `DRA-82-corregir-apagado` | ✓ Nueve jobs en verde. Corrige el apagado de QA, que fallaba desde la DRA-82 al desconectar CloudFront ("Moved resource instances excluded by targeting"). SonarQube "umbral OK, 0 hallazgos graves" y gitleaks sin hallazgos. Pruebas sin cambios: backend 277, frontend 212, portal 28 y contrato 28. Duración: 5 min 21 s |
| 13/12/2026 | [49076057420](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49076057420) | PR #35 `DRA-87-indicadores` | ✓ Nueve jobs en verde, pero SonarQube con el umbral en ERROR (no bloquea): 6 avisos medios `java:S2077` por consultas SQL armadas al concatenar el filtro. Se corrigieron en el mismo PR. Pruebas: backend 287 (+10), frontend 222 (+10), portal 28 y contrato 28. Duración: 5 min 7 s |
| 13/12/2026 | [49076740939](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49076740939) | PR #35 `DRA-87-indicadores` | ✓ Nueve jobs en verde. Indicadores de gestión y tiempos (DRA-87), con las consultas como texto fijo. SonarQube "umbral OK, 0 hallazgos graves" y 0 hallazgos abiertos en el PR; gitleaks sin hallazgos. Pruebas: backend 287, frontend 222, portal 28 y contrato 28. Duración: 5 min 27 s |
| 13/12/2026 | [49078311507](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49078311507) | PR #36 `DRA-88-verificaciones` | ✓ Nueve jobs en verde. Registro e indicadores de las verificaciones públicas (DRA-88). SonarQube "umbral OK, 0 hallazgos graves" y 0 hallazgos abiertos en el PR; gitleaks sin hallazgos. Pruebas: backend 295 (+8), frontend 225 (+3), portal 28 y contrato 28. Duración: 4 min 18 s |
| 13/12/2026 | [49120414747](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49120414747) | PR #37 `DRA-89-validacion-po` | ✓ Nueve jobs en verde. Registro de la validación del PO de los Sprints 3 a 8 (DRA-89), solo documentación. Pruebas: backend 295, frontend 225, portal 28 y contrato 28 (sin cambios). Duración: 4 min 22 s |
| 14/12/2026 | [49228521907](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49228521907) | PR #38 `DRA-48-traspaso-tesis` | ✓ Nueve jobs en verde. Traspaso de la revisión de la tesis en `docs/tesis/` y `CLAUDE.md`, solo documentación. Pruebas: backend 295, frontend 225, portal 28 y contrato 28 (sin cambios). Duración: 4 min 15 s |
| 14/12/2026 | [49231440657](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49231440657) | PR #39 `DRA-65-prod` | ✓ Nueve jobs en verde. PROD en AWS, fase 1 (DRA-65): raíz de Terraform de PROD validada en la CI y disparadores de PROD comprobados con el `aws` simulado. Pruebas: backend 295, frontend 225, portal 28 y contrato 28 (sin cambios). Duración: 4 min 26 s |
| 14/12/2026 | [49238338243](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49238338243) | PR #39 `DRA-65-prod` | ✓ Nueve jobs en verde. PROD usa el ambiente `qa` de GitHub en la fase 1 (DRA-65), solo disparadores y documentación. Pruebas: backend 295, frontend 225, portal 28 y contrato 28 (sin cambios). Duración: 5 min 18 s |
| 14/12/2026 | [49241726586](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49241726586) | PR #40 `DRA-65-evidencia` | ✓ Nueve jobs en verde en el segundo intento: en el primero, SonarQube falló porque Maven no pudo descargar un plugin (falla de red, no del cambio); se volvió a ejecutar solo ese job. Evidencia del despliegue de PROD, solo documentación. Pruebas: backend 295, frontend 225, portal 28 y contrato 28 (sin cambios). Duración: 8 min 34 s |
| 14/12/2026 | [49282888405](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49282888405) | PR #41 `DRA-90-favicon` | ✓ Nueve jobs en verde. Logo de la DRA en la pestaña de la plataforma y del portal (DRA-90), con una prueba nueva en cada uno. Pruebas: backend 295, frontend 227 (+2), portal 30 (+2) y contrato 28. Duración: 4 min 20 s |
| 14/12/2026 | [49288096703](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49288096703) | PR #42 `DRA-65-navegador-de-pruebas` | ✓ Nueve jobs en verde. Guía del navegador de pruebas, solo documentación. Pruebas: backend 295, frontend 227, portal 30 y contrato 28 (sin cambios). Duración: 11 min 12 s |
| 14/12/2026 | [49291093753](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49291093753) | PR #42 `DRA-65-navegador-de-pruebas` | ✓ Nueve jobs en verde. Traspaso a la sesión local (`docs/tesis/SESION-LOCAL.md`) y aviso de Git Bash en la guía del navegador, solo documentación. Pruebas sin cambios. Duración: 4 min 55 s |
| 14/12/2026 | [49356303768](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49356303768) | PR #44 `DRA-91-dominio-prod` | ✓ Nueve jobs en verde en el segundo intento: en el primero, SonarQube falló porque Maven no pudo resolver un plugin (falla de red, no del cambio); se volvió a ejecutar solo ese job. Dominio `drasatipo.org.pe` en PROD, fase 1 (certificado de ACM): el módulo de Terraform acepta dominio y certificado, con 3 pruebas nuevas (22 en total, todas pasan). Pruebas: backend 295, frontend 227, portal 30 y contrato 28 (sin cambios). Duración: unos 10 min con el reintento |
| 14/12/2026 | [49382737007](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49382737007) | PR #45 `DRA-91-dominio-fase-2` | ✓ Nueve jobs en verde. Dominio `drasatipo.org.pe` en PROD, fase 2: `dominio_activo = true` (los CNAME de validación del certificado ya están en el DNS de la RCP). Sin código nuevo. Pruebas: backend 295, frontend 227, portal 30, contrato 28 y Terraform 22 (sin cambios). Duración: unos 5 min. |

## 9. Pendientes

- ~~Instalar **GitHub for Jira**~~: instalado el 29/10/2026 (DRA-43).
- Pruebas de integración del backend contra Besu e IPFS:
  - **IPFS:** cubierto desde HU17, con un nodo Kubo real en Testcontainers, dentro del job Backend.
  - **Besu:** en la CI, el backend usa un contrato simulado (`ContratoFalso`). `ContratoRegistroWeb3jTest` lee recibos de transacción sin red, y el job "Red Besu (QBFT, 4 validadores)" solo comprueba que la red levanta y produce bloques.
  - La integración real con Besu (firmas, anulaciones, reemisiones y verificación, con transacciones de la billetera del Director) se prueba en las **pruebas de punta a punta** de los Sprints 3 a 6, que corren localmente con `./e2e/regresion.sh N` y no en la CI.
  - **Pendiente:** llevar a la CI una prueba de punta a punta contra la red Besu. Es costosa (unos 5 minutos por ejecución) y por ahora se registra en la evidencia de cada historia.
- ~~Agregar análisis de dependencias vulnerables (Dependabot)~~: agregado el 08/11/2026 (DRA-49) en `.github/dependabot.yml`. Cada lunes revisa las dependencias del backend (Maven), del frontend, el portal, los contratos y las pruebas de punta a punta (npm), las acciones de la CI y las imágenes de Docker de `plataforma/infra`. Las **alertas de seguridad** (dependencias vulnerables) no dependen de este archivo: se activan en GitHub, en *Settings → Code security → Dependabot alerts* y *Dependabot security updates*. Esa activación la hace el dueño del repositorio. Cada actualización que propone se revisa e integra por separado, con la CI en verde y, si toca el PDF, el QR o el portal, con las pruebas de punta a punta. `@types/node` se mantiene en la versión de Node 22. Las primeras 13 solicitudes se resolvieron en DRA-50: 7 aceptadas, 3 cerradas (@types/node) y 3 pospuestas hasta después de la validación del PO (OpenPDF 3, Apache POI 6 y TypeScript 7).
