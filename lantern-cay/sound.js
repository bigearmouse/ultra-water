export function soundscape(button){
  let ctx,master,surf,windFilter,motor,motorGain,noise,nextStep=0;
  let level=.48;
  window.addEventListener('cay-volume',e=>{
    level=e.detail*.6;
    if(master&&!muted)master.gain.setTargetAtTime(level,ctx.currentTime,.04);
  });
  let muted=localStorage.getItem('cay-muted')==='yes';
  function label(){button.textContent=muted?'Sound off':'Sound on';button.setAttribute('aria-pressed',String(!muted));}
  function unlock(){
    if(muted)return;
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();master.gain.value=level;master.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;
      windFilter=ctx.createBiquadFilter();windFilter.type='lowpass';
      surf=ctx.createGain();surf.gain.value=0;wind.connect(windFilter).connect(surf).connect(master);wind.start();
      motor=ctx.createOscillator();motor.type='triangle';motorGain=ctx.createGain();motorGain.gain.value=0;
      motor.connect(motorGain).connect(master);motor.start();
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  button.onclick=()=>{muted=!muted;localStorage.setItem('cay-muted',muted?'yes':'no');unlock();
    if(master)master.gain.setTargetAtTime(muted?0:level,ctx.currentTime,.04);label();};
  window.addEventListener('pointerdown',unlock);window.addEventListener('keydown',unlock);label();
  return (pilot,speed,t,underSail)=>{
    if(!ctx||muted||ctx.state!=='running')return;
    const now=ctx.currentTime,swell=.5+.5*Math.sin(t*.75+.5*Math.sin(t*.31));
    surf.gain.setTargetAtTime(pilot.indoors?.025:.12+.18*swell,now,.18);
    windFilter.frequency.setTargetAtTime(pilot.diveDepth>.32?220:450+920*swell,now,.25);
    motor.frequency.setTargetAtTime(36+Math.abs(speed)*6,now,.13);
    motorGain.gain.setTargetAtTime(pilot.aboard&&!underSail?.048+.008*Math.abs(speed):0,now,.14);
    if(pilot.walking&&now>nextStep){
      nextStep=now+(pilot.swimming?.58:.315);const step=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      filter.type=pilot.swimming?'bandpass':'lowpass';filter.frequency.value=pilot.diveDepth>.32?440:pilot.swimming?1900:pilot.indoors?590:1250;step.buffer=noise;
      gain.gain.setValueAtTime(.32,now);gain.gain.exponentialRampToValueAtTime(.001,now+.11);
      step.connect(filter).connect(gain).connect(master);step.start(now,Math.random());step.stop(now+.12);
      step.onended=()=>{step.disconnect();filter.disconnect();gain.disconnect();};
    }
  };
}
