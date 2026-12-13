'use strict';
(() => {
 class CandleSerialLink {
  constructor(serial,notify=()=>{},storage=null,onBook=()=>{}){this.serial=serial;this.notify=notify;this.storage=storage;this.onBook=onBook;this.bookOpen=null;this.port=null;this.writer=null;this.reader=null;this.ready=false;this.busy=false;this.desired=false;this.sent=null;this.chain=Promise.resolve();this.session=0;this.autoEnabled=this.saved('candle.serial.auto')!=='off';}
  saved(key){try{return this.storage?.getItem(key);}catch{return null;}}
  save(key,value){try{this.storage?.setItem(key,value);}catch{}}
  setAuto(enabled){this.autoEnabled=enabled;this.save('candle.serial.auto',enabled?'on':'off');}
  async restore(){
   if(!this.autoEnabled||!this.serial?.getPorts||this.busy||this.port||this.closing||this.restoring)return;
   const session=this.session;this.restoring=true;
   try{
    // getPorts only returns devices already authorized for this website.
    let ports=(await this.serial.getPorts()).filter(port=>[0x1a86,0x2341,0x2a03].includes(port.getInfo().usbVendorId));
    const saved=this.saved('candle.serial.device');
    if(saved)ports=ports.filter(port=>{const info=port.getInfo();return saved===`${info.usbVendorId}:${info.usbProductId}`;});
    if(!this.autoEnabled||session!==this.session||this.busy||this.port||this.closing)return;
    if(ports.length===1)await this.connect(ports[0]);
    else if(ports.length>1)this.status('disconnected','Choose which Arduino to connect.');
   }catch{this.status('disconnected','Click Connect Arduino to reconnect.');}
   finally{this.restoring=false;}
  }
  status(state,message){this.notify(state,message);}
  write(text){
   const writer=this.writer;
   if(!writer)return Promise.reject(Error('Not connected'));
   this.chain=this.chain.then(()=>writer.write(new TextEncoder().encode(text+'\n')));
   return this.chain;
  }
  async connect(authorizedPort=null){
   if(this.busy||this.port||this.closing)return;
   this.busy=true;this.status('connecting',authorizedPort?'Reconnecting Arduino…':'Choose the Arduino USB port.');
   const session=++this.session;
   try{
    const port=authorizedPort||await this.serial.requestPort({filters:[{usbVendorId:0x1a86},{usbVendorId:0x2341},{usbVendorId:0x2a03}]});
    if(session!==this.session)return;
    await port.open({baudRate:9600});
    if(session!==this.session){await port.close();return;}
    this.port=port;this.writer=port.writable.getWriter();this.chain=Promise.resolve();
    this.reader=port.readable.getReader();this.sent=null;
    this.status('connecting','Starting Arduino…');
    this.readTask=this.readLoop(session);
    this.handshake=setInterval(()=>{if(this.session===session&&!this.ready)this.write('W').catch(()=>this.fail('Arduino connection lost.'));},400);
    this.deadline=setTimeout(()=>{if(!this.ready&&this.session===session)this.fail('Arduino did not respond. Upload BookCandleControl and reconnect.');},6500);
   }catch(error){
    await this.close(false);
    this.status('disconnected',error.name==='NotFoundError'?'Connection cancelled.':error.name==='SecurityError'?'Open this page directly in Chrome or Edge to connect Arduino.':'Could not open Arduino. Close the Arduino Serial Monitor and reconnect.');
   }finally{this.busy=false;}
  }
  async readLoop(session){
   const reader=this.reader,decoder=new TextDecoder();let pending='';
   try{
    while(this.session===session){
     const {value,done}=await reader.read();if(done)break;
     pending+=decoder.decode(value,{stream:true});
     let end;while((end=pending.indexOf('\n'))>=0){const line=pending.slice(0,end).trim();pending=pending.slice(end+1);this.receive(line);}
     if(pending.length>2048)pending='';
    }
    if(this.session===session)this.fail('Arduino disconnected. Reconnect to continue.');
   }catch{if(this.session===session)this.fail('Arduino connection lost. Reconnect to continue.');}
   finally{reader.releaseLock();}
  }
  receive(line){
   if(line==='BOOK_OPEN'||line==='BOOK_CLOSED'){
    const open=line==='BOOK_OPEN';
    if(open!==this.bookOpen){this.bookOpen=open;this.onBook(open);}
    return;
   }
   if(line==='WEB READY'&&!this.ready){
    this.ready=true;clearInterval(this.handshake);clearTimeout(this.deadline);
    this.setAuto(true);
    const info=this.port.getInfo?.();if(info)this.save('candle.serial.device',`${info.usbVendorId}:${info.usbProductId}`);
    this.status('connected','Arduino connected');this.flush();
    this.heartbeat=setInterval(()=>{if(this.ready)this.write('H').catch(()=>this.fail('Arduino connection lost.'));},700);
   }else if(this.ready&&(line==='LED ON'||line==='LED OFF')){
    const on=line==='LED ON';this.status(on?'on':'off',on?'Arduino · Light on':'Arduino · Light off');
   }
  }
  setLit(on){this.desired=!!on;this.flush();}
  flush(){
   if(!this.ready||!this.writer)return;
   const session=this.session;
   // Read the latest desired state when the queued write runs, avoiding stale ONs.
   this.chain=this.chain.then(async()=>{
    if(session!==this.session||!this.ready)return;
    const value=this.desired?'1':'0';if(value===this.sent)return;
    this.sent=value;await this.writer.write(new TextEncoder().encode(value+'\n'));
   });
   this.chain.catch(()=>this.fail('Arduino connection lost. Reconnect to continue.'));
  }
  fail(message){if(this.closing)return;this.close(false).then(()=>this.status('disconnected',message));}
  async close(sendOff=true){
   if(this.closing)return this.closing;
   this.closing=this.release(sendOff);await this.closing;this.closing=null;
  }
  async release(sendOff){
   this.session++;this.ready=false;
   this.bookOpen=null;this.onBook(null);
   clearInterval(this.handshake);clearInterval(this.heartbeat);clearTimeout(this.deadline);
   if(sendOff&&this.writer){try{await this.write('0\nM');}catch{}}
   const reader=this.reader,writer=this.writer,port=this.port;
   if(reader){try{await reader.cancel();}catch{}try{await this.readTask;}catch{}}
   try{await this.chain;}catch{}
   try{writer?.releaseLock();}catch{}
   try{await port?.close();}catch{}
   this.reader=this.writer=this.port=null;this.sent=null;this.busy=false;this.chain=Promise.resolve();
  }
 }
 if(typeof module!=='undefined'&&module.exports){module.exports=CandleSerialLink;return;}
 const box=document.createElement('div');box.id='arduinoConnection';
 box.innerHTML='<button id="arduinoConnect" type="button">Connect Arduino</button><p id="arduinoStatus" role="status" aria-live="polite"></p>';
 document.body.appendChild(box);
 const button=box.querySelector('button'),label=box.querySelector('p');
 let storage=null;try{storage=window.localStorage;}catch{}
 const link=new CandleSerialLink(navigator.serial,(state,message)=>{
  box.dataset.state=state;label.textContent=message;
  button.disabled=state==='connecting';
  button.textContent=['connected','on','off'].includes(state)?'Disconnect Arduino':state==='connecting'?'Connecting…':'Connect Arduino';
 },storage,open=>window.BookGate?.setHardwareState(open));
 button.addEventListener('click',async()=>{
  if(!navigator.serial){label.textContent='Open this page directly in Chrome or Edge to connect Arduino.';return;}
  if(link.port){link.setAuto(false);await link.close();link.status('disconnected','Arduino disconnected.');}
  else await link.connect();
 });
 function sync(){link.setLit(!document.hidden&&window.CandleExperience?.active&&window.CandleExperience.phase==='warning');}
 window.addEventListener('candle:state',sync);
 document.addEventListener('visibilitychange',()=>{sync();if(!document.hidden)link.restore();});
 window.addEventListener('pagehide',()=>{link.setLit(false);link.close();});
 window.addEventListener('pageshow',()=>{sync();link.restore();});
 navigator.serial?.addEventListener('connect',()=>{if(!document.hidden)link.restore();});
 navigator.serial?.addEventListener('disconnect',e=>{if(e.target===link.port)link.fail('Arduino unplugged. Reconnect to continue.');});
 window.CandleSerial=Object.freeze({get connected(){return link.ready;}});
 sync();link.restore();
})();
