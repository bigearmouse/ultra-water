import crest from './cay.svg?url';
export function gameMenu(clearInput){
  const desktop=location.search==='?desktop'&&location.host==='127.0.0.1:52187';
  const menu=document.createElement('dialog');
  menu.id='voyage';menu.setAttribute('aria-labelledby','game-title');
  menu.innerHTML=`
    <div class="pennant"><img src="${crest}" alt=""><span id="edition"></span></div>
    <h2 id="game-title"><em>Max’s</em> Wonder Cay</h2>
    <p id="voyage-note"></p>
    <button id="continue" autofocus></button>
    <details><summary>Settings</summary>
      <label>Volume <input type="range" min="0" max="100" id="volume"></label>
      <label>Mouse sensitivity <input type="range" min="20" max="200" id="sensitivity"></label>
      <label>Battery saver · 30 FPS <input type="checkbox" id="economy"></label>
      <label>Show FPS <input type="checkbox" id="counter"></label>
      <label>Reduce motion effects <input type="checkbox" id="calm"></label>
      <button id="screen">Fullscreen</button>
    </details>
    <details><summary>How to play</summary>
      <p>W A S D or arrows · Move and steer<br>E · Interact, board or dismount<br>C · Change camera<br>First person · Click and move the mouse<br>Shift · Sprint &nbsp; Space · Jump or surface<br>F · Dive while swimming<br>Esc · Menu or release the mouse</p>
      <p>Open Crew to choose an activity, terrain and ride. Select Ready, then Start.</p>
    </details>
    <button id="quit">Quit to desktop</button>`;
  document.body.append(menu);
  const el=id=>document.getElementById(id);
  let first=desktop;
  function preference(id,fallback,apply){
    const control=el(id), check=control.type==='checkbox',key='cay-'+id;
    const saved=Number(localStorage.getItem(key)??fallback);
    if(check)control.checked=!!saved;else control.value=saved;
    control.oninput=()=>{
      const value=check?Number(control.checked):Number(control.value);
      localStorage.setItem(key,value);apply(value);
    };
    control.oninput();
  }
  let sensitivity=1;
  preference('sensitivity',100,n=>sensitivity=n/100);
  preference('volume',80,n=>window.dispatchEvent(new CustomEvent('cay-volume',{detail:n/100})));
  preference('counter',desktop?0:1,n=>el('fps').hidden=!n);
  preference('calm',matchMedia('(prefers-reduced-motion: reduce)').matches?1:0,n=>document.body.classList.toggle('calm',!!n));
  el('economy').onchange=()=>el('saver').click();
  el('screen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{el('screen').textContent='Fullscreen unavailable';}
  };
  document.addEventListener('fullscreenchange',()=>el('screen').textContent=document.fullscreenElement?'Windowed mode':'Fullscreen');
  el('quit').hidden=!desktop;
  el('quit').onclick=()=>window.close();
  if(desktop)el('crew-status').textContent='Local harbor · Explore or race solo. For shared play open the same web game link in your browsers.';
  const solo=()=>!el('join-harbor').hidden;
  function open(){
    if(menu.open)return;
    clearInput();
    if(document.pointerLockElement)document.exitPointerLock();
    el('economy').checked=el('saver').getAttribute('aria-pressed')==='true';
    el('edition').textContent=first?'Island adventures':solo()?'Paused':'Shared harbor';
    el('voyage-note').textContent=first?'Sail the seas. Ride the wild. Touch the sky.':solo()?'Your voyage is paused.':'The world and race clock keep running.';
    el('continue').textContent=first?'Begin voyage':'Resume';
    document.body.classList.add('in-menu');
    menu.showModal();
  }
  function resume(){
    first=false;menu.close();document.body.classList.remove('in-menu');el('sea').focus();
  }
  menu.oncancel=e=>{e.preventDefault();if(!first)resume();};
  el('continue').onclick=resume;
  el('menu-button').onclick=open;
  window.addEventListener('keydown',e=>{
    if(menu.open){e.stopImmediatePropagation();return;}
    if(e.code==='Escape'&&!e.repeat){
      e.preventDefault();
      if(!el('lobby').hidden)el('crew').click();
      else if(!el('map').hidden)el('chart').click();
      else open();
    }
  },true);
  if(desktop){
    open();
    window.addEventListener('blur',()=>{if(!document.fullscreenElement)open();});
  }
  return {get paused(){return menu.open&&solo()&&!first;},get sensitivity(){return sensitivity;}};
}
