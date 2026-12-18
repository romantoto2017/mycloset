# MyCloset — Fases 0 y 1: base, maniquí y onboarding — plan de implementación

> **Para agentes:** SUB-SKILL REQUERIDA: usar superpowers:subagent-driven-development o superpowers:executing-plans. Los pasos usan casillas (`- [ ]`).

**Objetivo:** que haya una PWA instalable en iPhone con el sistema visual, los maniquíes renderizados y el onboarding completo (nombre → elección con reflectores → perfil guardado y editable).

**Arquitectura:**
- Next.js con `output: 'export'`: sitio estático en Vercel.
- El perfil se guarda en IndexedDB, en el almacén `meta`.
- Los maniquíes son imágenes pre-renderizadas con Blender (`bpy`) a partir de la malla CC0 de MakeHuman, generadas por un script versionado en `tools/mannequin/`.
- El reflector es un crossfade entre los renders `dark` y `lit`.

**Stack:** Next 16, React 19, TypeScript 5.x (la 7 solo si Next la soporta como peer), `idb` 8, Vitest, Playwright (el preinstalado), Python 3.13 + `bpy` 5.3 (solo en mi entorno, nunca en el build de Vercel).

**Spec:** `docs/superpowers/specs/2026-12-18-mycloset-design.md`

**Fuera de este plan:** las fases 2–5. Cada una tendrá su propio plan, escrito después de que el usuario pruebe la vista previa de la fase anterior, porque lo que vea cambia lo que sigue.

## Restricciones globales
- Solo dependencias con licencia MIT, Apache, OFL o CC0. Nada de APIs externas ni de servidor: el build tiene que dar archivos estáticos.
- Paleta:
  - Blanco #FFFFFF
  - Blanco roto #F4F2EC
  - Tiza #E6E3DA
  - Tinta #1A1A1A
  - Grafito #6B6A66
  - Rojo hilván #B3261E, solo para errores.
- Tipografías: Courier Prime (datos y etiquetas) e Inter Tight (interfaz), alojadas en la propia app con `next/font/google`, que las descarga en el build.
- Sin sombras de color, sin degradés decorativos y sin íconos de librería. La única luz con degradé es la del render.
- Objetivos táctiles de 44 px como mínimo, foco visible con costura punteada y se respeta `prefers-reduced-motion`.
- Prohibido el nombre y la marca de la casa de referencia, su etiqueta 0–23 y sus cuatro puntadas.
- El encendido del reflector dura 900 ms con `cubic-bezier(0.2, 0.7, 0.1, 1)`.
- Textos en español rioplatense ("vos").

## Puntos a revisar
1. **Recarga a mitad del onboarding:** si no hay perfil guardado, se vuelve al paso 1 sin errores.
2. **Nombre con solo espacios:** cuenta como vacío y no deja avanzar.
3. **Toque en iPhone (sin hover):** el primer toque enciende el reflector y elige; no hace falta un "hover" previo.
4. **IndexedDB no disponible** (modo privado viejo o cuota llena): se muestra un mensaje claro en lugar de una pantalla en blanco.
5. **App sin instalar en iOS:** aparece un aviso discreto para "Agregar a inicio", porque si no Safari puede borrar los datos a los 7 días.

---

### Tarea 1: Proyecto base y sistema visual

**Archivos:**
- Crear:
  - `package.json`, `next.config.ts` (`output: 'export'`, `images.unoptimized: true`), `tsconfig.json`
  - `app/layout.tsx`, `app/globals.css`
  - `app/tokens.css`
  - `vitest.config.ts`, `playwright.config.ts`
  - `.gitignore`
- Test: `e2e/smoke.spec.ts`

**Produce:**
- Clases utilitarias en `globals.css`:
  - `.seam` (borde de costura punteada)
  - `.tag` (etiqueta con borde sin terminar)
  - `.mono` (Courier Prime)
- Variables CSS: `--white`, `--offwhite`, `--chalk`, `--ink`, `--graphite`, `--baste`, `--ease-lamp`.

- [ ] **Paso 1:** Crear el proyecto a mano: los archivos de arriba, sin `create-next-app`, para no arrastrar plantilla.
  - Verificar el peer de TypeScript de Next con `npm view next@16 peerDependencies`.
  - `npm i`.
- [ ] **Paso 2:** Escribir el test de humo `e2e/smoke.spec.ts`:
  - Contexto: viewport de iPhone 13, contra `npx serve out`.
  - Afirma que `html[lang="es"]` existe.
  - Afirma que el color de fondo computado de `body` es `rgb(244, 242, 236)`.
