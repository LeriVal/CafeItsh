import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import FotoPlatillo from '../src/components/FotoPlatillo'

afterEach(() => cleanup())

describe('FotoPlatillo (FR-039)', () => {
  it('muestra la foto con el nombre como texto alternativo', () => {
    render(<FotoPlatillo src="/img/platillos/cafe-de-olla.jpg" nombre="Café de olla" categoria="Bebida" />)
    expect(screen.getByRole('img', { name: 'Café de olla' }).getAttribute('src')).toBe(
      '/img/platillos/cafe-de-olla.jpg',
    )
  })

  it('usa el respaldo si no hay imagen o falla la carga', () => {
    const { rerender } = render(<FotoPlatillo nombre="Sope" categoria="Comida" />)
    expect(screen.queryByRole('img')).toBeNull()
    rerender(<FotoPlatillo src="/img/no-existe.jpg" nombre="Sope" categoria="Comida" />)
    fireEvent.error(screen.getByRole('img'))
    expect(screen.queryByRole('img')).toBeNull()
  })
})
