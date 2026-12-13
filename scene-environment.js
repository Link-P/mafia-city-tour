'use strict';
(() => {
 const room=document.createElement('audio');
 room.id='restaurantAmbience';room.src='assets/audio/restaurant-murmur.mp3';
 room.loop=true;room.preload='auto';room.hidden=true;room.volume=0;
 document.body.appendChild(room);
 let activated=false,starting=false,fadeFrame,target=.10;
 function fade(to,ms=1000){
  target=to;cancelAnimationFrame(fadeFrame);
  const from=room.volume,start=performance.now();
  function tick(now){const t=Math.min(1,(now-start)/ms);room.volume=from+(to-from)*(t*t*(3-2*t));if(t<1)fadeFrame=requestAnimationFrame(tick);}
  fadeFrame=requestAnimationFrame(tick);
 }
 function resume(){
  if(document.hidden||starting||!room.paused||$('#barFilm').open)return;
  starting=true;room.volume=0;
  room.play().then(()=>{activated=true;room.dataset.state='playing';fade(target,1400);}).catch(()=>{room.dataset.state='waiting-for-click';}).finally(()=>starting=false);
 }
 window.addEventListener('bar:play',()=>{cancelAnimationFrame(fadeFrame);room.pause();});
 window.addEventListener('bar:stop',resume);
 window.addEventListener('dessert:state',e=>fade(window.BookGate?.closed?.10:e.detail.active?.045:.32,400));
 document.addEventListener('pointerdown',resume,{passive:true});
 document.addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey)resume();});
 window.addEventListener('candle:state',e=>{
  const mode=!e.detail.active?'room':e.detail.phase==='warning'?'warning':'hushed';
  room.dataset.mode=mode;
  fade(window.BookGate?.closed?.10:mode==='room'?.32:mode==='warning'?.065:.015,mode==='room'?2000:450);
 });
 window.addEventListener('book:state',e=>{fade(e.detail.open?.32:.10,1000);if(e.detail.open)resume();});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelAnimationFrame(fadeFrame);room.pause();room.dataset.state='paused';}
  else if(activated)resume();
 });
 window.addEventListener('pagehide',()=>{cancelAnimationFrame(fadeFrame);room.pause();});
 room.addEventListener('error',()=>{room.dataset.state='unavailable';});
 // Fullscreen stays off the visual interface: F toggles it; the browser handles Escape.
 document.addEventListener('keydown',async e=>{
  if(e.key.toLowerCase()!=='f'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  e.preventDefault();
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else throw Error('Fullscreen unavailable');
  }catch{toast('For fullscreen, open this page in Chrome or Edge and press F11.');}
 });
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(fitScene));
})();
