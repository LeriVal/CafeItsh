-- ============================================================
-- 008_fotos_platillos.sql
-- Asigna la foto de cada platillo que siga sin imagen (spec 001, FR-039).
-- No pisa las imágenes ya puestas. El servidor la aplica una sola vez al
-- arrancar (backend/src/db/esquemaImagen.ts); debe mantenerse igual a este archivo.
-- ============================================================

SET NAMES utf8mb4;

UPDATE platillo SET imagen = '/img/platillos/gordita-de-chicharron.jpg'
  WHERE nombre = 'Gordita de chicharrón' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/gordita-de-frijol.jpg'
  WHERE nombre = 'Gordita de frijol' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/quesadilla-de-queso.jpg'
  WHERE nombre = 'Quesadilla de queso' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/torta-de-jamon.jpg'
  WHERE nombre = 'Torta de jamón' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/cafe-de-olla.jpg'
  WHERE nombre = 'Café de olla' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/jugo-de-naranja.jpg'
  WHERE nombre = 'Jugo de naranja' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/agua-de-horchata.jpg'
  WHERE nombre = 'Agua de horchata' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/agua-de-jamaica.jpg'
  WHERE nombre = 'Agua de jamaica' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/pan-con-huevo.jpg'
  WHERE nombre = 'Pan con huevo' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/chilaquiles-verdes.jpg'
  WHERE nombre = 'Chilaquiles verdes' AND (imagen IS NULL OR imagen = '');
UPDATE platillo SET imagen = '/img/platillos/molletes.jpg'
  WHERE nombre = 'Molletes' AND (imagen IS NULL OR imagen = '');
