# Observaciones de redacción y resultados (para corregir)

Hola, revisé la tesis y hay cosas por corregir antes de entregar. Este archivo se irá ampliando.

## 1. HE4 y HE5: la hipótesis está invertida (lo más importante)

Hoy dice H₀: μ₁ ≤ μ₂ y Hₐ: μ₁ > μ₂, con μ₁ = grupo de control. Eso sirve para HE1, HE2 y HE3, porque el tiempo y el costo deben **bajar**. Pero la tasa de validados (I4) y la satisfacción (I5) deben **subir**, así que en HE4 y HE5 va al revés:

- H₀: μ₂ ≤ μ₁
- Hₐ: μ₂ > μ₁ (el experimental es mayor que el control)

Con la redacción actual y t = −32.63, el p de una cola sale ≈ 1, no 0.000, y la hipótesis no se comprobaría. En Minitab hay que correr la prueba con la hipótesis alterna "mayor que", o en el orden Ge − Gc.

## 2. HE5: Mann-Whitney se plantea con medianas, no con medias

Hay que cambiar μ por la mediana (Me₁ y Me₂) en H₀ y Hₐ.

## 3. Los resúmenes de Minitab (Fig. 50 a 53 en la versión v2 del Word; eran las Fig. 26 a 29) no coinciden con la Tabla 32

Recalculé con los 30 datos de la Tabla 32:

| Indicador | Lo que dice el texto | Lo que sale de la Tabla 32 |
|---|---|---|
| I1 (Ge) | IC 0.1017–0.1540; Q1 = 0.078; Q3 = 0.188 | media 0.177; IC 95 % 0.158–0.195; Q1 ≈ 0.142; Q3 ≈ 0.206 |
| I2 (Ge) | IC 0.7147–0.9319; Q1 = 0.50; Q3 = 1.05 | media 0.808; IC 95 % 0.745–0.872; Q1 ≈ 0.69; Q3 ≈ 0.95 |
| I4 (Ge) | IC 96.15–98.09; Q1 = 95.85 | media 96.92; IC 95 % 96.37–97.47; Q1 ≈ 95.7 |

En I1, el intervalo no contiene la media, y Q1 (0.078) es menor que el valor mínimo (0.104). Parece que esas figuras salieron de otra versión de los datos. Hay que volver a generar los Summary Reports de I1, I2 e I4 con la Tabla 32 y actualizar el texto. I3 e I5 sí coinciden.

## 4. Quedaron textos de borrador

En HE1, HE2 y HE4 dice: "(Insertar captura de Minitab de la prueba T de 2 muestras…)". Hay que borrarlos.

## 5. Detalles de forma

- El título "Prueba e Hipótesis" está vacío, y las contrastaciones (HE1 a HE5) están en el mismo nivel de título. Deberían ser subtítulos suyos.
- En HE3, el literal "Decisión estadística" quedó como "a." en lugar de "d.".

## 6. Inconsistencias de contenido (capítulos I y IV)

### 6.1 La tasa de inmutabilidad (I4) se contradice

- En el capítulo I ("Definición del Problema") se dice que el proceso actual "mantiene la tasa de inmutabilidad criptográfica en un 0%".
- En el capítulo IV, el grupo de control (el mismo proceso manual) tiene una tasa de **44.44 %**.

Las dos cosas no pueden ser ciertas a la vez. Si el proceso manual no registra ninguna huella en la blockchain, su tasa es 0 % siempre. Hay dos salidas:

- **a)** Dejar el grupo de control en 0 %. Es lo más coherente con la fórmula de la Tabla 3 (certificados con huella inmutable sobre el total), pero entonces los 30 valores del control son iguales (0) y la prueba t no se puede calcular.
- **b)** Redefinir el indicador como "tasa de certificados que se pudieron verificar" (por correo o por teléfono en el proceso manual; en el portal con la plataforma). Así el 44.44 % del control tiene sentido. En este caso hay que corregir la frase del capítulo I y la fórmula de la Tabla 3, y revisar el nombre "validados / inmutables" en todo el documento.

**Recomendación: b.**

### 6.2 Aparecen "metas" que no se definieron antes

Las Tablas 34 a 37 usan metas (0.2 días, 1 minuto, S/ 2.5 y 95 %), pero ni la Tabla 3 ni el capítulo I las definen. O se agregan a la Tabla 3, con su justificación, o se quitan las filas "Meta Planteada" y las frases que las mencionan.

### 6.3 Población y diseño de la investigación (capítulo I)

- **Población.** Hoy dice "todos los procesos de emisión y validación de certificados y constancias en entidades del sector público" (población infinita). Pero la muestra son 30 transacciones solo de la DRA Satipo, y las Limitaciones dicen que el estudio se restringe a la DRA Satipo. La población debería ser **"los procesos de emisión y verificación de certificados y constancias de la Dirección Regional de Agricultura Satipo"**. Lo mismo con la "Unidad Muestral", que menciona "entidades del sector público (e instituciones análogas)".
- **Diseño.** Se presenta como "experimental puro" con asignación aleatoria (R), pero el grupo de control es el proceso manual que ya existía, que no se asigna al azar. Lo más defendible es llamarlo **"cuasiexperimental, con posprueba y grupo de control"**: quitar la R del esquema (o explicar cómo se aleatorizó de verdad) y ajustar el resumen ("diseño experimental puro") y el abstract ("pure experimental"), además de la sección "Diseño de la Investigación".

## Lo que sí está bien

Las medias de la Tabla 33 y los valores t de HE1 a HE4 coinciden con los datos.
