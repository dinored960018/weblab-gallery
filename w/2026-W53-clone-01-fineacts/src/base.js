(()=>{
const D=document,R=D.documentElement,$=(s,r=D)=>r.querySelector(s),$$=(s,r=D)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,hov=matchMedia('(hover: hover)').matches;
const g=window.gsap,ST=window.ScrollTrigger,SP=window.SplitText,on=!!(g&&ST&&SP)&&!calm;
if(!on){R.classList.remove('anim','has-intro')}
if(g){g.registerPlugin(...[ST,SP,window.CustomEase,window.Draggable,window.InertiaPlugin].filter(Boolean));window.CustomEase&&CustomEase.create('soft','0.33,0,0,1')}
const KS=window.KS={D,R,$,$$,calm,hov,g,ST,SP,on,mq:(q)=>matchMedia(q).matches,fonts:D.fonts?D.fonts.ready:Promise.resolve(),mask(m){m.style.overflow='visible';m.style.clipPath='inset(-.12em -.1em -.2em)'},refresh(){ST&&ST.refresh()}};

/* 사진: 보이는 순서대로 100ms 간격 */
let q=[],qt;const show=n=>{n.addEventListener('animationend',()=>n.classList.add('done'),{once:true});n.classList.add('in')};
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);q.push(e.target)}});clearTimeout(qt);qt=setTimeout(()=>{const b=q;q=[];b.map(n=>[n,n.getBoundingClientRect()]).sort((a,b)=>Math.abs(a[1].top-b[1].top)>10?a[1].top-b[1].top:a[1].left-b[1].left).forEach(([n],i)=>setTimeout(show,100*i,n))},100)},{rootMargin:'0px 0px -15% 0px'});
KS.photos=(r=D)=>$$('[data-ph]:not(.in)',r).forEach(n=>on?io.observe(n):show(n));

/* 스크롤 등장 */
KS.reveal=(r=D)=>{if(!on)return;
const t=$$('[data-t],[data-l],[data-i],[data-lx]',r);
t.forEach(n=>{if(n.matches('[data-t]')){n._c=new SP(n,{type:'words,chars'}).chars;g.set(n._c,{yPercent:115})}else if(n.matches('[data-l]')){n._s=new SP(n,{type:'lines',mask:'lines'});n._s.masks.forEach(KS.mask);g.set(n._s.lines,{yPercent:140})}});
ST.batch(t,{start:'top 85%',once:true,batchMax:50,interval:.05,onEnter:b=>{let k=0;b.forEach(n=>{const d=n.getBoundingClientRect().bottom<0?0:k++*.066;
if(n._c){g.set(n,{opacity:1});g.to(n._c,{yPercent:0,duration:.667,stagger:.033,delay:d,ease:'soft'})}
else if(n._s){g.set(n,{opacity:1});g.to(n._s.lines,{yPercent:0,duration:.667,stagger:.066,delay:d,ease:'soft',onComplete:()=>n._s.revert()})}
else g.to(n,{y:0,scaleX:1,autoAlpha:1,duration:.667,delay:d,ease:'soft'})})}})};
KS.head=()=>{const h=$('[data-head]');if(!h||!on)return;
const t=$('[data-hd]',h),s=$('[data-hs]',h),o=$$('[data-ho]',h);
setTimeout(()=>$$('[data-ph]',h).slice(0,1).forEach(show),500);
if(t){const c=new SP(t,{type:'chars'}).chars;g.set(t,{opacity:1});g.fromTo(c,{yPercent:115},{yPercent:0,duration:.5,stagger:.05,delay:.35,ease:'soft'})}
if(s){const l=new SP(s,{type:'lines',mask:'lines'});l.masks.forEach(KS.mask);g.set(s,{opacity:1});g.fromTo(l.lines,{yPercent:140},{yPercent:0,duration:.667,stagger:.066,delay:.4,ease:'soft',onComplete:()=>l.revert()})}
g.fromTo(o,{autoAlpha:0,y:'1em'},{autoAlpha:1,y:0,duration:.33,delay:.62,stagger:.033,ease:'soft'})};

/* 머리글: 100px 넘으면 내려갈 때 숨고 올라올 때 나온다 */
const bar=$('.bar');let py=scrollY,tk=0;
addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;const y=scrollY;bar.classList.toggle('on',y>100);bar.classList.toggle('up-out',y>100&&y>py);if(y<=py)bar.classList.remove('up-out');py=y})},{passive:true});