- [ ] **Paso 3:** `npm run build && npx playwright test e2e/smoke.spec.ts --trace off` → tiene que FALLAR, porque todavía no está el fondo.
- [ ] **Paso 4:** Implementar `tokens.css`, `globals.css` y `layout.tsx`, con las fuentes y `lang="es"`.
- [ ] **Paso 5:** Volver a correr el test → PASA. Sacar una captura a `deviceScaleFactor: 2` para revisarla.
- [ ] **Paso 6:** Commit `feat: base Next estática + sistema visual`.

### Tarea 2: PWA instalable en iOS

**Archivos:**
- Crear:
  - `app/manifest.ts`: nombre "MyCloset", `display: 'standalone'`, `background_color: '#F4F2EC'`, `theme_color: '#F4F2EC'`.
  - `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, generados por el script `tools/icons/make-icons.py` con Pillow: etiqueta blanca con "MC" en tipografía mono.
  - `public/sw.js`: el *app shell*.
  - `app/components/InstallHint.tsx`
  - `app/lib/storage.ts`
- Test: `e2e/pwa.spec.ts`, `app/lib/storage.test.ts`

**Produce:**
- `requestPersistence(): Promise<boolean>`.
- `isStandalone(): boolean`, que es `matchMedia('(display-mode: standalone)')` o `navigator.standalone`.

- [ ] **Paso 1:** Escribir los tests de `e2e/pwa.spec.ts`:
  - El `link[rel=manifest]` existe y su JSON tiene `display === 'standalone'`.
  - Hay un `apple-touch-icon`.
  - `navigator.serviceWorker.controller` no es null después de recargar.
- [ ] **Paso 2:** Correr el test → FALLA.
- [ ] **Paso 3:** Implementar el manifest, los íconos y el `sw.js`:
  - `sw.js` usa *cache-first* para `/_next/static/*` y las imágenes, y *network-first* para la navegación.
  - La versión del caché se toma del build ID.
  - Se registra en `layout`.
- [ ] **Paso 4:** Implementar `InstallHint`. Aparece solo en iOS, sin instalar y si no se cerró antes (eso se guarda en `localStorage`). El texto: "Agregá MyCloset a tu pantalla de inicio: Compartir → Agregar a inicio. Si no, Safari puede borrar tu ropero."
- [ ] **Paso 5:** Correr el test → PASA. Commit `feat: PWA instalable y aviso de instalación iOS`.

### Tarea 3: Render de los maniquíes (Blender, offline)

**Archivos:**
- Crear:
  - `tools/mannequin/fetch_assets.sh`: descarga desde `raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/` el `3dobjs/base.obj` y los targets `macrodetails/universal-{male,female}-young-averagemuscle-averageweight.target`, más `macrodetails/height/…` si hacen falta. Los guarda en `tools/mannequin/assets/`, que va en gitignore, junto con `LICENSE.ASSETS.md`.
  - `tools/mannequin/render.py`
  - `tools/mannequin/README.md`, con cómo regenerar y la licencia CC0.
- Salida versionada: `public/mannequin/{male,female}/{lit,dark,shade}.webp` y `anchors.json`.
- Test: `tools/mannequin/test_anchors.py`, con pytest.

**Produce:** `anchors.json`, con este esquema:

```json
{ "width": 1080, "height": 1920,
  "points": { "head": [x,y], "neck": [x,y], "shoulderL": [x,y], "shoulderR": [x,y],
              "chest": [x,y], "waist": [x,y], "hipL": [x,y], "hipR": [x,y],
              "wristL": [x,y], "wristR": [x,y], "kneeL": [x,y], "kneeR": [x,y],
              "ankleL": [x,y], "ankleR": [x,y], "footL": [x,y], "footR": [x,y] },
  "armAngleDeg": 30 }
```

Las coordenadas están en píxeles de la imagen. L/R son el lado izquierdo y derecho del maniquí.

- [ ] **Paso 1:** Instalar en un entorno virtual en el scratchpad (`pip install bpy pytest`). Correr `fetch_assets.sh`.
- [ ] **Paso 2:** Escribir `test_anchors.py`, que valida los dos `anchors.json`:
  - Están las 16 claves.
  - Todas las coordenadas caen dentro de la imagen.
  - `head.y < neck.y < chest.y < waist.y < kneeL.y < ankleL.y`.
  - `shoulderL.x < shoulderR.x`.
  - En la mujer, cintura/cadera es menor que en el hombre.
  - `armAngleDeg` está entre 25 y 35.
- [ ] **Paso 3:** Correr el test → FALLA, porque todavía no hay salida.
- [ ] **Paso 4:** Implementar `render.py`:
  1. Importar el OBJ y aplicar el target de género: los `.target` son líneas `índice dx dy dz` que se suman a los vértices.
  2. Borrar los *helpers* (ojos, dientes, geometría de proxy de ropa): quedarse solo con el grupo `body`.
  3. Suavizar con un subdivision surface de nivel 2. Sin rostro: aplanar los rasgos con un smooth fuerte localizado en la cabeza, para que quede liso tipo maniquí.
  4. Pose "A": rotar los brazos a 30° del torso. Se hace con un armature simple de dos huesos por brazo, pesado por proximidad a los vértices del hombro o el codo, o con un *lattice* si el pesado queda feo.
  5. Material de fibra de vidrio: Principled BSDF con base #F1EFEA, roughness 0.55 y un poco de subsurface (0.02).
  6. Escena: ciclorama (piso que se curva hacia la pared), blanco #F4F2EC.
     - Spot cenital de 35°, con blend 0.35, a 3 m sobre el maniquí.
     - Ambiente casi nulo.
  7. Cámara ortográfica frontal de 1080×1920, con Cycles a 128 muestras y denoise.
  8. Renders:
     - `lit`: el spot encendido.
     - `dark`: el spot apagado y solo ambiente al 3 %, la penumbra.
     - `shade`: el mismo encuadre que `lit`, pero un pase de luz difusa del maniquí en escala de grises, guardado como luminancia.
  9. Los anclajes se calculan proyectando a la cámara los vértices de referencia de MakeHuman (por ejemplo, los extremos del joint group): `bpy_extras.object_utils.world_to_camera_view`. Se guardan en `anchors.json`.
  10. Exportar a WebP con calidad 85, con Pillow.
- [ ] **Paso 5:** Correr `render.py` para los dos géneros y después `pytest tools/mannequin` → PASA.
- [ ] **Paso 6:** Revisión visual: abrir los 6 renders. Criterio:
  - Se lee como un maniquí real fotografiado.
  - Sin artefactos de malla ni costuras de UV.
  - Las manos y los pies, limpios.
  - Hay un cono de luz visible en el piso.

  Iterar hasta cumplirlo. Si después de 3 iteraciones serias no se logra, frenar y consultar al usuario por el plan B (maniquí dibujado en SVG).
- [ ] **Paso 7:** Commit de los scripts y los `.webp` (unos 100 KB cada uno). Mensaje: `feat: maniquíes renderizados (MakeHuman CC0 + Blender)`.

### Tarea 4: Perfil en IndexedDB

**Archivos:**
- Crear: `app/lib/db.ts`, `app/lib/profile.ts`
- Test: `app/lib/profile.test.ts`, con `fake-indexeddb` (Apache-2.0, solo en desarrollo).

**Produce:**
- `type Mannequin = 'male' | 'female'`
- `type Profile = { name: string; mannequin: Mannequin; createdAt: string /* ISO */ }`
- `openDB(): Promise<IDBPDatabase>`: base `mycloset`, versión 1, con los almacenes `items` (keyPath `id`), `outfits` (keyPath `id`) y `meta` (sin keyPath). Se crean los tres ahora, para no migrar después.
- `getProfile(): Promise<Profile | undefined>`
- `saveProfile(p: { name: string; mannequin: Mannequin }): Promise<Profile>`: hace trim del nombre y lanza `Error('Falta el nombre')` si queda vacío. Si el perfil ya existe, conserva el `createdAt`.
- `normalizeName(s: string): string`: hace trim y colapsa los espacios.

- [ ] **Paso 1:** Escribir los tests:
  - `saveProfile({name:'  Ana  ', mannequin:'female'})` devuelve `name === 'Ana'` y un `createdAt` ISO.
  - Un nombre `'   '` lanza `'Falta el nombre'`.
  - Guardar dos veces conserva el `createdAt` original.
  - `getProfile()` en una base vacía devuelve `undefined`.
- [ ] **Paso 2:** `npx vitest run app/lib` → FALLA.
- [ ] **Paso 3:** Implementar con `idb`.
- [ ] **Paso 4:** `npx vitest run app/lib` → PASA. Commit `feat: perfil en IndexedDB`.

### Tarea 5: Onboarding

**Archivos:**
- Crear:
  - `app/page.tsx`: el enrutador por estado. Si no hay perfil, muestra el onboarding; si hay, va a `/ropero`, que en esta fase es un placeholder con "Ropero · vacío" y el link a Perfil.
  - `app/onboarding/NameStep.tsx`
  - `app/onboarding/MannequinStep.tsx`
  - `app/onboarding/SpotlightChoice.tsx`
  - `app/onboarding/onboarding.css`
- Test: `e2e/onboarding.spec.ts`

**Consume:** `saveProfile` y `getProfile` de la Tarea 4, y `public/mannequin/*/{lit,dark}.webp` de la Tarea 3.

**Comportamiento:**
- **NameStep:**
  - Pregunta "¿Cómo te llamás?" en tipografía mono grande, con un cursor que parpadea a 1 Hz (sin parpadeo si está `reduced-motion`).
  - Botón "Seguir", deshabilitado mientras `normalizeName` dé vacío, con el texto de ayuda visible "Falta el nombre".
- **SpotlightChoice:**
  - Dos `button` con `aria-pressed`, uno al lado del otro en vertical en el celular.
  - Cada uno tiene dos `<img>` apiladas (`dark` debajo y `lit` encima con opacidad 0) y la etiqueta "Hombre" o "Mujer" en mono.
  - `pointerenter` o `focus` enciende el reflector: `lit` pasa a opacidad 1 en 900 ms con `--ease-lamp`, y el otro botón vuelve a 0.
  - `pointerdown` en un dispositivo táctil enciende y selecciona.
  - Hay que confirmar con el botón "Elegir", que evita elecciones accidentales al hacer scroll.
- Al confirmar se llama a `saveProfile` y la tarjeta-etiqueta muestra "MC · alta 18.12.2026 · {nombre}". Después se va a `/ropero`.
- Si IndexedDB falla, aparece un mensaje con `role="alert"`: "No se pudo guardar en este teléfono. Revisá que no estés en navegación privada."

- [ ] **Paso 1:** Escribir los tests de `e2e/onboarding.spec.ts`:
  - **Camino feliz:**
    1. Escribir "Ana" y "Seguir".
    2. Hacer hover en "Mujer": la opacidad de su `lit` llega a 1 después de 1 s y la de "Hombre" queda en 0.
    3. "Elegir".
    4. Se llega a la URL `/ropero`.
    5. Al recargar se sigue en `/ropero`.
  - **Nombre de espacios:** "Seguir" queda deshabilitado.
  - **Teclado:** Tab hasta "Hombre" y Enter dejan `aria-pressed="true"`.
  - **Recarga a mitad:** recargar en el paso 2 vuelve al paso 1.
- [ ] **Paso 2:** Correr el test → FALLA.
- [ ] **Paso 3:** Implementar los componentes.
- [ ] **Paso 4:** Correr el test → PASA. Sacar capturas en viewport de iPhone de cada paso y revisarlas contra la sección 5 del spec.
- [ ] **Paso 5:** Commit `feat: onboarding con reflectores`.

### Tarea 6: Perfil editable

**Archivos:**
- Crear: `app/perfil/page.tsx`
- Test: `e2e/perfil.spec.ts`

**Comportamiento:**
- La página es una etiqueta con el nombre (editable), el maniquí (la misma `SpotlightChoice`, en chico) y la fecha de alta (de solo lectura).
- Guardar llama a `saveProfile`. Se vuelve al ropero con el link "← Ropero".

- [ ] **Paso 1:** Escribir el test: con el perfil "Ana/female", cambiar a "Ana M." y "Hombre", guardar y recargar → muestra "Ana M.", "Hombre" está `aria-pressed` y la fecha de alta no cambió.
- [ ] **Paso 2:** Correr el test → FALLA.
- [ ] **Paso 3:** Implementar la página.
- [ ] **Paso 4:** Correr el test → PASA. Commit `feat: perfil editable`.

### Tarea 7: Verificación y entrega de la vista previa

- [ ] **Paso 1:** `npm run build && npx vitest run && npx playwright test --trace off && pytest tools/mannequin` → todo en verde.
- [ ] **Paso 2:** Auditoría rápida de accesibilidad con la skill `design:accessibility-review` sobre las capturas.
  - Contraste del grafito sobre el blanco roto.
  - Tamaño de los objetivos táctiles.
  - Orden del foco.
  - Corregir lo que salga.
- [ ] **Paso 3:** Push a `claude/stoic-gates-xru9o0`.
- [ ] **Paso 4:** Pasarle al usuario los pasos para conectar Vercel, la URL de la vista previa (cuando exista) y la lista de qué probar en el iPhone, según la tabla de fases del spec.
