// Templo Zenko-ji (Nagano) em corte. Prédios em escala; o caminho de 460 m está encurtado.
// x cresce do portão Niomon para o norte; h = 0 é o caminho de pedras.
const C=Cena,{g,T,R,rr,pick,cl,lerp,mix,B,dk,txt,walk,wait,look,stairs,path}=C;
const EMB=new URLSearchParams(location.hash.slice(1)),EMBUTIDA=EMB.has('embed');

// ---------- 1. ANDARES ----------
// Pavilhão principal: 24 m de frente, 54 m de fundo, cerca de 27 m de altura (1707).
const H0=0,HX=6,HZ=60; // início e fim do pavilhão
const F={rua:{h:0,a:-230,b:120},sanmon:{h:10.6,a:-49,b:-35},hondo:{h:2,a:HX+1,b:HZ-1},tunel:{h:-3.4,a:38,b:54}};
const CORES={madeira:'#6e4a32',madeira2:'#55382a',casca:'#4a3a33',pedra:'#a9a294',ouro:'#d0a640',branco:'#efe8da',verde:'#3f6e5a'};

// ---------- 2. DESENHO ----------
const ROOFS=[];
function telhado(x1,x2,h,alto,beiral,cor,borda){
 ROOFS.push([x1,x2,h,alto,beiral]);
 g.fillStyle=dk(cor);g.beginPath();g.moveTo(x1-beiral,-h-alto*.22);
 g.quadraticCurveTo(x1-beiral*.2,-h+alto*.05,x1+(x2-x1)*.2,-h-alto*.6);g.lineTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.2,-h-alto*.6);
 g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.22);g.lineTo(x2+beiral,-h);g.lineTo(x1-beiral,-h);g.fill();
 if(borda)B(x1-beiral,h,x2-x1+2*beiral,.3,borda);
 g.fillStyle=dk(mix(cor,'#000000',.22));g.beginPath();g.moveTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.2,-h-alto*.6);g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.22);g.lineTo(x2+beiral,-h);g.lineTo(x1+(x2-x1)*.5,-h);g.fill()}
const parede=(x,h,w,t,c)=>B(x,h,w,t,C.inside(c));
const corte=(x,h,w,t=.4)=>B(x,h-t,w,t,dk('#d9d2c3',-.1));
function misulas(x1,x2,h,cor){if(C.cam.z<3)return B(x1,h,x2-x1,.6,dk(cor));for(let x=x1;x<x2;x+=1)B(x,h,.8,.6,dk(cor))}

const ARV=[];for(let x=-600;x<600;x+=rr(6,11))if(x<-235||x>125)ARV.push([x,rr(12,24),rr(3,5),pick(['#4f6a52','#5a7558','#47614c'])]);
const LOJAS=[];for(let x=-104;x<-58;x+=rr(5.5,7.5))LOJAS.push([x,rr(4.5,6),pick(['#7a4a2c','#5e4636','#8a5a3a']),pick(['おやき','そば','七味','数珠','甘味','土産'])]);
function arvore(x,h,r,c){B(x-.3,0,.6,h*.4,dk('#3e2c20'));g.fillStyle=dk(c);g.beginPath();g.ellipse(x,-h*.68,r,h*.36,0,0,T);g.fill()}

function ground(){
 g.fillStyle=dk('#6d5d4b');g.fillRect(-800,0,1600,300);
 g.fillStyle=dk('#5a4c3d');g.fillRect(-800,9,1600,300);
 for(const[x,h,r,c]of ARV)arvore(x,h,r,c);
 // caminho de pedras (7.777 lajes, diz a tradição)
 B(-230,-.3,350,.3,dk('#b9b2a2'));if(C.cam.z>5){g.strokeStyle=dk('#9d9688');g.lineWidth=.04;g.beginPath();for(let x=-230;x<120;x+=1.2){g.moveTo(x,0);g.lineTo(x,.3)}g.stroke()}
 // túnel escuro da Okaidan-meguri sob o altar
 B(F.tunel.a-3,F.tunel.h-.4,F.tunel.b-F.tunel.a+6,4.4,dk('#3a2f28'));B(F.tunel.a-2.6,F.tunel.h,F.tunel.b-F.tunel.a+5.2,2.6,'#0b0907');
 // escadas do túnel
 g.fillStyle=dk('#4a3a2c');for(let i=0;i<8;i++){g.fillRect(F.tunel.a-2.6+i*.32,-(F.hondo.h-i*.68),.34,.68*(i+1)-.2)}}

