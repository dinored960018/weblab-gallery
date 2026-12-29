(()=>{const {$,$$,g,ST,SP,on,D,R,KS=window.KS}=window.KS;
/* 1. 첫 화면: 6색이 아래에서 차오르고 마지막 줄이 바뀐다 */
const hero=$('.hero'),bgs=$$('.hero__bgs i'),sw=$$('.swap span',hero);
if(on)KS.fonts.then(()=>{const s=sw.map(n=>new SP(n,{type:'words'}).words),st=new SP($('.st',hero),{type:'lines,words',mask:'lines'});st.masks.forEach(KS.mask);
s.forEach(w=>g.set(w,{yPercent:125}));g.set(sw,{y:0,yPercent:0});g.set(st.words,{yPercent:125});let c=0,z=0,vis=true,hold=null;
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&hold){hold();hold=null}}).observe(hero);
const next=()=>g.delayedCall(1,()=>vis?adv():hold=adv);
const adv=()=>{const n=(c+1)%bgs.length;z++;g.set(bgs[n],{scaleY:0,zIndex:z});g.set(s[n],{yPercent:125});const o={duration:.667,ease:'power3.inOut',stagger:.033};
g.timeline({onComplete:()=>{c=n;next()}}).to(s[c],{yPercent:-125,...o},0).to(s[n],{yPercent:0,...o},0).to(bgs[n],{scaleY:1,duration:.9,ease:'power3.inOut'},0).call(()=>D.dispatchEvent(new CustomEvent('ks:tint',{detail:bgs[n]})),null,.72)};
const play=d=>{hero.classList.add('go');g.to([...st.words,...s[0]],{yPercent:0,duration:.667,ease:'soft',stagger:.033,delay:d,onStart:()=>hero.classList.add('in'),onComplete:()=>{hero.classList.add('ready');next()}})};
hero.classList.add('split');$('h1',hero).style.visibility='visible';
if(R.classList.contains('has-intro'))D.addEventListener('ks:in',()=>play(.3),{once:true});else play(0)});
/* 첫 화면이 보이는 동안 문서 바탕을 그 색으로 물들인다 */
let tc=getComputedStyle(bgs[0]).backgroundColor,tv=true;const tint=()=>D.body.style.backgroundColor=tv?tc:'';tint();new IntersectionObserver(e=>{tv=e[0].isIntersecting;tint()}).observe(hero);D.addEventListener('ks:tint',e=>{tc=getComputedStyle(e.detail).backgroundColor;tint()});
/* 2. 작업 목록: 가리키면 사진이 기울어 올라온다 */
const up=(im,z)=>{g.killTweensOf(im);g.set(im,{yPercent:115,rotation:5,scale:1.1,zIndex:z});g.to(im,{yPercent:0,rotation:0,scale:1,duration:.667,ease:'soft'})};
{const it=$$('.work__l a'),im=$$('.work__m a');let a=0,z=1;const set=i=>{if(i===a)return;a=i;it.forEach((n,k)=>n.classList.toggle('is-on',k===i));const m=im[i];z++;m.classList.add('show');im.forEach((n,k)=>{n.tabIndex=-1});if(on)up(m,z);else{im.forEach((n,k)=>n.classList.toggle('show',k===i))}};
it.forEach((n,i)=>{n.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&set(i));n.addEventListener('focus',()=>set(i))});
if(on)ST.matchMedia({'(max-width:800px)':()=>{const sec=$('.work'),off=()=>{const t=sec.getBoundingClientRect().top,c=$('.work .g20').getBoundingClientRect().top-t,b=$('.work__m').getBoundingClientRect().bottom-t,p=parseFloat(getComputedStyle(sec).paddingBottom)||0;return Math.round(Math.max(0,Math.min(b+64-innerHeight,c-p)))};
ST.create({trigger:sec,start:()=>`top+=${off()} top`,end:()=>'+='+it.length*innerHeight*.6,pin:true,invalidateOnRefresh:true,onUpdate:s=>set(Math.min(it.length-1,Math.floor(s.progress*it.length)))})}})}
/* 3. We: 고정하고 목록이 지나간다 */
{const sec=$('.we'),ul=$('.we__l'),li=$$('.we__l li'),im=$$('.we__m img');let a=0;
const cls=i=>li.forEach((n,k)=>n.classList.toggle('is-on',k===i));
const set=i=>{if(i===a)return;const f=i>a,o=a;a=i;cls(i);const n=im[i],p=im[o];n.classList.add('show');
if(f){g.killTweensOf(n);g.set(n,{yPercent:100,rotation:5,scale:1.1,opacity:1,zIndex:i+1});g.to(n,{yPercent:0,rotation:0,scale:1,duration:.667,ease:'soft'})}
else{g.killTweensOf([n,p]);g.set(n,{yPercent:0,rotation:0,scale:1,opacity:1,zIndex:i+1});g.set(p,{zIndex:o+1});g.to(p,{yPercent:110,rotation:5,scale:1.1,duration:.667,ease:'soft',onComplete:()=>g.set(p,{opacity:0})})}};
if(on){const mm=g.matchMedia();mm.add('(min-width:641px)',()=>{const T=li.length;let h,off;const ms=()=>{g.set(li,{y:0});g.set(ul,{height:'auto'});h=li[0].offsetHeight;off=(ul.offsetHeight-h)/2};ms();g.set(li,{y:()=>off});
const tl=g.timeline({scrollTrigger:{trigger:sec,start:'top top',end:()=>'+='+T*h,scrub:true,pin:true,invalidateOnRefresh:true,anticipatePin:1,onRefreshInit:ms,onUpdate:s=>set(Math.min(T-1,Math.ceil(s.progress*(T-1)-.02)))}});
tl.fromTo(li,{y:()=>off},{y:()=>off-(T-1)*h,duration:T-1,ease:'none'});return()=>{a=0;cls(0);im.forEach((n,k)=>{g.set(n,{clearProps:'all'});n.classList.toggle('show',!k)});g.set(li,{clearProps:'all'})}});
mm.add('(max-width:640px)',()=>{ST.create({trigger:ul,start:'top 60%',end:()=>'+='+li.reduce((s,n)=>s+n.offsetHeight,0),onUpdate:s=>{const i=Math.min(li.length-1,Math.floor(s.progress*li.length));if(i!==a){a=i;cls(i)}}})})}}
/* 4. 숫자: 글자가 위로 빠지고 아래에서 들어온다 */
{const bt=$$('.stats__l button'),n=$('.stats__n span');let a=0,tw=null,pend=null,sp=null;
const mk=t=>t.replace('+','<i>+</i>');const num=t=>{if(!on){n.innerHTML=mk(t);return}sp=new SP(n,{type:'chars',aria:'none'});tw=g.to(sp.chars,{yPercent:-125,duration:.35,stagger:.03,ease:'power2.in',onComplete:()=>{sp.revert();n.innerHTML=mk(t);sp=new SP(n,{type:'chars',aria:'none'});g.set(sp.chars,{yPercent:125});tw=g.to(sp.chars,{yPercent:0,duration:.45,stagger:.035,ease:'power2.out',onComplete:()=>{sp.revert();tw=null;if(pend!=null&&pend!==a){a=pend;num(bt[a].dataset.n)}pend=null}})}})};
const set=i=>{if(i===(pend??a))return;bt.forEach((b,k)=>{b.classList.toggle('is-on',k===i);b.setAttribute('aria-pressed',k===i)});if(KS.mq('(max-width:800px)')){a=i;count(i);return}if(tw){pend=i;tw.timeScale(3);return}a=i;num(bt[i].dataset.n)};
const count=i=>{const e=$('.inl em',bt[i].parentNode);if(!e||e._d)return;e._d=1;const f=bt[i].dataset.n,m=f.match(/^([\d,]+)(.*)$/),o={v:0};if(!on)return e.textContent=f;g.to(o,{v:+m[1],duration:1.2,ease:'power2.out',onUpdate:()=>e.textContent=Math.round(o.v)+m[2],onComplete:()=>e.textContent=f})};
bt.forEach((b,i)=>{b.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&set(i));b.onclick=()=>set(i);b.addEventListener('focus',()=>b.matches(':focus-visible')&&set(i))});
if(on)g.matchMedia().add('(max-width:800px)',()=>{ST.create({trigger:'.stats__l',start:'top 60%',onEnter:()=>count(0),end:()=>'+='+bt.length*bt[0].offsetHeight*2.2,onUpdate:s=>set(Math.min(bt.length-1,Math.floor(s.progress*bt.length)))})})}
/* 5. 저널 탭 */
{const tb=$$('.jn__t button'),pn=$$('.jn__p');let a=0,z=1,lock=0,pend=null;const set=i=>{if(i===a)return;if(lock){pend=i;return}const o=pn[a],n=pn[i];a=i;tb.forEach((b,k)=>{b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});
if(!on||KS.mq('(max-width:800px)')){pn.forEach((p,k)=>p.classList.toggle('is-on',k===i));return}
lock=1;z++;n.classList.add('is-on');n.style.zIndex=z;const oc=$$('.jn__c>*',o),nc=$$('.jn__c>*',n);g.to(oc,{autoAlpha:0,duration:.15,ease:'power2.out'});g.fromTo(nc,{y:30,autoAlpha:0},{y:0,autoAlpha:1,duration:.667,stagger:.066,delay:.15,ease:'soft'});
g.fromTo($('.frame',n),{yPercent:115,rotation:5,scale:1.1},{yPercent:0,rotation:0,scale:1,duration:.667,ease:'soft',onComplete:()=>{o.classList.remove('is-on');lock=0;if(pend!=null&&pend!==a){const p=pend;pend=null;set(p)}pend=null}})};
tb.forEach((b,i)=>{b.onclick=()=>set(i);b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const k=(i+d+tb.length)%tb.length;tb[k].focus();set(k)}}})}
/* 6. 파트너 */
{const u=$('.pt__l');if(on)ST.create({trigger:u,start:'top 85%',once:true,onEnter:()=>u.classList.add('in')})}
/* 7. 돌림판 */
{const sec=$('.wh'),view=$('.wh .view'),base=view.getAttribute('href');let spin=0;const W=$$('.wh__w').map(el=>({el,g:$('g',el),t:$$('text',el),k:el.dataset.k,i:0,a:0}));
const url=()=>view.setAttribute('href',base+'?'+W.map(w=>w.k+'='+w.t[w.i].dataset.s).join('&'));url();
$('.wh .spin').onclick=()=>{if(spin)return;spin=W.length;W.forEach(w=>{const st=360/w.t.length;let n;do n=Math.floor(Math.random()*w.t.length);while(n===w.i);w.t.forEach(t=>t.classList.remove('is-on'));const to=w.a-(360*(3+Math.floor(3*Math.random()))+(n-w.i)*st),o={a:w.a};
const end=()=>{w.a=to;w.i=n;w.g.setAttribute('transform',`rotate(${to} 250 250)`);w.t[n].classList.add('is-on');if(!--spin){url();$('.wh [role=status]').textContent=W.map(x=>x.t[x.i].textContent).join(' and ')}};
if(on)g.to(o,{a:to,duration:2+.5*Math.random(),ease:'power4.out',onUpdate:()=>w.g.setAttribute('transform',`rotate(${o.a} 250 250)`),onComplete:end});else end()})}}
/* 8. 소식지: 얼굴이 입력을 따라 바뀐다. 보내지 않는다 */
{const f=$('.nl__f'),i=$('input',f),b=$('button',f),v=$('.nl__h svg'),msg=$('.nl__msg'),P=$$('path[data-idle]',v);let ok=0;
const face=(k,r)=>{if(!g)return;const d=on?.5:0;g.to(v,{rotate:r,duration:d,ease:'power2.out'});P.forEach(p=>g.to(p,{attr:{d:p.dataset[k]},duration:d,ease:'power2.out'}))};
if(g)g.set(v,{rotate:11});const foc=()=>ok||face('focus',0),idle=()=>ok||D.activeElement===i||face('idle',11);
i.addEventListener('pointerenter',foc);i.addEventListener('focus',foc);i.addEventListener('pointerleave',idle);i.addEventListener('blur',idle);
i.addEventListener('input',()=>{i.removeAttribute('aria-invalid');msg.textContent=''});
f.addEventListener('submit',e=>{e.preventDefault();if(ok)return;if(!/^\S+@\S+\.\S{2,}$/.test(i.value.trim())){i.setAttribute('aria-invalid','true');msg.textContent='That address looks unfinished. Try name@example.com.';i.focus();return}
ok=1;face('done',-11);$('.nl h2').innerHTML='Thank you<br>for signing up.';b.firstElementChild.textContent='Sent';$('.ic',b).remove();b.classList.add('sent');b.disabled=true;i.disabled=true;i.style.opacity=0;f.style.borderColor='transparent';msg.textContent='This is a demo, so nothing was stored.'})}
})();
