# Cafetería ITSH - Backlog en las 5 fases del PMI, con fechas

> **Proyecto:** Sistema de Pedidos Anticipados de la Cafetería del ITSH. **Corte:** 2026-11-28.
> **Calendario:** inicio el **1 de septiembre de 2026**, entrega el **30 de noviembre** y holgura del **1 al 5 de diciembre**.
> **Formato:** estilo Jira. Cada fase del PMI es una **épica** con su ventana de fechas y cada entregable es una **historia de usuario** con sus criterios de aceptación.
> **Estado:** ✅ Listo · 🔄 En curso · ⬜ Por hacer.
> **Fechas:** se conservan las ventanas del calendario de Motorix. Los commits del repositorio caen el 13 y 14 de octubre (sprints 1 a 5 y rediseño), el 18 de octubre (documentación y evidencias), el 2 de noviembre (aseguramiento de calidad del Sprint 7, según su documento) y el 27 de noviembre (despliegue y ajustes finales). Las fechas posteriores al corte son planificadas.

**Línea de tiempo**

| Periodo | Fechas | Fase / trabajo | Estado |
|---|---|---|---|
| Septiembre | 1 al 7 sep | CAF-1 Inicio | ✅ |
| Septiembre y octubre | 8 sep al 9 oct | CAF-2 Planificación | ✅ |
| Octubre | 10 al 17 oct | CAF-3 Ejecución: sprints 1 a 4 (MVP) | ✅ |
| Octubre | 17 al 26 oct | CAF-4 Monitoreo: auditoría del MVP | ✅ |
| Octubre y noviembre | 27 oct al 1 nov | Sprint 5 (seguimiento y avisos, construcción y auditoría) | ✅ |
| Noviembre | 2 al 19 nov | Reporte, matriz de calidad y ajuste del alcance | ✅ |
| Noviembre | 20 al 24 nov | Sprint 6: aseguramiento de calidad y correcciones del MVP | ✅ |
| Noviembre | 25 al 29 nov | Sprint 7: rediseño de la interfaz por rol y despliegue | 🔄 |
| Noviembre | 30 nov | Auditoría final, cierre y **entrega** | ⬜ |
| Diciembre | 1 al 5 dic | **Holgura** (reserva: no se trabaja en nada, salvo que el tiempo esté muy justo) | ⬜ |

```text
Sep ───────────── Oct ───────────── Nov ──────────── Dic
1      8        10   17   26 1   19  20   25   30 1      5
[Inicio][Planificación][S1-S4][Aud MVP][S5][..][S6][S7][Cierre][Holgura]
```

**Resumen por fase**

| Épica | Fase PMI | Fechas | Historias | Estado |
|---|---|---|---|---|
| CAF-1 | Inicio | 1 al 7 sep | CAF-6 a CAF-8 | ✅ |
| CAF-2 | Planificación | 8 sep al 9 oct | CAF-9 a CAF-12 | ✅ |
| CAF-3 | Ejecución | 10 oct al 29 nov | CAF-13 a CAF-19 | 🔄 |
| CAF-4 | Monitoreo y control | 17 oct al 30 nov | CAF-20 a CAF-22 | 🔄 |
| CAF-5 | Cierre | 30 nov | CAF-23 a CAF-25 | ⬜ |

**Roles:** gestor del proyecto (el alumno), docente / patrocinadora, administrador, cajero, cocinero y cliente (alumno o docente del ITSH).

---

## CAF-1 · Inicio (Initiation) · 1 al 7 sep · ✅

### CAF-6 · Acta de constitución
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 1 al 3 sep · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero un acta de constitución con el propósito, los objetivos y el alcance inicial para acordar con la patrocinadora qué se construye.
- **Criterios de aceptación:**
  - Describe el problema: en los recesos de la cafetería hay filas largas y errores por pedidos dictados de forma verbal.
  - Fija tres objetivos medibles: reducir al menos 50 % la espera en caja durante los recesos, lograr que el 100 % de los pedidos anticipados tenga al menos 10 minutos de anticipación y reducir los errores de comunicación verbal.
  - Define el alcance del MVP y lo que queda fuera (`docs/spec-input.md` y constitución, principio I).

