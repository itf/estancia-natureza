#!/usr/bin/env python3
"""Monta os dados do guia de aves a partir de aves.csv, das ilustrações e da pasta fotos/.
Uso: python3 guia-aves/montar.py   (precisa do Pillow: pip install pillow)"""
import csv, hashlib, json, math, re, sys
from pathlib import Path
from PIL import Image, ImageOps

AQUI = Path(__file__).resolve().parent
SITE = AQUI.parent / 'static' / 'aves'
CORES = dict(preto='p', branco='b', cinza='c', marrom='m', amarelo='a', laranja='l', vermelho='r', rosa='s', verde='v', azul='z')
ONDE = {'água': 'A', 'campo': 'C', 'mata': 'M', 'casas': 'Q', 'voando': 'V'}
DETALHES = {'topete': 'T', 'cauda comprida': 'L', 'bico comprido': 'K', 'bico curvado': 'U', 'listras': 'R', 'noite': 'N'}
TIPOS = {'jovem': 'jovem', 'fêmea': 'femea'}
LISTAS = {'Estância Natureza': 1, 'Lins': 0}
FOTO = {'.jpg', '.jpeg', '.png', '.webp'}
erros = []


def partes(t):
    return [x.strip() for x in t.split(';') if x.strip()]


def codigos(ave, coluna, tabela):
    for x in partes(ave[coluna]):
        if x not in tabela:
            erros.append(f'{ave["id"]}: "{x}" não vale em {coluna}. Use: {", ".join(tabela)}')
    return [tabela[x] for x in partes(ave[coluna]) if x in tabela]


def fotos(ave_id):
    """fotos/<id>/legenda por Autor.jpg -> static/aves/fotos/<id>-<hash>.webp"""
    lista = []
    for f in sorted((AQUI / 'fotos' / ave_id).glob('*')):
        if f.suffix.lower() not in FOTO:
            if f.name[0] != '.':
                erros.append(f'fotos/{ave_id}/{f.name}: use JPG, PNG ou WEBP')
            continue
        nome = f'{ave_id}-{hashlib.md5(f.read_bytes()).hexdigest()[:8]}.webp'
        saida = SITE / 'fotos' / nome
        if not saida.exists():
            im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')   # saved without GPS or other metadata
            im.thumbnail((1400, 1400))
            im.save(saida, quality=80)
        with Image.open(saida) as im:
            w, h = im.size
        legenda, _, autor = re.sub(r'^\d+[\s_-]*', '', f.stem).rpartition(' por ') if ' por ' in f.stem else (re.sub(r'^\d+[\s_-]*', '', f.stem), '', '')
        if re.fullmatch(r'(?i)(img|dsc[a-z]?|pxl|p|foto|whatsapp image)?[\s_\-\d.()]*(at[\s\d.()]*)?(wa\d+)?', legenda):
            legenda = ''                                                 # camera file names are not captions
        lista.append([nome, legenda, autor, w, h])
    return lista


def variantes():
    """variantes.csv: jovens e fêmeas diferentes do desenho principal. Imagem em static/aves/img/<id>-jovem.webp ou <id>-femea.webp"""
    tudo = {}
    with open(AQUI / 'variantes.csv', encoding='utf-8-sig', newline='') as arq:
        texto = arq.read()
    for v in csv.DictReader(texto.splitlines(), delimiter=';' if texto.split('\n')[0].count(';') > 3 else ','):
        if v['tipo'] not in TIPOS:
            erros.append(f'variantes.csv, {v["id"]}: tipo deve ser {" ou ".join(TIPOS)}')
            continue
        img = SITE / 'img' / f'{v["id"]}-{TIPOS[v["tipo"]]}.webp'
        if not img.exists():
            erros.append(f'variantes.csv, {v["id"]}: falta a imagem static/aves/img/{img.name}')
            continue
        with Image.open(img) as im:
            w, h = im.size
        tudo.setdefault(v['id'], []).append(dict(t=v['tipo'], p=v['principal'], i=f'{img.name}?v={hashlib.md5(img.read_bytes()).hexdigest()[:8]}', w=w, h=h,
                                                 c=codigos(v, 'cores', CORES), a=v['autor'], l=v['licenca'], u=v['link']))
    return tudo


