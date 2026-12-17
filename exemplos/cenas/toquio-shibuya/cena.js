// Shibuya Scramble Square (Tóquio) em corte. Torre em escala (229,7 m, 47 andares).
// Alturas dos andares intermediários são aproximadas. h = 0 é a rua; x = 0 é o centro da torre.
const C=Cena,{g,T,R,rr,pick,cl,lerp,mix,B,dk,txt,walk,wait,look,stairs,path}=C;
const EMB=new URLSearchParams(location.hash.slice(1)),EMBUTIDA=EMB.has('embed');

// ---------- 1. ANDARES ----------
const W=28,TOP=229.7,ANDAR=4.6; // meia largura da torre
const F={metro:{h:-24,a:-90,b:70},rua:{h:0,a:-210,b:W-2},f14:{h:62,a:-W+2,b:W-2},f45:{h:211,a:-W+3,b:W-3},f46:{h:217,a:-W+3,b:W-3},ceu:{h:225,a:-W+1,b:W-1}};
const AZUL='#2f6fb0',VIDRO='#a9c4da',CINZA='#d6dbe0';

// ---------- 2. DESENHO ----------
const LOJAS=[];for(let i=1;i<13;i++)LOJAS.push([pick(['#f1d4c4','#d9e6f2','#f4e6b8','#e3d6ef','#d4eadb']),pick(['moda','tênis','cosméticos','óculos','livros','doces','eletrônicos'])]);
const ESC_SEMENTE=[];for(let i=0;i<90;i++)ESC_SEMENTE.push(R());
function torre(){
 const x1=-W,x2=W;
 // fachada cortada: lajes e interiores
 parede(x1,0,2*W,TOP-6,'#e9eef2');
 // térreo e lojas (1º ao 14º)
 for(let i=0;i<13;i++){const h=i*ANDAR+(i?1.6:0);const[c]=LOJAS[i%LOJAS.length];parede(x1+1,h,2*W-2,ANDAR,c);if(C.cam.z>3){for(let k=0;k<6;k++)B(x1+3+k*8.6,h,5,1.4,C.inside(mix(c,'#ffffff',.4)))}}
 // escritórios (15º ao 44º)
 for(let h=F.f14.h+ANDAR;h<F.f45.h-2;h+=ANDAR){parede(x1+1,h,2*W-2,ANDAR-.4,'#eef2f6');if(C.cam.z>2.5)for(let k=0;k<10;k++){const on=ESC_SEMENTE[(Math.round(h)+k)%90]>.35;B(x1+3+k*5.2,h+.9,3,.8,C.inside(on?'#f6f1dc':'#c9d3dc'))}}
 // lajes
 if(C.cam.z>1.2){g.fillStyle=dk('#b9c2cb');for(let h=ANDAR;h<TOP-6;h+=ANDAR)g.fillRect(x1,-h,2*W,.45)}
 // 14º: bilheteria do Shibuya Sky
 parede(x1+1,F.f14.h,2*W-2,ANDAR,'#1f2a3a');B(x1+4,F.f14.h,10,1.2,C.inside('#3a5a8a'));txt('SHIBUYA SKY 14F',-13,F.f14.h+3,.9,'#cfe3f7');
 // 45º e 46º: Sky Gallery
 parede(x1+1,F.f45.h,2*W-2,F.f46.h-F.f45.h,'#18202c');parede(x1+1,F.f46.h,2*W-2,7.6,'#111821');
 for(let k=0;k<8;k++)B(x1+3+k*7,F.f46.h+1,5,4.2,C.inside(['#2c4a7a','#5a3a7a','#2a6a6a','#7a3a5a'][k%4]));
 // coroa: a torre se alarga no alto (lâminas verticais)
 g.fillStyle=dk('#cdd6de');g.beginPath();g.moveTo(x1,-(TOP-26));g.lineTo(x1-2.2,-(TOP-6));g.lineTo(x1,-(TOP-6));g.fill();g.beginPath();g.moveTo(x2,-(TOP-26));g.lineTo(x2+2.2,-(TOP-6));g.lineTo(x2,-(TOP-6));g.fill();
 // fachada: frisos verticais
 if(C.cam.z>.8){g.fillStyle=dk('#bfcad4');for(const x of[x1,x2-1])g.fillRect(x,-(TOP-6),1,TOP-6)}
 // terraço (Sky Stage): piso de madeira, vidro e a bússola no topo
 B(x1-2.2,F.ceu.h-.6,2*W+4.4,.6,dk('#8a6a4a'));
 g.fillStyle='rgba(200,225,245,.35)';g.fillRect(x1-2.2,-(F.ceu.h+2.2),2*W+4.4,2.2);B(x1-2.2,F.ceu.h+2.1,2*W+4.4,.12,dk('#9fb3c4'));
 // redes (Cloud Hammock) e grama
 B(-14,F.ceu.h,10,.15,dk('#6aa06a'));for(const x of[-12,-8.5])C.line([[x-1.4,F.ceu.h+.9],[x,F.ceu.h+.5],[x+1.4,F.ceu.h+.9]],.18,dk('#f2efe6'));
 // heliporto e bússola (Geo Compass) no ponto mais alto
 B(4,F.ceu.h,18,TOP-F.ceu.h-.4,dk('#6b7682'));B(4,TOP-.4,18,.4,dk('#3a3f46'));if(C.cam.z>4){txt('H',13,TOP+.2,1.4,'#f2efe6')}
 g.strokeStyle=dk('#f2efe6');g.lineWidth=.12;g.beginPath();g.arc(13,-TOP-.05,3,Math.PI,0);g.stroke();
 C.line([[4,TOP],[2.6,F.ceu.h]],.25,dk('#9aa5b0'));
 // holofotes à noite (18 no total)
 if(C.lit>.3){g.globalAlpha=(C.lit-.3)*.25;g.fillStyle='#e8f2ff';for(let k=0;k<6;k++){const a=-Math.PI/2+Math.sin(C.time*.2+k)*.25+(k-2.5)*.08;g.beginPath();g.moveTo(x1+4+k*9,-TOP);g.lineTo(x1+4+k*9+Math.cos(a-.02)*300,-TOP+Math.sin(a-.02)*300);g.lineTo(x1+4+k*9+Math.cos(a+.02)*300,-TOP+Math.sin(a+.02)*300);g.fill()}g.globalAlpha=1}
 // poço dos elevadores
 B(.8,0,9.2,F.f14.h+ANDAR,dk('#2a3340'));B(11.3,F.f14.h,9.2,F.f45.h-F.f14.h+ANDAR,dk('#1c232d'));
 txt('渋谷スクランブルスクエア',0,6,1.1,'#5a6676')}
