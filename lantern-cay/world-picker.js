import {crewLink} from './invites.js';
import {relics} from './highland/cellar.js';
import {world,normalize,generate,themes} from './world-seed.js';

export function worldPicker(menu,desktop){
  const el=id=>document.getElementById(id);
  const panel=document.createElement('details');
  panel.id='worlds';
  panel.innerHTML=`
    <summary>New world &amp; saves</summary>
    <p id="current-world"></p>
    <label>Theme<select id="theme"><option value="">Surprise me</option></select></label>
    <button id="generate">Create new world</button>
    <form id="seed-form">
      <label>World seed<input id="seed" placeholder="Enter a shared seed" required maxlength="32" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]*" autocomplete="off"></label>
      <button>Open seed</button>
    </form>
    <label>Saved worlds<select id="saved-world"></select></label>
    <button id="load-world">Load world</button>
    <p>Switching worlds leaves your crew and returns you to the pier. Each world keeps its own treasures.</p>
    <button id="share-world"></button>
    <output id="share-message"></output>`;
  el('continue').after(panel);
  const storageKey='cay-worlds-v1';
  let historyList=[];
  try{historyList=JSON.parse(localStorage.getItem(storageKey)||'[]').map(normalize).filter(Boolean);}catch{}
  const codes=[...new Set([world.code,...historyList,'CLASSIC'])];
  localStorage.setItem(storageKey,JSON.stringify(codes));
  const title=world.classic?world.title:world.title+' · '+world.code;
  el('current-world').textContent=title+' · '+world.weather;
  document.querySelector('.subtitle').textContent=world.classic?'Classic World':world.code;
  for(const [id,name] of Object.entries(themes))el('theme').add(new Option(name,id));
  function refresh(){
    const select=el('saved-world');
    select.replaceChildren();
    for(const code of codes){
      const layout=generate(code);
      const found=layout.finds.filter((_,i)=>localStorage.getItem(layout.key+i)==='yes').length;
      const castle=relics.filter(r=>localStorage.getItem('cay-castle-v1/'+code+'/'+r.name)==='1').length;
      select.add(new Option((layout.classic?'Classic World':code)+' · '+(found+castle)+'/8',code));
    }
  }
  panel.ontoggle=()=>{if(panel.open)refresh();};
  function load(code){
    if(!code)return;
    const url=new URL(location.href);
    url.searchParams.delete('start');
    url.searchParams.set('world',code);
    history.replaceState(null,'',url);
    location.reload();
  }
  el('generate').onclick=()=>{
    const prefix=el('theme').value||'M';
    const id=crypto.getRandomValues(new Uint32Array(2));
    load(prefix+'-'+Array.from(id,n=>n.toString(36).padStart(7,'0')).join('').toUpperCase());
  };
  el('seed-form').onsubmit=e=>{e.preventDefault();load(normalize(el('seed').value));};
  el('load-world').onclick=()=>load(el('saved-world').value);
  const local=!desktop&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  el('share-world').textContent=local?'Copy seed':'Copy crew link';
  el('share-world').onclick=async()=>{
    const value=local?world.code:crewLink();
    try{
      await navigator.clipboard.writeText(value);
      el('share-message').textContent=local?'Seed copied. Multiplayer needs a shared browser server.':'Link copied. Open Crew and join the harbor together.';
    }catch{el('share-message').textContent=value;}
  };
}