def bico_cauda(pontos, w, h):
    """pontas.csv: pontos do bico à cauda, em % da largura e da altura -> comprimento em % do maior lado da imagem"""
    try:
        ps = [(float(x) * w / 100, float(y) * h / 100) for x, y in (p.split() for p in partes(pontos))]
    except ValueError:
        return 0
    return round(100 * sum(math.dist(a, b) for a, b in zip(ps, ps[1:])) / max(w, h))


with open(AQUI / 'pontas.csv', encoding='utf-8-sig', newline='') as arq:
    pontas = {p['id']: p['pontos'] for p in csv.DictReader(arq)}
(SITE / 'fotos').mkdir(parents=True, exist_ok=True)
with open(AQUI / 'aves.csv', encoding='utf-8-sig', newline='') as arq:
    texto = arq.read()
linhas = list(csv.DictReader(texto.splitlines(), delimiter=';' if texto.split('\n')[0].count(';') > 5 else ','))
ids = [a['id'] for a in linhas]
grupos, aves, marca, outras = {}, [], hashlib.md5(), variantes()
for i in outras:
    if i not in ids:
        erros.append(f'variantes.csv: a ave "{i}" não existe')
for a in linhas:
    if ids.count(a['id']) > 1 or not re.fullmatch(r'[a-z0-9-]+', a['id']):
        erros.append(f'id repetido ou inválido: "{a["id"]}" (só letras sem acento, números e hífen)')
        continue
    img = SITE / 'img' / (a['id'] + '.webp')
    if not img.exists():
        erros.append(f'{a["id"]}: falta a ilustração static/aves/img/{a["id"]}.webp')
        continue
    marca.update(img.read_bytes())
    with Image.open(img) as im:
        w, h = im.size
    for p in partes(a['parecidas']):
        if p not in ids:
            erros.append(f'{a["id"]}: ave parecida "{p}" não existe')
    if a['lista'] not in LISTAS:
        erros.append(f'{a["id"]}: lista deve ser "Estância Natureza" ou "Lins"')
    try:
        peso = float(a['peso_g'].replace(',', '.'))
    except ValueError:
        erros.append(f'{a["id"]}: peso_g precisa ser um número')
        continue
    cm = re.fullmatch(r'(~?)(\d+(?:[.,]\d+)?)', a['comprimento_cm'].strip())
    if not cm:
        erros.append(f'{a["id"]}: comprimento_cm precisa ser um número (com ~ na frente se for estimado)')
        continue
    bc = bico_cauda(pontas.get(a['id'], ''), w, h)
    if not bc:
        erros.append(f'{a["id"]}: faltam os pontos do bico e da cauda em pontas.csv, por exemplo "0 12.5; 98 80"')
        continue
    g = grupos.setdefault(a['tipo'], 'g%d' % len(grupos))
    ave = dict(id=a['id'], n=a['nome'], pop=a['nome_popular'], sci=a['nome_cientifico'], en=a['nome_ingles'], g=g,
               t=sum(peso >= x for x in (22, 45, 130, 450)), cm=float(cm[2].replace(',', '.')), bc=bc, p=peso, c=codigos(a, 'cores', CORES), o=codigos(a, 'onde', ONDE), d=codigos(a, 'detalhes', DETALHES),
               e=LISTAS.get(a['lista'], 0), s=partes(a['parecidas']), eb=a['codigo_ebird'], w=w, h=h)
    for campo, coluna in (('wp', 'wikipedia'), ('xc', 'xeno_canto')):
        if a[coluna].strip():
            ave[campo] = a[coluna].strip()
    if cm[1]:
        ave['est'] = 1
    if a['texto'].strip():
        ave['txt'] = a['texto'].strip()
    if a['id'] in outras:
        ave['va'] = outras[a['id']]
    f = fotos(a['id'])
    if f:
        ave['f'] = f
    aves.append(ave)
for d in (AQUI / 'fotos').iterdir():
    if d.is_dir() and d.name not in ids:
        erros.append(f'fotos/{d.name}: nenhuma ave tem esse id')
if erros:
    sys.exit('Corrija antes de publicar:\n- ' + '\n- '.join(erros))
json.dump(dict(v=marca.hexdigest()[:8], grupos={v: k for k, v in grupos.items()}, aves=aves), open(SITE / 'aves.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(aves)} aves, {sum(len(a.get("f", [])) for a in aves)} fotos')
