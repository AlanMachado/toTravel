#!/usr/bin/env python3
"""Gera app/dist/index.html embutindo um documento de viagem e o contorno do mapa.

Uso: python3 app/build.py [exemplos/japao-2027.json]
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def inline(obj):
    # Evita que o JSON feche a tag <script> por engano.
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def main(caminho):
    viagem = json.loads(Path(caminho).read_text(encoding="utf-8"))
    geo = json.loads((RAIZ / "app" / "geo-japao-centro.json").read_text(encoding="utf-8"))
    html = (RAIZ / "app" / "index.template.html").read_text(encoding="utf-8")
    schema = json.loads((RAIZ / "schema" / "viagem.schema.json").read_text(encoding="utf-8"))
    js = lambda n: (RAIZ / "app" / n).read_text(encoding="utf-8")
    html = (html.replace("__VIAGEM__", inline(viagem)).replace("__SCHEMA__", inline(schema)).replace("__GEO__", inline(geo))
            .replace("__AGENTES_JS__", js("agentes.js")).replace("__APP_JS__", js("app.js")))
    saida = RAIZ / "app" / "dist" / "index.html"
    saida.parent.mkdir(exist_ok=True)
    saida.write_text(html, encoding="utf-8")
    print(f"{saida} ({len(html) // 1024} KB)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else RAIZ / "exemplos" / "japao-2027.json")
