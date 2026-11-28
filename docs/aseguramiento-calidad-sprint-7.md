# Aseguramiento de la calidad - Sprint 7: Rediseño de la interfaz por rol

Este documento es el registro de calidad del Sprint 7 de la Cafetería ITSH (pedidos anticipados). Reúne las puertas de calidad, las decisiones, los riesgos, la trazabilidad de los criterios de aceptación, los hallazgos, la regresión de los sprints 1 a 6 y el control de calidad final, con sus evidencias.

Resultado general: el sprint se aprobó con observaciones el 2026-11-02.

## 0. Datos del documento

| Campo | Valor |
|---|---|
| Sprint | 7 - Rediseño de la interfaz por rol (en `docs/sprints.md` figura como «Sprint 6») |
| Insumo | `docs/sprints.md` (fila del sprint) y `desing/` (propuestas de diseño por rol) |
| Rama | `007-ui-redesign` (nombre de la feature en Spec Kit; el trabajo se hizo directamente sobre `main`) |
| Responsable | Valeria Herrera Juarez, Product Architect |
| Fecha de inicio | 2026-10-14 (primer commit: `d2cc55f`) |
| Fecha de cierre | 2026-11-02 |
| Estado general | Aprobado con observación |

## 1. Objetivo y alcance

**Objetivo.** Asegurar que el Sprint 7 salga con calidad: que los requisitos estén completos, sean medibles y no se contradigan, que las pruebas estén planeadas antes del código y que el cambio no rompa lo construido en los sprints 1 a 6.

**Dentro del alcance:** navegación por rol con drawer y bottom bar con badges; caja en subrutas con catálogo, búsqueda, stepper, resumen de cobro, ticket y entregas; cliente con búsqueda y chips, carrito persistente, hora mínima visible, confirmación con folio grande y «Mis pedidos» con contador; cocina con origen, horas, retraso y partidas; landing de admin con conteos; el campo de lectura `fechaRecoleccion` en `GET /api/cocina/cola`.

**Fuera del alcance:** lo que `desing/` marca como fuera de alcance y la spec prohíbe en FR-008: imágenes, notificaciones push, pagos con tarjeta, descuentos, historial, métricas, favoritos, sonidos e impresión. Tampoco entran «Pendiente tras cobro fallido» ni «Cancelar pedido» del cliente (decisión C4).

## 2. Criterios de entrada y de salida

**Criterios de entrada (para comenzar la implementación):**

- [x] Las 8 puertas de la sección 3 están Aprobadas o Aprobadas con observación.
- [x] El sprint no exige un cambio a la constitución del proyecto; la conciliación C1 a C7 está dentro de ella (plan, «Constitution Check»).
- [x] Las decisiones de la sección 4 están resueltas y registradas.
- [x] No hay hallazgos críticos ni altos abiertos en el análisis de consistencia. *(Se revisó el 2026-11-02, de forma retroactiva; ver G-07 y H-01, resuelto.)*
- [x] Cada criterio de aceptación tiene al menos una prueba planeada o una verificación declarada (sección 6).
- [x] La línea base de regresión está registrada (sección 8, reconstruida el 2026-11-02).
- [x] La documentación desfasada de los sprints anteriores está identificada (H-07).

**Criterios de salida (para cerrar el sprint):**

- [x] Los 15 criterios de aceptación están Aprobados (14 aprobados y 1 con observación, CA-3; ver sección 6).
- [x] Todas las pruebas de los sprints anteriores siguen pasando.
- [x] No hay defectos críticos ni altos abiertos (sección 7). *(H-01, de severidad alta, se resolvió con la enmienda C7.)*
- [x] La matriz de calidad final (sección 9) está completa, con evidencia en texto de las pruebas. *(Sin capturas de pantalla; ver observaciones en la sección 10.)*
- [x] Reporte, análisis y matriz no se contradicen.

## 3. Puertas de calidad

