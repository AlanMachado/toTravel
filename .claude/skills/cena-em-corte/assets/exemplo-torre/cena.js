// Torre de Tóquio: exemplo completo de cena vertical.
const C=Cena,{g,T,R,rr,pick,cl,lerp,mix,interp,B,dk,txt,walk,wait,ride,path,look,stairs:esc,inX}=C;
// perfil da torre: altura -> meia largura (m)
const OUT=[[0,44],[10,39],[20,34.6],[35,28.5],[60,20.5],[85,14.8],[105,11.8],[125,9.8],[150,8],[190,5.7],[223,4.2],[254,2.6]],INN=[[0,35],[20,27],[35,19],[50,12],[65,5.5],[76,0]];
const wo=h=>interp(OUT,h),wi=h=>interp(INN,h);
const BAND=[60,90,140,170,212,254,400],isW=h=>BAND.findIndex(b=>h<b)%2===1;
const F={g:{h:0,a:-175,b:175},f2:{h:4,a:-24,b:24},f3:{h:8,a:-24,b:24},f4:{h:12,a:-24,b:24},f5:{h:16,a:-24,b:24},rf:{h:20.3,a:-23,b:23},m1:{h:120,a:-13,b:13},m2:{h:125,a:-13,b:13},td:{h:223.5,a:-5.6,b:5.6}};
const UP=['f2','f3','f4','f5','rf'];
// ---------- treliça pré-calculada ----------
const panels=[],lv=[0,7,14,21,28,35];for(let i=0;i<5;i++)for(const s of[-1,1])panels.push({a:lv[i],b:lv[i+1],leg:s});
for(let h=35;h<70;){const n=Math.min(76,h+8);for(const s of[-1,1])panels.push({a:h,b:n,leg:s});h=n}
for(let h=76;h<253.5;){const n=Math.min(254,h+Math.max(4.5,wo(h)*.72));panels.push({a:h,b:n>252?254:n});h=n>252?254:n}
for(const p of panels){const{a,b}=p,ch=new Path2D(),br=new Path2D(),sh=new Path2D();const L=(q,x,h,x2,h2)=>{q.moveTo(x,-h);q.lineTo(x2,-h2)};
 const cell=(x1,x2,y1,y2)=>{L(br,x1,a,y2,b);L(br,x2,a,y1,b);L(br,y1,b,y2,b);const m=(a+b)/2;L(br,(x1+y1)/2,m,(x2+y2)/2,m)};
 if(p.leg){const s=p.leg;L(s<0?ch:sh,s*wo(a),a,s*wo(b),b);L(s<0?sh:ch,s*wi(a),a,s*wi(b),b);cell(s*wo(a),s*wi(a),s*wo(b),s*wi(b))}
 else{const A=wo(a),B=wo(b);L(ch,-A,a,-B,b);L(sh,A,a,B,b);if(A>7){const k=.34;L(br,-A*k,a,-B*k,b);L(br,A*k,a,B*k,b);cell(-A,-A*k,-B,-B*k);cell(A*k,A,B*k,B);L(br,-B*k,b,B*k,b)}else cell(-A,A,-B,B)}
 Object.assign(p,{ch,br,sh,w:isW((a+b)/2),lw:lerp(1.5,.5,cl(a/254))})}

