---
name: cena-em-corte
description: Cria cenas animadas e interativas em corte (cutaway, cross-section) de prédios, torres, estações, navios, templos e outros lugares, com pessoas que andam, elevadores, trens, dia e noite e zoom. Use sempre que a pessoa pedir uma cena em corte, um "Living Cutaway", um lugar por dentro em escala, a próxima cena da série de Tóquio, ou mudanças em uma cena feita assim.
---

# Cena em corte

Gera um único `index.html` com uma cena em escala real. O motor já resolve câmera, toque, pessoas, transportes, céu, interface e celular. Seu trabalho é o que muda de cena para cena: fatos, andares, desenho, roteiros e textos.

## Arquivos

- `assets/engine.js` e `assets/shell.html`: motor e página. Não copie nem reescreva na cena; `build.py` junta tudo.
- `assets/modelo/`: cena pequena, horizontal e subterrânea, com trem. Ponto de partida.
- `assets/exemplo-torre/`: cena vertical completa (Torre de Tóquio), com treliça, elevadores, escada e eventos. Consulte para soluções de desenho.
- `references/api.md`: tudo o que `Cena` oferece. Leia antes de escrever `cena.js`.
- `references/desenho.md`: como fazer a cena parecer rica e legível. Leia antes de desenhar.
- `references/revisao.md`: roteiro de revisão final.

## Passos

1. **Escolha o recorte.** Um lugar, uma seção, uma ideia central. Se a pessoa já disse o lugar, comece; pergunte só se o lugar for ambíguo.
2. **Pesquise as medidas.** Procure altura, largura, profundidade, andares, datas e o que funciona lá hoje. Busque também na língua local. Compare fontes: alturas anunciadas às vezes contam do nível do mar, e atrações fecham. Anote cada número com a fonte e separe o que é fato do que será imaginado.
3. **Monte a tabela de andares.** Nome, altura do piso em metros e limites de x. Ela é o esqueleto: desenho e pessoas usam os mesmos números, e é isso que mantém os pés no chão.
4. **Copie o modelo** para uma pasta de trabalho gravável: `cp -r <skill>/assets/modelo minha-cena`. Edite `cena.json` (título, cor, fontes, descrição) e `cena.js`. Escreva nesta ordem: andares, transportes, roteiros, desenho, lugares, ações.
5. **Junte e teste:**
   ```bash
   python3 <skill>/scripts/build.py minha-cena
   python3 <skill>/scripts/check.py minha-cena/index.html
   ```
   O teste abre a cena em computador e celular, simula 15 minutos, aponta gente presa ou fora do andar e monta folhas de imagens. Sem Playwright, abra a página em um navegador e rode `Cena.audit()` no console.
6. **Olhe as imagens** e siga `references/revisao.md`. Corrija e rode de novo. O teste automático não vê uma placa escondida nem um desenho pobre.
7. **Entregue.** Publique `index.html` como artifact, se houver essa ferramenta; senão, entregue o arquivo. Diga em poucas linhas o que é real, o que é ilustrativo e a fonte de números surpreendentes.

## Princípios

- **Uma unidade só:** metros. Pessoas têm cerca de 1,7 m, então qualquer erro de escala aparece na hora.
- **Todo lugar tem vida própria.** Cada andar precisa de um motivo para alguém ir lá e uma fala que só faria sentido ali.
- **Desenho original.** Use a arquitetura real como referência, mas não copie ilustrações, personagens, logotipos nem outras cenas prontas. Pessoas são inventadas.
- **Honestidade nos textos.** Interior imaginado é dito como imaginado. Não invente estatísticas.
- **Idioma da pessoa** em toda a interface. Para outra língua, passe `ui` e `lang` (ver API).

## Mudar uma cena existente

Edite `cena.js` e `cena.json`, nunca o `index.html` gerado, e refaça os passos 5 a 7. Se só houver o HTML, a cena está no último `<script>`, depois do motor.

## Revisão independente

Se a pessoa pedir um subagente e houver essa ferramenta, use-o só na revisão: entregue as imagens, os textos e `references/revisao.md`, sem contar o que você acha da cena. Não divida a criação entre agentes, porque andares, desenho e roteiros dependem das mesmas coordenadas.
