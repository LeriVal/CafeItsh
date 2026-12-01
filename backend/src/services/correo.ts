import nodemailer from 'nodemailer'

export interface MensajeCorreo {
  para: string
  asunto: string
  texto: string
}

/** Canal de correo saliente (FR-033). Devuelve `false` si no se pudo o no se puede enviar. */
export interface EnviadorCorreo {
  readonly nombre: string
  enviar(mensaje: MensajeCorreo): Promise<boolean>
}

/** Sin servicio SMTP configurado: no se envía nada ni se escribe el contenido (puede traer un enlace). */
export class CorreoNoConfigurado implements EnviadorCorreo {
  readonly nombre = 'sin_configurar'

  async enviar(): Promise<boolean> {
    console.warn('Correo no enviado: falta SMTP_URL; el administrador puede generar el enlace en persona')
    return false
  }
}

/** Envío real por SMTP (`SMTP_URL`, p. ej. smtps://usuario:clave@smtp.ejemplo.com:465). */
export class CorreoSmtp implements EnviadorCorreo {
  readonly nombre = 'smtp'
  private readonly transporte: nodemailer.Transporter

  constructor(
    url: string,
    private readonly remitente: string,
  ) {
    this.transporte = nodemailer.createTransport(url)
  }

  async enviar(mensaje: MensajeCorreo): Promise<boolean> {
    try {
      await this.transporte.sendMail({
        from: this.remitente,
        to: mensaje.para,
        subject: mensaje.asunto,
        text: mensaje.texto,
      })
      return true
    } catch (err) {
      console.error('No se pudo enviar el correo:', err instanceof Error ? err.message : err)
      return false
    }
  }
}

let enviador: EnviadorCorreo | null = null

function crearPorEntorno(): EnviadorCorreo {
  const url = process.env.SMTP_URL
  if (!url) return new CorreoNoConfigurado()
  return new CorreoSmtp(url, process.env.SMTP_FROM ?? 'Cafetería ITSH <no-responder@itsh.edu.mx>')
}

export function enviadorCorreo(): EnviadorCorreo {
  enviador ??= crearPorEntorno()
  return enviador
}

/** Solo para pruebas: sustituye el canal de correo (null = volver al configurado por entorno). */
export function establecerEnviadorCorreo(nuevo: EnviadorCorreo | null): void {
  enviador = nuevo
}