function niomon(x){ // portão dos guardiões (reconstruído em 1918)
 parede(x-7,0,14,8.5,'#5a3a2a');for(const k of[-7,-3,3,6.6])B(x+k,0,.45,8.5,dk(CORES.madeira));
 B(x-1.6,0,3.2,6.5,dk('#1d1712'));
 // guardiões nas laterais (silhuetas, ilustrativas)
 for(const k of[-5,5]){B(x+k-.9,0,1.8,.4,dk('#3a2a20'));g.fillStyle=C.inside('#8a4a32');g.fillRect(x+k-.7,-5.4,1.4,5);C.disc(x+k,5.8,.55,C.inside('#8a4a32'))}
 misulas(x-7.6,x+7.6,8.5,'#4a3426');telhado(x-7.4,x+7.4,9.1,4.6,3,CORES.casca,'#2f2420');txt('仁王門',x,7.3,.8,'#f3e7c8')}
function sanmon(x1,x2){ // portão de dois andares (1750); o andar de cima é aberto à visita
 const w=x2-x1,m=(x1+x2)/2;
 for(let k=0;k<=5;k++)B(x1+k*w/5-.35,0,.7,8.6,dk(CORES.madeira));
 B(x1,0,w,.5,dk(CORES.pedra));misulas(x1-.6,x2+.6,8.6,'#4a3426');telhado(x1-.4,x2+.4,9.2,2.4,3.4,CORES.casca,null);
 // andar de cima, em corte
 parede(x1+.6,F.sanmon.h,w-1.2,4.6,'#d9c8a8');corte(x1+.6,F.sanmon.h,w-1.2);B(x1-1.2,F.sanmon.h,w+2.4,.25,dk(CORES.madeira2));
 for(let k=0;k<=8;k++)B(x1-1.2+k*(w+2.4)/8,F.sanmon.h,.12,1.1,dk(CORES.madeira2));B(x1-1.2,F.sanmon.h+1.05,w+2.4,.12,dk(CORES.madeira2));
 // estátuas no andar de cima (ilustrativas)
 for(let k=0;k<5;k++){const sx=x1+3+k*(w-6)/4;B(sx-.4,F.sanmon.h,.8,.4,C.inside('#6b4a2c'));C.disc(sx,F.sanmon.h+1.5,.45,C.inside(CORES.ouro));B(sx-.3,F.sanmon.h+.4,.6,1,C.inside(CORES.ouro))}
 misulas(x1-.6,x2+.6,F.sanmon.h+4.6,'#4a3426');telhado(x1-.6,x2+.6,F.sanmon.h+5.2,6.2,3.8,CORES.casca,'#2f2420');
 // placa com o 'pombo' escondido nas letras
 B(m-1.5,F.sanmon.h+5.6,3,3.4,dk('#2b2018'));txt('善光寺',m,F.sanmon.h+7.3,.75,'#e8c870');
 // escada interna (estreita e íngreme)
 C.line([[x1+1,0],[x1+3.6,F.sanmon.h]],.25,dk(CORES.madeira2))}
function jokoro(x){ // grande incensário diante do pavilhão
 const c=dk('#3e3b34');B(x-1.6,0,3.2,.5,c);B(x-1.2,.5,2.4,1.6,c);telhado(x-1.3,x+1.3,2.3,1.2,.9,'#3e3b34',null);B(x-.2,3.5,.4,.8,c);
 for(let i=0;i<4;i++){const t=(C.time*.35+i/4)%1;g.globalAlpha=(1-t)*.35;C.disc(x+Math.sin(C.time+i)*.6*t,2.4+t*7,.5+t*1.6,'#d8d4cc');g.globalAlpha=1}}
