/* Motor de cenas em corte. Canvas 2D, sem dependências.
   A cena usa window.Cena: desenha em metros e chama Cena.start({...}). Referência: references/api.md */
window.Cena=(()=>{
const $=i=>document.getElementById(i),cv=$('c'),g=cv.getContext('2d'),T=Math.PI*2,M=window.CENA_META||{};
const ACC=M.accent||'#d93a20',INK='#182a3c',FONT=M.font||'system-ui,sans-serif';
// ---- utilidades ----
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+R()*(b-a),pick=a=>a[R()*a.length|0];
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const hex=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16)),mix=(a,b,t)=>{a=hex(a);b=hex(b);return '#'+a.map((v,i)=>Math.round(lerp(v,b[i],cl(t))).toString(16).padStart(2,'0')).join('')};
const interp=(p,h)=>{if(h<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(h<=p[i][0])return lerp(p[i-1][1],p[i][1],(h-p[i-1][0])/(p[i][0]-p[i-1][0]));return p[p.length-1][1]};
const C={g,T,R,rr,pick,cl,lerp,ss,mix,interp,ACC,time:0,hour:12,night:0,dusk:0,lit:0,shear:0,cam:{x:0,h:0,z:2},people:[],carriers:[],W:0,H:0};
const cam=C.cam,people=C.people;let K,F,UI,D=1,goal=null,play=true,fast=false,names=true,follow=null,spot=-1,first=true,folZ=16,last='',quake=0,tags=[],layers=[],stars=[],clouds=[],sparks=[],shells=[];
// ---- desenho em metros: x para a direita, h para cima ----
const B=C.B=(x,h,w,t,c)=>{g.fillStyle=c;g.fillRect(x,-h-t,w,t)};
C.dk=(c,k=0)=>mix(c,'#0d1a33',cl(C.night*.6+k));                       // ao ar livre: escurece à noite
C.inside=c=>C.lit>.05?mix(C.dk(c),mix(c,'#ffd089',.35),C.lit):C.dk(c);  // interiores: acendem à noite
C.glass=()=>mix(mix('#a6d3e4','#f0a888',C.dusk),'#253463',C.night);
C.poly=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],-q[1]):g.moveTo(q[0],-q[1]));g.fill()};
C.line=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],-q[1]):g.moveTo(q[0],-q[1]));g.stroke()};
C.disc=(x,h,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,-h,r,0,T);g.fill()};
C.txt=(s,x,h,sz,c,al='center')=>{if(sz*cam.z<5)return;g.fillStyle=c;g.font='700 '+sz+'px '+FONT;g.textAlign=al;g.fillText(s,x,-h)};
C.tree=(x,t,blossom)=>{const c=blossom?'#eeb6c4':'#4f8262';B(x-.3,0,.6,t*.5,C.dk('#5b4434'));for(const[a,b,r]of[[0,.68,.36],[-.24,.5,.27],[.26,.52,.26]])C.disc(x+t*a,t*b,t*r,C.dk(c));C.disc(x-t*.12,t*.78,t*.2,C.dk(mix(c,'#ffffff',.25)))};
C.lamp=(x,h=5)=>{B(x-.08,0,.16,h,'#34434f');C.disc(x,h+.2,.45,C.lit>.2?'#ffe2a0':'#eef2f2');if(C.lit>.2){g.globalAlpha=.16*C.lit;C.disc(x,h,4,'#ffe2a0');g.globalAlpha=1}};
C.glow=(x,h,r,a,c='#ff9a4a')=>{if(C.lit<.05)return;const q=g.createRadialGradient(x,-h,0,x,-h,r);q.addColorStop(0,c+Math.round(a*C.lit*255).toString(16).padStart(2,'0'));q.addColorStop(1,c+'00');g.globalCompositeOperation='lighter';g.fillStyle=q;g.fillRect(x-r,-h-r,2*r,2*r);g.globalCompositeOperation='source-over'};
C.world=(p=1,sh=0)=>{const z=cam.z*D;g.setTransform(z,0,-sh*z,z,(C.W/2-cam.x*cam.z*p)*D,(C.H/2+cam.h*cam.z)*D)};
// ---- passos das pessoas ----
const walk=C.walk=(to,say)=>({k:'w',to,say});const wait=C.wait=(t,say)=>({k:'p',t,say});
C.ride=(grp,to,say)=>({k:'l',grp,to,say});C.path=(pts,fl,say)=>({k:'m',pts,fl,say});
const inX=C.inX=f=>rr(F[f].a+.6,F[f].b-.6);
C.look=(f,n,says,x)=>{const o=[];for(let i=0;i<n;i++)o.push(walk(x?rr(...x):inX(f)),wait(rr(3,9),pick(says)));return o};
C.stairs=(from,x1,to,x2,say)=>[walk(x1),C.path([[x2,F[to].h]],to,say)]; // escada ou escada rolante reta
const CL=['#d93a20','#2f6f9f','#f2f2ec','#24364a','#e9b93c','#5d8c6a','#c66b8c','#7a5f9c','#8fb9cc','#e58a4c'],SK=['#f0c9a4','#e3b088','#c98f66','#8d5c3f'],HR=['#1d1714','#33241b','#5b3b24','#9a9a98'];
const mk=o=>Object.assign({h:F[o.fl].h,sz:R()<.15?rr(1.05,1.3):rr(1.55,1.82),v:rr(1.1,1.7),c:pick(CL),c2:pick(['#24364a','#3d3d42','#6d5a48','#8896a3']),sk:pick(SK),hr:pick(HR),ph:R()*9,dir:1,mv:0,still:0,q:[],say:''},o);
function go(a,x,h,dt){const dx=x-a.x,dh=h-a.h,d=Math.hypot(dx,dh),m=a.v*dt;if(d<=m||d<.01){a.x=x;a.h=h;return true}a.x+=dx/d*m;a.h+=dh/d*m;if(Math.abs(dx)>.02)a.dir=Math.sign(dx);a.mv=1;a.ph+=m*2.6;return false}
function waitX(a,s){const w=(K.waits||{})[s.grp]||{};let x=w.x;if(x===undefined){const v=C.carriers.filter(c=>c.grp===s.grp).flatMap(c=>c.stops.filter(p=>p.fl===a.fl).map(p=>p.x));x=v.reduce((p,q)=>p+q,0)/v.length}return cl(x+(R()<.5?-1:1)*rr(w.min??1.5,w.max??6),F[a.fl].a+.3,F[a.fl].b-.3)}
function stepP(a,dt){a.mv=0;if(a.update)return a.update(a,dt);
 if(a.post){if(a.tw>0){a.tw-=dt;return}if(go(a,a.post[a.to||0],a.h,dt)){a.to=a.to?0:1;a.tw=rr(2,6);a.say=pick(a.says)}return}
 if(a.riding)return;const s=a.q[0];if(!s){a.q=K.plan(a).flat();return}if(s.say&&s.k!=='l')a.say=s.say;
 if(s.k==='w'){if(!s.say)a.say=UI.walking;if(go(a,s.to,a.h,dt))a.q.shift()}
 else if(s.k==='p'){s.t-=dt;if(s.t<=0)a.q.shift()}
 else if(s.k==='m'){const p=s.pts[s.i||0];if(go(a,p[0],p[1],dt)){s.i=(s.i||0)+1;if(s.i>=s.pts.length){a.fl=s.fl;a.h=F[s.fl].h;a.q.shift()}}}
 else{if(s.px===undefined)s.px=waitX(a,s);if(go(a,s.px,a.h,dt)){a.wt=s;a.say=UI.waiting}else a.say=UI.walking}
 a.still=a.mv?0:a.still+dt}
