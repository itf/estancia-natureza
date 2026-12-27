# Guia de aves

A página está em `static/aves/` (HTML, CSS e JavaScript simples). O Hugo só a copia.

## Adicionar fotos

1. Crie uma pasta com o `id` da ave dentro de `guia-aves/fotos/`, por exemplo `guia-aves/fotos/bem-te-vi/`.
2. Coloque as fotos nela (JPG, PNG ou WEBP, de qualquer tamanho).
3. O nome do arquivo vira a legenda: `macho no ninho por Maria Silva.jpg` aparece como "macho no ninho. Foto: Maria Silva".
   Um número no começo define a ordem: `1 macho.jpg`, `2 fêmea.jpg`.

As fotos são reduzidas e perdem os dados da câmera, como a localização, na página. O arquivo original continua no repositório.

## Mudar textos ou características

Edite `guia-aves/aves.csv`. Separe vários valores com `;`.

- `cores`: preto, branco, cinza, marrom, amarelo, laranja, vermelho, rosa, verde, azul
- `onde`: água, campo, mata, casas, voando
- `detalhes`: topete, cauda comprida, bico comprido, bico curvado, listras, noite
- `peso_g`: peso em gramas; define o grupo do filtro de tamanho
- `comprimento_cm`: do bico à ponta da cauda; define a comparação de tamanho na ficha. Use `~` na frente quando for estimado (`~12.2`)
- `parecidas`: os `id` das aves parecidas, da mais para a menos parecida
- `texto`: um texto livre que aparece na ficha da ave

## Adicionar uma ave

Crie uma linha em `aves.csv` e coloque a ilustração em `static/aves/img/<id>.webp`.
O `id` é o nome da ave no WikiAves, sem acentos e com hífens (`bem-te-vi`). O link para o WikiAves é feito a partir dele.

## Mostrar o jovem ou a fêmea

Só vale a pena quando ele parece outra ave. Aparece pequeno ao lado do desenho principal e maior na ficha.

1. Salve a imagem recortada, com fundo transparente, em `static/aves/img/<id>-jovem.webp` ou `static/aves/img/<id>-femea.webp`.
2. Crie uma linha em `guia-aves/variantes.csv` com `tipo` (jovem ou fêmea), `principal` (o que o desenho principal mostra: macho ou adulto), as `cores`, o `autor`, a `licenca` (CC BY 4.0 ou CC0) e o `link` da foto.

As cores também valem no filtro. Não invente partes da ave que não aparecem na foto.

## Publicar

Ao enviar para o `main`, o GitHub monta o guia e publica o site. Se houver erro na planilha, a publicação para e mostra o que corrigir.
Para ver antes no computador: `python3 guia-aves/montar.py && hugo server` e abra `/aves/`.