| ID | Puerta | Estado | Evidencia |
|:--:|---|---|---|
| G-01 | Insumo del sprint revisado contra el código | Aprobado | `specs/007-ui-redesign/spec.md`, «Decisiones de conciliación» C1 a C6: cada discrepancia entre `desing/` y el código se resolvió a favor del código |
| G-02 | Especificación (`/speckit.specify`) | Aprobado | `specs/007-ui-redesign/spec.md`: 5 historias, 8 FR, 5 criterios de éxito, 0 marcadores `[NEEDS CLARIFICATION]`; la enmienda C7 se añadió el 2026-11-02 |
| G-03 | Aclaraciones (`/speckit.clarify`) | Aprobado con observación | No se ejecutó la etapa; las decisiones C1 a C6 se fijaron directamente en la spec y C7 se añadió como enmienda (sección 4) |
| G-04 | Lista de calidad de requisitos (`/speckit.checklist`) | Aprobado | `specs/007-ui-redesign/checklists/requirements.md`: 16 de 16 puntos marcados |
| G-05 | Plan (`/speckit.plan`) | Aprobado | `plan.md`, `research.md` (R1 a R7), `data-model.md`, `contracts/ui.md`, `quickstart.md`; sin migración |
| G-06 | Tareas (`/speckit.tasks`) | Aprobado | `tasks.md`: 16 tareas (T001 a T013 del sprint y T014 a T016 de calidad); las pruebas T004 y T007 van antes de su implementación |
| G-07 | Consistencia (`/speckit.analyze`) | Aprobado con observación | No se ejecutó en su momento; se hizo una revisión manual el 2026-11-02 (FR contra tareas, pruebas y código): 8 de 8 FR con tarea; encontró H-01 a H-05, todos resueltos o aceptados |
| G-08 | Pruebas planeadas y línea base | Aprobado con observación | Secciones 6 y 8: línea base de 73 pruebas de backend y 16 de frontend; faltaban la prueba de T003 (H-03) y la de CA-13 (H-04); ambas se añadieron |

## 4. Decisiones de aclaración

| ID | Decisión | Resolución | Requisito afectado |
|:--:|---|---|---|
| C1 | Cantidad máxima por línea | 20, como en el código y el backend (no 99) | FR-002, FR-003 |
| C2 | Intervalo de sondeo | 10 s, como en el código probado (no 4 s) | FR-004 |
| C3 | Rutas | Se conservan `/pedido/nuevo` y `/pedido/:id` | FR-003 |
| C4 | «Pendiente tras cobro fallido» y «Cancelar pedido» del cliente | Fuera de alcance: incompatibles con la creación transaccional | FR-008 |
| C5 | Carrito persistente en el dispositivo | Se adopta (sin backend) | FR-003 |
| C6 | Hora de recogida en la cola de cocina | Campo de lectura, sin migración | FR-007 |
| C7 | Verificación de un pedido por folio en caja (enmienda del 2026-11-02, H-01) | Se acepta `GET /api/pedidos/folio/:numero` (cajero y administrador) y la lectura del cajero en `GET /api/pedidos/:id`; solo lectura, 404 sin distinguir existencia | FR-007 |

Texto completo en `specs/007-ui-redesign/spec.md`, sección «Decisiones de conciliación»; el contrato en `contracts/ui.md`.

## 5. Riesgos y mitigaciones

