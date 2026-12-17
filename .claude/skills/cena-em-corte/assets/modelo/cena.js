// Modelo mínimo: rua, mezanino, plataforma e um trem. Cena horizontal e subterrânea.
// Copie a pasta, troque andares, desenho, pessoas e lugares. Tudo em metros; h = 0 é a rua.
const C=Cena,{g,R,rr,pick,B,dk,txt,walk,wait,ride,look,stairs,inX}=C;
// 1. ANDARES: h do piso e limites a..b por onde se anda. Paradas fora da tela também são andares.
const F={rua:{h:0,a:-95,b:95},mez:{h:-7,a:-32,b:32},plat:{h:-15,a:-48,b:48},oeste:{h:-15,a:-260,b:-180},leste:{h:-15,a:180,b:260}};
const ESC=[['rua',-26,'mez',-14],['rua',26,'mez',14],['mez',-9,'plat',-23],['mez',9,'plat',23]]; // andar, x, andar, x
const desce=i=>stairs(...ESC[i],'Descendo a escada rolante'),sobe=i=>{const[a,x,b,y]=ESC[i];return stairs(b,y,a,x,'Subindo a escada rolante')};
// 2. ROTEIRO de cada pessoa, escolhido pelo andar em que ela está
const lado=()=>R()<.5?0:1;
function plan(a){
 if(a.fl==='rua')return[desce(lado()),walk(rr(-4,4)),wait(rr(1,4),'Passando o cartão na catraca'),R()<.3?look('mez',1,['Comprando um pão de queijo','Olhando o mapa da linha']):[],desce(2+lado()),ride('trem',R()<.5?'oeste':'leste','Dentro do trem')];
 if(a.fl==='plat')return[sobe(2+lado()),walk(rr(-4,4)),sobe(lado()),walk((R()<.5?-1:1)*rr(40,90),'Indo para casa'),wait(rr(2,5),'Esperando o sinal abrir')];
 if(a.fl==='mez')return[sobe(lado())];
 return[wait(rr(5,30),'Longe daqui'),ride('trem','plat','Chegando de trem')]}
// 3. DESENHO. ground: terreno; back: atrás das pessoas; front: na frente delas
function ground(){B(-600,-120,1200,120,dk('#7b5f4a'));B(-600,-4,1200,4,dk('#94755b'));B(-600,-120,1200,92,dk('#5f493b'));B(-600,-.6,1200,.6,dk('#b9b4aa'));for(let x=-92;x<95;x+=15)if(Math.abs(x)>34)(x/15|0)%2?C.lamp(x):C.tree(x,7,false)}
const azulejo=(x,h,w,t,c)=>{B(x,h,w,t,c);if(C.cam.z>5){g.fillStyle='#ffffff30';for(let i=x;i<x+w;i+=1)g.fillRect(i,-h-t,.05,t);for(let j=0;j<t;j+=.5)g.fillRect(x,-h-j,w,.05)}};
function back(){
 const par=C.lit>.2?'#f3e3c0':'#e6eee9';
 B(-33,-7.6,66,7,'#aeb4b1');azulejo(-32,-7,64,5.4,par);B(-260,-16.8,520,7.4,'#3c4447');azulejo(-48,-15,96,5.4,'#d6e6df');B(-48,-10.6,96,.5,C.ACC);
 for(const[a,x,b,y]of ESC){const u=F[a].h,v=F[b].h;C.poly([[x-1.8,u],[x+1.8,u],[y+1.8,v+3],[y+1.8,v],[y-1.8,v],[y-1.8,v+3]],par);C.line([[x,u-.2],[y,v-.2]],.5,'#5c696c');C.line([[x,u+.9],[y,v+.9]],.12,'#2b3638')}
 B(-48,-15.6,96,.6,'#c9cfcc');B(-48,-15.1,96,.12,'#f2c230');B(-260,-16.8,520,.3,'#8a9290');
 for(let x=-40;x<=40;x+=16)B(x-.4,-15,.8,5.4,'#8ba79c');
 for(let x=-3;x<=3;x+=1.5)B(x-.15,-7,.3,1.1,C.ACC);B(17,-7,8,1.1,'#8a5a3a');B(17,-4.3,8,.9,C.ACC);txt('CAFÉ',21,-4.1,.65,'#fff');B(-27,-5.6,6,2.4,'#fff');C.line([[-26,-4.8],[-24,-4],[-22,-4.6]],.25,C.ACC);
 for(const s of[-1,1]){B(s*26-3,0,6,.9,'#8ea2a2');B(s*26-3.4,3.2,6.8,.5,C.ACC);B(s*26-3.1,0,.2,3.3,'#34434f');B(s*26+2.9,0,.2,3.3,'#34434f');txt('METRÔ',s*26,2.45,.75,C.lit>.3?'#fff':'#182a3c')}}
const trem={grp:'trem',start:1,stops:[{fl:'oeste',x:-220},{fl:'plat',x:0},{fl:'leste',x:220}],speed:20,dwell:11,cap:60,w:78,t:3.3,
 draw(c){B(c.x-39,c.h-.9,78,4.3,'#eef2f0')},
 drawFront(c){for(let i=0;i<4;i++){const x=c.x-39+i*19.6;g.strokeStyle='#dfe6e3';g.lineWidth=.3;g.strokeRect(x,-c.h-3.3,19.2,4.1);B(x,c.h-.8,19.2,1.1,'#dfe6e3');B(x,c.h-.1,19.2,.35,C.ACC);for(const d of[4,10,16])B(x+d-1.5,c.h+.2,.12,2.6,'#8a9794');for(const w of[3,16])C.disc(x+w,c.h-1.1,.5,'#2b3638')}}};
// 4. LUGARES com texto, 5. COMEÇO
C.start({floors:F,hours:[5,24],startHour:17.2,plan,ground,back,carriers:[trem],count:150,city:{scale:.5,clear:0},cloudH:[40,90],cloudScale:.5,focus:.9,
 fit:{x:0,h:[-25,42],w:120,mode:'width'},bounds:{x:[-90,90],h:[-28,60]},waits:{trem:{x:0,min:2,max:34}},rulerMax:60,
 spawn:i=>i%3?{fl:'rua',x:inXs(),role:'Passageiro'}:{fl:i%2?'oeste':'leste',x:i%2?-220:220,role:'Passageiro'},
 staff:[{name:'Dora Lima',role:'Café do mezanino',fl:'mez',post:[18,24],says:['Passando um café','Servindo pão de queijo'],c:'#f2f2ec'}],
 spots:[{name:'Entrada',x:-26,h:2,span:22,side:'left',sub:'Ao nível da rua',text:'A estação deste modelo é imaginária. Troque pelo lugar que você quer mostrar.'},{name:'Catracas',x:0,h:-5.5,span:20,side:'right',sub:'Mezanino, 7 m abaixo da rua',text:'Todo passageiro que desce da rua passa por aqui.'},{name:'Plataforma',x:30,h:-13,span:28,side:'right',sub:'15 m abaixo da rua',text:'O trem para por alguns segundos. Siga alguém para embarcar junto.'}],
 actions:[{id:'noite',label:'Noite',run(){C.setHour(20)}}]});
function inXs(){return rr(-90,90)}