const parede=(x,h,w,t,c)=>B(x,h,w,t,C.inside(c));
function rua(){
 // calçada e asfalto
 B(-210,-.3,240,.3,dk('#8e949a'));
 // faixas do cruzamento
 for(let x=-160;x<-90;x+=2.2)B(x,-.12,1.3,.14,dk('#f2f2ee'));
 // semáforos
 const verde=(C.time%60)<28;for(const x of[-162,-88]){B(x-.1,0,.2,3.6,dk('#3a3f46'));B(x-.35,3.6,.7,1.2,dk('#1c1f24'));C.disc(x,4.4,.22,verde?'#3a3f46':'#e04a3a');C.disc(x,3.9,.22,verde?'#46c46a':'#3a3f46')}
 // estátua do cão Hachiko (bronze)
 const bz=dk('#5d5a4a');B(-186,0,2.6,1.4,dk('#8f8a80'));g.fillStyle=bz;g.beginPath();g.ellipse(-184.6,-2,.9,.42,0,0,T);g.fill();B(-185.4,1.4,.25,.6,bz);B(-184,1.4,.25,.6,bz);C.disc(-183.6,2.5,.38,bz);
 // do outro lado do cruzamento: fachadas com letreiros e telões (ilustrativas)
 for(const[x,w,h,c,tel]of FUNDO){parede(x,0,w,h,c);if(C.cam.z>2)for(let k=1;k<h/3.4;k++)B(x+1,k*3.4,w-2,.25,dk(mix(c,'#000000',.15)));if(tel){const t=Math.floor(C.time*.3+x);B(x+1.5,h*.45,w-3,h*.35,'#101418');for(let k=0;k<3;k++)B(x+2+k*(w-4)/3,h*.47,(w-4)/3-.3,h*.31,['#e84a7a','#3aa0e8','#f2c94a','#5ad08a'][((k+t)%4+4)%4])}else if(C.cam.z>3)B(x+1,2.6,w-2,1.2,dk(pick2(x)))}
 for(const[x,w,h,c]of[[-235,22,38,'#c9cfd6'],[-205,14,24,'#d8d2c6'],[-75,18,30,'#cfd5db'],[-55,20,46,'#c2c9d1']]){parede(x,0,w,h,'#e8ecef');if(C.cam.z>1.5)for(let k=1;k<h/3.6;k++)B(x+1,k*3.6,w-2,.3,dk(c))}
 const t=C.time*.4;B(-73,16,14,9,'#101418');for(let k=0;k<4;k++)B(-72+k*3.2,17,3,7,['#e84a7a','#3aa0e8','#f2c94a','#5ad08a'][(k+Math.floor(t))%4])}
