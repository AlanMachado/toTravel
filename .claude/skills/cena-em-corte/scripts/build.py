#!/usr/bin/env python3
"""Junta casca + motor + cena num único index.html. Uso: build.py PASTA_DA_CENA [saida.html]"""
import sys,json,html,re,shutil,subprocess,tempfile,pathlib
A=pathlib.Path(__file__).resolve().parent.parent/'assets'
d=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else d/'index.html'
m=json.loads((d/'cena.json').read_text('utf-8'));scene=(d/'cena.js').read_text('utf-8');eng=(A/'engine.js').read_text('utf-8')
miss=[k for k in('title','description','hint') if not m.get(k)]
if miss:sys.exit('cena.json sem: '+', '.join(miss))
if '</script' in scene.lower():sys.exit('cena.js não pode conter </script')
if shutil.which('node'):
    with tempfile.NamedTemporaryFile('w',suffix='.js',encoding='utf-8') as f:
        f.write('{\n'+scene+'\n}');f.flush();r=subprocess.run(['node','--check',f.name],capture_output=True,text=True)
    if r.returncode:
        n=re.search(r':(\d+)\n',r.stderr);e=[l for l in r.stderr.splitlines() if 'Error' in l][:1]
        sys.exit(f'Erro de sintaxe em cena.js, linha {int(n[1])-1 if n else "?"}: {e}')
e=lambda s:html.escape(str(s),quote=True);css=lambda s:re.sub(r'[<>{}]','',s)
v={'lang':e(m.get('lang','pt-BR')),'title':e(m['title']),'description':e(m['description']),'hint':e(m['hint']),
 'canvas_label':e(m.get('canvas_label',m['title']+'. Arraste para mover, use a roda ou a pinça para dar zoom. Setas movem, mais e menos dão zoom. A lista de lugares explica cada parte.')),
 'fonts':f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{e(m["fonts"])}&amp;display=swap">' if m.get('fonts') else '',
 'accent':css(m.get('accent','#d93a20')),'font':css(m.get('font','system-ui,sans-serif')),'display':css(m.get('display',m.get('font','system-ui,sans-serif'))),
 'meta':json.dumps({k:m[k] for k in('accent','font') if k in m},ensure_ascii=False).replace('<','\\u003c'),'engine':eng,'scene':scene}
t=re.sub(r'\{\{(\w+)\}\}',lambda x:v[x[1]],(A/'shell.html').read_text('utf-8'))
out.write_text(t,'utf-8');print(f'{out} ({len(t)//1024} KB)')