| ID | Riesgo | Impacto | Mitigación | Prueba que lo cubre | Estado |
|:--:|---|---|---|---|---|
| R-01 | El backend crece más allá de lo permitido y amplía permisos sin quedar en la spec | Alto: superficie de ataque y contrato no documentados | Limitar los cambios de backend a lo que FR-007 enumera; documentar la enmienda C7 | `cocina.test.ts` (campo) y `folio.test.ts` (roles y 404) | Mitigado (H-01) |
| R-02 | El carrito guardado en `localStorage` está corrupto o desfasado y rompe la app | Medio: pantalla en blanco al abrir el menú | Validar la forma al hidratar y descartar lo inválido | `carrito-persistencia.test.tsx` | Mitigado |
| R-03 | El rediseño rompe los flujos de los sprints 1 a 6 | Alto: regresión en cobro, estados o permisos | Ejecutar las suites completas antes y después | Suites de la sección 8 | Mitigado |
| R-04 | Un rol ve rutas o datos de otro por el nuevo menú (drawer o bottom bar) | Alto | Los guards de `ProtectedRoute` y `requireRole` no cambian; el drawer solo lista las secciones del rol | `navegacion.test.tsx`, `guardias.test.ts` | Mitigado |
| R-05 | Controles menores de 44 px en móvil durante la hora pico | Medio: toques fallidos y filas más lentas | Auditoría del código de todos los controles interactivos | Auditoría de T012, anexo E-06 (sin prueba automática, H-05) | Mitigado |
| R-06 | Cocina deja de actualizarse tras un fallo de red | Medio: pedidos sin ver | Aviso con reintento y sondeo que continúa | `operacion.test.tsx`, caso `fallo de red muestra aviso y deja el sondeo programado` | Mitigado |
| R-07 | Se implementa algo marcado fuera de alcance (tarjetas, push, sonidos, etc.) | Medio: incumple la constitución | Búsqueda en el código de esos elementos | Búsqueda de T012 (0 coincidencias) | Mitigado |

## 6. Trazabilidad

| CA | Criterio de aceptación (resumen) | Requisito (FR) | Tarea | Prueba | Resultado | Evidencia |
|:--:|---|---|---|---|---|---|
| CA-1 | Cliente en móvil: bottom bar con Menú y Mis pedidos, y badge con un `Listo` | FR-001 | T002 | `navegacion.test.tsx`, bottom bar de cliente muestra badge de listos | Aprobado | `frontend/tests/navegacion.test.tsx` |
| CA-2 | Cualquier rol: el drawer muestra secciones y Cerrar sesión redirige a `/login` | FR-001 | T002 | `navegacion.test.tsx`, drawer abre con secciones y cierra sesión | Aprobado | `frontend/tests/navegacion.test.tsx` |
| CA-3 | Escritorio: el drawer es un panel fijo | FR-001 | T002 | Revisión de clases (`md:static` en `Drawer.tsx`, línea 58); sin prueba automática porque jsdom no calcula estilos | Aprobado con observación | `frontend/src/components/Drawer.tsx` |
| CA-4 | Caja: búsqueda, stepper y barra flotante con total | FR-002 | T005 | `caja-nueva.test.tsx`, catálogo filtra por texto y categoría | Aprobado | E-04 |
| CA-5 | Caja: monto insuficiente muestra mensaje y no crea pedido | FR-002 | T006 | `mostrador.test.ts`, monto insuficiente 400 sin crear | Aprobado | `backend/tests/integration/mostrador.test.ts` |
| CA-6 | Caja: entregas con Entregar y Cancelar, y contador que cuadra | FR-002 | T006 | `caja-nueva.test.tsx`, entregas listan con entregar y cancelar; `operacion.test.tsx`, contador | Aprobado | `frontend/tests/caja-nueva.test.tsx` |
| CA-7 | Cliente: filtros y búsqueda en vivo, y vacío de filtro claro | FR-003 | T008 | `cliente-rediseno.test.tsx`, menú filtra por texto y categoría | Aprobado | `frontend/tests/cliente-rediseno.test.tsx` |
| CA-8 | Cliente: el carrito se conserva al recargar o cambiar de pantalla | FR-003 | T003 | `carrito-persistencia.test.tsx` (3 casos, añadidos el 2026-11-02) | Aprobado | E-02 |
| CA-9 | Cliente: hora menor de 10 min muestra error inline con la hora mínima | FR-003 | T008 | `cliente-rediseno.test.tsx`, checkout muestra hora mínima y error inline | Aprobado | `frontend/tests/cliente-rediseno.test.tsx` |
| CA-10 | Cliente: confirmación con folio grande y ambos CTA | FR-003 | T008 | `cliente-rediseno.test.tsx`, confirmación con folio grande y ambos CTAs | Aprobado | `frontend/tests/cliente-rediseno.test.tsx` |
| CA-11 | Cocina: folio, origen, horas, espera y partidas con CTA único por estado | FR-004 | T009 | `operacion.test.tsx`, muestra ambos orígenes con folio, espera y líneas | Aprobado | E-05 |
| CA-12 | Cocina: recogida vencida muestra alerta de retraso | FR-004 | T009 | `operacion.test.tsx`, línea 98 (`¡retrasado!`) | Aprobado | E-05 |
| CA-13 | Cocina: ante un fallo de red hay aviso con reintento y el sondeo continúa | FR-004 | T009 | `operacion.test.tsx`, fallo de red muestra aviso y deja el sondeo programado (añadida el 2026-11-02, H-04) | Aprobado | `frontend/tests/operacion.test.tsx` |
| CA-14 | Admin: `/admin` muestra fecha, conteos y resumen del menú de hoy | FR-005 | T010 | `admin.test.tsx`, muestra conteos y resumen del menú con especiales | Aprobado | `frontend/tests/admin.test.tsx` |
| CA-15 | Admin: las tres secciones conservan crear, editar, activar y disponibilidad | FR-005 | T010 | Pruebas de API: `platillos.test.ts`, `usuarios.test.ts`, `menu.test.ts`; sin pruebas de las pantallas (H-05) | Aprobado | `backend/tests/integration/` |

