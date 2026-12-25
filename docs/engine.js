import {layouts} from './layouts.js';

import './characters.js';
import {collectionFor} from './story.js';

export const LIMIT=layouts.length;
export const WORLDS_UNLOCK=25;
export const worldsUnlocked=p=>p.cleared>=WORLDS_UNLOCK;
// Only display data lives in the catalogue. Save IDs and puzzle order stay stable.
export function catalogue(entries){
 if(!Array.isArray(entries)||entries.length!==4)throw Error('Expected four worlds in characters.js');

 return entries.map(({name,city,place,image},i)=>{
  if(![name,city,place].every(v=>typeof v==='string'&&v.trim()&&!/[<>]/.test(v))||
     !/^[a-zA-Z0-9_-]+[.](webp|png|jpe?g)$/i.test(image))throw Error('Check characters.js, world '+(i+1));
  return {name,city,place,art:image,tip:'Kopi’s tip'};
 });
}
export const worlds=catalogue(globalThis.GENG_KUIH);
export const palette=['Mint','Yellow','Blue','Pink','Purple','Peach','Lime','Turquoise','Vanilla','Orchid'];
export const colours=['#91dcbb','#ffda70','#97d3f6','#ffa9b5','#c9b3ed','#ffb480','#c7e685','#61d5d1','#f7eccc','#ea96dc'];
export const flagNames=['Red','Blue','Green','Purple'];
export const flagColours=['#df3c35','#2657ba','#13804c','#8c379f'];
export const label=(i,n)=>String.fromCharCode(65+i%n)+(1+Math.floor(i/n));
// The first practice board belongs to Kopi. It was also the first board in older saves.
export const PRACTICE_GRID='0000002133223222';
export const companion={name:'Kopi',art:'kopi.webp',tip:'Kopi’s tip'};
const validIndex=(i,len)=>Number.isInteger(i)&&i>=0&&i<len;
export function boardFor(level,seed=0){
 const s=layouts[level-1],n=Math.sqrt(s.length);
 if(level===1)return Array.from(s,Number);
 // Only rotations, reflections and palette permutations. These preserve uniqueness.
 let v=(seed^Math.imul(level,0x9e3779b1))>>>0;
 const rand=m=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return Math.floor((v/4294967296)*m)};
 const map=Array.from({length:n},(_,i)=>i),op=rand(8);
 for(let i=n-1;i;i--){const j=rand(i+1);[map[i],map[j]]=[map[j],map[i]]}
 return Array.from(s,(_,i)=>{
  let r=Math.floor(i/n),c=i%n;
  if(op&1)[c,r]=[r,c];
  if(op&2)r=n-1-r;
  if(op&4)c=n-1-c;
  return map[s[r*n+c]];
 });
}
export function blocks(a,b,grid,n=Math.sqrt(grid.length)){
 let dr=Math.abs(Math.floor(a/n)-Math.floor(b/n)),dc=Math.abs(a%n-b%n);
 return dr===0||dc===0||(dr===1&&dc===1)||grid[a]===grid[b];
}
export function inspect(grid,placed=[],excluded=[]){
 const bad=(reason)=>({state:'invalid',count:0,reason,solution:[]});
 if(!Array.isArray(grid)||!Array.isArray(placed)||!Array.isArray(excluded))return bad('format');
 const len=grid.length,n=Math.sqrt(len);
 if(!Number.isInteger(n)||n<4||n>10||Array.from(grid).some(g=>!validIndex(g,n)))return bad('grid');
 // A colour region must be orthogonally connected.
 const seen=new Set(),areas=new Set();
 for(let i=0;i<len;i++){
  if(seen.has(i))continue;
  if(areas.has(grid[i]))return bad('disconnected');
  areas.add(grid[i]);
  const todo=[i];seen.add(i);
  while(todo.length){
   const p=todo.pop();
   for(const q of [p-n,p+n,p%n?p-1:-1,p%n===n-1?-1:p+1]){
    if(grid[q]===grid[p]&&!seen.has(q)){seen.add(q);todo.push(q)}
   }
  }
 }
 if(areas.size!==n)return bad('regions');
 if([...placed,...excluded].some(i=>!validIndex(i,len)))return bad('index');
 const out=new Set(excluded);
 const fixed=Array(n).fill(-1);
 for(let j=0;j<placed.length;j++){
  const i=placed[j];
  if(out.has(i)||placed.slice(0,j).some(p=>blocks(i,p,grid,n)))return bad('conflict');
  fixed[Math.floor(i/n)]=i;
 }
 // Search by the colour with the fewest remaining candidates. Stop after two solutions.
 const groups=Array.from({length:n},()=>[]);
 for(let i=0;i<len;i++){
  const f=fixed[Math.floor(i/n)];
  if(!out.has(i)&&(f<0||f===i))groups[grid[i]].push(i);
 }
 let count=0,solution=[];
 const chosen=[];
 function search(left){
  if(!left.length){count++;if(count===1)solution=[...chosen].sort((a,b)=>a-b);return}
  let at=0;
  for(let i=1;i<left.length;i++)if(left[i].length<left[at].length)at=i;
  if(!left[at].length)return;
  const rest=left.filter((_,i)=>i!==at);
  for(const t of left[at]){
   chosen.push(t);
   search(rest.map(g=>g.filter(p=>!blocks(t,p,grid,n))));
   chosen.pop();if(count===2)return;
  }
 }
 search(groups);
 if(!count)return bad('impossible');
 return {state:count>1?'ambiguous':placed.length===n?'completed':'valid',count,solution};
}
// Grant on entry, so finishing Level 49 by itself does not award a charge.
export const HERO_START=50;
const earnedThrough=level=>level<HERO_START?0:1+Math.floor((level-HERO_START)/10);
export function freshProgress(seed=0){
 return {seed,cleared:0,current:1,heroEarned:0,heroTrained:false,spent:0,sound:true,pattern:false,colour:0,music:true,started:false,saved:null,journey:"intro",practiceSave:null,collection:[]};
}
export function readProgress(text,seed){
 const p=freshProgress(seed);
 try{
  const d=JSON.parse(text);
  if(!d||!validIndex(d.cleared,LIMIT+1))return p;
  p.cleared=d.cleared;
  // Saves from before this lesson keep their active board. A reload during
  // training returns to the invitation without granting another charge.
  p.heroTrained=p.cleared>=HERO_START||d.heroTrained===true;
  if(Number.isInteger(d.seed))p.seed=d.seed>>>0;
  // Old versions granted charges from Level 10. Rebuild the balance from
  // legitimate milestones, honouring prior spending without carrying over debt.
  const minimum=earnedThrough(p.cleared);
  const maximum=earnedThrough(Math.min(LIMIT,p.cleared+1));
  p.heroEarned=(d.heroEarned===maximum||d.saved?.level===p.cleared+1)?maximum:minimum;
  if(validIndex(d.spent,Math.floor(p.cleared/10)+1))p.spent=Math.min(p.heroEarned,d.spent);
  p.current=validIndex(d.current-1,Math.min(LIMIT,p.cleared+1))&&Number.isInteger(d.current)?d.current:Math.min(LIMIT,p.cleared+1);
  for(const k of ['sound','pattern'])if(typeof d[k]==='boolean')p[k]=d[k];
  if(validIndex(d.colour,4))p.colour=d.colour;
  p.music=typeof d.music==='boolean'?d.music:p.sound;
  p.started=p.cleared>0||d.started===true||d.guide===false||!!d.usage?.[p.current];
  if(p.started&&d.saved?.level===p.current){
   p.saved={...d.saved};
   if(!d.journey)p.saved.guide=0;
   if(p.current===1&&!d.journey)p.saved.original=true;
  }
  p.journey=p.started?'playing':['tutorial','meet'].includes(d.journey)?d.journey:'intro';
  if(p.journey==='tutorial'&&d.practiceSave?.level===0)p.practiceSave=d.practiceSave;
  p.collection=collectionFor(p);
 }catch{}
 return p;
}
function makeBoard(p,level,grid){
 const check=inspect(grid),practice=level===0;
 if(check.state!=='valid')throw Error('Invalid level');
 return {p,level,practice,budget:{hints:3,undo:true},grid,n:Math.sqrt(grid.length),solution:check.solution,
  world:practice?0:Math.floor((level-1)/100),seats:new Set(),marks:new Set(),flags:new Map(),
  lives:3,error:null,mode:'exclude',hint:null,heroUsed:false,heroSeat:null,won:false,firstClear:false,reward:false,guide:practice?1:0};
}
// The six guided actions are the sole source for input permissions and prompts.
const neighbours=[2,6,10];
export const lessons=[
 {mode:'place',tile:7,ask:'One Kopi per colour, row and column. <strong>Double-tap</strong> yellow or choose <strong>Place</strong>.',tap:'Yellow has only one seat. Tap the outlined yellow tile.'},
 {mode:'exclude',path:neighbours,ask:'Choose <strong>Exclude</strong> to rule out neighbours.',tap:'Seats can’t touch, even diagonally. <strong>Drag down</strong> the outlined tiles to mark ×, or tap each in order.'},
 {mode:'flag',tile:14,ask:'Only one seat in column 3 is still possible. Choose <strong>Flag</strong>.',tap:'Tap the outlined blue tile to flag it as a possible seat.'},
 {mode:'place',tile:14,ask:'A flag is a note. <strong>Double-tap</strong> the flag or choose <strong>Place</strong> to confirm.',tap:'Tap the flagged tile to seat Kopi in column 3.'},
 {mode:'place',tile:8,ask:'Only one pink seat fits. <strong>Double-tap</strong> it or choose <strong>Place</strong>.',tap:'Tap the outlined pink tile on the left.'},
 {mode:'place',tile:1,ask:'One row and column remain. <strong>Double-tap</strong> the mint seat or choose <strong>Place</strong>.',tap:'Tap the outlined mint tile where they meet to finish practice.'}
];
export function lesson(s){
 if(!s.practice||s.won)return null;
 if(s.drill)return s.heroUsed?
  {action:'finish-drill',text:'Super Kopi found <strong>'+label(s.revealed,s.n)+'</strong> and filled it for you. Your charge is safe.'}:
  {action:'superhero',text:'Choose the highlighted <strong>Super Kopi</strong> button, then confirm the free rescue.'};
 const step=lessons[s.guide-1];
 if(s.mode!==step.mode)return {action:step.mode,double:step.mode==='place'?step.tile:undefined,text:step.ask};
 if(!step.path)return {tile:step.tile,text:step.tap};
 const [tile,...trail]=step.path.filter(i=>!s.marks.has(i));
 return {tile,trail,text:trail.length?step.tap:'Tap the last outlined tile to mark ×.'};
}
function advanceLesson(s){
 if(!s.practice||s.won)return;
 const done=step=>step.path?step.path.every(i=>s.marks.has(i)):
  s.seats.has(step.tile)||(step.mode==='flag'&&s.flags.has(step.tile));
 s.guide=1+lessons.findIndex(step=>!done(step));
}
const practiceBoard=p=>makeBoard(p,0,Array.from(PRACTICE_GRID,Number));
// A menu replay never reads a tutorial checkpoint or advances the opening story.
export function standalonePractice(p){
 return {...practiceBoard(p),standalone:true};
}
// The drill never receives a writable reference to campaign progress.
export function heroPractice(p){
 const sandbox={...freshProgress(p.seed),heroEarned:1};
 return {...standalonePractice(sandbox),drill:true};
}
export function practice(p,continuing=false){
 if(!p.started&&p.journey!=='meet')p.journey='tutorial';
 const s=practiceBoard(p);
 if(continuing&&p.practiceSave?.guide>0){
  hydrate(s,p.practiceSave);
  // Earlier tutorials allowed free play. Keep completed moves and resume at
  // the first missing step, even when a player previously went out of order.
  s.hint=null;s.error=null;s.lives=3;s.budget={hints:3,undo:true};
  // The earlier exclusion step required just the top mark. Preserve the
  // next lesson for players who already finished that step before upgrading.
  if(s.guide>2&&s.seats.has(7)&&s.marks.has(neighbours[0])){
   for(const i of neighbours)if(!s.flags.has(i))s.marks.add(i);
  }
  advanceLesson(s);
  if(s.mode!==lessons[s.guide-1].mode)s.mode='exclude';
 }
 return s;
}
export function attempt(p,level,original=false){
 if(!Number.isInteger(level)||level<1||level>Math.min(p.cleared+1,LIMIT))throw Error('Level locked');
 const old=level===1&&original;
 const s=makeBoard(p,level,old?Array.from(PRACTICE_GRID,Number):boardFor(level,p.seed));
 if(old)s.original=true;
 const earned=earnedThrough(level);
 if(earned>p.heroEarned){
  p.heroEarned=earned;s.reward=true;
 }
 p.current=level;p.started=true;p.saved=null;p.practiceSave=null;
 p.journey='playing';p.collection=collectionFor(p);
 return s;
}
export function charges(s){return s.p.heroEarned-s.p.spent}
export function canUndo(s){return !s.practice&&!s.won&&s.error!==null&&s.budget.undo}
export function canHero(s){return (s.drill===true||s.level>=HERO_START)&&!s.won&&s.lives>0&&!s.heroUsed&&charges(s)>0}
function help(s){
 const {grid,n,seats,solution}=s;
 const open=grid.map((_,i)=>i).filter(i=>![...seats].some(j=>blocks(i,j,grid,n)));
 let pick=null,reason='';
 for(const v of solution){
  if(seats.has(v))continue;
  if(pick===null)pick=v;
  const groups=[
   [i=>grid[i]===grid[v],'the '+palette[grid[v]].toLowerCase()+' region'],
   [i=>Math.floor(i/n)===Math.floor(v/n),'row '+(1+Math.floor(v/n))],
   [i=>i%n===v%n,'column '+label(v,n)[0]]
  ];
  for(const [f,name] of groups)if(open.filter(f).length===1){
   pick=v;reason='Only '+label(v,n)+' can fit in '+name+'.';break;
  }
  if(reason)break;
 }
 if(pick===null)return null;
 if(!reason)reason='Only '+label(pick,n)+' in its row lets every region get a seat.';
 if(s.marks.has(pick))reason='Check the × on '+label(pick,n)+'. '+reason;
 return {i:pick,text:reason};
}
// Find one straight, safe stroke. An outlined correct seat excludes its line
// even before the player places it. Never treat player notes as proof.
function exclusionPath(s,pick){
 const {n,grid,seats,marks,flags}=s;
 let best={path:[],rule:''};
 function consider(line,rule){
  let run=[];
  for(const i of line){
   if(i===pick||seats.has(i)||marks.has(i)||flags.has(i)){run=[];continue}
   run.push(i);
   if(run.length>best.path.length)best={path:[...run],rule};
  }
 }
 const indexes=Array.from(grid.keys());
 for(const anchor of [pick,...seats]){
  const row=Math.floor(anchor/n),col=anchor%n,at=label(anchor,n);
  consider(indexes.slice(row*n,row*n+n),'One seat in row '+(row+1)+'.');
  consider(indexes.filter(i=>i%n===col),'One seat in column '+at[0]+'.');
  // Region and diagonal exclusions may be disjoint. Never drag across a gap.
  if(!best.path.length)for(const i of indexes){
   if(grid[i]===grid[anchor])consider([i],'Same colour as '+at+'.');
   else if(Math.abs(i%n-col)===1&&Math.abs(Math.floor(i/n)-row)===1)
    consider([i],'It touches '+at+' diagonally.');
   if(best.path.length)break;
  }
 }
 return best;
}
function guidedHint(s){
 const seat=help(s);
 if(!seat)return null;
 const {path,rule}=exclusionPath(s,seat.i);
 if(!path.length)return {...seat,path};
 const target=label(seat.i,s.n),from=label(path[0],s.n),to=label(path.at(-1),s.n);
 const text=(s.marks.has(seat.i)?'Check the × on '+target+'. ':target+' fits. ')+rule+' '+
   (path.length===1?'Mark × on '+from+'.':'Drag '+from+' to '+to+' to mark ×.');
 return {...seat,text,path};
}
export function hint(s){
 if(s.practice||s.won||!s.lives||!s.budget.hints||s.hint)return false;
 s.hint=guidedHint(s);if(!s.hint)return false;
 if(s.hint.path.length)s.mode='exclude';
 s.budget.hints--;return true;
}
export function undo(s){
 if(!canUndo(s))return false;
 const {i,mark,flag}=s.error;
 if(!s.seats.has(i)&&!s.marks.has(i)&&!s.flags.has(i)){
  if(mark)s.marks.add(i);
  if(flag!==undefined)s.flags.set(i,flag);
 }
 s.error=null;s.lives++;s.budget.undo=false;s.mode='exclude';return true;
}
function seat(s,i){
 s.seats.add(i);s.flags.delete(i);s.marks.delete(i);s.hint=null;s.mode='exclude';
 if(s.seats.size===s.n&&inspect(s.grid,[...s.seats]).state==='completed'){
  s.won=true;s.guide=0;
  if(s.practice)return;
  if(s.p.cleared+1===s.level){
   s.firstClear=true;s.p.cleared=s.level;s.p.collection=collectionFor(s.p);s.p.current=Math.min(s.level+1,LIMIT);
  }
 }
}
export function superhero(s){
 if(!canHero(s))return false;
 const i=(s.hint||help(s))?.i;
 if(i===undefined)return false;
 s.heroUsed=true;s.heroSeat=i;
 if(s.drill){s.revealed=i;s.guide=2}
 else s.p.spent++;
 seat(s,i);return i;
}
// A stroke never consumes a heart or overwrites a seat or a coloured flag.
export function strokeMark(s,i,erase){
 if(!validIndex(i,s.grid.length)||s.won||!s.lives||s.seats.has(i)||s.flags.has(i))return false;
 if(s.practice){
  if(erase||s.mode!=='exclude'||lesson(s)?.tile!==i)return false;
  return move(s,i)==='mark';
 }
 if(erase)return s.marks.delete(i);
 if(s.marks.has(i))return false;
 s.marks.add(i);return true;
}
export function move(s,i){
 if(s.practice&&lesson(s)?.tile!==i)return 'none';
 const result=applyMove(s,i);
 if(s.practice&&result!=='none')advanceLesson(s);
 return result;
}
function applyMove(s,i){
 if(!validIndex(i,s.grid.length)||s.seats.has(i)||s.won||s.lives===0)return 'none';
 if(s.mode==='exclude'){
  if(s.marks.has(i))s.marks.delete(i);
  else {s.flags.delete(i);s.marks.add(i)}
  return 'mark';
 }
 if(s.mode==='flag'){
  s.marks.delete(i);
  if(s.flags.get(i)===s.p.colour)s.flags.delete(i);else s.flags.set(i,s.p.colour);
  return 'flag';
 }
 if(s.mode!=='place')return 'none';
 s.mode='exclude';
 if(!s.solution.includes(i)){
  s.error={i,mark:s.marks.has(i),flag:s.flags.get(i)};
  s.marks.delete(i);s.flags.delete(i);s.lives--;return 'mistake';
 }
 seat(s,i);return s.won?'win':'seat';
}


