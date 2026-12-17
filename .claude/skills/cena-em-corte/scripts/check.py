#!/usr/bin/env python3
"""Abre a cena, procura erros e monta folhas de imagens. Uso: check.py index.html [pasta_de_saida]
Precisa de: pip install playwright pillow && playwright install chromium"""
import sys,pathlib,io
from playwright.sync_api import sync_playwright
from PIL import Image
f=pathlib.Path(sys.argv[1]).resolve();o=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else f.parent/'check');o.mkdir(exist_ok=True,parents=True);bad=[]
def sheet(shots,cols,name):
    I=[Image.open(io.BytesIO(s)).convert('RGB') for s in shots];w,h=I[0].size;S=Image.new('RGB',(w*cols,h*-(-len(I)//cols)),'white')
    for i,x in enumerate(I):S.paste(x,(i%cols*w,i//cols*h))
    S.save(o/name,quality=85);print('imagens:',o/name)
with sync_playwright() as p:
    b=p.chromium.launch()
    for nm,w,h in(('computador',1280,800),('celular',390,800)):
        g=b.new_page(viewport={'width':w,'height':h});g.on('pageerror',lambda e:bad.append(f'{nm}: {e}'));g.goto(f.as_uri(),wait_until='domcontentloaded');g.wait_for_timeout(1200)
        if bad:break
        S=[g.screenshot()];hr=lambda v:g.evaluate('v=>Cena.setHour(v)',v)
        lo,hi=g.evaluate('[+hora.min,+hora.max]');hr(min(hi-.5,20.5));g.wait_for_timeout(300);S.append(g.screenshot());hr(max(lo,11))
        n=g.evaluate('lugar.options.length-1')
        for i in range(n if w>760 else min(2,n)):g.evaluate('i=>Cena.open(i)',i);g.wait_for_timeout(2200);S.append(g.screenshot())
        g.evaluate('Cena.track(Cena.people[0])');g.wait_for_timeout(2500);S.append(g.screenshot());g.evaluate('Cena.showAll()')
        for a in g.evaluate("[...document.querySelectorAll('[id^=act-]')].map(b=>b.id)"):g.evaluate('i=>document.getElementById(i).click()',a);g.wait_for_timeout(2600);S.append(g.screenshot())
        fps=g.evaluate("new Promise(r=>{let c=0,t=performance.now();(function f(){c++;performance.now()-t>1500?r(Math.round(c/1.5)):requestAnimationFrame(f)})()})")
        if g.evaluate('document.documentElement.scrollWidth')>w:bad.append(nm+': a página passa da largura da tela')
        if fps<30:bad.append(f'{nm}: só {fps} quadros por segundo')
        print(nm,fps,'quadros/s');sheet(S,3 if w>760 else 6,nm+'.jpg')
        if w>760:
            a=g.evaluate('Cena.audit()');print('pessoas:',a['pessoas'],'por andar:',a['porAndar']);bad+=a['problemas'][:12]
    b.close()
print('PROBLEMAS:\n- '+'\n- '.join(bad) if bad else 'Sem problemas automáticos. Agora olhe as imagens.');sys.exit(bool(bad))
