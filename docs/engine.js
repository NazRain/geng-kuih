import {layouts} from './layouts.js';

import './characters.js';
import {bahulu} from './story.js';

export const LIMIT=layouts.length;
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
export function freshProgress(seed=0){
 return {seed,cleared:0,current:1,spent:0,sound:true,pattern:false,colour:0,music:true,started:false,saved:null,journey:"intro",practiceSave:null,collection:[]};
}
export function readProgress(text,seed){
 const p=freshProgress(seed);
 try{
  const d=JSON.parse(text);
  if(!d||!validIndex(d.cleared,LIMIT+1))return p;
  p.cleared=d.cleared;
  if(Number.isInteger(d.seed))p.seed=d.seed>>>0;
  if(validIndex(d.spent,Math.floor(p.cleared/10)+1))p.spent=d.spent;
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
  if(p.started||p.journey==='meet')p.collection=[bahulu.id];
 }catch{}
 return p;
}
function makeBoard(p,level,grid){
 const check=inspect(grid),practice=level===0;
 if(check.state!=='valid')throw Error('Invalid level');
 return {p,level,practice,budget:{hints:3,undo:true},grid,n:Math.sqrt(grid.length),solution:check.solution,
  world:practice?0:Math.floor((level-1)/100),seats:new Set(),marks:new Set(),flags:new Map(),
  lives:3,error:null,mode:'exclude',hint:null,heroUsed:false,won:false,firstClear:false,reward:false,guide:practice?1:0};
}
export function practice(p,continuing=false){
 if(!p.started&&p.journey!=='meet')p.journey='tutorial';
 const s=makeBoard(p,0,Array.from(PRACTICE_GRID,Number));
 if(continuing&&p.practiceSave?.guide>0)return hydrate(s,p.practiceSave);
 return s;
}
export function attempt(p,level,original=false){
 if(!Number.isInteger(level)||level<1||level>Math.min(p.cleared+1,LIMIT))throw Error('Level locked');
 const old=level===1&&original;
 const s=makeBoard(p,level,old?Array.from(PRACTICE_GRID,Number):boardFor(level,p.seed));
 if(old)s.original=true;
 p.current=level;p.started=true;p.saved=null;p.practiceSave=null;
 p.journey='playing';p.collection=[bahulu.id];
 return s;
}
export function charges(s){return Math.floor(s.p.cleared/10)-s.p.spent}
export function canUndo(s){return !s.won&&s.error!==null&&s.budget.undo}
export function canHero(s){return !s.practice&&!s.won&&s.lives>0&&s.p.cleared>=49&&!s.heroUsed&&charges(s)>0}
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
export function hint(s){
 if(s.won||!s.lives||!s.budget.hints||s.hint)return false;
 s.hint=help(s);if(!s.hint)return false;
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
   s.firstClear=true;s.p.cleared=s.level;s.reward=s.level%10===0;s.p.current=Math.min(s.level+1,LIMIT);
  }
 }
}
export function superhero(s){
 if(!canHero(s))return false;
 const i=(s.hint||help(s))?.i;
 if(i===undefined)return false;
 s.heroUsed=true;s.p.spent++;seat(s,i);return i;
}
export function move(s,i){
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
 if(s.practice&&s.p.journey!=='tutorial')return;
 const target=s.practice?'practiceSave':'saved';
 s.p[target]=s.won||!lives?null:{level,lives,...(s.original?{original:true}:{}),seats:[...seats],marks:[...marks],flags:[...flags],
  error:error&&{...error},mode,hint:!!hint,heroUsed,budget:{...budget},guide};
}
export function resume(p){
 const d=p.saved;
 return hydrate(attempt(p,p.current,d?.original===true),d);
}
function hydrate(s,d){
 const p=s.p;
 if(!d||d.level!==s.level)return s;
 const ok=i=>validIndex(i,s.grid.length);
 if(!validIndex(d.lives-1,3)||!Number.isInteger(d.lives)||!validIndex(d.guide,7)||
   (s.practice!==(d.guide>0))||!['exclude','place','flag'].includes(d.mode)||
   !validIndex(d.budget?.hints,4)||typeof d.budget.undo!=='boolean'||typeof d.heroUsed!=='boolean'||
   typeof d.hint!=='boolean'||(d.hint&&d.budget.hints===3))return s;
 if(![d.seats,d.marks,d.flags].every(a=>Array.isArray(a)&&a.length<=s.grid.length)||
   d.seats.length>=s.n||!d.seats.every(i=>s.solution.includes(i))||!d.marks.every(ok)||
   !d.flags.every(a=>Array.isArray(a)&&a.length===2&&ok(a[0])&&validIndex(a[1],4)))return s;
 if(d.heroUsed&&(s.practice||p.cleared<49||!p.spent||!d.seats.length))return s;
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
 if(d.hint)s.hint=help(s);
 return s;
}