const ST=[];{let h=20.3,s=1;const n=26,dh=(120-20.3)/n;for(let i=0;i<n;i++){h+=dh;ST.push([s>0?8.6:5.2,h]);s=-s}}
const trees=[];for(let i=0;i<46;i++){const s=i%2?1:-1;trees.push([s*rr(52,210),rr(5,11),R()<.35])}trees.sort((a,b)=>b[1]-a[1]);
function ground(){const e=dk('#8a6a50');B(-2000,-400,4000,400,e);B(-2000,-9,4000,5,dk('#7a5b45'));B(-2000,-24,4000,15,dk('#9c7c5e'));B(-2000,-400,4000,376,dk('#6b5140'));B(-2000,-1.4,4000,1.4,dk('#b9b4aa'));
 g.fillStyle=dk('#765842');for(let i=0;i<90;i++){const x=((i*73.7)%400)-200,y=10+(i*31.3)%60;g.beginPath();g.ellipse(x,y,1+(i%4)*.5,.6,0,0,T);g.fill()}
 for(const s of[-1,1]){const x=s*39.5;g.fillStyle=dk('#c9ccca');g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(x+8.5,6);g.lineTo(x-8.5,6);g.fill();for(const k of[-6.3,-2.1,2.1,6.3]){B(x+k-1,-21,2,15,dk('#b4b8b7'));B(x+k-1.5,-22.5,3,1.5,dk('#b4b8b7'))}}
 B(-38,-4.4,76,.35,dk('#54616b'));
 // templo
 const tx=150;B(tx-13,0,26,1.2,dk('#a9aba6'));for(let i=0;i<6;i++)B(tx-11+i*4.2,1.2,1,6,dk('#b23a28'));B(tx-10,2,20,5,dk('#8c2d20'));const roof=(y,w,t)=>{g.fillStyle=dk('#41535c');g.beginPath();g.moveTo(tx-w,-y);g.quadraticCurveTo(tx-w*.6,-y-t*.35,tx-w*.5,-y-t);g.lineTo(tx+w*.5,-y-t);g.quadraticCurveTo(tx+w*.6,-y-t*.35,tx+w,-y);g.fill()};roof(7,17,4);B(tx-8.5,11,17,4,dk('#b23a28'));roof(15,15,5.5);
 for(const t of trees){if(Math.abs(t[0]-tx)<19)continue;const c=t[2]?'#eeb6c4':'#4f8262';B(t[0]-.3,0,.6,t[1]*.5,dk('#5b4434'));g.fillStyle=dk(c);g.beginPath();g.arc(t[0],-t[1]*.68,t[1]*.36,0,T);g.arc(t[0]-t[1]*.24,-t[1]*.5,t[1]*.27,0,T);g.arc(t[0]+t[1]*.26,-t[1]*.52,t[1]*.26,0,T);g.fill();g.fillStyle=dk(mix(c,'#ffffff',.25));g.beginPath();g.arc(t[0]-t[1]*.12,-t[1]*.78,t[1]*.2,0,T);g.fill()}
 for(let x=-180;x<=180;x+=24){if(Math.abs(x)<50)continue;B(x-.08,0,.16,5,'#34434f');g.fillStyle=C.lit>.2?'#ffe2a0':'#eef2f2';g.beginPath();g.arc(x,-5.2,.45,0,T);g.fill();if(C.lit>.2){g.globalAlpha=.16*C.lit;g.beginPath();g.arc(x,-5,4,0,T);g.fill();g.globalAlpha=1}}}
