#!/usr/bin/env python3
"""Prepara la foto de un platillo para la página.

De la foto original saca la versión grande con su mesa (la que se ve al tocar una carta de la lotería)
y del recorte, con fondo transparente, las que van sobre colores y en los tentáculos.

Uso:
  python3 herramientas/foto.py paella --recorte paella.png --foto paella-original.jpg

  paella      nombre corto, en minúsculas, sin acentos y con guiones
  --recorte   PNG con el fondo ya quitado (solo el plato)
  --foto      la foto completa, tal como salió del celular

Al terminar escribe la línea que hay que agregar en js/carta.js (lista FOTOS). Luego se pone el mismo
nombre en «f» del platillo, y listo: la carta, la ficha para pedir y las tarjetas lo toman de ahí.
Hace falta Pillow:  pip install pillow
"""
import argparse
import os
import re

from PIL import Image, ImageOps

FOTOS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fotos")


def guarda(im, nombre, calidad):
    ruta = os.path.join(FOTOS, nombre)
    im.save(ruta, "WEBP", quality=calidad, method=6, alpha_quality=88)
    print(f"  {nombre}: {im.width} × {im.height}, {os.path.getsize(ruta) // 1024} KB")


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("nombre")
    a.add_argument("--recorte")
    a.add_argument("--foto")
    o = a.parse_args()
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", o.nombre):
        a.error("el nombre va en minúsculas, sin acentos ni espacios; por ejemplo: caldo-de-camaron")
    if not (o.recorte or o.foto):
        a.error("falta --recorte, --foto o los dos")

    if o.recorte:
        im = ImageOps.exif_transpose(Image.open(o.recorte)).convert("RGBA")
        caja = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        if not caja or (caja == (0, 0, im.width, im.height) and im.getchannel("A").getextrema()[0] == 255):
            a.error("el recorte no tiene fondo transparente")
        im = im.crop(caja)
        medida = None
        for lado in (360, 720, 1100):
            k = min(1, lado / max(im.size))
            r = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            guarda(r, f"{o.nombre}-{lado}.webp", 80)
            medida = r.size
        print(f'\nEn js/carta.js, dentro de FOTOS, agrega:  "{o.nombre}": [{medida[0]}, {medida[1]}]')

    if o.foto:
        im = ImageOps.exif_transpose(Image.open(o.foto)).convert("RGB")
        for ancho in (640, 1200):
            k = min(1, ancho / im.width)
            guarda(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), f"{o.nombre}-mesa-{ancho}.webp", 76)


if __name__ == "__main__":
    main()
