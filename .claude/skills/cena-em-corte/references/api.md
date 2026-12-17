# API do motor

`cena.js` roda depois do motor e termina com `Cena.start({...})`. Coordenadas em metros: `x` cresce para a direita, `h` para cima, `h = 0` é a rua.

## cena.json

`title`, `description`, `hint` (obrigatórios), `lang`, `accent` (cor #rrggbb), `fonts` (parâmetros do Google Fonts, como `family=Outfit:wght@600`), `font` (texto), `display` (título), `canvas_label`.

## Cena.start

| Campo | O que é |
|---|---|
| `floors` | `{id:{h,a,b}}`: altura do piso e limites de x. Obrigatório |
| `fit` | `{x,h:[baixo,alto]}`: enquadramento inicial. Cena larga: some `w` e `mode:'width'` |
| `bounds` | `{x:[,],h:[,]}`: até onde a câmera vai |
| `hours`, `startHour`, `sunset` | intervalo do relógio, hora inicial, pôr do sol (padrão 18.2) |
| `plan(a)` | devolve a lista de passos da pessoa. Chamado de novo quando a lista acaba, então comece por `a.fl`, o andar atual |
| `spawn(i)` | `{fl,x,role,...}`: onde nasce; campos extras ficam em `a` |
| `count`, `names`, `warm` | quantidade (até uns 250), `[[nomes],[sobrenomes]]`, segundos simulados antes de abrir (300) |
| `staff` | `{name,role,fl,post:[x1,x2],says:[...],c}` vai e volta no posto. Com `update(a,dt)` você controla `a.x` e `a.h`; `work:1` mexe o braço |
| `carriers` | elevadores, trens, barcos (abaixo) |
| `waits` | `{grupo:{x,min,max}}`: centro e distância da fila |
| `spots` | `{name,sub,text,x,h,span,side}`: lugares. `span` é a altura visível em metros, `side` é `'left'` ou `'right'`. Para alvo móvel, `at:()=>[x,h]` |
| `actions` | `{id,label,run(v),toggle}`: botões |
| `ground,back,front,top` | funções de desenho: terreno; atrás das pessoas; na frente delas; por cima de tudo |
| `inFront(a)` | `true` para quem deve ser desenhado depois de `front` |
| `horizon(c3)` | silhueta distante; `c3(dia,entardecer,noite)` dá a cor |
| `city` | `{scale,clear}` ou `false`; `clear` é a meia largura sem prédios próximos |
| `sky` | `{top:[dia,tarde,noite],low:[...]}` |
| `cloudH`, `cloudScale`, `rulerMax`, `focus`, `seed`, `ui`, `update(dt)` | ajustes. `focus` aproxima o centro da câmera do meio da cena; `ui` troca os textos da interface |

## Passos

- `walk(x,fala)`: anda no mesmo andar.
- `wait(segundos,fala)`: fica parado.
- `stairs(andar1,x1,andar2,x2,fala)`: vai até x1 e sobe ou desce em linha reta. Devolve uma lista: use `...` ou deixe aninhada um nível.
- `path([[x,h],...],andarFinal,fala)`: caminho livre, para escadas em zigue-zague.
- `ride(grupo,andarDestino,fala)`: espera e embarca. A pessoa precisa estar em um andar onde o grupo para.
- `look(andar,n,falas,[x1,x2])`: n pontos aleatórios com pausa.

## Transportes

`{grp,stops:[{fl,x},...],start,speed,dwell,cap,w,t,draw(c),drawFront(c)}`. Vão e voltam entre as paradas. `c.x` e `c.h` são a posição; `w` e `t`, largura e altura.

Para trem que sai de cena, crie andares fora da tela (ver `modelo`). Quem desembarca lá recebe um novo `plan` e volta depois. Fila que não anda pede mais `cap`, outro carro ou menos gente.

## Desenho

`const {g,B,dk,txt}=Cena`. Dentro das funções de desenho:

- `B(x,h,largura,altura,cor)`: retângulo com base em h.
- `C.poly([[x,h],...],cor)`, `C.line(pontos,espessura,cor)`, `C.disc(x,h,raio,cor)`.
- `txt(texto,x,h,tamanho,cor)`: some sozinho quando ficaria ilegível.
- `C.tree(x,altura,cerejeira)`, `C.lamp(x)`, `C.glow(x,h,raio,força)`.
- Cor viva: `dk(cor)` para o que está ao ar livre, `C.inside(cor)` para salas que acendem, `C.glass()` para janelas, `mix(a,b,t)`.
- Estado: `C.night`, `C.dusk`, `C.lit` (0 a 1), `C.time`, `C.hour`, `C.cam.z` (pixels por metro).
- `g` é o contexto 2D, com y para baixo: use `-h`. Cores para `mix` e `dk` precisam ser `#rrggbb`.
- Detalhe caro: desenhe só com `C.cam.z > 5`. Muitas linhas fixas: monte `Path2D` uma vez, fora do laço.
- Sorteios (`R`, `rr`, `pick`) no desenho fazem tudo piscar: sorteie uma vez, fora das funções de desenho.

## Ações prontas

`C.fireworks(n,[xmin,xmax],[hmin,hmax])`, `C.quake(segundos)`, `C.setHour(h)`, `C.showAll()`, `C.flyTo(x,h,span)`, `C.open(i)`, `C.track(pessoa)`.

## Erros comuns

- `x is not defined`: faltou incluir o nome no `const {...}=Cena`.
- Pessoa atravessa a parede: limites `a,b` do andar maiores que o desenho.
- `const` usado antes de declarar: `start` chama `plan` na hora, então declare tudo antes dele.