const tc=w=>w?mix(mix('#f4f3ee','#ffe3cf',C.dusk),'#ffd9a2',C.lit):mix(mix('#e0431f','#d9401f',C.dusk),'#ff7426',C.lit);
function lattice(back){for(const p of panels){const c=tc(p.w),q=back?.6:1;g.save();if(back)g.scale(.8,1);g.lineCap='butt';g.lineWidth=p.lw*.3*q;g.strokeStyle=mix(c,'#3a1420',back?.5:.1);g.globalAlpha=back?.75:(p.leg?1:.72);g.stroke(p.br);g.globalAlpha=1;g.lineWidth=p.lw*q;g.strokeStyle=back?mix(c,'#3a1420',.45):c;g.stroke(p.ch);g.strokeStyle=mix(c,'#3a1420',back?.55:.28);g.stroke(p.sh);g.restore()}}
function room(x,h,w,t,c){B(x,h,w,t,C.lit>.1?mix(dk(c),mix(c,'#ffd089',.35),C.lit):c)}
const slab=(x,h,w,t=.45)=>B(x,h-t,w,t,dk('#dfe3e2',-.2));
function foot(){const n=[['#f6e6cf','g'],['#f9d9b8','f2'],['#dcebee','f3'],['#cfd3ea','f4'],['#f1d5d2','f5']];
 for(const[c,f]of n){const h=F[f].h;room(-25,h,50,4,c);for(let x=-24;x<24;x+=6)B(x+.6,h+1.2,4.6,1.9,mix('#a9d2e2','#2b3a66',C.night));}
 let h=0;B(-21,h,9,1.1,dk('#d93a20'));B(-21,h+2.9,9,.8,'#d93a20');txt('INGRESSOS  きっぷ',-16.5,h+3.1,.6,'#fff');for(let i=0;i<6;i++)B(-11+i*.8,h,.7,1.8,i%2?'#5f7d90':'#7796a8');B(9,h,.3,2.2,'#34434f');B(7.6,h+1.2,3,1.4,'#fff');txt('MAPA',9.1,h+1.7,.6,'#182a3c');
 h=4;B(15,h,8,1,dk('#8a5a3a'));B(15,h+2.7,8,.75,'#182a3c');txt('LÁMEN  らーめん',19,h+2.88,.55,'#fff');for(let x=-13;x<12;x+=3.4){if(Math.abs(x)<4.5)continue;B(x,h+.72,1.5,.1,'#7a4b30');B(x+.7,h,.1,.72,'#7a4b30');B(x-.5,h+.4,.45,.1,'#d93a20');B(x+1.6,h+.4,.45,.1,'#d93a20')}
 h=8;for(let i=0;i<5;i++)for(let k=0;k<3;k++){const x=-22.5+i*2.6;B(x,h+.5+k*.75,2,.08,'#7a5a42');for(let j=0;j<4;j++){g.fillStyle=j%2?'#d93a20':'#f4a03c';g.beginPath();g.moveTo(x+.2+j*.45,-h-.58-k*.75);g.lineTo(x+.35+j*.45,-h-1.05-k*.75);g.lineTo(x+.5+j*.45,-h-.58-k*.75);g.fill()}}txt('LOJA  おみやげ',-16,h+3.1,.6,'#182a3c');for(let i=0;i<4;i++){B(6+i*3.2,h+1.3,2.6,1.6,'#24364a');B(6.2+i*3.2,h+1.5,2.2,1.2,['#e9b93c','#5f9fbd','#d93a20','#8ab09a'][i])}txt('GALERIA',9,h+3.2,.6,'#182a3c');
 h=12;for(let i=0;i<9;i++){const x=-22+i*4.6;if(Math.abs(x+.6)<5)continue;B(x,h,1.1,1.9,['#2f6f9f','#d93a20','#7a5f9c'][i%3]);B(x+.15,h+1,.8,.6,(C.time*2+i|0)%3?'#bff0ff':'#fff2a8')}txt('JOGOS  ゲーム',12,h+3.1,.6,'#182a3c');
 h=16;B(-23,h,10,.7,'#34434f');B(-22.5,h+1.1,9,2.3,'#24364a');g.fillStyle=['#e9b93c','#d93a20','#5f9fbd'][(C.time/3|0)%3];g.beginPath();g.arc(-18,-h-2.2,.8+.2*Math.sin(C.time*3),0,T);g.fill();txt('PALCO',-18,h+.2,.5,'#fff');for(let x=8;x<12;x+=1.3)B(x,h,.8,.5,'#d93a20');
 for(const f of['f2','f3','f4','f5','rf'])slab(-25.6,F[f].h,51.2);B(-25.6,0,.6,20.3,dk('#e9ecea'));B(25,0,.6,20.3,dk('#e9ecea'));
 for(let i=0;i<5;i++){const s=i%2?-1:1,a=i*4,b=F[UP[i]].h;g.strokeStyle='#34434f';g.lineWidth=.35;g.beginPath();g.moveTo(s*13,-a);g.lineTo(s*20,-b);g.stroke();g.lineWidth=.1;g.beginPath();g.moveTo(s*13,-a-1);g.lineTo(s*20,-b-1);g.stroke()}
 g.strokeStyle='#f2f4f3';g.lineWidth=.08;g.beginPath();g.moveTo(-25,-21.4);g.lineTo(25,-21.4);for(let x=-25;x<=25;x+=2){g.moveTo(x,-20.3);g.lineTo(x,-21.4)}g.stroke();B(-20,20.3,3,2.4,'#d93a20');g.fillStyle='#fff';g.beginPath();g.moveTo(-21,-22.7);g.lineTo(-18.5,-24);g.lineTo(-16,-22.7);g.fill();
 B(25.7,3,5,.35,'#d93a20');B(-30.7,3,5,.35,'#d93a20')}
