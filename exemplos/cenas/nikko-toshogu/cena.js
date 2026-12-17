// Santuário Toshogu (Nikko) em corte. Prédios em escala; distâncias entre eles encurtadas.
// x cresce subindo a encosta; h = 0 é a avenida de cedros na entrada.
const C=Cena,{g,T,R,rr,pick,cl,lerp,mix,B,dk,txt,walk,wait,look,stairs,path}=C;
const EMB=new URLSearchParams(location.hash.slice(1)),EMBUTIDA=EMB.has('embed');

// ---------- 1. ANDARES (terraços) ----------
const F={rua:{h:0,a:-262,b:-128},t1:{h:4,a:-118,b:12},t2:{h:8,a:24,b:106},oku:{h:40,a:160,b:214}};
const SUBIDA=[[106,8],[112,11],[118,14.4],[124,17.8],[130,21.2],[136,24.6],[142,28],[148,31.4],[154,34.8],[160,40]]; // 207 degraus, simplificados

// cores
const SHU='#b5332a',SHU2='#8f241e',SUMI='#1f1b19',OURO='#d2a12c',GOFUN='#efe9dc',TELHA='#2e3536',VERDE='#3f6e5a',PEDRA='#9b968b',MADEIRA='#8a6646';

// ---------- 2. DESENHO: ajudantes ----------
// telhado curvo japonês: base em h, de x1 a x2, beiral sobe nas pontas
function telhado(x1,x2,h,alto,beiral,cor,borda){
 g.fillStyle=dk(cor);g.beginPath();g.moveTo(x1-beiral,-h-alto*.25);
 g.quadraticCurveTo(x1-beiral*.2,-h+alto*.05,x1+ (x2-x1)*.18,-h-alto*.55);
 g.lineTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.18,-h-alto*.55);
 g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.25);g.lineTo(x2+beiral,-h);g.lineTo(x1-beiral,-h);g.fill();
 if(borda)B(x1-beiral,h,x2-x1+2*beiral,.25,borda);
 g.fillStyle=dk(mix(cor,'#000000',.25));g.beginPath();g.moveTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.18,-h-alto*.55);g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.25);g.lineTo(x2+beiral,-h);g.lineTo(x1+(x2-x1)*.5,-h);g.fill()}
// mísulas coloridas (kumimono) sob o beiral
function misulas(x1,x2,h,cor){if(C.cam.z<3)return B(x1,h,x2-x1,.6,cor);for(let x=x1;x<x2;x+=.9){B(x,h,.7,.6,cor);B(x+.1,h+.6,.5,.2,OURO)}}
const parede=(x,h,w,t,c)=>B(x,h,w,t,C.inside(c));
const corte=(x,h,w,t=.35)=>B(x,h-t,w,t,dk('#d9d2c3',-.1)); // laje cortada

// ---------- árvores e terreno (pré-sorteados) ----------
const CEDROS=[];for(let x=-600;x<640;x+=rr(5,9)){const longe=Math.abs(x+40)<170&&Math.abs(x+40)>3;CEDROS.push([x,rr(26,42),rr(2.2,3.4),pick(['#4d6b5a','#557461','#48655a','#5b7a68'])])}
const MOMIJI=[];for(const x of[-140,-123,-64,-2,16,46,100,152,168,222,236])MOMIJI.push([x+rr(-2,2),rr(5,8)]);
function solo(x){if(x<-125)return 0;if(x<-118)return lerp(0,4,(x+125)/7);if(x<14)return 4;if(x<24)return lerp(4,8,(x-14)/10);if(x<106)return 8;if(x<160)return lerp(8,40,(x-106)/54);if(x<230)return 40;return 40+(x-230)*.55}
function cedro(x,h,r,c){const b=solo(x);B(x-.3,b,.6,h*.35,dk('#3e2c20'));g.fillStyle=c;g.beginPath();g.moveTo(x,-b-h);const n=7;for(let i=1;i<=n;i++){const t=i/n,w=r*(.25+.75*t);g.lineTo(x+w,-b-h+h*.78*t-h*.03);g.lineTo(x+w*.7,-b-h+h*.78*t)}g.lineTo(x-r*.7,-b-h*.22);for(let i=n;i>=1;i--){const t=i/n,w=r*(.25+.75*t);g.lineTo(x-w*.7,-b-h+h*.78*t);g.lineTo(x-w,-b-h+h*.78*t-h*.03)}g.fill()}
function momiji(x,h){const b=solo(x);B(x-.2,b,.4,h*.45,dk('#4a3426'));const cs=['#c8462a','#d9702c','#b8322a'];for(let k=0;k<3;k++){g.fillStyle=dk(cs[k]);g.beginPath();g.arc(x+(k-1)*h*.18,-b-h*.62-(k%2)*h*.12,h*.28,0,T);g.fill()}}

