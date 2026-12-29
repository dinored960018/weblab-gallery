(()=>{const {$,$$,g,on}=window.KS;const box=$('.wf'),ul=$('.jl'),li=[...ul.children],Y=$$('[data-y]'),O=$$('[data-o]'),st=$('.wstat');window.KS.panel($('.wf__t'),$('.wf__pan'),box);
let ys=[],or='latest';const p=new URLSearchParams(location.search);ys=(p.get('years')||'').split(',').filter(Boolean);if(p.get('sort')==='oldest')or='oldest';
const paint=()=>{const l=li.filter(n=>!ys.length||ys.includes(n.dataset.d.slice(0,4))).sort((a,b)=>(a.dataset.d<b.dataset.d?1:-1)*(or==='latest'?1:-1));ul.replaceChildren(...l);st.textContent=l.length+' articles';Y.forEach(b=>b.setAttribute('aria-pressed',ys.includes(b.dataset.y)));O.forEach(b=>{b.setAttribute('aria-checked',b.dataset.o===or);b.tabIndex=b.dataset.o===or?0:-1});$('[data-n]').textContent=ys.length||'';$('.wf__r').disabled=!ys.length&&or==='latest'};
const go=async()=>{const q=new URLSearchParams;ys.length&&q.set('years',ys);or!=='latest'&&q.set('sort',or);const s=q.toString().replace(/%2C/g,',');try{history.replaceState(null,'',location.pathname+(s?'?'+s:''))}catch(e){}
if(on)await g.to([...ul.children],{y:-20,autoAlpha:0,duration:.4,ease:'soft',stagger:.033});paint();if(on)g.fromTo([...ul.children],{y:20,autoAlpha:0},{y:0,autoAlpha:1,duration:.667,ease:'soft',stagger:.033});window.KS.photos(ul);window.KS.refresh()};
Y.forEach(b=>b.onclick=()=>{const i=ys.indexOf(b.dataset.y);i<0?ys.push(b.dataset.y):ys.splice(i,1);go()});
O.forEach((b,i)=>{b.onclick=()=>{or=b.dataset.o;go()};b.onkeydown=e=>{if(/^Arrow/.test(e.key)){e.preventDefault();const n=O[(i+1)%O.length];or=n.dataset.o;n.focus();go()}}});
$('.wf__r').onclick=()=>{ys=[];or='latest';go()};paint();st.textContent='';
})();
