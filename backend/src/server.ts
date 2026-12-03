import 'dotenv/config'
import { app } from './app.js'
import { asegurarEsquemaAviso } from './db/asegurarEsquema.js'
import { asegurarEsquemaExtra } from './db/esquemaExtra.js'
import { asegurarEsquemaImagen } from './db/esquemaImagen.js'

const port = Number(process.env.PORT ?? 3000)

try {
  await asegurarEsquemaAviso()
  await asegurarEsquemaExtra()
  await asegurarEsquemaImagen()
} catch (err) {
  console.error('No se pudo verificar el esquema:', err instanceof Error ? err.message : err)
  process.exit(1)
}

app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`)
})