function ground(){
 // encosta
 g.fillStyle=dk('#6d5a45');g.beginPath();g.moveTo(-700,0);for(let x=-700;x<=700;x+=2)g.lineTo(x,-solo(x));g.lineTo(700,300);g.lineTo(-700,300);g.fill();
 g.fillStyle=dk('#5a4a39');g.beginPath();g.moveTo(-700,6);for(let x=-700;x<=700;x+=4)g.lineTo(x,-solo(x)+6);g.lineTo(700,300);g.lineTo(-700,300);g.fill();
 // cedros atrás de tudo
 for(const[x,h,r,c]of CEDROS)cedro(x,h,r,dk(c));
 // muros de pedra (ishigaki) nos degraus dos terraços
 const muro=(x,a,b)=>{B(x-1.5,a,3,b-a,dk(PEDRA));if(C.cam.z>4){g.strokeStyle=dk('#7d786d');g.lineWidth=.08;for(let h=a;h<b;h+=.7){g.beginPath();g.moveTo(x-1.5,-h);g.lineTo(x+1.5,-h);g.stroke()}}};
 muro(-119.5,0,4);muro(22.5,4,8);
 // escadas de pedra
 const degraus=(x1,h1,x2,h2,n)=>{g.fillStyle=dk('#a8a397');for(let i=0;i<n;i++){const x=lerp(x1,x2,i/n),h=lerp(h1,h2,(i+1)/n);g.fillRect(x,-h,(x2-x1)/n+.05,h-lerp(h1,h2,0)+.01)}};
 degraus(-128,0,-118,4,8);degraus(12,4,24,8,8);
 g.fillStyle=dk('#a8a397');g.beginPath();g.moveTo(SUBIDA[0][0],-SUBIDA[0][1]);for(const[x,h]of SUBIDA)g.lineTo(x,-h);g.lineTo(160,-8);g.lineTo(106,-8);g.fill();
 if(C.cam.z>3){g.strokeStyle=dk('#7d786d');g.lineWidth=.05;g.beginPath();for(let i=0;i<60;i++){const t=i/60,x=lerp(106,160,t),h=lerp(8,40,t);g.moveTo(x,-h);g.lineTo(x+.9,-h)}g.stroke()}
 // corrimão da subida
 C.line(SUBIDA.map(([x,h])=>[x,h+1.1]),.12,dk('#6b5a48'));
 // cascalho dos terraços
 B(-118,3.7,130,.3,dk('#cfc8b8'));B(24,7.7,82,.3,dk('#cfc8b8'));B(160,39.7,54,.3,dk('#cfc8b8'));B(-262,-.3,134,.3,dk('#b9b2a2'));
 // lanternas de pedra
 for(const x of[-112,-92,-60,-6,30,48,98,166])lanternaPedra(x,solo(x));
 for(const[x,h]of MOMIJI)momiji(x,h)}
function lanternaPedra(x,h){const c=dk('#8f8a80');B(x-.5,h,1,.35,c);B(x-.15,h+.35,.3,1.1,c);B(x-.45,h+1.45,.9,.55,C.lit>.2?mix(c,'#ffcf7a',C.lit):c);g.fillStyle=c;g.beginPath();g.moveTo(x-.75,-h-2);g.lineTo(x,-h-2.5);g.lineTo(x+.75,-h-2);g.fill()}

// ---------- prédios ----------
function torii(x,h){ // Ishidorii: 9,2 m, vão de 6,7 m entre pilares
 const c=dk('#a19b8f'),s=dk('#857f74');
 B(x-3.35-.55,h,1.1,8,c);B(x+3.35-.55,h,1.1,8,c);B(x-3.6-.3,h,.3,8,s);
 B(x-4.6,h+6.6,9.2,.6,c); // nuki
 g.fillStyle=c;g.beginPath();g.moveTo(x-5.6,-h-8.6);g.quadraticCurveTo(x,-h-8.1,x+5.6,-h-8.6);g.lineTo(x+5.9,-h-9.4);g.quadraticCurveTo(x,-h-8.8,x-5.9,-h-9.4);g.fill(); // kasagi
 B(x-.5,h+6.9,1,1.4,s);}
