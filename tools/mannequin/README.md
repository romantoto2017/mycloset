# Maniquíes de MyCloset

Imágenes pre-renderizadas: la app no hace 3D, solo carga estas fotos.

- **Malla, targets de género y rig:** MakeHuman / MPFB2, licencia **CC0 1.0**.
  `fetch_assets.sh` los baja de github.com/makehumancommunity/mpfb2. Se incluye `LICENSE.ASSETS.md`.
- **Render:** Blender como módulo de Python (`pip install bpy`), motor Cycles.

## Regenerar

```bash
python -m venv venv && venv/bin/pip install bpy pillow numpy pytest
tools/mannequin/fetch_assets.sh
venv/bin/python tools/mannequin/render.py female --samples 96
venv/bin/python tools/mannequin/render.py male --samples 96
venv/bin/python -m pytest tools/mannequin
```

## Salida (`public/mannequin/<género>/`)

| Archivo | Contenido |
|---|---|
| `lit.webp` | Reflector cenital encendido |
| `dark.webp` | Penumbra (reflector apagado). El onboarding hace crossfade dark→lit |
| `shade.webp` | Mapa de luz en grises (todo blanco difuso). Las prendas se multiplican por esto |
| `anchors.json` | Puntos de anclaje en píxeles de la imagen 1080×1920. **L/R = izquierda/derecha de la imagen**. `widths` = ancho del torso en hombros, cintura y cadera |

## Decisiones

- **Pose:** pose "A" con los brazos a 30° de la vertical (`ARM_ANGLE`). La silueta guía de la cámara usa el mismo ángulo para las mangas.
- **Cabeza:** óvalo liso como pieza aparte que encastra en el cuello, como las cabezas desmontables de los maniquíes reales. La cabeza humana queda escondida adentro.
- **Material:** fibra de vidrio blanca mate.
- **Género:** mezcla neutra de los targets africano, asiático y caucásico (*young*).
