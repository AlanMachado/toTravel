// Pagode Chureito (Parque Arakurayama Sengen, Fujiyoshida) em corte. Pagode em escala;
// a encosta e a escadaria de 398 degraus estão simplificadas. h = 0 é a rua de Shimoyoshida.
const C=Cena,{g,T,R,rr,pick,cl,lerp,mix,B,dk,txt,walk,wait,look,stairs,path}=C;
const EMB=new URLSearchParams(location.hash.slice(1)),EMBUTIDA=EMB.has('embed');

// ---------- 1. ANDARES ----------
const TOPO=58; // altura do terraço do pagode acima da rua (aproximada)
const F={rua:{h:0,a:-190,b:-46},santuario:{h:3,a:-40,b:14},terraco:{h:TOPO,a:84,b:128},mirante:{h:TOPO+9,a:136,b:162}};
// escadaria em zigue-zague (398 degraus, simplificada)
const ESC=[[14,3],[34,14],[30,15],[50,27],[46,28],[66,40],[62,41],[84,TOPO]];
const MIR=[[128,TOPO],[132,TOPO+4.5],[136,TOPO+9]];
const SHU='#c0392b',SHU2='#93271d',BRANCO='#f1ebdf',OURO='#d0a640',TELHA='#2f3334';

// ---------- 2. DESENHO ----------
const ROOFS=[];
function telhado(x1,x2,h,alto,beiral,cor,borda){ROOFS.push([x1,x2,h,alto,beiral]);
 g.fillStyle=dk(cor);g.beginPath();g.moveTo(x1-beiral,-h-alto*.22);g.quadraticCurveTo(x1-beiral*.2,-h+alto*.05,x1+(x2-x1)*.2,-h-alto*.6);g.lineTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.2,-h-alto*.6);g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.22);g.lineTo(x2+beiral,-h);g.lineTo(x1-beiral,-h);g.fill();
 if(borda)B(x1-beiral,h,x2-x1+2*beiral,.22,borda);
 g.fillStyle=dk(mix(cor,'#000000',.25));g.beginPath();g.moveTo(x1+(x2-x1)*.5,-h-alto);g.lineTo(x2-(x2-x1)*.2,-h-alto*.6);g.quadraticCurveTo(x2+beiral*.2,-h+alto*.05,x2+beiral,-h-alto*.22);g.lineTo(x2+beiral,-h);g.lineTo(x1+(x2-x1)*.5,-h);g.fill()}
const parede=(x,h,w,t,c)=>B(x,h,w,t,C.inside(c));
const corte=(x,h,w,t=.3)=>B(x,h-t,w,t,dk('#d9d2c3',-.1));
function solo(x){if(x<-46)return 0;if(x<-40)return lerp(0,3,(x+46)/6);if(x<14)return 3;if(x<84)return lerp(3,TOPO-2,(x-14)/70)+Math.sin((x-14)/70*Math.PI)*6;if(x<128)return TOPO;if(x<136)return lerp(TOPO,TOPO+9,(x-128)/8);if(x<162)return TOPO+9;return TOPO+9+(x-162)*.9}
const ARV=[];for(let x=-420;x<480;x+=rr(3.5,6.5))if(x>-40)ARV.push([x,rr(7,14),pick(['m','m','s','p','p'])]);
const CASAS=[];for(let x=-185;x<-50;x+=rr(9,14))CASAS.push([x,rr(6,9),rr(5,8),pick(['#e8dccb','#d9d4c8','#efe6d6']),pick(['#3c3f44','#5a4636','#2f4a5a'])]);
function arvore(x,h,k){const b=solo(x)-.5;B(x-.25,b,.5,h*.45,dk('#4a3426'));
 if(k==='p'){g.fillStyle=dk('#3f5f4c');g.beginPath();g.moveTo(x,-b-h);g.lineTo(x+h*.24,-b-h*.35);g.lineTo(x-h*.24,-b-h*.35);g.fill();return}
 const cs=k==='m'?['#c8462a','#d9702c','#b8322a']:['#8a7a6a','#9a8878','#7a6a5c']; // bordos vermelhos; cerejeiras sem folhas no outono
 for(let i=0;i<3;i++){g.fillStyle=dk(cs[i]);g.beginPath();g.arc(x+(i-1)*h*.16,-b-h*.66-(i%2)*h*.1,h*.26,0,T);g.fill()}}
