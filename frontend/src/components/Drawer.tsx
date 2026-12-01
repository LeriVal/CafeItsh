import { NavLink } from 'react-router-dom'
import Icon from './Icon'
import InstalarApp from './InstalarApp'

export interface DrawerLink {
  to: string
  label: string
  icon?: string
  badge?: number
}

export function drawerLinksFor(rol: string): DrawerLink[] {
  switch (rol) {
    case 'administrador':
      return [
        { to: '/admin', label: 'Inicio', icon: 'dashboard' },
        { to: '/admin/platillos', label: 'Platillos', icon: 'lunch_dining' },
        { to: '/admin/menu', label: 'Menú del día', icon: 'restaurant_menu' },
        { to: '/admin/usuarios', label: 'Usuarios', icon: 'group' },
        { to: '/admin/reportes', label: 'Reportes', icon: 'bar_chart' },
        { to: '/admin/configuracion', label: 'Configuración', icon: 'tune' },
      ]
    case 'cajero':
      return [
        { to: '/caja', label: 'Caja', icon: 'point_of_sale' },
        { to: '/caja/entregas', label: 'Entregas', icon: 'local_shipping' },
        { to: '/caja/corte', label: 'Corte del día', icon: 'bar_chart' },
      ]
    case 'cocinero':
      return [{ to: '/cocina', label: 'Pedidos', icon: 'receipt_long' }]
    default:
      return [
        { to: '/menu', label: 'Menú del día', icon: 'restaurant_menu' },
        { to: '/mis-pedidos', label: 'Mis pedidos', icon: 'receipt_long' },
      ]
  }
}

export default function Drawer({
  open,
  onClose,
  links,
  userName,
  userRol,
  onLogout,
  colapsado = false,
  onToggleColapsar,
}: {
  open: boolean
  onClose: () => void
  links: DrawerLink[]
  userName: string
  userRol: string
  onLogout: () => void
  colapsado?: boolean
  onToggleColapsar?: () => void
}) {
  // En escritorio, colapsado deja solo los iconos; en móvil siempre se muestra completo.
  const ocultar = colapsado ? 'md:sr-only' : ''
  return (
    <>
      {open && (
        <button
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-cafe-dark/60 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 transform flex-col overflow-hidden bg-cafe pt-[env(safe-area-inset-top)] text-white transition-[transform,width] duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 ${
          colapsado ? 'md:w-[76px]' : 'md:w-64'
        } ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Menú de navegación"
      >
        <div className="cenefa" aria-hidden="true" />
        <div
          className={`flex items-center gap-2 px-4 pt-4 ${
            colapsado ? 'md:justify-center' : 'justify-between'
          }`}
        >
          <p className={`font-display text-lg font-extrabold leading-tight ${ocultar}`}>
            Cafetería ITSH
          </p>
          {onToggleColapsar && (
            <button
              type="button"
              onClick={onToggleColapsar}
              aria-label={colapsado ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              aria-expanded={!colapsado}
              className="hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-white/85 transition duration-150 hover:bg-white/10 md:flex"
            >
              <Icon name={colapsado ? 'menu' : 'menu_open'} />
            </button>
          )}
        </div>
        <div className={`px-5 pt-3 ${colapsado ? 'md:hidden' : ''}`}>
          <p className="font-bold">{userName}</p>
          <p className="text-sm text-white/70">{userRol}</p>
        </div>
        <nav className="mt-5 flex flex-col gap-1.5 px-3" aria-label="Secciones">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={links.some((o) => o !== l && o.to.startsWith(`${l.to}/`))}
              onClick={onClose}
              title={l.label}
              className={({ isActive }) =>
                `relative flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 font-bold transition duration-150 ${
                  colapsado ? 'md:justify-center md:px-0' : ''
                } ${isActive ? 'nav-activo' : 'text-white/85 hover:bg-white/10'}`
              }
            >
              {l.icon && <Icon name={l.icon} />}
              <span className={`flex-1 ${ocultar}`}>{l.label}</span>
              {l.badge !== undefined && l.badge > 0 && (
                <span className="rounded-full bg-error px-2 py-0.5 text-xs font-bold text-white">
                  {l.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto" />
        <InstalarApp compacto={colapsado} />
        <button
          className="mx-3 mb-[calc(1rem+env(safe-area-inset-bottom))] inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-white/25 font-bold text-white transition duration-150 hover:bg-white/10"
          type="button"
          onClick={onLogout}
          title="Cerrar sesión"
        >
          <Icon name="logout" />
          <span className={ocultar}>Cerrar sesión</span>
        </button>
      </aside>
    </>
  )
}
