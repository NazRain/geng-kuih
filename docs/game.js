import {clipFor,createVictoryMotion} from './victory-motion.js';
import {bindGestures} from './gestures.js';
import {tipPage,shareGame,feedbackURL} from './support.js';
import {BackupError,makeBackup,readBackup,makeBackupCode,readBackupCode} from './backup.js';
import {intro,bahulu,cards} from './story.js';
import {WORLDS_UNLOCK,worldsUnlocked,standalonePractice,heroPractice,HERO_START,lesson,lessons,LIMIT,worlds,practice,companion,label,colours,palette,flagNames,flagColours,readProgress,attempt,resume,checkpoint,move,strokeMark,charges,canUndo,canHero,undo,hint,superhero} from './engine.js';

// Public release label. This is independent of the local save format.
const GAME_VERSION='2.2.0';

const $=sel=>document.querySelector(sel),$$=sel=>[...document.querySelectorAll(sel)];
const icon=(name,cls='')=>'<svg class="'+cls+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const artPath=key=>key.includes('.')?key:key+'.webp';
const art=(key,cls='',motion='')=>'<img class="'+cls+'" draggable="false" src="./art/'+artPath(key)+'" alt=""'+
 (motion?' data-motion="'+motion+'"':'')+'>';
const celebrant=(friend,cls='')=>friend?art(friend.art,cls,clipFor(friend)):art('yay',cls,'kopi-victory');
const control=name=>$('[data-act="'+name+'"]');
const board=$('#board'),modal=$('#modal'),message=$('#message');
const key='geng-kuih:progress:v1';
const newsKey=key+':news';
function markNewsSeen(){
 try{localStorage.setItem(newsKey,GAME_VERSION)}catch{}
}
let raw=null,storageOK=true,pendingRestore=null;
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
  localStorage.setItem(key,data);
  if(raw===null)markNewsSeen();
  raw=data;storageOK=true;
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
  {pic:'super',title:'Super Kopi is back!',body:'You earned another Super Kopi charge. You now have '+charges(state)+(charges(state)===1?' charge.':' charges.')};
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
  const path=!!s.hint?.path.includes(i)&&!s.marks.has(i)&&!s.flags.has(i)&&!s.seats.has(i);
  el.classList.toggle('hint-path',path);
  if(s.seats.has(i)){
   const rescued=i===s.heroSeat;
   img=art(rescued?'super':who.art);tag=(rescued?'Super Kopi':who.name)+' seated';
  }
  else if(notice?.kind==='mistake'&&s.error?.i===i){img=icon('alert','alert');tag='Wrong seat'}
  else if(s.marks.has(i)){img=icon('x','xmark');tag='Excluded'}
  else if(s.flags.has(i)){el.style.setProperty('--flag',flagColours[s.flags.get(i)]);img=icon('flag');tag=flagNames[s.flags.get(i)]+' flag'}
  const clue=s.hint?.i===i||notice?.target===i||s.revealed===i;
  el.classList.toggle('focused',i===focus);el.classList.toggle('clue',clue);
  el.classList.toggle('filled',s.seats.has(i));
  if(s.seats.has(i))el.setAttribute('aria-disabled','true');else el.removeAttribute('aria-disabled');
  if(clue)img+=icon('spark','clue-star');
  el.setAttribute('aria-label',infoLabel(i)+'. '+tag+(path?'. Hint, mark an X':'')+(clue?(s.hint?'. Hint':'. Revealed'):i===step?.double?instruction('. Double-tap or select Place'):i===focus?'. Tutorial target':''));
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
 h.innerHTML=icon('idea')+'Hint'+badge(s.budget.hints);h.title=s.practice?'Follow the highlighted step':'Show a correct seat and where to mark ×';
 const a=control('superhero');a.disabled=!canHero(s);
 a.hidden=!s.drill&&s.level<HERO_START;
 a.classList.toggle('next-action',target==='superhero');
 if(s.drill){
  a.innerHTML=art('super')+'Super Kopi';
  a.title='Free practice rescue';
  a.setAttribute('aria-label','Super Kopi. Free practice rescue.');
  return;
 }
 a.innerHTML=a.hidden?'':art('super')+'Super Kopi'+badge(charges(s));
 a.title=s.heroUsed?'Used this attempt':!charges(s)?'Earn a charge every 10 new levels':'Super Kopi takes a correct seat';
 a.setAttribute('aria-label','Super Kopi. '+charges(s)+' saved. '+a.title);
}
function guidance(){
 const s=state,guide=s.guide;
 let title='',body='',actions='',pic='',steps='';
 message.classList.remove('compact');
 message.classList.toggle('note',!!s.hint||!!notice);
 if(s.hint){
  title=who.tip+' · '+s.budget.hints+' left';
  const pick=label(s.hint.i,s.n);
  const path=s.hint.path;
  const left=path.filter(i=>!s.marks.has(i));
  const flagged=left.some(i=>s.flags.has(i));
  if(path.length&&left.length===0)body='Now seat '+who.name+' at '+pick+'. '+instruction('Double-tap or use Place.');
  else if(flagged)body=pick+' fits. A flag is only a note. Select Exclude and tap the flagged path tile to mark ×, then finish the remaining dashed tiles.';
  else if(left.length!==path.length)body=pick+' fits. Mark × on the remaining dashed tiles.';
  else body=s.hint.text+(path.length?'':instruction(' Double-tap the outline or use Place.'));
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
 if(!currentDialog)victoryMotion.stop();
 const mascot=$('#mascot');mascot.src='./art/'+artPath(pose);mascot.alt=pose===who.art?who.name:'Kopi';
 drawCells();drawTools();guidance();syncPortrait();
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
  '<p>Stuck on a seat? Super Kopi can take a correct seat and stay there until this attempt ends.</p>'+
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
 show('hero-learned','<div class="win-art">'+icon('spark')+art('super','portrait rescue-portrait')+icon('spark')+'</div>'+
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
  '<p>Spend one charge. Super Kopi takes a correct seat automatically and stays there for this attempt. You can call Super Kopi <b>once per attempt</b>, even with extra charges saved.</p>'+
  '<p class="stamp">'+refill+'</p>'+
  stack(button('rescue','Deploy · 1 charge')+button('close','Save for later','alt')),true,'learned');
}
function rescue(){
 if(currentDialog!=='hero'||!canHero(state))return;
 close();const i=superhero(state);if(i===false)return;
 if(state.drill){draw();sound('hero');focusLesson();return}
 notice={pic:'super',target:i,title:'Super Kopi to the rescue!',body:'Super Kopi is seated at '+label(i,state.n)+'. '+charges(state)+(charges(state)===1?' charge left.':' charges left.')};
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
const victoryMotion=createVictoryMotion();
// An animation may replace only a portrait, never a live button or modal.
function syncPortrait(){
 if(document.hidden)return victoryMotion.stop();
 const play=(selector,clip)=>{
  const img=modal.querySelector(selector);
  if(img&&clip)return victoryMotion.play(img,clip);
  victoryMotion.stop();
 };
 if(currentDialog==='victory'){
  const portraits=modal.querySelectorAll('img[data-motion]');
  return victoryMotion.playGroup(Array.from(portraits,portrait=>({portrait,id:portrait.dataset.motion})));
 }
 if(currentDialog==='learned')return play('.portrait','kopi-wave');
 if(currentDialog==='about')return play('.pair img','kopi-wave');
 if(currentDialog==='hero')return play('.portrait','super-kopi');
 if(currentDialog==='meet-hero')return play('.hero-sky img','super-kopi');
 if(currentDialog==='hero-learned')return play('.rescue-portrait','super-cheer');
 if(['meet','book','unlock'].includes(currentDialog)){
  const w=worlds[Math.floor((arrivingAt-1)/100)];
  return play('.friend',w&&clipFor(w));
 }
 if(!currentDialog&&state&&!state.won&&(state.hint||notice?.pic==='super'||state.drill)){
  const image=$('#message > img');
  const portrait=image?.isConnected&&image.clientWidth?image:$('#mascot');
  if(portrait?.isConnected&&portrait.clientWidth)return victoryMotion.play(portrait,state.hint?'kopi-hint':'super-kopi');
 }
 victoryMotion.stop();
}
function close(){
 victoryMotion.stop();
 pendingRestore=null;
 resultPress=null;currentDialog='';if(modal.open)modal.close();modal.replaceChildren();
}
function show(name,content,dismiss=true,extra=''){
 victoryMotion.stop();
 pendingRestore=null;
 currentDialog=name;modal.className=extra;
 resultPress=null;
 modal.innerHTML=(dismiss?button('close',icon('x')+'<span class="sr">Close</span>','close'):'')+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 if(onResult())resultReadyAt=performance.now()+RESULT_SETTLE_MS;
 const focus=modal.querySelector('[data-main]')||modal.querySelector('.primary')||modal.querySelector('h2');
 syncPortrait();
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
 if(progress.started){
  if(!progress.saved&&progress.current>1&&progress.current%100===1)return meetFriend(Math.floor(progress.current/100));
  return start(progress.current,true);
 }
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
function meetLulu(context='first'){meetFriend(0,context)}
let arrivingAt=0;
function meetFriend(index,context='first'){
 if(!Number.isInteger(index)||!cards[index]||progress.cleared<index*100)return;
 const w=worlds[index],card=cards[index],book=context==='book',arrival=context==='arrival';
 const level=index*100+1;
 arrivingAt=level;
 const startLabel=(progress.saved?.level===level?'Continue ':'Start ')+(index?w.city+' ':'')+'Level 1';
 const cta=book?button('levels-back','Back to levels'):
  button(arrival?'next':index?'start-friend':'start-lulu',icon('play')+startLabel);
 show(book?'book':arrival?'unlock':'meet',
  '<div class="postcard" style="--scene:url(./art/world-'+index+'.webp)"><span>'+icon('book')+' Kuih Collection · '+card.number+'</span>'+art(w.art,'friend')+'</div>'+
  '<div class="story-copy">'+heading('Meet '+w.name,'World '+(index+1)+' · '+w.city+' · '+w.place)+
  '<p class="kuih-fact"><b>'+card.food+'</b> '+card.description+'</p>'+
  '<p>'+(arrival?'Welcome to '+w.city+'! ':'')+card.story(w)+'</p><p class="quote">“'+card.quote+'”</p>'+cta+'</div>',
  !arrival,'storybook meet');
}
function outOfHearts(){
 show('lost',art('oops','portrait')+heading('Out of hearts',state.practice?'Kopi’s tutorial':'Level '+levelNum())+
 '<p>'+(canUndo(state)?'Use Undo to recover one heart, or start this puzzle again.':'Try again with three hearts, three hints and a fresh Undo.')+'</p>'+
 stack((canUndo(state)?button('undo','Undo · +1 heart'):'')+button('retry','Try again',canUndo(state)?'alt':'primary')+(state.practice?button('skip','Skip tutorial','link'):'')+button('home','Main menu','link')),false);
}
function victory(){
 const s=state,crossed=levelNum()===100;
 if(s.level===LIMIT)return finale();
 const discover=s.level===WORLDS_UNLOCK&&s.firstClear;
 const next=discover?'Discover Worlds':crossed?'Meet '+worlds[s.world+1].name:'Play Level '+(levelNum()+1);
 const caption=crossed?'Congratulations! You’ve cleared all 100 levels in '+who.city+'. Next stop, '+worlds[s.world+1].city+'!':'Every seat is filled.';
 const action=discover?'discover-worlds':crossed?'unlock':'next';
 show('victory','<div class="win-art">'+icon('spark')+celebrant(null,'portrait')+celebrant(who,'portrait winner')+icon('spark')+'</div>'+
 heading('Kopi’s on me, boss!',who.city+' · Level '+levelNum()+' complete')+
 '<p>'+caption+'</p>'+stack(button(action,next)+(discover?'':button('replay','Play again','link')+button('home','Main menu','link'))),false,'celebration');
}
function discoverWorlds(){
 if(currentDialog!=='victory'||state.level!==WORLDS_UNLOCK||!state.firstClear)return;
 show('unlock',art('journey','travel-art')+heading('Worlds unlocked!','Kajang · A new route')+
  '<p>We’re going further! Finish Kajang to visit Ipoh, our next breakfast stop.</p>'+
  '<p>Choose <b>Worlds</b> on the main menu to revisit earlier levels whenever you like.</p>'+
  stack(button('next','Play Level 26')+button('see-worlds',icon('map')+' Explore Worlds','alt')+button('replay','Play again','link')+button('home','Main menu','link')),false,'moment');
}
function unlock(){
 if(currentDialog==='victory'&&state.won&&levelNum()===100&&state.level!==LIMIT)meetFriend(state.world+1,'arrival');
}
function finale(){
 const crew=[worlds[0],worlds[1],null,worlds[2],worlds[3]];
 show('victory','<div class="group-photo" role="img" aria-label="Kopi celebrates with '+worlds.map(w=>w.name).join(', ')+'">'+crew.map(friend=>celebrant(friend,friend===who?'winner':'')).join('')+'</div>'+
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
 const story=progress.collection.includes(cards[index].id)?
  button('read-story',art(w.art)+w.name+'’s story','link story-link'):'';
 show('levels',html+'</div><div class="level-links">'+button('worlds',icon('map')+' All worlds','link')+story+'</div>',true,'levelbox');
}
function enterChosen(level){
 if(!canBrowseWorlds())return;
 if(level%100===1)return meetFriend(Math.floor(level/100));
 start(level,progress.current===level);
}
function confirmStart(level){
 if(!canBrowseWorlds()||!Number.isInteger(level)||level<1||level>Math.min(progress.cleared+1,LIMIT))return;
 const d=progress.saved;
 if(!d||level===progress.current||!(d.seats?.length||d.marks?.length||d.flags?.length||d.error||d.budget?.hints<3||!d.budget?.undo))return enterChosen(level);
 show('confirm',heading('Change level?')+'<p>Your current board will clear. Completed levels and rewards stay saved.</p>'+stack('<button class="primary" data-go="'+level+'">Continue</button>'+button('levels-back','Cancel','link')));
}
function returnFromDialog(){
 if(onResult())return;
 if(currentDialog==='local-qr'||currentDialog==='feedback'){
  const trigger=currentDialog;
  about();
  modal.scrollTop=aboutScroll;
  control(trigger).focus();
  return;
 }
 if(currentDialog==='learned')return meetLulu();
 if(currentDialog==='meet-hero'||currentDialog==='hero-learned')return;
 if(currentDialog==='future')return showWorlds();
 if(currentDialog==='hero'){close();syncPortrait();if(state.drill)focusLesson();else control('superhero').focus({preventScroll:true});return}
 if(currentDialog==='book'||currentDialog==='confirm'){showLevels(worldPage.index,worldPage.page);return}
 if(currentDialog==='warning'){options('erase');return}
 if(currentDialog==='backup-code'){options('backup-code');return}
 if(currentDialog==='restore-save'){
  if(pendingRestore?.source==='code')return backupCodes();
  options('upload-save');return
 }
 if(currentDialog==='news'){close();control('launch').focus({preventScroll:true});return}
 if(currentDialog==='guide'){endGuide();return}
 if(!state){close();return}
 if(currentDialog==='options'||currentDialog==='restart'){pause();return}
 if(state.won)victory();else if(!state.lives)outOfHearts();else {close();if(state.drill)focusLesson();syncPortrait()}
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
 case 'start-friend':if(currentDialog==='meet')start(arrivingAt,progress.saved?.level===arrivingAt);break;
 case 'read-story':if(currentDialog==='levels')meetFriend(worldPage.index,'book');break;
 case 'levels-back':showLevels(worldPage.index,worldPage.page);break;
 case 'home':save();home();break;
 case 'about':if(!s)about();break;
 case 'local-qr':if(!s&&currentDialog==='about')localQR();break;
 case 'feedback':if(!s&&currentDialog==='about')feedback();break;
 case 'share-game':if(currentDialog==='about')shareFromAbout();break;
 case 'options':options();break;
 case 'download-save':if(currentDialog==='options')downloadSave();return;
 case 'upload-save':if(currentDialog==='options')$('#backup-file').click();return;
 case 'backup-code':if(currentDialog==='options')backupCodes();return;
 case 'copy-code':if(currentDialog==='backup-code')copyBackupCode();return;
 case 'check-code':if(currentDialog==='backup-code')checkBackupCode();return;
 case 'restore-save':if(currentDialog==='restore-save')confirmRestore();return;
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
 case 'restart':show('restart',heading('Start over?')+'<p>Clear the board and start with three hearts, three hints and one Undo.'+(s.practice?'':' Spent Super Kopi charges stay spent.')+'</p>'+stack(button('retry',s.practice?'Restart tutorial':'Restart level')+button('pause','Cancel','link')));break;
 case 'replay':if(s.level===1){home('',false);meetLulu()}else start(s.level);break;
 case 'retry':if(s.drill)openBoard(heroPractice(progress));else if(s.standalone)openBoard(standalonePractice(progress));else start(s.level);break;
 case 'discover-worlds':discoverWorlds();break;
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
document.addEventListener('visibilitychange',()=>{syncMusic();syncPortrait()});
// Release transient media when leaving, including pages entering the back-forward cache.
window.addEventListener('pagehide',()=>{track.pause();victoryMotion.stop()});
window.addEventListener('pageshow',e=>{if(e.persisted){syncMusic();syncPortrait()}});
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
async function shareFromAbout(){
 const share=control('share-game'),status=$('#share-status');
 if(share.disabled)return;
 share.disabled=true;
 status.textContent='';
 try{status.textContent=await shareGame(window.navigator)}
 finally{share.disabled=false}
}
let aboutScroll=0;
function feedback(){
 aboutScroll=modal.scrollTop;
 show('feedback',art('lapis','feedback-friend')+
  heading('Feedback &amp; bugs','Geng Kuih · v'+GAME_VERSION)+
  '<p>Found a problem or have an idea? Open a draft on GitHub and sign in to post.</p>'+
  '<div class="feedback-actions">'+
  '<a id="report-bug" target="_blank" rel="noopener noreferrer">'+icon('chat')+'Report a bug<span class="sr"> on GitHub (new tab)</span></a>'+
  '<a id="suggest-idea" target="_blank" rel="noopener noreferrer">'+icon('idea')+'Suggest an idea<span class="sr"> on GitHub (new tab)</span></a></div>'+
  '<p class="small"><b>Posts are public.</b> Leave out personal and payment details, save files and backup codes.</p>'+
  button('close','Back to About','link'),true,'feedback');
 $('#report-bug').href=feedbackURL('bug',GAME_VERSION);
 $('#suggest-idea').href=feedbackURL('idea',GAME_VERSION);
}
function localQR(){
 aboutScroll=modal.scrollTop;
 const file='./art/duitnow.png';
 show('local-qr',heading('DuitNow QR','AEON Bank · MYR')+
  '<div class="qr-layout">'+
  '<img id="local-code" width="704" height="772" src="'+file+'" alt="AEON Bank DuitNow receiving QR for Nazrin">'+
  '<div class="qr-copy"><p>Scan with your bank or e-wallet. Check the name and amount before paying.</p>'+
  '<p class="small">On one phone? Import the saved QR if your app allows it.</p>'+
  '<a class="save-qr" href="'+file+'" download="Geng-Kuih-DuitNow.png">'+icon('save')+'Save QR image</a>'+
  '<p class="qr-error" hidden role="alert">Couldn’t load the QR. Go back to support and try again.</p>'+
  button('close','Back to support','link')+'</div></div>',true,'local-qr');
 const code=$('#local-code');
 code.onerror=()=>{
  if(currentDialog!=='local-qr'||code!==$('#local-code'))return;
  code.hidden=true;
  $('.save-qr').hidden=true;
  $('.qr-error').hidden=false;
 };
 if(code.complete&&!code.naturalWidth)code.onerror();
}
function newsItems(){
 return '<ul class="release-notes">'+
  '<li>'+icon('save')+'<span><b>Take your puzzle with you.</b> In Options, save a file or copy a backup code. Restore it on another device to keep playing.</span></li>'+
  '<li>'+icon('chat')+'<span><b>Invite a friend.</b> Open About &amp; support to share the game, report a bug or suggest an idea.</span></li>'+
  '<li>'+icon('heart')+'<span><b>All 400 puzzles stay free.</b> Tips in About &amp; support are always optional.</span></li></ul>';
}
function announceUpdate(){
 // The notice belongs to this browser, never to an exported player save.
 if(raw===null||key.includes(':dev:'))return;
 try{if(localStorage.getItem(newsKey)===GAME_VERSION)return}catch{return}
 markNewsSeen();
 if(!progress.started)return;
 show('news',art('yay','news-kopi')+heading('What’s new?','Geng Kuih · v'+GAME_VERSION)+
  newsItems()+stack(button('close','Got it!')),true,'news');
}
function about(){
 const tip=tipPage();
 show('about','<div class="pair">'+art('kopi')+art('lulu')+'</div>'+
  heading('About Geng Kuih','Malaysian Food Adventure · v'+GAME_VERSION)+
  '<p>Join Kopi for breakfast in Kajang, Ipoh, Melaka and Penang. Find a seat for every kuih in 400 puzzles.</p>'+
  '<p class="creator">A Malaysian game by <b>NazRain</b></p>'+
  '<section class="support" aria-labelledby="support-title"><h3 id="support-title">Support Geng Kuih</h3>'+
  '<p>Belanja Kopi? Your tips help me make more Malaysian games.</p>'+
  '<div class="support-actions">'+
   (tip?'<a id="tip-link" target="_blank" rel="noopener noreferrer" aria-label="Support on Ko-fi (opens in a new tab)">'+icon('heart')+'Ko-fi</a>':'')+
   button('local-qr',icon('qr')+'DuitNow QR','alt')+'</div>'+
  '<p id="tip-note">Tips are optional. All 400 puzzles are free.</p></section>'+
  '<div class="about-links">'+button('share-game',icon('share')+'Share game','link')+
  button('feedback',icon('chat')+'Feedback','link')+'</div>'+
  '<p id="share-status" role="status"></p>'+
  '<details class="copy"><summary>What’s new in v'+GAME_VERSION+'?</summary>'+newsItems()+'</details>'+
  '<details class="copy"><summary>Privacy &amp; saves</summary>'+
  '<p>No account is needed to play. Geng Kuih saves your progress and settings in this browser when storage is available. There’s no automatic cloud sync.</p>'+
  '<p>Backups are created and read on your device. Anyone with your file or code can restore your game, so keep it private. Clear save data removes the browser save. It leaves copies you downloaded or copied alone.</p>'+
  '<p>Share game sends the game link without your save. Tips are optional and handled by Ko-fi or your payment app. The game doesn’t collect payment details. GitHub feedback is public when you post it.</p></details>'+
  '<details class="copy"><summary>Credits &amp; disclaimer</summary>'+
  '<p><b class="byline">Created with ChatGPT by OpenAI.</b> ChatGPT generated the code, illustrations, story text, music and sound effects. NazRain shaped the concept, directed the work and playtested the game.</p>'+
  '<p>Typefaces by the Fraunces, DM Sans and Caveat project authors, under the SIL Open Font License.</p>'+
  '<h3>Disclaimer</h3>'+
  '<p>This independent game is not affiliated with or endorsed by OpenAI. The characters and stories are fictional, inspired by Malaysian food and places.</p></details>'+
  stack(button('close','Back to menu')),true,'about');
 if(tip)$('#tip-link').href=tip;
}
function options(focus){
 const setting=(act,name,pic,on)=>'<button class="setting" role="switch" aria-checked="'+on+'" data-act="'+act+'">'+icon(pic)+name+'<b aria-hidden="true">'+(on?'On':'Off')+'</b></button>';
 show('options',heading('Options','Geng Kuih')+
  '<div class="options">'+setting('music-setting','Ambient music','music',progress.music)+setting('sound-setting','Sound effects',progress.sound?'sound':'mute',progress.sound)+setting('pattern','Tile patterns','tile',progress.pattern)+'</div>'+
  '<section class="backups" aria-labelledby="backup-heading"><div class="backup-heading"><h3 id="backup-heading">Save progress</h3><b>'+progress.cleared+' / '+LIMIT+' cleared</b></div>'+
  '<p class="small">'+(storageOK?'Move your game between devices.':'Saving is unavailable. Back up your game before leaving.')+'</p>'+
  '<div class="backup-actions">'+button('download-save',icon('save')+' Download save','alt')+button('upload-save',icon('upload')+' Upload save','alt')+'</div>'+
  '<input type="file" id="backup-file" accept=".json,application/json" hidden>'+
  button('backup-code',icon('copy')+' Use a backup code','link code-link')+
  '<p id="backup-status" class="small" role="status"></p></section>'+
  stack(button('erase',icon('trash')+' Clear save data','link erase')+button('back-options',state?'Back to pause':'Back to menu')),true,'settings');
 const input=$('#backup-file');
 input.onchange=()=>previewSave(input);
 if(focus)modal.querySelector('[data-act="'+focus+'"]').focus({preventScroll:true});
}
function backupStatus(message,error=false){
 const status=$('#backup-status');
 status.textContent=message;
 status.classList.toggle('failed',error);
}
function downloadSave(){
 try{
  // Each game action already checkpoints progress, including in a temporary tab.
  // A standalone replay must never replace a player's campaign board.
  const {name,blob}=makeBackup(progress,key);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=name;link.hidden=true;
  modal.append(link);
  try{link.click()}finally{
   link.remove();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  backupStatus('Check Downloads for your .json file. No file? Use a backup code instead.');
 }catch{backupStatus('Couldn’t download a backup. Try a backup code instead.',true)}
}
function backupCodes(){
 show('backup-code',heading('Backup code','Save progress')+
  '<p>Copy your code to a private note. On your other device, paste it here to restore your game.</p>'+
  '<div class="code-fields"><label for="code-out">Your current save</label>'+
  '<textarea id="code-out" rows="2" readonly spellcheck="false" autocomplete="off"></textarea>'+
  button('copy-code',icon('copy')+' Copy code','alt')+
  '<p id="copy-status" class="small" role="status">Keep this code private.</p>'+
  '<label for="code-in">Restore from a code</label>'+
  '<textarea id="code-in" placeholder="Paste your backup code here" rows="2" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>'+
  '<p id="code-error" role="alert"></p>'+
  button('check-code','Preview save')+'</div>'+button('close','Back to Options','link'),true,'codes');
 const output=$('#code-out');
 try{output.value=makeBackupCode(progress,key)}
 catch{
  output.value='';control('copy-code').disabled=true;
  $('#copy-status').textContent='Couldn’t create a code for this save.';
 }
}
async function copyBackupCode(){
 const output=$('#code-out'),status=$('#copy-status');
 if(!output.value)return;
 output.focus();output.select();
 try{
  await window.navigator.clipboard.writeText(output.value);
  status.textContent='Code copied. Keep it somewhere private.';
 }catch{
  status.textContent='Code selected. Use your device’s Copy command.';
 }
}
function checkBackupCode(){
 let backup;
 const input=$('#code-in');
 try{backup=readBackupCode(input.value,key)}
 catch{
  $('#code-error').textContent='Paste a complete Geng Kuih code. Your progress is unchanged.';
  input.focus();return;
 }
 showRestore(backup,'code');
}
function saveLocation(p){
 if(!p.started)return p.journey==='tutorial'?'Kopi’s tutorial':p.journey==='meet'?'Meet '+worlds[0].name:'New game';
 return worlds[Math.floor((p.current-1)/100)].city+' · Level '+(1+(p.current-1)%100);
}
function saveSummary(p,label){
 const d=p.saved||p.practiceSave;
 return '<div class="save-summary"><span>'+label+'</span><strong>'+saveLocation(p)+'</strong><small>'+
  p.cleared+' / '+LIMIT+' cleared'+(d?' · '+d.seats.length+' seated':'')+'</small></div>';
}
async function previewSave(input){
 const file=input.files?.[0];
 if(!file)return;
 input.value=''; // Re-selecting the same file after cancellation must also work.
 const upload=control('upload-save');
 upload.disabled=true;backupStatus('Checking backup…');
 try{
  const backup=await readBackup(file,key);
  if(currentDialog!=='options'||input!==$('#backup-file'))return;
  showRestore(backup,'file');
 }catch(error){
  if(currentDialog!=='options'||input!==$('#backup-file'))return;
  backupStatus((error instanceof BackupError?error.message:'Couldn’t read this file.')+' Your progress is unchanged.',true);
  upload.focus();
 }finally{upload.disabled=false}
}
function showRestore(backup,source){
  const when=backup.date.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const older=backup.progress.cleared<progress.cleared;
  show('restore-save',heading('Restore save?','Geng Kuih')+
   '<div class="save-comparison">'+saveSummary(progress,'This browser')+saveSummary(backup.progress,'Backup')+'</div>'+
   '<p class="small">Backup made '+when+'</p>'+
   '<p class="replace-warning">'+(older?'<b>This backup has fewer levels cleared.</b> ':'')+
   'Restoring replaces your progress and settings in this browser. The two saves won’t merge.</p>'+
   '<p role="alert" id="restore-error"></p>'+
   stack('<button class="alt" data-act="close" data-main>Cancel</button>'+button('restore-save','Restore save')),true,'restore-dialog');
  pendingRestore={progress:backup.progress,source};
}
function confirmRestore(){
 if(!pendingRestore)return;
 const next=JSON.stringify(pendingRestore.progress);
 try{
  if(localStorage.getItem(key)!==raw){
   $('#restore-error').textContent='Your save changed in another tab. Reopen the game and try again.';
   return;
  }
  // A single atomic write. Leave the current board and save intact on failure.
  localStorage.setItem(key,next);
 }catch{
  $('#restore-error').textContent='This browser couldn’t save the backup. Allow site storage and try again. Your progress is unchanged.';
  return;
 }
 progress=pendingRestore.progress;raw=next;storageOK=true;markNewsSeen();resetGestures();
 home('Save restored. '+saveLocation(progress)+' · '+progress.cleared+' / '+LIMIT+' cleared.');
}
function warnErase(failed=false){
 show('warning',icon('alert')+heading('Clear all save data?')+
  '<p>This permanently deletes all Geng Kuih data in this browser, including the current board, completed levels, unlocked characters, Super Kopi charges and settings.</p>'+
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
 try{localStorage.removeItem(newsKey)}catch{}
 raw=null;resetToMenu();
}
// Invalidate stale boards and pending restores if another tab changes this save.
window.addEventListener('storage',e=>{
 if(e.key!==key||e.newValue===raw)return;
 if(e.newValue===null){raw=null;resetToMenu();return}
 raw=e.newValue;progress=readProgress(raw,newSeed());storageOK=true;
 resetGestures();home('Save updated in another tab. '+saveLocation(progress)+'.');
});
const pages=[
 ['start','Find the first seat','Place one Kopi in each colour, row and column. No two can touch, even diagonally. Yellow has only one tile. <b>Double-click or double-tap</b> it to seat Kopi. You can also choose <b>Place</b> and tap once.'],
 ['exclude','Rule out neighbours','After placing Kopi, <b>Exclude</b> turns on. Drag down the three tiles beside Kopi to mark ×. Start on an × to erase a line. A single tap toggles one mark. Dragging leaves flags and characters alone.'],
 ['flag','Flag a possibility','Only the bottom tile in the third column is still free. Choose <b>Flag</b>, pick a colour and tap the tile. Flags are notes. Tap with the same colour to remove one.'],
 ['wrong','Recover a heart','In a normal level, a red alert marks a mistake. Here the seat touches Kopi diagonally. Each wrong placement costs one of your three hearts. <b>Undo</b> restores the last lost heart once per attempt.'],
 ['hint','Ask Kopi for a hint','<b>Hint</b> outlines a correct seat without filling it. Here the tutorial confirms the blue flag. Select <b>Place</b> and tap that tile. In campaign levels, mark × on the dashed hint path when shown. Every retry or restart restores all three hints and Undo.'],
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
   '<p><b>Hint</b> highlights a correct seat with a star. Drag along the dashed tiles to mark × where no one can sit. Restarts and retries give you three hints, three hearts and one Undo.</p>'+
   '<p><b>Super Kopi</b> arrives with one charge at Kajang Level 50. The guided rescue is free. Confirm a real rescue or save it for later. Get another charge every ten new levels from Level 60. Charges stack across worlds. Super Kopi automatically takes one correct seat and stays there for the attempt. Restarting won’t refund a charge.</p>'+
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
announceUpdate();

