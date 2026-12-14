import {worldPicker} from './world-picker.js';
import {world} from './world-seed.js';
import {desktop} from './hosting.js';
import {relics} from './highland/cellar.js';
import crest from './cay.svg?url';
export function gameMenu(clearInput){
  const menu=document.createElement('dialog');
  menu.id='voyage';menu.setAttribute('aria-labelledby','game-title');
  menu.innerHTML=`
    <div class="pennant"><img src="${crest}" alt=""><span id="edition"></span></div>
    <h2 id="game-title"><em>Max’s</em> Wonder Cay</h2>
    <p id="voyage-note"></p>
    <button id="continue" autofocus></button>
    <details id="journal">
      <summary id="journal-title">Expedition journal</summary>
      <p id="journal-progress"></p>
      <progress id="treasure-progress" max="8" aria-label="Treasures recovered"></progress>
      <p id="journal-goal"></p>
      <p>Treasures save automatically on this device for each world. Returning to the pier resets your position, boat and carried items.</p>
      <button id="rescue">Return to the pier</button>
    </details>
    <details><summary>Settings</summary>
      <label>Volume <input type="range" min="0" max="100" id="volume"></label>
      <label>Mouse sensitivity <input type="range" min="20" max="200" id="sensitivity"></label>
      <label>Battery saver · 30 FPS <input type="checkbox" id="economy"></label>
      <label>Show FPS <input type="checkbox" id="counter"></label>
      <label>Reduce motion effects <input type="checkbox" id="calm"></label>
      <button id="screen">Fullscreen</button>
    </details>
    <details id="riding-guide"><summary>How to ride animals</summary>
      <p><b>Getting on</b> · Approach until the action appears. Press E or tap the action button. Press E again on safe ground or in the water to dismount.</p>
      <p><b>Zebra &amp; giraffe</b> · Pick a colorful nest flower beneath an eagle nest tree. Walk up to a zebra or giraffe in Safari Meadow between the airport and castle. It will pause as you approach. Choose Offer nest flower, then Ride. You can also sprint up to either animal and choose Catch.</p>
      <p><b>Deer</b> · Pick a wildflower. Offer it near a deer and wait for it to approach, then choose Ride deer.</p>
      <p><b>Bear</b> · Climb a fruiting baobab with W. Pick fruit at the top, come down and offer it near a bear. Wait for feeding to finish, then ride.</p>
      <p><b>Wolf</b> · Sprint up and catch it, or cast at Fishing on the chart. Reel in when a fish bites, then approach the wolf that follows you.</p>
      <p><b>Land controls</b> · W/S forward and reverse, A/D turn. Hold Shift to sprint on zebras, giraffes and wolves. Press Space or tap Jump just before a rock or fallen log on any of these three mounts. Release before jumping again.</p>
      <p><b>Eagle</b> · Look for colorful flowers beneath a nest tree. Pick a nest flower before climbing. At the top, offer it to the eagle and choose Catch eagle when it moves closer. An occupied nest is dangerous without a flower. Hold W to launch and climb, release W to glide, steer with A/D and hold S to descend.</p>
      <p><b>Turtle, dolphin &amp; shark</b> · Swim close and choose Ride. Use W/S for speed and A/D to turn. F dives and Space rises. Press Space at the surface on a dolphin to leap.</p>
      <p><b>Touch controls</b> · Steer with the left stick and drag to look in first person. Use the Run, Dive, Rise and Jump buttons when shown.</p>
      <p><b>Quick start</b> · Join the harbor in Crew, select Explore or Race, choose the terrain and ride, then Ready and Start.</p>
    </details>
    <details><summary>How to play</summary>
      <p>W A S D or arrows · Move and steer<br>E · Interact, board or dismount<br>C · Change camera<br>First person · Click and move the mouse<br>Shift · Sprint &nbsp; Space · Jump or surface<br>F · Dive while swimming<br>Esc · Menu or release the mouse</p>
      <p>Open Chart and track the Starfall wreck. Stop by the red dive buoy, go swimming and hold F to descend. Find five gold markers and press E near each chest. Space brings you back to the surface.</p>
      <p>Open Crew to choose an activity, terrain and ride. Select Ready, then Start.</p>
    </details>
    <button id="quit">Quit to desktop</button>`;
  document.body.append(menu);
  worldPicker(menu,desktop);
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
  if(desktop)el('crew-status').textContent='Join online to share your nickname, outfit and position with other players in this world. Choose practice for solo races.';
  el('rescue').onclick=()=>{
    const url=new URL(location.href);
    url.searchParams.delete('start');
    url.searchParams.delete('invite');
    url.searchParams.set('world',world.code);
    location.replace(url.href);
  };
  const solo=()=>!el('join-harbor').hidden;
  function open(){
    if(menu.open)return;
    clearInput();
    if(document.pointerLockElement)document.exitPointerLock();
    el('economy').checked=el('saver').getAttribute('aria-pressed')==='true';
    el('edition').textContent=first?world.title:solo()?'Paused':'Shared harbor';
    el('voyage-note').textContent=first?'Sail the seas. Ride the wild. Touch the sky.':solo()?'Your voyage is paused.':'The world and race clock keep running.';
    el('continue').textContent=first?(world.classic?'Begin voyage':'Continue · '+world.code):'Resume';
    const wreck=world.finds.filter((_,i)=>localStorage.getItem(world.key+i)==='yes').length;
    const castle=relics.filter(r=>r.found).length;
    el('journal-title').textContent='Expedition journal · '+(wreck+castle)+'/8';
    el('journal-progress').textContent='Starfall wreck '+wreck+'/5 · Highland Castle '+castle+'/3';
    el('treasure-progress').value=wreck+castle;
    el('journal-goal').textContent=wreck<5?'Track Starfall on the chart. Swim to the red buoy and dive to find the wreck.':
      castle<3?'Search beneath the castle throne. Gold markings reveal secret passages.':
      'All eight treasures recovered! Create a new world to hunt another collection.';
    el('rescue').hidden=first||!solo();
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
