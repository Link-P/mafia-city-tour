'use strict';
(() => {
 const stage=document.querySelector('#candleExperience');
 const panel=document.createElement('div');panel.className='candle-mic';panel.hidden=true;
 panel.innerHTML='<p id="micStatus" role="status" aria-live="polite"></p><div class="mic-meter" aria-hidden="true"><i></i></div><button id="micRetry" type="button" hidden>Enable microphone</button>';
 stage.appendChild(panel);
 const label=panel.querySelector('p'),meter=panel.querySelector('.mic-meter'),fill=meter.querySelector('i'),retry=panel.querySelector('button');
 let generation=0,stream=null,ctx=null,source=null,analyser=null,frame=0;
 let warning=false,requesting=false,requestPending=false,requestTimer=0;
 function status(kind,text,canRetry=false){
  panel.dataset.state=kind;stage.dataset.microphone=kind;
  if(label.textContent!==text)label.textContent=text;
  retry.hidden=!canRetry;meter.hidden=!['calibrating','listening'].includes(kind);
 }
 function stop(){
  generation++;requesting=false;clearTimeout(requestTimer);cancelAnimationFrame(frame);
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
  source?.disconnect();source=null;analyser=null;
  if(ctx){ctx.close().catch(()=>{});ctx=null;}
  fill.style.transform='scaleX(0)';stage.dataset.microphone='off';
 }
 async function start(){
  if(!warning||requesting||document.hidden)return;
  stop();panel.hidden=false;
  if(requestPending){status('permission','Finish the microphone permission prompt, then try again.',true);return;}
  if(!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext)){
   status('unavailable','Open this page in Chrome or Edge to use your microphone. You can still click the candle.');return;
  }
  const token=generation;requesting=true;requestPending=true;
  status('permission','Allow microphone access to blow out the candle.');
  requestTimer=setTimeout(()=>{if(token===generation)status('permission','Choose Allow in the microphone prompt. No prompt? Open this page in Chrome or Edge, or click the candle.');},8000);
  let localContext;
  try{
   // Input is analysed locally. No recording, transcription, upload or speaker feedback.
   localContext=new (window.AudioContext||window.webkitAudioContext)();ctx=localContext;
   const resumed=localContext.resume().catch(()=>{});
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false,channelCount:1},video:false});
   requestPending=false;
   if(token!==generation||!warning||document.hidden){input.getTracks().forEach(t=>t.stop());return;}
   clearTimeout(requestTimer);stream=input;
   const track=input.getAudioTracks()[0];
   if(!track)throw Object.assign(new Error('No microphone'),{name:'NotFoundError'});
   track.addEventListener('ended',()=>{if(token===generation){stop();status('unavailable','Microphone disconnected. Reconnect it, or click the candle.',true);}});
   await resumed;
   if(token!==generation)return;
   if(localContext.state!=='running')throw Object.assign(new Error('Audio paused'),{name:'AudioPausedError'});
   source=localContext.createMediaStreamSource(input);analyser=localContext.createAnalyser();
   analyser.fftSize=2048;analyser.smoothingTimeConstant=.15;source.connect(analyser);
   const wave=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount);
   const detector=new window.BlowDetector();let previous=performance.now();
   status('calibrating','One moment. Keep quiet while the microphone adjusts.');
   function sample(now){
    if(token!==generation||!warning||document.hidden)return;
    if(track.muted){status('unavailable','Microphone paused. Check your microphone, or click the candle.',true);frame=requestAnimationFrame(sample);previous=now;return;}
    analyser.getFloatTimeDomainData(wave);analyser.getFloatFrequencyData(spectrum);
    let sum=0,mean=0;for(const x of wave)mean+=x;mean/=wave.length;
    for(const x of wave)sum+=(x-mean)*(x-mean);
    const rms=Math.sqrt(sum/wave.length);
    // Spectral flatness rejects narrow tones such as the siren.
    const binHz=localContext.sampleRate/analyser.fftSize;
    let power=0,logPower=0,count=0,low=0,lowLog=0,lowCount=0,peak=0;
    for(let i=Math.ceil(95/binHz);i<Math.min(spectrum.length,Math.floor(6000/binHz));i++){
     const p=Math.max(1e-12,Math.pow(10,spectrum[i]/10)),log=Math.log(p);
     if(i*binHz>=180){power+=p;logPower+=log;count++;}
     if(i*binHz<1000){low+=p;lowLog+=log;lowCount++;peak=Math.max(peak,p);}
    }
    const flatness=count?Math.exp(logPower/count)/(power/count):0;
    // Wind at a laptop mic can be mostly low-frequency noise. A strong
    // isolated peak in this band is more likely to be the siren or a voice.
    const wind=lowCount>0&&low>power*.48&&peak<low*.28&&
     Math.exp(lowLog/lowCount)>.21*(low/lowCount);
    const result=detector.update(rms,flatness,now-previous,wind);previous=now;
    fill.style.transform='scaleX('+Math.max(result.progress,result.level*.3||0)+')';
    status(result.calibrating?'calibrating':'listening',result.calibrating?'One moment. Keep quiet while the microphone adjusts.':'Blow toward your microphone to put it out.');
    if(result.trigger){window.CandleExperience.extinguish('microphone');return;}
    frame=requestAnimationFrame(sample);
   }
   requesting=false;frame=requestAnimationFrame(sample);
  }catch(error){
   requestPending=false;
   if(token!==generation)return;
   stop();
   const messages={NotAllowedError:'Microphone access is blocked. Allow it in browser settings, or click the candle.',NotFoundError:'No microphone found. Connect one, or click the candle.',NotReadableError:'Microphone unavailable. Close other apps using it, or click the candle.'};
   status('unavailable',messages[error.name]||'Microphone could not start. Try again, or click the candle.',true);
  }
 }
 retry.addEventListener('click',start);
 window.addEventListener('candle:state',e=>{
  warning=e.detail.active&&e.detail.phase==='warning';
  if(warning)start();else{stop();panel.hidden=true;}
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stop();if(warning)status('paused','Microphone paused. Enable it to continue, or click the candle.',true);}
 });
 window.addEventListener('pagehide',()=>{warning=false;stop();});
})();
