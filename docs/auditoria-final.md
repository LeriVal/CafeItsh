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
| `backend/` | Sin errores | 15 archivos y 90 pruebas aprobadas, 0 fallidas | Sin errores |
| `frontend/` | Sin errores | 12 archivos y 44 pruebas aprobadas, 0 fallidas | Sin errores |

El aumento respecto al 28 de noviembre (de 77 a 90 pruebas en el backend y de 36 a 44 en el frontend) corresponde a cambios del 30 de noviembre: respuesta 400 ante JSON inválido, límite de intentos en el inicio de sesión, aceptación obligatoria del aviso de privacidad (`885243b`, `235430a`, `4160fe7`), la corrección de zona horaria descrita abajo (3 pruebas nuevas en `tests/integration/zona-horaria.test.ts`) y la corrección del menú lateral plegado por usuario (2 pruebas nuevas en `tests/navegacion.test.tsx`). No es una regresión.

**Rediseño de identidad visual** (posterior al Sprint 7 y sin sprint propio, a petición de la autora del proyecto): paleta en tonos café con acento maíz, tipografía Bricolage Grotesque y Figtree, iconos Material Symbols, menú lateral café plegable, pedidos como tickets con folio, login con ilustración y pantallas de error con la misma identidad. Se entregó en los commits `ce8140f`, `f4d0b4d`, `5b0930c` y `c39a524`, y la referencia vigente es `docs/DESIGN.md`. No agregó pruebas: el cambio es visual y las pruebas existentes siguen en verde.

**Revisión de pantallas** (entorno local, 30 de noviembre): recorrido en escritorio y en vista móvil por los cuatro roles, con el flujo completo de un pedido (cliente, cocina, caja y entrega), validaciones de error, acceso sin permisos y ruta inexistente, sin errores de consola. Hallazgos corregidos: los botones de «Caja» y «Entregas» se iluminaban a la vez en el menú lateral, el folio se partía en dos líneas en el ticket de cobro, la página «no encontrada» no tenía identidad y las casillas de verificación salían en el azul nativo del navegador. Después, al cambiar de cuenta, el menú lateral aparecía plegado (solo iconos) porque la preferencia de plegado se guardaba para todo el navegador y no por usuario; ahora se guarda por usuario, con pruebas de regresión. En el sitio desplegado solo se comprobó la pantalla de inicio de sesión; las pantallas internas no se revisaron en producción.

**Defecto encontrado y corregido: desajuste de zona horaria en ejecución local.** Al regenerar las capturas se vio que un pedido con recogida a las 15:45 aparecía como 09:45 p.m., y que con otra combinación de zonas la cocina mostraba «360 min en espera» en un pedido recién creado. La API guarda y lee las fechas asumiendo UTC, pero el pool de MySQL usaba la zona del equipo (en local, America/Mexico_City), lo que desplazaba 6 horas la hora de recogida y el tiempo de espera. En Render no ocurría porque Node y la base corren en UTC. Se corrigió en `backend/src/db/pool.ts` (cliente con `timezone: 'Z'` y `SET time_zone = '+00:00'` en cada conexión) y se agregó la prueba de regresión `tests/integration/zona-horaria.test.ts`, que sin la corrección falla con el desfase de -21 600 s. Las filas locales anteriores a la corrección conservan su hora antigua; no afecta a producción.

**Capturas del recorrido regeneradas.** Las 21 capturas de `docs/evidencias/recorrido/` se regeneraron el 30 de noviembre con el diseño nuevo, siguiendo los mismos pasos del recorrido de la sección 3 (folios `A-20261130-0001` y `M-20261130-0001`, carrito de $55.00, cobro de $50 sobre $43 con cambio de $7.00). A diferencia de las del 28 de noviembre, se tomaron en el entorno local y no en el sitio desplegado, porque no se dispone de las credenciales de producción. Las capturas 07, 08, 09 y 11, que muestran la hora de recogida, se repitieron después de la corrección de zona horaria. La tabla de la sección 3 sigue siendo el registro de la corrida del 28 de noviembre en el sitio desplegado.

**Limitación que se mantiene:** las descripciones de algunos platillos muestran `??` en lugar de acentos por la codificación de los datos de la base local, no por el diseño.

## 6. Mejoras posteriores al MVP (30 de noviembre)

A petición de la autora del proyecto se agregaron a la spec maestra 001 (FR-030 a FR-038), sin crear un sprint nuevo, las funciones siguientes. Cada una tiene pruebas automáticas.

| Función | FR | Qué se verificó |
|---|---|---|
| Copiar el menú del último día publicado | FR-030 | Copia precio, especial y disponibilidad, omite platillos inactivos, no duplica y valida fechas |
| Reporte y corte del día con CSV | FR-031 | Ventas sin cancelados ni pendientes de pago, por tipo, estado y platillo; tiempos promedio; límites del día de México; CSV con BOM |
| Aviso push de pedido listo | FR-032 | Envío a todos los dispositivos, limpieza de suscripciones muertas, un fallo no afecta al cambio de estado; requiere claves VAPID |
| Recuperar contraseña | FR-033 | Respuesta idéntica exista o no la cuenta, token de un solo uso con hash y vencimiento, enlace generado por el administrador |
| Cancelación por el cliente | FR-034 | Solo Pendiente o Pagado, reembolso simulado, 404 para pedidos ajenos y cancelación contra preparación simultáneas |
| Hora de corte y cupo por franja | FR-035 | Corte, franja llena con sugerencia de la siguiente, cancelar libera lugar y pedidos simultáneos no rebasan el cupo |
| Pedir de nuevo | FR-036 | Empareja por platillo con el menú de hoy, usa el precio de hoy y avisa lo no disponible |
| Registro sin revelar cuentas (D-01) | FR-037 | Misma respuesta con correo nuevo o repetido, registros simultáneos sin duplicar |
| PWA instalable | FR-038 | Manifiesto e iconos, service worker (pantalla sin conexión, sin caché de la API), instalar app y aviso de sin conexión |

**Defecto D-02 cerrado:** `tests/integration/concurrencia-cobros.test.ts` (cobros simultáneos, cambios de estado simultáneos y aislamiento entre pedidos).

**Verificaciones del 30 de noviembre al terminar:** backend 22 archivos y 147 pruebas, frontend 19 archivos y 97 pruebas, `typecheck` y `build` sin errores en ambos.

**Comprobado en el navegador (entorno local):** reporte y configuración del administrador, copiar menú, franjas con cupo en el checkout, cancelar un pedido, «Pedir de nuevo» y las pantallas de recuperación. La PWA se probó con el build de producción: el service worker se registra, guarda solo recursos estáticos (ninguna ruta de la API) y, con el servidor apagado, la app muestra su pantalla propia sin conexión.

**Pendiente de configurar en producción:** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (push; se generan con `npm run vapid`) y `SMTP_URL`, `SMTP_FROM` y `APP_URL` (correo de recuperación). Sin ellas el push y el correo quedan desactivados sin error y el resto funciona. Las tablas nuevas se crean solas al arrancar el servidor.

**No verificado:** la entrega real de una notificación push a un dispositivo (se probó con un enviador simulado), el envío real de correo por SMTP y la instalación de la app en un teléfono; requieren las claves y un dispositivo.