function decks(){ // main deck
 g.fillStyle=mix(dk('#eef0ee'),'#ffe1b4',C.lit*.6);g.beginPath();g.moveTo(-14,-119.6);g.lineTo(14,-119.6);g.lineTo(10,-115.5);g.lineTo(-10,-115.5);g.fill();room(-14,120,28,5,'#f6e2c4');room(-14,125,28,4.6,'#e6ecec');
 for(const h of[120,125])for(const x of[-13.8,-10.4,5,8.6,11.2])B(x,h+1,2.3,2.8,mix(mix('#a6d3e4','#f0a888',C.dusk),'#253463',C.night));
 B(8.4,120,4.2,1.05,'#7a4b30');B(8.4,123.4,4.2,.7,'#182a3c');txt('CAFÉ',10.5,123.56,.5,'#fff');
 // santuário
 B(-12.4,125,.16,2.5,'#c93622');B(-10.7,125,.16,2.5,'#c93622');B(-12.8,127.5,2.7,.22,'#c93622');B(-12.5,127,2.1,.14,'#c93622');B(-12,125,1,1.1,'#8a5a3a');B(-12.2,126.1,1.4,.2,'#41535c');
 slab(-14,125,28);B(-14,119.5,4.8,.5,dk('#dfe3e2',-.2));B(-6.8,119.5,20.8,.5,dk('#dfe3e2',-.2));B(-9.2,119.6,2.4,.3,'#8fe4f5');if(C.cam.z>6){g.fillStyle='#8fe4f533';g.fillRect(-9.2,-119.6,2.4,4)}
 g.strokeStyle='#34434f';g.lineWidth=.3;g.beginPath();g.moveTo(7.5,-120);g.lineTo(11.5,-125);g.stroke();
 B(-14.6,129.6,29.2,1.1,tc(1));B(-14.4,119.3,.5,10.4,tc(1));B(13.9,119.3,.5,10.4,tc(1));
 // top deck
 g.fillStyle=mix(dk('#eef0ee'),'#ffe1b4',C.lit*.6);g.beginPath();g.moveTo(-6.3,-223.1);g.lineTo(6.3,-223.1);g.lineTo(4.4,-220.6);g.lineTo(-4.4,-220.6);g.fill();room(-6.3,223.5,12.6,4.2,'#cfdcec');const cs=['#b9e2f2','#8fb4e0','#e7f4fa','#a3a6dc'];for(let i=0;i<12;i++){g.fillStyle=cs[i%4];g.globalAlpha=.75;const x=-6.1+i*1.02;g.beginPath();if(i%2){g.moveTo(x,-227.7);g.lineTo(x+1.02,-227.7);g.lineTo(x+.5,-226.2)}else{g.moveTo(x,-227.7);g.lineTo(x+1.02,-227.7);g.lineTo(x+.5,-225.6)}g.fill()}g.globalAlpha=1;for(const x of[-5.9,-3.9,2.5,4.5])B(x,224.4,1.5,1.5,mix(mix('#a6d3e4','#f0a888',C.dusk),'#253463',C.night));
 slab(-6.3,223.5,12.6);B(-6.7,227.7,13.4,.7,tc(1));B(-6.6,223.1,.3,5,tc(1));B(6.3,223.1,.3,5,tc(1))}
