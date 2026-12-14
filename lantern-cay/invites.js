import {world} from './world-seed.js';
import {desktop,publicHarbor} from './hosting.js';

export function crewLink(){
  const url=new URL(location.pathname,desktop?publicHarbor:location.origin);
  url.searchParams.set('world',world.code);
  url.searchParams.set('invite','1');
  return url.href;
}

export function setupInvites(el){
  const host=location.hostname;
  const local=!desktop&&['localhost','127.0.0.1','[::1]','0.0.0.0'].includes(host);
  const lan=/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.*\.local$)/.test(host);
  const note=lan?'This link works on the same local network only. ':'';
  if(new URLSearchParams(location.search).get('invite')==='1'){
    el('crew').click();
    el('crew-status').textContent='Invited to '+world.code+' · Choose your nickname, then select Join harbor.';
  }
  el('invite-tools').hidden=local;
  el('invite-guide').textContent=local?
    'World '+world.code+' runs here on this device. Open the shared web server or public tunnel in your browser with this world seed, then use Crew → Invite friends. A seed alone only copies the map.':
    note+'Join harbor, then send this link. Friends open it and select Join harbor. Choose the same activity and terrain, pick your rides and ready up. One player starts the group.';
  if(local)return;
  const link=crewLink(),input=el('invite-url');
  input.value=link;
  input.onclick=()=>input.select();
  el('copy-invite').onclick=async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(link);copied=true;}
    catch{
      input.focus();input.select();
      try{copied=document.execCommand('copy');}catch{}
    }
    el('invite-result').textContent=copied?'Crew link copied.':'Select and copy the link above.';
  };
  if(desktop){el('email-invite').hidden=true;return;}
  const subject='Join me in Max’s Wonder Cay';
  const body='Come explore or race with me in '+world.code+'!\r\n\r\n'+link+'\r\n\r\n'+note+'Open the link and select Join harbor in the Crew panel. Choose the same activity and terrain as me, pick a ride, then ready up.';
  el('email-invite').href='mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}