function ground(){
 g.fillStyle=dk('#6b5a44');g.beginPath();g.moveTo(-700,0);for(let x=-700;x<=700;x+=2)g.lineTo(x,-solo(x));g.lineTo(700,300);g.lineTo(-700,300);g.fill();
 g.fillStyle=dk('#57493a');g.beginPath();g.moveTo(-700,5);for(let x=-700;x<=700;x+=4)g.lineTo(x,-solo(x)+5);g.lineTo(700,300);g.lineTo(-700,300);g.fill();
 for(const[x,h,k]of ARV)if((x-20)%3>1.5)arvore(x,h,k);
 // escadaria
 g.strokeStyle=dk('#a8a397');g.lineWidth=1.2;g.beginPath();g.moveTo(ESC[0][0],-ESC[0][1]);for(const[x,h]of ESC)g.lineTo(x,-h);g.stroke();
 g.beginPath();g.moveTo(MIR[0][0],-MIR[0][1]);for(const[x,h]of MIR)g.lineTo(x,-h);g.stroke();
 C.line(ESC.map(([x,h])=>[x,h+1]),.1,dk('#7a2a20'));
 B(-46,-.3,6,.3,dk('#b9b2a2'));B(-190,-.3,144,.3,dk('#9a958c'));B(84,TOPO-.3,44,.3,dk('#cfc8b8'));B(136,TOPO+8.7,26,.3,dk('#b08a62'))}

function casas(){for(const[x,w,h,c,t]of CASAS){parede(x,0,w,h,c);for(let k=0;k<Math.floor(w/2.4);k++)B(x+.8+k*2.4,h*.55,1.2,1,C.glass());B(x-.3,h,w+.6,.6,dk(t))}
 // estação Shimoyoshida (ilustrativa)
 parede(-180,0,16,5,'#f2e6c8');B(-180.6,5,17.2,.7,dk('#7a2a20'));txt('下吉田駅',-172,3.6,.8,'#7a2a20')}
function torii(x,h,s){const c=dk(SHU);B(x-2.4*s,h,.5*s,5*s,c);B(x+1.9*s,h,.5*s,5*s,c);B(x-3*s,h+4*s,6*s,.35*s,c);B(x-3.4*s,h+5*s,6.8*s,.45*s,dk('#2a2420'))}
function santuario(x){ // Arakura Fuji Sengen (ilustrativo)
 const h=F.santuario.h;parede(x,h,14,5,'#efe2c6');B(x+1,h,12,4,C.inside('#f4d79a'));for(const k of[0,4.6,9.4,13.6])B(x+k,h,.4,5,dk(SHU2));
 telhado(x-.4,x+14.4,h+5.4,3.6,2.4,TELHA,OURO);B(x-.4,h+5,14.8,.4,dk(SHU))}
function pagode(x){ // 19,5 m, cinco andares, de 1963
 const h=TOPO;B(x-5,h,10,1,dk('#a8a397'));let y=h+1;const P=[];for(let i=0;i<5;i++){const w=5.4-i*.5;P.push([y,w]);y+=3.25}
 for(let i=0;i<5;i++){const[yy,w]=P[i];parede(x-w/2,yy,w,2.4,i===0?'#efe0c4':'#e6d2b2');B(x-w/2,yy,.32,2.4,dk(SHU));B(x+w/2-.32,yy,.32,2.4,dk(SHU));for(const k of[-1,1])B(x+k*w*.22-.1,yy,.2,2.4,dk(SHU2));
  B(x-w/2-.5,yy+2.4,w+1,.45,dk(SHU));telhado(x-w/2-.2,x+w/2+.2,yy+2.85,.9,2.2,TELHA,BRANCO);corte(x-w/2,yy+.3,w)}
 // no térreo: o memorial com as tábuas dos nomes (ilustrativo)
 if(C.cam.z>5){for(let k=0;k<6;k++)B(x-2+k*.7,h+1,.45,1.3,C.inside('#3a2a20'));C.disc(x,h+2.7,.25,C.inside(OURO))}
 // pilar central e pináculo
 B(x-.12,h+1,.24,y-h-1,dk('#b88a52'));B(x-.18,y,.36,4.6,dk('#6b5a3a'));for(let k=0;k<7;k++)B(x-.55+k*.03,y+.8+k*.5,1.1-k*.06,.15,dk(OURO));C.disc(x,y+4.8,.3,dk(OURO))}
function mirante(x1,x2){ // o deck de onde se fotografa o pagode com o Fuji
 const h=F.mirante.h;B(x1,h,x2-x1,.4,dk('#8a6646'));for(let x=x1;x<=x2;x+=2.2)B(x,h-3,.3,3,dk('#6b4f38'));B(x1,h+1.05,x2-x1,.12,dk('#6b4f38'));for(let x=x1;x<=x2;x+=1.1)B(x,h,.08,1.1,dk('#6b4f38'))}
