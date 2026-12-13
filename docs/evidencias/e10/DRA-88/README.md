# DRA-88 · Registro e indicadores de las verificaciones públicas

- **Épica:** E10 · Indicadores de gestión y de verificación (DRA-86), fuera del backlog original · **Puntos:** 5
- **Historia refinada:** [E10_indicadores.md](../../../requerimientos/historias/E10_indicadores.md)
- **Depende de:** [DRA-87](../DRA-87/README.md), que crea la pantalla y el permiso

## Qué se construyó

- **Tabla nueva `verificacion_publica`** (migración V30), con índices por fecha y por documento. Por cada verificación guarda solo:
  - la fecha y hora;
  - el medio: `QR` o `CODIGO`;
  - el resultado: `VALIDO`, `ANULADO`, `VENCIDO`, `NO_VALIDO` o `NO_DISPONIBLE` ("No se pudo verificar");
  - el documento, solo si el resultado no es "No válido". Una restricción de la base lo impide: un "No válido" nunca revela qué documento se intentó.
- **No se guarda nada de quien consulta:** ni su IP, ni el navegador, ni el código o el token que escribió. El código o el token solo sirven para encontrar el documento.
- **Dónde se registra:** en `VerificacionController` (`RegistroDeVerificaciones`), después de calcular el resultado, fuera de la transacción de la verificación:
  - **no se registran** las consultas rechazadas por el límite de 10 por minuto (429) ni la descarga del PDF del portal;
  - **"No se pudo verificar"** (blockchain o IPFS sin respuesta, 503) también se registra;
  - **si el guardado falla**, la verificación responde igual y el error queda en el registro del servidor.
- **Bloque 5 de la pantalla "Indicadores": "Verificaciones públicas"**:
  - total del periodo frente al periodo anterior;
  - cuántas con el código QR y cuántas con el código de verificación;
  - las "No válido" aparte ("Pueden ser documentos falsos o códigos mal escritos");
  - tabla por resultado, con su porcentaje;
  - los tipos de documento más verificados (no documentos ni personas);
  - barras por semana o por mes.
- **Filtros:** el periodo, el área y el tipo se aplican. Las "No válido" no tienen documento, así que con un filtro de área o de tipo no se cuentan, y la tarjeta lo dice.
- **El manual** del Director explica el bloque.

## Qué se comprueba (prueba de punta a punta de la E10)

En un entorno limpio, con el documento firmado con la billetera de prueba y el portal real: **15 pasos correctos** en total, 5 de DRA-88 ([resultado.txt](resultado.txt)).

| Paso | Resultado |
|---|---|
| Sin verificaciones | El bloque en cero y la tabla `verificacion_publica` vacía |
| En el portal | El QR y el código del documento firmado dan "Documento válido"; un código inventado, "Documento no válido" |
| Lo guardado | 3 filas: `QR VALIDO` y `CODIGO VALIDO` con su documento, `CODIGO NO_VALIDO` sin documento. El PDF que muestra el QR no cuenta. La tabla solo tiene las columnas `id, realizada_en, medio, resultado, documento_id` |
| El Director | 3 verificaciones: 1 con QR, 2 con código y 1 "No válido". Por resultado: Válido 2 (66.7 %), No válido 1 (33.3 %). Tipo más verificado: Certificado de Trabajo, 2 ([captura](dra88_01_verificaciones.png)) |
| Filtro del área | 2 verificaciones y 0 "No válido", con el aviso de que no se cuentan ([captura](dra88_02_filtro_del_area.png)) |

![Verificaciones públicas filtradas por área](dra88_02_filtro_del_area.png)

## Pruebas automáticas

- Backend:
  - `RegistroDeVerificacionesTest` (6 pruebas):
    - cada verificación se guarda con su medio, su resultado y su documento;
    - un "No válido" de un documento existente no guarda cuál era;
    - la tabla no tiene columnas de quien consulta;
    - "No se pudo verificar" se guarda;
    - ni las rechazadas por el límite ni la descarga del documento cuentan;
    - si no se puede guardar (la tabla renombrada), la verificación responde igual.
  - `IndicadoresDeGestionTest` (2 pruebas más): el bloque por medio, resultado, tipo y semana, frente al periodo anterior; y que las "No válido" solo cuentan sin filtro de área ni de tipo.
- Frontend: 3 pruebas en `indicadores/Indicadores.test.tsx` (el bloque completo, el aviso con filtro y el caso sin verificaciones de documentos).
- CI del PR #36 ([49078311507](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49078311507)): 9 jobs en verde. El backend pasó de 287 a 295 pruebas y el frontend, de 222 a 225. SonarQube cumple el umbral, sin hallazgos.

## Ajustes encontrados

1. **La prueba de punta a punta esperaba un título** en el resultado por código, pero el portal lo muestra como una región con nombre (HU20). Se corrigió la prueba.
2. **Las consultas del bloque se escribieron desde el inicio como texto fijo**, por el aviso `java:S2077` de SonarQube en la DRA-87.

## Limitaciones y para validar con el PO

- **Solo cuenta desde esta historia:** las verificaciones anteriores no se guardaban.
- **La tabla solo crece.** Conviene decidir en PROD (DRA-65) si se borra lo que tenga más de un tiempo.
- Si quiere ver las verificaciones también por área (hoy solo por tipo de documento).