// ---- elevadores, trens e barcos: vão e voltam entre paradas ----
const sm=t=>t*t*t*(t*(t*6-15)+10);
function stepC(c,dt){const P=c.stops,at=P[c.i];if(c.tr>0){c.tr-=dt/c.dur;const t=sm(cl(1-c.tr)),o=P[c.from];c.x=lerp(o.x,at.x,t);c.h=lerp(F[o.fl].h,F[at.fl].h,t);for(const a of c.on){a.h=c.h;a.x=c.x+a.off}if(c.tr<=0){c.wait=c.dwell;const out=c.on.filter(a=>a.wt.to===at.fl);c.on=c.on.filter(a=>a.wt.to!==at.fl);for(const a of out){a.riding=0;a.fl=at.fl;a.h=F[at.fl].h;a.wt=0;a.q.shift()}}return}
 c.wait-=dt;if(c.wait<c.dwell*.7)for(const a of people.filter(a=>a.wt&&!a.riding&&a.fl===at.fl&&a.wt.grp===c.grp&&P.some(p=>p.fl===a.wt.to)).sort((a,b)=>b.still-a.still)){if(c.on.length>=c.cap)break;{a.riding=1;a.still=0;a.say=a.wt.say||UI.riding;a.off=rr(-.36,.36)*c.w;c.on.push(a)}}
 for(const a of c.on){a.h=c.h;a.x=lerp(a.x,c.x+a.off,cl(dt*3))}
 if(c.wait<=0){c.from=c.i;if(c.i+c.d<0||c.i+c.d>=P.length)c.d*=-1;c.i+=c.d;const o=P[c.from],n=P[c.i];c.dur=Math.max(1,Math.hypot(n.x-o.x,F[n.fl].h-F[o.fl].h)/c.speed);c.tr=1}}