function pagode(x,h){ // 36 m, cinco andares; pilar central suspenso
 const P=[];let y=h+1.2;B(x-5,h,10,1.2,dk('#a8a397'));
 for(let i=0;i<5;i++){const w=6.6-i*.55;P.push([y,w]);y+=4.4}
 const topo=y;
 // corpo: interior em corte (andares vazios com vigas)
 for(let i=0;i<5;i++){const[yy,w]=P[i];parede(x-w/2,yy,w,3.2,i===0?'#f1e3c8':'#e9d6b8');B(x-w/2,yy,.35,3.2,dk(SHU));B(x+w/2-.35,yy,.35,3.2,dk(SHU));
  for(const k of[-1,1])B(x+k*w*.25-.12,yy,.24,3.2,dk(SHU2));
  misulas(x-w/2-.6,x+w/2+.6,yy+3.2,i<4?'#3d7a6a':'#356a8a');
  telhado(x-w/2-.3,x+w/2+.3,yy+3.8,1.5,2.9,TELHA,OURO);corte(x-w/2,yy+.35,w)}
 // primeiro andar: os 12 signos do zodíaco no friso
 if(C.cam.z>5)for(let k=0;k<12;k++){g.fillStyle=dk(['#d2a12c','#3d7a6a','#b5332a'][k%3]);g.fillRect(x-3.1+k*.52,-h-4.25,.42,.35)}
 // pilar central: pendurado do 4º andar, termina 10 cm acima da pedra
 const pc=mix('#c49a62','#ffd79a',C.lit*.5);B(x-.3,h+1.3,.6,topo-h-1.3+1.5,dk(pc));
 if(C.cam.z>6){B(x-.6,P[3][0]+1.4,1.2,.25,dk('#4b3a2c'));for(const k of[-1,1])C.line([[x+k*.55,P[3][0]+1.5],[x+k*1.8,P[3][0]+2.8]],.1,dk('#4b3a2c'));B(x-.5,h+1.2,1,.05,'#ffe26b')}
 // sorin (pináculo de bronze)
 B(x-.25,topo+1,.5,7.4,dk('#6b5a3a'));for(let k=0;k<9;k++)B(x-.75+k*.03,topo+2+k*.6,1.5-k*.06,.18,dk(OURO));C.disc(x,topo+8.5,.45,dk(OURO))}
function omotemon(x,h){ // portão de entrada com dois guardiões (imagens aproximadas)
 const w=9;parede(x-w/2,h,w,6.5,'#d9c9a8');B(x-1.6,h,3.2,5,dk('#3b2a22'));for(const k of[-1,1]){B(x+k*3.1-1,h+.3,2,3.6,dk('#5a6b8a'));C.disc(x+k*3.1,h+4.4,.55,dk('#c98a5a'))}
 for(const k of[-4.5,-1.8,1.8,4.5])B(x+k-.25,h,.5,6.5,dk(SHU));misulas(x-w/2-.5,x+w/2+.5,h+6.5,'#3d7a6a');telhado(x-w/2,x+w/2,h+7.1,2.6,2.4,TELHA,OURO)}
function estabulo(x,h){ // Shinkyusha: madeira sem pintura; 8 painéis de macacos
 const w=10;parede(x-w/2,h,w,3.6,'#c7a77a');for(let i=0;i<8;i++){B(x-w/2+.3+i*1.2,h+2.6,1.05,.85,dk('#3d7a6a'));if(C.cam.z>6){C.disc(x-w/2+.83+i*1.2,h+3,.22,dk('#8a5a3a'))}}
 B(x-w/2,h,.4,3.6,dk(MADEIRA));B(x+w/2-.4,h,.4,3.6,dk(MADEIRA));B(x-1.5,h+1.4,3,.3,dk('#5a4030'));telhado(x-w/2,x+w/2,h+3.6,2,1.6,'#4a4740',null);
 // cavalo sagrado (às vezes no estábulo)
 const cv=dk('#f3efe6');B(x+1.2,h+.9,2.2,.9,cv);B(x+3.1,h+1.6,.5,.9,cv);for(const k of[1.3,1.6,2.9,3.2])B(x+k,h,.18,.95,cv)}
