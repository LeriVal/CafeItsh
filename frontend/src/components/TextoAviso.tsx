import {
  ARCO_CORREO,
  AVISO_ACTUALIZADO,
  AVISO_VERSION,
  RESPONSABLE,
  RESPONSABLE_DOMICILIO,
} from '../lib/aviso'

/** Texto íntegro del aviso de privacidad (LFPDPPP, vigente desde marzo de 2025). */
export default function TextoAviso() {
  return (
    <article className="flex flex-col gap-4 text-sm leading-relaxed text-ink-soft">
      <header>
        <h2 className="font-display text-xl font-bold text-ink">Aviso de privacidad</h2>
        <p className="text-xs text-outline">
          Versión {AVISO_VERSION} · Última actualización: {AVISO_ACTUALIZADO}
        </p>
      </header>

      <section>
        <h3 className="font-bold text-ink">1. Responsable del tratamiento</h3>
        <p>
          El {RESPONSABLE}, con domicilio en {RESPONSABLE_DOMICILIO}, es responsable del
          tratamiento de los datos personales que se recaban en el sistema de pedidos
          anticipados de la cafetería, conforme a la Ley Federal de Protección de Datos
          Personales en Posesión de los Particulares.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">2. Datos personales que se recaban</h3>
        <ul className="list-disc pl-5">
          <li>Identificación y contacto: nombre y correo electrónico.</li>
          <li>Cuenta: contraseña, que se guarda cifrada y nunca en texto legible.</li>
          <li>
            Uso del servicio: pedidos (platillos, cantidades, hora de recogida, total, estado e
            historial), referencias de pago y avisos de pedido listo.
          </li>
          <li>Constancia de aceptación de este aviso (versión y fecha).</li>
        </ul>
        <p className="mt-1">
          No se recaban datos personales sensibles ni datos de tarjetas bancarias: el pago es
          simulado y la aplicación rechaza cualquier dato de tarjeta.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">3. Finalidades del tratamiento</h3>
        <p className="font-semibold text-ink">Finalidades necesarias para el servicio:</p>
        <ul className="list-disc pl-5">
          <li>Crear y administrar tu cuenta e identificarte al iniciar sesión.</li>
          <li>Registrar, preparar, cobrar y entregar tus pedidos.</li>
          <li>Avisarte dentro de la aplicación cuando tu pedido esté listo.</li>
          <li>Llevar el control operativo y la trazabilidad de pedidos y pagos.</li>
          <li>Proteger la seguridad del sistema y atender incidentes.</li>
        </ul>
        <p className="mt-1">
          No se utilizan tus datos para publicidad, perfilamiento ni finalidades distintas que
          requieran un consentimiento adicional.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">4. Transferencias y encargados</h3>
        <p>
          Tus datos no se venden ni se transfieren a terceros para fines propios de ellos. Se
          alojan en servicios de infraestructura en la nube contratados para operar el sistema,
          que los tratan solo por cuenta del responsable. Solo se comunicarán a una autoridad
          cuando exista un requerimiento fundado y motivado.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">5. Almacenamiento en tu navegador</h3>
        <p>
          La aplicación guarda en tu dispositivo, mediante almacenamiento local del navegador, el
          token de tu sesión y el contenido de tu carrito. No usa cookies de publicidad ni de
          rastreo. Al cerrar sesión se elimina el token.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">6. Conservación y seguridad</h3>
        <p>
          Conservamos tus datos mientras tu cuenta esté activa y durante el tiempo necesario para
          cumplir obligaciones de control y trazabilidad. Aplicamos medidas técnicas y
          administrativas razonables: contraseñas cifradas, conexión cifrada, control de acceso
          por rol y límite de intentos de inicio de sesión.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">7. Derechos ARCO y revocación del consentimiento</h3>
        <p>
          Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición (ARCO), y
          revocar tu consentimiento o limitar el uso de tus datos, presentando una solicitud con
          tu nombre, correo de la cuenta y la descripción de lo que pides{' '}
          {ARCO_CORREO ? (
            <>
              al correo <strong>{ARCO_CORREO}</strong>
            </>
          ) : (
            <>por escrito en el domicilio indicado en el apartado 1</>
          )}
          . Responderemos en los plazos que marca la ley. Si consideras que tu derecho no fue
          atendido, puedes acudir ante la autoridad de protección de datos personales
          competente.
        </p>
      </section>

      <section>
        <h3 className="font-bold text-ink">8. Aceptación y cambios</h3>
        <p>
          Para crear una cuenta o iniciar sesión es necesario aceptar este aviso. Si no lo
          aceptas, no se crea tu cuenta y no podrás usar el sistema; la cafetería sigue
          atendiendo en mostrador. Cuando el aviso cambie, se publicará una nueva versión aquí y
          se te pedirá aceptarla de nuevo en tu siguiente inicio de sesión.
        </p>
      </section>
    </article>
  )
}