function metro(){
 const h=F.metro.h;B(-100,h-3,180,10,dk('#3a3530'));B(-92,h,164,6.6,C.inside('#e9e4d8'));B(-92,h-.4,164,.4,dk('#c9c3b6'));
 // trem chegando e saindo
 const p=(C.time%70)/70,tx=p<.35?lerp(-260,-40,p/.35):p<.6?-40:lerp(-40,220,(p-.6)/.4);
 for(let k=0;k<5;k++){const x=tx+k*21;if(x<-100||x>70)continue;B(x,h-.2,20,3.4,dk('#d4d8dc'));B(x,h+1.4,20,.5,dk('#a8653a'));for(let j=0;j<4;j++)B(x+1.5+j*4.8,h+1.9,3,1,C.glass())}
 // escadas para a rua
 g.fillStyle=dk('#bab4a8');g.beginPath();g.moveTo(-60,-h);g.lineTo(-36,0);g.lineTo(-34,0);g.lineTo(-58,-h);g.fill();
 txt('副都心線',-10,h+5,.8,'#7a4a2c')}
function back(){C.glow(0,F.ceu.h+2,30,.2);C.glow(0,30,40,.18);rua();metro();torre()}
function front(){
 // escada rolante do 45º para o 46º
 C.line([[-W+6,F.f45.h],[-W+14,F.f46.h]],.4,dk('#8a96a2'))}

const FUNDO=[];for(let x=-200;x<-62;){const w=rr(9,16);FUNDO.push([x,w,rr(16,38),pick(['#d8d2c6','#cfd5db','#e3dccf','#c9cfd6']),R()<.3]);x+=w+rr(.5,2)}
const pick2=x=>['#e04a3a','#2f6fb0','#f2c94a','#3a8a5a'][Math.abs(Math.round(x))%4];
const SKY=[];for(let x=-700;x<700;x+=rr(10,26)){if(Math.abs(x)<40)continue;SKY.push([x,rr(8,22),rr(30,110)*(Math.abs(x)<260?1:.6),R()<.5])}
// ---------- 3. PESSOAS ----------
const N1=['Aiko','Haruto','Yui','Ren','Sakura','Sota','Mei','Kenji','Naomi','Daiki','Hana','Takumi','Emi','Yuto','Rina','Ana','Pedro','Julia','Tom','Lena','Chloe','Min-jun','Sofia','Leo'];
const N2=['Tanaka','Sato','Suzuki','Watanabe','Kobayashi','Ito','Abe','Yamada','Ogawa','Fujita'];
const VISTA=['Procurando o cruzamento lá embaixo','Vendo o Monte Fuji ao longe','Deitado numa rede olhando o céu','Fotografando a cidade','Procurando a Torre de Tóquio'];
const sobeMetro=()=>stairs('metro',-60,'rua',-35,'Subindo do metrô'),desceMetro=()=>stairs('rua',-35,'metro',-60,'Descendo para o metrô');
const escada=()=>path([[-W+14,F.f46.h]],'f46','Subindo a escada rolante'),desceEsc=()=>path([[-W+6,F.f45.h]],'f45','Descendo a escada rolante');
const terraco=()=>path([[-W+5,F.f46.h],[-W+5,F.ceu.h]],'ceu','Subindo para o terraço'),desceTerr=()=>path([[-W+5,F.f46.h]],'f46','Descendo do terraço');
function plan(a){
 if(a.cruza){const ida=a.x<-125;return[walk(ida?rr(-168,-162):rr(-88,-82)),wait(rr(4,20),'Esperando o sinal abrir'),walk(ida?rr(-86,-70):rr(-195,-168),pick(['Atravessando o cruzamento','Filmando o cruzamento','Desviando da multidão','Atravessando na diagonal'])),wait(rr(2,10),pick(['Olhando o telão','Mandando mensagem','Esperando um amigo no Hachiko']))]}
 if(a.fl==='metro')return[walk(rr(-80,40),'Saindo do trem'),walk(-60),...sobeMetro(),walk(rr(-30,-10))];
 if(a.fl==='rua'){const q=[];
  if(a.x<-40){q.push(walk(rr(-165,-155)),wait(rr(2,8),'Esperando o sinal abrir'),walk(rr(-92,-80),pick(['Atravessando o cruzamento','Filmando o cruzamento','Desviando da multidão'])));if(R()<.25)q.push(walk(-185),wait(rr(3,6),'Foto com o Hachiko'))}
  if(R()<.55){q.push(walk(rr(-W+3,W-4)),wait(rr(3,8),pick(['Olhando vitrines','Provando um tênis','Comprando doces'])));q.push(walk(rr(3,8)),C.ride('A','f14','Subindo para o 14º andar'),walk(rr(-18,-10)),wait(rr(2,5),'Comprando o ingresso do Shibuya Sky'),walk(rr(13,18)),C.ride('B','f45','Subindo 31 andares em uns 30 segundos'),walk(-W+6),escada(),walk(rr(-15,15)),wait(rr(3,7),pick(['Vendo a arte digital da galeria','Tomando um drink no café'])),walk(-W+5),terraco(),...look('ceu',3,VISTA),walk(-W+5),desceTerr(),walk(-W+14),desceEsc(),walk(rr(13,18)),C.ride('B','f14','Descendo'),walk(rr(3,8)),C.ride('A','rua','Voltando para a rua'))}
  q.push(walk(-36),...desceMetro(),walk(rr(-85,60),'Esperando o trem'),wait(rr(20,60),'Longe daqui'));return q}
 if(a.fl==='ceu')return[walk(-W+5),desceTerr(),walk(-W+14),desceEsc(),walk(15.8),C.ride('B','f14'),walk(5.3),C.ride('A','rua')];
 if(a.fl==='f46')return[walk(-W+14),desceEsc(),walk(15.8),C.ride('B','f14'),walk(5.3),C.ride('A','rua')];
 if(a.fl==='f45')return[walk(15.8),C.ride('B','f14'),walk(5.3),C.ride('A','rua')];
 if(a.fl==='f14')return[walk(5.3),C.ride('A','rua')];
 return[walk(-36)]}

