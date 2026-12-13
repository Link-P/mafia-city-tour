'use strict';
const $ = (selector) => document.querySelector(selector);
const icon = (name, filled = false) => `<svg class="${filled?'filled':''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const strings = {
  en:{brandSub:'NEW YORK · A WALK THROUGH MEMORY',stories:'Stories',map:'Explore',introEyebrow:'302 EAST 12TH STREET, NEW YORK',introTitle:'An ordinary place.<br>Extraordinary stories.',introBody:'Step inside. Look closer. Discover where everyday life, history and fiction meet.',begin:'Begin the walk',hints:'Story markers',loading:'Moving through the room…',youAreHere:'YOU ARE HERE',back:'Step back',turn:'Turn around',forward:'Step forward',controlHint:'Click the floor to move · Click a marker to look closer',journey:'Your walk',mapEyebrow:'FIND YOUR WAY',mapTitle:'One restaurant. Many layers.',mapIntro:'Choose a place to visit, or follow the room one step at a time.',allViews:'All viewpoints',mapNote:'A suggested route, not a measured floor plan',storiesEyebrow:'LOOK BEYOND THE SURFACE',storiesTitle:'Stories in the room',helpEyebrow:'TAKE YOUR TIME',helpTitle:'A walk at your own pace.',letsExplore:'Let’s explore',view:'View',walkHere:'Walk here',lookLeft:'Look left',lookRight:'Look right',returnView:'Return to the aisle',closer:'Look closer',seen:'Discovered',unseen:'Explore',viewInRoom:'Find this in the room',loadError:'This view could not load. Please try again.',fullscreenError:'Fullscreen is unavailable here. You can still explore in this window.',end:'You are at the entrance. Turn around to explore again.',start:'You are at the start of this part of the walk.',close:'Close',hide:'Hide story markers',show:'Show story markers'},
  zh:{brandSub:'纽约 · 一场关于记忆的漫步',stories:'故事',map:'探索',introEyebrow:'纽约东 12 街 302 号',introTitle:'日常的餐厅。<br>交叠的故事。',introBody:'走进去，靠近一点。在日常生活中，寻找历史与虚构留下的痕迹。',begin:'开始漫步',hints:'故事标记',loading:'正在走入场景…',youAreHere:'你在这里',back:'后退一步',turn:'转身',forward:'前进一步',controlHint:'点击地面移动 · 点击物品标记，了解它的故事',journey:'探索进度',mapEyebrow:'寻找方向',mapTitle:'一间餐厅，多重记忆。',mapIntro:'选择你想去的地方，或沿着过道一步一步探索。',allViews:'全部视点',mapNote:'探索路线示意，不代表精确的空间测量',storiesEyebrow:'再看仔细一点',storiesTitle:'藏在房间里的故事',helpEyebrow:'不必着急',helpTitle:'按自己的节奏探索。',letsExplore:'开始探索',view:'视点',walkHere:'走到这里',lookLeft:'看向左侧',lookRight:'看向右侧',returnView:'回到过道',closer:'靠近看看',seen:'已发现',unseen:'去探索',viewInRoom:'在场景中找到它',loadError:'这个视点暂时未能加载，请再试一次。',fullscreenError:'当前窗口不支持全屏，你仍可以在这里探索。',end:'你已到达入口，可以转身继续探索。',start:'这里是这段路线的起点。',close:'关闭',hide:'隐藏故事标记',show:'显示故事标记'}
};
const zones={front:{en:'Front dining room',zh:'前厅'},aisle:{en:'Along the aisle',zh:'餐厅过道'},wall:{en:'The picture wall',zh:'照片墙'},bar:{en:'Beside the bar',zh:'吧台'},arch:{en:'Through the archway',zh:'拱门'},back:{en:'The candle room',zh:'烛台所在的后厅'},return:{en:'Back toward the street',zh:'走向街道'},window:{en:'The front window',zh:'入口与窗边'}};
// Positions are percentages of the un-cropped source image, never of the screen.
const nodes={
  1:{zone:'front',next:2,prev:null,turn:21,floor:[56,76],spots:[]},
  2:{zone:'front',next:3,prev:1,turn:20,floor:[44,75],spots:[]},
  3:{zone:'aisle',next:4,prev:2,turn:19,floor:[45,75],spots:[]},
  4:{zone:'aisle',next:5,prev:3,turn:18,floor:[46,72],spots:[]},
  5:{zone:'aisle',next:6,prev:4,turn:17,floor:[51,75],spots:[['bar',68,49]]},
  6:{zone:'aisle',next:7,prev:5,turn:16,floor:[49,79],spots:[['bar',74,49]]},
  7:{zone:'wall',next:9,prev:6,turn:16,floor:[62,77],spots:[['bar',86,55]],look:[8,'lookLeft',27,66]},
  8:{zone:'wall',next:9,prev:7,turn:16,floor:[82,76],spots:[],look:[7,'returnView',71,60]},
  9:{zone:'arch',next:12,prev:7,turn:16,floor:[48,80],spots:[['bar',88,43]],look:[10,'lookRight',85,62]},
  10:{zone:'bar',next:11,prev:9,turn:16,floor:[49,77],spots:[['bar',71,63]],look:[9,'returnView',19,65]},
  11:{zone:'bar',next:12,prev:10,turn:16,floor:[30,78],spots:[['bar',80,50]],look:[9,'returnView',43,65]},
  12:{zone:'arch',next:13,prev:9,turn:15,floor:[59,82],spots:[]},
  13:{zone:'back',next:14,prev:12,turn:15,floor:[44,78],spots:[['candle',18,38],['cannoli',57,61]]},
  14:{zone:'back',next:null,prev:13,turn:15,floor:[49,80],spots:[['candle',31,44]]},
  15:{zone:'arch',next:16,prev:14,turn:13,floor:[43,81],spots:[]},
  16:{zone:'return',next:17,prev:15,turn:7,floor:[42,77],spots:[]},
  17:{zone:'return',next:18,prev:16,turn:5,floor:[47,78],spots:[]},
  18:{zone:'return',next:19,prev:17,turn:4,floor:[54,79],spots:[]},
  19:{zone:'return',next:20,prev:18,turn:3,floor:[53,76],spots:[]},
  20:{zone:'window',next:21,prev:19,turn:2,floor:[53,77],spots:[]},
  21:{zone:'window',next:null,prev:20,turn:1,floor:[53,78],spots:[]}
};
// The same table keeps its dish as the visitor moves down the aisle.
// Only the six front-facing views before the bar have tastings.
const menu={
 pizza:       {name:'Pizza Margherita',       sheet:'forno',     row:0},
 arancino:    {name:'Arancino',               sheet:'forno',     row:1},
 sfogliatella:{name:'Sfogliatella',           sheet:'forno',     row:2},
 bruschetta:  {name:'Bruschetta al Pomodoro', sheet:'trattoria', row:0},
 tiramisu:    {name:'Tiramisù',               sheet:'trattoria', row:1},
 meatball:    {name:'Meatball Parm Sub',      sheet:'trattoria', row:2},
 chianti:     {name:'Chianti',                sheet:'drinks',    row:0},
 negroni:     {name:'Negroni',                sheet:'drinks',    row:1},
 limoncello:  {name:'Limoncello',             sheet:'drinks',    row:2}
};
const tables={
 1:[['pizza',13,74],['bruschetta',72,71],['chianti',90,92]],
 2:[['arancino',29,68],['bruschetta',79,89],['negroni',84,69]],
 3:[['arancino',21,80],['sfogliatella',35,69],['negroni',84,78],['tiramisu',59,66]],
 4:[['arancino',29,80],['sfogliatella',37,66],['tiramisu',79,76],['meatball',64,65]],
 5:[['sfogliatella',21,69],['meatball',79,68],['limoncello',62,59]],
 6:[['meatball',77,90],['limoncello',69,67]]
};
const stories={
  table:{view:1,image:1,position:'center',en:{label:'The everyday table',category:'Everyday life',title:'Before it is a story, it is a restaurant.',body:['White tablecloths. Folded napkins. Red booths. These ordinary details remain part of the room, even when a visitor arrives looking for Mafia history.','Pause at a table and consider the space as somewhere to eat, work and spend time together.'],question:'What do we overlook when we arrive looking for one particular story?',note:'An observation prompted by the supplied restaurant imagery, not a claim about the identities or experiences of the people pictured.'},zh:{label:'日常的餐桌',category:'日常生活',title:'在成为故事之前，它是一家餐厅。',body:['白色桌布、折好的餐巾、红色卡座。即使游客是为了 Mafia 历史而来，这些日常细节依然构成餐厅的一部分。','在餐桌边停留一下，把它看作人们吃饭、工作与相聚的地方。'],question:'当我们带着某一个故事走进来，会忽略什么？',note:'这是根据提供的餐厅影像提出的观察问题，不推断画面中人物的身份或经历。'}},
  wall:{view:8,image:8,position:'center',en:{label:'The picture wall',category:'Displayed memory',title:'What gets a place on the wall?',body:['Framed photographs share the wall. Nearby, a display is headed “Origin of the Italian American Mafia.” An ordinary dining room also becomes a place where visitors encounter selected histories.','Look at what is displayed, and then look at the room around it. The display tells a story, but it does not tell every story of the restaurant or its community.'],question:'Who decides which parts of a place are remembered?',note:'Based on visible objects in the supplied imagery. The small text and identities in the frames are not independently identified here.'},zh:{label:'照片墙与展板',category:'被展示的记忆',title:'什么故事能够出现在墙上？',body:['墙面上排列着相框，附近还有一块标题为“Origin of the Italian American Mafia”的展板。日常用餐空间，也成了游客接触特定历史的地方。','看看被展示的内容，再看看周围的餐厅。展板讲述了一个故事，却不等于餐厅或社区的全部故事。'],question:'一个地方的哪些部分被记住，是由谁决定的？',note:'依据提供的影像中可见的物品。相框中的人物身份和展板小字未在这里作进一步认定。'}},
  bar:{view:10,image:10,position:'center',en:{label:'A coded order',category:'The guide’s account',title:'An ordinary phrase. Another meaning.',body:['During the tour, the guide described “special dessert” as a coded phrase and spoke about coffee helping the business respond to police inspections.','In that account, ordinary restaurant language and objects carried another layer of meaning.'],question:'Could the same order mean something different to someone who knew the code?',note:'A retelling of the guide’s account supplied by the project team. This interactive prompt is an illustration, not a reconstruction of a documented order.'},zh:{label:'带有暗号的点单',category:'导游讲述',title:'一句普通的话，另一层意思。',body:['在导览中，导游提到“special dessert”具有暗号含义，也讲到咖啡如何帮助餐厅应对警方检查。','在这段讲述中，餐厅里普通的词语和物品有了另一层历史含义。'],question:'对于知道暗号的人，同一份点单会不会有不同的意思？',note:'根据小组提供的导游讲述整理。互动只是帮助理解的示意，并非对某次真实点单的复原。'}},
  candle:{view:14,image:14,position:'35% center',en:{label:'The candle',category:'The guide’s account',title:'When a small light becomes a signal.',body:['According to the guide, a lit candle in the window signalled that drinking could continue. If police approached, it would be blown out and customers would stop drinking.','An everyday object could carry information without a word being spoken. Try changing the signal below.'],question:'What else in an ordinary room might have carried a hidden meaning?',note:'This present-day candle is a prompt for the tour story. It is not identified as the original window signal. The switch below is illustrative.'},zh:{label:'烛台',category:'导游讲述',title:'当一束烛光成为信号。',body:['导游说，窗边点亮的蜡烛曾表示可以继续饮酒；警察靠近时，蜡烛就会被熄灭，顾客也会停止饮酒。','日常物品能够在没有语言的情况下传递信息。你可以试着切换下面的信号。'],question:'一个普通房间里，还有哪些物品可能曾具有隐藏的含义？',note:'眼前的烛台是进入这段导游讲述的线索，并未认定它就是当年的窗边信号蜡烛。下方切换仅为示意。'}},
  screen:{view:4,image:4,position:'center',en:{label:'A screen memory',category:'Screen fiction',title:'A real restaurant. A fictional confrontation.',body:['A scene from The Sopranos was filmed at John’s of 12th Street. In “The Second Coming” (Season 6, Episode 19), Tony attacks Coco after Coco harasses his daughter, Meadow.','The screen gives an everyday dining room a different emotional meaning. Here, the drama’s violence belongs to a fictional story; it is not a record of an actual assault at this table.'],question:'Once you remember the scene, can you see the restaurant in the same way?',note:'Filming-location and episode references are linked below. This marker refers to the restaurant as a location, not a verified camera position.',links:[['Filming-location record','https://www.sopranos-locations.com/locations/johns-italian-restaurant/'],['Episode reference','https://en.wikipedia.org/wiki/The_Second_Coming_(The_Sopranos)']]},zh:{label:'影视中的记忆',category:'电视剧虚构情节',title:'真实的餐厅，虚构的冲突。',body:['《The Sopranos》曾在 John’s of 12th Street 拍摄。在第六季第十九集“The Second Coming”中，Coco 骚扰了 Tony 的女儿 Meadow，Tony 随后袭击了他。','影视赋予日常餐厅另一种情绪。这段暴力属于虚构剧情，并不是在这张餐桌发生的真实袭击记录。'],question:'记住那段剧情以后，我们还会用同样的目光看这家餐厅吗？',note:'拍摄地点及剧集资料见下方链接。标记指向餐厅这一地点，并不认定这里是准确的拍摄机位。',links:[['拍摄地点记录','https://www.sopranos-locations.com/locations/johns-italian-restaurant/'],['剧集资料','https://en.wikipedia.org/wiki/The_Second_Coming_(The_Sopranos)']]}}
};
const lang='en';
let current=1,busy=false,activeStory=null,lastFocus=null,toastTimer,navigationVersion=0;
const visited=new Set([1]),read=new Set();
try{const saved=JSON.parse(localStorage.getItem('johns-walk-progress-v1')||'{}');for(const id of saved.read||[])if(stories[id])read.add(id);}catch{}
const T=key=>strings.en[key]||key;
const zoneName=id=>zones[nodes[id].zone].en;
const asset=(id,thumb=false)=>!thumb&&window.CandleExperience?.extinguished&&[13,14].includes(Number(id))?`assets/candle-out-${id}.png`:`assets/${thumb?'thumb':'view'}-${String(id).padStart(2,'0')}.webp`;
function save(){try{localStorage.setItem('johns-walk-progress-v1',JSON.stringify({lang:'en',read:[...read]}));}catch{}}
function fitScene(){const vp=$('#viewport'),im=$('#sceneImage');const ratio=(im.naturalWidth||1280)/(im.naturalHeight||720);const w=vp.clientWidth,h=vp.clientHeight;const width=Math.min(w,h*ratio);$('#frame').style.width=`${width}px`;$('#frame').style.height=`${width/ratio}px`;}
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3200);}
function markStarted(){}
function escapeHtml(str){return String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderHotspots(){
 const node=nodes[current],dishes=tables[current];let html='';
 for(const [id,x,y] of node.spots){
  if(id==='candle'&&window.CandleExperience){html+=window.CandleExperience.hotspot(current);continue;}
  if(id==='bar'){html+=barHotspot(current,x,y);continue;}
  if(id==='cannoli')html+=`<button class="hotspot" style="left:${x}%;top:${y}%" data-story="cannoli" aria-label="Take a cannoli"><span class="hotspot-ring" aria-hidden="true"></span></button>`;
 }
 for(const [id,x,y] of dishes||[]){
  html+=`<button class="hotspot tasting" style="left:${x}%;top:${y}%" data-dish="${id}" aria-label="${escapeHtml(menu[id].name)}"><span class="hotspot-ring" aria-hidden="true"></span></button>`;
 }
 if(node.next)html+=`<button class="floor-marker" style="left:${node.floor[0]}%;top:${node.floor[1]}%" data-go="${node.next}" aria-label="Walk here"><span class="floor-ring">${icon('walk',true)}</span><span>Walk here</span></button>`;
 else html+=`<button class="floor-marker" style="left:${node.floor[0]}%;top:${node.floor[1]}%" data-turn="${node.turn}" aria-label="Turn around"><span class="floor-ring">${icon('turn')}</span><span>Turn around</span></button>`;
 if(node.look){const [id,label,x,y]=node.look;html+=`<button class="look-marker" style="left:${x}%;top:${y}%" data-look="${id}">${icon('turn')}<span>${T(label)}</span></button>`;}
 $('#hotspots').innerHTML=html;
}
function renderStatus(){
 $('#backButton').hidden=nodes[current].prev===null;
 $('#sceneImage').alt=`${zoneName(current)} at John’s of 12th Street`;
 $('#sceneStatus').textContent=zoneName(current);
}
const imageCache=new Map();
function loadImage(id){if(imageCache.has(id))return imageCache.get(id);const promise=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{imageCache.delete(id);reject(new Error('Image load failed'));};im.src=asset(id);});imageCache.set(id,promise);return promise;}
async function go(id,kind='forward'){
 if(window.BookGate?.closed||window.CandleExperience?.active)return;
 id=Number(id);if(!nodes[id]||busy||id===current)return;busy=true;$('#viewport').classList.add('moving');
 const version=navigationVersion;
 try{
  await loadImage(id);
  if(version!==navigationVersion)return;
  const outgoing=$('#transitionImage');outgoing.src=$('#sceneImage').src;outgoing.style.opacity='1';
  current=id;$('#sceneImage').src=asset(id);$('#ambient').style.backgroundImage=`linear-gradient(#16161355,#161613aa),url("${asset(id)}")`;
  visited.add(id);renderStatus();renderHotspots();save();fitScene();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const scale=kind==='back'?.97:kind==='turn'?1:1.065;const animation=outgoing.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:`scale(${scale})`}],{duration:kind==='turn'?420:520,easing:'cubic-bezier(.25,.5,.25,1)',fill:'forwards'});await animation.finished;animation.cancel();}
  outgoing.style.opacity='0';
  for(const n of [nodes[id].next,nodes[id].prev,nodes[id].turn,nodes[id].look?.[0]])if(n)loadImage(n).catch(()=>{});
 }catch{if(version===navigationVersion)toast(T('loadError'));}
 finally{if(version===navigationVersion){busy=false;$('#viewport').classList.remove('moving');}}
}
function resetWalk(){
 window.Cannoli?.close();
 if($('#barFilm').open)stopBarFilm();
 navigationVersion++;busy=false;current=1;activeStory=null;lastFocus=null;
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 $('#transitionImage').getAnimations().forEach(animation=>animation.cancel());
 $('#transitionImage').style.opacity='0';$('#viewport').classList.remove('moving');
 clearTimeout(toastTimer);$('#toast').classList.remove('visible');
 visited.clear();visited.add(1);$('#sceneImage').src=asset(1);
 $('#ambient').style.backgroundImage=`linear-gradient(#16161355,#161613aa),url("${asset(1)}")`;
 renderStatus();renderHotspots();fitScene();
}
function openDialog(dialog){lastFocus=document.activeElement;dialog.showModal();}
function closeDialog(dialog){dialog.close();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});}
function showStory(id){
 if(window.BookGate?.closed)return;
 if(id==='cannoli'){window.Cannoli.open();return;}
 if(id==='bar'){playBarFilm();return;}
 if(id==='candle'&&window.CandleExperience){window.CandleExperience.start();return;}
 if(!stories[id])return;activeStory=id;read.add(id);save();renderStory();openDialog($('#storyDialog'));
}
// Each hit area follows the counter in the source photo, including the wider aisle views.
function barHotspot(view,x,y){
 const [left,top,width,height]={
  5:[59,38,13,19],6:[65,34,16,27],7:[76,40,24,39],
  9:[76,32,24,23],10:[42,34,58,39],11:[54,27,46,57]
 }[view];
 return `<button class="hotspot bar-object" data-story="bar" aria-label="Play bar video"
  style="left:${left}%;top:${top}%;width:${width}%;height:${height}%">
  <span class="hotspot-ring" aria-hidden="true" style="left:${(x-left)*100/width}%;top:${(y-top)*100/height}%"></span></button>`;
}
const film=$('#barFilm'),movie=$('#barMovie'),filmReturn=$('#barReturn'),filmMessage=$('#barMessage');
let playback=0;
function playBarFilm(){
 if(film.open||window.BookGate?.closed)return;
 const attempt=++playback;
 filmMessage.hidden=true;movie.controls=true;
 openDialog(film);
 window.dispatchEvent(new CustomEvent('bar:play'));
 if(movie.error)movie.load();
 movie.currentTime=0;
 movie.play().catch(error=>{
  if(attempt!==playback||!film.open)return;
  if(error.name==='NotAllowedError')return;
  filmFailed();
 });
}
function filmFailed(){
 if(!film.open)return;
 filmMessage.hidden=false;
}
function stopBarFilm(){
 if(!film.open)return;
 playback++;movie.pause();film.close();
 window.dispatchEvent(new CustomEvent('bar:stop'));
}
movie.addEventListener('error',filmFailed);
movie.addEventListener('ended',()=>{
 if(!film.open||!movie.ended)return;
 movie.controls=false;filmReturn.focus({preventScroll:true});
 read.add('bar');save();
});
filmReturn.addEventListener('click',stopBarFilm);
film.addEventListener('cancel',e=>{e.preventDefault();stopBarFilm();});
window.addEventListener('pagehide',stopBarFilm);
function renderStory(){
 const s=stories[activeStory],v=s.en;
 const extra=activeStory==='bar'?`<button id="codeButton" class="secondary" aria-expanded="false">Order “special dessert”</button><div id="codeNote" class="reveal-note" hidden><p>In the guide’s telling, this phrase carried a coded meaning. The supplied account does not specify the exact drink or item it referred to.</p></div>`:'';
 $('#storyContent').innerHTML=`<img class="story-photo" src="${asset(s.image)}" style="object-position:${s.position}" alt="${escapeHtml(v.label)}"><div class="story-copy"><div class="story-category">${v.category}</div><h2>${v.title}</h2>${v.body.map(x=>`<p>${x}</p>`).join('')}${extra}<p class="question">${v.question}</p><p class="source-note">${v.note}${(v.links||[]).map(([label,url])=>`<a class="source-link" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('')}</p></div>`;
 if($('#codeButton'))$('#codeButton').onclick=()=>{const expanded=$('#codeButton').getAttribute('aria-expanded')==='true';$('#codeButton').setAttribute('aria-expanded',!expanded);$('#codeNote').hidden=expanded;};
}
document.addEventListener('click',e=>{
 const dish=e.target.closest('[data-dish]');
 if(dish){window.Cannoli.open(menu[dish.dataset.dish]);return;}
 const story=e.target.closest('[data-story]');if(story){showStory(story.dataset.story);return;}
 const move=e.target.closest('[data-go]');if(move){go(move.dataset.go);return;}
 const look=e.target.closest('[data-look]');if(look){go(look.dataset.look,'turn');return;}
 const turn=e.target.closest('[data-turn]');if(turn){go(turn.dataset.turn,'turn');return;}
 const close=e.target.closest('[data-close]');if(close)closeDialog(close.closest('dialog'));
});
$('#storyDialog').addEventListener('click',e=>{if(e.target===$('#storyDialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(e.target);}});
$('#backButton').onclick=()=>{if(nodes[current].prev)go(nodes[current].prev,'back');};
$('#turnButton').onclick=()=>go(nodes[current].turn,'turn');
document.addEventListener('keydown',e=>{
 if(window.BookGate?.closed||window.CandleExperience?.active||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 const key=e.key.toLowerCase();if(['w','arrowup','s','arrowdown','t'].includes(key))e.preventDefault();
 if((key==='w'||key==='arrowup')&&nodes[current].next)go(nodes[current].next);
 if((key==='s'||key==='arrowdown')&&nodes[current].prev)go(nodes[current].prev,'back');
 if(key==='t')go(nodes[current].turn,'turn');
});
document.documentElement.lang='en';
window.addEventListener('resize',fitScene);$('#sceneImage').addEventListener('load',fitScene);
renderStatus();renderHotspots();fitScene();save();loadImage(2).catch(()=>{});loadImage(21).catch(()=>{});
