#!/usr/bin/env python3
"""Valida um documento de viagem: JSON Schema + regras que o schema não expressa.

Uso: python3 scripts/validar.py exemplos/japao-2027.json [outros.json ...]
Requer: pip install jsonschema
"""
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path

from jsonschema import Draft202012Validator

RAIZ = Path(__file__).resolve().parent.parent
SCHEMA = json.loads((RAIZ / "schema" / "viagem.schema.json").read_text(encoding="utf-8"))
INICIO_APOS_NOITE_LONGA = "11:00"


def d(s):
    return date.fromisoformat(s)



def _lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contraste(a, b):
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def regras_tema(v):
    """Legibilidade do tema: texto sobre fundo e cartão, e texto branco sobre a cor de cada destino."""
    erros, t = [], v.get("tema")
    if t:
        for modo, p in t["paleta"].items():
            for cor, sobre, minimo in (("tinta", "fundo", 7), ("tinta", "cartao", 7), ("suave", "fundo", 4.5), ("suave", "cartao", 4.5),
                                       ("acento", "fundo", 4.5), ("acento", "cartao", 4.5), ("destaque", "fundo", 4.5), ("destaque", "cartao", 4.5)):
                r = contraste(p[cor], p[sobre])
                if r < minimo:
                    erros.append(f"tema {modo}: contraste de {cor} sobre {sobre} é {r:.1f}, mínimo {minimo}")
            sobre = "#ffffff" if modo == "claro" else p["fundo"]
            r = contraste(sobre, p["acento"])
            if r < 4.5:
                erros.append(f"tema {modo}: texto {'branco' if modo == 'claro' else 'da cor do fundo'} sobre o acento tem contraste {r:.1f}, mínimo 4.5")
    for x in (v["destinos"] if t else []):
        r = contraste("#ffffff", x["cor"])
        if r < 4.5:
            erros.append(f"destino {x['id']}: texto branco sobre a cor {x['cor']} tem contraste {r:.1f}, mínimo 4.5")
    return erros

def regras(v):
    """Integridade entre seções e regras de ritmo. Retorna lista de erros."""
    erros = []
    destinos = {x["id"]: x for x in v["destinos"]}
    pontos = {x["id"]: x for x in v["pontos"]}
    trechos = {x["id"]: x for x in v["trajeto"]["trechos"]}
    objetivos = {x["id"] for x in v["perfil"]["objetivos"]}
    datas = v["perfil"]["datas"]

    for nome, ids in (("destinos", [x["id"] for x in v["destinos"]]), ("pontos", [x["id"] for x in v["pontos"]])):
        if len(ids) != len(set(ids)):
            erros.append(f"ids repetidos em {nome}")

    # Datas e noites
    chegada, partida = d(datas["chegada"]), d(datas["partida"])
    if (partida - chegada).days != datas["noites"] or datas["dias"] != datas["noites"] + 1:
        erros.append("perfil.datas: dias/noites não batem com chegada e partida")
    if sum(x["noites"] for x in v["destinos"]) != datas["noites"]:
        erros.append("soma das noites dos destinos difere do total da viagem")
    fim_anterior = chegada
    for x in v["destinos"]:
        ini, fim = d(x["periodo"]["inicio"]), d(x["periodo"]["fim"])
        if ini != fim_anterior:
            erros.append(f"destino {x['id']}: começa em {ini}, esperado {fim_anterior}")
        if (fim - ini).days != x["noites"]:
            erros.append(f"destino {x['id']}: período não bate com {x['noites']} noites")
        fim_anterior = fim
        for o in x.get("objetivos", []):
            if o not in objetivos:
                erros.append(f"destino {x['id']}: objetivo desconhecido {o}")
    if fim_anterior != partida:
        erros.append("o último destino não termina na data de partida")

    # Trechos
    for t in trechos.values():
        for lado in ("de", "para"):
            if not t[lado].startswith("aeroporto:") and t[lado] not in destinos:
                erros.append(f"trecho {t['id']}: {lado} desconhecido {t[lado]}")
        aeros = v["trajeto"].get("aeroportos")
        for lado in ("de", "para"):
            if aeros is not None and t[lado].startswith("aeroporto:") and t[lado][10:] not in aeros:
                erros.append(f"trecho {t['id']}: aeroporto {t[lado][10:]} sem entrada em trajeto.aeroportos")
        if sum(o["recomendada"] for o in t["opcoes"]) != 1:
            erros.append(f"trecho {t['id']}: deve ter exatamente uma opção recomendada")

    # Pontos
    for p in pontos.values():
        if p["destino"] not in destinos:
            erros.append(f"ponto {p['id']}: destino desconhecido {p['destino']}")
        for o in p.get("objetivos", []):
            if o not in objetivos:
                erros.append(f"ponto {p['id']}: objetivo desconhecido {o}")

    # Dias
    dias = v["dias"]
    if len(dias) != datas["dias"]:
        erros.append(f"{len(dias)} dias no roteiro, esperado {datas['dias']}")
    longas_seguidas = 0
    for i, dia in enumerate(dias):
        esperado = chegada + timedelta(days=i)
        if d(dia["data"]) != esperado or dia["numero"] != i + 1:
            erros.append(f"dia {dia['numero']}: data/número fora de sequência (esperado {esperado})")
        dest = destinos.get(dia["destino"])
        if not dest:
            erros.append(f"dia {dia['numero']}: destino desconhecido {dia['destino']}")
        elif not d(dest["periodo"]["inicio"]) <= d(dia["data"]) <= d(dest["periodo"]["fim"]):
            erros.append(f"dia {dia['numero']}: fora do período de {dia['destino']}")
        if "trecho" in dia and dia["trecho"] not in trechos:
            erros.append(f"dia {dia['numero']}: trecho desconhecido {dia['trecho']}")
        horas = [a["hora"] for a in dia["atividades"]]
        if horas != sorted(horas):
            erros.append(f"dia {dia['numero']}: atividades fora de ordem")
        for a in dia["atividades"]:
            if "ponto" in a and a["ponto"] not in pontos:
                erros.append(f"dia {dia['numero']}: ponto desconhecido {a['ponto']}")
        # Regras de ritmo
        if i > 0 and dias[i - 1]["noite_longa"] and dia["inicio"] < INICIO_APOS_NOITE_LONGA:
            erros.append(f"dia {dia['numero']}: começa {dia['inicio']} depois de noite longa (mínimo {INICIO_APOS_NOITE_LONGA})")
        longas_seguidas = longas_seguidas + 1 if dia["noite_longa"] else 0
        if longas_seguidas > 2:
            erros.append(f"dia {dia['numero']}: mais de duas noites longas seguidas")
        if dia["noite_longa"] and i + 1 < len(dias) and dias[i + 1].get("trecho"):
            erros.append(f"dia {dia['numero']}: noite longa na véspera de deslocamento")

    # Hospedagem, custos, sessões
    for hsp in v["hospedagens"]:
        if hsp["destino"] not in destinos:
            erros.append(f"hospedagem: destino desconhecido {hsp['destino']}")
        elif hsp["noites"] != destinos[hsp["destino"]]["noites"]:
            erros.append(f"hospedagem {hsp['destino']}: noites diferentes do destino")
    c = v["custos"]
    if sum(i["min"] for i in c["itens"]) != c["total"]["min"] or sum(i["max"] for i in c["itens"]) != c["total"]["max"]:
        erros.append("custos: total não é a soma dos itens")
    for i in c["itens"]:
        if i["min"] > i["max"]:
            erros.append(f"custos: min > max em '{i['descricao']}'")
    for s in v["sessoes"]:
        if s["tipo"] == "destino" and s.get("ref") not in destinos:
            erros.append(f"sessão {s['id']}: ref de destino inválida")
    return erros


