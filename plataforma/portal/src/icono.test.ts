import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import svg from '../public/favicon.svg?raw'

// DRA-90: la pestaña muestra el logo de la DRA, no el ícono de Vite.
const iconos = import.meta.glob('../public/*.png')

describe('ícono de la pestaña', () => {
  it('es el logo de la DRA y no el de Vite', () => {
    expect(svg).toContain('DRA')
    expect(svg).not.toContain('#863bff')
  })

  it('index.html enlaza el SVG, el PNG de 32 px y el ícono del celular', () => {
    expect(html).toContain('href="/favicon.svg"')
    expect(html).toContain('rel="apple-touch-icon"')
    for (const archivo of ['favicon-32.png', 'apple-touch-icon.png']) {
      expect(html).toContain(`href="/${archivo}"`)
      expect(Object.keys(iconos)).toContain(`../public/${archivo}`)
    }
  })
})
