-- ============================================================
-- 007_imagen_platillo.sql
-- Fotografía de cada platillo en el menú (spec 001, FR-039).
-- El servidor también crea la columna al arrancar
-- (backend/src/db/esquemaImagen.ts); debe mantenerse igual a este archivo.
-- ============================================================

SET NAMES utf8mb4;

ALTER TABLE platillo ADD COLUMN imagen VARCHAR(255) NULL AFTER descripcion;

UPDATE platillo SET imagen = '/img/platillos/gordita-de-chicharron.jpg'
  WHERE nombre = 'Gordita de chicharrón' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/gordita-de-frijol.jpg'
  WHERE nombre = 'Gordita de frijol' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/quesadilla-de-queso.jpg'
  WHERE nombre = 'Quesadilla de queso' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/torta-de-jamon.jpg'
  WHERE nombre = 'Torta de jamón' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/cafe-de-olla.jpg'
  WHERE nombre = 'Café de olla' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/jugo-de-naranja.jpg'
  WHERE nombre = 'Jugo de naranja' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/agua-de-horchata.jpg'
  WHERE nombre = 'Agua de horchata' AND imagen IS NULL;
UPDATE platillo SET imagen = '/img/platillos/pan-con-huevo.jpg'
  WHERE nombre = 'Pan con huevo' AND imagen IS NULL;