def cidade(d):
    """Nome da cidade sem a parte entre parênteses: 'Tóquio (parte 2)' e 'Tóquio (parte 1)' são a mesma."""
    return re.sub(r"\s*\(.*\)\s*$", "", d["nome"]).strip().lower()


def regras_cenas(v, pasta=None):
    """Cenas: ponto conhecido, arquivos presentes e uma cena só por cidade."""
    erros, por_cidade = [], {}
    pontos = {x["id"] for x in v["pontos"]}
    for x in v["destinos"]:
        c = x.get("cena")
        if not c:
            continue
        if c.get("ponto") and c["ponto"] not in pontos:
            erros.append(f"cena de {x['id']}: ponto desconhecido {c['ponto']}")
        if pasta is not None:
            for k in ("arquivo", "imagem"):
                if c.get(k) and not (Path(pasta) / c[k]).is_file():
                    erros.append(f"cena de {x['id']}: arquivo não encontrado {c[k]}")
        outro = por_cidade.setdefault(cidade(x), c["arquivo"])
        if outro != c["arquivo"]:
            erros.append(f"cena de {x['id']}: a mesma cidade usa outra cena ({outro})")
    return erros


def main(caminhos):
    validador = Draft202012Validator(SCHEMA, format_checker=Draft202012Validator.FORMAT_CHECKER)
    falhou = False
    for caminho in caminhos:
        v = json.loads(Path(caminho).read_text(encoding="utf-8"))
        erros = [f"schema: /{'/'.join(map(str, e.absolute_path))}: {e.message}" for e in validador.iter_errors(v)]
        if not erros:
            erros = regras(v) + regras_tema(v) + regras_cenas(v, Path(caminho).parent)
        if erros:
            falhou = True
            print(f"✗ {caminho}")
            for e in erros:
                print(f"  - {e}")
        else:
            print(f"✓ {caminho}: {len(v['destinos'])} destinos, {len(v['pontos'])} pontos, {len(v['dias'])} dias")
    return 1 if falhou else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:] or [str(RAIZ / "exemplos" / "japao-2027.json")]))