function hondo(){ // pavilhão principal em corte: gejin, naijin, naijinjin
 const a=HX,b=HZ,h=F.hondo.h,w=b-a;
 B(a-2,0,w+4,h,dk('#8f887b'));B(a-3,0,1,h,dk('#7d776b'));
 // degraus da frente
 g.fillStyle=dk('#9d9688');for(let i=0;i<4;i++)g.fillRect(a-5+i,-(i+1)*.5,1.05,(i+1)*.5);
 // paredes e colunas
 parede(a,h,w,10,'#e8dcc4');
 const z1=a+16,z2=a+34; // limites: gejin | naijin (150 tatamis) | naijinjin
 parede(a,h,16,10,'#e4d6ba');parede(z1,h,18,10,'#efe3c9');parede(z2,h,b-z2,10,'#d7b878');
 for(let x=a;x<=b;x+=3)B(x-.25,h,.5,10,dk(CORES.madeira));
 // tatamis
 if(C.cam.z>3){for(let x=z1;x<z2;x+=1.8)B(x,h,1.7,.12,C.inside('#c9b77a'))}
 // gejin: incenso e estátua de Binzuru (ilustrativa)
 B(a+5,h,1.4,.8,C.inside('#7a5a3a'));C.disc(a+5.7,h+1.6,.5,C.inside('#8a6a4a'));B(a+5.2,h+.8,1,1,C.inside('#8a6a4a'));
 // naijinjin: altar dourado e dosséis
 const alt=dk(CORES.ouro);B(z2+3,h,14,1.2,C.inside('#8a6a3a'));
 for(let k=0;k<3;k++){B(z2+4+k*4.4,h+1.2,3,3.4,C.inside(k===0?'#e2b850':'#caa040'))}
 for(let k=0;k<5;k++){const x=z2+2+k*3.6;C.line([[x,h+10],[x,h+8.2]],.06,alt);g.fillStyle=C.inside('#e2b850');g.beginPath();g.moveTo(x-1,-(h+8.2));g.lineTo(x+1,-(h+8.2));g.lineTo(x+.7,-(h+7.2));g.lineTo(x-.7,-(h+7.2));g.fill()}
 // ruridan: o altar onde fica a imagem secreta (nunca mostrada)
 B(z2+.8,h,1.6,1.6,C.inside('#3a2a1e'));
 // telhados: mokoshi e o grande telhado de casca de cipreste
 corte(a,h+10,w);misulas(a-.8,b+.8,h+10,'#4a3426');
 telhado(a-.6,b+.6,h+10.6,2,4,CORES.casca,'#2f2420');
 // corpo do telhado principal até ~27 m
 g.fillStyle=dk('#5e4a40');g.beginPath();g.moveTo(a+3,-(h+12.4));g.lineTo(a+12,-(h+20));g.lineTo(a+w/2,-27);g.lineTo(b-12,-(h+20));g.lineTo(b-3,-(h+12.4));g.fill();
 g.fillStyle=dk(CORES.casca);g.beginPath();g.moveTo(a-3,-(h+12));g.quadraticCurveTo(a+4,-(h+13),a+10,-(h+19.4));g.lineTo(a+w/2,-27);g.lineTo(b-10,-(h+19.4));g.quadraticCurveTo(b-4,-(h+13),b+3,-(h+12));g.lineTo(b+3,-(h+12.6));g.lineTo(a-3,-(h+12.6));g.fill();
 B(a+w/2-6,25.6,12,.5,dk('#2f2420'));
 // interior do sótão em corte (vigas)
 if(C.cam.z>3){g.strokeStyle=dk('#4a3426');g.lineWidth=.25;g.beginPath();for(let x=a+8;x<b-8;x+=4){g.moveTo(x,-(h+12.8));g.lineTo(x,-(h+12.8+Math.max(0,8-Math.abs(x-(a+w/2))*.25)))}g.stroke()}
 txt('外陣',a+8,h+8.4,.9,'#5a3a2a');txt('内陣',z1+9,h+8.4,.9,'#5a3a2a');txt('内々陣',z2+12,h+8.4,.9,'#5a3a2a')}
function kyozo(x){ // depósito de sutras (1759): estante octogonal giratória de 6 m
 parede(x-6,0,12,7.4,'#e4d6ba');B(x-6,0,12,.6,dk(CORES.pedra));
 const r=(C.time*.25)%1,cx=x;B(cx-2.4,.6,4.8,6,C.inside('#b2452c'));
 for(let k=0;k<4;k++){const px=cx-2.4+((k/4+r)%1)*4.8;B(px-.08,.6,.16,6,C.inside(CORES.ouro))}
 misulas(x-6.6,x+6.6,7.4,'#4a3426');telhado(x-6.4,x+6.4,8,5,2.6,CORES.casca,'#2f2420')}