const sim=C.sim=dt=>{C.time+=dt;for(const c of C.carriers)stepC(c,dt);for(const a of people)stepP(a,dt);if(K.update)K.update(dt)};
function carBox(c){B(c.x-c.w/2,c.h,c.w,c.t,'#fff3d6');B(c.x-c.w/2,c.h+c.t-.2,c.w,.3,ACC);B(c.x-c.w/2,c.h-.2,c.w,.25,ACC)}
function person(a){const z=cam.z,s=a.sz,y=-a.h,x=a.x;if(z<4){B(x-.28,a.h+s*.3,.56,s*.5,a.c);B(x-.22,a.h,.44,s*.4,a.c2);B(x-.18,a.h+s*.79,.36,.36,a.hr);return}
 const w=a.mv?Math.sin(a.ph)*.28:.07,leg=s*.46,sh=s*.82,L=(x1,y1,x2,y2)=>{g.moveTo(x1,y1);g.lineTo(x2,y2)};g.lineCap='round';g.strokeStyle=a.c2;g.lineWidth=s*.1;g.beginPath();L(x,y-leg,x+w*s*.6,y);L(x,y-leg,x-w*s*.6,y);g.stroke();
 g.strokeStyle=a.c;g.lineWidth=s*.2;g.beginPath();L(x,y-leg,x,y-sh+.12);g.stroke();g.strokeStyle=a.sk;g.lineWidth=s*.065;g.beginPath();if(a.work||a.q[0]&&a.q[0].k==='p')L(x,y-sh+.12,x+a.dir*s*.24,y-sh+.1+.06*Math.sin(C.time*4+a.ph));else L(x,y-sh+.12,x-w*s*.5,y-s*.5);g.stroke();
 C.disc(x,a.h+s*.9,s*.095,a.sk);g.fillStyle=a.hr;g.beginPath();g.arc(x-a.dir*.015,y-s*.93,s*.1,Math.PI*.95,T*1.02);g.fill();g.lineCap='butt'}