### CAF-7 · Registro de interesados
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 4 al 5 sep · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero un registro de interesados con su interés e influencia para saber a quién sirve cada funcionalidad.
- **Criterios de aceptación:**
  - Incluye administrador, cajero, cocinero y cliente (alumno o docente), cada uno con su interés y su influencia.
  - La patrocinadora figura como quien valida la demostración funcional.

### CAF-8 · Concepción arquitectónica
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 6 al 7 sep · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero definir el stack y el uso de IA generativa para estructurar el desarrollo desde el inicio.
- **Criterios de aceptación:**
  - Una sola aplicación web en React 19 con TypeScript, Vite y Tailwind; API en Node.js con Express; MySQL 8.0 sin ORM; autenticación con JWT; pago simulado detrás de la interfaz `ProveedorPago`.
  - Desarrollo con Claude Code y Spec Kit; la constitución manda sobre cualquier otro documento.

---

## CAF-2 · Planificación (Planning) · 8 sep al 9 oct · ✅

### CAF-9 · Especificación del sistema
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 8 sep al 9 oct (sprints 1 a 4); cada sprint posterior se especifica al iniciar · **Estado:** ✅ Hecho (sprints 1 a 5 y rediseño de UI); el cierre de la demo del Sprint 7 sigue abierto
- **Historia:** Como gestor del proyecto, quiero especificar cada sprint antes de construirlo para que la IA implemente lo pedido y no lo que inventó.
- **Criterios de aceptación:**
  - Cada sprint tiene su especificación, su plan, su modelo de datos, sus contratos y su lista de tareas en `specs/00N-*/`.
  - La spec maestra `001-pedidos-anticipados-cafeteria` define 6 historias y 29 requisitos funcionales; cada sprint referencia un subconjunto.
  - Los criterios de login y mostrador están escritos en formato EARS.

### CAF-10 · Alcance y Product Backlog
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 8 sep al 9 oct; actualizado el 19 nov · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero un enunciado de alcance y un backlog de historias para controlar qué entra y qué no.
- **Criterios de aceptación:**
  - La spec maestra tiene 6 historias de usuario (US1 a US6) y 29 requisitos funcionales (FR-001 a FR-029) con criterios de aceptación.
  - **Entra:** usuarios y roles, gestión y consulta del menú, platillos, pedidos anticipados, pedidos de mostrador, pago anticipado simulado, cola de cocina, estados de pedido y aviso de pedido listo.
  - **Queda fuera:** app móvil nativa, reseñas, lealtad y promociones, inventario y proveedores, pagos con tarjeta real, notificaciones push, imágenes, descuentos e historial (constitución y FR-029).

### CAF-11 · Presupuesto integral
- **Tipo:** Historia · **Prioridad:** Media · **Fechas:** 1 al 9 oct · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero un presupuesto con mano de obra, IA, alojamiento y reserva de riesgos para justificar el costo del proyecto.
- **Criterios de aceptación:**
  - La reserva de riesgos es el 15% del subtotal.
  - El presupuesto es el mismo que el del reporte de Notion (sección 2.3, «Presupuesto por categoría»).
  - La mano de obra es un costo equivalente: el alumno no recibe pago.

| Categoría | Cálculo | Subtotal (MXN) |
|---|---|---|
| Mano de obra (gestión): horas de prompting y especificación (Hp), con Spec Kit y OpenCode | 90 h × $150 | $13,500.00 |
| Mano de obra (pruebas): horas de depuración y correcciones (Hd), con Vitest | 30 h × $150 | $4,500.00 |
| Herramientas de IA | 1 mes × 20 USD (tipo de cambio 18.79 MXN/USD) | $376.00 |
| Alojamiento / hosting | Render plan Free (API Express y frontend estático); base de datos por `DATABASE_URL`, compatible con TiDB | $0.00 |
| **Subtotal de las cuatro categorías** | | **$18,376.00** |
| Reserva de riesgos | $18,376.00 × 15% | $2,756.40 |
| **Costo total** | | **$21,132.40** |

