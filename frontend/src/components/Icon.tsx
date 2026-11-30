/** Icono de Material Symbols (Google). Decorativo: el texto accesible va en el botón o enlace. */
export default function Icon({
  name,
  className = '',
}: {
  name: string
  className?: string
}) {
  return (
    <span className={`material-symbols-rounded ${className}`} aria-hidden="true">
      {name}
    </span>
  )
}