/* 모바일 메뉴 */
const m=$('.menu'),tog=$('.tog');if(m&&tog){let tl;const its=$$('li,p',m),rest=$$('main,footer');
const open=()=>{m.classList.add('open');m.inert=false;tog.setAttribute('aria-expanded','true');D.body.style.overflow='hidden';rest.forEach(n=>n.inert=true);
if(on){tl&&tl.kill();g.set(its,{y:20,autoAlpha:0});tl=g.timeline().to(m,{clipPath:'inset(0 0 0% 0)',duration:.8,ease:'power2.inOut'}).to(its,{y:0,autoAlpha:1,duration:.667,stagger:.033,ease:'soft'},'-=.3')}
$('.menu__x').focus({preventScroll:true})};
const close=(f=true)=>{if(!m.classList.contains('open'))return;m.inert=true;tog.setAttribute('aria-expanded','false');D.body.style.overflow='';rest.forEach(n=>n.inert=false);const end=()=>m.classList.remove('open');
if(on){tl&&tl.kill();tl=g.timeline({onComplete:end}).to(m,{clipPath:'inset(0 0 100% 0)',duration:.8,ease:'power2.inOut'})}else end();f&&tog.focus({preventScroll:true})};
tog.onclick=open;$('.menu__x').onclick=()=>close();
m.addEventListener('click',e=>{if(!e.target.closest('a,button'))close()});
addEventListener('keydown',e=>e.key==='Escape'&&close());matchMedia('(min-width:801px)').addEventListener('change',e=>e.matches&&close(false))}

/* 아코디언: 하나만 열린다 */
KS.acc=()=>$$('.acc').forEach(a=>{const rows=[...a.children];
const set=(r,o)=>{const b=$('button',r),p=$('.pan',r);b.setAttribute('aria-expanded',o);r.classList.toggle('open',o);p.style.maxHeight=o?p.scrollHeight+'px':'0px';
if(o){p.addEventListener('transitionend',()=>{if(r.classList.contains('open')){p.style.maxHeight='none';KS.refresh()}},{once:true});
if(on){const s=$$('p,li',p).map(n=>new SP(n,{type:'lines'})),l=s.flatMap(x=>x.lines);g.fromTo(l,{y:'1em'},{y:0,duration:.667,stagger:.033,ease:'soft'});g.fromTo(l,{opacity:0},{opacity:1,duration:1.2,stagger:.033,ease:'power1.out',onComplete:()=>s.forEach(x=>x.revert())})}}
else p.addEventListener('transitionend',KS.refresh,{once:true})};
rows.forEach(r=>$('button',r).onclick=()=>{const was=r.classList.contains('open');rows.forEach(x=>{if(x.classList.contains('open')){const p=$('.pan',x);p.style.maxHeight=p.scrollHeight+'px';p.offsetHeight;set(x,false)}});was||set(r,true)})});

/* 따라다니는 커서 */
const cur=$('.cur');if(cur&&hov&&g){const b=$('span',cur),x=g.quickTo(cur,'x',{duration:.1}),y=g.quickTo(cur,'y',{duration:.1}),W={read:'Read',drag:'Drag',zoom:'Zoom'};
addEventListener('pointermove',e=>{x(e.clientX);y(e.clientY);cur.style.opacity=1;const t=e.target.closest&&e.target.closest('[data-cur]');const k=t&&t.dataset.cur;cur.className='cur'+(k?' on '+k:'');if(k)b.textContent=W[k]},{passive:true});addEventListener('scroll',()=>{if(cur.classList.contains('on')&&!$('[data-cur]:hover'))cur.className='cur'},{passive:true})}