function sanjinko(x,h){ // Sanjinko: depósito com os elefantes imaginados no frontão
 const w=16;parede(x-w/2,h,w,4.4,'#f0d9b5');B(x-w/2,h,w,.5,dk(SHU2));for(const k of[-8,-2.7,2.7,8])B(x+k-.25,h,.5,4.4,dk(SHU));
 // interior: arcas e estandartes da procissão
 for(let i=0;i<5;i++){B(x-6.8+i*2.9,h+.5,2.2,1.2,dk('#3b2a22'));B(x-6.8+i*2.9,h+1.7,2.2,.18,dk(OURO))}for(let i=0;i<4;i++)B(x-5.5+i*3.4,h+2.1,.08,2,dk('#6b5a48')),B(x-5.5+i*3.4,h+3.2,.9,.9,dk(['#f2efe6','#b5332a','#2c4a7a','#d2a12c'][i]));
 misulas(x-w/2-.4,x+w/2+.4,h+4.4,'#3d7a6a');telhado(x-w/2,x+w/2,h+5,2.4,1.8,TELHA,OURO);
 // elefantes no frontão (ilustrativos)
 if(C.cam.z>4)for(const k of[-1,1]){const ex=x+k*5,ey=h+4.7;g.fillStyle=dk('#d8d4cc');g.beginPath();g.ellipse(ex,-ey,.8,.45,0,0,T);g.fill();g.fillRect(ex+k*.6,-ey,.15*k,.6)}}
function yomeimon(x,h){ // 11,1 m de altura, 7 m de frente, 4,4 m de lado; 508 entalhes
 const w=7;
 parede(x-w/2,h,w,5.4,'#f3ecdf');B(x-1.3,h,2.6,4.2,dk('#2a2420')); // passagem
 for(const k of[-3.5,-1.75,1.75,3.5])B(x+k-.25,h,.5,5.4,dk(GOFUN)),C.cam.z>5&&B(x+k-.2,h+1,.4,3.2,dk('#e3dccd'));
 // andar de cima com sacada e entalhes
 misulas(x-w/2-.8,x+w/2+.8,h+5.4,'#3a7cb0');B(x-w/2-.8,h+6,w+1.6,.3,dk(SUMI));B(x-w/2,h+6.3,w,1.8,dk(GOFUN));
 if(C.cam.z>4){const cs=['#d2a12c','#3a7cb0','#3d7a6a','#b5332a','#efe9dc'];for(let i=0;i<14;i++)B(x-w/2+.15+i*.48,h+6.45,.38,1.5,dk(cs[i%5]))}
 B(x-w/2-.8,h+6.3,w+1.6,.15,dk(OURO));for(let i=0;i<=16;i++)B(x-w/2-.7+i*(w+1.4)/16,h+6.3,.08,.6,dk(SUMI));B(x-w/2,h+4.9,w,.5,dk(OURO));misulas(x-w/2-1,x+w/2+1,h+8.1,'#3d7a6a');telhado(x-w/2-.6,x+w/2+.6,h+8.7,2.4,2.4,TELHA,OURO);
 // ornamentos dourados no topo (11,1 m)
 for(const k of[-1,1])B(x+k*3.9-.2,h+10.3,.4,.8,dk(OURO));B(x-.3,h+10.4,.6,.7,dk(OURO))}
function karamon(x,h){ // portão chinês, branco com ouro; 611 entalhes
 const w=4;parede(x-w/2,h,w,4.2,'#f4efe5');B(x-.9,h,1.8,3.3,dk('#2a2420'));for(const k of[-2,2])B(x+k-.25,h,.5,4.2,dk(GOFUN));B(x-w/2,h+3.6,w,.6,dk(OURO));
 g.fillStyle=dk(TELHA);g.beginPath();g.moveTo(x-3,-h-4.6);g.quadraticCurveTo(x-1.5,-h-6.6,x,-h-5.4);g.quadraticCurveTo(x+1.5,-h-6.6,x+3,-h-4.6);g.lineTo(x+3,-h-4.2);g.lineTo(x-3,-h-4.2);g.fill();B(x-.2,h+5.6,.4,.6,dk(OURO))}
function haiden(x1,x2,h){ // pavilhão de oração + ishi-no-ma + santuário principal
 const a=x1,b=x2;
 // haiden (aberto ao público, em corte)
 parede(a,h,17,5.6,'#4a3a2a');B(a+.4,h+.5,16.2,4.6,C.inside('#c8a456'));
 for(let i=0;i<6;i++)B(a+1+i*2.7,h+1.2,2,3.4,C.inside(i%2?'#d9b55a':'#caa04a')); // portas douradas
 if(C.cam.z>4)for(let i=0;i<16;i++)B(a+.5+i*1,h+4.6,.85,.45,C.inside(['#3a7cb0','#3d7a6a','#b5332a','#d2a12c'][i%4])); // teto em caixotões
 B(a,h,17,.5,dk('#5a4030'));B(a+.2,h+.5,16.6,.15,dk('#c9b98a')); // tatame
 B(a+12,h+.5,2.4,1,dk(SHU));B(a+12.2,h+1.5,2,.15,dk(OURO)); // altar de oferendas
 // ishi-no-ma (corredor de pedra)
 parede(a+17,h,4,4.4,'#6b5a48');B(a+17,h,4,.4,dk(PEDRA));
 // honden (fechado; interior imaginado e escuro)
 parede(a+21,h,b-a-21,7,'#2a221d');for(let i=0;i<3;i++)B(a+22.5+i*2.6,h+1.5,1.8,3.4,dk('#3b2c22'));B(a+24,h+.8,5,.7,dk(OURO));
 for(const k of[a,a+17,a+21,b])B(k-.3,h,.6,k===a+17?4.4:k===b||k===a+21?7:5.6,dk(SUMI));
 misulas(a-.5,a+17.5,h+5.6,'#3a7cb0');telhado(a-.3,a+17.3,h+6.2,4.2,2.6,TELHA,OURO);
 misulas(a+20.5,b+.5,h+7,'#3a7cb0');telhado(a+20.6,b+.4,h+7.6,4.8,2.4,TELHA,OURO);telhado(a+16.6,a+21.4,h+4.4,1.2,.6,TELHA,null);
 corte(a,h+5.6,17);corte(a+21,h+7,b-a-21)}
