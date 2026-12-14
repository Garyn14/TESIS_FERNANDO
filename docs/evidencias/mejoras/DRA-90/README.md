# DRA-90 · Logo de la DRA en la pestaña del navegador

**Fecha:** 14/12/2026. Pedido del usuario al ver PROD.

## Qué cambia

- La plataforma interna y el portal público mostraban en la pestaña el ícono por defecto de Vite (un rayo morado).
- Ahora muestran el sello de la DRA: círculo verde con borde dorado, la espiga y las letras "DRA". Sale del logo vectorial del proyecto (`presentacion/video/logo.svg`), simplificado para que se reconozca a 16 px; el texto del anillo no se lee a ese tamaño y se quitó.
- Archivos, iguales en `frontend/public/` y `portal/public/`:
  - `favicon.svg`: para los navegadores actuales;
  - `favicon-32.png`: para los que no aceptan SVG;
  - `apple-touch-icon.png` (180 px): el ícono al guardar el sitio en la pantalla de inicio del celular.
- `index.html` de los dos proyectos enlaza los tres.

## Cómo se ve

A 180, 32 y 16 px (los dos últimos ampliados para que se aprecien):

![El ícono a 180, 32 y 16 px](01-icono-180-32-16.png)

## Cómo se comprobó

- Prueba automática nueva `src/icono.test.ts` en la plataforma y en el portal: el ícono es el de la DRA, no el de Vite, e `index.html` enlaza los tres archivos, que existen.
- Plataforma: 227 pruebas; portal: 30 (las de la CI se registran en `integracion-continua.md`).
- Con la versión construida del portal servida en local, los tres íconos responden 200 con su tipo correcto (`image/svg+xml` e `image/png`).
- Se publica en PROD con "PROD – Desplegar" y se comprueba en sus direcciones.
