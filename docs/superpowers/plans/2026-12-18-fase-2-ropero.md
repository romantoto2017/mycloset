# MyCloset — Fase 2: ropero sin cámara — plan

> Ejecución: superpowers:executing-plans, directo.

**Objetivo:** cargar, filtrar, editar y borrar prendas, y exportar e importar una copia completa del ropero.
**Spec:** `docs/superpowers/specs/2026-12-18-mycloset-design.md`, secciones 4.2, 4.5, 4.7 y 5.

**Fuera de esta fase:**
- Las fotos llegan en la fase 3. Por eso el modelo ya tiene `original`, `cutout` y `thumb` como Blobs opcionales, y una prenda sin foto se muestra como etiqueta tipográfica.
- El color medido también es de la fase 3. Acá el color se elige de la paleta.

## Restricciones globales
- Las de la fase 0-1: paleta, tipografías, 44 px, `prefers-reduced-motion` y español rioplatense.
- Dependencia nueva: solo `fflate` (MIT) para el zip.
- La taxonomía es cerrada: no hay texto libre para la categoría.
- El nº de inventario es `MC-0001`, correlativo y **nunca se reutiliza**, aunque se borren prendas.

## Puntos a revisar
1. **Importar un archivo que no es `.mycloset`, o uno de otra versión:** se rechaza con un mensaje y no se toca nada.
2. **Importar reemplazando y arrepentirse:** queda una copia previa automática, con "Deshacer importación".
3. **Fusionar copias de dos teléfonos con el mismo nº de inventario en prendas distintas:** se renumera la entrante.
4. **Cerrar la app durante el "deshacer" de un borrado:** la prenda queda borrada; se purga al volver a abrir.
5. **Nombre de solo espacios:** no se puede guardar ("Falta el nombre").

---

### Tarea 1: Taxonomía y paleta (`app/lib/taxonomy.ts`, `app/lib/colors.ts`)

**Produce:**
- `type CategoryId`.
- `CATEGORIES: Category[]`, con `{ id, label, group, angle: 'top'|'front', multiPiece, parent? }`.
  - Los `group` son: `cabeza`, `torso-interior`, `torso-exterior`, `piernas`, `pies` y `accesorios`. Los usa la fase 4 para las capas.
  - Joyería = las categorías `anillos`, `collares`, `pulseras` y `aros`, con `parent: 'joyeria'`.
- `categoryLabel(id)`.
- `COLORS: {hex, name}[]`: unos 40 colores de indumentaria en español.
- `SEASONS`: `verano`, `invierno`, `media` y `todo`, con su etiqueta.

**Tests:**
- Hay 25 categorías: las 22 del pedido, con joyería abierta en 4.
- Los ids son únicos.
- Todas tienen `angle` y `group`.
- Calzado y aros son `multiPiece`; remeras, no.
- Los hex de la paleta son válidos y los nombres, únicos.

### Tarea 2: Prendas en IndexedDB (`app/lib/items.ts`)

**Produce:**
- `type Item`:
  - `id`, `inv: number`, `name`, `category`
  - `colors: {hex,name}[]`
  - `brand?`, `fabric?`, `size?`, `season?`, `notes?`
  - `original?`, `cutout?`, `thumb?: Blob`
  - `fit?: {scale,dx,dy}`
  - `createdAt`, `updatedAt`, `deletedAt?`
- `createItem(input): Promise<Item>`: toma el próximo `inv` de `meta.invCounter` en la misma transacción.
- `updateItem(id, patch)`, `getItem(id)`.
- `listItems(): Promise<Item[]>`: sin borrados, ordenadas por `inv` descendente.
- `softDelete(id)`, `restore(id)`, `purgeDeleted()`.
- `invLabel(n) → "MC-0001"`.
- `filterItems(items, {category?, color?, season?})`: filtrar por `joyeria` incluye las 4 subcategorías, y la estación `todo` aparece en cualquier filtro de estación.

**Tests:**
- Los nº son 1, 2, 3.
- Después de borrar la 3 y purgar, la siguiente es la 4.
- Un nombre vacío lanza `Falta el nombre`.
- Sin categoría válida lanza un error.
- `listItems` oculta los borrados y `restore` los devuelve.
- Los filtros se combinan.
- `invLabel(7) === "MC-0007"`.

### Tarea 3: Copia (`app/lib/backup.ts`)

**Produce:**
- `exportBackup(): Promise<Blob>`: un zip con:
  - `data.json`: `{format:'mycloset', version:1, exportedAt, profile, invCounter, items (sin blobs; con rutas), outfits: []}`
  - `images/<id>-<original|cutout|thumb>.<ext>`
- `importBackup(file, mode: 'replace'|'merge'): Promise<{items:number}>`:
  - Valida el formato y la versión. Si no corresponde, lanza `No es una copia de MyCloset` o `Copia de una versión más nueva`.
  - Antes de `replace`, guarda `meta.preImportBackup` (el Blob del export actual).
  - `merge`: por `id` gana el `updatedAt` más nuevo. Un `inv` que choca con otra prenda se renumera. `invCounter` queda en el máximo.
- `undoImport()`.
- `markBackedUp()`, que guarda `meta.lastBackupAt`.
- `needsBackupReminder(items, lastBackupAt, now)`: es `true` si hay prendas y pasaron 30 días o se cargaron 20 desde la última copia (o nunca hubo copia y ya hay 5 o más).

**Tests:**
- Ida y vuelta con un Blob: los bytes son iguales.
- Un JSON cualquiera se rechaza.
- Una versión 2 se rechaza.
- `replace` + `undoImport` restauran el estado previo.
- La fusión renumera un `inv` en conflicto.
- Los umbrales del recordatorio.

### Tarea 4: Pantallas del ropero
- `/ropero/`:
  - Grilla de etiquetas (foto si existe; si no, etiqueta con nº y nombre).
  - Filtros: categoría (con chips horizontales), color y estación.
  - Botón `+ prenda`.
  - Recordatorio de copia y aviso de instalación.
  - Toast "Prenda borrada · deshacer" de 5 s, con `?borrada=<id>`.
  - Al abrir, `purgeDeleted()` de lo que no esté en deshacer.
- `/prenda/nueva/`: paso 1, categoría (grilla de palabras agrupadas); paso 2, ficha.
- `/prenda/?id=`: ficha editable, guardar y borrar (con confirmación).
- La ficha es `app/prenda/Ficha.tsx`: una etiqueta de atelier con el nº, el nombre*, la categoría (solo lectura en la ficha nueva y cambiable al editar), los colores (chips de la paleta, multi) y los campos opcionales. Guardar está deshabilitado y con "Falta el nombre" cuando corresponde.

**E2E (`e2e/ropero.spec.ts`):**
- Alta de "Remera blanca" (remeras, color blanco, verano) → aparece MC-0001.
- Filtrar por camperas → no aparece.
- Editar el nombre → se ve el cambio.
- Borrar → desaparece → deshacer → vuelve.

### Tarea 5: Copia en Perfil
- Sección "Copia" en `/perfil/`: la última copia, `exportar` (`navigator.share` con el archivo si se puede; si no, descarga) e `importar` (input de archivo → elegir reemplazar o fusionar → resultado, y "deshacer importación" si fue reemplazo).

**E2E:**
- Exportar (se captura la descarga), borrar la base, volver a hacer el onboarding, importar reemplazando → reaparece MC-0001.
- Un archivo inválido → `role=alert`.

### Tarea 6: Verificación
- `build` + `vitest` + `playwright` + axe en `/ropero/` y en la ficha.
- Capturas de iPhone revisadas contra la sección 5 del spec.
- Push.