function kairo(x1,x2,h){ // corredor colorido de 220 m (aqui só um trecho)
 for(const x of[x1,x2]){parede(x-1.5,h,3,3.3,'#f1e0c0');B(x-1.5,h+2.3,3,.9,dk('#3a7cb0'));telhado(x-1.6,x+1.6,h+3.3,1.2,.8,TELHA,null)}}
function sakashitamon(x,h){ // portão para o Okusha, com o gato dormindo por cima
 parede(x-1.8,h,3.6,3.6,'#efe9dc');B(x-.8,h,1.6,2.6,dk('#2a2420'));B(x-1.8,h+2.9,3.6,.6,dk(OURO));telhado(x-1.9,x+1.9,h+3.6,1.3,.8,TELHA,OURO);
 // gato dormindo (nemuri-neko) sobre a passagem
 const gx=x,gy=h+2.95;g.fillStyle=dk('#f1ece2');g.beginPath();g.ellipse(gx,-gy,.42,.18,0,0,T);g.fill();C.disc(gx+.36,gy+.06,.14,dk('#f1ece2'));B(gx-.62,gy-.05,.3,.08,dk('#f1ece2'));if(C.cam.z>10){B(gx+.3,gy+.08,.1,.02,dk(SUMI))}}
function okusha(x,h){ // haiden do Okusha, portão de bronze e o hoto de 5 m
 parede(x,h,12,4.4,'#2a221d');B(x+.4,h+.4,11.2,3.6,C.inside('#b8964a'));misulas(x-.4,x+12.4,h+4.4,'#3a7cb0');telhado(x,x+12,h+5,2.8,1.8,TELHA,OURO);B(x,h,12,.4,dk('#5a4030'));
 // portão de bronze fundido (inukimon)
 const gx=x+22;B(gx-1.8,h,3.6,3.4,dk('#5e5a4c'));B(gx-.8,h,1.6,2.6,dk('#2b2a25'));telhado(gx-2,gx+2,h+3.4,1.2,.6,'#4d4a3e',null);
 // cerca de pedra
 B(x+25,h,16,1.4,dk('#8f8a80'));B(x+25,h+1.4,16,.25,dk('#a19b8f'));
 // hoto: túmulo de Ieyasu, liga de ouro, prata e cobre, 5 m
 const tx=x+33,bz=dk('#4f5a4a');B(tx-2.4,h,4.8,.6,dk('#8f8a80'));B(tx-1.8,h+.6,3.6,.6,dk('#8f8a80'));B(tx-1.1,h+1.2,2.2,1.6,bz);g.fillStyle=bz;g.beginPath();g.ellipse(tx,-h-2.9,1.3,.5,0,0,T);g.fill();
 g.beginPath();g.moveTo(tx-2.1,-h-3.3);g.quadraticCurveTo(tx,-h-4.4,tx+2.1,-h-3.3);g.lineTo(tx+1.6,-h-3.6);g.lineTo(tx-1.6,-h-3.6);g.fill();B(tx-.15,h+3.6,.3,1.4,bz);C.disc(tx,h+5,.25,bz);
 // cedro dos desejos (kanai-sugi), dentro de uma cerca
 cedro(x+47,30,3.6,dk('#2c4a34'));B(x+45.5,h,3,.6,dk('#8f8a80'))}