### CAF-12 · Plan de gestión de riesgos
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 1 al 9 oct · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero identificar los riesgos con su probabilidad, impacto y respuesta para actuar antes de que afecten la entrega.
- **Criterios de aceptación:**
  - Cada riesgo tiene probabilidad (A, M o B), impacto, respuesta, plazo y estado.
  - Cubre los riesgos base: recursos, operación, desempeño, claridad, alcance, costo y tiempo.

| No. | Riesgo | Prob. | Impacto | Respuesta | Plazo | Estado |
|---|---|---|---|---|---|---|
| 1 | Escasez de recursos: depende de la cuota de Claude Pro | M | El avance se detiene a mitad de un sprint | Sprints cortos y commits pequeños por capa | Continuo | Vigilado |
| 2 | Contratiempos operativos: internet, MySQL local contra TiDB en la nube y versiones | M | La API despliega distinto de lo probado (caso de los triggers, corregido el 27 nov) | Fijar versiones, documentar el entorno y probar las migraciones en ambos motores | Antes de cada sprint | Mitigado |
| 3 | Bajo desempeño del código generado por IA | M | Estados mal validados o errores en totales y pagos | Pruebas automáticas (77 de backend y 36 de frontend) y estados validados por datos | Cada sprint | Mitigado |
| 4 | Falta de claridad en lo que se pide a la IA | A | Se implementa algo distinto de lo pedido | Aclarar decisiones antes de programar (conciliaciones C1 a C7 del Sprint 7) | Antes de programar | Mitigado |
| 5 | Corrupción del alcance | A | El MVP no se termina de demostrar y el costo crece | Constitución, spec maestra y descartes por escrito (FR-008 del Sprint 7) | Continuo | Controlado |
| 6 | Costos y tiempo sin registro de horas | M | Se subestima el costo y no hay reserva | Reserva del 15% y registro de horas | Desde el Sprint 6 (20 nov) | Abierto |
| 7 | Cierre del 30 de noviembre con la demo del Sprint 7 sin aprobar | M | La auditoría final y el cierre quedan sin respaldo de la patrocinadora | Agendar la demo antes del 30 nov y marcarla en `docs/sprints.md` | Antes del 30 nov | Abierto |
| 8 | Cuentas y secretos expuestos (hay `backend/.env.local-backup` sin versionar) | M | Una credencial llega al repositorio | Ignorar o borrar el archivo y no commitear `.env*` | Antes de la entrega | Abierto |

---

## CAF-3 · Ejecución (Execution) · 10 oct al 29 nov · 🔄

> Cada historia es un sprint y enlaza las historias (US) y requisitos (FR) de la spec maestra 001.

### CAF-13 · Sprint 1: base y autenticación
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 10 al 11 oct · **Estado:** ✅ Hecho · **Producto:** US6, FR-001 a FR-003 · `specs/002-foundation-auth/`
- **Historia:** Como administrador, quiero iniciar sesión y gestionar cajeros y cocineros para que cada persona entre solo a su módulo.
- **Criterios de aceptación:**
  - Migraciones, login y registro de clientes con JWT y bcrypt, middleware de rol y seed de cuentas operativas.
  - Rutas protegidas por rol en el frontend; un error de acceso no revela si la cuenta existe.

### CAF-14 · Sprint 2: gestión y consulta del menú
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 10 al 11 oct · **Estado:** ✅ Hecho · **Producto:** US5, FR-004 a FR-008 · `specs/003-menu-management/`
- **Historia:** Como administrador, quiero publicar el menú del día para que los clientes lo consulten con precios y disponibilidad.
- **Criterios de aceptación:**
  - CRUD de platillos y menú del día con especiales, precios y disponibilidad.
  - Un platillo no disponible aparece identificado y no se puede seleccionar; los cambios se ven de inmediato en `/menu`.

### CAF-15 · Sprint 3: pedido anticipado y pago
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 11 oct · **Estado:** ✅ Hecho · **Producto:** US1, FR-009 a FR-014 · `specs/004-advance-orders-payment/`
- **Historia:** Como cliente, quiero armar un pedido con al menos 10 minutos de anticipación y pagarlo para evitar la fila.
- **Criterios de aceptación:**
  - Carrito, checkout y confirmación con folio; el pedido pasa a `Pagado` solo con el pago confirmado.
  - El pago simulado rechaza cualquier dato de tarjeta (`CARD_DATA_FORBIDDEN`).

