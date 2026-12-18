# MyCloset — diseño

Fecha: 2026-12-18 · Estado: borrador para aprobar

## 1. Intención

Ropero digital personal, instalable en iPhone como app (PWA), con costo de mantenimiento cero:
sin servidores, cuentas, APIs pagas ni IA externa. Las fotos y los datos quedan en el teléfono.
El valor está en dos cosas: un **inventario fiel** (fotos buenas, sin fondo, con color medido)
y **ver outfits puestos** en un maniquí realista. La estética es la de un atelier blanco:
deconstruido, costuras a la vista, etiquetas de inventario.

### Objetivos
- Cargar una prenda en menos de un minuto con una foto que pase chequeos automáticos.
- Recortar la prenda **sin IA generativa**: queda exactamente como es.
- Armar outfits sobre un maniquí con física 2D, fluido en un iPhone de gama media.
- No perder nada: exportar e importar una copia completa del ropero.

### No-objetivos
- Sincronizar entre dispositivos, tener cuentas o una parte social.
- 3D en tiempo real o probador virtual con la prenda envolviendo el cuerpo.
- Sugerir outfits con IA.

### Anti-objetivos (fallaría aunque funcione técnicamente)
- Que se vea como una app genérica: tarjetas con sombra, íconos de librería, gradientes decorativos.
- Que use el nombre, el logo, la etiqueta numerada 0–23 o las puntadas de la casa de referencia.
- Que acepte fotos malas "para no molestar".
- Que dependa de un servicio que algún día cobre o desaparezca.

## 2. Restricciones
- **Usuario:** Chromebook sin Node. Prueba en las vistas previas de Vercel (Hobby). Yo compilo,
  testeo y saco capturas en mi entorno antes de cada push.
- **Dispositivo:** iPhone con Safari.
  - La app tiene que estar **instalada en la pantalla de inicio**: Safari puede borrar los datos
    de un sitio no instalado después de 7 días sin uso. Además se llama a `navigator.storage.persist()`.
  - La cámara se usa con `getUserMedia`, que funciona en PWA instalada en iOS ≥ 16.4.
  - Sin WebGPU y con poca memoria: el procesamiento de imagen se hace a ~1600 px como máximo.
- **Licencias:** solo MIT, Apache, OFL o CC0. Por eso se descarta `@imgly/background-removal` (AGPL).

## 3. Enfoques considerados

### 3.1 Quitar el fondo
| Enfoque | Ventaja | Costo |
|---|---|---|
| **A. Segmentación clásica** (elegido) | ~0 KB extra, instantánea, sin licencias. Funciona porque la app obliga a usar un fondo liso que contraste | Falla con un fondo que no contrasta, pero el chequeo de máscara ya lo detecta y pide otro fondo |
| B. Modelo ML liviano (U²-Net-p / ISNet en onnxruntime-web) | Tolera fondos peores | 5–45 MB, lento en iPhone sin WebGPU |
| C. @imgly | Buena calidad | AGPL y entre 40 y 80 MB |

**Elegido: A**, confirmado por el usuario. B queda como plan B si la calibración con fotos reales lo exige.

Algoritmo:
1. Estimar el color de fondo con la mediana del borde de la imagen, en espacio Lab.
2. Calcular la distancia ΔE de cada píxel a ese fondo, con umbral adaptativo (Otsu sobre el ΔE).
3. Limpiar con morfología (cierre y apertura), quedarse con las componentes conexas y rellenar agujeros.
4. Refinar el borde con un *guided filter* para lograr un alfa suave, sin halo.

### 3.2 Maniquí "lo más realista posible, gratis y hecho por mí"
| Enfoque | Realismo | Costo |
|---|---|---|
| **A. Render fotográfico offline** (elegido) | Alto: luz física, sombras de contacto, material de fibra de vidrio blanco mate | Lo hago una sola vez en mi entorno; la app solo carga imágenes |
| B. SVG o canvas dibujado a mano | Medio-bajo: se ve ilustrado | Barato |
| C. 3D en tiempo real (three.js) | Alto | Prohibido por el pedido ("nada de 3D") y pesado en iPhone |