C.person=person;
// ---- céu e cidade ----
const CITY=[['#9cc3d3','#c98a8c','#27335c'],['#6d9fb8','#95657f','#1d294c'],['#4a7d97','#6b4c6e','#162140']];
function buildCity(o){layers=[.25,.5,.8].map((p,k)=>{const b=new Path2D(),win=new Path2D(),side=new Path2D();let x=-1500;while(x<1500){const w=rr([14,16,18][k],[34,40,44][k]);let h=rr([40,26,10][k],[130,86,40][k])*o.scale;if(k===2&&Math.abs(x)<o.clear)h=0;if(h){b.rect(x,-h,w,h+2);side.rect(x+w*.7,-h,w*.3,h+2);for(let yy=4;yy<h-3;yy+=4.5)for(let xx=2;xx<w-2.5;xx+=4)if(R()<.34)win.rect(x+xx,-h+yy,1.9,2)}x+=w+(R()<.25?rr(2,14):0)}return{p,b,win,side}})}
function sky(){const{W,H,night,dusk,lit,time}=C;g.setTransform(D,0,0,D,0,0);const y0=H/2+cam.h*cam.z,s=K.sky||{},q=g.createLinearGradient(0,Math.min(0,y0-330*cam.z),0,Math.max(40,y0)),c3=(a,b,c)=>mix(mix(a,b,dusk),c,night);q.addColorStop(0,c3(...(s.top||['#3e93c4','#3b5590','#0a1430'])));q.addColorStop(1,c3(...(s.low||['#cfe8ec','#ffab74','#3b4670'])));g.fillStyle=q;g.fillRect(0,0,W,H);
 if(night>.1){g.fillStyle='#fff';for(const s of stars){g.globalAlpha=night*.8*(.6+.4*Math.sin(time+s[0]*90));g.fillRect(s[0]*W,s[1]*H,s[2],s[2])}g.globalAlpha=1}
 C.world(.1);g.globalAlpha=lerp(.8,.16,night);g.fillStyle=mix('#ffffff','#ffd0b0',dusk);for(const c of clouds){const x=((c[0]+time*.6+1000)%2000)-1000,r=c[2];g.beginPath();g.ellipse(x,-c[1],r,r*.16,0,0,T);g.ellipse(x+r*.3,-c[1]-r*.1,r*.5,r*.2,0,0,T);g.ellipse(x-r*.35,-c[1]-r*.05,r*.36,r*.14,0,0,T);g.fill()}g.globalAlpha=1;
 if(K.horizon){C.world(.1);K.horizon(c3)}
 layers.forEach((l,i)=>{C.world(l.p);const c=c3(...CITY[i]);g.fillStyle=c;g.fill(l.b);g.fillStyle=mix(c,'#0d1a33',.14);g.fill(l.side);g.globalAlpha=Math.max(.16,lit*.85);g.fillStyle=lit>.2?'#ffd890':'#ffffff';g.fill(l.win);g.globalAlpha=1})}
