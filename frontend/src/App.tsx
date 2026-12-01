import { Link, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import Icon from './components/Icon'
import { BottomBarCliente } from './components/BottomBar'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './lib/auth'
import { CartProvider } from './lib/carrito'
import AccessDenied from './pages/auth/AccessDenied'
import AvisoPrivacidad from './pages/auth/AvisoPrivacidad'
import Login from './pages/auth/Login'
import OlvideContrasena from './pages/auth/OlvideContrasena'
import Restablecer from './pages/auth/Restablecer'
import Register from './pages/auth/Register'
import Admin from './pages/admin/Admin'
import Caja from './pages/caja/Caja'
import Checkout from './pages/clientes/Checkout'
import Confirmacion from './pages/clientes/Confirmacion'
import Cocina from './pages/cocina/Cocina'
import Menu from './pages/clientes/Menu'
import MisPedidos from './pages/clientes/MisPedidos'

function conRol(
  roles: ('administrador' | 'cajero' | 'cocinero' | 'usuario')[],
  pagina: React.ReactNode,
  barra?: React.ReactNode,
) {
  return (
    <ProtectedRoute allowed={roles}>
      <AppShell barra={barra}>{pagina}</AppShell>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Register />} />
        <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/aviso-privacidad" element={<AvisoPrivacidad />} />
        <Route path="/sin-acceso" element={<AccessDenied />} />
        <Route path="/admin/*" element={conRol(['administrador'], <Admin />)} />
        <Route path="/caja/*" element={conRol(['cajero', 'administrador'], <Caja />)} />
        <Route path="/cocina" element={conRol(['cocinero', 'administrador'], <Cocina />)} />
        <Route path="/menu" element={conRol(['usuario'], <Menu />, <BottomBarCliente />)} />
        <Route path="/pedido/nuevo" element={conRol(['usuario'], <Checkout />, <BottomBarCliente />)} />
        <Route path="/pedido/:id" element={conRol(['usuario'], <Confirmacion />, <BottomBarCliente />)} />
        <Route path="/mis-pedidos" element={conRol(['usuario'], <MisPedidos />, <BottomBarCliente />)} />
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route
          path="*"
          element={
            <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center p-6">
              <div className="card overflow-hidden !p-0">
                <div className="cenefa" aria-hidden="true" />
                <div className="p-6">
                  <Icon name="coffee" className="text-primary !text-[40px]" />
                  <h1 className="mt-2 font-display text-3xl font-extrabold">Página no encontrada</h1>
                  <p className="mt-2 text-ink-soft">
                    Esta dirección no existe o ya no está disponible.
                  </p>
                  <Link className="btn-primary mt-6" to="/">
                    Ir al inicio
                  </Link>
                </div>
              </div>
            </main>
          }
        />
      </Routes>
      </CartProvider>
    </AuthProvider>
  )
}
