/**
 * Genera un par de claves VAPID para las notificaciones push (FR-032).
 * Uso: npm run vapid  → copia las líneas a backend/.env y a las variables de Render.
 * La clave privada es secreta: nunca se versiona.
 */
import { generateVAPIDKeys } from 'web-push'

const { publicKey, privateKey } = generateVAPIDKeys()
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log('VAPID_SUBJECT=mailto:cafeteria@itsh.edu.mx')