// Snapshot only an unfinished attempt. Recompute the grid, solution and all hint copy on load.
export function checkpoint(s){
 const {level,lives,seats,marks,flags,error,mode,hint,heroUsed,budget,guide}=s;
 if(s.standalone||(s.practice&&s.p.journey!=='tutorial'))return;
 const target=s.practice?'practiceSave':'saved';
 s.p[target]=s.won||!lives?null:{level,lives,...(s.original?{original:true}:{}),seats:[...seats],marks:[...marks],flags:[...flags],
  error:error&&{...error},mode,hint:!!hint,heroUsed,...(s.heroSeat!==null?{heroSeat:s.heroSeat}:{}),budget:{...budget},guide};
}
export function resume(p){
 const d=p.saved;
 return hydrate(attempt(p,p.current,d?.original===true),d);
}
function hydrate(s,d){
 const p=s.p;
 if(!d||d.level!==s.level)return s;
 const ok=i=>validIndex(i,s.grid.length);
 if(!validIndex(d.lives-1,3)||!Number.isInteger(d.lives)||!validIndex(d.guide,lessons.length+1)||
   (s.practice!==(d.guide>0))||!['exclude','place','flag'].includes(d.mode)||
   !validIndex(d.budget?.hints,4)||typeof d.budget.undo!=='boolean'||typeof d.heroUsed!=='boolean'||
   typeof d.hint!=='boolean'||(d.hint&&d.budget.hints===3))return s;
 if(![d.seats,d.marks,d.flags].every(a=>Array.isArray(a)&&a.length<=s.grid.length)||
   d.seats.length>=s.n||!d.seats.every(i=>s.solution.includes(i))||!d.marks.every(ok)||
   !d.flags.every(a=>Array.isArray(a)&&a.length===2&&ok(a[0])&&validIndex(a[1],4)))return s;
 if(d.heroUsed&&(s.practice||p.cleared<HERO_START-1||!p.spent||!d.seats.length))return s;
 const used=[...d.seats,...d.marks,...d.flags.map(a=>a[0])];
 if(new Set(used).size!==used.length)return s;
 const e=d.error;
 if(e!==null&&(!e||!ok(e.i)||s.solution.includes(e.i)||typeof e.mark!=='boolean'||
   (e.flag!==undefined&&(!validIndex(e.flag,4)||e.mark))||d.lives===3))return s;
 if(!e&&d.lives<3&&d.budget.undo)return s;
 s.seats=new Set(d.seats);s.marks=new Set(d.marks);s.flags=new Map(d.flags);
 s.budget={hints:d.budget.hints,undo:d.budget.undo};
 s.error=e&&{i:e.i,mark:e.mark,flag:e.flag};
 s.lives=d.lives;s.guide=d.guide;s.mode=d.mode;s.heroUsed=d.heroUsed;
 // Older snapshots have no heroSeat. Preserve their balance and all seats.
 if(s.heroUsed&&s.level>=HERO_START&&s.seats.has(d.heroSeat))s.heroSeat=d.heroSeat;
 if(d.hint)s.hint=guidedHint(s);
 return s;
}
