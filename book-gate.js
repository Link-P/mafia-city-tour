'use strict';
(() => {
 let closed=true,hardwareState=null;
 const experience=document.querySelector('#experience');
 const openBook=document.querySelector('#openBook');
 document.addEventListener('click',event=>{
  if(event.target===openBook&&closed&&hardwareState===null)setOpen(true);
 });
 const status=document.createElement('p');status.id='bookStatus';status.className='sr-only';status.setAttribute('role','status');document.body.appendChild(status);
 function render(){
  document.body.classList.toggle('book-closed',closed);
  document.body.dataset.bookState=closed?'closed':'open';
  experience.inert=closed;
  openBook.hidden=!closed||hardwareState!==null;
  status.textContent=closed?'Book closed.':'Book open. Explore the restaurant.';
  if(hardwareState===null)status.textContent+=closed?' Press Space to open.':' Press Space to close.';
 }
 function setOpen(open){
  if(closed===!open)return;
  closed=!open;
  // Reset the encounter first: stops voice, microphone and the physical lamp.
  window.CandleExperience?.reset();resetWalk();render();
  document.activeElement?.blur();
  window.dispatchEvent(new CustomEvent('book:state',{detail:{open:!closed}}));
 }
 function setHardwareState(open){
  hardwareState=typeof open==='boolean'?open:null;
  setOpen(hardwareState===true);render();
 }
 window.BookGate=Object.freeze({get closed(){return closed;},setOpen,setHardwareState});
 document.addEventListener('keydown',event=>{
  if(event.code!=='Space'&&event.key!==' ')return;
  if(event.target.closest('#barFilm,#dessert button'))return;
  if(event.ctrlKey||event.metaKey||event.altKey||event.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.closest('#arduinoConnection'))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!event.repeat&&hardwareState===null)setOpen(closed);
 },true);
 // Other book inputs can use the same transition as the physical sensor.
 window.addEventListener('book:open',()=>setOpen(true));
 window.addEventListener('book:close',()=>setOpen(false));
 render();
})();