// ---------- 4. LUGARES ----------
const spots=[
{name:'Cruzamento de Shibuya',x:-128,h:10,span:36,side:'right',sub:'Até 3.000 pessoas por vez',text:'Quando todos os sinais de carro fecham, os pedestres atravessam em todas as direções ao mesmo tempo. Num corte lateral só vemos uma das faixas. Os prédios e telões ao redor são ilustrativos.'},
{name:'Hachiko',x:-185,h:4,span:10,side:'right',sub:'O ponto de encontro',text:'A estátua do cão que esperou o dono na estação por anos é o ponto de encontro mais famoso de Tóquio.'},
{name:'Metrô',x:-20,h:-21,span:20,side:'right',sub:'Linha Fukutoshin, no subsolo',text:'A estação de Shibuya liga várias linhas de trem e metrô. A profundidade e a plataforma desenhadas são aproximadas.'},
{name:'Lojas',x:0,h:30,span:70,side:'right',sub:'Do térreo ao 14º andar',text:'Os andares de baixo têm lojas de moda, cosméticos e comida. As lojas desenhadas são ilustrativas.'},
{name:'Bilheteria do Shibuya Sky',x:0,h:64,span:20,side:'right',sub:'14º andar',text:'É aqui que se compra o ingresso e se embarca no elevador, que sobe 31 andares em cerca de 30 segundos.'},
{name:'Torre inteira',x:0,h:115,span:250,side:'right',sub:'229,7 m, 47 andares',text:'Inaugurada em novembro de 2019, é o prédio mais alto de Shibuya. Os escritórios do meio e a divisão exata dos andares são aproximados.'},
{name:'Sky Gallery',x:0,h:215,span:18,side:'right',sub:'45º e 46º andares',text:'Uma escada rolante leva do 45º ao 46º andar, coberto, com arte digital, café e loja.'},
{name:'Sky Stage',x:0,h:226,span:22,side:'right',sub:'O terraço a 229 m',text:'O terraço aberto tem piso de madeira, redes para deitar e a Geo Compass no ponto mais alto. À noite, 18 holofotes iluminam o céu.'}];