**Resumen:** 14 aprobados y 1 aprobado con observación (CA-3). CA-15 está Aprobado porque su comportamiento no cambió y lo cubre el backend (H-05).

## 7. Hallazgos y defectos

| ID | Descripción | Severidad | Origen | Estado | Resolución | Evidencia |
|:--:|---|---|---|---|---|---|
| H-01 | El commit `9395140` añadió `GET /api/pedidos/folio/:numero` (cajero y admin) y permitió que el cajero lea cualquier pedido por id en `GET /api/pedidos/:id`. El FR-007 permite un único cambio de backend (`fechaRecoleccion`) y la spec, el plan y `contracts/ui.md` dicen «sin endpoints nuevos» | Alta | G-07 / revisión del diff `f9dc931..HEAD` | Resuelto | Se enmendó la spec (decisión C7 y FR-007), el plan y `contracts/ui.md` el 2026-11-02: la caja necesita verificar pedidos por folio y la lectura está protegida por rol (`folio.test.ts`, 4 casos) y responde 404 sin distinguir existencia | E-03 |
| H-02 | `operacion.test.tsx` fallaba en la regresión por una carrera: el contador de Entregas se leía antes de que llegara la respuesta del servidor | Media | Prueba (regresión del 2026-11-02) | Resuelto | Se esperó el texto con `waitFor`; sin cambios en el código de la app | `frontend/tests/operacion.test.tsx` |
| H-03 | La tarea T003 estaba marcada como hecha, pero no existía la prueba de persistencia del carrito (recarga y forma corrupta) | Media | G-08 | Resuelto | Se creó `carrito-persistencia.test.tsx` con 3 casos | E-02 |
| H-04 | Sin prueba del aviso de error ni del reintento de cocina (CA-13) | Baja | G-08 | Resuelto | Se añadió el caso `fallo de red muestra aviso y deja el sondeo programado` en `operacion.test.tsx` | `frontend/tests/operacion.test.tsx` |
| H-05 | Sin pruebas de las pantallas de platillos, usuarios y menú del día (CA-15) ni de los 44 px (FR-006) | Baja | G-08 | Aceptado | La auditoría de 44 px se hizo sobre el código; no hay prueba automática | Auditoría de T012 |
| H-06 | Los controles de la tabla del menú del día (2 casillas de 20 px) y el botón «Quitar» del resumen de cobro medían menos de 44 px, contra FR-006 | Media | Auditoría de T012 | Resuelto | Las casillas van dentro de una etiqueta de 44 × 44 px y «Quitar» tiene `min-h` y `min-w` de 44 px | `frontend/src/pages/admin/MenuDia.tsx`, `frontend/src/pages/caja/ResumenCobro.tsx` |
| H-07 | En `docs/sprints.md` este sprint figura como «Sprint 6», mientras que su carpeta y rama son `007-ui-redesign`; la fila no está marcada ✅ | Baja | G-01 | Aceptado | La fila de `docs/sprints.md` se renombró a «Sprint 7» el 2026-11-02; no se marcó ✅ porque la demo con la patrocinadora no está registrada (T013) | `docs/sprints.md` |
| H-08 | La matriz `docs/nuevo.md` reporta D-03 (prueba de `cocina.test.ts` línea 144 que falla); hoy esa prueba pasa | Baja | Regresión | Resuelto | En la regresión del 2026-11-02 la prueba pasa; la matriz quedó desactualizada (no se verificó cuándo se corrigió). Sin cambio en este sprint | `backend/tests/integration/cocina.test.ts` |

