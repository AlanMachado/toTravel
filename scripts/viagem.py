#!/usr/bin/env python3
"""Ferramenta dos agentes do toTravel: valida cada parte e monta a viagem.

Cada agente grava a sua parte em viagens/<pasta>/partes/ e confere com:
    python3 scripts/viagem.py secao <tipo> viagens/<pasta> [--destino <id>]
tipos: plano | tema | rota | pontos | roteiro | hospedagens | custos | cenas

Antes de escrever, o agente vê o que precisa saber (resumo da viagem e schema da sua parte) com:
    python3 scripts/viagem.py contexto <tipo> viagens/<pasta> [--destino <id>]

O orquestrador junta tudo e valida a viagem inteira com:
    python3 scripts/viagem.py montar viagens/<pasta>

Arquivos em partes/:
    plano.json             {"meta":{titulo,subtitulo}, "perfil":{...}, "destinos":[...]}   (orquestrador)
    rota.json              o objeto "trajeto"                                              (agente rota)
    pontos-<destino>.json  {"pontos":[...]}                                                (agente lugares)
    roteiro-<destino>.json {"base":{...}, "dias":[...]}                                     (agente roteiro)
    hospedagens.json       {"hospedagens":[...]}                                            (agente hospedagem)
    tema.json              {"tema":{...}, "destinos":{"<id>":{cor, cor_origem, padrao}}}   (agente tema)
    custos.json            o objeto "custos" (o total é calculado aqui)                    (agente custos)
    cena-<destino>.json    opcional: {titulo, ponto, arquivo, imagem, enquadramento, fontes}, um por cidade, com a
                           página em viagens/<pasta>/cenas/<nome>/ (agente cenas, só depois da viagem aprovada)
    pedido.txt             o pedido original do viajante                                   (orquestrador)
    geracao.json           opcional: lista de {agente, fase, secoes, status, observacao}   (orquestrador)
Campos derivados (cores, noites, número dos dias, trechos dos dias, sessões, total de custos) são
preenchidos por este script: os agentes não precisam calculá-los.
"""
import argparse
import copy
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from jsonschema import Draft202012Validator

sys.path.insert(0, str(Path(__file__).resolve().parent))
import validar  # noqa: E402

SCHEMA = validar.SCHEMA
PALETA = ["#E4572E", "#7A5195", "#2E86AB", "#3BB273", "#F18F01", "#C2185B", "#00897B", "#6D4C41", "#3949AB", "#7CB342"]
INICIO_MIN = "11:00"


def d(s):
    return date.fromisoformat(s)


