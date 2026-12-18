import {bindGestures} from './gestures.js';
import {intro,bahulu} from './story.js';
import {WORLDS_UNLOCK,worldsUnlocked,standalonePractice,heroPractice,HERO_START,lesson,lessons,LIMIT,worlds,practice,companion,label,colours,palette,flagNames,flagColours,readProgress,attempt,resume,checkpoint,move,strokeMark,charges,canUndo,canHero,undo,hint,superhero} from './engine.js';

// Public release label. This is independent of the local save format.
const GAME_VERSION='2.0.1';

const $=sel=>document.querySelector(sel),$$=sel=>[...document.querySelectorAll(sel)];
const icon=(name,cls='')=>'<svg class="'+cls+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const artPath=key=>key.includes('.')?key:key+'.webp';
const art=(key,cls='')=>'<img class="'+cls+'" draggable="false" src="./art/'+artPath(key)+'" alt="">';
const control=name=>$('[data-act="'+name+'"]');
const board=$('#board'),modal=$('#modal'),message=$('#message');
const key='geng-kuih:progress:v1';
let raw=null,storageOK=true;
try{raw=localStorage.getItem(key)}catch{storageOK=false}
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let progress=readProgress(raw,newSeed());
let state,who,notice=null,audio,worldPage,flagOpen=false,currentDialog='',hoverCell=0,tiles=[];
function save(){
 if(state?.standalone)return;
 if(state)checkpoint(state);
 persist();
}
function persist(){
 try{
  const data=JSON.stringify(progress);
  localStorage.setItem(key,data);raw=data;storageOK=true;
 }catch{storageOK=false}
}
function sound(type){
 if(!progress.sound)return;
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
  const notes={tap:[440],mark:[330],flag:[590,740],mistake:[260,190],seat:[523,659,784],win:[523,659,784,1047,988,1047],hero:[440,659,880,1319],undo:[493,659],hint:[784,1047]};
  (notes[type]||notes.tap).forEach((hz,i)=>{
   const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*(type==='win'?.105:.065);
   osc.type='sine';osc.frequency.value=hz;
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.084,t+.008);
   gain.gain.exponentialRampToValueAtTime(.0001,t+(type==='tap'||type==='mark'?.09:.24));
   osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.3);
  });
 }catch{}
}
function live(text){$('#live').textContent=text}
const button=(act,text,cls='primary')=>'<button data-act="'+act+'" class="'+cls+'">'+text+'</button>';
const badge=n=>'<span class="badge">'+n+'</span>';
const levelNum=()=>1+((state.level-1)%100);
const infoLabel=i=>palette[state.grid[i]]+' '+label(i,state.n);
function start(level,continuing=false){
 openBoard(level===0?practice(progress,continuing):continuing?resume(progress):attempt(progress,level));
}
function openBoard(next){
 close();
 state=next;
 who=state.practice?companion:worlds[state.world];
 document.body.classList.remove('at-home');
 document.body.classList.toggle('practice',state.practice);
 notice=null;flagOpen=false;hoverCell=0;
 if(state.reward&&state.level!==HERO_START)notice=
  {pic:'super',title:'Super Kopi is back!',body:'You earned another Superhero charge. You now have '+charges(state)+(charges(state)===1?' charge.':' charges.')};
 document.documentElement.style.setProperty('--bg','url("./art/world-'+state.world+'.webp")');
 document.body.dataset.world=state.world;
 $('#location').innerHTML=icon('location')+(state.practice?'Kopi’s breakfast table':who.place+', '+who.city);
 $('#world').innerHTML=state.practice?'Practice':'<span class="world-long">World '+(state.world+1)+'</span><span class="world-short">W'+(state.world+1)+' · '+who.city+'</span>';
 $('#level').textContent=state.practice?'Tutorial':'Level '+levelNum();
 board.style.setProperty('--n',state.n);
 board.setAttribute('aria-label',state.practice?'Practice table. Follow the highlighted step.':state.n+' by '+state.n+' puzzle. Use arrow keys to move and Space to select.');
 const border=(state.n>8?'1.5px':'2px'),grid=state.grid;
 board.replaceChildren();
 tiles=grid.map((g,i)=>{
  const tile=document.createElement('button');tile.className='cell';tile.dataset.i=i;
  tile.tabIndex=i===0?0:-1;
  tile.style.setProperty('--tile',colours[g]);
  const edge=(side,o,outer)=>{
   const same=grid[i+o]===g;
   tile.style.setProperty('--'+side,outer||!same?'0':'1px');
   tile.style.setProperty('--e'+side,outer||same?'0':border);
  };
  edge('t',-state.n,i<state.n);edge('b',state.n,i>=grid.length-state.n);
  edge('l',-1,i%state.n===0);edge('r',1,i%state.n===state.n-1);
  board.append(tile);return tile;
 });
 draw();save();
 if(state.practice){focusLesson();return}
 if(state.level===HERO_START&&!progress.heroTrained)return meetHero();
 live('World '+(state.world+1)+', level '+levelNum()+'. '+state.n+' by '+state.n+' board. '+state.seats.size+' seated.'+(notice?' '+notice.title+' '+notice.body:''));
}
function patterns(val){
 const paths=[
 '<circle cx="10" cy="10" r="6" fill="currentColor"/>',
 '<path d="M10 0 13 7 20 10 13 13 10 20 7 13 0 10 7 7Z" fill="currentColor"/>',
 '<circle cx="10" cy="10" r="7" stroke-width="3"/>',
 '<path d="M2 10H18" stroke-width="4"/>',
 '<path d="M10 2 18 17H2Z" fill="currentColor"/>',
 '<path d="M4 16 16 4" stroke-width="4"/>',
 '<rect x="4" y="4" width="12" height="12" fill="currentColor"/>',
 '<path d="M4 10H16M10 4V16" stroke-width="4"/>',
 '<path d="M4 5H16M4 15H16" stroke-width="3"/>',
 '<path d="M10 1 18 10 10 19 2 10Z" stroke-width="3"/>'
 ];
 return '<span class="pattern" aria-hidden="true">'+('<svg viewBox="0 0 20 20">'+paths[val]+'</svg>').repeat(4)+'</span>';
}
function instruction(text){
 return window.matchMedia?.('(pointer:fine)').matches?text.replace('Double-tap','Double-click'):text;
}
function focusLesson(){
 const step=lesson(state);
 if(!step)return;
 if(step.action)control(step.action).focus({preventScroll:true});
 else focusBoard(step.tile);
 live('Step '+state.guide+' of '+(state.drill?2:lessons.length)+'. '+instruction(step.text).replace(/<[^>]*>/g,''));
}
function drawCells(){
 board.classList.toggle('patterned',progress.pattern);
 const step=lesson(state);
 tiles.forEach((el,i)=>drawCell(el,i,step));
}
function drawCell(el,i,step=null){
  const s=state,focus=step?.tile??step?.double;
  let img='',tag='Empty';
  el.disabled=s.practice&&i!==focus;
  if(s.practice)el.tabIndex=i===(step?.tile)?0:-1;
  el.classList.toggle('trail',!!step?.trail?.includes(i));
  if(s.seats.has(i)){img=art(who.art);tag=who.name+' seated'}
  else if(notice?.kind==='mistake'&&s.error?.i===i){img=icon('alert','alert');tag='Wrong seat'}
  else if(s.marks.has(i)){img=icon('x','xmark');tag='Excluded'}
  else if(s.flags.has(i)){el.style.setProperty('--flag',flagColours[s.flags.get(i)]);img=icon('flag');tag=flagNames[s.flags.get(i)]+' flag'}
  const clue=s.hint?.i===i||notice?.target===i||s.revealed===i;
  el.classList.toggle('focused',i===focus);el.classList.toggle('clue',clue);
  el.classList.toggle('filled',s.seats.has(i));
  if(s.seats.has(i))el.setAttribute('aria-disabled','true');else el.removeAttribute('aria-disabled');
  if(clue)img+=icon('spark','clue-star');
  el.setAttribute('aria-label',infoLabel(i)+'. '+tag+(clue?(s.hint?'. Hint':'. Revealed'):i===step?.double?instruction('. Double-tap or select Place'):i===focus?'. Tutorial target':''));
  const token=tag+'|'+clue+'|'+progress.pattern;
  if(el.dataset.token!==token){
   el.dataset.token=token;
   el.innerHTML=(progress.pattern?patterns(s.grid[i]):'')+img+'<span class="edges"></span>';
  }
}
function swatches(){
 return flagColours.map((col,i)=>'<button aria-label="'+flagNames[i]+' flag" title="'+flagNames[i]+' flag" data-colour="'+i+'" class="swatch" style="--flag:'+col+'" aria-pressed="'+(i===progress.colour)+'"><span>'+(i===progress.colour?icon('check'):'')+'</span></button>').join('');
}
function drawTools(){
 const s=state;
 const target=lesson(s)?.action;
 const modes={exclude:[icon('x'),'Exclude'],flag:[icon('flag'),'Flag'],place:[art(who.art),'Place<span class="mascot-name"> '+who.name+'</span>']};
 for(const [k,[pic,name]] of Object.entries(modes)){
  const b=control(k);
  b.disabled=s.practice&&target!==k;
  b.classList.toggle('next-action',target===k);
  b.setAttribute('aria-pressed',s.mode===k);
  b.innerHTML=pic+'<span>'+name+'</span>'+(!s.practice&&s.mode===k&&k!=='flag'?icon('check','trailing'):'');
 }
 control('flag').style.setProperty('--flag',flagColours[progress.colour]);
 control('flag').title='Flag a possible seat';
 $('#colours').innerHTML=s.practice?'':swatches();
 $('#picker').hidden=!flagOpen||s.mode!=='flag';
 $('#picker').innerHTML=s.practice?'':'<b>Flag colour</b>'+swatches()+button('close-picker',icon('x')+'<span class="sr">Close colours</span>','picker-dismiss');
 const u=control('undo');u.disabled=!canUndo(s);u.innerHTML=icon('undo')+'Undo'+(canUndo(s)?badge(1):'');
 u.title=s.practice?'Follow the highlighted step':!s.budget.undo?'Undo already used':u.disabled?'Available after a mistake':'Undo the last mistake and recover one heart';
 const h=control('hint');h.disabled=s.practice||!s.budget.hints||!!s.hint;
 h.innerHTML=icon('idea')+'Hint'+badge(s.budget.hints);h.title=s.practice?'Follow the highlighted step':'Highlight one correct seat';
 const a=control('superhero');a.disabled=!canHero(s);
 a.hidden=!s.drill&&s.level<HERO_START;
 a.classList.toggle('next-action',target==='superhero');
 if(s.drill){
  a.innerHTML=art('super')+'Superhero';
  a.title='Free practice rescue';
  a.setAttribute('aria-label','Superhero. Free practice rescue.');
  return;
 }
 a.innerHTML=a.hidden?'':art('super')+'Superhero'+badge(charges(s));
 a.title=s.heroUsed?'Used this attempt':!charges(s)?'Earn a charge every 10 new levels':'Reveal one correct seat';
 a.setAttribute('aria-label','Superhero. '+charges(s)+' saved. '+a.title);
}
function guidance(){
 const s=state,guide=s.guide;
 let title='',body='',actions='',pic='',steps='';
 message.classList.remove('compact');
 message.classList.toggle('note',!!s.hint||!!notice);
 if(s.hint){
  title=who.tip+' · '+s.budget.hints+' left';
  body=s.hint.text+instruction(' Double-tap the outline or use Place.');
  pic=art('clue');actions=button('dismiss','Got it');
 }else if(notice){
  title=notice.title;body=notice.body;pic=art(notice.pic||who.art);
  if(notice.kind==='mistake'&&canUndo(s))actions=button('undo','Undo · +1 heart');
  actions+=button('dismiss','Close','link');
 }else if(guide){
  title=s.drill?'Super Kopi practice':'Kopi’s tutorial';
  const dots=s.drill?[1,2]:lessons;
  body=instruction(lesson(s).text);
  steps='<span class="steps" aria-label="Step '+guide+' of '+dots.length+'">'+dots.map((_,i)=>'<i class="'+(i<guide?'done':'')+'"></i>').join('')+'</span>';
  actions=s.drill&&s.heroUsed?button('finish-drill','Finish practice'):button('skip','Skip tutorial','link');
  pic='<span class="round">'+icon('idea')+'</span>';
 }else{
  message.classList.add('compact');
  const text=s.mode==='flag'?'Tap a tile to add or remove a flag.':s.mode==='place'?'Tap a seat for '+who.name+'.':instruction('Tap or drag for ×. Double-tap to place.');
  message.innerHTML=icon('info')+'<p>'+text+'</p>';return;
 }
 message.innerHTML=pic+'<div class="copy"><h3>'+title+steps+'</h3><p>'+body+'</p></div><div class="actions">'+actions+'</div>';
}
function draw(){
 const s=state;
 $('#lives').innerHTML=Array.from({length:3},(_,i)=>icon('heart',i<s.lives?'':'lost')).join('');
 $('#lives').setAttribute('aria-label',s.lives+(s.lives===1?' life left':' lives left'));
 $('#seated').textContent=s.seats.size+' of '+s.n+' seated';
 $('#meter').innerHTML=Array.from({length:s.n},(_,i)=>'<i class="'+(i<s.seats.size?'full':'')+'"></i>').join('');
 const pose=s.drill?'super':s.hint?'clue':notice?.kind==='mistake'?'oops':s.won?'yay':who.art;
 const mascot=$('#mascot');mascot.src='./art/'+artPath(pose);mascot.alt=pose===who.art?who.name:'Kopi';
 drawCells();drawTools();guidance();
}
function mistakeText(i){
 const {seats,grid,n}=state;
 const at=label(i,n);
 for(const j of seats){
  const other=label(j,n);
  if(Math.abs(Math.floor(i/n)-Math.floor(j/n))===1&&Math.abs(i%n-j%n)===1)return at+' touches '+other+' diagonally.';
  if(Math.floor(i/n)===Math.floor(j/n))return at+' shares a row with '+other+'.';
  if(i%n===j%n)return at+' shares a column with '+other+'.';
  if(grid[i]===grid[j])return at+' shares a colour with '+other+'.';
 }
 return at+' leaves no way to complete this table.';
}
function play(i,prior=null){
 const s=state;
 const result=move(s,i);
 if(result==='none')return;
 notice=null;flagOpen=false;
 if(result==='mistake'){
  if(prior)s.error={i,mark:prior.mark,flag:prior.flag};
  s.hint=null;
  notice={kind:'mistake',pic:'oops',title:'Alamak! One heart lost',body:mistakeText(i)+' '+s.lives+(s.lives===1?' heart left.':' hearts left.')};
  live(notice.title+'. '+notice.body);
 }else{
  live(infoLabel(i)+'. '+(result==='seat'||result==='win'?who.name+' seated. '+s.seats.size+' of '+s.n:tiles[i].dataset.token==='Empty'?'Marked':'Updated'));
 }
 sound(result);
 if(s.practice&&s.won){finishTutorial(true);return}
 save();draw();
 if(s.practice)focusLesson();
 if(s.won)victory();
 else if(s.lives===0)outOfHearts();
}
function clearNote(){notice=null;state.hint=null}
function restore(){
 if(!undo(state))return;
 close();clearNote();sound('undo');draw();save();live('Undone. '+state.lives+(state.lives===1?' heart left.':' hearts left.'));
}
function meetHero(){
 show('meet-hero',heroBanner()+
  heading('Meet Super Kopi!','Kajang · Level 50')+
  '<p>Stuck on a seat? Super Kopi can find a correct spot and place a kuih for you.</p>'+
  '<p class="stamp">One charge unlocked · Free practice</p>'+
  stack(button('train-hero','Try a free rescue')+button('skip-drill','Go straight to Level 50','link')),false,'moment');
}
function heroBanner(){
 return '<div class="hero-sky">'+icon('spark')+art('super')+icon('spark')+'</div>';
}
function completeDrill(congrats){
 if(!(state?.drill||currentDialog==='meet-hero'))return;
 progress.heroTrained=true;
 persist();
 if(!congrats)return start(HERO_START,true);
 show('hero-learned','<div class="win-art">'+icon('spark')+art('yay','portrait')+art('super','portrait')+icon('spark')+'</div>'+
  heading('Congratulations!','Super Kopi practice complete')+
  '<p>Now it’s easier to find a seat for everyone! Let’s move on to Level 50.</p>'+
  '<p class="stamp">Free rescue complete · No charge used</p>'+
  stack(button('begin-fifty','Play Level 50')),false,'celebration learned');
}
function askHero(s){
 if(!canHero(s))return;
 if(s.drill){
  show('hero',art('super','portrait')+heading('Try a rescue?','Free practice')+
   '<p>Super Kopi will fill one correct seat on this practice table. You’ll keep your charge for Level 50.</p>'+
   stack(button('rescue','Deploy for free')+button('close','Back to practice','link')),true,'learned');
  return;
 }
 const count=charges(s);
 const next=HERO_START+10*s.p.heroEarned;
 const refill=next<=LIMIT?'Next charge at '+worlds[Math.floor((next-1)/100)].city+' Level '+((next-1)%100+1)+'.':'You’ve earned all the charges on this journey.';
 show('hero',art('super','portrait')+heading('Deploy Super Kopi?',count+(count===1?' charge saved':' charges saved'))+
  '<p>Spend one charge to fill a correct seat. You can call Super Kopi <b>once per attempt</b>, even with extra charges saved.</p>'+
  '<p class="stamp">'+refill+'</p>'+
  stack(button('rescue','Deploy · 1 charge')+button('close','Save for later','alt')),true,'learned');
}
function rescue(){
 if(currentDialog!=='hero'||!canHero(state))return;
 close();const i=superhero(state);if(i===false)return;
 if(state.drill){draw();sound('hero');focusLesson();return}
 notice={pic:'super',target:i,title:'Super Kopi to the rescue!',body:who.name+' is seated at '+label(i,state.n)+'. '+charges(state)+(charges(state)===1?' charge left.':' charges left.')};
 save();draw();sound(state.won?'win':'hero');live(notice.body);if(state.won)victory();
}

