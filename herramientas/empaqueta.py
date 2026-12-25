"""complemento/ -> trazos_japoneses.ankiaddon"""
import zipfile, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent; c = raiz/"complemento"
# Un .ankiaddon es un zip con los archivos en la raíz.
with zipfile.ZipFile(raiz/"trazos_japoneses.ankiaddon", "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(c.rglob("*")):
        if f.is_file() and "__pycache__" not in f.parts: z.write(f, f.relative_to(c).as_posix())
    print(len(z.namelist()), "archivos:", *z.namelist())
