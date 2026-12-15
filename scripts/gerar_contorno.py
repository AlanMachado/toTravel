import json, sys
t = json.load(open(sys.argv[1]))
sx, sy = t['transform']['scale']; tx, ty = t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x*sx+tx, y*sy+ty))
    arcs.append(pts)
def arc(i): return arcs[i] if i >= 0 else arcs[~i][::-1]
g = [x for x in t['objects']['countries']['geometries'] if x.get('id') == '392'][0]
polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
W, E, S, N = 136.9, 141.3, 34.4, 37.9
import math
K = 100; C = math.cos(math.radians(36.2))
def P(lng, lat): return ((lng-W)*K*C, (N-lat)*K)
out = []
for poly in polys:
    ring = []
    for i in poly[0]: ring += arc(i)
    xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
    if max(xs) < W-1 or min(xs) > E+1 or max(ys) < S-1 or min(ys) > N+1: continue
    if len(ring) < 8: continue
    # clamp to padded bbox then simplify by distance
    pts = []; last = None
    for lng, lat in ring:
        lng = min(max(lng, W-0.3), E+0.3); lat = min(max(lat, S-0.3), N+0.3)
        x, y = P(lng, lat)
        if last is None or abs(x-last[0]) + abs(y-last[1]) > 0.9:
            pts.append((x, y)); last = (x, y)
    if len(pts) > 3:
        out.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z')
w, h = P(E, S)
print(json.dumps({"vb": [0, 0, round(w,1), round(h,1)], "W": W, "N": N, "K": K, "C": C, "d": ''.join(out)}))
