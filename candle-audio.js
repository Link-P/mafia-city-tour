'use strict';
// Local voice recordings + procedural effects; no microphone or hardware access.
(() => {
 let ctx, master, muted=false, state={active:false,phase:'idle'}, language='en';
 let nodes=[], timers=[], voice, sirenGain, sirenFilter, sirenPan, roomGain, ready;
 const buffers=new Map();
 const recordings={'warning-en':'warning-en-italian-v2','quiet-en':'quiet-en-italian-v3'};
 const track=n=>(nodes.push(n),n);
 const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
 function context(){
  if(ctx)return ctx;
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)return null;
  ctx=new AudioCtx();master=ctx.createGain();master.gain.value=.72;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-5;limiter.ratio.value=12;
  master.connect(limiter);limiter.connect(ctx.destination);
  ctx.onstatechange=sync;
  return ctx;
 }
 function sync(){
  const stage=document.querySelector('#candleExperience'),button=document.querySelector('#candleSound');
  const enabled=!muted&&ctx?.state==='running';
  if(stage){stage.dataset.audio=enabled&&state.active?state.phase:'silent';stage.dataset.voice=voice?'playing':'idle';}
  if(button){button.textContent=language==='zh'?(enabled?'声音：开':'开启声音'):(enabled?'Sound on':'Enable sound');button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',language==='zh'?(enabled?'关闭声音':'开启声音'):(enabled?'Mute encounter audio':'Enable encounter audio'));}
 }
 function unlock(){
  muted=false;
  const c=context();if(c&&c.state!=='running')return c.resume().then(sync).catch(sync);
  sync();return Promise.resolve();
 }
 function prepare(){
  if(!context())return Promise.resolve();
  if(!ready)ready=Promise.all(['warning-en','quiet-en'].map(async key=>{
   if(buffers.has(key))return;
   const r=await fetch(`assets/audio/${recordings[key]||key}.mp3`);if(!r.ok)throw Error('Audio unavailable');
   buffers.set(key,await ctx.decodeAudioData(await r.arrayBuffer()));
  })).catch(()=>{ready=null;});
  return ready;
 }
 function ramp(param,value,seconds){const now=ctx.currentTime;param.cancelScheduledValues(now);param.setValueAtTime(param.value,now);param.linearRampToValueAtTime(value,now+seconds);}
 function stopVoice(){if(voice){voice.onended=null;try{voice.stop();}catch{}voice.disconnect();voice=null;}sync();}
 function stop(){
  timers.forEach(clearTimeout);timers=[];stopVoice();
  nodes.forEach(n=>{try{n.stop?.();}catch{}try{n.disconnect();}catch{}});nodes=[];
  sirenGain=sirenFilter=sirenPan=roomGain=null;sync();
 }
 function speak(kind){
  stopVoice();const buffer=buffers.get(`${kind}-${language}`);if(!buffer||muted)return;
  const source=track(ctx.createBufferSource());source.buffer=buffer;
  const gain=track(ctx.createGain());gain.gain.value=kind==='warning'?.95:.58;
  source.connect(gain);gain.connect(master);voice=source;
  if(kind==='warning'&&sirenGain)ramp(sirenGain.gain,.055,.12);
  source.onended=()=>{if(voice!==source)return;voice=null;if(state.active&&state.phase==='warning'&&sirenGain)ramp(sirenGain.gain,.14,1.4);sync();};
  source.start();sync();
 }
 function noise(duration){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=track(ctx.createBufferSource());source.buffer=buffer;return source;
 }
 function ambience(){
  const source=noise(2);source.loop=true;
  const filter=track(ctx.createBiquadFilter());filter.type='lowpass';filter.frequency.value=320;
  roomGain=track(ctx.createGain());roomGain.gain.value=.014;
  source.connect(filter);filter.connect(roomGain);roomGain.connect(master);source.start();
 }
 function siren(){
  const osc=track(ctx.createOscillator());osc.type='triangle';osc.frequency.value=790;
  const lfo=track(ctx.createOscillator());lfo.frequency.value=.62;
  const depth=track(ctx.createGain());depth.gain.value=320;lfo.connect(depth);depth.connect(osc.frequency);
  sirenFilter=track(ctx.createBiquadFilter());sirenFilter.type='lowpass';sirenFilter.frequency.value=2300;
  sirenGain=track(ctx.createGain());sirenGain.gain.value=0;
  sirenPan=track(ctx.createStereoPanner());sirenPan.pan.value=-.3;
  osc.connect(sirenFilter);sirenFilter.connect(sirenGain);sirenGain.connect(sirenPan);sirenPan.connect(master);
  osc.start();lfo.start();ramp(sirenGain.gain,.055,.65);
 }
 function blow(){
  const source=noise(.65),filter=track(ctx.createBiquadFilter()),gain=track(ctx.createGain());
  filter.type='bandpass';filter.frequency.value=1500;filter.Q.value=.6;
  const t=ctx.currentTime;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.42,t+.07);gain.gain.exponentialRampToValueAtTime(.001,t+.6);
  source.connect(filter);filter.connect(gain);gain.connect(master);source.start();
 }
 function clink(delay){
  const t=ctx.currentTime+delay;
  [1900,2780].forEach((f,i)=>{const o=track(ctx.createOscillator()),g=track(ctx.createGain());o.frequency.value=f;g.gain.setValueAtTime(.012/(i+1),t);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(g);g.connect(master);o.start(t);o.stop(t+.4);});
 }
 function warning(){stop();if(muted||ctx?.state!=='running')return sync();ambience();siren();speak('warning');sync();}
 function quiet(){
  timers.forEach(clearTimeout);timers=[];stopVoice();
  if(muted||ctx?.state!=='running')return sync();
  blow();clink(.25);clink(.5);
  if(sirenGain){
   // Pull the siren behind the close, hushed voice immediately, then let it recede.
   ramp(sirenGain.gain,.014,.28);
   sirenGain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+5);
   ramp(sirenFilter.frequency,400,2);ramp(sirenPan.pan,.85,5);
  }
  if(roomGain)ramp(roomGain.gain,.006,.5);
  later(()=>{if(state.active&&state.phase==='out')speak('quiet');},750);
  later(()=>{if(state.phase==='out')stop();},9500);sync();
 }
 function update(next){state=next;language=document.documentElement.lang.startsWith('zh')?'zh':'en';if(!next.active){stop();return;}if(next.phase==='warning')warning();else if(next.phase==='out')quiet();}
 async function toggle(){
  if(!muted&&ctx?.state==='running'){muted=true;stop();}
  else{muted=false;await unlock();await prepare();if(state.active){if(state.phase==='warning')warning();else quiet();}}
  sync();
 }
 function setLanguage(value){language=value;sync();if(state.active&&!muted&&ctx?.state==='running')speak(state.phase==='warning'?'warning':'quiet');}
 window.CandleAudio=Object.freeze({unlock,prepare,toggle,sync,setLanguage});
 window.addEventListener('candle:state',e=>update(e.detail));
 window.addEventListener('pagehide',()=>{state={active:false,phase:'idle'};stop();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.active){muted=true;stop();sync();}});
})();
