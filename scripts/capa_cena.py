#!/usr/bin/env python3
"""Tira a captura (capa.jpg) de uma cena em corte, no mesmo enquadramento do topo da página.

Uso:
    python3 scripts/capa_cena.py viagens/<pasta>/cenas/<nome>/index.html --x -116 --h 20 --span 48

Precisa do Playwright para Python (o mesmo que a skill cena-em-corte usa no teste).
"""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cena")
    ap.add_argument("--x", type=float, required=True)
    ap.add_argument("--h", type=float, required=True)
    ap.add_argument("--span", type=float, required=True)
    ap.add_argument("--saida", help="padrão: capa.jpg ao lado da cena")
    a = ap.parse_args()
    cena = Path(a.cena).resolve()
    saida = Path(a.saida) if a.saida else cena.parent / "capa.jpg"
    with sync_playwright() as p:
        b = p.chromium.launch()
        g = b.new_page(viewport={"width": 1280, "height": 540})
        g.goto(f"{cena.as_uri()}#embed&x={a.x:g}&h={a.h:g}&span={a.span:g}")
        g.wait_for_timeout(4500)
        g.screenshot(path=str(saida), type="jpeg", quality=72)
        b.close()
    print(saida)


if __name__ == "__main__":
    main()