function back(){ROOFS.length=0;
 C.glow(105,TOPO+10,24,.24);C.glow(-20,6,18,.16);
 casas();torii(-44,0,1.3);santuario(-28);torii(16,3,.8);torii(82,TOPO-1.2,1);pagode(105);mirante(136,162);
 txt('忠霊塔',105,TOPO+1.8,.55,'#3a2a20');
 for(const[x,h,k]of ARV)if((x-20)%3<=1.5&&x>-30&&(x<90||x>120))arvore(x,h,k)}
function front(){if(neve>.01){g.globalAlpha=neve;g.fillStyle='#fbfcff';for(const[x1,x2,h,a,b]of ROOFS){const w=x2-x1;g.beginPath();g.moveTo(x1-b*.5,-h-a*.3);g.lineTo(x1+w*.5,-h-a);g.lineTo(x2+b*.5,-h-a*.3);g.lineTo(x2+b*.5,-h-a*.3+.3);g.lineTo(x1+w*.5,-h-a+.35);g.lineTo(x1-b*.5,-h-a*.3+.3);g.fill()}g.globalAlpha=1}}
let neve=0,neveOn=false;const FLOCOS=[];for(let i=0;i<240;i++)FLOCOS.push([rr(-200,200),rr(0,110),rr(.6,1.4)]);
function topo(){if(neve>.01){g.fillStyle='#ffffff';g.globalAlpha=.85*neve;for(const f of FLOCOS){const x=f[0]+Math.sin(C.time*.5+f[1])*1.5,h=((f[1]-C.time*f[2]*1.6)%110+110)%110;g.fillRect(x,-h,.16,.16)}g.globalAlpha=1}}

// ---------- 3. PESSOAS ----------
const N1=['Aiko','Haruto','Yui','Ren','Sakura','Sota','Mei','Kenji','Naomi','Daiki','Hana','Takumi','Emi','Yuto','Rina','Ana','Pedro','Julia','Tom','Lena','Chloe','Min-jun'];
const N2=['Tanaka','Sato','Suzuki','Watanabe','Kobayashi','Ito','Abe','Yamada','Ogawa','Fujita'];
const sobe=()=>path(ESC.slice(1),'terraco',pick(['Subindo os 398 degraus','Contando os degraus','Parando para respirar na escada'])),desce=()=>path([...ESC].reverse().slice(1),'santuario','Descendo a escadaria');
const subMir=()=>path(MIR.slice(1),'mirante','Subindo ao mirante'),desMir=()=>path([...MIR].reverse().slice(1),'terraco','Voltando ao pagode');
const VISTA=['Esperando o Fuji sair das nuvens','Tirando a foto clássica: pagode e Fuji','Esperando a vez no parapeito','Olhando o lago e a cidade lá embaixo'];
function plan(a){
 if(a.fl==='rua'){const q=[walk(rr(-180,-70),pick(['Saindo da estação Shimoyoshida','Seguindo as placas do pagode','Comprando um café'])),walk(-47,'Passando pelo torii'),...stairs('rua',-46,'santuario',-40),walk(-21+rr(-3,3)),wait(rr(2,5),'Rezando no santuário'),walk(14)];
  q.push(sobe(),walk(105+rr(-5,5)),wait(rr(4,8),pick(['Olhando o pagode de perto','Lendo sobre o memorial'])));
  if(R()<.75)q.push(walk(128),subMir(),...look('mirante',2,VISTA),walk(136),desMir());
  q.push(walk(84),desce(),walk(-40),...stairs('santuario',-40,'rua',-46),walk(rr(-188,-150),'Voltando para a estação'),wait(rr(20,60),'Longe daqui'));return q}
 if(a.fl==='mirante')return[walk(136),desMir(),walk(84),desce()];
 if(a.fl==='terraco')return[walk(84),desce()];
 return[walk(-40),...stairs('santuario',-40,'rua',-46)]}

// ---------- 4. LUGARES ----------
const spots=[
{name:'Shimoyoshida',x:-130,h:8,span:30,side:'right',sub:'A cidade aos pés do morro',text:'A estação de Shimoyoshida, da linha Fujikyu, fica a cerca de 10 minutos a pé do parque. As casas e a estação desenhadas são ilustrativas.'},
{name:'Santuário Arakura Fuji Sengen',x:-20,h:8,span:22,side:'right',sub:'O começo da subida',text:'O pagode faz parte deste santuário. Daqui começa a escadaria que sobe a encosta do monte Arakura.'},
{name:'Os 398 degraus',x:48,h:30,span:70,side:'right',sub:'A escada Sakuya-hime',text:'São 398 degraus até o pagode. O desenho simplifica a escadaria em zigue-zague e a altura da encosta é aproximada.'},
{name:'Pagode Chureito',x:105,h:TOPO+11,span:28,side:'right',sub:'19,5 m, de 1963',text:'O pagode de cinco andares é um memorial à paz, erguido em 1963 em memória dos moradores de Fujiyoshida mortos nas guerras. O interior desenhado é ilustrativo.'},
{name:'Mirante',x:149,h:TOPO+12,span:24,side:'left',sub:'A foto clássica',text:'Do deck acima do pagode se vê o pagode vermelho com o Monte Fuji atrás. Cerca de 500 cerejeiras cercam o parque, e as folhas de outono costumam aparecer na primeira metade de novembro.'}];

