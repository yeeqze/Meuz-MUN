'use strict';
const one = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const fr = document.documentElement.lang === 'fr';
const txt = (a,b) => fr ? a : b;
const pressed = (el,state) => el.setAttribute('aria-pressed',String(state));
const mode = one('.mode');
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark',dark);
  pressed(mode,dark);
}
try { applyTheme(localStorage.getItem('meuzmun-theme') === 'dark'); } catch {}
mode.onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  applyTheme(dark);
  try { localStorage.setItem('meuzmun-theme', dark ? 'dark' : 'light'); } catch {}
};

const menu = one('#menu'), toggle = one('#toggle');
function closeMenus() {
  all('.drop').forEach(el => el.open=false);
  menu.classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
}
toggle.onclick = () => {
  if(menu.classList.contains('open')) return closeMenus();
  menu.classList.add('open');
  toggle.setAttribute('aria-expanded','true');
  one('summary',menu).focus();
};
document.addEventListener('click',event => {
  if(!one('header').contains(event.target) || event.target.closest('a')) closeMenus();
  all('.drop').forEach(el=>{if(!el.contains(event.target)) el.open=false;});
});
document.addEventListener('keydown',event => {
  if(event.key!=='Escape') return;
  const drop=one('.drop[open]');
  if(drop){drop.open=false; one('summary',drop).focus();}
  else if(menu.classList.contains('open')) { closeMenus(); toggle.focus(); }
});
document.addEventListener('focusin',event => {
  if(!one('header').contains(event.target)) closeMenus();
  all('.drop').forEach(el=>{if(!el.contains(event.target)) el.open=false;});
});
const slides = all('.slide');
let current=0;
all('.controls button').forEach((btn,i) => btn.onclick=()=>{
  current=(current+(i===0?-1:1)+slides.length)%slides.length;
  slides.forEach((s,j)=>s.hidden=current!==j);
  one('.counter span').textContent=String(current+1).padStart(2,'0');
  one('.counter').dataset.i=current;
});
all('.agenda').forEach(agenda=>{
  const buttons=all('button',agenda), panels=all('.day',agenda);
  function choose(n) {
    buttons.forEach((el,i)=>pressed(el,n===i));
    panels.forEach((el,i)=>el.hidden=n!==i);
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>choose(i));
  choose(0);
});
all('.print').forEach(btn=>btn.onclick=()=>window.print());

const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
all('.filter').forEach(root=>{
  const cards=all('[data-kind]',root),buttons=all('[data-filter]',root);
  const input=one('input',root),status=one('.found',root);
  let filter='all';
  function refresh(){
    let count=0;
    const search=fold(input?.value||'');
    cards.forEach(card=>{
      card.hidden=(filter!=='all' && card.dataset.kind!==filter) || !fold(card.textContent).includes(search);
      if(!card.hidden) count++;
    });
    buttons.forEach(btn=>pressed(btn,filter===btn.dataset.filter));
    if(status) status.textContent=count ? count+' document'+(count===1?'':'s') : txt('Aucun résultat. Essayez un autre mot ou sélectionnez « Tous ».','No results. Try another word or select “All”.');
  }
  buttons.forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;refresh();});
  input?.addEventListener('input',refresh);
  refresh();
});
function markTown(){
  const place=location.hash.slice(7);
  all('[data-place]').forEach(el=>{
    const active=place===el.dataset.place;
    (el.closest('.town')||el).classList.toggle('selected',active);
    if(active) el.setAttribute('aria-current','location');
    else el.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange',markTown);
markTown();
const tasks=one('.tasks');
if(tasks){
  const checks=all('input',tasks);
  function update(){
    const n=checks.filter(check=>check.checked).length;
    one('progress',tasks).value=n;
    one('[role=status]',tasks).textContent=n+' / '+checks.length+txt(' étapes réalisées',' steps complete');
  }
  checks.forEach(c=>{c.checked=false;c.onchange=update;});
  update();
}
const timer=one('.timer');
if(timer){
  const select=one('select',timer),start=one('.start',timer),status=one('[role=status]',timer);
  let end,remaining,job=null;
  function paint(){
    const sec=Math.ceil(remaining/1000);
    one('[role=timer]').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  function stop(){
    clearInterval(job);job=null;
    select.disabled=false;
  }
  function reset(){
    stop();remaining=Number(select.value)*1000;
    start.textContent=txt('Démarrer','Start');status.textContent='';paint();
  }
  function tick(){
    remaining=Math.max(0,end-Date.now());paint();
    if(remaining===0){
      stop();start.textContent=txt('Recommencer','Restart');
      status.textContent=txt('Temps écoulé.','Time is up.');
    }
  }
  start.onclick=()=>{
    if(job!==null){
      tick();stop();
      if(remaining>0) start.textContent=txt('Reprendre','Resume');
      return;
    }
    if(!remaining) reset();
    end=Date.now()+remaining;
    select.disabled=true;start.textContent='Pause';job=setInterval(tick,200);
  };
  select.onchange=reset;one('.reset',timer).onclick=reset;reset();
}
document.documentElement.classList.add('enabled');