function shafts(){g.fillStyle=C.lit>.2?'#ffd79a30':'#ffffff40';g.fillRect(-4.1,-124.6,8.2,124.6);g.fillRect(-2.6,-227,5.2,102);g.strokeStyle=mix('#53656f','#e8b27a',C.lit*.5);g.lineWidth=.14;g.beginPath();for(const x of[-4.1,-1.3,1.3,4.1]){g.moveTo(x,0);g.lineTo(x,-124.4)}for(const x of[-2.6,0,2.6]){g.moveTo(x,-125);g.lineTo(x,-227)}if(C.cam.z>3){for(let h=22;h<118;h+=5){g.moveTo(-4.1,-h);g.lineTo(4.1,-h)}for(let h=131;h<222;h+=5){g.moveTo(-2.6,-h);g.lineTo(2.6,-h)}}g.stroke();
}
function stairs(){g.strokeStyle=mix('#5c6f7a','#ffcf94',C.lit*.6);g.lineWidth=.3;g.beginPath();let x=5.2,h=20.3;g.moveTo(x,-h);for(const p of ST){g.lineTo(p[0],-p[1]);g.lineTo(p[0]+(p[0]>7?.8:-.8),-p[1]);g.moveTo(p[0],-p[1])}g.stroke();if(C.cam.z>5){g.lineWidth=.07;g.beginPath();for(const p of ST){g.moveTo(x,-h-1);g.lineTo(p[0],-p[1]-1);x=p[0];h=p[1]}g.stroke()}}
function antenna(){const o=tc(0),w=tc(1);B(-2.9,254,5.8,.8,w);g.fillStyle=o;for(const[a,b,r1,r2]of[[254,285,1.7,1.3],[285,310,1,.8],[310,333,.5,.18]]){g.beginPath();g.moveTo(-r1,-a);g.lineTo(-r2,-b);g.lineTo(r2,-b);g.lineTo(r1,-a);g.fill();g.fillStyle=mix(o,'#3a1420',.25);g.beginPath();g.moveTo(r1*.2,-a);g.lineTo(r2*.2,-b);g.lineTo(r2,-b);g.lineTo(r1,-a);g.fill();g.fillStyle=o}
 for(let h=257;h<308;h+=3.4){const r=h<285?2.5:1.6;B(-r,h,r*2,.3,w);B(-r,h-.8,.2,1.9,w);B(r-.2,h-.8,.2,1.9,w)}if(C.night>.3&&(C.time%2)<1.1){for(const h of[333,254,180])for(const x of h===333?[0]:[-wo(h),wo(h)]){g.fillStyle='#ff2a1a';g.beginPath();g.arc(x,-h,.8,0,T);g.fill();g.globalAlpha=.25;g.beginPath();g.arc(x,-h,3,0,T);g.fill();g.globalAlpha=1}}}
let carp=0,carpOn=false;
function koi(){if(carp<.01)return;const c=['#d93a20','#2f6f9f','#24364a','#e9b93c','#5d8c6a','#c66b8c'];for(const s of[-1,1])for(let r=0;r<3;r++){const x1=s*(26+r*2),h1=40-r*7,x2=s*(74+r*9),h2=5;g.strokeStyle='#33414c';g.lineWidth=.14;g.beginPath();const pt=t=>[lerp(x1,x2,t),lerp(h1,h2,t)-Math.sin(t*Math.PI)*4];for(let i=0;i<=20;i++){const p=pt(i/20);g.lineTo(p[0],-p[1])}g.stroke();for(let i=1;i<13;i++){if(i/13>carp)break;const[x,h]=pt(i/13),L=3.4,wv=k=>Math.sin(C.time*4+i+k*4)*.35*k;g.fillStyle=c[(i+r)%6];g.beginPath();g.moveTo(x,-h+.1);for(let k=0;k<=5;k++){const t=k/5;g.lineTo(x+L*t,-h+.1-wv(t)+t*.25)}g.lineTo(x+L+.5,-h+.75-wv(1));g.lineTo(x+L,-h+1.2-wv(1));for(let k=5;k>=0;k--){const t=k/5;g.lineTo(x+L*t,-h+1.25-wv(t)-t*.1)}g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+.5,-h+.55,.28,0,T);g.fill();g.fillStyle='#182a3c';g.beginPath();g.arc(x+.5,-h+.55,.14,0,T);g.fill()}}}