// ---------- 5. COMEÇO ----------
const L=(x,grp,lo,hi,start,speed)=>({grp,start,speed,cap:22,dwell:4,w:3.6,t:3,stops:[{fl:lo,x},{fl:hi,x}],draw:c=>{B(c.x-1.8,c.h,3.6,3,C.inside('#eef3f8'));B(c.x-1.8,c.h+2.8,3.6,.25,dk(AZUL))}});
C.start({floors:F,hours:[6,23],startHour:15.6,sunset:16.5,plan,ground(){g.fillStyle=dk('#5e5650');g.fillRect(-900,0,1800,400)},back,front,spots,count:210,names:[N1,N2],focus:1,
 fit:{x:-60,h:[-30,240]},bounds:{x:[-260,160],h:[-30,300]},rulerMax:EMBUTIDA?-1e9:240,city:false,cloudH:[180,280],cloudScale:1,
 horizon(c3){ // silhueta de Tóquio ao longe (ilustrativa) e o Fuji bem pequeno
  g.fillStyle=c3('#b4c3d2','#d2a6ae','#2a3254');g.beginPath();g.moveTo(-420,0);g.quadraticCurveTo(-380,-26,-366,-40);g.lineTo(-356,-40);g.quadraticCurveTo(-340,-26,-300,0);g.fill();
  for(const[x,w,h,k]of SKY){g.fillStyle=c3(k?'#8ea2b6':'#9fb2c4',k?'#a88496':'#c49aa6',k?'#1e2546':'#283050');g.fillRect(x,-h,w,h);if(C.lit>.2){g.fillStyle=`rgba(255,226,160,${C.lit*.5})`;for(let j=4;j<h-2;j+=6)for(let i=1;i<w-1;i+=3)if(((x*7+j*3+i)%5)<2)g.fillRect(x+i,-j,1.2,1.4)}}},
 sky:{top:['#7fb2dc','#e88a66','#0b1230'],low:['#dbe9f2','#f6c49a','#232a50']},
 carriers:[L(3,'A','rua','f14',0,4),L(7.6,'A','rua','f14',1,4),L(13.5,'B','f14','f45',0,6),L(18.1,'B','f14','f45',1,6)],waits:{A:{x:5.3,min:2.6,max:9},B:{x:15.8,min:2.6,max:8}},
 spawn:i=>{const r=R();return r<.35?{fl:'rua',x:rr(-200,-70),cruza:1}:r<.55?{fl:'metro',x:rr(-80,40)}:{fl:'rua',x:rr(-205,-170)}},
 staff:[{name:'Mika Ogawa',role:'Bilheteria do Shibuya Sky',fl:'f14',post:[-20,-14],says:['Vendendo ingressos','Guardando mochilas nos armários'],c:AZUL},
  {name:'Riku Sato',role:'Atendente do terraço',fl:'ceu',post:[-16,0],says:['Avisando para guardar o celular no bolso','Ajeitando as redes'],c:'#1f2a3a'},
  {name:'Nao Yamada',role:'Barista do café',fl:'f46',post:[8,14],says:['Servindo drinks com vista'],c:'#111821'},
  {name:'Kaito Ito',role:'Guarda de trânsito',fl:'rua',post:[-130,-120],says:['Organizando a travessia'],c:'#2c4a7a'},
  {name:'Yuna Abe',role:'Vendedora de tênis',fl:'rua',post:[-20,-8],says:['Buscando o número certo'],c:'#e04a3a'}],
 actions:[{id:'noite',label:'Noite',run(){C.setHour(C.hour<17?19.5:15.6)}},
  {id:'subir',label:'Ir ao terraço',run(){C.flyTo(0,224,26)}},
  {id:'cruzamento',label:'Ir ao cruzamento',run(){C.flyTo(-128,10,36)}}]});

// ---------- modo embutido (#embed): sem interface, para usar como fundo no app toTravel ----------
{const P=EMB;if(EMBUTIDA){
 const st=document.createElement('style');st.textContent='#hd,#zoom,#card,#bar{display:none!important}';document.head.append(st);
 setTimeout(()=>{const n=[...document.querySelectorAll('#acts button')].find(b=>b.getAttribute('aria-pressed')==='true'&&b.textContent.trim()==='Nomes');if(n)n.click();
  if(P.has('x'))C.flyTo(+P.get('x'),+(P.get('h')||20),+(P.get('span')||50))},60)}}