**Elegido: A.**
- **Malla:** cuerpo base de MakeHuman con *targets* de hombre y mujer, en licencia **CC0** (verificado en su LICENSE).
- **Render:** Blender (`bpy`, gratis), con motor Cycles. Cuarto blanco infinito y un spot cenital.
  El maniquí es de fibra de vidrio blanca mate, sin rostro. La pose es una "A" suave:
  brazos a unos 30° del cuerpo y piernas apenas abiertas.
- **Por cada género se exportan:**
  - `lit.webp`: el reflector encendido.
  - `dark.webp`: el reflector apagado, en penumbra.
  - `shade.webp`: un mapa de luz del cuerpo, que se usa para iluminar las prendas.
  - `anchors.json`: los puntos de anclaje, sacados de los huesos y vértices reales del modelo.
- El hover del onboarding hace un *crossfade* entre `dark` y `lit`. Es luz real renderizada, no un degradé dibujado.
- Plan B, si el render no queda bien: el enfoque B.

### 3.3 Prenda sobre el maniquí
**Límite honesto:** una foto plana no envuelve un cuerpo. Las mangas no siguen los brazos y no hay pliegues nuevos.
Para acercarse al realismo sin IA generativa se combinan cuatro técnicas:
1. **La pose de la foto coincide con la pose del maniquí.** La silueta guía de la cámara pide extender
   las mangas al mismo ángulo que los brazos del maniquí (unos 30°) y las piernas del pantalón apenas
   abiertas. Esta es la palanca de realismo más grande, y es gratis.
2. **Deformación por malla:** una grilla de unos 12×16 sobre la imagen. Los puntos de control
   (hombros, cintura, ruedo) se ajustan a los anclajes del maniquí.
3. **Re-iluminación:** se multiplica la prenda por el `shade.webp` del maniquí, para que reciba la misma
   luz cenital. A eso se suma una sombra de contacto suave. Esto también es gratis.
4. **Física:** integración Verlet sobre la grilla, con restricciones de distancia, pines en los anclajes,
   inercia al arrastrar y amortiguación. Se dibuja con **WebGL2 propio**, en unas 300 líneas y sin
   librerías, a 60 fps con una grilla de 200 nodos.

### 3.4 Ángulo de foto por categoría (cambia lo que pediste; mi decisión, se puede vetar)
Un zapato fotografiado desde arriba, puesto en un maniquí que se ve de frente, parece un recorte.
Por eso:
- **Desde arriba, prenda extendida:** remeras, camisas, buzos, sweaters, camperas, sacos, pantalones,
  jeans, shorts, polleras, vestidos y cinturones.
- **De frente, a la altura del objeto, apoyado sobre una superficie lisa con pared lisa detrás:**
  championes, zapatos, botas, sandalias, gorros, bolsos, lentes y relojes.
- **Joyería:** desde arriba y de cerca. En el maniquí se ve chica, porque así es en la realidad.
  Es la categoría donde el maniquí aporta menos.

## 4. Producto

### 4.1 Onboarding
1. Pantalla de nombre: un solo campo, en tipografía de máquina de escribir, con cursor que parpadea.
2. Pantalla "Hombre / Mujer": dos cuartos en penumbra. Al pasar el dedo o el cursor por uno, su
   reflector se enciende en 900 ms con una curva de encendido de lámpara (rápida al principio,
   lenta al final). Con teclado: el foco en una opción la enciende y Enter la elige.
3. Se crea el perfil (nombre, maniquí y fecha de alta) con una animación de etiqueta que se cose.
   Todo se puede editar desde Perfil.

### 4.2 Ropero
- **Categorías:** taxonomía cerrada con las categorías del pedido. Joyería tiene subcategorías
  (anillos, collares, pulseras, aros). Cada categoría define:
  - su silueta guía,
  - su ángulo de foto,
  - si admite varias piezas (calzado, aros, a veces lentes o cinturones),
  - sus anclajes.
- **Prenda:**
  - `id`
  - `nº de inventario` (MC-0001, correlativo y nunca reutilizado)
  - nombre*
  - categoría*
  - colores[] (hex y nombre)
  - marca, tela, talle, estación (verano/invierno/media/todo el año) y notas
  - foto original
  - recorte (PNG con alfa)
  - miniatura
  - ajuste manual en el maniquí (escala y desplazamiento)
  - fechas
- **Vista:** grilla de recortes sobre blanco, filtros por categoría, color y estación, y edición y borrado.
  El borrado pide confirmación y tiene "deshacer" durante 5 s.