function fuji(c3){
 g.save();g.translate(55,0);g.scale(1.55,1.6);
 const haze=c3('#8fbcd2','#b7788a','#2b3560');g.fillStyle=haze;g.beginPath();g.moveTo(-420,2);g.quadraticCurveTo(-235,-40,-186,-118);g.lineTo(-164,-118);g.quadraticCurveTo(-115,-40,70,2);g.fill();g.fillStyle=c3('#f7fbfc','#ffd9c4','#7482ad');g.beginPath();g.moveTo(-186,-118);g.lineTo(-164,-118);g.quadraticCurveTo(-152,-96,-138,-78);g.lineTo(-150,-84);g.lineTo(-160,-74);g.lineTo(-172,-87);g.lineTo(-184,-73);g.lineTo(-196,-84);g.lineTo(-212,-78);g.quadraticCurveTo(-197,-96,-186,-118);g.fill();g.restore();
}
const spots=[
{name:'Antena',x:0,h:300,span:90,side:'right',
  sub:'Ponta a 333 m',
  text:'A torre nasceu em 1958 para reunir num só mastro as transmissões de TV da região. Na época, era a torre autoportante mais alta do mundo. Hoje a Skytree faz a maior parte desse trabalho.'},
{name:'Top Deck',x:5,h:225,span:22,side:'left',
  sub:'Cerca de 224 m acima do chão',
  text:'É anunciado como o deck de 250 m. As paredes e o teto são revestidos de espelhos facetados, que multiplicam a vista. Só se chega aqui por um segundo elevador, que sai do Main Deck.'},
{name:'Segundo elevador',x:1.4,h:180,span:60,side:'right',
  sub:'Do Main Deck ao Top Deck',
  text:'Quem quer chegar ao topo troca de elevador no segundo andar do Main Deck. Aqui o tempo das viagens foi encurtado para a cena.'},
{name:'Main Deck',x:12,h:125,span:38,side:'right',
  sub:'Cerca de 125 m acima do chão',
  text:'É anunciado como o deck de 150 m. Fontes técnicas medem 125 m a partir do chão e cerca de 150 m acima do nível do mar. O desenho usa a medida a partir do chão.'},
{name:'Santuário',x:-11.5,h:126.5,span:14,side:'left',
  sub:'Segundo andar do Main Deck',
  text:'O Tower Daijingu é um pequeno santuário xintoísta dentro do deck. É conhecido como o mais alto dos 23 distritos de Tóquio.'},
{name:'Piso de vidro',x:-8,h:120.5,span:14,side:'left',
  sub:'Primeiro andar do Main Deck',
  text:'As janelas no chão, chamadas Skywalk Window, mostram a rua logo abaixo dos pés. Siga um visitante para ver quem cria coragem.'},
{name:'Pintor',at:()=>[painter().x,painter().h+1],span:18,side:'right',
  sub:'Laranja internacional e branco',
  text:'As cores seguem as regras de segurança aérea. A torre inteira é repintada de tempos em tempos, à mão, e a obra leva cerca de um ano.'},
{name:'Escada externa',x:7,h:75,span:40,side:'right',
  sub:'Cerca de 600 degraus',
  text:'Sai do terraço do FootTown e vai até o Main Deck, ao ar livre. O desenho simplifica o número de lances.'},
{name:'Treliça',x:-24,h:48,span:50,side:'left',
  sub:'Cerca de 4.000 toneladas de aço',
  text:'O engenheiro Tachu Naito projetou a estrutura com cálculos feitos à mão. A obra levou 543 dias. Experimente o botão Tremor para ver o balanço, aqui bem exagerado.'},
{name:'FootTown',x:22,h:10,span:58,side:'right',
  sub:'Prédio de cinco andares entre as pernas',
  text:'Reúne bilheteria, comida, lojas e espaços de exposição e eventos. A disposição das salas aqui é imaginada. O terraço é o ponto de partida da escada.'},
{name:'Fundações',x:-39.5,h:-12,span:58,side:'left',
  sub:'Pernas a 88 m uma da outra',
  text:'Cada perna descarrega o peso em blocos de concreto apoiados em pilares enterrados. A profundidade e o formato aqui são ilustrativos.'}];

