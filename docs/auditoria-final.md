# Auditoría de calidad final — Cafetería ITSH

**Fecha:** 2026-11-28 · **Responsable:** Valeria Herrera Juarez · **Jira:** CAF-22

## 1. Verificaciones ejecutadas

Comandos corridos en esta fecha, desde el paquete de cada uno.

| Paquete | `typecheck` | `test` | `build` |
|---|---|---|---|
| `backend/` | Sin errores | 12 archivos y 77 pruebas aprobadas, 0 fallidas | Sin errores |
| `frontend/` | Sin errores | 11 archivos y 36 pruebas aprobadas, 0 fallidas | Sin errores (54 módulos, JS de 93 KB comprimido) |

Las cifras coinciden con las del cierre del Sprint 7 (`docs/aseguramiento-calidad-sprint-7.md`, sección 8): no hay regresión.

## 2. Defectos encontrados y resueltos en esta auditoría

| ID | Descripción | Severidad | Resolución |
|---|---|---|---|
| A-01 | `npm run build` del backend compila `tests/` a `dist/tests` y Vitest los ejecutaba otra vez: reportaba 24 archivos y 154 pruebas en lugar de 12 y 77 | Media (cifras de calidad infladas) | `backend/vitest.config.ts` excluye `dist/**`; la corrida vuelve a dar 12 y 77 |
| A-02 | `backend/.env.local-backup` quedaba fuera de `.gitignore` y podía subirse al repositorio por error | Media (riesgo de filtrar credenciales) | `.gitignore` ignora `.env.*` y conserva `.env.example`; el archivo ya figura como ignorado |
| A-03 | `docs/sprints.md` saltaba del Sprint 5 al 7 y decía "5 sprints × 2 semanas" | Baja | Se agregó el Sprint 6, se corrigió la duración y se marcó el cierre del 6 y del 7 |

## 3. Recorrido del flujo completo en la aplicación desplegada (28 de noviembre)

Sitio: `https://cafe-itsh-web.onrender.com`. El recorrido se hizo con las cuentas de administrador, cliente, cocina y caja. Las 21 capturas están en `docs/evidencias/recorrido/`.

| Paso | Qué se comprobó | Resultado |
|---|---|---|
| 1 | Administrador: inicio con conteos (3 usuarios, 8 platillos, 8 publicados) y platillo marcado no disponible, guardado en el servidor | Aprobado |
| 2 | Cliente: el platillo no disponible no se puede agregar; carrito de $55.00 que se conserva al recargar | Aprobado |
| 3 | Hora de recogida a menos de 10 minutos: error claro y sin crear pedido | Aprobado |
| 4 | Pedido válido con pago simulado: folio `A-20261128-0001`, estado `Pagado`, referencia de pago simulada | Aprobado |
| 5 | Cocina: el pedido aparece en la cola, pasa a `En preparación` y a `Listo` | Aprobado |
| 6 | Cliente: aviso "¡Tu pedido ... está listo para recoger!" y estado `Listo` en `/mis-pedidos` | Aprobado |
| 7 | Caja: contador de entregas, búsqueda por folio y entrega del pedido | Aprobado |
| 8 | Mostrador: monto insuficiente rechazado; cobro de $50 sobre $43 con folio `M-20261128-0001` y cambio de $7.00; el pedido llega a cocina y se entrega | Aprobado |

Además, un cliente que abre `/cocina` recibe "No tienes acceso a esta función" (permisos por rol). Al terminar se restauró la disponibilidad del platillo y los dos pedidos de prueba quedaron `Entregado`.

Observación menor: en caja, el cuadro de la búsqueda por folio sigue mostrando `Listo` después de entregar, hasta volver a buscar.

Antes del recorrido, la API del sitio devolvía "Ocurrió un error inesperado" al iniciar sesión: la contraseña de la base de datos en `DATABASE_URL` de Render ya no era la vigente en TiDB (`Access denied`). Se restableció y se actualizó el 28 de noviembre.

## 3.1 Lo que sigue pendiente de evidencia

Estos puntos requieren a una persona y no hay evidencia generada en esta auditoría:

- Medición de tiempos de caja y de cliente (SC-001 y SC-002): se hará cuando una o más personas hagan las pruebas en la cafetería del ITSH.
- Demo del Sprint 7 con la patrocinadora: el cierre se registró por indicación de la autora del proyecto, sin acta de la demo.
- Defectos D-01 y D-02 de la matriz de calidad (`docs/matriz-calidad*.md`): no se modificó el código de autenticación ni se añadió la prueba de concurrencia en esta auditoría.

## 4. Conclusión

El código está en verde, sin regresiones, y el flujo completo funciona en la aplicación desplegada. Los puntos de la sección 3.1 (tiempos, acta de la demo y defectos D-01 y D-02) deben conservarse como observaciones al entregar.

## 5. Actualización del 30 de noviembre

Las secciones 1 a 4 conservan el registro del 28 de noviembre. Después de esa fecha cambió lo siguiente.

**Verificaciones del 30 de noviembre** (desde el paquete de cada uno):

| Paquete | `typecheck` | `test` | `build` |
|---|---|---|---|
| `backend/` | Sin errores | 14 archivos y 87 pruebas aprobadas, 0 fallidas | Sin errores |
| `frontend/` | Sin errores | 12 archivos y 42 pruebas aprobadas, 0 fallidas | Sin errores |

El aumento respecto al 28 de noviembre (de 77 a 87 pruebas en el backend y de 36 a 42 en el frontend) corresponde a tres commits del 30 de noviembre: respuesta 400 ante JSON inválido, límite de intentos en el inicio de sesión y aceptación obligatoria del aviso de privacidad (`885243b`, `235430a`, `4160fe7`). No es una regresión.

**Rediseño de identidad visual** (posterior al Sprint 7 y sin sprint propio, a petición de la autora del proyecto): paleta en tonos café con acento maíz, tipografía Bricolage Grotesque y Figtree, iconos Material Symbols, menú lateral café plegable, pedidos como tickets con folio, login con ilustración y pantallas de error con la misma identidad. Se entregó en los commits `ce8140f`, `f4d0b4d`, `5b0930c` y `c39a524`, y la referencia vigente es `docs/DESIGN.md`. No agregó pruebas: el cambio es visual y las pruebas existentes siguen en verde.

**Revisión de pantallas** (entorno local, 30 de noviembre): recorrido en escritorio y en vista móvil por los cuatro roles, con el flujo completo de un pedido (cliente, cocina, caja y entrega), validaciones de error, acceso sin permisos y ruta inexistente, sin errores de consola. Hallazgos corregidos: los botones de «Caja» y «Entregas» se iluminaban a la vez en el menú lateral, el folio se partía en dos líneas en el ticket de cobro y la página «no encontrada» no tenía identidad. En el sitio desplegado solo se comprobó la pantalla de inicio de sesión; las pantallas internas no se revisaron en producción.

**Limitaciones que se mantienen:** las capturas de `docs/evidencias/recorrido/` son del 28 de noviembre y muestran el diseño anterior; las descripciones de algunos platillos muestran `??` en lugar de acentos por la codificación de los datos de la base, no por el diseño.
