import { Navigate, Route, Routes } from 'react-router-dom'
import { CapturaProvider } from './CapturaContext'
import Entregas from './Entregas'
import InicioCaja from './InicioCaja'
import NuevoPedido from './NuevoPedido'
import ResumenCobro from './ResumenCobro'
import ReporteDia from '../reportes/ReporteDia'

export default function Caja() {
  return (
    <CapturaProvider>
      <Routes>
        <Route index element={<InicioCaja />} />
        <Route path="nuevo" element={<NuevoPedido />} />
        <Route path="cobro" element={<ResumenCobro />} />
        <Route path="entregas" element={<Entregas />} />
        <Route path="corte" element={<ReporteDia titulo="Corte del día" />} />
        <Route path="*" element={<Navigate to="/caja" replace />} />
      </Routes>
    </CapturaProvider>
  )
}