// ---- efeitos prontos ----
C.fireworks=(n=14,x=[30,150],h=[150,300])=>{for(let i=0;i<n;i++)shells.push({x:(i%2?1:-1)*rr(...x),h:rr(...h),t:i*.45+.1,c:pick(['#ffd36b','#ff6b4a','#9fe6ff','#ffb3d1','#fff6da'])})};
C.quake=(s=9)=>{quake=s};
function fx(dt){const S=(K.fit.h[1]-K.fit.h[0])/370;for(const s of shells){s.t-=dt;if(s.t<=0){s.done=1;for(let i=0;i<70;i++){const a=i/70*T,v=rr(26,52)*S;sparks.push({x:s.x,h:s.h,vx:Math.cos(a)*v,vh:Math.sin(a)*v,l:1,c:s.c})}}}shells=shells.filter(s=>!s.done);for(const p of sparks){p.x+=p.vx*dt;p.h+=p.vh*dt;p.vx*=1-.8*dt;p.vh=p.vh*(1-.8*dt)-5*S*dt;p.l-=dt/2.4}sparks=sparks.filter(p=>p.l>0);if(quake>0)quake-=dt}
function drawFx(){C.world();g.lineCap='round';g.lineWidth=.9*(K.fit.h[1]-K.fit.h[0])/370;for(const p of sparks){g.globalAlpha=cl(p.l*1.4);g.strokeStyle=p.c;g.beginPath();g.moveTo(p.x,-p.h);g.lineTo(p.x-p.vx*.16,-p.h+p.vh*.16);g.stroke()}g.globalAlpha=1;g.lineCap='butt'}
// ---- quadro ----
const ph=f=>{if(f){g.save();g.globalAlpha=1;f();g.restore()}};
const toS=(x,h)=>[(x-cam.x+C.shear*Math.max(0,h))*cam.z+C.W/2,(cam.h-h)*cam.z+C.H/2];
function draw(){sky();drawFx();C.world();ph(K.ground);C.shear=quake>0?Math.sin(performance.now()/260)*.022*Math.min(1,quake/3):0;
 const me=()=>C.world(1,C.shear);me();ph(K.back);for(const c of C.carriers)ph(()=>c.draw?c.draw(c):carBox(c));
 const hw=C.W/2/cam.z+3,hh=C.H/2/cam.z+3,vis=a=>Math.abs(a.x-cam.x)<hw&&Math.abs(a.h-cam.h)<hh,fr=K.inFront||(()=>false);
 for(const a of people)if(vis(a)&&!fr(a))person(a);for(const c of C.carriers)if(c.drawFront)ph(()=>c.drawFront(c));ph(K.front);C.world();for(const a of people)if(fr(a)&&vis(a))person(a);ph(K.top);
 if(follow){const q=toS(follow.x,follow.h+follow.sz/2);g.setTransform(D,0,0,D,0,0);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(q[0],q[1],follow.sz*cam.z*.75+5,0,T);g.stroke()}ruler();drawTags()}