// ---- pessoas ----
const N1=['Aiko','Haruto','Yui','Ren','Sakura','Sota','Mei','Kenji','Naomi','Daiki','Hana','Takumi','Emi','Yuto','Rina','Marina','João','Beatriz','Lucas','Clara'];const N2=['Tanaka','Sato','Suzuki','Mori','Kobayashi','Ito','Abe','Yamada','Ogawa','Fujita'];
const VIEW=['Procurando o próprio hotel lá embaixo','Tentando achar o monte Fuji','Tirando foto da baía de Tóquio','Contando os trens que passam','Comparando a vista com o mapa'];
const painter=()=>C.people.find(a=>a.paint);
const escal=(i,d=1)=>{const a=['g',...UP][i],b=UP[i],s=i%2?-1:1;return d>0?esc(a,s*13,b,s*20,'Subindo a escada rolante'):esc(b,s*20,a,s*13,'Descendo a escada rolante')};
const mid=d=>d>0?esc('m1',7.5,'m2',11.5,'Subindo ao segundo andar do deck'):esc('m2',11.5,'m1',7.5,'Descendo um andar');
const lobby=()=>rr(-22,22);
function plan(a){const q=[];
 if(a.kind===2){for(let i=0;i<5;i++)q.push(...escal(i));q.push(walk(5.2),path(ST,'m1','Subindo a escada externa, degrau por degrau'),wait(5,'Recuperando o fôlego'),...look('m1',2,VIEW),ride('A','g','Descendo de elevador, com toda a razão'))}
 else if(a.kind===1){const n=1+(R()*5|0);q.push(walk(lobby()),wait(rr(2,5),'Lendo o mapa do prédio'));for(let i=0;i<n;i++)q.push(...escal(i),walk(inX(UP[i])),wait(rr(4,10),['Escolhendo um lámen','Vendo lembranças da torre','Esperando a vez no jogo','Assistindo à apresentação','Sentindo o vento no terraço'][i]));for(let i=n-1;i>=0;i--)q.push(...escal(i,-1))}
 else{q.push(walk(rr(-20,-12)),wait(rr(2,6),'Comprando o ingresso'),ride('A','m1','Subindo ao Main Deck'),...look('m1',1,VIEW));if(R()<.4)q.push(walk(-8+rr(-.8,.8)),wait(rr(4,8),'Criando coragem para pisar no vidro'));
  if(R()<.7){q.push(...mid(1),...look('m2',1,VIEW));if(R()<.4)q.push(walk(rr(-10.2,-9.2)),wait(5,'Fazendo um pedido no santuário'));if(R()<.6)q.push(ride('B','td','Subindo ao Top Deck'),...look('td',2,VIEW),ride('B','m2','Voltando ao Main Deck'));q.push(...mid(-1))}q.push(ride('A','g','Descendo para a rua'))}
 q.push(walk((R()<.5?-1:1)*rr(60,170),'Indo embora pelo parque Shiba'),wait(3,'Olhando a torre pela última vez'));return q}
