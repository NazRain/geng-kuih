// Work in fractional grid units. Split a fast swipe at every row and column
// boundary so even a single move event can fill a whole line of small tiles.
export function crossedCells(n,from,to){
 const dx=to.x-from.x,dy=to.y-from.y;
 const cuts=[0,1];
 for(let i=0;i<=n;i++){
  const tx=(i-from.x)/dx,ty=(i-from.y)/dy;
  if(tx>0&&tx<1)cuts.push(tx);
  if(ty>0&&ty<1)cuts.push(ty);
 }
 cuts.sort((a,b)=>a-b);
 const result=[];
 for(let k=1;k<cuts.length;k++){
  if(cuts[k]-cuts[k-1]<1e-8)continue; // Merely touching a corner doesn't mark its neighbours.
  const t=(cuts[k]+cuts[k-1])/2;
  const col=Math.floor(from.x+t*dx),row=Math.floor(from.y+t*dy);
  if(row>=0&&row<n&&col>=0&&col<n)result.push(row*n+col);
 }
 return result;
}

const DOUBLE_MS=350;
export function bindGestures(board,{current,tap,place,paint,finish}){
 let active=null,last=null;
 function reset(){
  const stroke=active;
  active=null;last=null;
  if(stroke?.changed&&stroke.game===current())finish(stroke.erase,stroke.changed);
 }
 function down(e){
  if(e.isPrimary===false){reset();return}
  if(e.button!==0||active)return;
  const game=current(),cell=e.target.closest('button.cell');
  if(!game||!cell||cell.disabled){last=null;return}
  const i=Number(cell.dataset.i),n=game.n;
  const first=board.firstElementChild.getBoundingClientRect();
  const end=board.lastElementChild.getBoundingClientRect();
  const sx=n/(end.right-first.left),sy=n/(end.bottom-first.top);
  const point=event=>({x:(event.clientX-first.left)*sx,y:(event.clientY-first.top)*sy});
  // Capture on the stable grid, even when a drag disables the starting
  // lesson tile or passes over a seated character.
  try{board.setPointerCapture(e.pointerId)}catch{} // Synthetic events and older browsers.
  active={game,id:e.pointerId,i,n,point,prev:point(e),x:e.clientX,y:e.clientY,
   erase:game.marks.has(i),drag:false,changed:0,visited:new Set()};
 }
 function trace(e){
  const p=active;
  if(!p||e.pointerId!==p.id)return;
  if(p.game!==current())return reset();
  const next=p.point(e);
  if(!p.drag){
   const threshold=e.pointerType==='touch'?8:4;
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<threshold)return;
   if(Math.floor(next.x)===p.i%p.n&&Math.floor(next.y)===Math.floor(p.i/p.n))return;
   last=null;p.drag=true;
  }
  const path=crossedCells(p.n,p.prev,next);
  p.prev=next;
  const fresh=path.filter(i=>!p.visited.has(i));
  for(const i of fresh)p.visited.add(i);
  if(fresh.length)p.changed+=paint(fresh,p.erase);
 }
 function up(e){
  if(!active||e.pointerId!==active.id)return;
  trace(e);
  const p=active;
  if(!p||p.drag)return reset();
  active=null;
  const {game,i}=p;
  if(game.seats.has(i)){last=null;return}
  const prior=last;
  last=null;
  if(prior&&prior.game===game&&prior.i===i&&prior.type===e.pointerType&&
     prior.guide===game.guide&&e.timeStamp-prior.time<=DOUBLE_MS){
   // The Place tool already acted on the first tap, even if the seat was wrong.
   if(prior.mode!=='place')place(i,prior);
   return;
  }
  // Give single taps immediate feedback. Remember the original note so Undo
  // can restore it if this becomes a two-tap placement.
  last={game,i,guide:game.guide,mode:game.mode,type:e.pointerType,time:e.timeStamp,
   mark:game.marks.has(i),flag:game.flags.get(i)};
  tap(i);
 }
 board.addEventListener('pointerdown',down);
 board.addEventListener('pointermove',e=>{
  if(!active)return;
  for(const sample of e.getCoalescedEvents?.()||[])trace(sample);
  trace(e);
 });
 board.addEventListener('pointerup',up);
 const cancel=e=>{if(active?.id===e.pointerId)reset()};
 board.addEventListener('pointercancel',cancel);
 board.addEventListener('lostpointercapture',cancel);
 board.addEventListener('contextmenu',e=>e.preventDefault());
 // Pointer input was handled on release. Native keyboard and assistive
 // activations still use click, and browsers without Pointer Events can too.
 board.addEventListener('click',e=>{if(e.detail&&window.PointerEvent)e.stopPropagation()});
 window.addEventListener('blur',reset);
 window.addEventListener('resize',reset);
 document.addEventListener('visibilitychange',reset);
 return reset;
}