// ---------- macaco no telhado (detalhe inesperado) ----------
let mx=-30,mv=1;
function macaco(){const y=F.t1.h+3.6+2;mx+=mv*.02;if(mx>-26)mv=-1;if(mx<-34)mv=1;const c=dk('#8a6a50');g.fillStyle=c;g.beginPath();g.ellipse(mx,-y-.3,.35,.25,0,0,T);g.fill();C.disc(mx+mv*.3,y+.5,.17,c);C.disc(mx+mv*.36,y+.47,.09,dk('#d98a7a'));C.line([[mx-mv*.3,y+.2],[mx-mv*.5,y+.5]],.06,c)}

// ---------- neve e procissão ----------
let neve=0,neveOn=false,proc=0,procOn=false,t0=0;
const FLOCOS=[];for(let i=0;i<260;i++)FLOCOS.push([rr(-300,320),rr(0,90),rr(.6,1.4)]);
function topo(){
 if(neve>.01){g.fillStyle='#ffffff';g.globalAlpha=.85*neve;for(const f of FLOCOS){const x=f[0]+Math.sin(C.time*.5+f[1])*1.5,h=((f[1]-C.time*f[2]*1.6)%90+90)%90;g.fillRect(x,-h,.18,.18)}g.globalAlpha=1}
 if(proc>.01){ // procissão dos mil guerreiros (ilustrativa), descendo a avenida
  const base=-150+((C.time-t0)*1.2%200);for(let i=0;i<26;i++){const x=base-i*2.4;if(x<-262||x>-118)continue;const h=solo(x);g.globalAlpha=proc;
   const cor=i%5===0?'#f2efe6':i%3?'#2c4a7a':'#b5332a';B(x-.25,h,.5,1.2,cor);C.disc(x,h+1.45,.22,'#e8c39e');B(x-.32,h+1.6,.64,.12,'#1f1b19');if(i%4===0){B(x+.3,h+.8,.06,3,'#5a4030');B(x+.36,h+3,.8,1,i%8?'#f2efe6':'#b5332a')}g.globalAlpha=1}}}
function front(){if(neve>.01){g.globalAlpha=neve;for(const[x,w,h]of TELHADOS)B(x,h,w,.25,'#fbfcff');g.globalAlpha=1}}
const TELHADOS=[[-90,16,29],[-90,15,24.6],[-60,12,13.3],[-37,11,10],[-21,20,11.8],[27,12,19.4],[42,26,18.4],[61,22,21.3],[159,16,49.6],[98,6,16]];

function back(){
 C.glow(-82,20,40,.2);C.glow(36,14,26,.22);C.glow(74,14,30,.22);C.glow(200,44,28,.2);
 torii(-104,F.t1.h);pagode(-82,F.t1.h);omotemon(-54,F.t1.h);estabulo(-32,F.t1.h);sanjinko(-12,F.t1.h);
 kairo(28,45,F.t2.h);yomeimon(36.5,F.t2.h);karamon(56,F.t2.h);haiden(62,96,F.t2.h);sakashitamon(102,F.t2.h);
 okusha(166,F.oku.h);
 // placas
 txt('表門',-54,F.t1.h+6.8,.7,'#fff');txt('陽明門',36.5,F.t2.h+5.55,.55,'#1f1b19');txt('奥宮',172,F.oku.h+4.5,.6,'#fff')}