const car=c=>{C.line([[c.x,c.h+2.6],[c.x,F[c.stops[1].fl].h+4]],.06,'#24364a');B(c.x-1.15,c.h,2.3,2.7,c.grp==='A'?'#fff3d6':'#dff3ff');B(c.x-1.15,c.h+2.5,2.3,.3,'#d93a20');B(c.x-1.15,c.h-.2,2.3,.25,'#d93a20')};
const L=(x,grp,lo,hi,start)=>({grp,start,cap:16,stops:[{fl:lo,x},{fl:hi,x}],draw:car}),red='#d93a20',wht='#f2f2ec';
C.start({floors:F,hours:[9,23],startHour:17.5,rulerMax:333,focus:.8,fit:{x:0,h:[-26,346]},bounds:{x:[-230,230],h:[-50,345]},names:[N1,N2],count:190,horizon:fuji,spots,plan,
 carriers:[L(-2.7,'A','g','m1',0),L(2.7,'A','g','m1',1),L(-1.4,'B','m2','td',0),L(1.4,'B','m2','td',1)],waits:{A:{x:0,min:4.2,max:8.5},B:{x:0,min:3.6,max:5.4}},
 spawn:()=>({fl:'g',x:(R()<.5?-1:1)*rr(40,170),kind:R()<.16?2:R()<.35?1:0}),
 staff:[{name:'Keiko Mori',role:'Bilheteria',fl:'g',post:[-19.5,-14],says:['Vendendo ingressos','Conferindo o troco'],c:red},{name:'Goro Ito',role:'Cozinheiro',fl:'f2',post:[16,22],says:['Cozinhando o macarrão','Montando a tigela'],c:wht},{name:'Mika Ogawa',role:'Loja oficial',fl:'f3',post:[-21,-11],says:['Arrumando miniaturas da torre'],c:red},{name:'Riku Sato',role:'Guia do deck',fl:'m1',post:[2,6],says:['Avisando sobre o piso de vidro'],c:red},{name:'Nao Yamada',role:'Guia do Top Deck',fl:'td',post:[-4.8,4.8],says:['Mostrando os espelhos'],c:'#24364a'},
  {name:'Tetsuo Kobayashi',role:'Pintor da torre',fl:'g',paint:1,work:1,c:'#e9b93c',hr:'#ffffff',dir:-1,say:'Repintando a treliça à mão',update:a=>{a.h=98+6*Math.sin(C.time*.04);a.x=wo(a.h)+1.1}}],
 ground,
 back(){C.glow(0,40,95,.26);C.glow(0,125,75,.24);C.glow(0,225,48,.2);lattice(1);foot();const o=tc(0);g.strokeStyle=o;g.lineWidth=1.3;g.beginPath();g.moveTo(-26,-22);g.quadraticCurveTo(-17,-35,0,-35.4);g.quadraticCurveTo(17,-35,26,-22);g.stroke();C.line([[-20,35.5],[20,35.5]],.8,o);C.line([[-17,40],[17,40]],.8,o);for(let x=-18;x<17;x+=4)C.line([[x,35.5],[x+2,40],[x+4,35.5]],.3,o);shafts();stairs();decks()},
 front(){lattice(0);antenna();const p=painter();C.line([[p.x-.8,p.h],[p.x-.8,115.5]],.07,'#24364a');C.line([[p.x+.9,p.h],[p.x+.9,115.5]],.07,'#24364a');B(p.x-1,p.h-.15,2.1,.15,'#24364a');B(p.x+.5,p.h,.35,.4,red);C.person(p)},
 inFront:a=>a.fl==='g'&&a.h<1&&Math.abs(a.x)>=27,top:koi,update(dt){carp+=((carpOn?1:0)-carp)*Math.min(1,dt*2)},
 actions:[{id:'fogos',label:'Fogos',run(){if(C.hour<19)C.setHour(19.2);C.fireworks();C.showAll()}},{id:'tremor',label:'Tremor',run(){C.quake();C.showAll()}},{id:'carpas',label:'Carpas',toggle:true,run(v){carpOn=v;if(v)C.flyTo(0,24,110)}}]});
