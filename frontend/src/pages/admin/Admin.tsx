import { Route, Routes } from 'react-router-dom'
import Configuracion from './Configuracion'
import Inicio from './Inicio'
import MenuDia from './MenuDia'
import Platillos from './Platillos'
import ReporteDia from '../reportes/ReporteDia'
import Usuarios from './Usuarios'

export default function Admin() {
  return (
    <Routes>
      <Route index element={<Inicio />} />
      <Route path="platillos" element={<Platillos />} />
      <Route path="menu" element={<MenuDia />} />
      <Route path="usuarios" element={<Usuarios />} />
      <Route path="reportes" element={<ReporteDia />} />
      <Route path="configuracion" element={<Configuracion />} />
    </Routes>
  )
}