// ---------- 5. COMEÇO ----------
C.start({floors:F,hours:[5.5,20.5],startHour:14.8,sunset:16.5,plan,ground,back,front,top:topo,spots,count:110,names:[N1,N2],focus:1,
 fit:{x:-10,h:[-4,90]},bounds:{x:[-200,220],h:[-8,180]},rulerMax:EMBUTIDA?-1e9:90,city:false,cloudH:[110,170],cloudScale:.7,
 horizon(c3){ // Monte Fuji ao fundo, com neve no topo
  g.fillStyle=c3('#8ea2b8','#a88aa0','#242c4a');g.beginPath();g.moveTo(-700,0);g.quadraticCurveTo(-400,-40,-200,-34);g.quadraticCurveTo(0,-30,200,-40);g.quadraticCurveTo(450,-50,700,0);g.fill();
  const fx=34,top=90;g.fillStyle=c3('#5f7896','#7a6a8a','#1c2340');g.beginPath();g.moveTo(fx-150,-34);g.quadraticCurveTo(fx-50,-top*.4,fx-10,-top);g.lineTo(fx+10,-top);g.quadraticCurveTo(fx+50,-top*.4,fx+150,-34);g.lineTo(fx+150,0);g.lineTo(fx-150,0);g.fill();
  g.fillStyle=c3('#f3f6fa','#f6dcd8','#6a7298');g.beginPath();g.moveTo(fx-26,-top*.72);g.quadraticCurveTo(fx-16,-top*.88,fx-10,-top);g.lineTo(fx+10,-top);g.quadraticCurveTo(fx+16,-top*.88,fx+26,-top*.72);g.lineTo(fx+17,-top*.77);g.lineTo(fx+9,-top*.7);g.lineTo(fx+1,-top*.79);g.lineTo(fx-8,-top*.7);g.lineTo(fx-17,-top*.77);g.fill()},
 sky:{top:['#7fb2dc','#e88a66','#0f1530'],low:['#dbe9f2','#f6c49a','#2a2f55']},
 spawn:i=>({fl:'rua',x:rr(-185,-60)}),
 staff:[{name:'Masaki Watanabe',role:'Sacerdote do santuário',fl:'santuario',post:[-24,-16],says:['Abençoando os visitantes','Vendendo amuletos'],c:BRANCO},
  {name:'Fumiko Abe',role:'Barraca de amazake',fl:'rua',post:[-60,-56],says:['Servindo amazake quente','Avisando que faltam 398 degraus'],c:SHU},
  {name:'Kenta Ito',role:'Voluntário do mirante',fl:'mirante',post:[140,158],says:['Organizando a fila da foto','Mostrando onde o Fuji aparece'],c:'#2c4a7a'},
  {name:'Yoshie Sato',role:'Zeladora do parque',fl:'terraco',post:[90,122],says:['Varrendo as folhas de bordo'],c:'#3f6e5a'}],
 update(dt){neve+=((neveOn?1:0)-neve)*Math.min(1,dt*1.5)},
 actions:[{id:'neve',label:'Neve',toggle:true,run(v){neveOn=v}},
  {id:'amanhecer',label:'Fuji ao amanhecer',run(){C.setHour(6.4);C.flyTo(130,TOPO+16,44)}},
  {id:'noite',label:'Noite',run(){C.setHour(C.hour<17?18.5:14.8)}}]});

// ---------- modo embutido (#embed): sem interface, para usar como fundo no app toTravel ----------
{const P=EMB;if(EMBUTIDA){
 const st=document.createElement('style');st.textContent='#hd,#zoom,#card,#bar{display:none!important}';document.head.append(st);
 setTimeout(()=>{const n=[...document.querySelectorAll('#acts button')].find(b=>b.getAttribute('aria-pressed')==='true'&&b.textContent.trim()==='Nomes');if(n)n.click();
  if(P.has('x'))C.flyTo(+P.get('x'),+(P.get('h')||20),+(P.get('span')||50))},60)}}
