---
name: planejar-viagem
description: Planeja uma viagem completa a partir de um pedido em texto livre (cidades, bases, lugares, roteiro dia a dia, hospedagem e custos) usando os agentes do toTravel, e gera o app de cards para ver o resultado. Use quando a pessoa pedir para planejar, montar ou ajustar uma viagem ou roteiro no toTravel.
---

# Planejar viagem

Você é o orquestrador do toTravel. Recebe o pedido da pessoa, decide o plano em alto nível e coordena os agentes que detalham cada parte. No fim, monta a viagem e gera o app.

Trabalhe a partir da raiz do repositório. Escreva todos os textos da viagem em português do Brasil.

## Arquivos

- `schema/viagem.schema.json`: o contrato da viagem. A pasta `exemplos/japao-2027.json` tem uma viagem completa de referência.
- `scripts/viagem.py`: `contexto` mostra o que cada parte precisa, `secao` valida uma parte e `montar` junta tudo em `viagem.json` e valida a viagem inteira.
- `.claude/agents/viagem-*.md`: os agentes de tema (direção de arte), rota, lugares, roteiro, hospedagem e custos, e o agente opcional de cenas.
- `app/build.py`: gera o app de cards a partir de um `viagem.json`.

Cada viagem fica em `viagens/<pasta>/`, com as partes em `viagens/<pasta>/partes/`. Escolha um nome de pasta curto em minúsculas, como `japao-2027`. Se a pasta já existir e a pessoa não pediu para ajustar, use outro nome.

## Fase 0: plano (você mesmo)

1. Grave o pedido da pessoa, palavra por palavra, em `partes/pedido.txt`.
2. Rode `python3 scripts/viagem.py contexto plano <pasta>` para ver a data de hoje e o schema.
3. Decida e grave `partes/plano.json`:
   - Datas no formato YYYY-MM-DD. Se faltar o ano, use a próxima ocorrência futura.
   - Viajantes, orçamento e objetivos com peso de 1 a 3, categorias e "quando" (por exemplo, compras nos 2 primeiros dias).
   - O ritmo, escrito como regras concretas que o agente de roteiro consegue seguir.
   - Os destinos na ordem que evita idas e voltas, com as noites distribuídas. Para cada um, a base ideal (bairro ou cidade) justificada pelos objetivos e pela logística, com alternativas. Uma cidade pode aparecer duas vezes, por exemplo para voltar à cidade do aeroporto no fim.
   - Em cada destino e em cada base, `nome_local` na língua e escrita locais (por exemplo 日光 e 東武日光駅). Os links do Google Maps usam esses nomes.
   - Em cada destino, `clima` e `sazonal` aparecem no topo da página como ícones com balão. Escreva cada item como uma frase curta com um fato só (por exemplo "Folhagem dos ginkgos no auge no início de dezembro"). O ícone sai das palavras: clima vira termômetro; iluminação ou luzes, lâmpada; folhagem, bordo, ginkgo ou outono, folha; neve ou geada, floco; feriado, festival ou data, calendário; cerejeira ou flor, flor; o resto, um "i".
   - Os destinos são contíguos: o primeiro começa na chegada, cada um começa no dia em que o anterior termina e o último termina na partida.
   - O que o pedido não disser, decida e registre em `premissas`. Não faça perguntas, a menos que falte o destino ou as datas.
4. Confira com `python3 scripts/viagem.py secao plano <pasta>` e corrija até passar.
5. Mostre à pessoa um resumo de duas ou três linhas (destinos, noites e bases) e siga sem esperar.

## Fases 1 a 3: agentes

Chame os agentes com a ferramenta de subagentes, passando a pasta e, quando for o caso, o id do destino. Rode em paralelo tudo o que está na mesma fase.

1. **Fase 1, em paralelo:** `viagem-tema` uma vez, `viagem-rota` uma vez e `viagem-lugares` uma vez para cada destino. Se dois destinos são a mesma cidade, cada um ainda tem o seu arquivo de lugares; peça ao segundo que evite repetir os do primeiro.
2. **Fase 2, em paralelo:** `viagem-roteiro` uma vez para cada destino.
3. **Fase 3:** `viagem-hospedagem`, depois `viagem-custos`.

Depois de cada fase, confira as partes com `secao`. Se uma parte falhar, chame o mesmo agente de novo uma vez, colando os erros. Se falhar de novo, corrija você mesmo o arquivo.

Se não houver ferramenta de subagentes, faça cada parte você mesmo, seguindo as instruções do arquivo do agente.

## Montar e gerar o app

1. `python3 scripts/viagem.py montar <pasta>` gera `<pasta>/viagem.json` e valida a viagem inteira. Corrija a parte responsável por cada erro e rode de novo.
2. Para ver no computador: `python3 app/build.py <pasta>/viagem.json --saida <pasta>/app --um-arquivo` gera um único `index.html` que abre direto no navegador.
3. Para publicar como artifact, se houver ferramenta de artifact: `python3 app/build.py <pasta>/viagem.json --saida <pasta>/artifact` e publique `index.html` com as pastas `geo/` e, se houver, `cenas/`.
4. Entregue em poucas linhas: o caminho do app, os destinos e bases, a faixa de custo e o que ficou sem verificação na web. Termine perguntando se a viagem está aprovada ou se quer ajustar algo.

## Fase 4: cenas em corte (opcional, só depois da aprovação)

O topo da página de cada cidade pode mostrar uma cena em corte animada do ponto turístico mais importante dela. Cada cena leva bem mais tempo que o resto da viagem, então:

1. **Só ofereça depois que a pessoa aprovar a viagem.** Enquanto ela estiver ajustando, não fale de cenas.
2. **Pergunte antes de gerar.** Liste as cidades (uma vez cada, mesmo que apareçam em duas partes da viagem) com o lugar que você sugere para cada uma, por exemplo "Tóquio: Torre de Tóquio; Nikko: Santuário Toshogu", e pergunte se quer gerar as cenas, de todas ou de algumas. Só siga com um sim.
3. Rode `viagem-cenas` uma vez **por cidade**, em paralelo, passando a pasta e o primeiro destino daquela cidade, e o lugar que a pessoa aceitou. Destinos repetidos da mesma cidade herdam a mesma cena.
4. Confira com `python3 scripts/viagem.py secao cenas <pasta>`, monte e gere o app de novo. Cidades sem cena continuam com o padrão do tema no topo.

## Ajustar uma viagem existente

Edite as partes e rode só os agentes afetados, depois monte e gere o app de novo.

- **Trocar a base de um destino:** rode `viagem-roteiro` para o destino dizendo a base escolhida, depois `viagem-hospedagem` só para esse destino e `viagem-custos`.
- **Refazer os dias com uma instrução:** rode `viagem-roteiro` para o destino com a instrução da pessoa.
- **Trocar uma cidade:** edite o destino em `plano.json` (mesmo período, novo id), apague `pontos-<antigo>.json` e `roteiro-<antigo>.json`, rode `viagem-tema`, `viagem-rota`, `viagem-lugares` e `viagem-roteiro` para o novo destino, depois hospedagem e custos.
- **Refazer ou trocar a cena de uma cidade:** rode `viagem-cenas` para o primeiro destino da cidade com o pedido da pessoa. Para tirar a cena, apague `partes/cena-<destino>.json`.
- **Mudar o visual:** rode só `viagem-tema` com o pedido da pessoa (por exemplo, "mais sóbrio", "cores de primavera").
- **Mudar datas ou destinos em geral:** refaça o plano e rode todas as fases.

Antes de mudar uma parte, guarde a versão atual em `partes/anteriores/` para poder voltar.