- **Color:** k-means (k=3) sobre los píxeles opacos de la prenda en espacio Lab. Se queda el grupo
  dominante (y uno secundario si supera el 20 %). El nombre en español sale de una paleta de unos
  40 colores de indumentaria, por distancia ΔE2000. Aparece precargado y se puede editar.

### 4.3 Captura guiada
- Antes de la primera foto, 4 instrucciones cortas. Se pueden volver a ver con el botón "?".
- Cámara trasera con la silueta de la categoría superpuesta.
- Chequeos, en este orden. Cada uno tiene un mensaje concreto:
  1. **Resolución:** el lado corto tiene que ser de al menos 1080 px.
  2. **Desenfoque:** se mide la varianza del Laplaciano sobre la imagen reducida a 1000 px.
     Si queda por debajo del umbral U_blur: "La foto salió movida".
  3. **Exposición:** se mira la media y el percentil de luminancia y el porcentaje de píxeles
     quemados o negros. Mensajes: "Falta luz" / "Hay demasiada luz".
  4. **Recorte:** la máscara no puede tocar el borde (con un margen de 1,5 %). Si lo toca:
     "La prenda no entra entera".
  5. **Ocupación:** la máscara tiene que ocupar entre el 15 % y el 85 % del cuadro. Si ocupa menos:
     "Acercate"; si ocupa más: "Alejate".
  6. **Una sola pieza:** si la componente principal tiene menos del 92 % del área opaca (salvo en
     categorías multipieza) o hay agujeros grandes: "Usá un fondo de otro color".
- Subir desde la galería pasa por los mismos chequeos.
- **Calibración:** los umbrales arrancan con valores de la literatura. Hay un modo `?calibrar` que
  muestra las métricas de cada foto. El usuario sube unas 15 fotos reales (buenas y malas a propósito)
  a `calibration/` desde la web de GitHub. Yo corro los chequeos sobre esas fotos en Chromium y fijo
  los umbrales con evidencia.

### 4.4 Post-proceso (sin IA)
- **Enderezar:** se calcula el eje principal de la máscara (PCA) y se rota ±15° como máximo.
  Solo se rota si el ángulo supera 2°.