function sino(x){B(x-2.4,0,4.8,.5,dk(CORES.pedra));for(const k of[-2,1.6])B(x+k,0,.4,5.6,dk(CORES.madeira));const bz=dk('#5b4a32');B(x-.7,3.2,1.4,1.8,bz);telhado(x-2.6,x+2.6,5.6,2.4,1.4,CORES.casca,null)}
function back(){
 ROOFS.length=0;
 C.glow(HX+28,14,46,.2);C.glow(-42,12,20,.18);
 for(const[x,hh,c,s]of LOJAS){parede(x,0,4.8,hh,c==='#7a4a2c'?'#efe2c6':'#e8dcc4');B(x+.4,0,4,2.4,C.inside('#f4d79a'));telhado(x-.2,x+5,hh,1.2,.6,'#3c3a38',null);if(C.cam.z>6)txt(s,x+2.4,hh-1,.55,'#5a3a2a')}
 niomon(-120);sanmon(-52,-32);sino(-18);jokoro(-4);hondo();kyozo(84);
 // seis jizos na lateral (ilustrativos)
 for(let k=0;k<6;k++){const x=-150+k*1.4;B(x-.35,0,.7,.4,dk('#8f8a80'));B(x-.28,.4,.56,1.3,dk('#9b968b'));C.disc(x,2,.3,dk('#9b968b'));B(x-.32,1.4,.64,.35,dk('#b5332a'))}}

// ---------- escuridão do túnel (por cima das pessoas) ----------
function front(){
 const t=F.tunel;g.fillStyle='rgba(5,4,3,.86)';g.fillRect(t.a-2.6,-(t.h+2.6),t.b-t.a+5.2,2.6);
 // a 'chave do paraíso' na parede: só um brilho
 const kx=(t.a+t.b)/2+2;C.glow(kx,t.h+1.1,1.4,.5);B(kx-.2,t.h+1,.4,.2,'#c9a040');
 if(neve>.01){g.globalAlpha=neve;g.fillStyle='#fbfcff';for(const[x1,x2,h,a,b]of ROOFS){const w=x2-x1;g.beginPath();g.moveTo(x1-b*.5,-h-a*.3);g.lineTo(x1+w*.2,-h-a*.6);g.lineTo(x1+w*.5,-h-a);g.lineTo(x2-w*.2,-h-a*.6);g.lineTo(x2+b*.5,-h-a*.3);g.lineTo(x2+b*.5,-h-a*.3+.35);g.lineTo(x2-w*.2,-h-a*.6+.35);g.lineTo(x1+w*.5,-h-a+.4);g.lineTo(x1+w*.2,-h-a*.6+.35);g.lineTo(x1-b*.5,-h-a*.3+.35);g.fill()}g.globalAlpha=1}}

// ---------- neve e o-asaji ----------
let neve=0,neveOn=false,asa=0,asaOn=false,t0=0;
const FLOCOS=[];for(let i=0;i<240;i++)FLOCOS.push([rr(-260,160),rr(0,60),rr(.6,1.4)]);
function topo(){
 if(neve>.01){g.fillStyle='#ffffff';g.globalAlpha=.85*neve;for(const f of FLOCOS){const x=f[0]+Math.sin(C.time*.5+f[1])*1.5,h=((f[1]-C.time*f[2]*1.6)%60+60)%60;g.fillRect(x,-h,.16,.16)}g.globalAlpha=1}
 if(asa>.01){ // o sumo sacerdote passa e toca a cabeça dos fiéis com o rosário (ilustrativo)
  const x=-110+((C.time-t0)*1.1%110);g.globalAlpha=asa;
  for(let i=0;i<5;i++){const px=x-i*1.8;if(px>-2)continue;B(px-.3,0,.6,1.3,i===0?'#c8a24a':'#3a2f2a');C.disc(px,1.55,.22,'#e6c39c');if(i===0){B(px-.6,1.7,1.2,.6,'#8a2a2a')}}
  for(let k=0;k<10;k++){const px=x+2+k*1.1;if(px>-2)break;B(px-.3,0,.6,.7,'#4a5a6a');C.disc(px,.95,.22,'#e6c39c')}
  g.globalAlpha=1}}

