'use strict';
// A sustained, broadband rise above the room noise, not a speech recognizer.
// Separate from microphone access so the decision can be checked offline.
(() => {
 const MIN_LEVEL=.00336, RISE=1.47, HOLD_MS=460;
 class BlowDetector {
  constructor(){this.elapsed=0;this.samples=[];this.floor=.003;this.held=0;this.fired=false;this.envelope=[];}
  update(rms,flatness,dt,wind=false){
   if(dt>160){this.held=0;this.envelope.length=0;}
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
   this.held=candidate?Math.min(HOLD_MS,this.held+dt):Math.max(0,this.held-dt*2.5);
   if(!this.held)this.envelope.length=0;
   if(candidate&&dt>0)this.envelope.push({time:this.elapsed,rms});
   while(this.envelope.length&&this.envelope[0].time<=this.elapsed-HOLD_MS)this.envelope.shift();
   // Recover quickly if the initial warning was loud during calibration.
   if(!candidate&&rms<threshold){
    const time=rms<this.floor?750:2200;
    this.floor+=(rms-this.floor)*(1-Math.exp(-dt/time));
   }
   let trigger=false;
   if(!this.fired&&this.held>=HOLD_MS){
    // Only the newly sensitive range needs a gust check. Ignore isolated
    // peaks and require a change in level across the recent breath.
    const levels=this.envelope.map(s=>s.rms).sort((a,b)=>a-b);
    const quantile=p=>levels[Math.floor(p*levels.length)];
    const strong=quantile(.5)>=threshold/.7;
    trigger=strong||quantile(.90)>1.16*quantile(.10);
   }
   if(trigger)this.fired=true;
   return {calibrating:false,progress:Math.min(1,this.held/HOLD_MS),level:Math.min(1,rms/threshold),trigger};
  }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=BlowDetector;
 else window.BlowDetector=BlowDetector;
})();
