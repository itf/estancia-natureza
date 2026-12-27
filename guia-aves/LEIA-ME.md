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
- `wikipedia`: título do artigo na Wikipédia em português (`Quero-quero`); vazio se não houver
- `xeno_canto`: final do endereço da ave no xeno-canto (`Vanellus-chilensis`); vazio se não houver
- `texto`: um texto livre que aparece na ficha da ave

## Pontos do bico e da cauda

`guia-aves/pontas.csv` guarda onde ficam a ponta do bico (primeiro ponto) e a ponta da cauda (último ponto) em cada ilustração. Eles põem os desenhos na mesma escala: a distância entre os dois é o `comprimento_cm`.

- Cada ponto é `x y`, em % da largura e da altura da imagem, a partir do canto de cima à esquerda. Os pontos são separados por `;`.
- Pontos no meio seguem o pescoço dobrado (garças, tuiuiú) ou a cauda levantada (corruíra, saracuras).
- Nas corujas e no urutau, que olham de frente, o primeiro ponto é o alto da cabeça.
- Se trocar uma ilustração, marque os pontos dela de novo.

## Adicionar uma ave

Crie uma linha em `aves.csv` e coloque a ilustração em `static/aves/img/<id>.webp` e os pontos do bico e da cauda em `pontas.csv`.
O `id` é o nome da ave no WikiAves, sem acentos e com hífens (`bem-te-vi`). O link para o WikiAves é feito a partir dele.

## Mostrar o jovem ou a fêmea

Só vale a pena quando ele parece outra ave. Aparece pequeno ao lado do desenho principal e maior na ficha.

1. Salve a imagem recortada, com fundo transparente, em `static/aves/img/<id>-jovem.webp` ou `static/aves/img/<id>-femea.webp`.
2. Crie uma linha em `guia-aves/variantes.csv` com `tipo` (jovem ou fêmea), `principal` (o que o desenho principal mostra: macho ou adulto), as `cores`, o `autor`, a `licenca` (CC BY 4.0 ou CC0) e o `link` da foto.

As cores também valem no filtro. Não invente partes da ave que não aparecem na foto.

## Publicar

Ao enviar para o `main`, o GitHub monta o guia e publica o site. Se houver erro na planilha, a publicação para e mostra o que corrigir.
Para ver antes no computador: `python3 guia-aves/montar.py && hugo server` e abra `/aves/`.
