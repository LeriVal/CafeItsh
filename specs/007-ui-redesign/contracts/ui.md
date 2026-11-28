# Contracts: Rediseño UI por Rol (Sprint 7)

**Feature**: `specs/007-ui-redesign/` | **Date**: 2026-10-14

Cambios de lectura, sin migración:

- `GET /api/cocina/cola` agrega `fechaRecoleccion` (ISO en anticipados, null en
  mostrador) por pedido.
- `GET /api/pedidos/folio/:numero` (cajero, administrador): devuelve el pedido
  con su detalle; 404 si no existe; 403 a otros roles (enmienda C7).
- `GET /api/pedidos/:id` admite también al cajero (lectura; enmienda C7). El
  cliente solo ve los suyos.

Todo lo demás reutiliza contratos de sprints 1–5.