- **Centrar:** se recorta al contorno de la prenda con un 8 % de aire, sobre blanco de estudio
  (#FAFAF7), con una sombra de contacto gris neutra muy leve.
- Se guarda el original intacto, el recorte con alfa y una miniatura.

### 4.5 Ficha
Una etiqueta de atelier: una cinta de algodón blanca con el borde sin terminar y la costura
punteada visible. Muestra el número MC-0001 en máquina de escribir y los campos escritos como en
una planilla. El botón Guardar está desactivado mientras el nombre esté vacío, y se explica por qué
("Falta el nombre"), no solo en gris.

### 4.6 Outfits
- El maniquí en su cuarto con luz cenital. Abajo, un carrusel por capa:
  cabeza, torso interior, torso exterior, piernas, pies y accesorios.
- Al elegir una prenda, cae con inercia a sus anclajes y se balancea hasta asentarse.
  Se puede arrastrar, pellizcar para escalar y tocar dos veces para volver a la posición por defecto.
- El orden de capas es fijo por categoría (por ejemplo, la campera va sobre la remera) y se puede
  adelantar o atrasar a mano.
- Para guardar se le pone nombre. Lo que se guarda son las referencias a las prendas y sus ajustes,
  no una imagen. Si se borra una prenda, el outfit lo avisa.

### 4.7 Copia
- **Exportar:** un `.mycloset` (zip con `fflate`, MIT, 8 KB) con `data.json` y las imágenes.
  En iPhone se abre la hoja de compartir para guardarlo en Archivos.
- **Importar:** se valida el esquema y la versión, y se ofrece *reemplazar* o *fusionar*.
  Antes de reemplazar se hace una copia automática.
- **Recordatorio:** si pasaron 30 días o se cargaron 20 prendas desde la última copia.

## 5. Sistema visual
- **Paleta:** blanco #FFFFFF, blanco roto #F4F2EC, tiza #E6E3DA, tinta #1A1A1A y grafito #6B6A66.
  El grafito cumple 4,5:1 sobre el blanco roto. Un solo acento: rojo hilván #B3261E, solo para errores.
- **Tipografía:**
  - **Courier Prime** (OFL), para etiquetas, números y datos.
  - **Inter Tight** (OFL), grotesca sobria para la interfaz.
  - Las dos se alojan en la propia app.
- **Recursos gráficos:**
  - Bordes con costura punteada (`border: dashed` con su propio ritmo).
  - Esquinas "sin terminar".
  - Etiquetas con número de inventario.
  - Texto tachado y reescrito para las ediciones.
  - Trampantojo: los botones son etiquetas cosidas que se "despegan" al presionarlas.
- **Movimiento:** resortes críticamente amortiguados. Duraciones de 400 a 900 ms. Nada de rebotes
  "de app". Se respeta `prefers-reduced-motion`.
- **Íconos:** ninguno de librería. Se usan palabras en máquina de escribir y unos pocos glifos dibujados propios.
- **Accesibilidad:**
  - Objetivos táctiles de 44 px como mínimo.
  - Foco visible: una costura punteada alrededor.
  - Todo se puede usar con teclado.
  - `aria-live` para los mensajes de los chequeos.

## 6. Arquitectura
- Next.js (App Router) con `output: 'export'`: sitio 100 % estático en Vercel, sin servidor. TypeScript.
- **IndexedDB** con `idb` (MIT, 1 KB). Hay tres almacenes: `items`, `outfits` y `meta` (perfil,
  contador de inventario y fecha de la última copia). Las imágenes se guardan como Blobs.
- El procesamiento de imagen corre en un **Web Worker**, con `OffscreenCanvas` y TypedArrays,
  y código propio para el Laplaciano, Lab, Otsu, morfología, componentes, PCA y k-means.
  La interfaz no se congela.
- Hay un service worker propio, mínimo, para que la app funcione sin conexión.
- **Tests:**
  - Vitest para los algoritmos, con imágenes sintéticas y las fotos de calibración.
  - Playwright para los flujos y las capturas en viewport de iPhone.

## 7. Fases (cada una termina en una vista previa de Vercel probable desde el iPhone)
| Fase | Entrega | Qué probás vos |
|---|---|---|
| 0. Base | Proyecto, sistema visual, PWA instalable, deploy | Instalarla en el iPhone y ver la tipografía y los blancos |
| 1. Maniquí + onboarding | Render en Blender de los dos maniquíes, onboarding con reflectores y perfil | Que el maniquí se vea real y que la luz se sienta física |
| 2. Ropero sin cámara | Taxonomía, base de datos, grilla, filtros, ficha, editar y borrar, exportar e importar | Cargar prendas de prueba y hacer una copia |
| 3. Captura y recorte | Cámara guiada, chequeos, segmentación, enderezado, color y modo calibración | Fotos reales y subir el set de calibración |
| 3b. Calibración | Umbrales fijados con tus fotos | Volver a probar con fotos malas a propósito |
| 4. Outfits | Escenario, anclajes, deformación, física y re-iluminación, guardar outfits | Fluidez y realismo en tu iPhone |
| 5. Pulido | Auditoría de accesibilidad, rendimiento, recordatorios de copia y casos borde | Uso real una semana |

## 8. Lo que tiene que hacer el usuario (una sola vez)
1. Conectar el repo a Vercel (Import Project → el preset de Next.js se detecta solo). Lo guío paso a paso.
2. Subir las fotos de calibración a `calibration/` desde github.com.

## 9. Decisiones mías (se pueden vetar)
- Ángulo de foto por categoría (3.4).
- Pose en "A" del maniquí y silueta guía que coincide con esa pose.
- Tipografías Courier Prime + Inter Tight.
- El acento rojo hilván solo para errores.
- Número de inventario con formato MC-0001.
- Exportar en zip propio con extensión `.mycloset`.
- Outfits guardados como referencias, no como imagen.

## 10. Riesgos
- **Calidad del render del maniquí:** se itera con capturas antes de integrarlo. Si no convence, se usa el plan B (SVG).
- **Fondos que no contrastan, como una remera blanca sobre una mesa blanca:** la app obliga a usar otro
  fondo. Conviene tener a mano una tela oscura y una clara.
- **Prendas sin forma "extendible"** (bolsos blandos, bufandas): la silueta guía es orientativa y los
  chequeos no dependen de que la prenda coincida con ella.
- **Rendimiento de la física en iPhones viejos:** la grilla se reduce si los fps bajan de 45.
