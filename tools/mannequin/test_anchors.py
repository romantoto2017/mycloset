import json, pathlib
import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2] / "public" / "mannequin"
KEYS = ["head", "neck", "shoulderL", "shoulderR", "chest", "waist", "hipL", "hipR",
        "wristL", "wristR", "kneeL", "kneeR", "ankleL", "ankleR", "footL", "footR"]


def load(g):
    return json.loads((ROOT / g / "anchors.json").read_text())


@pytest.mark.parametrize("g", ["male", "female"])
def test_anchors_validos(g):
    a = load(g)
    p = a["points"]
    assert set(KEYS) <= set(p)
    for k in KEYS:
        x, y = p[k]
        assert 0 <= x <= a["width"] and 0 <= y <= a["height"], k
    assert p["head"][1] < p["neck"][1] < p["chest"][1] < p["waist"][1] < p["kneeL"][1] < p["ankleL"][1]
    for k in ("shoulder", "hip", "wrist", "knee", "ankle", "foot"):
        assert p[k + "L"][0] < p[k + "R"][0], k  # L/R = izquierda/derecha de la imagen
    assert 25 <= a["armAngleDeg"] <= 35


@pytest.mark.parametrize("g", ["male", "female"])
def test_imagenes_existen(g):
    for n in ("lit", "dark", "shade"):
        f = ROOT / g / f"{n}.webp"
        assert f.exists() and f.stat().st_size > 2000, n


def test_mujer_mas_entallada():
    ratio = lambda a: a["widths"]["waist"] / a["widths"]["hips"]
    assert ratio(load("female")) < ratio(load("male"))
