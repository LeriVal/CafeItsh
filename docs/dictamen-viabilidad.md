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

App móvil nativa, reseñas, lealtad y promociones, inventario y proveedores, notificaciones push, imágenes de platillos y descuentos.