const barH=()=>$('bar').offsetHeight,spotXY=s=>s.at?s.at():[s.x,s.h];
function drawTags(){const{W,H}=C;g.setTransform(D,0,0,D,0,0);tags=[];if(!names)return;g.font='700 14px '+FONT;g.textBaseline='middle';const used=[];K.spots.forEach((s,i)=>{const[x,y]=toS(...spotXY(s)),w=g.measureText(s.name).width+18,off=Math.max(26,Math.min(70,W*.07)),R=s.side!=='left',lx=R?x+off:x-off-w;if(y<70||y>H-barH()-14||x<-20||x>W+20||lx<64||lx+w>W-6)return;const b=[lx,y-13,w,26];if(used.some(u=>b[0]<u[0]+u[2]&&b[0]+b[2]>u[0]&&b[1]<u[1]+u[3]+3&&b[1]+b[3]+3>u[1]))return;used.push(b);tags.push([i,b]);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(R?lx:lx+w,y);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x,y,4,0,T);g.fill();g.fillStyle=i===spot?ACC:'#fff';g.beginPath();g.roundRect(...b,4);g.fill();g.fillStyle=i===spot?'#fff':INK;g.textAlign='left';g.fillText(s.name,lx+9,y+.5)});g.textBaseline='alphabetic'}
function ruler(){const H=C.H;g.setTransform(D,0,0,D,0,0);const st=[1,2,5,10,25,50,100].find(s=>s*cam.z>44)||100;g.font='700 13px '+FONT;g.textAlign='left';const top=$('hd').offsetHeight+16,bot=H-barH()-8;for(let h=Math.ceil((cam.h-H/2/cam.z)/st)*st;h<=(K.rulerMax??1e9);h+=st){const y=(cam.h-h)*cam.z+H/2;if(y<top)break;if(y>bot)continue;g.fillStyle='#0d1a3380';g.fillRect(0,y-9,h<0||h>99?58:50,18);g.fillStyle='#fff';g.fillRect(0,y-1,8,2);g.fillText(h+' m',12,y+4.5)}}
// ---- câmera e interface ----
const small=()=>C.W<=760,full=()=>{const b=barH(),t=small()?$('hd').offsetHeight:0,f=K.fit,av=C.H-b-t,z=f.mode==='width'?Math.max(av/(f.h[1]-f.h[0])*.6,Math.min(av/(f.h[1]-f.h[0]),C.W/f.w)):av/(f.h[1]-f.h[0]);return{x:f.x||0,h:(f.h[0]+f.h[1])/2-(b-t)/2/z,z}},minZ=()=>full().z*.75;
function view(x,h,span){const b=barH(),c=small()&&!$('card').hidden?$('card').offsetHeight+10:0,z=Math.min((C.H-b-c)/span,C.W/(span*.8));return{x,h:h-(b+c)/2/z,z}}
const clamp=()=>{cam.x=cl(cam.x,...K.bounds.x);cam.h=cl(cam.h,...K.bounds.h)};
const zoomAt=(sx,sy,f)=>{const z=cl(cam.z*f,minZ(),70),wx=cam.x+(sx-C.W/2)/cam.z,wh=cam.h-(sy-C.H/2)/cam.z;cam.z=z;if(!follow){cam.x=wx-(sx-C.W/2)/z;cam.h=wh+(sy-C.H/2)/z}goal=null;clamp()};
const show=()=>{$('card').hidden=false;document.body.classList.add('card')};
const close=C.close=()=>{$('card').hidden=true;document.body.classList.remove('card');follow=null;spot=-1;$('lugar').value=''};
const open=C.open=i=>{follow=null;spot=i;const s=K.spots[i],[x,h]=spotXY(s),cx=K.fit.x||0;$('t').textContent=s.name;$('sub').textContent=s.sub;$('txt').textContent=s.text;$('ant').hidden=false;$('prox').textContent=UI.next;show();$('lugar').value=i;goal=view(cx+(x-cx)*(K.focus??.95),h,s.span||30)};
const track=C.track=a=>{spot=-1;$('lugar').value='';follow=a;$('t').textContent=a.name;$('ant').hidden=true;$('prox').textContent=UI.other;last='';status();show();goal=null;folZ=Math.max(cam.z,16)};
function status(){const a=follow,h=Math.round(a.h),s=a.role+', '+(h<0?UI.below:h?UI.above:UI.level).replace('#',Math.abs(h));if($('sub').textContent!==s)$('sub').textContent=s;if(last!==a.say)$('txt').textContent=last=(a.say||UI.walking)+'.'}
C.showAll=()=>{close();goal=full()};C.flyTo=(x,h,span)=>{close();goal=view(x,h,span)};
const setPlay=C.setPlay=v=>{play=v;$('play').textContent=v?UI.pause:UI.play};C.setHour=h=>{C.hour=h};
function wire(){K.spots.forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=s.name;$('lugar').append(o)});
 const btn=(txt,tog,f)=>{const b=document.createElement('button');b.textContent=txt;if(tog)b.setAttribute('aria-pressed','false');b.onclick=()=>{if(tog){const v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);f(v)}else f()};$('acts').append(b);return b};
 for(const a of K.actions||[])btn(a.label,a.toggle,v=>{setPlay(true);a.run(v)}).id='act-'+a.id;btn(UI.names,true,v=>names=v).setAttribute('aria-pressed','true');
 $('lugar').options[0].textContent=UI.places;$('fit').textContent=UI.all;$('ant').textContent=UI.prev;$('hora').min=K.hours[0];$('hora').max=K.hours[1];
 $('x').onclick=close;$('ant').onclick=()=>open((spot+K.spots.length-1)%K.spots.length);$('prox').onclick=()=>follow?track(pick(people)):open((spot+1)%K.spots.length);$('lugar').onchange=e=>e.target.value===''?close():open(+e.target.value);
 $('fit').onclick=C.showAll;$('mais').onclick=()=>{zoomAt(C.W/2,C.H/2,1.5);folZ=cam.z};$('menos').onclick=()=>{zoomAt(C.W/2,C.H/2,1/1.5);folZ=cam.z};$('play').onclick=()=>setPlay(!play);$('vel').onclick=()=>$('vel').setAttribute('aria-pressed',fast=!fast);$('hora').oninput=e=>C.hour=+e.target.value;
 const pt=new Map();let moved=0,pd=0;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.offsetX,e.offsetY]);if(pt.size===1)moved=0;pd=0};
 cv.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.offsetX,e.offsetY];if(pt.size===1){moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);if(moved>6){if(follow)close();goal=null;cam.x-=(n[0]-o[0])/cam.z;cam.h+=(n[1]-o[1])/cam.z;clamp()}}pt.set(e.pointerId,n);if(pt.size===2){moved=99;const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd){zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pd);folZ=cam.z}pd=d}};
 cv.onpointerup=e=>{const one=pt.size===1;pt.delete(e.pointerId);pd=0;if(!one||moved>6)return;const x=e.offsetX,y=e.offsetY;for(const[i,b]of tags)if(x>b[0]-4&&x<b[0]+b[2]+4&&y>b[1]-8&&y<b[1]+b[3]+8)return open(i);let best=null,bd=Math.max(18,cam.z);for(const a of people){const q=toS(a.x,a.h+a.sz/2),d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;best=a}}if(best)track(best)};
 cv.onpointercancel=e=>{pt.delete(e.pointerId);pd=0};cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.offsetX,e.offsetY,Math.exp(-cl(e.deltaY*(e.deltaMode?18:1),-120,120)*.0022));folZ=cam.z},{passive:false});cv.ondblclick=e=>{if(!follow)zoomAt(e.offsetX,e.offsetY,2)};
 cv.onkeydown=e=>{const k=e.key,m=50/cam.z,d={ArrowLeft:[-m,0],ArrowRight:[m,0],ArrowUp:[0,m],ArrowDown:[0,-m]}[k];if(d){if(follow)close();goal=null;cam.x+=d[0];cam.h+=d[1];clamp()}else if(k==='+'||k==='=')$('mais').click();else if(k==='-')$('menos').click();else if(k===' ')setPlay(!play);else if(k==='Escape')close();else return;e.preventDefault()}}
