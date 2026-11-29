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

## 3. Lo que no se pudo verificar desde el código

Estos puntos requieren a una persona y no hay evidencia generada en esta auditoría. Constan como pendientes de evidencia aunque la tarea esté cerrada en Jira:

- Recorrido manual del flujo completo (menú, pedido, pago, cocina, listo, aviso y recogida) en la aplicación desplegada en Render.
- Medición de tiempos de caja y de cliente (SC-001 y SC-002) y capturas de pantalla.
- Demo del Sprint 7 con la patrocinadora: el cierre se registró por indicación de la autora del proyecto, sin acta de la demo.
- Defectos D-01 y D-02 de la matriz de calidad (`docs/matriz-calidad*.md`): no se modificó el código de autenticación ni se añadió la prueba de concurrencia en esta auditoría.

## 4. Conclusión

El código está en verde y sin regresiones. Los puntos de la sección 3 deben conservarse como observaciones al entregar.