def ler(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def schema_de(sub):
    return {"$schema": SCHEMA["$schema"], **sub, "$defs": SCHEMA["$defs"]}


def erros_schema(sub, valor, prefixo):
    v = Draft202012Validator(schema_de(sub), format_checker=Draft202012Validator.FORMAT_CHECKER)
    return [f"{prefixo}/{'/'.join(map(str, e.absolute_path))}: {e.message}" for e in v.iter_errors(valor)]


def longe(a, b, m):
    return abs(a["lat"] - b["lat"]) > m or abs(a["lng"] - b["lng"]) > m


# ---------- derivados ----------
def completar_plano(p):
    p = copy.deepcopy(p)
    dt = p["perfil"]["datas"]
    noites = (d(dt["partida"]) - d(dt["chegada"])).days
    dt["noites"], dt["dias"] = noites, noites + 1
    for i, x in enumerate(p["destinos"]):
        x["noites"] = (d(x["periodo"]["fim"]) - d(x["periodo"]["inicio"])).days
        x.setdefault("cor", PALETA[i % len(PALETA)])
        x["base"].setdefault("status", "proposta")
    return p


def dias_do(plano, k):
    x = plano["destinos"][k]
    ultimo = k == len(plano["destinos"]) - 1
    n = (d(x["periodo"]["fim"]) - d(x["periodo"]["inicio"])).days + (1 if ultimo else 0)
    return [(d(x["periodo"]["inicio"]) + timedelta(days=i)).isoformat() for i in range(n)]


def trecho_do_dia(trajeto, data, dest):
    for t in (trajeto or {}).get("trechos", []):
        if t["data"] == data and dest in (t["para"], t["de"]):
            return t
    return None


# ---------- validação por parte ----------
def v_plano(pasta, _):
    p = ler(pasta / "partes" / "plano.json")
    erros = []
    for k in ("meta", "perfil", "destinos"):
        if k not in p:
            erros.append(f"falta '{k}'")
    if erros:
        return erros
    p = completar_plano(p)
    erros += erros_schema(SCHEMA["properties"]["perfil"], p["perfil"], "perfil")
    erros += erros_schema(SCHEMA["properties"]["destinos"], p["destinos"], "destinos")
    if erros:
        return erros
    dt = p["perfil"]["datas"]
    if dt["noites"] < 1:
        erros.append("a partida deve ser depois da chegada")
    fim, ids = dt["chegada"], set()
    for x in p["destinos"]:
        if x["id"] in ids:
            erros.append(f"id de destino repetido: {x['id']}")
        ids.add(x["id"])
        if x["periodo"]["inicio"] != fim:
            erros.append(f"destino {x['id']} começa em {x['periodo']['inicio']}, deveria começar em {fim}")
        fim = x["periodo"]["fim"]
        if longe(x["base"]["coordenadas"], x["coordenadas"], 1):
            erros.append(f"destino {x['id']}: base longe demais do destino")
    if fim != dt["partida"]:
        erros.append(f"o último destino termina em {fim}, mas a partida é {dt['partida']}")
    for x in p["destinos"]:
        if not x.get("nome_local") or not x["base"].get("nome_local"):
            erros.append(f"destino {x['id']}: informe 'nome_local' do destino e da base, na língua local")
    objs = {o["id"] for o in p["perfil"]["objetivos"]}
    for x in p["destinos"]:
        for o in x.get("objetivos", []):
            if o not in objs:
                erros.append(f"destino {x['id']}: objetivo desconhecido {o}")
    return erros


def v_rota(pasta, _):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    tr = ler(pasta / "partes" / "rota.json")
    erros = erros_schema(SCHEMA["properties"]["trajeto"], tr, "trajeto")
    if erros:
        return erros
    ids = [x["id"] for x in plano["destinos"]]
    aeros = tr.get("aeroportos", {})
    for t in tr["trechos"]:
        for lado in ("de", "para"):
            v = t[lado]
            if v.startswith("aeroporto:"):
                if v[10:] not in aeros:
                    erros.append(f"trecho {t['id']}: inclua {v[10:]} em 'aeroportos' com nome e coordenadas")
            elif v not in ids:
                erros.append(f"trecho {t['id']}: '{lado}' desconhecido ({v}); use ids de destino ou aeroporto:IATA")
        if sum(o["recomendada"] for o in t["opcoes"]) != 1:
            erros.append(f"trecho {t['id']}: marque exatamente uma opção recomendada")
    for a, b in zip(plano["destinos"], plano["destinos"][1:]):
        if a["base"]["nome"] != b["base"]["nome"] and not any(t["de"] == a["id"] and t["para"] == b["id"] for t in tr["trechos"]):
            erros.append(f"falta o trecho de {a['id']} para {b['id']} em {b['periodo']['inicio']}")
    if len({t["id"] for t in tr["trechos"]}) != len(tr["trechos"]):
        erros.append("ids de trecho repetidos")
    return erros


def destino_k(plano, dest):
    for k, x in enumerate(plano["destinos"]):
        if x["id"] == dest:
            return k
    raise SystemExit(f"destino desconhecido: {dest}")


def v_pontos(pasta, dest):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    x = plano["destinos"][destino_k(plano, dest)]
    L = ler(pasta / "partes" / f"pontos-{dest}.json").get("pontos", [])
    for p in L:
        p.setdefault("destino", dest)
    erros = erros_schema(SCHEMA["properties"]["pontos"], L, "pontos")
    if erros:
        return erros
    if len(L) < 5:
        erros.append(f"só {len(L)} lugares; traga de 10 a 18")
    objs = {o["id"] for o in plano["perfil"]["objetivos"]}
    outros = set()
    for f in (pasta / "partes").glob("pontos-*.json"):
        if f.name != f"pontos-{dest}.json":
            outros |= {p["id"] for p in ler(f).get("pontos", [])}
    vistos = set()
    for p in L:
        if p["destino"] != dest:
            erros.append(f"lugar {p['id']}: destino deve ser {dest}")
        for c in ("nome_local", "endereco_local"):
            if not p.get(c, "").strip():
                erros.append(f"lugar {p['id']}: falta '{c}' (na língua e escrita locais, para o Google Maps)")
        if p["id"] in vistos or p["id"] in outros:
            erros.append(f"id de lugar repetido: {p['id']} (use um prefixo do destino)")
        vistos.add(p["id"])
        if longe(p["coordenadas"], x["base"]["coordenadas"], 1.2):
            erros.append(f"lugar {p['id']}: coordenadas longe de {x['nome']}")
        for o in p.get("objetivos", []):
            if o not in objs:
                erros.append(f"lugar {p['id']}: objetivo desconhecido {o}")
    return erros


def v_roteiro(pasta, dest):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    k = destino_k(plano, dest)
    x = plano["destinos"][k]
    r = ler(pasta / "partes" / f"roteiro-{dest}.json")
    erros = []
    b = r.get("base")
    if not b or "nome" not in b or "coordenadas" not in b:
        erros.append("falta 'base' com nome e coordenadas")
    elif longe(b["coordenadas"], x["coordenadas"], 1):
        erros.append("coordenadas da base longe do destino")
    datas = dias_do(plano, k)
    dias = r.get("dias", [])
    if [y.get("data") for y in dias] != datas:
        erros.append(f"os dias devem ser exatamente {', '.join(datas)}, em ordem")
        return erros
    item = copy.deepcopy(SCHEMA["properties"]["dias"]["items"])
    item["required"] = [c for c in item["required"] if c not in ("numero", "destino")]
    erros += erros_schema({"type": "array", "items": item}, dias, "dias")
    if erros:
        return erros
    pf = pasta / "partes" / f"pontos-{dest}.json"
    pts = {p["id"] for p in ler(pf).get("pontos", [])} if pf.exists() else set()
    partida = plano["perfil"]["datas"]["partida"]
    seguidas = 0
    for i, y in enumerate(dias):
        horas = [a["hora"] for a in y["atividades"]]
        if horas != sorted(horas):
            erros.append(f"{y['data']}: atividades fora de ordem")
        for a in y["atividades"]:
            if "ponto" in a and a["ponto"] not in pts:
                erros.append(f"{y['data']}: ponto desconhecido {a['ponto']} (use ids de pontos-{dest}.json)")
        if i > 0 and dias[i - 1]["noite_longa"] and y["inicio"] < INICIO_MIN:
            erros.append(f"{y['data']}: começa {y['inicio']} depois de noite longa (mínimo {INICIO_MIN})")
        seguidas = seguidas + 1 if y["noite_longa"] else 0
        if seguidas > 2:
            erros.append(f"{y['data']}: mais de duas noites longas seguidas")
        amanha = (d(y["data"]) + timedelta(days=1)).isoformat()
        if y["noite_longa"] and (i == len(dias) - 1 or amanha == partida or y["data"] == partida):
            erros.append(f"{y['data']}: noite longa na véspera de deslocamento ou na partida")
    return erros


def v_hospedagens(pasta, _):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    L = ler(pasta / "partes" / "hospedagens.json").get("hospedagens", [])
    por = {x["id"]: x for x in plano["destinos"]}
    for h in L:
        x = por.get(h.get("destino"))
        if x:
            h.update(check_in=x["periodo"]["inicio"], check_out=x["periodo"]["fim"], noites=x["noites"])
    erros = erros_schema(SCHEMA["properties"]["hospedagens"], L, "hospedagens")
    if erros:
        return erros
    for x in plano["destinos"]:
        hs = [h for h in L if h["destino"] == x["id"]]
        if len(hs) != 1:
            erros.append(f"destino {x['id']}: deve ter exatamente uma entrada (tem {len(hs)})")
        elif not any(o["recomendada"] for o in hs[0]["opcoes"]):
            erros.append(f"destino {x['id']}: marque ao menos uma opção recomendada (mais de uma só se a estadia for dividida)")
    for h in L:
        if h["destino"] not in por:
            erros.append(f"destino desconhecido: {h['destino']}")
    return erros


def completar_custos(c):
    c = copy.deepcopy(c)
    t = c.setdefault("total", {})
    t["min"] = sum(i["min"] for i in c.get("itens", []))
    t["max"] = sum(i["max"] for i in c.get("itens", []))
    t.setdefault("escopo", "Sem voos internacionais e compras.")
    c.setdefault("observacoes", [])
    return c


def v_custos(pasta, _):
    c = completar_custos(ler(pasta / "partes" / "custos.json"))
    erros = erros_schema(SCHEMA["properties"]["custos"], c, "custos")
    for i in c.get("itens", []):
        if i["min"] > i["max"]:
            erros.append(f"min > max em '{i['descricao']}'")
    if len(c.get("itens", [])) < 3:
        erros.append("traga pelo menos 3 itens")
    return erros


def aplicar_tema(plano, t):
    """Copia cor, origem da cor e padrão de cada destino do arquivo de tema para o plano."""
    for x in plano["destinos"]:
        y = t.get("destinos", {}).get(x["id"], {})
        for k in ("cor", "cor_origem", "padrao"):
            if k in y:
                x[k] = y[k]
    return plano


def v_tema(pasta, _):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    t = ler(pasta / "partes" / "tema.json")
    if "tema" not in t:
        return ["falta 'tema'"]
    erros = erros_schema(SCHEMA["properties"]["tema"], t["tema"], "tema")
    ids = {x["id"] for x in plano["destinos"]}
    faltam = ids - set(t.get("destinos", {}))
    if faltam:
        erros.append(f"faltam cores para os destinos: {', '.join(sorted(faltam))}")
    for k in set(t.get("destinos", {})) - ids:
        erros.append(f"destino desconhecido em 'destinos': {k}")
    dprops = SCHEMA["properties"]["destinos"]["items"]["properties"]
    sub = {"type": "object", "required": ["cor", "cor_origem"], "additionalProperties": False,
           "properties": {k: dprops[k] for k in ("cor", "cor_origem", "padrao")}}
    for k, y in t.get("destinos", {}).items():
        erros += erros_schema(sub, y, f"destinos/{k}")
    if erros:
        return erros
    return validar.regras_tema({"tema": t["tema"], "destinos": aplicar_tema(plano, t)["destinos"]})


def cidades(plano):
    """Agrupa os destinos por cidade: a mesma cidade em duas partes da viagem ganha uma cena só."""
    g = {}
    for x in plano["destinos"]:
        g.setdefault(validar.cidade(x), []).append(x)
    return list(g.values())


def ler_cenas(P):
    return {f.stem[5:]: ler(f) for f in sorted(P.glob("cena-*.json"))}


def aplicar_cenas(plano, cs):
    """Copia a cena de cada destino para o plano. Uma cena dada a um destino vale para a cidade inteira."""
    for grupo in cidades(plano):
        cena = next((cs[x["id"]] for x in grupo if x["id"] in cs), None)
        if cena:
            for x in grupo:
                x["cena"] = cena
    return plano


def v_cenas(pasta, dest):
    plano = completar_plano(ler(pasta / "partes" / "plano.json"))
    cs = ler_cenas(pasta / "partes")
    if dest:
        if dest not in cs:
            return [f"falta partes/cena-{dest}.json"]
        cs = {dest: cs[dest]}
    ids = {x["id"] for x in plano["destinos"]}
    sub = SCHEMA["properties"]["destinos"]["items"]["properties"]["cena"]
    erros = [f"destino desconhecido: cena-{k}.json" for k in set(cs) - ids]
    for k, y in cs.items():
        erros += erros_schema(sub, y, f"cena-{k}")
    for grupo in cidades(plano):
        dadas = [x["id"] for x in grupo if x["id"] in cs]
        if len(dadas) > 1:
            erros.append(f"{grupo[0]['nome'].split(' (')[0]}: a mesma cidade tem {len(dadas)} cenas ({', '.join(dadas)}); deixe só uma")
    if erros:
        return erros
    pts = []
    for x in plano["destinos"]:
        pts += [{"id": p["id"]} for p in (ler_opc(pasta / "partes" / f"pontos-{x['id']}.json") or {}).get("pontos", [])]
    return validar.regras_cenas({"destinos": aplicar_cenas(plano, cs)["destinos"], "pontos": pts}, pasta)


VALIDADORES = {"plano": v_plano, "rota": v_rota, "pontos": v_pontos, "roteiro": v_roteiro, "hospedagens": v_hospedagens, "custos": v_custos, "tema": v_tema, "cenas": v_cenas}


# ---------- montagem ----------
def montar(pasta):
    P = pasta / "partes"
    plano = completar_plano(ler(P / "plano.json"))
    tema = ler(P / "tema.json") if (P / "tema.json").exists() else None
    if tema:
        aplicar_tema(plano, tema)
    aplicar_cenas(plano, ler_cenas(P))
    trajeto = ler(P / "rota.json") if (P / "rota.json").exists() else {"resumo": "", "trechos": []}
    pontos, dias = [], []
    for k, x in enumerate(plano["destinos"]):
        fp = P / f"pontos-{x['id']}.json"
        for p in (ler(fp).get("pontos", []) if fp.exists() else []):
            p["destino"] = x["id"]
            pontos.append(p)
        fr = P / f"roteiro-{x['id']}.json"
        if fr.exists():
            r = ler(fr)
            b = r.get("base")
            if b and "nome" in b and "coordenadas" in b:
                status = "confirmada" if b["nome"] == x["base"]["nome"] else "ajustada"
                x["base"] = {**x["base"], **b, "status": b.get("status") if b.get("status") in ("confirmada", "ajustada") else status}
            ds = r["dias"]
        else:
            ds = [{"data": s, "titulo": "Dia livre", "intensidade": "leve", "inicio": "10:00", "noite_longa": False,
                   "atividades": [{"hora": "10:00", "titulo": "Dia livre (roteiro não gerado)"}]} for s in dias_do(plano, k)]
        for y in ds:
            y["destino"] = x["id"]
            t = trecho_do_dia(trajeto, y["data"], x["id"])
            if t:
                y["trecho"] = t["id"]
            else:
                y.pop("trecho", None)
            dias.append(y)
    chegada = d(plano["perfil"]["datas"]["chegada"])
    dias.sort(key=lambda y: y["data"])
    for y in dias:
        y["numero"] = (d(y["data"]) - chegada).days + 1
    ordem = ["data", "numero", "destino", "titulo", "resumo", "intensidade", "inicio", "noite_longa", "trecho", "atividades", "ritmo"]
    dias = [{c: y[c] for c in ordem if c in y} for y in dias]
    hosp = ler(P / "hospedagens.json").get("hospedagens", []) if (P / "hospedagens.json").exists() else []
    por = {x["id"]: x for x in plano["destinos"]}
    for h in hosp:
        x = por[h["destino"]]
        h.update(check_in=x["periodo"]["inicio"], check_out=x["periodo"]["fim"], noites=x["noites"])
    custos = completar_custos(ler(P / "custos.json")) if (P / "custos.json").exists() else \
        {"moeda": "USD", "itens": [], "total": {"min": 0, "max": 0, "escopo": "Não estimado."}, "observacoes": ["Custos não gerados."]}
    fmt = lambda s: f"{d(s).day} {['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][d(s).month - 1]}"
    sessoes = [{"id": "visao-geral", "titulo": "Por que este roteiro", "subtitulo": "Objetivos, ritmo e premissas", "tipo": "visao_geral"},
               {"id": "rota", "titulo": "O caminho", "subtitulo": f"{len(plano['destinos'])} bases", "tipo": "rota"}] + \
              [{"id": f"s-{x['id']}", "titulo": x["nome"], "subtitulo": f"{fmt(x['periodo']['inicio'])} a {fmt(x['periodo']['fim'])} · {x['base']['nome']}", "tipo": "destino", "ref": x["id"]} for x in plano["destinos"]] + \
              [{"id": "calendario", "titulo": "Dia a dia", "subtitulo": f"{plano['perfil']['datas']['dias']} dias e o ritmo das noites", "tipo": "calendario"},
               {"id": "hospedagem", "titulo": "Onde ficar", "tipo": "hospedagem"},
               {"id": "custos", "titulo": "Quanto custa", "subtitulo": "Estimativa em faixas", "tipo": "custos"}]
    geracao = ler(P / "geracao.json") if (P / "geracao.json").exists() else [
        {"agente": "orquestrador", "fase": 0, "secoes": ["perfil", "destinos"], "status": "ok"},
        *([{"agente": "rota", "fase": 1, "secoes": ["trajeto"], "status": "ok"}] if (P / "rota.json").exists() else []),
        *[{"agente": "pontos", "fase": 1, "secoes": [f"pontos:{x['id']}"], "status": "ok"} for x in plano["destinos"] if (P / f"pontos-{x['id']}.json").exists()],
        *[{"agente": "roteiro", "fase": 2, "secoes": [f"dias:{x['id']}"], "status": "ok" if (P / f"roteiro-{x['id']}.json").exists() else "erro"} for x in plano["destinos"]],
        {"agente": "hospedagem", "fase": 3, "secoes": ["hospedagens"], "status": "ok" if hosp else "erro"},
        {"agente": "custos", "fase": 3, "secoes": ["custos"], "status": "ok" if (P / "custos.json").exists() else "erro"},
        {"agente": "orquestrador", "fase": 3, "secoes": ["sessoes"], "status": "ok", "observacao": "Montagem final no Claude Code."}]
    pedido = (P / "pedido.txt").read_text(encoding="utf-8").strip() if (P / "pedido.txt").exists() else ""
    viagem = {
        "meta": {"id": "v-" + pasta.name.lower().replace("_", "-")[:40], "titulo": plano["meta"]["titulo"][:60], "subtitulo": plano["meta"].get("subtitulo", ""),
                 "versao_schema": "0.1.0", "idioma": "pt-BR", "prompt_original": pedido,
                 "gerado_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "geracao": geracao},
        "perfil": plano["perfil"], "destinos": plano["destinos"], "trajeto": trajeto, "pontos": pontos, "dias": dias,
        "hospedagens": hosp, "custos": custos, **({"tema": tema["tema"]} if tema else {}), "sessoes": sessoes}
    saida = pasta / "viagem.json"
    saida.write_text(json.dumps(viagem, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return saida


# ---------- contexto para cada agente ----------
SECAO_SCHEMA = {"cenas": None, "tema": None, "plano": None, "rota": "trajeto", "pontos": "pontos", "roteiro": "dias", "hospedagens": "hospedagens", "custos": "custos"}


FORMATO = {"cenas": "partes/cena-<destino>.json = o objeto cena, um arquivo por cidade (use o primeiro destino da cidade)",
           "tema": 'partes/tema.json = {"tema":{...},"destinos":{"<id>":{"cor","cor_origem","padrao"}}}',
           "plano": 'partes/plano.json = {"meta":{"titulo","subtitulo"},"perfil":{...},"destinos":[...]}',
           "rota": "partes/rota.json = o objeto trajeto",
           "pontos": 'partes/pontos-<destino>.json = {"pontos":[...]}',
           "roteiro": 'partes/roteiro-<destino>.json = {"base":{...},"dias":[...]}',
           "hospedagens": 'partes/hospedagens.json = {"hospedagens":[{"destino","opcoes":[...]}]}',
           "custos": "partes/custos.json = o objeto custos"}
OMITIR = {"cenas": ["imagem", "enquadramento", "ponto", "fontes"], "tema": [],
          "plano": ["perfil.datas.dias", "perfil.datas.noites", "destinos[].noites", "destinos[].cor", "destinos[].base.status"],
          "rota": [], "pontos": ["pontos[].destino"],
          "roteiro": ["dias[].numero", "dias[].destino", "dias[].trecho", "base.status"],
          "hospedagens": ["hospedagens[].check_in", "hospedagens[].check_out", "hospedagens[].noites"],
          "custos": ["total.min", "total.max"]}


def ler_opc(p):
    return ler(p) if p.exists() else None


def contexto(pasta, tipo, dest):
    """O que cada agente precisa saber, já resumido, e o schema da sua parte."""
    P = pasta / "partes"
    if tipo == "plano":
        return {"pedido": (P / "pedido.txt").read_text(encoding="utf-8") if (P / "pedido.txt").exists() else "",
                "hoje": date.today().isoformat(),
                "schema": schema_de({"type": "object", "properties": {"perfil": SCHEMA["properties"]["perfil"], "destinos": SCHEMA["properties"]["destinos"]}})}
    plano = completar_plano(ler(P / "plano.json"))
    pf = plano["perfil"]
    resumo = [{"id": x["id"], "nome": x["nome"], "periodo": x["periodo"], "noites": x["noites"], "base": x["base"]["nome"],
               "coordenadas_base": x["base"]["coordenadas"]} for x in plano["destinos"]]
    sub = SECAO_SCHEMA[tipo]
    out = {"datas": pf["datas"], "viajantes": pf["viajantes"], "orcamento": pf.get("orcamento", {}).get("nivel", "não informado")}
    if tipo == "rota":
        out["destinos"] = resumo
    elif tipo == "pontos":
        x = plano["destinos"][destino_k(plano, dest)]
        out |= {"objetivos": pf["objetivos"], "destino": {k: x[k] for k in ("id", "nome", "periodo", "noites", "motivo", "coordenadas")} | {"base": x["base"]}}
    elif tipo == "roteiro":
        k = destino_k(plano, dest)
        x = plano["destinos"][k]
        rota = ler_opc(P / "rota.json") or {}
        pts = (ler_opc(P / f"pontos-{dest}.json") or {}).get("pontos", [])
        datas = dias_do(plano, k)
        rec = lambda t: t and {"id": t["id"], "de": t["de"], "para": t["para"], **next(o for o in t["opcoes"] if o["recomendada"])}
        out |= {"objetivos": pf["objetivos"], "ritmo": pf["ritmo"], "destino": {"id": x["id"], "nome": x["nome"], "base_proposta": x["base"]},
                "dias_a_planejar": datas,
                "deslocamentos": [rec(t) for t in (trecho_do_dia(rota, dt, dest) for dt in datas) if t],
                "depois": "partida (último dia é a ida ao aeroporto)" if k == len(plano["destinos"]) - 1 else f"segue para {plano['destinos'][k + 1]['nome']}",
                "lugares": [{c: p.get(c) for c in ("id", "nome", "categoria", "bairro", "coordenadas", "duracao_min", "horario") if p.get(c) is not None} for p in pts],
                "regras": [f"Depois de um dia com noite_longa, o dia seguinte começa às {INICIO_MIN} ou mais tarde.",
                           "No máximo duas noites longas seguidas.",
                           "Nenhuma noite longa no último dia deste destino nem na véspera da partida."]}
        sub = None
        out["schema"] = schema_de({"type": "object", "properties": {"base": SCHEMA["properties"]["destinos"]["items"]["properties"]["base"],
                                                                    "dias": SCHEMA["properties"]["dias"]}})
    elif tipo == "hospedagens":
        dias = []
        for x in plano["destinos"]:
            r = ler_opc(P / f"roteiro-{x['id']}.json") or {}
            dias += [dict(dd, destino=x["id"]) for dd in r.get("dias", [])]
        out["destinos"] = [{"id": x["id"], "nome": x["nome"], "check_in": x["periodo"]["inicio"], "check_out": x["periodo"]["fim"], "noites": x["noites"],
                            "base": (ler_opc(P / f"roteiro-{x['id']}.json") or {}).get("base", x["base"]),
                            "noites_longas": sum(1 for dd in dias if dd["destino"] == x["id"] and dd.get("noite_longa"))} for x in plano["destinos"]]
    elif tipo == "tema":
        out |= {"destinos": [{"id": x["id"], "nome": x["nome"], "nome_local": x.get("nome_local"), "pais": x.get("pais"), "periodo": x["periodo"],
                              "motivo": x["motivo"], "clima": x.get("clima"), "sazonal": x.get("sazonal", [])} for x in plano["destinos"]],
                "schema_tema": schema_de(SCHEMA["properties"]["tema"]),
                "schema_destino": {k: SCHEMA["properties"]["destinos"]["items"]["properties"][k] for k in ("cor", "cor_origem", "padrao")},
                "regras_de_contraste": ["tinta sobre fundo e cartão: 7 ou mais", "suave, acento e destaque sobre fundo e cartão: 4,5 ou mais",
                                        "texto branco sobre o acento claro e sobre a cor de cada destino: 4,5 ou mais",
                                        "cor do fundo escuro sobre o acento escuro: 4,5 ou mais"]}
    elif tipo == "cenas":
        out["cidades"] = []
        for grupo in cidades(plano):
            pts = []
            for x in grupo:
                pts += (ler_opc(P / f"pontos-{x['id']}.json") or {}).get("pontos", [])
            out["cidades"].append({"cidade": grupo[0]["nome"].split(" (")[0], "destinos": [x["id"] for x in grupo], "pais": grupo[0].get("pais"),
                                   "nome_local": grupo[0].get("nome_local"), "cor": grupo[0].get("cor"),
                                   "lugares": [{c: p.get(c) for c in ("id", "nome", "nome_local", "categoria", "por_que") if p.get(c)} for p in pts]})
        out["schema"] = schema_de(SCHEMA["properties"]["destinos"]["items"]["properties"]["cena"])
        if dest:
            out["cidades"] = [c for c in out["cidades"] if dest in c["destinos"]]
        out["regras"] = ["Uma cena por cidade: grave partes/cena-<primeiro destino da cidade>.json; os outros destinos da mesma cidade a herdam.",
                         "A página fica em cenas/<nome>/index.html dentro da pasta da viagem, feita com a skill cena-em-corte.",
                         "A cena precisa aceitar #embed&x=..&h=..&span=.. (sem interface, câmera parada no ponto) para o topo da página."]
    elif tipo == "custos":
        rota = ler_opc(P / "rota.json") or {"trechos": []}
        h = (ler_opc(P / "hospedagens.json") or {}).get("hospedagens", [])
        out |= {"trechos_recomendados": [{"de": t["de"], "para": t["para"], **{c: o[c] for c in ("servico", "custo")}} for t in rota["trechos"] for o in t["opcoes"] if o["recomendada"]],
                "passes": rota.get("passes", []),
                "hospedagens": [{"destino": x["destino"], "diarias": [o["diaria"] for o in x["opcoes"]]} for x in h]}
    if sub:
        out["schema"] = schema_de(SCHEMA["properties"][sub])
    out["formato_do_arquivo"] = FORMATO[tipo]
    out["pode_omitir"] = OMITIR[tipo]
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("secao")
    s.add_argument("tipo", choices=VALIDADORES)
    s.add_argument("pasta")
    s.add_argument("--destino")
    c = sub.add_parser("contexto", help="mostra o que o agente precisa saber e o schema da parte")
    c.add_argument("tipo", choices=VALIDADORES)
    c.add_argument("pasta")
    c.add_argument("--destino")
    m = sub.add_parser("montar")
    m.add_argument("pasta")
    a = ap.parse_args()
    pasta = Path(a.pasta)
    if a.cmd == "contexto":
        if a.tipo in ("pontos", "roteiro") and not a.destino:
            ap.error("--destino é obrigatório para pontos e roteiro")
        print(json.dumps(contexto(pasta, a.tipo, a.destino), ensure_ascii=False, indent=1))
        return
    if a.cmd == "secao":
        if a.tipo in ("pontos", "roteiro") and not a.destino:
            ap.error("--destino é obrigatório para pontos e roteiro")
        try:
            erros = VALIDADORES[a.tipo](pasta, a.destino)
        except FileNotFoundError as e:
            erros = [f"arquivo não encontrado: {e.filename}"]
        except (json.JSONDecodeError, KeyError, TypeError) as e:
            erros = [f"formato inválido: {e!r}"]
        if erros:
            print(f"✗ {a.tipo}{' ' + a.destino if a.destino else ''}: {len(erros)} problema(s)")
            for e in erros[:30]:
                print("  -", e)
            sys.exit(1)
        print(f"✓ {a.tipo}{' ' + a.destino if a.destino else ''}")
    else:
        saida = montar(pasta)
        sys.exit(validar.main([str(saida)]))


if __name__ == "__main__":
    main()
