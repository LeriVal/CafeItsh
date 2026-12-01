import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { errorHandler } from './middlewares/errorHandler.js'
import { authRouter } from './routes/auth.js'
import { avisosRouter } from './routes/avisos.js'
import { cajaRouter } from './routes/caja.js'
import { cocinaRouter } from './routes/cocina.js'
import { configuracionRouter } from './routes/configuracion.js'
import { menuRouter } from './routes/menu.js'
import { mostradorRouter } from './routes/mostrador.js'
import { pedidosRouter } from './routes/pedidos.js'
import { reportesRouter } from './routes/reportes.js'
import { platillosRouter } from './routes/platillos.js'
import { pushRouter } from './routes/push.js'
import { transicionesRouter } from './routes/transiciones.js'
import { usuariosRouter } from './routes/usuarios.js'

export const app = express()

// Detrás del proxy de Render: sin esto el límite contaría la IP del proxy.
app.set('trust proxy', 1)
app.use(helmet())

/**
 * Freno a fuerza bruta en login/registro. Solo cuentan los intentos fallidos
 * en login. En pruebas se omite salvo que RATE_LIMIT_TEST esté definida.
 */
const limitarAuth = (max: number, skipSuccessfulRequests: boolean) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    // Solo cuentan las credenciales incorrectas (401): un 403 por aviso pendiente no es un ataque.
    requestWasSuccessful: (_req, res) => (skipSuccessfulRequests ? res.statusCode !== 401 : res.statusCode < 400),
    skip: () => process.env.NODE_ENV === 'test' && !process.env.RATE_LIMIT_TEST,
    handler: (_req, res) => {
      res.status(429).json({
        error: { code: 'RATE_LIMITED', message: 'Demasiados intentos; espera unos minutos e inténtalo de nuevo' },
      })
    },
  })

/**
 * CORS: solo los orígenes del frontend pueden leer la API desde el
 * navegador. Sin esto, el login y todas las peticiones fallan con error de
 * red aunque el backend esté sano. Orígenes configurables vía FRONTEND_URL
 * (coma-separados para dev + producción); los orígenes ajenos no reciben
 * cabecera ACAO y el navegador bloquea la respuesta.
 */
const allowedOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s.length > 0)

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(null, false)
      }
    },
  }),
)

app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

const frenoLogin = limitarAuth(10, true)
app.use('/api/auth/login', frenoLogin)
app.use('/api/auth/aceptar-aviso', frenoLogin)
app.use('/api/auth/rechazar-aviso', frenoLogin)
app.use('/api/auth/register', limitarAuth(20, false))
app.use('/api/auth/olvide-contrasena', limitarAuth(5, false))
app.use('/api/auth/restablecer', limitarAuth(10, false))
app.use('/api/auth', authRouter)
app.use('/api/usuarios', usuariosRouter)
app.use('/api/platillos', platillosRouter)
app.use('/api/menu', menuRouter)
app.use('/api/pedidos/mostrador', mostradorRouter)
app.use('/api/pedidos', pedidosRouter)
app.use('/api/pedidos', transicionesRouter)
app.use('/api/cocina', cocinaRouter)
app.use('/api/caja', cajaRouter)
app.use('/api/avisos', avisosRouter)
app.use('/api/reportes', reportesRouter)
app.use('/api/configuracion', configuracionRouter)
app.use('/api/push', pushRouter)

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Recurso no encontrado' } })
})

app.use(errorHandler)
