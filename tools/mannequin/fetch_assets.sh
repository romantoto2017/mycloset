#!/usr/bin/env bash
# Baja de MPFB2 (MakeHuman) la malla base, los targets de género y el rig por defecto.
# Todos estos assets son CC0 1.0 (ver assets/LICENSE.ASSETS.md). Destino: tools/mannequin/assets/ (gitignored).
set -euo pipefail
BASE=https://raw.githubusercontent.com/makehumancommunity/mpfb2/master
D=src/mpfb/data
DIR="$(cd "$(dirname "$0")" && pwd)/assets"
mkdir -p "$DIR"
get() { curl -fsSL "$BASE/$1" -o "$DIR/$(basename "$1")"; }
get LICENSE.ASSETS.md
get $D/3dobjs/base.obj
get $D/rigs/standard/rig.default.json
get $D/rigs/standard/weights.default.json
for e in african asian caucasian; do
  for g in male female; do get "$D/targets/macrodetails/$e-$g-young.target.gz"; done
done
ls "$DIR"