### CAF-16 · Sprint 4: mostrador y cocina
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 11 al 17 oct · **Estado:** ✅ Hecho · **Producto:** US4 y US3, FR-015, FR-016, FR-018 a FR-022 · `specs/005-counter-kitchen/`
- **Historia:** Como cajero, quiero capturar pedidos presenciales y como cocinero ver una sola cola para atender ambos orígenes sin que se bloqueen.
- **Criterios de aceptación:**
  - Captura y cobro de mostrador, cola de cocina con sondeo, transiciones validadas por la tabla `transicion_estado` y entregas.
  - Las transiciones inválidas se rechazan.

### CAF-17 · Sprint 5: seguimiento y avisos
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 27 oct al 1 nov · **Estado:** ✅ Hecho · **Producto:** US2, FR-017, FR-023 a FR-029 · `specs/006-order-tracking-notifications/`
- **Historia:** Como cliente, quiero ver mis pedidos y recibir un aviso cuando estén listos para recogerlos a tiempo.
- **Criterios de aceptación:**
  - `/mis-pedidos` con estado y detalle; aviso al llegar a `Listo` desde un módulo separado que nunca bloquea la transición.
  - El 100 % de los pedidos que llegan a `Listo` genera su aviso.

### CAF-18 · Sprint 6: aseguramiento de calidad y correcciones del MVP
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 20 al 24 nov · **Estado:** ✅ Hecho · **Producto:** FR-024, FR-025 (validación y errores seguros)
- **Historia:** Como gestor del proyecto, quiero una matriz de calidad y corregir sus hallazgos para que el MVP quede respaldado por pruebas.
- **Criterios de aceptación:**
  - Matriz con requisito, criterio, prueba, resultado y evidencia (`docs/matriz-calidad*.md`, `docs/nuevo.md`).
  - Hallazgos registrados: D-01 (el registro revela que un correo ya existe), D-02 (falta una prueba de concurrencia en cobros) y D-03 (una prueba de cocina falla). Los que sigan abiertos se corrigen en este sprint.
  - Nota de numeración: `docs/sprints.md` salta del Sprint 5 al 7 porque este sprint no tiene carpeta propia en `specs/`.

### CAF-19 · Sprint 7: rediseño de la interfaz por rol y despliegue
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 25 al 29 nov · **Estado:** 🔄 En curso (falta la demo con la patrocinadora, T013) · **Producto:** FR-026, FR-027 · `specs/007-ui-redesign/`
- **Historia:** Como cajero, cocinero, administrador y cliente, quiero una interfaz con drawer, barra inferior y pantallas de alto contraste para operar más rápido en el receso.
- **Criterios de aceptación:**
  - Drawer y barra inferior con badges, caja con búsqueda, stepper y ticket, cliente con carrito persistente y hora mínima, cocina con origen, horas y retraso, y landing de administración con conteos.
  - Controles de al menos 44 px y cero elementos marcados fuera de alcance.
  - Despliegue en Render (API y sitio estático) con la base compatible con TiDB, hecho el 27 nov.
  - Si el tiempo no alcanza, se prioriza cerrar la demo y marcar ✅ en `docs/sprints.md`; el pulido visual va después.

---

## CAF-4 · Monitoreo y control (Monitoring & Controlling) · 17 oct al 30 nov · 🔄

### CAF-20 · Auditoría de calidad del MVP
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 17 al 26 oct · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero auditar los sprints 1 a 4 para demostrar que cumplen sus requisitos.
- **Criterios de aceptación:**
  - Cada requisito tiene su criterio verificable, su prueba, su resultado, su prioridad y sus observaciones.
  - Se dejan evidencias en `docs/evidencias/` (salida de pruebas y trazabilidad).

### CAF-21 · Auditoría de calidad del Sprint 7 (avance)
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 27 oct al 1 nov, con cierre el 2 nov · **Estado:** ✅ Hecho
- **Historia:** Como gestor del proyecto, quiero auditar el Sprint 7 con los mismos rubros para comprobar que el rediseño no rompió lo anterior.
- **Criterios de aceptación:**
  - Regresión de los sprints 1 a 6: línea base de 73 pruebas de backend y 16 de frontend, contra 77 y 36 al cierre.
  - 15 criterios de aceptación: 14 aprobados y 1 con observación (CA-3). Defectos H-01 a H-08 resueltos o aceptados (`docs/aseguramiento-calidad-sprint-7.md`).

