#!/usr/bin/env python3
"""Gera o app embutindo um documento de viagem.

Uso:
    python3 app/build.py [viagem.json] [--saida PASTA] [--um-arquivo]

Sem --um-arquivo: PASTA/index.html + PASTA/geo/*.json (para publicar como artifact, com os arquivos).
Com --um-arquivo: PASTA/index.html com o contorno do mundo embutido (~4 MB), para abrir direto no navegador.
Nos dois modos, as cenas em corte da viagem (destinos[].cena) são copiadas para PASTA/cenas/.
"""
import argparse
import json
import shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
GEO = {"m": "contorno-media.json", "d": "contorno-detalhe.json"}


def inline(obj):
    # Evita que o JSON feche a tag <script> por engano.
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("viagem", nargs="?", default=str(RAIZ / "exemplos" / "japao-2027.json"))
    ap.add_argument("--saida", default=str(RAIZ / "app" / "dist"))
    ap.add_argument("--um-arquivo", action="store_true")
    a = ap.parse_args()
    viagem = json.loads(Path(a.viagem).read_text(encoding="utf-8"))
    js = lambda n: (RAIZ / "app" / n).read_text(encoding="utf-8")
    html = (RAIZ / "app" / "index.template.html").read_text(encoding="utf-8")
    geo = ""
    if a.um_arquivo:
        geo = "".join(f'<script type="application/json" id="geo-{k}">{(RAIZ / "app" / "geo" / f).read_text(encoding="utf-8")}</script>\n' for k, f in GEO.items())
    html = (html.replace("__VIAGEM__", inline(viagem)).replace("__GEO_INLINE__", geo).replace("__APP_JS__", js("app.js")))
    saida = Path(a.saida)
    saida.mkdir(parents=True, exist_ok=True)
    (saida / "index.html").write_text(html, encoding="utf-8")
    if not a.um_arquivo:
        # Contorno do mundo: arquivos servidos ao lado da página (o artifact só lê arquivos próprios).
        (saida / "geo").mkdir(exist_ok=True)
        for f in GEO.values():
            shutil.copyfile(RAIZ / "app" / "geo" / f, saida / "geo" / f)
    # Cenas em corte: copia a pasta de cada cena (relativa à viagem) para ficar ao lado da página.
    origem = Path(a.viagem).resolve().parent
    cenas = sorted({Path(x["cena"]["arquivo"]).parent for x in viagem["destinos"] if x.get("cena")})
    for c in cenas:
        if (saida / c).resolve() != (origem / c).resolve():
            shutil.copytree(origem / c, saida / c, dirs_exist_ok=True)
    print(f"{saida / 'index.html'} ({len(html) // 1024} KB){'' if a.um_arquivo else ' + geo/'}{f' + {len(cenas)} cena(s)' if cenas else ''}")


if __name__ == "__main__":
    main()
