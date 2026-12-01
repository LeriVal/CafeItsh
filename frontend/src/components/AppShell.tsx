import { useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import Drawer, { drawerLinksFor } from './Drawer'
import Icon from './Icon'
import SinConexion from './SinConexion'

const TITULOS: Record<string, string> = {
  administrador: 'Administración',
  cajero: 'Caja',
  cocinero: 'Cocina',
  usuario: 'Cafetería ITSH',
}

export default function AppShell({
  children,
  barra,
}: {
  children: ReactNode
  barra?: ReactNode
}) {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  // La preferencia de menú plegado es por usuario: si no, al cambiar de cuenta el menú
  // aparecía plegado (solo iconos) y parecía que no se mostraba.
  const claveColapso = `menuLateralColapsado:${usuario?.id ?? 'anonimo'}`
  const [colapsado, setColapsado] = useState(() => localStorage.getItem(claveColapso) === '1')

  function alternarColapso() {
    setColapsado((c) => {
      localStorage.setItem(claveColapso, c ? '0' : '1')
      return !c
    })
  }

  function salir() {
    logout()
    setAbierto(false)
    navigate('/login', { replace: true })
  }

  const rol = usuario?.rol ?? 'usuario'
  return (
    <div className="min-h-screen md:flex">
      <header className="sticky top-0 z-30 bg-cafe pt-[env(safe-area-inset-top)] text-white md:hidden">
        <div className="flex items-center gap-3 p-4">
          <button
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-xl hover:bg-white/10"
            type="button"
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
          >
            <Icon name="menu" />
          </button>
          <strong className="font-display text-lg">{TITULOS[rol] ?? 'Cafetería ITSH'}</strong>
        </div>
      </header>
      <Drawer
        open={abierto}
        onClose={() => setAbierto(false)}
        links={drawerLinksFor(rol)}
        userName={usuario?.nombre ?? ''}
        userRol={rol}
        onLogout={salir}
        colapsado={colapsado}
        onToggleColapsar={alternarColapso}
      />
      <div className="min-w-0 flex-1">
        <SinConexion />
        <main className="w-full p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:py-8">{children}</main>
      </div>
      {barra}
    </div>
  )
}