function size(){C.W=innerWidth;C.H=innerHeight;D=Math.min(2,devicePixelRatio||1);cv.width=C.W*D;cv.height=C.H*D;const st=document.body.style;st.setProperty('--barh',barH()+'px');st.setProperty('--hd',$('hd').offsetHeight+'px');if(first&&C.H>0){Object.assign(cam,full());first=false}else if(!follow&&spot<0)goal=full()}
let pv=performance.now();function frame(n){const r=Math.min(.05,(n-pv)/1000),[h0,h1]=K.hours;pv=n;if(play){const k=fast?4:1;for(let i=0;i<k;i++)sim(r);C.hour+=r*k/60;if(C.hour>h1)C.hour=h0;fx(r)}
 const s=(K.sunset||18.2)-18.2,h=C.hour-s;C.night=ss(17.6,19.2,h)+1-ss(5,6.5,C.hour);C.dusk=ss(16,17.6,h)*(1-ss(18,19.3,h));C.lit=Math.min(1,ss(17.4,18.4,h)+1-ss(5.5,6.5,C.hour));C.night=Math.min(1,C.night);
 $('hora').value=C.hour;const mm=Math.floor(C.hour*60+.01),t=String(mm/60|0).padStart(2,'0')+':'+String(mm%60).padStart(2,'0');if($('rel').textContent!==t)$('rel').textContent=t;
 if(follow){const b=barH()+(small()?$('card').offsetHeight:0);folZ=cl(folZ,minZ(),70);goal={x:follow.x,h:follow.h+1-b/2/cam.z,z:folZ};status()}
 if(goal){const t=1-Math.exp(-r*4);cam.z*=Math.pow(goal.z/cam.z,t);cam.x+=(goal.x-cam.x)*t;cam.h+=(goal.h-cam.h)*t;if(!follow&&Math.abs(goal.z/cam.z-1)<.002&&Math.hypot(goal.x-cam.x,goal.h-cam.h)*cam.z<.5)goal=null}draw();requestAnimationFrame(frame)}
