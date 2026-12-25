"""Trazos japoneses: tarjetas para escribir kanji y kana trazo a trazo.
No hace nada hasta que se abre Herramientas > Trazos japoneses y se pulsa Crear."""
from __future__ import annotations
import html

from anki.collection import AddNoteRequest
from anki.decks import DeckId
from aqt import mw
from aqt.operations import CollectionOp
from aqt.qt import (QAction, QComboBox, QDialog, QDialogButtonBox, QHeaderView, QLabel, QPlainTextEdit, Qt,
                    QTableWidget, QTableWidgetItem, QTimer, QVBoxLayout, qconnect)
from aqt.utils import showWarning, tooltip

from . import nucleo

MAZO = "Trazos japoneses"
CREDITOS = ('Trazos: <a href="https://kanjivg.tagaini.net">KanjiVG</a>, © Ulrich Apel (CC BY-SA 3.0). Significados: '
            '<a href="https://www.edrdg.org/edrdg/licence.html">JMdict y KANJIDIC2</a>, © EDRDG (CC BY-SA 4.0).')


class Ventana(QDialog):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Trazos japoneses")
        self.resize(640, 600)
        # editado conserva las correcciones de la tabla aunque se siga escribiendo en la lista.
        self.filas: list[dict] = []
        self.editado: dict[tuple[str, int], str] = {}
        caja = QVBoxLayout(self)
        caja.addWidget(QLabel("Kanji, kana o palabras, separados por espacios o líneas:"))
        self.texto = QPlainTextEdit()
        self.texto.setPlaceholderText("食べる 学校 右 左")
        self.texto.setMaximumHeight(110)
        caja.addWidget(self.texto)
        caja.addWidget(QLabel("Puedes corregir la lectura y el significado antes de crear nada:"))
        self.tabla = QTableWidget(0, 4)
        self.tabla.setHorizontalHeaderLabels(["Kanji", "Lectura", "Significado", "Estado"])
        self.tabla.horizontalHeader().setSectionResizeMode(2, QHeaderView.ResizeMode.Stretch)
        caja.addWidget(self.tabla)
        caja.addWidget(QLabel("Mazo (si no existe, se crea):"))
        self.mazo = QComboBox()
        self.mazo.setEditable(True)
        self.mazo.addItems([d.name for d in mw.col.decks.all_names_and_ids(include_filtered=False)])
        self.mazo.setCurrentText(MAZO)
        caja.addWidget(self.mazo)
        cred = QLabel(CREDITOS)
        cred.setWordWrap(True)
        cred.setOpenExternalLinks(True)
        caja.addWidget(cred)
        botones = QDialogButtonBox(QDialogButtonBox.StandardButton.Cancel)
        self.boton = botones.addButton("Crear", QDialogButtonBox.ButtonRole.AcceptRole)
        qconnect(botones.accepted, self.crear)
        qconnect(botones.rejected, self.reject)
        caja.addWidget(botones)
        # Espera un momento tras la última tecla para no buscar con cada letra.
        self.reloj = QTimer(self)
        self.reloj.setSingleShot(True)
        self.reloj.setInterval(250)
        qconnect(self.reloj.timeout, self.actualiza)
        qconnect(self.texto.textChanged, self.reloj.start)
        qconnect(self.tabla.itemChanged, self.cambio)
        self.actualiza()

    def cambio(self, it):
        self.editado[(self.filas[it.row()]["palabra"], it.column())] = it.text()
        self.estados()

    def actualiza(self):
        self.filas = []
        for p in nucleo.separa(self.texto.toPlainText()):
            f = nucleo.busca(p)
            f["palabra"], f["repetida"] = p, nucleo.existe(mw.col, p)
            self.filas.append(f)
        self.tabla.blockSignals(True)
        self.tabla.setRowCount(len(self.filas))
        # Kanji y Estado son de solo lectura.
        for n, f in enumerate(self.filas):
            for c, v in enumerate([f["palabra"], f["lectura"], f["significado"], ""]):
                it = QTableWidgetItem(self.editado.get((f["palabra"], c), v))
                if c in (0, 3):
                    it.setFlags(it.flags() & ~Qt.ItemFlag.ItemIsEditable)
                self.tabla.setItem(n, c, it)
        self.tabla.blockSignals(False)
        self.estados()

    def estados(self):
        self.tabla.blockSignals(True)
        # Solo se crean las filas con trazos, con significado y que no estén repetidas.
        validas = 0
        for n, f in enumerate(self.filas):
            if f["falta"]:
                e = "Sin trazos: " + "".join(f["falta"])
            elif f["repetida"]:
                e = "Ya la tienes"
            elif not self.tabla.item(n, 2).text().strip():
                e = "Escribe el significado"
            else:
                e, validas = "Lista", validas + 1
            f["ok"] = e == "Lista"
            self.tabla.item(n, 3).setText(e)
        self.tabla.blockSignals(False)
        self.boton.setEnabled(validas > 0)
        self.boton.setText(f"Crear {validas} {'tarjeta' if validas == 1 else 'tarjetas'}" if validas else "Crear")

    def crear(self):
        nombre = self.mazo.currentText().strip() or MAZO
        notas = [(f["palabra"], self.tabla.item(n, 2).text().strip(), self.tabla.item(n, 1).text().strip(), f["trazos"])
                 for n, f in enumerate(self.filas) if f["ok"]]
        if not notas:
            return
        d = mw.col.decks.by_name(nombre)
        if d and d["dyn"]:
            showWarning("Ese mazo es filtrado. Elige uno normal.", parent=self)
            return

        # Se ejecuta en segundo plano para no bloquear la ventana de Anki.
        def op(col):
            nt = nucleo.tipo_de_nota(col)
            mazo = DeckId(col.decks.id(nombre))
            pide = []
            for p, sig, lec, tr in notas:
                nota = col.new_note(nt)
                nota["Kanji"], nota["Significado"], nota["Lectura"], nota["Trazos"] = p, html.escape(sig, False), html.escape(lec, False), tr
                pide.append(AddNoteRequest(nota, mazo))
            return col.add_notes(pide)

        def bien(_):
            tooltip(f"{len(notas)} en el mazo «{nombre}»", parent=mw)
            self.accept()

        CollectionOp(self, op).success(bien).failure(lambda e: showWarning(str(e), parent=self)).run_in_background()


def abre():
    if mw.col:
        Ventana(mw).exec()


# mw no existe si el módulo se importa fuera de Anki, por ejemplo en pruebas.
if mw is not None:
    accion = QAction("Trazos japoneses…", mw)
    qconnect(accion.triggered, abre)
    mw.form.menuTools.addAction(accion)
