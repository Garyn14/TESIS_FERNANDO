# DRA-65 · Ambiente de producción en AWS (fase 1)

**Fecha:** 14/12/2026. **Estado:** desplegado y funcionando.

## Qué se construyó

- Raíz de Terraform `plataforma/infra/aws/prod/`, con el mismo módulo que QA: t4g.medium, disco de 30 GB, **encendido las 24 horas**, respaldos diarios y monitoreo encendidos.
- Disparadores `PROD – Desplegar`, `PROD – Respaldar` y `PROD – Restaurar` (PR #39). No hay disparador para apagar ni destruir PROD.
- En la fase 1 usan el ambiente `qa` de GitHub (misma clave, sin aprobación previa), por decisión del equipo.
- La billetera del Director **no** se crea ni se guarda en PROD: el Director firma con su propia MetaMask.

## Direcciones de PROD

| Sitio | Dirección |
|---|---|
| Plataforma interna | https://d3mn8k34zrn3aw.cloudfront.net |
| Portal público | https://d2vpr5ni8b0nya.cloudfront.net |

Son fijas mientras no se destruya el ambiente. El dominio de la DRA se agregará después a las mismas distribuciones, sin romper los QR ya emitidos.

## Cómo se comprobó

| Comprobación | Resultado |
|---|---|
| `PROD – Desplegar`, ejecución 49239971102 | Correcta, todos los pasos (unos 8,5 minutos) |
| Plataforma: página de inicio y `/api/salud` | 200; `{"estado":"ok"}` |
| Plataforma: `/rpc` (Besu, para MetaMask) | 200 |
| Portal: verificación de un código inventado | 200, resultado "No válido" |
| Portal: `/rpc` | 403 (correcto: el portal no lo expone) |
| Billeteras en Parameter Store | Solo las dos de administrador del contrato; ninguna del Director |
| Alarmas `dra-satipo-prod` (5) | Todas en OK |
| Copia diaria del disco (DLM) | Activa |
| Suscripción del correo a `dra-satipo-alertas` | Confirmada |
| QA | Apagado (ejecución 49237740609) |

## Capturas

| | |
|---|---|
| ![Inicio de sesión de la plataforma](01-plataforma-inicio-de-sesion.png) | Inicio de sesión de la plataforma en PROD |
| ![Portada del portal](02-portal-portada.png) | Portada del portal público en PROD |
| ![Código no válido](03-portal-codigo-no-valido.png) | Verificación de un código inventado: "No válido" |

## Ajustes encontrados

- El tema de alertas no tenía ninguna suscripción (la confirmación había vencido): se volvió a suscribir y ya está confirmada. El asunto de cada alerta dice `dra-satipo-prod` o `dra-satipo-qa`.
- La alarma "La plataforma no responde" queda en ALARM unos minutos al crearse, mientras el servidor arranca; volvió a OK sola.

## Lo que falta (a cargo del usuario)

1. Primer ingreso como `admin` con la contraseña de Parameter Store (`/dra-satipo/prod/PLATAFORMA_ADMIN_CONTRASENA`) y crear un segundo Administrador.
2. Importar en MetaMask la billetera de administrador del contrato (`/dra-satipo/prod-billeteras/`).
3. Que el Director cree su propia MetaMask y darle el permiso de firma desde la plataforma.
