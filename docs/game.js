import {intro,bahulu} from './story.js';
import {LIMIT,worlds,practice,companion,label,colours,palette,flagNames,flagColours,readProgress,attempt,resume,checkpoint,move,charges,canUndo,canHero,undo,hint,superhero} from './engine.js';

// Public release label. This is independent of the local save format.
const GAME_VERSION='2.0.0-beta.1';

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
let state,who,notice=null,audio,worldPage,flagOpen=false,prevModal='',currentDialog='',hoverCell=0,tiles=[];
function save(){
 if(state)checkpoint(state);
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
 close();
 state=level===0?practice(progress,continuing):continuing?resume(progress):attempt(progress,level);
 who=state.practice?companion:worlds[state.world];
 document.body.classList.remove('at-home');
 notice=null;flagOpen=false;hoverCell=0;
 document.documentElement.style.setProperty('--bg','url("./art/world-'+state.world+'.webp")');
 document.body.dataset.world=state.world;
 $('#location').innerHTML=icon('location')+(state.practice?'Kopi’s breakfast table':who.place+', '+who.city);
 $('#world').innerHTML=state.practice?'Practice':'<span class="world-long">World '+(state.world+1)+'</span><span class="world-short">W'+(state.world+1)+' · '+who.city+'</span>';
 $('#level').textContent=state.practice?'Tutorial':'Level '+levelNum();
 board.style.setProperty('--n',state.n);
 board.setAttribute('aria-label',state.n+' by '+state.n+' puzzle. Use arrow keys to move and Space to select.');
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
 live((state.practice?'Kopi’s tutorial':'World '+(state.world+1)+', level '+levelNum())+'. '+state.n+' by '+state.n+' board. '+state.seats.size+' seated.');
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
function focusIndex(){
 if(state.hint||notice||!state.guide||state.guide===1)return -1;
 switch(state.guide){case 2:return 7;case 3:return 2;case 4:case 5:return 14;default:return -1}
}
function drawCells(){
 const s=state,focus=focusIndex();
 board.classList.toggle('patterned',progress.pattern);
 tiles.forEach((el,i)=>{
  let img='',tag='Empty';
  if(s.seats.has(i)){img=art(who.art);tag=who.name+' seated'}
  else if(notice?.kind==='mistake'&&s.error?.i===i){img=icon('alert','alert');tag='Wrong seat'}
  else if(s.marks.has(i)){img=icon('x','xmark');tag='Excluded'}
  else if(s.flags.has(i)){el.style.setProperty('--flag',flagColours[s.flags.get(i)]);img=icon('flag');tag=flagNames[s.flags.get(i)]+' flag'}
  const clue=s.hint?.i===i||notice?.target===i;
  el.classList.toggle('focused',i===focus);el.classList.toggle('clue',clue);
  el.classList.toggle('filled',s.seats.has(i));
  if(s.seats.has(i))el.setAttribute('aria-disabled','true');else el.removeAttribute('aria-disabled');
  if(clue)img+=icon('spark','clue-star');
  el.setAttribute('aria-label',infoLabel(i)+'. '+tag+(clue?(s.hint?'. Hint':'. Revealed'):i===focus?'. Tutorial target':''));
  const token=tag+'|'+clue+'|'+progress.pattern;
  if(el.dataset.token!==token){
   el.dataset.token=token;
   el.innerHTML=(progress.pattern?patterns(s.grid[i]):'')+img+'<span class="edges"></span>';
  }
 });
}
function swatches(){
 return flagColours.map((col,i)=>'<button aria-label="'+flagNames[i]+' flag" title="'+flagNames[i]+' flag" data-colour="'+i+'" class="swatch" style="--flag:'+col+'" aria-pressed="'+(i===progress.colour)+'"><span>'+(i===progress.colour?icon('check'):'')+'</span></button>').join('');
}
function drawTools(){
 const s=state;
 const modes={exclude:[icon('x'),'Exclude'],flag:[icon('flag'),'Flag'],place:[art(who.art),'Place<span class="mascot-name"> '+who.name+'</span>']};
 for(const [k,[pic,name]] of Object.entries(modes)){
  const b=control(k);
  b.setAttribute('aria-pressed',s.mode===k);
  b.innerHTML=pic+'<span>'+name+'</span>'+(s.mode===k&&k!=='flag'?icon('check','trailing'):'');
 }
 control('flag').style.setProperty('--flag',flagColours[progress.colour]);
 control('flag').title='Flag a possible seat';
 $('#colours').innerHTML=swatches();
 $('#picker').hidden=!flagOpen||s.mode!=='flag';
 $('#picker').innerHTML='<b>Flag colour</b>'+swatches()+button('close-picker',icon('x')+'<span class="sr">Close colours</span>','picker-dismiss');
 const u=control('undo');u.disabled=!canUndo(s);u.innerHTML=icon('undo')+'Undo'+(canUndo(s)?badge(1):'');
 u.title=!s.budget.undo?'Undo already used':u.disabled?'Available after a mistake':'Undo the last mistake and recover one heart';
 const h=control('hint');h.disabled=!s.budget.hints||!!s.hint;
 h.innerHTML=icon('idea')+'Hint'+badge(s.budget.hints);h.title='Highlight one correct seat';
 const a=control('superhero');a.disabled=!canHero(s);
 a.innerHTML=s.practice?icon('star')+'Superhero'+icon('lock','trailing'):(progress.cleared>=49?art('super'):icon('star'))+'Superhero'+(progress.cleared<49?icon('lock','trailing'):badge(charges(s)));
 a.title=s.practice?'Unavailable during practice':progress.cleared<49?'Unlocks at World 1, Level 50':s.heroUsed?'Used this attempt':!charges(s)?'Earn one charge every 10 levels':'Reveal one correct seat';
 a.setAttribute('aria-label','Superhero. '+a.title);
 const snd=control('sound');snd.title=progress.sound?'Mute sound effects':'Enable sound effects';snd.setAttribute('aria-label',snd.title);snd.innerHTML=icon(progress.sound?'sound':'mute');
}
function teach(){
 const s=state;
 if(!s.guide||s.won)return;
 if(!s.seats.has(7))s.guide=2;
 else if(!s.marks.has(2)&&s.guide<=3&&!s.seats.has(14))s.guide=3;
 else if(!s.seats.has(14)&&!s.flags.has(14))s.guide=4;
 else if(!s.seats.has(14))s.guide=5;
 else s.guide=6;
}
function guidance(){
 const s=state,guide=s.guide;
 let title='',body='',actions='',pic='',steps='';
 message.classList.remove('compact');
 message.classList.toggle('note',!!s.hint||!!notice);
 if(s.hint){
  title=who.tip+' · '+s.budget.hints+' left';
  body=s.hint.text+' Select Place, then the outlined tile.';
  pic=art('clue');actions=button('dismiss','Got it');
 }else if(notice){
  title=notice.title;body=notice.body;pic=art(notice.pic||who.art);
  if(notice.kind==='mistake'&&canUndo(s))actions=button('undo','Undo · +1 heart');
  actions+=button('dismiss','Close','link');
 }else if(guide){
  title='Kopi’s tutorial';
  const place=s.mode==='place',fl=s.mode==='flag';
  const texts=['','Seat one Kopi per colour, row and column. No two can touch, even diagonally.',
   place?'Tap the yellow tile to seat Kopi.':'Yellow has just one tile. Choose <strong>Place</strong>, then tap the yellow tile.',
   (s.mode==='exclude'?'Tap':'Choose <strong>Exclude</strong> and tap')+' the highlighted tile to mark ×. It touches Kopi diagonally.',
   (fl?'Tap the highlighted blue tile.':'Choose <strong>Flag</strong>, then tap the highlighted blue tile.')+' It’s the only possible seat in column 3.',
   (place?'Tap the flagged tile to seat Kopi.':'Choose <strong>Place</strong>, then tap the flagged tile. Flags are just notes.'),
   s.seats.size===3?'One to go! Find the row and column still missing a Kopi.':'Finish the table. Look for the pink tile that doesn’t touch a Kopi.'
  ];
  body=texts[guide];steps='<span class="steps" aria-label="Step '+guide+' of 6">'+Array.from({length:6},(_,i)=>'<i class="'+(i<guide?'done':'')+'"></i>').join('')+'</span>';
  actions=button('skip','Skip tutorial','link')+(guide===1?button('teach','Let’s play'):'');
  pic='<span class="round">'+icon('idea')+'</span>';
 }else{
  message.classList.add('compact');
  const text=s.mode==='flag'?'Tap a tile to add or remove a flag.':s.mode==='place'?'Tap a seat for '+who.name+'.':'Tap a tile to mark × or clear it.';
  message.innerHTML=icon('info')+'<p>'+text+'</p>'+button('rules','Rules','link');return;
 }
 message.innerHTML=pic+'<div class="copy"><h3>'+title+steps+'</h3><p>'+body+'</p></div><div class="actions">'+actions+'</div>';
}
function draw(){
 const s=state;
 $('#lives').innerHTML=Array.from({length:3},(_,i)=>icon('heart',i<s.lives?'':'lost')).join('');
 $('#lives').setAttribute('aria-label',s.lives+(s.lives===1?' life left':' lives left'));
 $('#seated').textContent=s.seats.size+' of '+s.n+' seated';
 $('#meter').innerHTML=Array.from({length:s.n},(_,i)=>'<i class="'+(i<s.seats.size?'full':'')+'"></i>').join('');
 const pose=s.hint?'clue':notice?.kind==='mistake'?'oops':s.won?'yay':who.art;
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
function play(i){
 const s=state;
 const result=move(s,i);
 if(result==='none')return;
 notice=null;flagOpen=false;
 if(result==='mistake'){
  s.hint=null;
  notice={kind:'mistake',pic:'oops',title:'Alamak! One heart lost',body:mistakeText(i)+' '+s.lives+(s.lives===1?' heart left.':' hearts left.')};
  live(notice.title+'. '+notice.body);
 }else{
  if(s.guide!==1||result==='seat')teach();
  live(infoLabel(i)+'. '+(result==='seat'||result==='win'?who.name+' seated. '+s.seats.size+' of '+s.n:tiles[i].dataset.token==='Empty'?'Marked':'Updated'));
 }
 sound(result);
 if(s.practice&&s.won){finishTutorial();return}
 save();draw();
 if(s.won)victory();
 else if(s.lives===0)outOfHearts();
}
function clearNote(){notice=null;state.hint=null}
function restore(){
 if(!undo(state))return;
 close();clearNote();sound('undo');draw();save();live('Undone. '+state.lives+(state.lives===1?' heart left.':' hearts left.'));
}
function rescue(){
 if(!canHero(state))return;
 close();const i=superhero(state);if(i===false)return;
 notice={pic:'super',target:i,title:'Super Kopi to the rescue!',body:who.name+' is seated at '+label(i,state.n)+'. '+charges(state)+(charges(state)===1?' charge left.':' charges left.')};
 teach();save();draw();sound(state.won?'win':'hero');live(notice.body);if(state.won)victory();
}

// The native modal keeps focus inside a menu until the player returns to the board.
function close(){
 currentDialog='';if(modal.open)modal.close();modal.replaceChildren();
}
function show(name,content,dismiss=true,extra=''){
 currentDialog=name;modal.className=extra;
 modal.innerHTML=(dismiss?button('close',icon('x')+'<span class="sr">Close</span>','close'):'')+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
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
  button('begin-tutorial',icon('play')+(progress.practiceSave?' Continue tutorial':' Start tutorial'))+'</div>',true,'storybook opening');
}
function launch(){
 if(progress.started)return start(progress.current,true);
 if(progress.journey==='tutorial')return start(0,true);
 if(progress.journey==='meet')return meetLulu();
 opening();
}
function finishTutorial(){
 if(!state?.practice)return;
 const replay=progress.started;
 if(!replay){
  progress.journey='meet';progress.practiceSave=null;progress.collection=[bahulu.id];
 }
 home('',false);save();meetLulu(replay?'recap':'first');
}
function meetLulu(context='first'){
 const w=worlds[0],fromBook=context==='book',recap=context==='recap';
 const cta=fromBook?button('levels-back','Back to levels'):recap?button('home','Back to menu'):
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
 let reward=s.reward?'<div class="reward">'+icon('star')+' +1 Superhero charge · '+charges(s)+' saved</div>':'';
 if(s.level===49&&s.firstClear)reward+='<div class="reward">'+icon('star')+' Super Kopi unlocks next level!</div>';
 const end=s.level===LIMIT;
 const next=end?'Main menu':crossed?'Meet '+worlds[s.world+1].name:'Play Level '+(levelNum()+1);
 const caption=end?'All four worlds complete. Every table has its breakfast crew!':crossed?'All 100 tables in '+who.city+' are full!':'Every seat is filled.';
 show('victory','<div class="win-art">'+icon('spark')+art('yay','portrait')+art(who.art,'portrait')+icon('spark')+'</div>'+
 heading('Kopi’s on me, boss!',who.city+' · Level '+levelNum()+' complete')+
 '<p>'+caption+'</p>'+reward+stack(button(end?'home':crossed?'unlock':'next',next)+button('replay','Play again','link')+(end?'':button('home','Main menu','link'))),false,'celebration');
}
function unlock(){
 let w=worlds[state.world+1];
 show('unlock','<div class="destination" style="--photo:url(./art/world-'+(state.world+1)+'.webp)">'+art(w.art)+'</div>'+
 heading(w.name,'World '+(state.world+2)+' unlocked')+'<p>Welcome to '+w.place+', '+w.city+'!</p>'+stack(button('next','Play Level 1')+button('home','Main menu','link')),false);
}
function pause(){
 if(state.won)return victory();if(!state.lives)return outOfHearts();
 show('pause',heading('Game paused',state.practice?'Kopi’s tutorial':who.city+' · Level '+levelNum())+'<p class="tagline">Susun Kuih, Jangan Kacau!</p>'+
 stack(button('resume','Resume')+button('options',icon('sliders')+' Options','alt')+button('guide',icon('book')+' How to play','alt')+
  button('rules','Rules & shortcuts','alt')+button('restart',state.practice?'Restart tutorial':'Restart level','alt')+button('home','Main menu','link'))+
 '<p class="small">'+(storageOK?'Progress saves in this browser.':'Browser storage unavailable. Progress lasts for this tab.')+'</p>');
}
function rules(){
 if(currentDialog!=='guide')prevModal=currentDialog;
 show('rules',heading('How to play','Susun Kuih, Jangan Kacau!')+
 '<div class="rules">'+
 '<p><b>Find every seat.</b> Place exactly one '+who.name+' per colour, row and column. Keep characters apart, even diagonally. Each puzzle has one solution.</p>'+
 '<p><b>Exclude</b> is the default. Tap once to add or clear an ×. Choose <b>Flag</b> and a colour to save a possibility. Tap with the same colour to clear it.</p>'+
 '<p>Choose <b>Place</b>, then tap a tile. A wrong seat costs one of three hearts. <b>Undo</b> returns the last lost heart once per attempt.</p>'+
 '<p><b>Hint</b> highlights a seat up to three times per attempt. Restart or try again for three fresh hearts, three hints and one Undo.</p>'+
 '<p><b>Superhero</b> fills one seat per attempt from World 1, Level 50. Earn a charge for every 10 new levels. Charges stack across worlds.</p>'+
 '<p class="small">Keyboard: Arrow keys to move, Space to select, X to exclude, F to flag, P to place and Esc to pause.</p></div>'+
 stack(button('rules-back','Got it')+button('guide','Screenshot guide','alt')),true,'rulebox');
}
function showWorlds(){
 let html=heading('Choose a world','Geng Kuih')+'<div class="world-grid">';
 worlds.forEach((w,i)=>{
  const count=Math.min(100,Math.max(0,progress.cleared-i*100)),locked=progress.cleared<i*100;
  html+='<button class="destination-card" data-world="'+i+'" '+(locked?'disabled':'')+'>'+
   '<div class="photo" style="--photo:url(./art/world-'+i+'.webp)"><span>World '+(i+1)+'</span>'+art(w.art)+'</div>'+
   '<div class="place"><strong>'+w.city+'</strong><span>'+w.name+'</span></div>'+
   '<div class="stats">'+(locked?icon('lock')+' Finish '+worlds[i-1].city:count+' / 100 cleared')+'</div></button>';
 });
 show('worlds',html+'</div><p class="small">'+progress.cleared+' of 400 levels cleared</p>',true,'mapbox');
}
function showLevels(index,page){
 if(index<0||index>3||index*100>progress.cleared)return;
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
 if(!progress.started)return launch();
 if(level===1)return meetLulu();
 start(level,progress.current===level);
}
function confirmStart(level){
 if(!Number.isInteger(level)||level<1||level>Math.min(progress.cleared+1,LIMIT))return;
 const d=progress.saved;
 if(!d||level===progress.current||!(d.seats?.length||d.marks?.length||d.flags?.length||d.error||d.budget?.hints<3||!d.budget?.undo))return enterChosen(level);
 show('confirm',heading('Change level?')+'<p>Your current board will clear. Completed levels and rewards stay saved.</p>'+stack('<button class="primary" data-go="'+level+'">Continue</button>'+button('levels-back','Cancel','link')));
}
function returnFromDialog(){
 if(currentDialog==='book'||currentDialog==='confirm'){showLevels(worldPage.index,worldPage.page);return}
 if(currentDialog==='warning'){options('erase');return}
 if(currentDialog==='guide'){endGuide();return}
 if(!state){close();return}
 if(currentDialog==='options'||currentDialog==='restart'||(currentDialog==='rules'&&prevModal==='pause')){pause();return}
 if(state.won)victory();else if(!state.lives)outOfHearts();else close();
}
function selectMode(mode){
 if(state.won||!state.lives)return;
 if(notice)notice=null;
 state.mode=mode;flagOpen=mode==='flag'&&!flagOpen;
 if(state.guide===1&&mode==='place')teach();
 draw();save();live(mode+' selected');
}
function chooseColour(index){
 progress.colour=index;state.mode='flag';flagOpen=false;notice=null;draw();save();live(flagNames[index]+' flag selected');
}
function act(a){
 const s=state;
 switch(a){
 case 'exclude':case 'flag':case 'place':selectMode(a);break;
 case 'close-picker':flagOpen=false;drawTools();break;
 case 'launch':launch();break;
 case 'opening':opening();break;
 case 'begin-tutorial':start(0,true);break;
 case 'start-lulu':start(1,progress.saved?.level===1);break;
 case 'read-story':meetLulu('book');break;
 case 'levels-back':showLevels(worldPage.index,worldPage.page);break;
 case 'home':save();home();break;
 case 'options':options();break;
 case 'back-options':if(s)pause();else close();break;
 case 'erase':warnErase();break;
 case 'erase-confirm':if(currentDialog==='warning')clearSave();return;
 case 'keep':options('erase');break;
 case 'guide':guideFrom=currentDialog;guide(0);break;
 case 'prev-page':guide(Math.max(0,page-1));break;
 case 'next-page':guide(Math.min(page+1,pages.length-1));break;
 case 'end-guide':endGuide();break;
 case 'music':case 'game-music':case 'music-setting':
  progress.music=!progress.music;syncMusic();save();if(a==='music-setting')options(a);return;
 case 'sound':case 'sound-setting':
  progress.sound=!progress.sound;save();if(s)drawTools();if(a==='sound-setting')options(a);break;
 case 'pattern':progress.pattern=!progress.pattern;if(s)drawCells();save();options(a);break;
 case 'teach':teach();draw();save();break;
 case 'skip':finishTutorial();break;
 case 'dismiss':clearNote();draw();save();break;
 case 'undo':restore();return;
 case 'hint':if(hint(s)){
  notice=null;flagOpen=false;save();draw();live(s.hint.text);sound('hint');
 }return;
 case 'superhero':
  if(canHero(s))show('hero',art('super','portrait')+heading('Call Super Kopi?',charges(s)+' saved')+
  '<p>Use one charge to fill a correct seat. Super Kopi can help once this attempt.</p>'+stack(button('rescue','Reveal a seat')+button('close','Cancel','link')));
  break;
 case 'rescue':rescue();return;
 case 'pause':pause();break;
 case 'close':case 'resume':returnFromDialog();break;
 case 'worlds':showWorlds();break;
 case 'rules':rules();break;
 case 'rules-back':if(prevModal==='pause')pause();else close();break;
 case 'restart':show('restart',heading('Start over?')+'<p>Clear the board and start with three hearts, three hints and one Undo.'+(s.practice?'':' Spent Superhero charges stay spent.')+'</p>'+stack(button('retry',s.practice?'Restart tutorial':'Restart level')+button('pause','Cancel','link')));break;
 case 'replay':if(s.level===1){home('',false);meetLulu()}else start(s.level);break;
 case 'retry':start(s.level);break;
 case 'unlock':unlock();break;
 case 'next':start(s.level+1);break;
 }
 sound('tap');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 const d=b.dataset;
 if(!interacted){
  interacted=true;
  if(!['music','game-music','music-setting','erase-confirm'].includes(d.act))syncMusic();
 }
 if(d.i!==undefined){focusBoard(+d.i,false);play(+d.i);return}
 if(d.colour!==undefined){chooseColour(+d.colour);sound('flag');return}
 if(d.world!==undefined){showLevels(+d.world);return}
 if(d.page!==undefined){showLevels(worldPage.index,+d.page);return}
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
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(currentDialog==='guide'&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();act(e.key==='ArrowLeft'?'prev-page':'next-page');return;
 }
 if(!state||modal.open)return;
 const k=e.key.toLowerCase(),n=state.n,i=hoverCell;
 if(k==='escape'){act('pause');return}
 if(['x','f','p'].includes(k)){act({x:'exclude',f:'flag',p:'place'}[k]);focusBoard(i);return}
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
 for(const btn of [control('music'),control('game-music')]){
  btn.setAttribute('aria-pressed',progress.music);
  btn.title=progress.music?'Turn music off':'Turn music on';
 }
 if(!progress.music||document.hidden||!interacted){track.pause();return}
 if(track.paused)track.play().catch(err=>{
  if(err.name!=='AbortError'&&progress.music&&!document.hidden){
   live('Music couldn’t start. Tap the music button to try again.');
   interacted=false;
  }
 });
}
document.addEventListener('visibilitychange',syncMusic);
function home(announcement='',focus=true){
 close();state=null;notice=null;who=null;flagOpen=false;tiles=[];board.replaceChildren();
 document.body.classList.add('at-home');
 const id=progress.current-1,place=worlds[Math.floor(id/100)].city;
 $('#game-version').textContent='v'+GAME_VERSION;
 const fresh=progress.journey==='intro';
 $('#launch b').textContent=fresh?'Play':'Continue';
 $('#launch small').hidden=fresh;
 $('#launch small').textContent=progress.journey==='tutorial'?'Kopi’s tutorial':progress.journey==='meet'?
  'Meet '+worlds[0].name:place+' · Level '+(1+id%100);
 $('#home-status').textContent=announcement||(!storageOK?'Saving is unavailable. Progress lasts for this tab.':'');
 if(focus)control('launch').focus({preventScroll:true});
 syncMusic();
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
 ['start','Find the first seat','Place one Kopi in each colour, row and column. No two can touch, even diagonally. Yellow has only one tile. Choose <b>Place</b>, then tap that yellow tile.'],
 ['exclude','Rule out neighbours','After placing Kopi, <b>Exclude</b> turns on. Tap to mark a tile with ×. Tap again to clear it. The three crosses show tiles that touch Kopi, including both diagonals.'],
 ['flag','Flag a possibility','Only the bottom tile in the third column is still free. Choose <b>Flag</b>, pick a colour and tap the tile. Flags are notes. Tap with the same colour to remove one.'],
 ['wrong','Recover a heart','The red alert shows a seat that touches Kopi diagonally. Each wrong placement costs one of your three hearts. <b>Undo</b> restores the last lost heart once per attempt.'],
 ['hint','Ask Kopi for a hint','<b>Hint</b> outlines a correct seat without filling it. Here it confirms the blue flag. Select <b>Place</b> and tap that tile. Every retry or restart restores all three hints and Undo.'],
 ['finish','Finish the table','After seating Kopi on blue and pink, one spot is left. Look for the empty row and column. They meet on the <b>second tile in the top row</b>. Place Kopi there to finish the tutorial.']
];
let page=0,guideFrom='';
function guide(index){
 page=index;
 const [file,title,copy]=pages[index],last=index===pages.length-1;
 const back=button(index?'prev-page':'end-guide',index?'Back':'Close','alt');
 const next=button(last?'end-guide':'next-page',last?'Done':'Next');
 show('guide',heading(title,'How to play · '+(index+1)+' of '+pages.length)+
  '<img src="./guide/guide-'+file+'.jpg" alt="Practice example. '+title+'." width="758" height="504">'+
  '<p>'+copy+'</p><div class="pager">'+back+next+'</div>'+
  (!state?button('opening',icon('play')+(progress.started?' Replay intro &amp; tutorial':' Intro &amp; tutorial'),'link replay-intro'):''),true,'manual');
 live(title+'. '+copy.replace(/<[^>]*>/g,''));
}
function endGuide(){
 if(guideFrom==='pause')pause();
 else if(guideFrom==='rules')rules();
 else close();
}

home('',false);

