(()=>{const {$,$$,g,ST,SP,on,D}=window.KS,KS=window.KS,W=window.WORKS,PER=15;
const box=$('.wf'),pan=$('.wf__pan'),tg=$('.wf__t'),grid=$('.wgrid'),nav=$('.pag'),st=$('.wstat');let S={categories:[],topics:[],pg:1};
const read=()=>{const p=new URLSearchParams(location.search),v=k=>[...new Set((p.get(k)||'').split(',').concat(k==='categories'?p.get('category')||'':p.get('topic')||'').filter(Boolean))];S={categories:v('categories'),topics:v('topics'),pg:Math.max(1,+p.get('pg')||1)}};
const hit=()=>W.filter(w=>(!S.categories.length||S.categories.some(c=>w.c.includes(c)))&&(!S.topics.length||S.topics.some(t=>w.t.includes(t))));
const card=w=>`<li><a class="card" href="${w.s}/index.html"${w.x?' target="_blank" rel="noopener"':''}><span class="card__m"><span class="card__u p3"><span>${w.e}</span></span><span class="ph r32" data-ph><img src="${w.i}" alt="" width="900" height="600" loading="lazy"></span></span><span class="card__t up"><b>${w.n}${w.x?'<svg class="ic out" viewBox="2 2 20 20" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg><span class="vh"> (opens in a new tab)</span>':''}</b></span><span class="card__y">${w.y}</span></a></li>`;
const pag=(n)=>{const t=Math.ceil(n/PER);if(t<2){nav.innerHTML='';return}const b=(i)=>`<button data-p="${i}"${i===S.pg?' aria-current="page"':''} aria-label="Page ${i}">${String(i).padStart(2,'0')}</button>`;
let ps=t<=4?Array.from({length:t},(_,i)=>i+1):S.pg<=3?[1,2,3,0,t]:S.pg>=t-1?[1,0,t-2,t-1,t]:[1,0,S.pg,0,t];
nav.innerHTML=`<button class="h5" data-p="${S.pg-1}"${S.pg===1?' disabled':''}>Previous</button><div class="h5">${ps.map(p=>p?b(p):'<i></i>').join('')}</div><button class="h5" data-p="${S.pg+1}"${S.pg===t?' disabled':''}>Next</button>`};
const lines=()=>{if(!on||!KS.hov)return;$$('.card',grid).forEach(c=>{const t=$('.card__u>span',c);let s,q;const inn=()=>{clearTimeout(q);if(!s){s=new SP(t,{type:'lines',aria:'none'})}g.fromTo(s.lines,{y:20,opacity:0},{y:0,opacity:1,duration:.4,ease:'soft',stagger:.033,delay:.2,overwrite:true})},out=()=>{q=setTimeout(()=>{s&&g.set(s.lines,{y:20,opacity:0})},660)};c.addEventListener('pointerenter',inn);c.addEventListener('focus',inn);c.addEventListener('pointerleave',out);c.addEventListener('blur',out)})};
const sync=()=>{$$('.wf [data-k]').forEach(b=>{const a=S[b.dataset.k].includes(b.dataset.s);b.setAttribute('aria-pressed',a)});['categories','topics'].forEach(k=>$$('[data-n='+k+']').forEach(n=>n.textContent=S[k].length||''));$('.wf__r').disabled=!(S.categories.length+S.topics.length)};
const paint=first=>{const h=hit(),t=Math.max(1,Math.ceil(h.length/PER));S.pg=Math.min(S.pg,t);const l=h.slice((S.pg-1)*PER,S.pg*PER);grid.innerHTML=l.length?l.map(card).join(''):'<li class="none">Nothing matches that pair yet. Drop a filter and try again.</li>';pag(h.length);sync();lines();st.textContent=first?'':`${h.length} works, page ${S.pg} of ${t}`;
if(on&&!first){const c=[...grid.children];g.set(c,{y:20,autoAlpha:0});ST.batch(c,{start:'top 90%',once:true,onEnter:b=>g.to(b,{y:0,autoAlpha:1,duration:.667,ease:'soft',stagger:.066})})}
KS.photos(grid);KS.refresh()};
let bz=0;const go=async(push=true)=>{if(push){const p=new URLSearchParams;S.categories.length&&p.set('categories',S.categories);S.topics.length&&p.set('topics',S.topics);S.pg>1&&p.set('pg',S.pg);const q=p.toString().replace(/%2C/g,',');try{history.pushState(null,'',location.pathname+(q?'?'+q:''))}catch(e){}}
const id=++bz;sync();if(on)await g.to([...grid.children],{y:-20,autoAlpha:0,duration:.4,ease:'soft',stagger:.033});if(id===bz)paint()};
D.addEventListener('click',e=>{const b=e.target.closest('.wf [data-k]');if(b){const a=S[b.dataset.k],i=a.indexOf(b.dataset.s);i<0?a.push(b.dataset.s):a.splice(i,1);S.pg=1;go()}
const p=e.target.closest('.pag [data-p]');if(p&&!p.disabled){S.pg=+p.dataset.p;go();box.scrollIntoView({behavior:on?'smooth':'auto',block:'start'})}});
$('.wf__r').onclick=()=>{S={categories:[],topics:[],pg:1};go()};
KS.panel(tg,pan,box);
addEventListener('popstate',()=>{read();go(false)});
read();if(S.categories.length||S.topics.length||S.pg>1)paint(true);else{sync();lines()}
})();
