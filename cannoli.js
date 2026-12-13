'use strict';
(() => {
 const stage=$('#dessert'),pastry=$('#pastry'),prompt=$('#bitePrompt'),line=$('#invitation'),back=$('#dessertReturn');
 const crop=$('.dish-crop'),sheet=$('.dish-crop img'),nameTag=$('#dishName');
 const camera=document.createElement('video');
 camera.muted=true;camera.playsInline=true;
 let session=0,frame,stream,trackerTask,context,voiceTimer;
 const sounds=new Map(),playing=new Set();
 const active=token=>stage.open&&session===token&&!pastry.disabled;
 const announce=active=>window.dispatchEvent(new CustomEvent('dessert:state',{detail:{active}}));
 function prepareSound(){
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)return;
  context??=new AudioEngine();
  context.resume().catch(()=>{});
  for(const name of ['shell-crack','upstairs']){
   if(!sounds.has(name))sounds.set(name,fetch('assets/audio/'+name+'.mp3')
    .then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
    .catch(()=>{sounds.delete(name);return null;}));
  }
 }
 async function sound(name,token){
  const buffer=await sounds.get(name);
  if(token!==session||!stage.open)return;
  if(!buffer||context.state!=='running'){
   const clip=new Audio('assets/audio/'+name+'.mp3');
   playing.add(clip);clip.onended=()=>playing.delete(clip);
   clip.play().catch(()=>playing.delete(clip));return;
  }
  const source=context.createBufferSource();
  source.buffer=buffer;source.connect(context.destination);
  playing.add(source);source.onended=()=>playing.delete(source);source.start();
 }
 function stopCamera(){
  cancelAnimationFrame(frame);
  const old=stream;stream=null;
  old?.getTracks().forEach(track=>track.stop());
  camera.pause();camera.srcObject=null;
 }
 function close(){
  if(!stage.open)return;
  session++;stopCamera();clearTimeout(voiceTimer);
  playing.forEach(source=>source.stop?source.stop():source.pause());playing.clear();
  stage.close();announce(false);
 }
 function bite(){
  if(!stage.open||pastry.disabled||window.BookGate.closed)return;
  const token=session;
  const tasting=stage.hasAttribute('data-tasting');
  pastry.disabled=true;prompt.hidden=true;line.hidden=tasting;stopCamera();
  if(!tasting){
   sound('shell-crack',token);
   voiceTimer=setTimeout(()=>sound('upstairs',token),390);
  }
  back.focus({preventScroll:true});
 }
 function fallback(token){
  if(!active(token))return;
  stopCamera();
  if(!prompt.hidden)prompt.textContent='Tap the cannoli to take a bite.';
 }
 async function recognize(token){
  if(!navigator.mediaDevices?.getUserMedia)return fallback(token);
  try{
   const input=await navigator.mediaDevices.getUserMedia({
    audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}
   });
   if(!active(token)){input.getTracks().forEach(track=>track.stop());return;}
   stream=input;camera.srcObject=input;
   stream.getVideoTracks()[0].onended=()=>fallback(token);
   if(!prompt.hidden)prompt.textContent='Getting the camera ready…';
   await camera.play();
   if(!active(token))return;
   const {loadTracker,BiteDetector}=await import('./mouth.js');
   if(!active(token))return;
   trackerTask??=loadTracker().catch(error=>{trackerTask=null;throw error;});
   const detector=await trackerTask,gate=new BiteDetector();
   if(!active(token))return;
   if(!crop.hidden)await sheet.decode();
   if(!active(token))return;
   let last=-Infinity,videoTime=-1,hasFace=null;
   function sample(now){
    if(!active(token)||stream!==input)return;
    if(camera.readyState>=2&&now-last>=65&&videoTime!==camera.currentTime){
     last=now;videoTime=camera.currentTime;
     try{
      const face=detector.detectForVideo(camera,now).faceLandmarks[0];
      if(!prompt.hidden&&hasFace!==!!face){
       hasFace=!!face;
       prompt.textContent=hasFace?'Open your mouth to take a bite.':'Look at the camera.';
      }
      if(gate.update(face,camera.videoWidth,camera.videoHeight,now)){bite();return;}
     }catch{return fallback(token);}
    }
    frame=requestAnimationFrame(sample);
   }
   frame=requestAnimationFrame(sample);
  }catch{fallback(token);}
 }
 function open(dish=null){
  if(stage.open||window.BookGate.closed)return;
  const token=++session;
  const drink=dish?.sheet==='drinks';
  pastry.disabled=false;line.hidden=true;prompt.hidden=!!dish;
  stage.toggleAttribute('data-tasting',!!dish);
  stage.toggleAttribute('data-drink',drink);
  stage.setAttribute('aria-label',dish?.name||'A cannoli');
  pastry.setAttribute('aria-label',drink?'Take a sip':'Take a bite');
  nameTag.hidden=crop.hidden=!dish;
  if(dish){
   stage.removeAttribute('aria-describedby');
   nameTag.textContent=dish.name;
   crop.classList.toggle('rocks-glass',drink&&dish.row===1);
   sheet.style.top=['0%','50%','100%'][dish.row];
   sheet.style.setProperty('--shift-y',(-50*dish.row)+'%');
   sheet.src='assets/'+dish.sheet+'.png';
  }else{
   stage.setAttribute('aria-describedby','bitePrompt');
   prompt.textContent='Allow camera access or tap the cannoli.';
  }
  stage.showModal();announce(true);
  if(!dish)prepareSound();
  recognize(token);
 }
 pastry.addEventListener('click',bite);
 back.addEventListener('click',close);
 stage.addEventListener('cancel',e=>{e.preventDefault();close();});
 window.addEventListener('pagehide',close);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
 window.Cannoli=Object.freeze({open,close});
})();
