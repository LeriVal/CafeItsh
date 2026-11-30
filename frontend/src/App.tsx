import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { BottomBarCliente } from './components/BottomBar'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './lib/auth'
import { CartProvider } from './lib/carrito'
import AccessDenied from './pages/auth/AccessDenied'
import AvisoPrivacidad from './pages/auth/AvisoPrivacidad'
import Login from './pages/auth/Login'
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
            <main className="mx-auto max-w-xl p-6">
              <h1 className="font-display text-xl font-bold">Página no encontrada</h1>
            </main>
          }
        />
      </Routes>
      </CartProvider>
    </AuthProvider>
  )
}
