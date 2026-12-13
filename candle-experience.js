'use strict';
(() => {
 let phase='idle',active=false,extinguished=false,loading=false,entryView=14,generation=0;
 const stage=document.createElement('section');stage.id='candleExperience';stage.hidden=true;stage.tabIndex=-1;stage.setAttribute('aria-label','Candle encounter');
 stage.innerHTML='<div class="candle-alarm-wash" aria-hidden="true"></div><div class="candle-vignette" aria-hidden="true"></div><div class="candle-warning-copy" aria-live="assertive" aria-atomic="true"><h2 id="candleHeadline"></h2></div><div class="candle-ending" hidden><button id="candleReturn" type="button">Return to scene</button></div>';
 document.body.appendChild(stage);
 const flames=document.createElement('div');flames.id='candleFlames';flames.hidden=true;flames.setAttribute('aria-hidden','true');flames.innerHTML='<i class="wick wick-one"></i><i class="wick wick-two"></i><i class="wick wick-three"></i>';$('#frame').appendChild(flames);
 const smoke=document.createElement('div');smoke.id='candleSmoke';smoke.setAttribute('aria-hidden','true');smoke.innerHTML='<i></i><i></i><i></i>';$('#frame').appendChild(smoke);
 const darkImages=new Map();
 function preload(id){if(darkImages.has(id))return darkImages.get(id);const p=new Promise((resolve,reject)=>{const image=new Image();image.onload=resolve;image.onerror=()=>{darkImages.delete(id);reject(Error('Candle image failed'));};image.src='assets/candle-out-'+id+'.png';});darkImages.set(id,p);return p;}
 function publish(source){window.dispatchEvent(new CustomEvent('candle:state',{detail:{phase,lit:!extinguished,active,source}}));}
 function lock(value){$('.walkbar').inert=value;document.body.classList.toggle('candle-encounter',value);}
 function refreshImage(){if([13,14].includes(current)){$('#sceneImage').src=asset(current);$('#ambient').style.backgroundImage='linear-gradient(#16161355,#161613aa),url("'+asset(current)+'")';}renderHotspots();fitScene();}
 function render(){
  stage.hidden=!active;stage.dataset.phase=phase;document.body.dataset.candlePhase=phase;
  document.body.classList.toggle('candle-extinguished',extinguished);
  flames.hidden=!(active&&phase==='warning');
  $('.candle-ending').hidden=phase!=='out';
  $('#candleHeadline').innerHTML=phase==='out'?'Keep quiet.<br>Act like nothing happened.':'Shit. The cops are coming.<br>Put that fucking candle out.<br>Now.';
  window.CandleAudio?.sync();
 }
 function hotspot(id){const rect=id===14?[21,10,21,51]:[11.5,27,13,29];const title=active?'Put out the candle':extinguished?'Candle · Play again':'Candle';
  if(active&&phase==='out')return '';
  return '<button class="candle-object" style="left:'+rect[0]+'%;top:'+rect[1]+'%;width:'+rect[2]+'%;height:'+rect[3]+'%" data-candle-object aria-label="'+title+'">'+(active?'':'<span class="candle-object-indicator" aria-hidden="true">+</span>')+'</button>';
 }
 async function start(){
  if(window.BookGate?.closed||active||busy||loading)return;loading=true;entryView=current;const token=++generation;window.CandleAudio?.unlock();
  try{
   await Promise.all([preload(14),preload(13),window.CandleAudio?.prepare()]);
   if(token!==generation||window.BookGate?.closed)return;
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());activeStory=null;
   extinguished=false;phase='idle';refreshImage();render();
   if(current!==14)await go(14,'jump');if(token!==generation||window.BookGate?.closed||current!==14||busy)return;
   phase='warning';active=true;lock(true);read.add('candle');save();renderStatus();render();refreshImage();
   $('[data-candle-object]')?.focus({preventScroll:true});publish('scene');
  }catch{if(token===generation)toast('The candle scene could not load. Please try again.');}
  finally{if(token===generation)loading=false;}
 }
 function extinguish(source='mouse'){
  if(!active||phase!=='warning')return false;
  extinguished=true;phase='out';render();refreshImage();
  smoke.classList.remove('rising');void smoke.offsetWidth;smoke.classList.add('rising');
  $('#candleReturn').focus({preventScroll:true});publish(source);return true;
 }
 async function leave(){if(!active)return;active=false;phase='idle';extinguished=false;smoke.classList.remove('rising');lock(false);render();refreshImage();publish('scene');if(current!==entryView)await go(entryView,'jump');$('[data-candle-object]')?.focus({preventScroll:true});}
 function reset(){generation++;loading=false;active=false;phase='idle';extinguished=false;smoke.classList.remove('rising');lock(false);render();refreshImage();publish('book');}
 $('#candleReturn').addEventListener('click',leave);
 window.CandleExperience=Object.freeze({get active(){return active;},get extinguished(){return extinguished;},get phase(){return phase;},start,extinguish,render,hotspot,reset});
 document.addEventListener('click',e=>{if(!e.target.closest('[data-candle-object]'))return;window.CandleAudio?.unlock();if(active)extinguish('mouse');else start();});
 document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.preventDefault();leave();}else if(e.key==='Tab'){e.preventDefault();const controls=[...(phase==='out'?[$('#candleReturn')]:[$('[data-candle-object]'),$('#micRetry')]),$('#arduinoConnect')].filter(el=>el&&!el.hidden&&!el.disabled);const index=controls.indexOf(document.activeElement);controls[(index+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();}});
 window.addEventListener('candle:blow',()=>extinguish('arduino'));
 render();renderHotspots();
})();