// ---------- 3. PESSOAS ----------
const N1=['Aiko','Haruto','Yui','Ren','Sakura','Sota','Mei','Kenji','Naomi','Daiki','Hana','Takumi','Emi','Yuto','Rina','Ana','Pedro','Julia','Tom','Lena'];
const N2=['Tanaka','Sato','Suzuki','Mori','Kobayashi','Ito','Abe','Yamada','Ogawa','Fujita'];
const sobeHondo=()=>stairs('rua',HX-5,'hondo',HX+1,'Subindo os degraus do pavilhão'),desceHondo=()=>stairs('hondo',HX+1,'rua',HX-5,'Descendo do pavilhão');
const desceTunel=()=>path([[F.tunel.a-2.4,F.hondo.h],[F.tunel.a-.4,-1],[F.tunel.a+.6,F.tunel.h]],'tunel','Descendo para o escuro total');
const sobeTunel=()=>path([[F.tunel.b+.6,-1],[F.tunel.b-1,F.hondo.h]],'hondo','Voltando para a luz');
function plan(a){
 if(a.fl==='rua'){const q=[walk(rr(-225,-130),pick(['Chegando pela rua Chuo-dori','Comendo uma oyaki','Procurando a loja de shichimi'])),walk(-120+rr(-1,1),'Passando pelo Niomon')];
  if(R()<.6)q.push(walk(rr(-100,-62)),wait(rr(3,8),pick(['Escolhendo uma oyaki de nozawana','Provando soba','Comprando um amuleto de lembrança'])));
  if(R()<.35)q.push(walk(-50),...stairs('rua',-50,'sanmon',-46,'Subindo a escada íngreme do Sanmon'),...look('sanmon',2,['Olhando a cidade de cima','Procurando os pombos na placa']),walk(-46),...stairs('sanmon',-46,'rua',-50,'Descendo com cuidado'));
  q.push(walk(-42+rr(-6,6)),walk(-4+rr(-1.5,1.5)),wait(rr(3,6),'Puxando a fumaça do incenso'),...sobeHondo(),walk(rr(HX+3,HX+12)),wait(rr(4,8),pick(['Rezando no gejin','Tocando a estátua de Binzuru','Jogando uma moeda na caixa'])));
  if(R()<.6)q.push(walk(rr(HX+18,HX+30)),wait(rr(4,9),'Sentado no tatami do naijin'),walk(F.tunel.a-2.4),desceTunel(),walk(F.tunel.a+4,'Tateando a parede no escuro'),walk((F.tunel.a+F.tunel.b)/2+2,'Procurando a chave do paraíso'),wait(rr(1,3),'Encontrou a chave!'),walk(F.tunel.b+.4,'Seguindo a parede até a saída'),sobeTunel());
  q.push(walk(HX+1),...desceHondo());
  if(R()<.4)q.push(walk(84+rr(-3,3)),wait(rr(3,6),'Girando a estante de sutras'));
  q.push(walk(-226,'Voltando para a estação'),wait(rr(20,60),'Longe daqui'));return q}
 if(a.fl==='sanmon')return[walk(-46),...stairs('sanmon',-46,'rua',-50)];
 if(a.fl==='tunel')return[walk(F.tunel.b+.4),sobeTunel()];
 return[walk(HX+1),...desceHondo()]}

// ---------- 4. LUGARES ----------
const spots=[
{name:'Caminho de pedras',x:-150,h:10,span:36,side:'right',sub:'Nakamise-dori',text:'O caminho até o templo tem cerca de 460 m, calçado com lajes de pedra; a tradição diz que são 7.777. Aqui ele está encurtado. As lojas vendem oyaki, soba e o shichimi da casa Yawataya Isogoro.'},
{name:'Niomon',x:-120,h:9,span:22,side:'right',sub:'O portão dos guardiões',text:'O portão atual foi reconstruído em 1918. Dois guardiões vigiam a entrada; as figuras desenhadas aqui são silhuetas ilustrativas.'},
{name:'Sanmon',x:-42,h:14,span:30,side:'right',sub:'Portão de dois andares, de 1750',text:'O andar de cima é aberto à visita por uma escada estreita. Na placa com o nome do templo, as letras escondem cinco pombos, segundo a tradição. As estátuas desenhadas lá dentro são ilustrativas.'},
{name:'Incensário',x:-4,h:5,span:14,side:'right',sub:'Jokoro',text:'Os visitantes puxam a fumaça para o corpo antes de entrar, para se purificar.'},
{name:'Pavilhão principal',x:HX+27,h:15,span:40,side:'right',sub:'Tesouro Nacional, de 1707',text:'Tem cerca de 24 m de frente, 54 m de fundo e 27 m de altura, com 108 colunas. O telhado de casca de cipreste é um dos maiores do Japão. Por dentro: gejin (aberto a todos), naijin (cerca de 150 tatamis) e naijinjin, com o altar.'},
{name:'Altar e imagem secreta',x:HX+46,h:7,span:16,side:'right',sub:'Ninguém vê o original',text:'A imagem principal do templo é secreta e nunca é mostrada. A cada sete anos, uma cópia é exposta na cerimônia Gokaicho. O altar dourado desenhado é ilustrativo.'},
{name:'Okaidan-meguri',x:46,h:-1,span:10,side:'right',sub:'O túnel escuro sob o altar',text:'Um corredor em escuridão total passa sob o altar. Os visitantes seguem a parede com a mão direita até tocar a "chave do paraíso", que promete a salvação. O percurso leva menos de 5 minutos.'},
{name:'Depósito de sutras',x:84,h:6,span:16,side:'right',sub:'Kyozo, de 1759',text:'Guarda uma estante octogonal de cerca de 6 m e 5 toneladas com 6.771 volumes de sutras. Girá-la uma vez equivale, diz a tradição, a ler todos eles.'}];

