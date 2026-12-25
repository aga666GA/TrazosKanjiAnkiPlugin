"""Lógica sin interfaz: busca trazos y significados y prepara el tipo de nota."""
from __future__ import annotations
import gzip, json, re, unicodedata
from functools import lru_cache
from pathlib import Path

AQUI = Path(__file__).resolve().parent
TIPO = "Trazos japoneses"
# El campo Trazos guarda los datos de cada carácter, así la tarjeta no necesita ningún archivo aparte.
CAMPOS = ["Kanji", "Significado", "Lectura", "Trazos"]
# Al subirlo, las tarjetas creadas con una versión anterior reciben la plantilla nueva.
VERSION = 1
MARCA = re.compile(r"<!--trazos-japoneses:(\d+)-->")


# Los diccionarios se descomprimen la primera vez que hacen falta y quedan en memoria.
@lru_cache(maxsize=None)
def datos(nombre: str) -> dict:
    return json.loads(gzip.decompress((AQUI / "datos" / f"{nombre}.json.gz").read_bytes()))


def separa(texto: str) -> list[str]:
    """Parte el texto en palabras, sin repetidos y en orden."""
    # NFKC unifica los caracteres de ancho completo y medio.
    trozos = re.split(r"[\s,;、。，；・/]+", unicodedata.normalize("NFKC", texto))
    return list(dict.fromkeys(t for t in trozos if t))


def _kana(c: str) -> str:
    m = re.fullmatch(r"(HIRAGANA|KATAKANA) LETTER (SMALL )?(\w+)", unicodedata.name(c, ""))
    return f"{m[1].capitalize()} «{m[3].lower()}»{' pequeña' if m[2] else ''}" if m else ""


def busca(palabra: str) -> dict:
    """{'falta': caracteres sin trazos, 'lectura', 'significado', 'trazos'}"""
    t = datos("trazos")
    falta = [c for c in palabra if c not in t]
    lec, sig = "", ""
    # Un carácter suelto se busca como kanji; el resto, como palabra.
    if len(palabra) == 1:
        lec, sig = datos("kanji").get(palabra, ["", _kana(palabra)])
    else:
        lec, sig = datos("palabras").get(palabra, ["", ""])
    return {"falta": falta, "lectura": lec, "significado": sig,
            "trazos": "" if falta else ";".join(f"{c}={t[c]}" for c in palabra)}


def plantillas() -> tuple[str, str, str]:
    lee = lambda n: (AQUI / "tarjeta" / n).read_text("utf-8")
    comun = lee("comun.js")
    return (lee("anverso.html").replace("/*JS*/", comun + lee("anverso.js")),
            lee("reverso.html").replace("/*JS*/", comun + lee("reverso.js")), lee("estilo.css"))


def tipo_de_nota(col) -> dict:
    """Devuelve el tipo de nota propio; lo crea si no existe. No toca ningún otro."""
    mm = col.models
    a, r, css = plantillas()
    nt = mm.by_name(TIPO)
    if nt is None:
        nt = mm.new(TIPO)
        for c in CAMPOS:
            f = mm.new_field(c)
            # Plegado en el editor: es texto largo que no hay que tocar a mano.
            if c == "Trazos":
                f["collapsed"] = True
            mm.add_field(nt, f)
        p = mm.new_template("Escribir")
        p["qfmt"], p["afmt"] = a, r
        mm.add_template(nt, p)
        nt["css"] = css
        mm.add_dict(nt)
        return mm.by_name(TIPO)
    if [f["name"] for f in nt["flds"]][:4] != CAMPOS:
        raise ValueError(f"Ya tienes un tipo de nota llamado «{TIPO}» con otros campos. Cámbiale el nombre y vuelve a intentarlo.")
    m = MARCA.search(nt["tmpls"][0]["qfmt"])
    if m and int(m[1]) < VERSION:
        nt["tmpls"][0]["qfmt"], nt["tmpls"][0]["afmt"], nt["css"] = a, r, css
        mm.update_dict(nt)
    return nt


def existe(col, palabra: str) -> bool:
    return bool(col.models.by_name(TIPO) and col.find_notes(f'"note:{TIPO}" "Kanji:{palabra}"'))
