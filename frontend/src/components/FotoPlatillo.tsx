import { useState } from 'react'
import Icon from './Icon'

/** Foto 4:3 de un platillo; sin imagen (o si falla la carga) muestra un respaldo de marca. */
export default function FotoPlatillo({
  src,
  nombre,
  categoria,
}: {
  src?: string | null
  nombre: string
  categoria: string | null
}) {
  const [fallida, setFallida] = useState<string | null>(null)
  const bebida = categoria?.toLowerCase().startsWith('bebida') ?? false
  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container">
      {src && fallida !== src ? (
        <img
          src={src}
          alt={nombre}
          width={800}
          height={600}
          loading="lazy"
          decoding="async"
          onError={() => setFallida(src)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-outline" aria-hidden="true">
          <Icon name={bebida ? 'local_cafe' : 'restaurant'} />
        </div>
      )}
    </div>
  )
}