// ---- validação: erro claro em vez de tela vazia ----
function validate(){const bad=[],fl=(f,w)=>{if(!F[f])bad.push(w+': andar "'+f+'" não existe')};for(const k of['floors','fit','bounds','hours','spots','plan','spawn'])if(!K[k])bad.push('falta "'+k+'"');if(bad.length)throw Error('Cena: '+bad.join('; '));for(const c of K.carriers||[]){if(!(c.stops||[]).length||c.stops.length<2)bad.push('transporte "'+c.grp+'" precisa de 2 ou mais paradas');else c.stops.forEach(s=>fl(s.fl,'transporte '+c.grp))}for(const s of K.staff||[])fl(s.fl,'staff '+s.name);for(const s of K.spots)if(!s.name||!s.sub||!s.text||(!s.at&&(!isFinite(s.x)||!isFinite(s.h))))bad.push('lugar incompleto: '+(s.name||'?'));if(bad.length)throw Error('Cena: '+bad.join('; '))}
// usado por scripts/check.py: roda a simulação e aponta problemas
C.audit=(sec=900)=>{const n=people.length,out=[],seen=new Map();for(let t=0;t<sec;t+=.1){sim(.1);for(const a of people){if(!isFinite(a.x)||!isFinite(a.h))seen.set(a.name,'posição inválida');else if(a.still>150)seen.set(a.name,'parado há mais de 150 s em '+a.fl+(a.wt?' esperando '+a.wt.grp+' para '+a.wt.to:''));else if(!a.riding&&!a.update&&!(a.q[0]&&a.q[0].k==='m')&&!a.post&&(a.x<F[a.fl].a-1||a.x>F[a.fl].b+1))seen.set(a.name,'fora do andar '+a.fl)}}for(const[k,v]of seen)out.push(k+': '+v);const by={};people.forEach(a=>by[a.fl]=(by[a.fl]||0)+1);return{pessoas:n,problemas:out,porAndar:by}};
C.start=k=>{K=k;F=k.floors||{};C.F=F;UI=Object.assign({pause:'Pausar',play:'Continuar',places:'Lugares',names:'Nomes',all:'Inteira',prev:'Anterior',next:'Próximo',other:'Seguir outra pessoa',walking:'Caminhando',waiting:'Esperando',riding:'A caminho',above:'a # m do chão',below:'# m abaixo do chão',level:'no nível da rua'},k.ui);validate();seed=k.seed||7;
 if(k.city!==false)buildCity(Object.assign({scale:1,clear:110},k.city));stars=Array.from({length:110},()=>[R(),R()*.65,rr(.5,1.5)]);clouds=Array.from({length:7},(_,i)=>[i*260-800+rr(0,120),rr(...(k.cloudH||[150,330])),rr(26,58)*(k.cloudScale||1)]);
 for(const[i,c]of(k.carriers||[]).entries()){const s=(c.start||0)%c.stops.length;C.carriers.push(Object.assign({speed:7.5,dwell:5,cap:9,w:2.3,t:2.7},c,{i:s,d:s===c.stops.length-1?-1:1,x:c.stops[s].x,h:F[c.stops[s].fl].h,wait:2+i*1.3,tr:0,on:[]}))}
 const nm=k.names||[['Ana','Léo','Bia','Caio','Nina','Rui'],['Silva','Souza','Lima','Rocha']];for(let i=0;i<(k.count||120);i++)people.push(mk(Object.assign({name:pick(nm[0])+' '+pick(nm[1]),role:'Visitante'},k.spawn(i))));
 for(const s of k.staff||[])people.push(mk(Object.assign({x:s.post?s.post[0]:0,v:.8,sz:1.68,hr:HR[0]},s)));C.hour=k.startHour??(k.hours[0]+k.hours[1])/2;wire();setPlay(!matchMedia('(prefers-reduced-motion:reduce)').matches);for(let i=0;i<(k.warm??300)*5;i++)sim(.2);addEventListener('resize',size);size();requestAnimationFrame(frame)};
return C})();
