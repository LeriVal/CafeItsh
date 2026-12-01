/**
 * Genera los iconos PNG de la PWA a partir de los SVG de public/ (FR-038).
 * Uso (solo cuando cambie el diseño): node scripts/generar-iconos.mjs
 * Los PNG resultantes sí se versionan; sharp es solo una dependencia de desarrollo.
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publico = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public')

const salidas = [
  { origen: 'icon.svg', destino: 'icon-192.png', tamano: 192 },
  { origen: 'icon.svg', destino: 'icon-512.png', tamano: 512 },
  { origen: 'icon-maskable.svg', destino: 'icon-maskable-512.png', tamano: 512 },
  { origen: 'icon-maskable.svg', destino: 'apple-touch-icon.png', tamano: 180 },
]

for (const { origen, destino, tamano } of salidas) {
  const svg = await readFile(path.join(publico, origen))
  const png = await sharp(svg, { density: 384 }).resize(tamano, tamano).png().toBuffer()
  await writeFile(path.join(publico, destino), png)
  console.log(`${destino} (${tamano}×${tamano}) ← ${origen}`)
}
