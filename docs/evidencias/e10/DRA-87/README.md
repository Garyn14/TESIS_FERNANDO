# DRA-87 · Indicadores de gestión y tiempos de los documentos

- **Épica:** E10 · Indicadores de gestión y de verificación (DRA-86), fuera del backlog original · **Puntos:** 8
- **Historia refinada:** [E10_indicadores.md](../../../requerimientos/historias/E10_indicadores.md)

## Qué se construyó

- **Una pantalla "Indicadores"**, solo para el **Director** y el **Administrador**:
  - permiso nuevo `INDICADORES_VER` (migración V29), asignado a esos dos roles;
  - opción "Indicadores" en su menú; los demás roles no la tienen, y si abren `#/indicadores` ven "No tiene permiso para ver esta sección".
- **Filtros:** periodo (últimos 7 o 30 días, este mes, mes anterior, este año u otro rango de hasta 3 años), área y tipo de documento.
- **Bloque 1 · Resumen:** documentos emitidos, anulados y reemitidos en el periodo, con la cifra del periodo anterior de la misma duración. Los pendientes de revisión y los observados por corregir son la foto del momento.
- **Bloque 2 · Tiempos:** la **mediana** y el **90 %** de cuatro tramos:
  - registro → primera revisión del Director;
  - revisión → firma (incluye la corrección, si fue observado: los dos tramos suman el total);
  - total, del registro a la firma;
  - observado → corregido.

  Debajo, los tiempos por área y los 10 documentos que más esperan revisión (un corregido espera desde su corrección). Con menos de 5 documentos, cada tramo avisa "Pocos documentos: tómelo solo como referencia".
- **Bloque 3 · Calidad:** de los registrados en el periodo, el porcentaje de observados, rechazados, anulados y reemitidos, por área o por tipo.
- **Bloque 4 · Volumen:** barras de los emitidos por semana (de lunes a domingo) o, en periodos de más de 3 meses, por mes. En total, por área o por tipo.
- **Solo datos, sin metas:** no hay colores de bien o mal. **Sin datos personales:** ni DNI ni nombres; los documentos en espera se muestran por su código.
- **Backend:** `GET /api/indicadores?desde&hasta&area&tipo` y `GET /api/indicadores/filtros`, con consultas SQL de agregación sobre `documento` y `documento_historial` (`percentile_cont`), sin tablas nuevas. Índice nuevo en el historial por evento y fecha.
- **Frontend:** las barras se dibujan con SVG, sin agregar una librería de gráficos.
- **El manual de usuario** explica la pantalla en las secciones del Director y del Administrador.

## Qué se comprueba (prueba de punta a punta de la E10)

En un entorno limpio, con la billetera de prueba y transacciones reales: **10 pasos correctos** ([resultado.txt](resultado.txt)).

| Paso | Resultado |
|---|---|
| El Administrador, sin documentos | Tiene "Indicadores" en su menú; todo en cero ([captura](dra87_01_sin_documentos.png)) |
| El Emisor de área registra 3 documentos | No tiene la opción, y `#/indicadores` dice "No tiene permiso" |
| El Director firma uno y observa otro | — |
| El Director ve el resumen | 1 emitido (periodo anterior: 0, +1), 1 pendiente de revisión y 1 observado por corregir |
| Tiempos y lista de espera | Cada tramo, "De 1 documento" con el aviso de pocos documentos; la tabla por área con 1 firmado; el pendiente, con enlace a su revisión. Ni DNI ni nombres en la pantalla ([captura](dra87_02_director_resumen_y_tiempos.png)) |
| Calidad y volumen | El área: 3 registrados y 33.3 % (1) observados; por tipo, "Certificado de Trabajo"; barras por semana, también por área ([captura](dra87_03_director_calidad_y_volumen.png)) |
| Filtros | Otra área deja el resumen en cero; "Este año" agrupa por mes ([captura](dra87_04_filtro_del_anio.png)) |
| El Administrador | Las mismas cifras; el código en espera sin enlace, porque no revisa documentos ([captura](dra87_05_administrador.png)) |
| Mesa de Partes | Sin la opción ni acceso ([captura](dra87_06_mesa_de_partes_sin_permiso.png)) |

![Resumen y tiempos del Director](dra87_02_director_resumen_y_tiempos.png)

**Regresión** ([regresion.txt](regresion.txt)): los menús del Director y del Administrador cambiaron, así que se actualizaron y corrieron los Sprints 1, 2 y 7, que los comprueban: dieron 32, 23 y 26 pasos correctos.

## Pruebas automáticas

- Backend: 10 pruebas en `IndicadoresDeGestionTest`, con documentos en fechas conocidas de marzo de 2025:
  - acceso: el Director y el Administrador sí (200); el Emisor de área y Mesa de Partes no (403); sin sesión, 401;
  - sin fechas, los últimos 30 días; validación del periodo;
  - el resumen y su variación;
  - la mediana y el 90 % de cada tramo, calculados a mano;
  - los tiempos vacíos;
  - la lista de espera, sin DNI ni nombres;
  - la calidad por área y por tipo;
  - el volumen por semana, con las semanas vacías, y por mes;
  - el filtro por tipo;
  - **rendimiento: con 10 000 documentos responde en menos de 2 segundos**.
- Se actualizaron 2 pruebas que cuentan los permisos de cada rol (`CatalogosInicialesTest` e `InicioSesionTest`).
- Frontend: 10 pruebas en `indicadores/Indicadores.test.tsx` (los bloques, los filtros, los formatos de duración y porcentaje, el enlace solo para el Director, el aviso de pocos documentos).
- CI del PR #35 ([49076740939](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49076740939)): 9 jobs en verde. El backend pasó de 277 a 287 pruebas y el frontend, de 212 a 222.

## Ajustes encontrados

1. **Dos pruebas del backend contaban los permisos** del Director y del Administrador: se actualizaron con el permiso nuevo.
2. **Las pruebas de punta a punta de los Sprints 1, 2 y 7 comparan el menú completo**: se agregó "Indicadores".
3. **La pantalla no tenía el margen de las demás**: se envolvió en el mismo contenedor.
4. **SonarQube marcó 6 avisos medios (`java:S2077`)** en la primera CI del PR ([49076057420](https://github.com/Garyn14/TESIS_FERNANDO/actions/runs/49076057420)): las consultas se armaban concatenando el filtro de área y de tipo. No bloqueaban, pero se corrigieron para mantener 0 hallazgos: cada consulta es texto fijo y filtra con `(:area IS NULL OR d.area_id = :area)`. La prueba de rendimiento siguió en menos de 2 segundos.
5. **El criterio "enlace a su ficha" se ajustó:** ni el Director ni el Administrador pueden abrir la ficha de un documento (no tienen `DOCUMENTO_BUSCAR`). Para el Director, el código enlaza a su revisión ("Por revisar"); para el Administrador es solo texto.

## Para validar con el PO

- Si los cuatro tramos de tiempo son los que le interesan, y si "Revisión → firma" debe incluir el tiempo de corrección.
- Si el Emisor de área debería ver los indicadores de su área (hoy no, por decisión del equipo).
