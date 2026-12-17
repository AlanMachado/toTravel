# toTravel

Roteirista de viagens: a partir de um prompt livre ("19 dias no Japão, compras nos primeiros dias, depois comida e vida noturna"), um orquestrador e agentes especialistas montam um documento de viagem, no Claude Code, e um app com navegação por cards mostra esse documento.

## Arquitetura

Tudo gira em torno de um único contrato: o **documento da viagem** ([`schema/viagem.schema.json`](schema/viagem.schema.json)). Cada agente preenche só a sua seção; o app só lê o documento.

| Fase | Agente | Preenche | Depende de |
|---|---|---|---|
| 0 | Orquestrador | `perfil` (objetivos, ritmo, premissas), `destinos` (cidades, dias e base proposta) | prompt |
| 1 | Tema | `tema` (paleta, padrão, fontes) e a cor de cada destino | fase 0 |
| 1 | Rota | `trajeto` (trechos entre bases, passes) | fase 0 |
| 1 | Pontos (um por destino) | `pontos` (compras, comida, templos, noite…) | fase 0 |
| 2 | Roteiro (um por destino) | `dias`; confirma ou ajusta `destinos[].base` | fase 1 |
| 3 | Hospedagem | `hospedagens` | fase 2 |
| 3 | Custos | `custos` | fases 1 a 3 |
| — | Orquestrador | `sessoes` (ordem dos cards) e `meta.geracao` | tudo |
| 4 | Cenas (uma por cidade, opcional) | `destinos[].cena`: cena em corte do ponto principal, no topo da página da cidade (skill `.claude/skills/cena-em-corte`) | viagem aprovada e sim da pessoa |

**Onde roda:** o orquestrador é a skill `planejar-viagem` e cada agente é um subagente do Claude Code (`.claude/agents/`). Eles trocam dados por arquivos em `viagens/<pasta>/partes/`, um por agente, e `scripts/viagem.py` valida cada parte e monta `viagem.json`. O app (`app/`) só mostra a viagem pronta: não gera nem edita nada.

Cada item com dado do mundo real (preço, horário) traz `fonte` com `tipo` (`modelo`, `web`, `api`, `manual`) e `verificado`. O app pode destacar o que ainda não foi verificado.

As regras de ritmo do perfil viram checagens no validador: depois de noite longa o dia começa às 11h ou mais tarde, no máximo duas noites longas seguidas e nenhuma noite longa na véspera de deslocamento.

## Estrutura

```
schema/viagem.schema.json   contrato (JSON Schema 2020-12)
exemplos/japao-2027.json    viagem de exemplo, montada à mão
exemplos/cenas/             cena em corte do Toshogu (Nikko) usada pelo exemplo
.claude/skills/cena-em-corte  skill que cria as cenas em corte (motor, modelo, teste); usada pelo agente viagem-cenas
scripts/validar.py          valida schema + referências + regras de ritmo
scripts/gerar_contornos.py  gera app/geo/ a partir do world-atlas (Natural Earth)
app/                        visualizador da viagem (template, app.js, build.py)
app/geo/                    contorno do mundo: média (capa e rota) e detalhe (cidades e dias)
```

Os mapas usam o contorno de países do [Natural Earth](https://www.naturalearthdata.com/) (domínio público), via [world-atlas](https://github.com/topojson/world-atlas) (licença em `app/geo/LICENSE-world-atlas`). O artifact não carrega mapas de ruas de outros sites, então cada lugar tem um link "Abrir no Google Maps" e cada dia um link "Rota do dia".

Para gerar o app: `python3 app/build.py` (gera `app/dist/index.html` e `app/dist/geo/`).

## Usar no Claude Code

1. Abra o repositório no Claude Code (terminal ou desktop) e peça, por exemplo: "planeje uma viagem ao Japão por 19 dias, chegada 15/11/2027...". A skill `planejar-viagem` (`.claude/skills/`) assume o papel de orquestrador.
2. Ela grava o plano em `viagens/<pasta>/partes/` e chama os agentes de `.claude/agents/` (rota, lugares, roteiro, hospedagem, custos), em paralelo quando possível. Cada agente vê o que precisa com `python3 scripts/viagem.py contexto ...` e confere a sua parte com `python3 scripts/viagem.py secao ...`.
3. No fim, `python3 scripts/viagem.py montar viagens/<pasta>` junta as partes em `viagem.json` e `python3 app/build.py viagens/<pasta>/viagem.json --saida viagens/<pasta>/app --um-arquivo` gera um `index.html` que abre direto no navegador.
4. Para ajustar, peça em texto ("troque a base de Nikko por Kinugawa", "refaça os dias de Tóquio com mais lojas de tênis"): a skill roda só os agentes afetados.

Requisitos: Python 3 com `jsonschema` (`pip install jsonschema`).

## Validar

```
pip install jsonschema
python3 scripts/validar.py exemplos/japao-2027.json
```

## Plano

1. **Contrato e exemplo** (este passo).
2. App em artifact com navegação por cards e mapa, usando o exemplo.
3. Orquestrador e agentes gerando o documento: skill planejar-viagem no Claude Code.
4. Avaliar a qualidade e, se preciso, mover os agentes para um backend com busca na web.
