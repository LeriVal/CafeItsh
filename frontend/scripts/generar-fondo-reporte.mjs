// Convierte la ilustración de la cafetería en el fondo del reporte en PDF (FR-031).
// Uso (desde frontend/): node scripts/generar-fondo-reporte.mjs
import { mkdir } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { default: Ilustracion } = await vite.ssrLoadModule('/src/components/IlustracionCafeteria.tsx')
  const svg = renderToStaticMarkup(createElement(Ilustracion)).replace(
    '<svg',
    '<svg xmlns="http://www.w3.org/2000/svg" width="1275" height="1650"',
  )
  await mkdir('../backend/assets', { recursive: true })
  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile('../backend/assets/fondo-reporte.jpg')
} finally {
  await vite.close()
}