### CAF-22 · Auditoría de calidad final (cierre, 30 de noviembre)
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 24 al 30 nov (sprint 6 el 24 y sprint 7 el 29 o 30) · **Estado:** ⬜ Por hacer
- **Historia:** Como gestor del proyecto, quiero una auditoría final con la aplicación desplegada para cerrar el semestre con todo verificado.
- **Criterios de aceptación:**
  - Se repiten `typecheck`, `test` y `build` en backend y frontend con resultado verde.
  - El flujo completo (menú, pedido, pago, cocina, listo, aviso y recogida) se recorre en la aplicación desplegada.
  - Se mide el tiempo de caja y del cliente (SC-001 y SC-002 siguen sin medición) y se toman capturas de pantalla.
  - Los defectos se registran con su prioridad.

---

## CAF-5 · Cierre (Closing) · 30 nov · ⬜

### CAF-23 · Entrega final del software
- **Tipo:** Historia · **Prioridad:** Alta · **Fechas:** 30 nov · **Estado:** ⬜ Por hacer
- **Historia:** Como gestor del proyecto, quiero entregar el sistema con todas las fases concluidas para que la patrocinadora lo evalúe.
- **Criterios de aceptación:**
  - El sistema funciona en local y en Render con todos los sprints entregados.
  - La demo con la patrocinadora queda registrada y el Sprint 7 se marca ✅ en `docs/sprints.md`.

### CAF-24 · Viabilidad y deuda técnica
- **Tipo:** Historia · **Prioridad:** Media · **Fechas:** 30 nov · **Estado:** ⬜ Por hacer
- **Historia:** Como gestor del proyecto, quiero un dictamen de viabilidad y de deuda técnica para decir si el sistema está listo para producción.
- **Criterios de aceptación:**
  - La deuda lista: pago solo simulado, aviso solo dentro de la aplicación, plan gratuito de Render con arranque en frío, sin respaldos programados, desfases con la constitución (shadcn/ui y carpeta `database/`), 44 px revisados solo en el código y sin revisión de seguridad formal.
  - El dictamen final se escribe después de la auditoría final.

### CAF-25 · Lecciones aprendidas
- **Tipo:** Historia · **Prioridad:** Media · **Fechas:** 30 nov · **Estado:** 🔄 Borrador
- **Historia:** Como gestor del proyecto, quiero reflexionar sobre el ciclo completo para dejar documentado qué funcionó y qué mejorar.
- **Criterios de aceptación:**
  - Registra aciertos y mejoras de la gestión con IA, del alcance, de la calidad y de los costos.
  - El alumno confirma el texto antes del 30 de noviembre.

| Qué funcionó | Qué mejorar |
|---|---|
| Conciliar el diseño con el código antes de programar (C1 a C7) evitó retrabajo | Tomar la línea base de pruebas antes de cada sprint, no reconstruirla después |
| La constitución y `AGENTS.md` mantuvieron el estilo, el idioma y los límites | Mantener alineados `docs/sprints.md`, las specs y las tareas (la numeración se desfasó) |
| Las pruebas detectaron errores de la IA y regresiones del rediseño | Probar las migraciones en el motor de producción (TiDB) desde el principio |
| Descartar a tiempo lo marcado fuera de alcance protegió el cierre | Llevar un registro de horas y costos, y agendar la demo con la patrocinadora antes |

---

**Holgura · 1 al 5 de diciembre (no es parte de las 5 fases ni del cierre)**

> La holgura es una reserva de tiempo aparte; el Cierre termina el 30 de noviembre.

- **Regla:** en la holgura no se hace nada. Es una reserva y no forma parte del plan de trabajo.
- **Excepción:** solo si el tiempo está muy justo el 30 de noviembre, se usa para registrar la demo del Sprint 7 y para corregir los defectos críticos de la auditoría final.
- **Nunca:** funciones nuevas fuera del backlog.