/* 바닥글 글자: 물리로 떨어진다 */
const ft=$('.ft'),mq=$('.mq');if(mq&&window.Matter&&!calm){const M=window.Matter;let done=false;
const go=()=>{if(done)return;done=true;mq.removeEventListener('pointerenter',go);const o=mq.getBoundingClientRect(),F=ft.getBoundingClientRect(),mn=$('.ft__menus').getBoundingClientRect();
const cv=D.createElement('canvas').getContext('2d'),cs=getComputedStyle(mq),fs=parseFloat(cs.fontSize);cv.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
const L=[];$$('.w',mq).forEach(w=>{const tx=w.firstChild;for(let i=0;i<tx.length;i++){const r=D.createRange();r.setStart(tx,i);r.setEnd(tx,i+1);const b=r.getBoundingClientRect(),c=tx.data[i].toUpperCase(),k=cv.measureText(c);L.push({c,l:b.left-o.left,t:b.top-o.top,w:b.width,h:b.height,k})}});
/* 글자 먹 상자: 기준선은 줄 상자 가운데에서 글꼴 상자로 구한다 */
const box=D.createElement('div');box.setAttribute('aria-hidden','true');mq.setAttribute('role','img');mq.setAttribute('aria-label',mq.textContent.trim());
const e=M.Engine.create({gravity:{x:0,y:.8}}),B=M.Bodies,W=innerWidth,X=-o.left,fy=mn.top-o.top,by=F.bottom-o.top,s={isStatic:true,friction:.05,restitution:.9};
const st=[];if(W<=800){st.push(B.rectangle(X+W/2,fy,W+100,20,s))}else{const t=X+.35*W;st.push(B.rectangle((X+t)/2,fy,t-X+50,20,s),B.rectangle((t+X+W)/2,by,X+W-t+50,20,s),B.rectangle(t,(fy+by)/2,20,by-fy,{...s,restitution:.5}))}
st.push(B.rectangle(X+W/2,-60,W+100,20,s),B.rectangle(X-25,by/2,50,3*by,{isStatic:true,restitution:.5}),B.rectangle(X+W+25,by/2,50,3*by,{isStatic:true,restitution:.5}));M.Composite.add(e.world,st);
mq.style.height=o.height+'px';mq.textContent='';mq.append(box);ft.classList.add('fall');
const P=L.map(a=>{const n=D.createElement('span');n.className='lt';n.textContent=a.c;box.append(n);const as=a.k.fontBoundingBoxAscent,de=a.k.fontBoundingBoxDescent,base=a.t+(a.h-(as+de))/2+as;
const il=a.l-a.k.actualBoundingBoxLeft,iw=a.k.actualBoundingBoxLeft+a.k.actualBoundingBoxRight,it=base-a.k.actualBoundingBoxAscent,ih=a.k.actualBoundingBoxAscent+a.k.actualBoundingBoxDescent;
const cx=il+iw/2,cy=it+ih/2,b=B.rectangle(cx,cy,iw,ih,{restitution:.65,friction:.1,frictionAir:.003});n.style.transform=`translate(${a.l}px,${a.t}px)`;const nr=n.getBoundingClientRect();const dy=a.t+(a.h-nr.height)/2;n.style.transformOrigin=`${cx-a.l}px ${cy-dy}px`;
M.Composite.add(e.world,b);M.Body.setVelocity(b,{x:.02*(W/2-o.left-cx)+4*(Math.random()-.5),y:3*(Math.random()-.5)});M.Body.setAngularVelocity(b,.3*(Math.random()-.5));return{n,b,l:a.l,t:dy,cx,cy}});
let mx=null,pv=null,vis=true,last=performance.now();addEventListener('pointermove',v=>{if(v.pointerType==='mouse')mx={x:v.clientX,y:v.clientY}},{passive:true});
/* 손가락으로 집기 */
let con=null,pid;box.addEventListener('pointerdown',v=>{if(v.pointerType==='mouse'||con)return;const r=mq.getBoundingClientRect(),p={x:v.clientX-r.left,y:v.clientY-r.top};let b=M.Query.point(P.map(i=>i.b),p)[0];if(!b)return;pid=v.pointerId;con=M.Constraint.create({pointA:p,bodyB:b,pointB:{x:p.x-b.position.x,y:p.y-b.position.y},length:.01,stiffness:.1});M.Composite.add(e.world,con)},{passive:true});
addEventListener('pointermove',v=>{if(con&&v.pointerId===pid){const r=mq.getBoundingClientRect();con.pointA={x:v.clientX-r.left,y:v.clientY-r.top}}},{passive:true});
['pointerup','pointercancel'].forEach(k=>addEventListener(k,v=>{if(con&&v.pointerId===pid){M.Composite.remove(e.world,con);con=null}}));
new IntersectionObserver(a=>{vis=a[0].isIntersecting;if(vis){last=performance.now();requestAnimationFrame(tick)}}).observe(ft);
let run=0;function tick(t){if(!vis){run=0;return}if(run===t)return;run=t;const r=mq.getBoundingClientRect(),bs=P.map(i=>i.b);
if(mx){const c={x:mx.x-r.left,y:mx.y-r.top};if(pv){const h=c.x-pv.x,d=c.y-pv.y,u=Math.hypot(h,d);if(u>.5){const gx=h/u,gy=d/u;M.Query.ray(bs,pv,c,24).forEach(({body:i})=>{const n=(u-(i.velocity.x*gx+i.velocity.y*gy))*.6;if(n<=0)return;M.Body.setVelocity(i,{x:i.velocity.x+gx*n,y:i.velocity.y+gy*n});const p=c.x-i.position.x,f=c.y-i.position.y,v=Math.hypot(i.bounds.max.x-i.bounds.min.x,i.bounds.max.y-i.bounds.min.y)/2;M.Body.setAngularVelocity(i,i.angularVelocity+(p*gy-f*gx)/(v*v)*n*.5)})}}pv=c}
M.Engine.update(e,Math.min(Math.max(t-last,1),16));last=t;
P.forEach(i=>{const v=i.b.velocity,s=Math.hypot(v.x,v.y);if(s>30)M.Body.setVelocity(i.b,{x:v.x/s*30,y:v.y/s*30});i.n.style.transform=`translate(${i.l+i.b.position.x-i.cx}px,${i.t+i.b.position.y-i.cy}px) rotate(${i.b.angle}rad)`});requestAnimationFrame(tick)}};
KS.fonts.then(()=>{if(hov)mq.addEventListener('pointerenter',go);else new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();setTimeout(go,1000)}},{threshold:.6}).observe(mq)})}