// The native modal keeps focus inside a menu until the player returns to the board.
// A winning pointerup can open a dialog under the finger before the browser
// sends its click. Only accept a new press on the same result button, after
// the board's double-tap interval. No delay for keyboard or assistive clicks.
const RESULT_SETTLE_MS=350;
const onResult=()=>currentDialog==='victory'||currentDialog==='unlock';
let resultReadyAt=0,resultPress=null;
document.addEventListener('pointerdown',e=>{
 resultPress=null;
 if(onResult()&&e.button===0&&e.isPrimary!==false&&performance.now()>=resultReadyAt){
  resultPress=e.target.closest('button');
 }
},true);
document.addEventListener('pointercancel',()=>{resultPress=null},true);
function allowResultClick(e,b){
 const pressed=resultPress;
 resultPress=null;
 if(!e.detail&&!e.pointerType)return true;
 if(!window.PointerEvent)return performance.now()>=resultReadyAt;
 return pressed===b;
}
function close(){
 resultPress=null;currentDialog='';if(modal.open)modal.close();modal.replaceChildren();
}
function show(name,content,dismiss=true,extra=''){
 currentDialog=name;modal.className=extra;
 resultPress=null;
 modal.innerHTML=(dismiss?button('close',icon('x')+'<span class="sr">Close</span>','close'):'')+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 if(onResult())resultReadyAt=performance.now()+RESULT_SETTLE_MS;
 const focus=modal.querySelector('[data-main]')||modal.querySelector('.primary')||modal.querySelector('h2');
 if(focus){if(focus.tagName==='H2')focus.tabIndex=-1;focus.focus({preventScroll:true})}
}
function heading(title,kicker=''){
 return (kicker?'<span class="eyebrow">'+kicker+'</span>':'')+'<h2 id="modal-title">'+title+'</h2>';
}
const stack=html=>'<div class="stack">'+html+'</div>';
function opening(){
 show('opening',art('journey','journey-art')+
  '<div class="story-copy">'+heading('Kopi’s morning journey','Geng Kuih')+
  intro.map(line=>'<p>'+line+'</p>').join('')+
  '<div class="tutorial-choice">'+button('begin-tutorial',icon('play')+(progress.practiceSave?' Continue tutorial':' Start tutorial'))+
  button('skip','Skip tutorial','link')+'</div></div>',true,'storybook opening');
}
// Both finishing and skipping the first lesson lead to Lulu's introduction.
const canReplayTutorial=()=>progress.journey==='meet'||progress.started;
function launch(){
 if(progress.started)return start(progress.current,true);
 if(progress.journey==='tutorial')return start(0,true);
 if(progress.journey==='meet')return meetLulu();
 opening();
}
function finishTutorial(completed=false){
 if(!state?.practice&&currentDialog!=='opening')return;
 if(state?.drill)return completeDrill(false);
 if(state?.standalone)return home();
 progress.journey='meet';progress.practiceSave=null;progress.collection=[bahulu.id];
 home('',false);save();
 if(!completed)return meetLulu();
 show('learned','<div class="win-art">'+icon('spark')+art('yay','portrait')+icon('spark')+'</div>'+
  heading('Congratulations!','Tutorial complete')+
  '<p>You found all four seats! Next stop, '+worlds[0].city+'. '+worlds[0].name+' is waiting for breakfast.</p>'+
  stack(button('meet-lulu','Meet '+worlds[0].name)),false,'celebration learned');
}
function meetLulu(context='first'){
 const w=worlds[0],fromBook=context==='book';
 const cta=fromBook?button('levels-back','Back to levels'):
  button('start-lulu',icon('play')+(progress.saved?.level===1?'Continue Level 1':'Start Level 1'));
 show(context==='book'?'book':'meet',
  '<div class="postcard"><span>'+icon('book')+' Kuih Collection · '+bahulu.number+'</span>'+art(w.art,'friend')+'</div>'+
  '<div class="story-copy">'+heading('Meet '+w.name,'World 1 · '+w.city+' · '+w.place)+
  '<p class="kuih-fact"><b>'+bahulu.food+'</b> '+bahulu.description+'</p>'+
  '<p>'+bahulu.story(w)+'</p><p class="quote">“'+bahulu.quote+'”</p>'+cta+'</div>',
  true,'storybook meet');
}
function outOfHearts(){
 show('lost',art('oops','portrait')+heading('Out of hearts',state.practice?'Kopi’s tutorial':'Level '+levelNum())+
 '<p>'+(canUndo(state)?'Use Undo to recover one heart, or start this puzzle again.':'Try again with three hearts, three hints and a fresh Undo.')+'</p>'+
 stack((canUndo(state)?button('undo','Undo · +1 heart'):'')+button('retry','Try again',canUndo(state)?'alt':'primary')+(state.practice?button('skip','Skip tutorial','link'):'')+button('home','Main menu','link')),false);
}
function victory(){
 const s=state,crossed=levelNum()===100;
 if(s.level===LIMIT)return finale();
 if(s.level===WORLDS_UNLOCK&&s.firstClear){
  show('victory',art('journey','travel-art')+heading('Worlds unlocked!','Kajang · Level 25 complete')+
   '<p>We’re heading further afield! Finish Kajang to visit Ipoh, our next breakfast stop.</p>'+
   '<p>Choose <b>Worlds</b> on the main menu to revisit earlier levels whenever you like.</p>'+
   stack(button('next','Play Level 26')+button('see-worlds',icon('map')+' Explore Worlds','alt')+button('home','Main menu','link')),false,'moment');
  return;
 }
 const next=crossed?'Meet '+worlds[s.world+1].name:'Play Level '+(levelNum()+1);
 const caption=crossed?'Congratulations! You’ve cleared all 100 levels in '+who.city+'. Next stop, '+worlds[s.world+1].city+'!':'Every seat is filled.';
 show('victory','<div class="win-art">'+icon('spark')+art('yay','portrait')+art(who.art,'portrait')+icon('spark')+'</div>'+
 heading('Kopi’s on me, boss!',who.city+' · Level '+levelNum()+' complete')+
 '<p>'+caption+'</p>'+stack(button(crossed?'unlock':'next',next)+button('replay','Play again','link')+button('home','Main menu','link')),false,'celebration');
}
function unlock(){
 const w=worlds[state.world+1];
 show('unlock','<div class="destination" style="--photo:url(./art/world-'+(state.world+1)+'.webp)">'+art(w.art)+'</div>'+
  heading('Welcome to '+w.city+'!','World '+(state.world+2)+' unlocked')+
  '<p>Congratulations on finishing '+who.city+'! '+w.name+' is waiting at '+w.place+'.</p>'+
  stack(button('next','Play '+w.city+' Level 1')+button('home','Main menu','link')),false,'arrival');
}
function finale(){
 const crew=[worlds[0].art,worlds[1].art,'yay',worlds[2].art,worlds[3].art];
 show('victory','<div class="group-photo" role="img" aria-label="Kopi celebrates with '+worlds.map(w=>w.name).join(', ')+'">'+crew.map(k=>art(k)).join('')+'</div>'+
  heading('Congratulations!','All four worlds complete · 400 / 400')+
  '<p>From Kajang to Penang, you found a seat for everyone. You’ve reached the last level, but our journey is just beginning.</p>'+
  '<p class="tagline">Ready for our next adventure?</p>'+
  stack(button('see-worlds',icon('map')+' Revisit Worlds')+button('home','Main menu','alt')+button('replay','Play again','link')),false,'moment finale');
}
function pause(){
 if(state.drill){
  show('pause',heading('Practice paused','Super Kopi')+stack(button('resume','Resume')+
   button('retry','Restart practice','alt')+button('skip','Skip to Level 50','link')),true);
  return;
 }
 if(state.won)return victory();if(!state.lives)return outOfHearts();
 show('pause',heading('Game paused',state.practice?'Kopi’s tutorial':who.city+' · Level '+levelNum())+'<p class="tagline">Susun Kuih, Jangan Kacau!</p>'+
 stack(button('resume','Resume')+button('options',icon('sliders')+' Options','alt')+button('guide',icon('book')+' How to play','alt')+
  button('restart',state.practice?'Restart tutorial':'Restart level','alt')+button('home',state.standalone?'Exit tutorial':'Main menu','link'))+
 '<p class="small">'+(state.standalone?'Exit to the main menu without changing your game.':storageOK?'Progress saves in this browser.':'Browser storage unavailable. Progress lasts for this tab.')+'</p>');
}
function canBrowseWorlds(){return !state&&worldsUnlocked(progress)}
function showWorlds(){
 if(!canBrowseWorlds())return;
 let html=heading('Choose a world','Geng Kuih')+'<div class="world-grid">';
 worlds.forEach((w,i)=>{
  const count=Math.min(100,Math.max(0,progress.cleared-i*100)),locked=progress.cleared<i*100;
  html+='<button class="destination-card" data-world="'+i+'" '+(locked?'disabled':'')+'>'+
   '<div class="photo" style="--photo:url(./art/world-'+i+'.webp)"><span>World '+(i+1)+'</span>'+art(w.art)+'</div>'+
   '<div class="place"><strong>'+w.city+'</strong><span>'+w.name+'</span></div>'+
   '<div class="stats">'+(locked?icon('lock')+' Finish '+worlds[i-1].city:count+' / 100 cleared')+'</div></button>';
 });
 show('worlds',html+'</div><div class="map-footer"><span>'+progress.cleared+' of 400 levels cleared</span>'+
  button('future',icon('spark')+' Coming soon','alt')+'</div>',true,'mapbox');
}
function showFuture(){
 show('future',art('journey','travel-art')+heading('Where to next?','More worlds coming soon')+
  '<p>Kopi’s packing his map for another breakfast trip. Join the gang to discover the best kuih soon!</p>'+
  stack(button('worlds',icon('map')+' Back to Worlds')),true,'moment');
}
function showLevels(index,page){
 if(!canBrowseWorlds()||!Number.isInteger(index)||index<0||index>=worlds.length||index*100>progress.cleared)return;
 const cleared=Math.min(100,progress.cleared-index*100);
 worldPage={index,page:page??Math.min(3,Math.floor(cleared/25))};
 const w=worlds[index],offset=worldPage.page*25;
 let html=heading(w.city,'World '+(index+1)+' · '+cleared+' of 100 cleared')+
 '<div class="tabs">';
 for(let i=0;i<4;i++)html+='<button data-page="'+i+'" aria-pressed="'+(i===worldPage.page)+'">'+(i*25+1)+'–'+(i*25+25)+'</button>';
 html+='</div><div class="level-grid">';
 for(let i=1;i<=25;i++){
  const j=i+offset,num=index*100+j,locked=j>cleared+1;
  html+='<button data-level="'+num+'" class="'+(j<=cleared?'cleared':locked?'locked':'next')+'" aria-label="Level '+j+(locked?' locked':j<=cleared?' completed':' available')+'" '+(locked?'disabled':'')+'>'+j+(locked?icon('lock'):j<=cleared?icon('check'):'')+'</button>';
 }
 const story=index===0&&progress.collection.includes(bahulu.id)?
  button('read-story',art(w.art)+w.name+'’s story','link story-link'):'';
 show('levels',html+'</div><div class="level-links">'+button('worlds',icon('map')+' All worlds','link')+story+'</div>',true,'levelbox');
}
function enterChosen(level){
 if(!canBrowseWorlds())return;
 if(level===1)return meetLulu();
 start(level,progress.current===level);
}
function confirmStart(level){
 if(!canBrowseWorlds()||!Number.isInteger(level)||level<1||level>Math.min(progress.cleared+1,LIMIT))return;
 const d=progress.saved;
 if(!d||level===progress.current||!(d.seats?.length||d.marks?.length||d.flags?.length||d.error||d.budget?.hints<3||!d.budget?.undo))return enterChosen(level);
 show('confirm',heading('Change level?')+'<p>Your current board will clear. Completed levels and rewards stay saved.</p>'+stack('<button class="primary" data-go="'+level+'">Continue</button>'+button('levels-back','Cancel','link')));
}
function returnFromDialog(){
 if(currentDialog==='victory')return;
 if(currentDialog==='learned')return meetLulu();
 if(currentDialog==='meet-hero'||currentDialog==='hero-learned')return;
 if(currentDialog==='future')return showWorlds();
 if(currentDialog==='hero'){close();if(state.drill)focusLesson();else control('superhero').focus({preventScroll:true});return}
 if(currentDialog==='book'||currentDialog==='confirm'){showLevels(worldPage.index,worldPage.page);return}
 if(currentDialog==='warning'){options('erase');return}
 if(currentDialog==='guide'){endGuide();return}
 if(!state){close();return}
 if(currentDialog==='options'||currentDialog==='restart'){pause();return}
 if(state.won)victory();else if(!state.lives)outOfHearts();else {close();if(state.drill)focusLesson()}
}
function selectMode(mode){
 if(state.won||!state.lives||(state.practice&&lesson(state)?.action!==mode))return;
 if(notice)notice=null;
 state.mode=mode;flagOpen=!state.practice&&mode==='flag'&&!flagOpen;
 draw();save();if(state.practice)focusLesson();else live(mode+' selected');
}
function chooseColour(index){
 if(state.practice)return;
 progress.colour=index;state.mode='flag';flagOpen=false;notice=null;draw();save();live(flagNames[index]+' flag selected');
}
function act(a){
 const s=state;
 switch(a){
 case 'exclude':case 'flag':case 'place':selectMode(a);break;
 case 'close-picker':flagOpen=false;drawTools();break;
 case 'launch':launch();break;
 case 'replay-tutorial':if(!s&&canReplayTutorial())openBoard(standalonePractice(progress));break;
 case 'begin-tutorial':start(0,true);break;
 case 'meet-lulu':if(currentDialog==='learned')meetLulu();break;
 case 'start-lulu':start(1,progress.saved?.level===1);break;
 case 'read-story':meetLulu('book');break;
 case 'levels-back':showLevels(worldPage.index,worldPage.page);break;
 case 'home':save();home();break;
 case 'about':if(!s)about();break;
 case 'options':options();break;
 case 'back-options':if(s)pause();else close();break;
 case 'erase':warnErase();break;
 case 'erase-confirm':if(currentDialog==='warning')clearSave();return;
 case 'keep':options('erase');break;
 case 'guide':if(s)guide(0);break;
 case 'guide-rules':guide(page,true);break;
 case 'guide-steps':guide(page);break;
 case 'prev-page':guide(Math.max(0,page-1));break;
 case 'next-page':guide(Math.min(page+1,pages.length-1));break;
 case 'end-guide':endGuide();break;
 case 'music-setting':
  progress.music=!progress.music;syncMusic();persist();options(a);return;
 case 'sound-setting':
  progress.sound=!progress.sound;persist();options(a);break;
 case 'pattern':progress.pattern=!progress.pattern;if(s)drawCells();persist();options(a);break;
 case 'skip':finishTutorial();break;
 case 'dismiss':clearNote();draw();save();break;
 case 'undo':restore();return;
 case 'hint':if(hint(s)){
  notice=null;flagOpen=false;save();draw();live(s.hint.text);sound('hint');
 }return;
 case 'superhero':askHero(s);break;
 case 'train-hero':if(currentDialog==='meet-hero')openBoard(heroPractice(progress));break;
 case 'skip-drill':if(currentDialog==='meet-hero')completeDrill(false);break;
 case 'finish-drill':if(s.drill&&s.heroUsed)completeDrill(true);break;
 case 'begin-fifty':if(currentDialog==='hero-learned')start(HERO_START,true);break;
 case 'rescue':rescue();return;
 case 'pause':pause();break;
 case 'close':case 'resume':returnFromDialog();break;
 case 'worlds':showWorlds();break;
 case 'future':if(canBrowseWorlds())showFuture();break;
 case 'see-worlds':if(s?.won&&worldsUnlocked(progress)){save();home('',false);showWorlds()}break;
 case 'restart':show('restart',heading('Start over?')+'<p>Clear the board and start with three hearts, three hints and one Undo.'+(s.practice?'':' Spent Superhero charges stay spent.')+'</p>'+stack(button('retry',s.practice?'Restart tutorial':'Restart level')+button('pause','Cancel','link')));break;
 case 'replay':if(s.level===1){home('',false);meetLulu()}else start(s.level);break;
 case 'retry':if(s.drill)openBoard(heroPractice(progress));else if(s.standalone)openBoard(standalonePractice(progress));else start(s.level);break;
 case 'unlock':unlock();break;
 case 'next':start(s.level+1);break;
 }
 sound('tap');
}
function tapTile(i){
 if(!state||modal.open||(state.practice&&lesson(state)?.tile!==i))return;
 focusBoard(i,false);play(i);
}
const resetGestures=bindGestures(board,{
 current:()=>state&&!state.won&&state.lives&&!modal.open?state:null,
 tap:tapTile,
 place(i,prior){
  if(state.practice&&lesson(state)?.double!==i)return;
  state.mode='place';
  focusBoard(i,false);play(i,prior);
 },
 paint(path,erase){
  const changed=path.filter(i=>strokeMark(state,i,erase));
  if(changed.length){
   if(state.practice)drawCells();
   else for(const i of changed)drawCell(tiles[i],i);
  }
  return changed.length;
 },
 finish(erase,count){
  notice=null;flagOpen=false;
  draw();save();sound('mark');
  if(state.practice)focusLesson();
  else live(count+(count===1?' tile':' tiles')+(erase?' cleared.':' marked.'));
 }
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 if(onResult()&&!allowResultClick(e,b))return;
 resetGestures();
 const d=b.dataset;
 if(!interacted){
  interacted=true;
  if(!['music-setting','erase-confirm'].includes(d.act))syncMusic();
 }
 if(d.i!==undefined)return tapTile(+d.i);
 if(d.colour!==undefined){if(!state.practice){chooseColour(+d.colour);sound('flag')}return}
 if(d.world!==undefined){showLevels(+d.world);return}
 if(d.page!==undefined){if(worldPage)showLevels(worldPage.index,+d.page);return}
 if(d.level!==undefined){confirmStart(+d.level);return}
 if(d.go!==undefined){enterChosen(+d.go);return}
 if(d.act)act(d.act);
});
modal.addEventListener('cancel',e=>{e.preventDefault();returnFromDialog()});
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)returnFromDialog();
});
function focusBoard(i,focus=true){
 tiles[hoverCell].tabIndex=-1;hoverCell=i;tiles[i].tabIndex=0;if(focus)tiles[i].focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 resetGestures();
 if(onResult()&&e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return}
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(currentDialog==='guide'&&!showingRules&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();act(e.key==='ArrowLeft'?'prev-page':'next-page');return;
 }
 if(!state||modal.open)return;
 const k=e.key.toLowerCase(),n=state.n,i=hoverCell;
 if(k==='escape'){act('pause');return}
 if(['x','f','p'].includes(k)){
  e.preventDefault();
  const action={x:'exclude',f:'flag',p:'place'}[k];
  if(!control(action).disabled){act(action);if(!state.practice)focusBoard(i)}
  return;
 }
 if(state.practice)return;
 if(['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
  e.preventDefault();
  const delta={arrowleft:i%n?-1:0,arrowright:i%n===n-1?0:1,arrowup:i<n?0:-n,arrowdown:i>=n*(n-1)?0:n}[k];
  focusBoard(i+delta);
 }
});
const track=$('#ambience');
track.volume=.32;
let interacted=false;
function syncMusic(){
 if(!progress.music||document.hidden||!interacted){track.pause();return}
 if(track.paused)track.play().catch(err=>{
  if(err.name!=='AbortError'&&progress.music&&!document.hidden){
   live('Music couldn’t start. Try turning music on again in Options.');
   interacted=false;
  }
 });
}
document.addEventListener('visibilitychange',syncMusic);
function home(announcement='',focus=true){
 close();state=null;notice=null;who=null;flagOpen=false;tiles=[];board.replaceChildren();message.replaceChildren();
 document.body.classList.add('at-home');document.body.classList.remove('practice');
 const id=progress.current-1,place=worlds[Math.floor(id/100)].city;
 $('#game-version').textContent='v'+GAME_VERSION;
 control('replay-tutorial').hidden=!canReplayTutorial();
 const worldsButton=control('worlds');
 worldsButton.disabled=!worldsUnlocked(progress);
 worldsButton.innerHTML=worldsButton.disabled?
  icon('lock')+'<span>Worlds<small>Win Level '+WORLDS_UNLOCK+' to unlock</small></span>':
  icon('map')+'<span>Worlds</span>';
 const fresh=progress.journey==='intro';
 $('#launch b').textContent=fresh?'Play':'Continue';
 $('#launch small').hidden=fresh;
 $('#launch small').textContent=progress.journey==='tutorial'?'Kopi’s tutorial':progress.journey==='meet'?
  'Meet '+worlds[0].name:place+' · Level '+(1+id%100);
 $('#home-status').textContent=announcement||(!storageOK?'Saving is unavailable. Progress lasts for this tab.':'');
 if(focus)control('launch').focus({preventScroll:true});
 syncMusic();
}
function about(){
 show('about','<div class="pair">'+art('kopi')+art('lulu')+'</div>'+
  heading('About Geng Kuih','Malaysian Food Adventure · v'+GAME_VERSION)+
  '<p>Join Kopi on a breakfast trip through Malaysia. Find a seat for every kuih across four neighbourhoods and 400 puzzles.</p>'+
  '<div class="copy"><h3>Credits</h3>'+
  '<p><b class="byline">Created with ChatGPT by OpenAI.</b> ChatGPT generated the code, illustrations, story text, music and sound effects. The creator shaped the concept, directed the work and playtested the game.</p>'+
  '<p>Typefaces by the Fraunces, DM Sans and Caveat project authors, under the SIL Open Font License.</p></div>'+
  '<div class="copy"><h3>Disclaimer</h3>'+
  '<p>This independent game is not affiliated with or endorsed by OpenAI. The characters and stories are fictional, inspired by Malaysian food and places.</p>'+
  '<p>Progress is saved in this browser when available. Clearing site data can erase it.</p></div>'+
  stack(button('close','Back to menu')),true,'about');
}
function options(focus){
 const setting=(act,name,pic,on)=>'<button class="setting" role="switch" aria-checked="'+on+'" data-act="'+act+'">'+icon(pic)+name+'<b aria-hidden="true">'+(on?'On':'Off')+'</b></button>';
 show('options',heading('Options','Geng Kuih')+
  '<div class="options">'+setting('music-setting','Ambient music','music',progress.music)+setting('sound-setting','Sound effects',progress.sound?'sound':'mute',progress.sound)+setting('pattern','Tile patterns','tile',progress.pattern)+'</div>'+
  '<p class="small">'+(storageOK?'Saved in this browser · '+progress.cleared+' / '+LIMIT+' levels cleared':'Saving is unavailable. Progress lasts for this tab.')+'</p>'+
  stack(button('erase',icon('trash')+' Clear save data','link erase')+button('back-options',state?'Back to pause':'Back to menu')),true,'settings');
 if(focus)modal.querySelector('[data-act="'+focus+'"]').focus({preventScroll:true});
}
function warnErase(failed=false){
 show('warning',icon('alert')+heading('Clear all save data?')+
  '<p>This permanently deletes all Geng Kuih data in this browser, including the current board, completed levels, unlocked characters, Superhero charges and settings.</p>'+
  '<p><b>You’ll start again from zero with Kopi’s story, the tutorial and World 1, Level 1. This cannot be undone.</b></p>'+
  (failed?'<p role="alert">Your browser blocked the deletion. Your progress has been kept.</p>':'')+
  stack('<button class="alt" data-act="keep" data-main>Cancel</button>'+button('erase-confirm','Clear all save data','primary danger')),true,'warning');
}
function resetToMenu(){
 state=null;resetGestures();
 progress=readProgress(null,newSeed());
 interacted=false;
 home('Save cleared. Play starts with Kopi’s story.');
}
function clearSave(){
 try{localStorage.removeItem(key);storageOK=true}
 catch{if(raw!==null){warnErase(true);return}}
 raw=null;resetToMenu();
}
// A reset in another tab must not be reversed by an older game still open here.
window.addEventListener('storage',e=>{
 if(e.key===key&&e.newValue===null){raw=null;resetToMenu()}
});
const pages=[
 ['start','Find the first seat','Place one Kopi in each colour, row and column. No two can touch, even diagonally. Yellow has only one tile. <b>Double-click or double-tap</b> it to seat Kopi. You can also choose <b>Place</b> and tap once.'],
 ['exclude','Rule out neighbours','After placing Kopi, <b>Exclude</b> turns on. Drag down the three tiles beside Kopi to mark ×. Start on an × to erase a line. A single tap toggles one mark. Dragging leaves flags and characters alone.'],
 ['flag','Flag a possibility','Only the bottom tile in the third column is still free. Choose <b>Flag</b>, pick a colour and tap the tile. Flags are notes. Tap with the same colour to remove one.'],
 ['wrong','Recover a heart','In a normal level, a red alert marks a mistake. Here the seat touches Kopi diagonally. Each wrong placement costs one of your three hearts. <b>Undo</b> restores the last lost heart once per attempt.'],
 ['hint','Ask Kopi for a hint','<b>Hint</b> outlines a correct seat without filling it. Here it confirms the blue flag. Select <b>Place</b> and tap that tile. Every retry or restart restores all three hints and Undo.'],
 ['finish','Finish the table','After seating Kopi on blue and pink, one spot is left. Look for the empty row and column. They meet on the <b>second tile in the top row</b>. Place Kopi there to finish the tutorial.']
];
let page=0,showingRules=false;
function guide(index,rules=false){
 page=index;showingRules=rules;
 const [file,title,copy]=pages[page],last=page===pages.length-1;
 const back=button(page?'prev-page':'end-guide',page?'Back':'Close','alt');
 const next=button(last?'end-guide':'next-page',last?'Done':'Next');
 const tabs='<div class="tabs" role="group" aria-label="Help topics">'+
  '<button data-act="guide-steps" aria-pressed="'+!rules+'">Walkthrough</button>'+
  '<button data-act="guide-rules" aria-pressed="'+rules+'">Rules &amp; shortcuts</button></div>';
 const content=rules?
  '<div class="rules">'+
   '<p><b>Find every seat.</b> Place one character per colour, row and column. No two may touch, even diagonally. Each puzzle has one solution.</p>'+
   '<p><b>Exclude.</b> Tap to toggle ×. Hold and drag from an empty tile to mark a line, or start on × to erase. Dragging skips flags and characters.</p>'+
   '<p><b>Flag</b> marks a possible seat. Choose a colour, then tap the same flag again to remove it.</p>'+
   '<p><b>Double-click or double-tap</b> a tile to seat a character, even on an × or a flag. You can also select <b>Place</b> and tap once. A mistake costs one heart. <b>Undo</b> restores the last lost heart once per attempt.</p>'+
   '<p><b>Hint</b> highlights a correct seat. Restarts and retries give you three hints, three hearts and one Undo.</p>'+
   '<p><b>Superhero</b> arrives with one charge at Kajang Level 50. The guided rescue is free. Confirm a real rescue or save it for later. Get another charge every ten new levels from Level 60. Charges stack across worlds. Use one per attempt to fill a seat. Restarting won’t refund a charge.</p>'+
   '<h3>Keyboard shortcuts</h3><p><kbd>← ↑ ↓ →</kbd> Move &nbsp; <kbd>Space</kbd> Select &nbsp; <kbd>Esc</kbd> Pause</p>'+
   '<p><kbd>X</kbd> Exclude &nbsp; <kbd>F</kbd> Flag &nbsp; <kbd>P</kbd> Place</p>'+
  '</div>'+button('end-guide','Done'):
  '<div class="guide-demo"><div class="example"><img src="./guide/guide-'+file+'.jpg" alt="Practice example. '+title+'." width="758" height="504"></div>'+
   '<div class="guide-text"><span class="eyebrow">Step '+(page+1)+' of '+pages.length+'</span><h3>'+title+'</h3><p>'+copy+'</p></div></div>'+
  '<div class="pager">'+back+next+'</div>';
 show('guide',heading('How to play')+tabs+content,true,'manual');
 live(rules?'Rules and keyboard shortcuts':title+'. '+copy.replace(/<[^>]*>/g,''));
}
function endGuide(){pause()}

home('',false);