// ---------- 3. PESSOAS ----------
const N1=['Aiko','Haruto','Yui','Ren','Sakura','Sota','Mei','Kenji','Naomi','Daiki','Hana','Takumi','Emi','Yuto','Rina','Ana','Pedro','Julia','Tom','Lena'];
const N2=['Tanaka','Sato','Suzuki','Mori','Kobayashi','Ito','Abe','Yamada','Ogawa','Fujita'];
const sobe1=()=>stairs('rua',-128,'t1',-118,'Subindo para o primeiro terraço'),desce1=()=>stairs('t1',-118,'rua',-128,'Descendo para a avenida de cedros');
const sobe2=()=>stairs('t1',12,'t2',24,'Subindo a escadaria'),desce2=()=>stairs('t2',24,'t1',12,'Descendo a escadaria');
const sobeOku=()=>path(SUBIDA.slice(1),'oku','Subindo os 207 degraus'),desceOku=()=>path([...SUBIDA].reverse().slice(1),'t2','Descendo os degraus com cuidado');
function plan(a){
 if(a.fl==='rua'){const q=[walk(rr(-250,-140),pick(['Caminhando entre os cedros','Chegando da estação','Olhando o mapa do santuário'])),...sobe1(),walk(-104+rr(-2,2),'Passando pelo torii de pedra'),wait(rr(2,5),'Fazendo uma reverência')];
  if(R()<.6)q.push(walk(rr(-86,-78)),wait(rr(3,7),pick(['Olhando o pagode de cinco andares','Procurando o próprio signo no friso','Fotografando o pagode'])));
  q.push(walk(-58),wait(rr(1,3),'Mostrando o ingresso'),walk(-32+rr(-3,3)),wait(rr(3,8),pick(['Procurando os três macacos','Lendo a história dos macacos','Vendo o cavalo sagrado'])));
  if(R()<.5)q.push(walk(-12+rr(-3,3)),wait(rr(3,6),'Procurando o elefante entalhado'));
  q.push(...sobe2(),walk(36.5+rr(-1,1)),wait(rr(4,9),pick(['Tentando contar os entalhes','Olhando os dragões do portão','Esquecendo da hora no portão'])),walk(rr(58,70)),wait(rr(4,8),pick(['Rezando no pavilhão','Batendo palmas duas vezes','Admirando o teto dourado'])));
  if(R()<.55)q.push(walk(102+rr(-.4,.4)),wait(rr(3,6),'Procurando o gato dormindo'),sobeOku(),walk(rr(172,180)),wait(rr(3,6),'Rezando no Okusha'),walk(rr(196,200)),wait(rr(4,8),pick(['Diante do túmulo de Ieyasu','Contornando o hoto'])),walk(rr(209,212)),wait(rr(3,6),'Fazendo um pedido ao cedro'),walk(165),desceOku());
  q.push(walk(30),...desce2(),walk(rr(-60,-20)),wait(rr(2,5),pick(['Comprando um amuleto','Escolhendo um ema para escrever'])),walk(-116),...desce1(),walk(-258,'Indo almoçar yuba'),wait(rr(20,60),'Longe daqui'));return q}
 if(a.fl==='oku')return[walk(165),desceOku()];
 if(a.fl==='t2')return[walk(30),...desce2()];
 return[walk(-116),...desce1()]}

// ---------- 4. LUGARES ----------
const spots=[
{name:'Avenida de cedros',x:-200,h:12,span:44,side:'right',sub:'A chegada ao santuário',text:'Os cedros que cercam Nikko foram plantados por um vassalo dos Tokugawa no século XVII. A avenida de cedros de Nikko passa de 35 km e é uma das mais longas do mundo.'},
{name:'Torii de pedra',x:-104,h:9,span:20,side:'right',sub:'9,2 m de altura, de 1618',text:'O primeiro torii do santuário é de pedra, com 6,7 m entre os pilares. Foi doado por um senhor feudal de Kyushu, de onde veio o granito.'},
{name:'Pagode de cinco andares',x:-82,h:20,span:44,side:'right',sub:'36 m de altura',text:'O primeiro pagode, de 1650, queimou em 1815; o atual é de 1818. O pilar central fica pendurado a partir do quarto andar e termina cerca de 10 cm acima da pedra, para acompanhar a madeira que encolhe com o tempo.'},
{name:'Pilar suspenso',x:-82,h:7,span:14,side:'right',sub:'O vão de 10 cm',text:'Aproxime o zoom na base do pagode: o pilar não toca o chão. Os suportes desenhados no quarto andar são ilustrativos.'},
{name:'Estábulo sagrado',x:-32,h:7,span:16,side:'right',sub:'Os três macacos',text:'É a única construção sem laca colorida do santuário. Oito painéis de macacos contam a vida de uma pessoa; o mais famoso é o dos três macacos que não veem, não ouvem e não falam o mal.'},
{name:'Depósito dos elefantes',x:-12,h:8,span:20,side:'right',sub:'Sanjinko',text:'No frontão de um dos três depósitos há elefantes entalhados a partir de desenhos de um artista que nunca tinha visto um. O interior com estandartes da procissão é imaginado.'},
{name:'Yomeimon',x:36.5,h:14,span:22,side:'right',sub:'11,1 m de altura, 508 entalhes',text:'Construído em 1636, tem 7 m de frente e 4,4 m de lado. É chamado de portão do pôr do sol, porque dá para ficar olhando os entalhes até o dia acabar. Passou por uma grande restauração concluída em 2017.'},
{name:'Karamon e pavilhão principal',x:74,h:13,span:30,side:'right',sub:'O coração do santuário',text:'O Karamon tem 611 entalhes e o pavilhão principal, 2.468. O pavilhão de oração é aberto; o santuário interno fica fechado ao público, então o interior desenhado é imaginado.'},
{name:'Gato dormindo',x:102,h:11,span:8,side:'right',sub:'Nemuri-neko',text:'O pequeno gato entalhado sobre o portão do caminho para o túmulo é atribuído a Hidari Jingoro. Do outro lado do mesmo entalhe há pardais, e o gato não os ataca.'},
{name:'Os 207 degraus',x:133,h:26,span:44,side:'right',sub:'Até o Okusha',text:'Uma escadaria de pedra sobe pela floresta de cedros até o santuário interno. O desenho simplifica a subida numa rampa reta.'},
{name:'Túmulo de Ieyasu',x:199,h:44,span:18,side:'right',sub:'Hoto de 5 m',text:'O primeiro xogum Tokugawa está sepultado neste hoto de 5 m, feito de uma liga de ouro, prata e cobre. Ao lado fica um cedro onde os visitantes fazem pedidos.'}];

