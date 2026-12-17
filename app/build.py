#!/usr/bin/env python3
"""Gera app/dist/index.html embutindo um documento de viagem e o contorno do mapa.

Uso: python3 app/build.py [exemplos/japao-2027.json]
"""
import json
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def inline(obj):
    # Evita que o JSON feche a tag <script> por engano.
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def main(caminho):
    viagem = json.loads(Path(caminho).read_text(encoding="utf-8"))
    html = (RAIZ / "app" / "index.template.html").read_text(encoding="utf-8")
    schema = json.loads((RAIZ / "schema" / "viagem.schema.json").read_text(encoding="utf-8"))
    js = lambda n: (RAIZ / "app" / n).read_text(encoding="utf-8")
    html = (html.replace("__VIAGEM__", inline(viagem)).replace("__SCHEMA__", inline(schema))
            .replace("__AGENTES_JS__", js("agentes.js")).replace("__APP_JS__", js("app.js")))
    saida = RAIZ / "app" / "dist" / "index.html"
    saida.parent.mkdir(exist_ok=True)
    saida.write_text(html, encoding="utf-8")
    # Contorno do mundo: arquivos servidos ao lado da página (o artifact só lê arquivos próprios).
    (saida.parent / "geo").mkdir(exist_ok=True)
    for f in ("contorno-media.json", "contorno-detalhe.json"):
        shutil.copyfile(RAIZ / "app" / "geo" / f, saida.parent / "geo" / f)
    print(f"{saida} ({len(html) // 1024} KB)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else RAIZ / "exemplos" / "japao-2027.json")
