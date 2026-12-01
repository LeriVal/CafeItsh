# Dictamen de viabilidad y deuda técnica — Cafetería ITSH

**Fecha:** 2026-11-28 · **Jira:** CAF-24

## Dictamen

El MVP es **viable para un piloto controlado** en la cafetería del ITSH. **No está listo para producción abierta** hasta resolver la deuda de las secciones 1 y 2.

## 1. Deuda que bloquea producción

| Deuda | Riesgo | Acción sugerida |
|---|---|---|
| El pago es simulado (`ProveedorPago`), sin dinero real | No se puede cobrar en línea | Integrar una pasarela real detrás de la misma interfaz; no guardar datos de tarjeta |
| Sin respaldos programados de la base de datos | Pérdida de pedidos y usuarios | Programar respaldos en TiDB o en el hosting elegido |
| Sin revisión de seguridad formal | Fallos de seguridad sin detectar | Revisión de autenticación, CORS y secretos antes de abrir el acceso |
| Defectos D-01 y D-02 de la matriz de calidad abiertos | El registro revela si un correo existe; el cobro simultáneo no tiene prueba | Corregir la respuesta del registro y agregar la prueba de concurrencia |

## 2. Deuda operativa

| Deuda | Riesgo | Acción sugerida |
|---|---|---|
| Plan gratuito de Render con arranque en frío | La primera petición tarda al despertar la API | Plan de pago o un servicio que mantenga activa la API en horario de receso |
| Aviso de pedido listo solo dentro de la aplicación | El cliente debe tener la app abierta | Canal externo (correo o mensajería) si la patrocinadora lo aprueba |
| SC-001 y SC-002 sin medición, y sin demo registrada | No hay prueba de la reducción del 50 % de espera | Medir en una semana de piloto contra la línea base |

## 3. Deuda de documentación y alcance

- La constitución pide shadcn/ui y una carpeta `database/`; el proyecto usa componentes propios y `migrations/`. Enmendar la constitución o alinear el código.
- La regla de 44 px se revisó solo leyendo el código, no con la aplicación en un teléfono.
- El presupuesto usa horas estimadas, no registradas.

## 4. Fuera del MVP por decisión de alcance

App móvil nativa, reseñas, lealtad y promociones, inventario y proveedores, imágenes de platillos y descuentos. (Las notificaciones push del navegador, antes aquí, se aprobaron el 30 de noviembre como FR-032; ver la sección 5.)

## 5. Actualización del 30 de noviembre

Se incorporaron a la spec maestra 001 (FR-030 a FR-038, sin sprint nuevo) las mejoras siguientes. El dictamen general no cambia: sigue siendo viable para un piloto controlado.

| Antes | Ahora |
|---|---|
| D-01: el registro revelaba si un correo existía | Resuelto: la respuesta es la misma con un correo nuevo o ya registrado (FR-037), con prueba |
| D-02: el cobro simultáneo no tenía prueba | Resuelto: `tests/integration/concurrencia-cobros.test.ts` (cobros y cambios de estado simultáneos dejan un solo resultado) |
| Aviso de pedido listo solo dentro de la aplicación | Resuelto en código: push del navegador si el cliente lo activa (FR-032). **Falta configurar** las claves `VAPID_*` en Render; sin ellas el push queda desactivado y el aviso en la app sigue igual |
| SC-001 y SC-002 sin forma de medirse | El reporte del día (FR-031) entrega tiempos promedio de espera, preparación y entrega; falta ejecutar la semana de piloto |
| Cliente sin salida si olvidaba su contraseña | Recuperación por enlace de un solo uso (FR-033). **Falta configurar** `SMTP_URL` para el envío por correo; sin él, el administrador genera el enlace en persona desde Usuarios |

**Sigue abierto:** pago simulado, respaldos programados, revisión de seguridad formal, arranque en frío del plan gratuito de Render, y la configuración en producción de VAPID y SMTP. Las dependencias nuevas (`nodemailer`, `web-push`) no tuvieron revisión de seguridad propia más allá de `npm audit`.

