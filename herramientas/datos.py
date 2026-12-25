"""Compacta KanjiVG y los diccionarios de EDRDG -> complemento/datos/*.json.gz   Uso: datos.py <carpeta_descargas> <complemento/datos>"""
import sys, gzip, json, re, zipfile, pathlib
src, dst = map(pathlib.Path, sys.argv[1:3])
def guarda(n, o):
    b = json.dumps(o, ensure_ascii=False, separators=(",", ":")).encode()
    (dst/n).write_bytes(gzip.compress(b, 9, mtime=0)); print(n, len(o), (dst/n).stat().st_size)
def carga(n):
    z = zipfile.ZipFile(src/f"{n}.zip"); return json.loads(z.read(z.namelist()[0]))

x = gzip.open(src/"kvg.xml.gz", "rt", encoding="utf-8").read()
trazos = {}
for cod, cuerpo in re.findall(r'<kanji id="kvg:kanji_([0-9a-f]+)">(.*?)</kanji>', x, re.S):
    c = chr(int(cod, 16))
    # Fuera letras latinas, cifras y signos: solo interesa la escritura japonesa.
    if ord(c) < 0x3000: continue
    s = []
    for tag in re.findall(r"<path\b[^>]*>", cuerpo):
        t = re.search(r'kvg:type="([^"]*)"', tag); p = re.search(r'\sd="([^"]*)"', tag).group(1)
        p = re.sub(r"\s+", " ", p.strip()); t = t.group(1) if t else ""
        assert not re.search(r"[;|:=<>&]", p + t), (c, t, p)
        s.append(f"{t}:{p}")
    if s: trazos[c] = "|".join(s)
guarda("trazos.json.gz", trazos)

kanji = {}
for k in carga("kanjidic2-all")["characters"]:
    rm = k["readingMeaning"]
    if not rm or k["literal"] not in trazos: continue
    kun, on, es, en = [], [], [], []
    for g in rm["groups"]:
        for r in g["readings"]:
            v = r["value"].strip("-")
            if r["type"] == "ja_kun":
                a, _, b = v.partition("."); v = f"{a}({b})" if b else a
                if v not in kun: kun.append(v)
            elif r["type"] == "ja_on" and v not in on: on.append(v)
        for m in g["meanings"]: {"es": es, "en": en}.get(m["lang"], []).append(m["value"])
    sig = ", ".join(es[:3]) or (", ".join(en[:3]) + " (en)" if en else "")
    kanji[k["literal"]] = ["・".join(kun[:3] + on[:2]), sig]
guarda("kanji.json.gz", kanji)

pal, peso = {}, {}
# Si una forma aparece en varias entradas, gana la de más peso.
def mete(forma, lec, sig, p):
    if p > peso.get(forma, -1): peso[forma] = p; pal[forma] = [lec, sig]
# El español pesa más que el inglés, que solo rellena los huecos.
for fich, base, suf in (("jmdict-eng-common", 0, " (en)"), ("jmdict-spa", 10, "")):
    for w in carga(fich)["words"]:
        gl = [g["text"] for s in w["sense"][:2] for g in s["gloss"][:3]]
        if not gl or not w["kana"]: continue
        sig = ", ".join(dict.fromkeys(gl[:3])) + suf
        uk = any("uk" in s["misc"] for s in w["sense"][:1])
        for i, k in enumerate(w["kanji"]):
            lec = next((r["text"] for r in w["kana"] if "*" in r["appliesToKanji"] or k["text"] in r["appliesToKanji"]), w["kana"][0]["text"])
            mete(k["text"], lec, sig, base + 4*k["common"] + (i == 0))
        for i, r in enumerate(w["kana"]):  # en kana, la lectura sería la respuesta
            mete(r["text"], "", sig, base + 4*(r["common"] and (uk or not w["kanji"])) + 2*(uk or not w["kanji"]) + (i == 0))
# Sin trazos para todos los caracteres no se puede hacer la tarjeta.
pal = {k: v for k, v in pal.items() if len(k) > 1 and all(c in trazos for c in k)}
guarda("palabras.json.gz", pal)
