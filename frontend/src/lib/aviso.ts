/**
 * Versión vigente del aviso de privacidad. Debe coincidir con
 * `backend/src/avisoPrivacidad.ts`: al cambiar el texto del aviso, sube
 * ambas y todos los usuarios deberán aceptarlo de nuevo para entrar.
 */
export const AVISO_VERSION = '1.0'

export const AVISO_ACTUALIZADO = '30 de noviembre de 2026'

export const RESPONSABLE = 'Instituto Tecnológico Superior de Huauchinango (ITSH)'

/** Domicilio del responsable. Completar con la calle y número oficiales. */
export const RESPONSABLE_DOMICILIO = 'Huauchinango, Puebla, México'

/**
 * Correo que el ITSH designe para solicitudes ARCO. Mientras sea null, el aviso
 * indica que las solicitudes se presentan por escrito en el domicilio.
 */
export const ARCO_CORREO: string | null = null