// ---------- 5. COMEÇO ----------
C.start({floors:F,hours:[5.5,20.5],startHour:14.6,sunset:16.6,plan,ground,back,front,top:topo,spots,count:120,names:[N1,N2],focus:1,
 fit:{x:-20,h:[-6,34]},bounds:{x:[-250,140],h:[-8,90]},rulerMax:EMBUTIDA?-1e9:40,city:false,cloudH:[50,100],cloudScale:.7,
 horizon(c3){g.fillStyle=c3('#8a9cb0','#b28a96','#232b48');g.beginPath();g.moveTo(-700,0);g.quadraticCurveTo(-500,-60,-300,-52);g.quadraticCurveTo(-150,-44,0,-80);g.quadraticCurveTo(150,-110,300,-60);g.quadraticCurveTo(480,-30,700,0);g.fill();
  g.fillStyle=c3('#e9eef3','#f2d6d4','#5a6488');g.beginPath();g.moveTo(-40,-74);g.lineTo(0,-80);g.quadraticCurveTo(40,-92,80,-100);g.lineTo(100,-96);g.quadraticCurveTo(60,-86,20,-76);g.fill()},
 sky:{top:['#86b4d8','#e08a6a','#0f1530'],low:['#dce8ee','#f4c49a','#2a2f55']},
 spawn:i=>({fl:'rua',x:rr(-225,-130)}),
 staff:[{name:'Ryoko Ishida',role:'Monja, balcão do naijin',fl:'hondo',post:[HX+15,HX+17],says:['Vendendo a entrada do naijin','Explicando o túnel escuro'],c:'#3a2f2a'},
  {name:'Shinjo Abe',role:'Sacerdote',fl:'hondo',post:[HX+20,HX+32],says:['Recitando sutras','Batendo o mokugyo'],c:'#c8a24a'},
  {name:'Taro Mori',role:'Vendedor de oyaki',fl:'rua',post:[-92,-88],says:['Assando oyaki na chapa','Chamando os clientes'],c:'#2c4a7a'},
  {name:'Keiko Suzuki',role:'Loja de shichimi',fl:'rua',post:[-74,-70],says:['Misturando pimentas na hora'],c:'#b5332a'},
  {name:'Genta Ogawa',role:'Zelador',fl:'rua',post:[-30,-10],says:['Varrendo as folhas de ginkgo'],c:'#55382a'},
  {name:'Hiro Sato',role:'Guarda do Sanmon',fl:'sanmon',post:[-46,-38],says:['Lembrando de tirar os sapatos'],c:'#2c4a7a'}],
 update(dt){neve+=((neveOn?1:0)-neve)*Math.min(1,dt*1.5);asa+=((asaOn?1:0)-asa)*Math.min(1,dt*2)},
 actions:[{id:'neve',label:'Neve',toggle:true,run(v){neveOn=v}},
  {id:'asaji',label:'Missa da manhã',toggle:true,run(v){asaOn=v;t0=C.time;if(v){C.setHour(6);C.flyTo(-60,8,30)}}},
  {id:'noite',label:'Noite',run(){C.setHour(C.hour<17?18.5:14.6)}}]});

// ---------- modo embutido (#embed): sem interface, para usar como fundo no app toTravel ----------
{const P=EMB;if(EMBUTIDA){
 const st=document.createElement('style');st.textContent='#hd,#zoom,#card,#bar{display:none!important}';document.head.append(st);
 setTimeout(()=>{const n=[...document.querySelectorAll('#acts button')].find(b=>b.getAttribute('aria-pressed')==='true'&&b.textContent.trim()==='Nomes');if(n)n.click();
  if(P.has('x'))C.flyTo(+P.get('x'),+(P.get('h')||20),+(P.get('span')||50))},60)}}
