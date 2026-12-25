// One active scene. All its portraits share a motion preference and a small clip cache.
const clips=new Map([
 ['lulu.webp','lulu-jump'],['lapis.webp','lapis-wink'],
 ['onde.webp','onde-hop'],['karipap.webp','karipap-kick']
]);
const allowed=new Set([...clips.values(),'kopi-victory','kopi-wave','kopi-hint','super-kopi','super-cheer']);
export const clipFor=who=>clips.get(who.art);
export function createVictoryMotion({
 fetcher=(...args)=>fetch(...args),
 media=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),
 makeURL=b=>URL.createObjectURL(b),revokeURL=u=>URL.revokeObjectURL(u)
}={}){
 const cache=new Map();
 let active;
 function release(track){
  if(!track.url)return;
  const {portrait,url,original}=track;
  track.url=null;
  portrait.onerror=null;
  if(portrait.isConnected&&original)portrait.src=original;
  revokeURL(url);
 }
 function stop(){
  const scene=active;active=null;if(!scene)return;
  const {preference,change,tracks}=scene;
  if(preference?.removeEventListener)preference.removeEventListener('change',change);
  else preference?.removeListener?.(change);
  tracks.forEach(release);
 }
 function load(id){
  if(!cache.has(id))cache.set(id,Promise.resolve()
   .then(()=>fetcher(new URL('./motion/'+id+'.svg',import.meta.url)))
   .then(r=>{if(!r.ok)throw Error('motion unavailable');return r.blob()})
   .catch(e=>{cache.delete(id);throw e}));
  return cache.get(id);
 }
 async function animate(scene,track){
  const {portrait,id}=track;
  function fallback(){
   if(active!==scene||track.failed)return;
   track.failed=true;
   if(track.url)cache.delete(id);
   release(track);
   if(scene.tracks.every(t=>t.failed))stop();
  }
  try{
   const blob=await load(id);
   if(active!==scene)return;
   if(scene.preference?.matches||globalThis.document?.hidden)return stop();
   if(!portrait.isConnected)return fallback();
   track.url=makeURL(blob);
   portrait.onerror=fallback;
   portrait.src=track.url;
  }catch{fallback()}
 }
 function playGroup(entries){
  const tracks=entries.filter(({portrait,id})=>portrait?.isConnected&&allowed.has(id))
   .map(({portrait,id})=>({portrait,id}));
  if(active&&tracks.length===active.tracks.length&&tracks.every(({portrait,id},i)=>
   active.tracks[i].portrait===portrait&&active.tracks[i].id===id))return active.ready;
  stop();
  if(!tracks.length||globalThis.document?.hidden)return;
  const preference=media();
  if(preference?.matches)return;
  for(const track of tracks)track.original=track.portrait.src;
  const scene={tracks,preference};active=scene;
  scene.change=()=>{if(preference.matches&&active===scene)stop()};
  if(preference?.addEventListener)preference.addEventListener('change',scene.change);
  else preference?.addListener?.(scene.change);
  // Independent loading keeps the other portraits moving if one clip fails.
  scene.ready=Promise.all(tracks.map(track=>animate(scene,track)));
  return scene.ready;
 }
 function play(portrait,id='lulu-jump'){return playGroup([{portrait,id}])}
 return {play,playGroup,stop};
}