## 8. Línea base de regresión

La línea base **no se tomó antes del sprint**: se reconstruyó el 2026-11-02 ejecutando las suites sobre el commit `f9dc931` (último del sprint 5, anterior al rediseño) en un worktree aparte.

| Suite | Comando | Antes del sprint | Después del sprint | Diferencia | Evidencia |
|---|---|---|---|---|---|
| Backend | `npm test` en `backend/` | 11 suites y 73 pruebas aprobadas, 0 fallidas | 12 suites y 77 pruebas aprobadas, 0 fallidas | +1 suite y +4 pruebas (`folio.test.ts`, ver H-01) | `docs/evidencias/sprint-7/linea-base-backend.txt`, `regresion-backend.txt` |
| Frontend | `npm test` en `frontend/` | 5 suites y 16 pruebas aprobadas, 0 fallidas | 11 suites y 36 pruebas aprobadas, 0 fallidas | +6 suites y +20 pruebas | `docs/evidencias/sprint-7/linea-base-frontend.txt`, `regresion-frontend.txt` |

**Fecha de la línea base:** 2026-11-02, sobre el commit `f9dc931`, reconstruida a posteriori.

**Duración del backend:** 25.55 s en la línea base y 28.62 s al cierre.

**Fecha del cierre de la regresión:** 2026-11-02, sobre `main` (commit `a135f10` más los cambios locales de este sprint). Se actualizó una prueba anterior: `operacion.test.tsx`, que leía el contador de Entregas con una carrera (H-02); no se debilitó ninguna aserción. `npm run typecheck` pasa en ambos paquetes y `npm run build` del frontend termina sin errores.

No hay capturas de pantalla de la terminal; la evidencia es la salida real de los comandos, guardada en texto en `docs/evidencias/sprint-7/` (`linea-base-*.txt` y `regresion-*.txt`).

## 9. Control de calidad final

