'use strict';
// A sustained, broadband rise above the room noise, not a speech recognizer.
// Separate from microphone access so the decision can be checked offline.
(() => {
 const MIN_LEVEL=.0048, RISE=2.10, HOLD_MS=460;
 class BlowDetector {
  constructor(){this.elapsed=0;this.samples=[];this.floor=.003;this.held=0;this.fired=false;}
  update(rms,flatness,dt,wind=false){
   if(dt>160)this.held=0;
   dt=Math.max(0,Math.min(60,dt));
   if(!Number.isFinite(rms)||!Number.isFinite(flatness))return {calibrating:false,progress:0,trigger:false};
   this.elapsed+=dt;
   if(this.elapsed<950){
    // Some devices return zeros while the audio stream starts.
    if(rms>0)this.samples.push(rms);
    return {calibrating:true,progress:0,trigger:false};
   }
   if(this.samples.length){
    this.samples.sort((a,b)=>a-b);
    this.floor=Math.max(.001,this.samples[Math.floor(this.samples.length*.45)]);
    this.samples=[];
   }
   const threshold=Math.max(MIN_LEVEL,this.floor*RISE);
   const candidate=rms>threshold&&(flatness>.15||wind);
   this.held=candidate?this.held+dt:Math.max(0,this.held-dt*2.5);
   // Recover quickly if the initial warning was loud during calibration.
   if(!candidate&&rms<threshold){
    const time=rms<this.floor?750:2200;
    this.floor+=(rms-this.floor)*(1-Math.exp(-dt/time));
   }
   const trigger=!this.fired&&this.held>=HOLD_MS;
   if(trigger)this.fired=true;
   return {calibrating:false,progress:Math.min(1,this.held/HOLD_MS),level:Math.min(1,rms/threshold),trigger};
  }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=BlowDetector;
 else window.BlowDetector=BlowDetector;
})();
