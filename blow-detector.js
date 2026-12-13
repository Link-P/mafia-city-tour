'use strict';
// A sustained, broadband rise above the room noise, not a speech recognizer.
// Separate from microphone access so the decision can be checked offline.
(() => {
 class BlowDetector {
  constructor(){this.elapsed=0;this.samples=[];this.floor=.003;this.held=0;this.fired=false;}
  update(rms,flatness,dt){
   dt=Math.max(0,Math.min(60,dt));
   if(!Number.isFinite(rms)||!Number.isFinite(flatness))return {calibrating:false,progress:0,trigger:false};
   this.elapsed+=dt;
   if(this.elapsed<1000){
    this.samples.push(rms);return {calibrating:true,progress:0,trigger:false};
   }
   if(this.samples.length){
    this.samples.sort((a,b)=>a-b);
    this.floor=Math.max(.001,this.samples[Math.floor(this.samples.length*.2)]);
    this.samples=[];
   }
   const threshold=Math.max(.012,this.floor*3.2);
   const candidate=rms>threshold&&flatness>.12;
   this.held=candidate?this.held+dt:Math.max(0,this.held-dt*2.5);
   // Quiet frames adapt slowly; a sustained blow never raises its own threshold.
   if(!candidate&&rms<threshold)this.floor=this.floor*.997+rms*.003;
   const trigger=!this.fired&&this.held>=360;
   if(trigger)this.fired=true;
   return {calibrating:false,progress:Math.min(1,this.held/360),level:Math.min(1,rms/threshold),trigger};
  }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=BlowDetector;
 else window.BlowDetector=BlowDetector;
})();