/* 여는 화면: 첫 방문 · 24시간에 한 번 */
const intro=$('.intro');
KS.start=()=>new Promise(ok=>{if(!on||!R.classList.contains('has-intro')){R.classList.remove('has-intro');return ok(false)}
const $i=s=>$(s,intro),k=$i('.a1'),s=$i('.a2'),a=$i('.sA'),i=$i('.sI'),r=$i('.sR'),t0=$i('.sT');
try{localStorage.setItem('ks-intro-seen',String(Date.now()))}catch(e){}
g.set([k,s],{y:'115%'});g.set(i,{y:'220%',opacity:0});
KS.fonts.then(()=>{const l=g.timeline({onComplete:()=>{intro.classList.remove('leaving');ok(true)}});
l.to(k,{y:'0%',duration:.9,ease:'power3.out'},0).to(s,{y:'0%',duration:.9,ease:'power3.out'},.27).to({},{duration:.1});let h=l.duration();
l.to(i,{opacity:1,duration:.2,ease:'none'},h).to(i,{y:'100%',duration:.45,ease:'power2.out'},h);const d=l.duration();
l.to(i,{y:'-20%',rotation:14,duration:.4,ease:'power1.inOut'},d).to(a,{y:'-100%',rotation:-8,duration:.3,ease:'power1.inOut'},d).to(t0,{x:'12%',duration:.5,ease:'power2.out'},d)
.to(r,{x:'-14%',y:'-90%',rotation:7,duration:.3,ease:'power1.out'},d+.02).to(r,{x:'-26%',y:0,rotation:7,duration:.55,ease:'back.out(1.6)'},d+.32)
.to(a,{y:()=>-(innerHeight+a.offsetHeight),rotation:-28,duration:.5,ease:'power2.in'},d+.25).to({},{duration:.6})
.to(intro,{y:'-100%',duration:.9,ease:'power3.inOut',onStart:()=>{intro.classList.add('leaving');R.classList.remove('has-intro');D.dispatchEvent(new Event('ks:in'))}})})});
KS.boot=()=>{const p=KS.start();const run=()=>KS.fonts.then(()=>{KS.head();KS.reveal();KS.photos();KS.acc();KS.refresh()});if(R.classList.contains('has-intro'))D.addEventListener('ks:in',run,{once:true});else run();return p};
})();
/* 거르기 판: 열 때 .8s, 항목은 20px 아래에서 */
window.KS.panel=(tg,pan,box)=>{const {g,on,$$}=window.KS;pan.inert=true;tg.onclick=()=>{const o=box.classList.toggle('open');pan.inert=!o;tg.setAttribute('aria-expanded',o);
if(!on){pan.style.height=o?'auto':0;return}g.to(pan,{height:o?'auto':0,duration:.8,ease:'soft',overwrite:true,onComplete:window.KS.refresh});if(o)$$('.fcol',pan).forEach(c=>g.fromTo($$('button',c),{y:20,autoAlpha:0},{y:0,autoAlpha:1,duration:.667,stagger:.033,ease:'soft'}))};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('open')){tg.click();tg.focus()}})};
