#!/usr/bin/env python3
"""Monta os arquivos do mapa offline (static/mapa/mapa.json e static/mapa/blocos/) a partir do PDF exportado pelo QGIS.
Uso: python3 mapa-offline/montar.py Map20-big-rosa-dos-ventos-color-resized.pdf
Precisa do pdftocairo (poppler-utils), do Pillow e do NumPy. O desenho não muda: só é cortado em blocos, com uma compressão leve que não se nota no celular.

A posição no GPS vem do próprio PDF, que guarda a latitude e a longitude dos quatro cantos da página (GPTS)."""
import hashlib, json, math, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image

SITE = Path(__file__).resolve().parent.parent / 'static' / 'mapa'
DPI, BLOCO, RAIO = 263, 512, 6378137


def mercator(lat, lon):
    return np.array([math.radians(lon) * RAIO, RAIO * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))])


if len(sys.argv) != 2:
    sys.exit(__doc__)
pdf = Path(sys.argv[1]).resolve()
bruto = pdf.read_bytes()
medida = re.search(rb'/BBox \[([^\]]+)\] /Measure', bruto), re.search(rb'/GPTS \[([^\]]+)\] /LPTS \[ 0 1 0 0 1 0 1 1 \]', bruto)
if not all(medida):
    sys.exit('Este PDF não tem coordenadas. No QGIS, exporte o layout com a opção "Create Geospatial PDF".')
caixa, gpts = ([float(x) for x in m[1].split()] for m in medida)
se, ie, id_, sd = (mercator(*gpts[i:i + 2]) for i in range(0, 8, 2))   # corners: top left, bottom left, bottom right, top right
escala = DPI / 72                                                       # picture pixels per PDF point
por_px = np.column_stack([(sd - se) / (caixa[2] - caixa[0]), (ie - se) / (caixa[3] - caixa[1])]) / escala

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftocairo', '-png', '-singlefile', '-r', str(DPI), str(pdf), tmp + '/m'], check=True, stderr=subprocess.DEVNULL)
    im = Image.open(tmp + '/m.png').convert('RGB')
tinta = (np.asarray(im) < 250).any(2)                                   # leave out only the blank paper around the map frame
cols, lins = np.where(tinta.mean(0) > .5)[0], np.where(tinta.mean(1) > .5)[0]
x0, y0, x1, y1 = int(cols[0]) + 1, int(lins[0]) + 1, int(cols[-1]), int(lins[-1])
im = im.crop((x0, y0, x1, y1))
origem = se + por_px @ np.array([x0, y0])

versao = hashlib.md5(bruto + Path(__file__).read_bytes()).hexdigest()[:8]
shutil.rmtree(SITE / 'blocos', ignore_errors=True)
pasta = SITE / 'blocos' / versao
pasta.mkdir(parents=True)
niveis = [im]
while max(niveis[0].size) > 2 * BLOCO:
    a = niveis[0]
    niveis.insert(0, a.resize(((a.width + 1) // 2, (a.height + 1) // 2), Image.LANCZOS))
total, blocos = 0, 0
for z, n in enumerate(niveis):
    for y in range(0, n.height, BLOCO):
        for x in range(0, n.width, BLOCO):
            f = pasta / f'{z}-{x // BLOCO}-{y // BLOCO}.webp'
            n.crop((x, y, min(x + BLOCO, n.width), min(y + BLOCO, n.height))).save(f, quality=85, method=6, use_sharp_yuv=True)
            total += f.stat().st_size
            blocos += 1

# metres on the ground per picture pixel: Mercator metres shrink with latitude
metros = float(np.linalg.norm(por_px[:, 0])) * math.cos(math.radians(sum(gpts[::2]) / 4))
json.dump({'v': versao, 'bloco': BLOCO, 'bytes': total, 'niveis': [n.size for n in niveis], 'metros': metros,
           'origem': origem.tolist(), 'matriz': np.linalg.inv(por_px).tolist()}, open(SITE / 'mapa.json', 'w'), separators=(',', ':'))
print(f'{im.width} x {im.height} px, {metros:.3f} m por px, {len(niveis)} níveis, {blocos} blocos, {total / 1e6:.2f} MB')
