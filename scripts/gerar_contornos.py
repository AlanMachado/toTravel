#!/usr/bin/env python3
"""Gera app/geo/contorno-{media,detalhe}.json a partir do world-atlas (Natural Earth, domínio público).

Formato próprio, compacto: {"q": Q, "p": [[x0, y0, x1, y1, [anel, ...]], ...]}
- cada polígono tem a caixa (graus) e os anéis;
- cada anel é uma lista plana de inteiros em 1/Q de grau, codificada em delta: [x0, y0, dx1, dy1, ...].
Uso: npm pack world-atlas@2.0.2 && tar xzf world-atlas-2.0.2.tgz
     python3 scripts/gerar_contornos.py package/countries-50m.json app/geo/contorno-media.json 200
     python3 scripts/gerar_contornos.py package/countries-10m.json app/geo/contorno-detalhe.json 500
"""
import json
import sys


def main(entrada, saida, q):
    t = json.load(open(entrada))
    sx, sy = t["transform"]["scale"]
    tx, ty = t["transform"]["translate"]
    arcs = []
    for a in t["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in a:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def arc(i):
        return arcs[i] if i >= 0 else arcs[~i][::-1]

    polys = []
    for g in t["objects"]["countries"]["geometries"]:
        P = [g["arcs"]] if g["type"] == "Polygon" else g["arcs"] if g["type"] == "MultiPolygon" else []
        for poly in P:
            aneis = []
            for r in poly:
                pts = []
                for i in r:
                    a = arc(i)
                    pts.extend(a[1:] if pts else a)
                inteiros, ultimo = [], None
                for lng, lat in pts:
                    p = (round(lng * q), round(lat * q))
                    if p != ultimo:
                        inteiros.append(p)
                        ultimo = p
                if len(inteiros) < 4:
                    continue
                plano = [inteiros[0][0], inteiros[0][1]]
                for (a0, b0), (a1, b1) in zip(inteiros, inteiros[1:]):
                    plano += [a1 - a0, b1 - b0]
                aneis.append(plano)
            if not aneis:
                continue
            ext_pts = []
            for i in poly[0]:
                ext_pts.extend(arc(i))
            bx = [p[0] for p in ext_pts]
            by = [p[1] for p in ext_pts]
            polys.append([round(min(bx), 3), round(min(by), 3), round(max(bx), 3), round(max(by), 3), aneis])
    json.dump({"q": q, "fonte": "Natural Earth via world-atlas 2.0.2", "p": polys}, open(saida, "w"), separators=(",", ":"))
    print(saida, len(polys), "polígonos")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]))
