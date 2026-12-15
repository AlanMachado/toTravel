# toTravel

Roteirista de viagens: a partir de um prompt livre ("19 dias no Japão, compras nos primeiros dias, depois comida e vida noturna"), um orquestrador e agentes especialistas montam um documento de viagem, e um app com navegação por cards (artifact no Claude) mostra esse documento.

## Arquitetura

Tudo gira em torno de um único contrato: o **documento da viagem** ([`schema/viagem.schema.json`](schema/viagem.schema.json)). Cada agente preenche só a sua seção; o app só lê o documento.

| Fase | Agente | Preenche | Depende de |
|---|---|---|---|
| 0 | Orquestrador | `perfil` (objetivos, ritmo, premissas), `destinos` (cidades, dias e base proposta) | prompt |
| 1 | Rota | `trajeto` (trechos entre bases, passes) | fase 0 |
| 1 | Pontos (um por destino) | `pontos` (compras, comida, templos, noite…) | fase 0 |
| 2 | Roteiro (um por destino) | `dias`; confirma ou ajusta `destinos[].base` | fase 1 |
| 3 | Hospedagem | `hospedagens` | fase 2 |
| 3 | Custos | `custos` | fases 1 a 3 |
| — | Orquestrador | `sessoes` (ordem dos cards) e `meta.geracao` | tudo |

Cada item com dado do mundo real (preço, horário) traz `fonte` com `tipo` (`modelo`, `web`, `api`, `manual`) e `verificado`. O app pode destacar o que ainda não foi verificado.

As regras de ritmo do perfil viram checagens no validador: depois de noite longa o dia começa às 11h ou mais tarde, no máximo duas noites longas seguidas e nenhuma noite longa na véspera de deslocamento.

## Estrutura

```
schema/viagem.schema.json   contrato (JSON Schema 2020-12)
exemplos/japao-2027.json    viagem de exemplo, montada à mão
scripts/validar.py          valida schema + referências + regras de ritmo
```

## Validar

```
pip install jsonschema
python3 scripts/validar.py exemplos/japao-2027.json
```

## Plano

1. **Contrato e exemplo** (este passo).
2. App em artifact com navegação por cards e mapa, usando o exemplo.
3. Orquestrador e agentes gerando o documento, primeiro dentro do artifact.
4. Avaliar a qualidade e, se preciso, mover os agentes para um backend com busca na web.
