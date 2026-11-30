import mysql from 'mysql2/promise'

function databaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('Falta DATABASE_URL en el entorno (ver backend/.env.example)')
  }
  return url
}

export const pool = mysql.createPool({
  uri: databaseUrl(),
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // El código asume UTC al leer y escribir fechas (toISOString, creado_en, fecha_recoleccion).
  // Sin esto, un MySQL o un Node en otra zona horaria (p. ej. America/Mexico_City en local)
  // desplaza 6 h la hora de recogida y el tiempo de espera de la cocina.
  timezone: 'Z',
})

// NOW() y los DEFAULT CURRENT_TIMESTAMP de cada sesión también deben ir en UTC.
pool.pool.on('connection', (conexion) => {
  conexion.query("SET time_zone = '+00:00'")
})
