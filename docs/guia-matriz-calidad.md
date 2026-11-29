# Guía: cómo hacer tu matriz de calidad con Claude Code

Esta guía sirve para repetir, con tu propio proyecto, la actividad de ubicar requisitos funcionales en los specs y llenar la matriz de calidad (en `.md` y en Word). Los ejemplos salen de Motorix; cámbialos por los de tu proyecto.

Como referencia tienes dos archivos terminados:

- `matriz-calidad.md`: la matriz y el anexo de evidencias en Markdown.
- `matriz-calidad.docx`: la misma matriz en Word, con hipervínculos internos.

## 1. Qué vas a entregar

Una tabla con 5 requisitos funcionales y, por cada uno, evidencia de que se verificó:

| ID | Requisito | Criterio de Aceptación | Prueba ejecutada | Resultado | Evidencia / defecto |
|:--:|---|---|---|---|---|

- **Requisitos:** uno de cada spec (si tienes 4 specs, son 4) más uno elegido al azar entre todos.
- **Evidencia:** no es texto suelto. Son enlaces que llevan a un **anexo** dentro del mismo documento, con tres bloques por requisito: **Requisito** (texto del spec), **Prueba** (código) y **Resultado** (salida de la ejecución y una captura).

## 2. Antes de empezar

Necesitas:

1. El proyecto con sus specs (`specs/*/spec.md`) y su suite de pruebas funcionando.
2. Claude Code abierto en la carpeta del proyecto.
3. Tu formato de matriz, aunque sea una tabla vacía en `.md`.
4. Si quieres que el Word tenga tu estilo, un PDF o Word anterior tuyo para que Claude lo use como modelo.

## 3. Paso a paso, con los prompts

Copia el prompt y adáptalo. Cada paso tiene su ejemplo real.

### Paso 1: encontrar candidatos

Pídele a Claude que lea los specs y proponga los requisitos, pero **sin escribir nada en el archivo todavía**.

```text
Tengo que ubicar 5 requisitos funcionales dentro de los specs de la app para llenar este formato @docs/matriz-calidad.md. Toma un requisito funcional de cada spec y luego uno aleatorio entre todos los specs. No los pongas en el md hasta que los revisemos.
```

Qué esperar: una tabla con spec, requisito, línea del spec donde está y por qué sirve para calidad.

### Paso 2: pedir requisitos que puedan fallar

Este es el paso más importante. Claude tiende a elegir requisitos fáciles de probar, que casi seguro pasan. Una matriz de calidad sirve para revisar calidad, así que pide lo contrario.

```text
Entendí que tenía que buscar requisitos que podrían fallar, por eso es para revisar la calidad. Revisa el código y las pruebas y propón requisitos con implementación débil, sin prueba, o con diferencias entre el spec y lo construido.
```

Qué revisar tú:

- Que los requisitos tengan reglas de borde (límites, concurrencia, estados inválidos), no solo el caso feliz.
- Que Claude te diga qué buscó (análisis previos, hallazgos, pruebas faltantes) y no solo qué eligió.

### Paso 3: verificar de verdad

No aceptes "debería pasar". Pide que se ejecuten las pruebas y se lea el código.

```text
Verifica cuáles pasan y cuáles fallan y checamos cómo quedaría la tabla.
```

Qué esperar: el comando que corrió, los resultados reales y, si algo no coincide con el spec, una observación. En Motorix todo pasó, y la única diferencia era documental (la guía de diseño decía 4 indicadores y el spec 10). Eso se anota en "Evidencia / defecto" como **Aprobado con observación**. Es válido que no haya fallas: lo importante es que el resultado sea honesto.

### Paso 4: llenar el `.md`

```text
Llena el md con esos 5 y luego te digo qué haremos.
```

Cada fila lleva: requisito, criterio de aceptación (lo que debe cumplirse, tomado del spec y de las pruebas), prueba ejecutada (archivo y casos) y resultado (Aprobado, Aprobado con observación o Fallido).

### Paso 5: diseñar la evidencia

```text
¿Cómo harías lo de las evidencias? Tiene que ser dentro del md y luego dentro del Word.
```

La propuesta que funcionó:

- En la tabla, cada celda de evidencia lleva tres enlaces internos: `[Requisito](#rf-01-requisito) · [Prueba](#rf-01-prueba) · [Resultado](#rf-01-resultado)`.
- Al final, un **Anexo de evidencias** con un encabezado por cada enlace (`## RF-01 Requisito`, `## RF-01 Prueba`, `## RF-01 Resultado`).
- Requisito: cita literal del spec con archivo y línea. Prueba: fragmento corto de código (10 a 20 líneas). Resultado: comando y salida real.

Luego pide la implementación:

```text
Sí, hazlo con tres bloques por fila.
```

### Paso 6: sacar las capturas

```text
Necesitas más capturas para que todos tengan al menos una captura. Dime en orden cuáles sacar, cómo y qué nombre ponerles para ponerlas dentro de la carpeta de evidencias.
```