// ---------- 5. COMEÇO ----------
const vermelho='#b5332a',branco='#f2efe6';
C.start({floors:F,hours:[6,21],startHour:15.4,sunset:16.6,plan,ground,back,front,top(){macaco();topo()},spots,count:130,names:[N1,N2],focus:1,
 fit:{x:-20,h:[-2,46]},bounds:{x:[-280,260],h:[-6,110]},rulerMax:EMBUTIDA?-1e9:60,city:false,cloudH:[60,120],cloudScale:.7,
 horizon(c3){g.fillStyle=c3('#8197a8','#b08a96','#252d4a');g.beginPath();g.moveTo(-700,0);g.quadraticCurveTo(-520,-30,-380,-38);g.quadraticCurveTo(-240,-46,-150,-70);g.quadraticCurveTo(-60,-92,30,-66);g.quadraticCurveTo(150,-36,260,-52);g.quadraticCurveTo(420,-70,700,0);g.fill();
  g.fillStyle=c3('#a3b5c3','#c6a2a8','#2f3958');g.beginPath();g.moveTo(-700,0);g.quadraticCurveTo(-400,-26,-200,-22);g.quadraticCurveTo(0,-18,200,-30);g.quadraticCurveTo(450,-40,700,0);g.fill()},
 sky:{top:['#7fb0d8','#e08a6a','#0f1530'],low:['#d6e6ee','#f4c49a','#2a2f55']},
 spawn:i=>({fl:'rua',x:rr(-262,-140)}),
 staff:[{name:'Kazuo Abe',role:'Sacerdote',fl:'t2',post:[66,72],says:['Conduzindo uma prece','Abençoando os visitantes'],c:branco},
  {name:'Yuki Sato',role:'Miko, balcão de amuletos',fl:'t1',post:[-46,-42],says:['Vendendo amuletos','Entregando um ema'],c:vermelho},
  {name:'Hiroshi Ito',role:'Bilheteria',fl:'t1',post:[-62,-58],says:['Conferindo ingressos'],c:'#2c4a7a'},
  {name:'Mariko Fujita',role:'Guia',fl:'t1',post:[-88,-76],says:['Explicando o pilar suspenso','Mostrando os signos do zodíaco'],c:'#3d7a6a'},
  {name:'Sora Mori',role:'Guarda',fl:'t2',post:[98,104],says:['Indicando o caminho do Okusha'],c:'#2c4a7a'},
  {name:'Ichiro Kobayashi',role:'Restaurador de laca',fl:'t2',work:1,c:'#e9b93c',say:'Retocando a laca de um entalhe',update:a=>{a.x=33.2;a.h=F.t2.h+6.3}},
  {name:'Tomoe Yamada',role:'Sacerdotisa do Okusha',fl:'oku',post:[170,178],says:['Varrendo as folhas de bordo'],c:branco}],
 update(dt){neve+=((neveOn?1:0)-neve)*Math.min(1,dt*1.5);proc+=((procOn?1:0)-proc)*Math.min(1,dt*2)},
 actions:[{id:'neve',label:'Neve',toggle:true,run(v){neveOn=v}},
  {id:'procissao',label:'Procissão',toggle:true,run(v){procOn=v;t0=C.time;if(v)C.flyTo(-180,10,60)}},
  {id:'noite',label:'Noite',run(){C.setHour(C.hour<17?18.5:15.4)}}]});

// ---------- modo embutido (#embed): sem interface, para usar como fundo no app toTravel ----------
// Parâmetros no hash: embed, x, h, span (enquadramento). Ex.: index.html#embed&x=-60&h=14&span=40
{const P=EMB;if(EMBUTIDA){
 const st=document.createElement('style');st.textContent='#hd,#zoom,#card,#bar{display:none!important}';document.head.append(st);
 setTimeout(()=>{const n=[...document.querySelectorAll('#acts button')].find(b=>b.getAttribute('aria-pressed')==='true'&&b.textContent.trim()==='Nomes');if(n)n.click();
  if(P.has('x'))C.flyTo(+P.get('x'),+(P.get('h')||20),+(P.get('span')||50))},60)}}