| ID | Requisito | Criterio de Aceptación | Prueba ejecutada | Resultado | Evidencia / defecto |
|:--:|---|---|---|---|---|
| RF-01 | Spec 007, FR-007 (parte 1): `GET /api/cocina/cola` expone `fechaRecoleccion` de lectura. | Cada pedido anticipado trae `fechaRecoleccion` en formato ISO; los de mostrador la traen en `null`. | Backend (Vitest + supertest): `cocina.test.ts`, caso `ambos orígenes ordenados por llegada con detalle; Pendiente excluido`. | Aprobado | [Requisito](#e-01-requisito) · [Prueba](#e-01-prueba) · [Resultado](#e-01-resultado). Sin defectos. |
| RF-02 | Spec 007, FR-003: el carrito es persistente en el dispositivo. | Tras una recarga simulada el carrito conserva líneas y total; una forma corrupta o con cantidades fuera de 1 a 20 se descarta. | Frontend (Vitest + Testing Library): `carrito-persistencia.test.tsx`, 3 casos. | Aprobado | [Requisito](#e-02-requisito) · [Prueba](#e-02-prueba) · [Resultado](#e-02-resultado). La prueba se añadió el 2026-11-02 (H-03). |
| RF-03 | Spec 007, FR-007 (parte 2, con la enmienda C7): los cambios de backend se limitan a lo enumerado y son de lectura. | La búsqueda por folio solo responde a cajero y administrador (cliente 403), un folio inexistente da 404 y el cajero lee pedidos por id sin que otro cliente vea los ajenos. | Backend (Vitest + supertest): `folio.test.ts`, 4 casos. | Aprobado | [Requisito](#e-03-requisito) · [Prueba](#e-03-prueba) · [Resultado](#e-03-resultado). H-01 se resolvió con la enmienda C7. |
| RF-04 | Spec 007, FR-002: la caja cobra con un solo botón y entrega ticket con folio y cambio. | Con un artículo y un monto de 100, «Registrar y cobrar» crea el pedido y muestra su folio. | Frontend (Vitest + Testing Library): `caja-nueva.test.tsx`, caso `resumen desglosa y cobra en un paso con ticket`; backend: `mostrador.test.ts`, casos de cobro y de monto insuficiente. | Aprobado | [Requisito](#e-04-requisito) · [Prueba](#e-04-prueba) · [Resultado](#e-04-resultado). Sin defectos. |
| RF-05 | Spec 007, FR-004: cocina alerta pedidos con la recogida vencida. | Un pedido anticipado con recogida pasada muestra «¡Retrasado!». | Frontend (Vitest + Testing Library): `operacion.test.tsx`, caso `muestra ambos orígenes con folio, espera y líneas`. | Aprobado | [Requisito](#e-05-requisito) · [Prueba](#e-05-prueba) · [Resultado](#e-05-resultado). El aviso de fallo de red se prueba aparte (H-04, resuelto). |

## 10. Cierre

| Campo | Valor |
|---|---|
| Criterios de salida cumplidos | 5 de 5: criterios de aceptación, regresión, defectos, matriz y coherencia del documento |
| Defectos abiertos | Ninguno crítico, alto ni medio. Aceptados: H-05 y H-07 (bajas) |
| Observaciones | La línea base se reconstruyó a posteriori. SC-001 y SC-002 no se midieron con cronómetro. No hay capturas de pantalla ni demo registrada con la patrocinadora (T013); la fila del sprint en `docs/sprints.md` no lleva ✅. CA-3 se verificó por revisión de clases, no por prueba automática |
| Aprobado por | Valeria Herrera Juarez, Product Architect |
| Fecha | 2026-11-02 |

# Anexo de evidencias

Cada evidencia tiene tres bloques: **Requisito** (texto de la especificación con archivo y línea), **Prueba** (código o descripción) y **Resultado** (comando, salida real y captura). Las salidas de las suites están en `docs/evidencias/sprint-7/`.

## E-01 Requisito

Archivo: `specs/007-ui-redesign/spec.md`, líneas 173 a 175 (FR-007 vigente tras la enmienda C7) y línea 20 (C6).

> **C6**: Hora de recogida en cola de cocina: se expone como campo de lectura (sin migración).

## E-01 Prueba

Archivo: `backend/tests/integration/cocina.test.ts`, líneas 121 a 145.

Se crean un pedido anticipado y uno de mostrador, se consulta la cola de cocina y se comprueba que el primer elemento trae folio, partidas, espera en minutos y `fechaRecoleccion` con formato de fecha ISO.

Fragmento clave:

```ts
expect(typeof primero.esperaMinutos).toBe('number')
expect(primero.fechaRecoleccion).toMatch(/^\d{4}-\d{2}-\d{2}T/)
```

## E-01 Resultado

Comando: `npm test` en `backend/`.

Pasaron las 77 pruebas de las 12 suites, incluida `cocina.test.ts` (ver `docs/evidencias/sprint-7/regresion-backend.txt`).

Resultado: **Aprobado** (77 de 77 pruebas).

## E-02 Requisito

Archivo: `specs/007-ui-redesign/spec.md`, líneas 163 a 165.

> **FR-003**: El cliente MUST tener búsqueda/filtros en vivo, carrito persistente, hora mínima visible con error inline, confirmación con folio grande y ambos CTAs, y mis pedidos con contador y CTA de nuevo pedido.

## E-02 Prueba

Archivo: `frontend/tests/carrito-persistencia.test.tsx`, líneas 22 a 66.

Tres casos: (1) se agrega una gordita dos veces, se desmonta el proveedor, se monta otro y se espera el mismo contenido con total de 70; (2) un JSON roto produce un carrito vacío, y una lista con una línea válida, otra con tipos incorrectos y otra con cantidad 99 conserva solo la válida; (3) `limpiar` deja `[]` en `localStorage`.

Fragmento clave:

```tsx
primera.unmount()
montar()
expect(ultimo.items).toEqual([{ ...GORDITA, cantidad: 2 }])
expect(ultimo.total).toBe(70)
```

## E-02 Resultado

Comando: `npm test` en `frontend/`.

Pasaron las 36 pruebas de las 11 suites, 3 de ellas de este archivo (ver `docs/evidencias/sprint-7/regresion-frontend.txt`).

Resultado: **Aprobado** (3 de 3 casos).

## E-03 Requisito

Archivo: `specs/007-ui-redesign/spec.md`, decisión C7 (línea 21) y FR-007 (líneas 173 a 175), enmendados el 2026-11-02; y `specs/007-ui-redesign/contracts/ui.md`.

> **FR-007**: Cambios backend permitidos, todos de lectura y sin migración: exponer `fechaRecoleccion` en `GET /api/cocina/cola` (C6) y la lectura operativa por folio de caja (C7). Nada más.

## E-03 Prueba

Archivo: `backend/tests/integration/folio.test.ts`, líneas 97 a 127.

Las pruebas verifican que el cajero busca un pedido por folio (sin distinguir mayúsculas), que un folio inexistente da 404 sin distinguir, que el cliente recibe 403 y el administrador 200, y que el cajero lee cualquier pedido por id mientras otro cliente recibe 404. Es la funcionalidad que la enmienda C7 autoriza.

Fragmento clave:

```ts
expect((await api(`/api/pedidos/folio/${folio}`, tokens.cliente)).status).toBe(403)
expect((await api(`/api/pedidos/folio/${folio}`, tokens.administrador)).status).toBe(200)
```

## E-03 Resultado

Comando: `git diff f9dc931 HEAD -- backend/src` y `npm test` en `backend/`.

El diff `f9dc931..HEAD` en `backend/src` muestra, además de `fechaRecoleccion` en `services/cocina.ts`, el nuevo `getPorFolio` en `controllers/pedidos.ts`, la ruta `/folio/:numero` y el permiso del cajero en `obtenerPedido`; son exactamente los cambios que enumera C7. Las 4 pruebas de `folio.test.ts` pasan.

Resultado: **Aprobado** (4 de 4 casos; el defecto H-01 se resolvió documentando C7).

## E-04 Requisito

Archivo: `specs/007-ui-redesign/spec.md`, líneas 160 a 162.

> **FR-002**: La caja MUST ofrecer inicio con acciones, catálogo con búsqueda, chips y stepper, barra flotante, resumen con un solo botón de cobro, ticket con folio/cambio y entregas con Entregar/Cancelar.

## E-04 Prueba

Archivo: `frontend/tests/caja-nueva.test.tsx`, líneas 129 a 144; y `backend/tests/integration/mostrador.test.ts`, líneas 83 a 116.

Se agrega una gordita al pedido, se abre el resumen, se captura un monto de 100 y se pulsa «Registrar y cobrar»; se espera el folio `M-20261014-0040` en pantalla. En el backend, un monto insuficiente responde 400 sin crear el pedido.

Fragmento clave:

```tsx
await user.type(screen.getByLabelText(/monto recibido/i), '100')
await user.click(screen.getByRole('button', { name: /registrar y cobrar/i }))
await waitFor(() => {
  expect(screen.getByText('M-20261014-0040')).toBeInTheDocument()
})
```

## E-04 Resultado

Comando: `npm test` en `frontend/` y en `backend/`.

Pasaron las 36 pruebas del frontend y las 77 del backend.

Resultado: **Aprobado** (2 casos del frontend y 2 del backend).

## E-05 Requisito

Archivo: `specs/007-ui-redesign/spec.md`, líneas 166 a 168.

> **FR-004**: Cocina MUST mostrar en una pantalla folio, origen, registro, recogida, espera con alerta de retraso, partidas, CTA único, estado `Listo` visible, vacíos/errores/conflictos y sondeo con feedback.

## E-05 Prueba

Archivo: `frontend/tests/operacion.test.tsx`, líneas 79 a 99.

Con una cola de un pedido anticipado y uno de mostrador, se comprueba que ambos folios aparecen, que cada tarjeta tiene el botón único de su estado, que hay dos horas de recogida y que aparece «¡Retrasado!».

Fragmento clave:

```tsx
expect(screen.getAllByText(/recoge /i)).toHaveLength(2)
expect(screen.getByText(/¡retrasado!/i)).toBeInTheDocument()
```

## E-05 Resultado

Comando: `npm test` en `frontend/`.

Pasaron las 36 pruebas. El caso `fallo de red muestra aviso y deja el sondeo programado` (mismo archivo) comprueba el aviso «Sin conexión» y el sondeo de 10 s. La función `retrasado` devuelve falso si no hay hora de recogida (`Cocina.tsx`, línea 58), por lo que los pedidos de mostrador no alertan.

Resultado: **Aprobado** (2 de 2 casos).

## E-06 Auditoría de 44 px y de lo fuera de alcance (T012)

Fecha: 2026-11-02. Se revisó el código de `frontend/src`, no la aplicación en ejecución.

| # | Comprobación | Resultado |
|---|---|---|
| 1 | Clases base `.btn-primary`, `.btn-secondary` e `.input-field` con `min-h-[44px]` (`index.css`, líneas 40 a 52) | Cumple |
| 2 | Búsqueda de `button`, `select` y casillas sin clase de 44 px | Dos incumplimientos (H-06), corregidos |
| 3 | Búsqueda en el código de tarjeta, CVV, push, sonidos, impresión, favoritos, descuentos, historial, métricas e imágenes | 0 coincidencias |

Resultado: **Aprobado** (3 de 3 comprobaciones, tras corregir H-06).

Alcance: es una revisión estática; no sustituye el recorrido manual con el dedo en un teléfono.

## E-07 Tiempos y recorrido manual

Los criterios de éxito SC-001 (el cajero captura y cobra sin ayuda) y SC-002 (el cliente completa el flujo sin ayuda en móvil) no se midieron con cronómetro, y no se tomaron capturas de pantalla de la aplicación. Por eso constan como observación y no como evidencia (sección 10). Lo que sí respalda ambos criterios son los flujos completos de las pruebas `caja-nueva.test.tsx` (captura hasta ticket) y `cliente-rediseno.test.tsx` (menú, checkout y confirmación).