Consejos que aprendimos:

- Pide los comandos **en una sola línea y en bloque de código**. Si los copias de una tabla de Markdown, los caracteres `|` salen escapados y el comando falla.
- Captura la terminal con el comando visible y el resultado final (`PASS` y `Tests: N passed`).
- Usa nombres en minúsculas y con guiones: `captura-kilometraje-entrada.png`.
- Guárdalas en `docs/evidencias/` y pídele a Claude que las enlace en el bloque "Resultado".
- Si el filtro de la terminal no muestra las líneas de cada prueba (por ejemplo, por el símbolo `√` en Windows), ejecuta antes `chcp 65001`. Los nombres de las pruebas igual quedan en el bloque de texto del anexo.

### Paso 7: pasarlo a Word con tu estilo

```text
Antes de que lo hagas revisa este pdf, con ese mismo formato quiero que este, ya que son los colores y estilos que utilizo yo: C:\ruta\a\tu-reporte.pdf
```

Después de que Claude describa el estilo que detectó (fuentes, colores, tablas, enlaces), confirma:

```text
Horizontal la tabla y vertical el anexo, hazlo.
```

Qué esperar: un `.docx` con la tabla en una página horizontal, el anexo en páginas verticales, las capturas incrustadas y los enlaces de la tabla saltando al anexo (Ctrl+clic en Word).

### Paso 8: revisar contradicciones

Compara la matriz con tus otros documentos (reporte, análisis, trazabilidad). Si uno dice una cosa y el código otra, decide cuál versión conservas y corrige o anota la diferencia. En Motorix, el reporte decía que el panel tenía 4 indicadores y el código tenía 10; se dejó la verificación del código y se agregó una nota al análisis.

## 4. Ejemplo de una fila ya terminada

| ID | Requisito | Criterio de Aceptación | Prueba ejecutada | Resultado | Evidencia / defecto |
|:--:|---|---|---|---|---|
| RF-01 | Spec 001, FR-017: el sistema debe impedir que quede sin al menos un administrador activo. | Si se intenta desactivar o cambiar de rol al único administrador activo, la operación se rechaza. Si existe otro, se permite. | Backend: `users.flow.test.js`, 6 casos del bloque "último administrador activo". | Aprobado | [Requisito](#rf-01-requisito) · [Prueba](#rf-01-prueba) · [Resultado](#rf-01-resultado) |

Y su bloque de anexo:

```markdown
## RF-01 Requisito
Archivo: `specs/001-base-clientes-vehiculos/spec.md`, línea 248.
> **FR-017**: El sistema DEBE impedir que quede el sistema sin al menos un administrador activo.

## RF-01 Prueba
Archivo: `server/tests/integration/users.flow.test.js`, líneas 104 a 146.
(fragmento del código de la prueba)

## RF-01 Resultado
Comando: `npm test -- tests/integration/users.flow.test.js -t "último administrador"`
(salida real de la ejecución, captura y la línea "Resultado: Aprobado")
```

## 5. Errores comunes

- **Elegir solo lo seguro.** Si todo lo que eliges tiene pruebas y pasa, la matriz no muestra calidad. Busca reglas de borde y diferencias entre el spec y el código.
- **Inventar resultados.** Todo "Aprobado" debe venir de una ejecución real. Pídele a Claude el comando y guarda la salida.
- **Evidencia sin enlace.** Si el criterio del curso pide hipervínculos, cada requisito necesita un destino dentro del documento (un encabezado en el `.md`, un marcador en el Word).
- **Copiar comandos desde una tabla de Markdown.** Pídelos en bloque de código.
- **No revisar el Word.** Claude genera el archivo, pero conviene abrirlo y comprobar la apariencia y los enlaces.
- **Olvidar el control de versiones.** Los `.docx` pueden estar excluidos de git; guarda una copia aparte.

## 6. Reglas de redacción del proyecto

Si tu proyecto usa un `CLAUDE.md` con reglas de idioma, Claude las seguirá: documentos en español, identificadores de código en inglés, nombres de pruebas descriptivos en español. Si no lo tienes, indícalo al empezar:

```text
Responde en español y redacta todo el contenido de la matriz y del anexo en español.
```

## 7. Lista de verificación final

- [ ] Cinco requisitos: uno por spec y uno aleatorio.
- [ ] Al menos algunos pueden fallar o tienen observaciones reales.
- [ ] Cada fila tiene criterio de aceptación, prueba ejecutada y resultado.
- [ ] El anexo tiene los tres bloques por requisito.
- [ ] Cada requisito tiene al menos una captura en `docs/evidencias/`.
- [ ] Los enlaces de la tabla llevan a su bloque del anexo, en el `.md` y en el Word.
- [ ] El Word se abrió y se revisó la apariencia.
- [ ] Reporte, análisis y matriz no se contradicen.
