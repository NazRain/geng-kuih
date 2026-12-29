// File format and browser storage are versioned independently. The slot also
// keeps test saves separate from player saves, even on the same device.
import {readProgress,resume,practice,checkpoint,HERO_START} from './engine.js';

const FORMAT=1, MAX_BYTES=64*1024;
export class BackupError extends Error {}
function requireValid(ok){
 if(!ok)throw new BackupError('Choose a valid Geng Kuih backup (.json).');
}

function equalData(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalData(a[k],b[k]));
}

// readProgress is forgiving of damaged browser data. An imported file must
// instead survive a round trip through the real board rules without data loss.
function validated(data){
 requireValid(data&&Number.isInteger(data.seed)&&data.seed===(data.seed>>>0));
 const p=readProgress(JSON.stringify(data),0);
 requireValid(!p.heroTrained||p.cleared>=HERO_START-1);
 if(p.saved){
  const s=resume(p);
  requireValid(!s.heroUsed||s.level>=HERO_START);
  checkpoint(s);
 }else if(p.practiceSave){
  const savedMode=p.practiceSave.mode;
  const s=practice(p,true);
  // The tutorial switches from Flag to Exclude when it resumes the next step.
  if(s.guide===4&&savedMode==='flag')s.mode='flag';
  checkpoint(s);
 }
 const clean=JSON.parse(JSON.stringify(p));
 requireValid(equalData(clean,data));
 return clean;
}

function snapshotFor(progress,slot,now){
 return {slot,format:FORMAT,createdAt:now.toISOString(),progress:validated(JSON.parse(JSON.stringify(progress)))};
}

export function makeBackup(progress,slot,now=new Date()){
 const createdAt=now.toISOString();
 const text=JSON.stringify(snapshotFor(progress,slot,now),null,2);
 const name='Geng-Kuih-'+(slot.includes(':dev:')?'Test-':'')+createdAt.slice(0,19).replace(/:/g,'-')+'Z.json';
 return {name,blob:new Blob([text],{type:'application/json'})};
}

export async function readBackup(file,slot){
 if(file.size>MAX_BYTES)throw new BackupError('That file is too large. Choose a Geng Kuih backup under 64 KB.');
 requireValid(file.size>0);
 let data;
 try{data=JSON.parse(await file.text())}catch{requireValid(false)}
 return unpack(data,slot);
}

function unpack(data,slot){
 requireValid(data?.slot===slot&&Number.isInteger(data.format));
 if(data.format!==FORMAT)throw new BackupError('This backup format isn’t supported by this version of Geng Kuih.');
 const date=new Date(data.createdAt);
 requireValid(Number.isFinite(date.getTime())&&data.createdAt===date.toISOString());
 return {date,progress:validated(data.progress)};
}

// Detect copy/paste mistakes. This checksum is not a signature or a password.
function checksum(text){
 let a=1,b=0;
 for(let i=0;i<text.length;i++){
  a=(a+text.charCodeAt(i))%65521;
  b=(b+a)%65521;
 }
 return (b*65536+a).toString(16).padStart(8,'0');
}

export function makeBackupCode(progress,slot,now=new Date()){
 const bytes=new TextEncoder().encode(JSON.stringify(snapshotFor(progress,slot,now)));
 const encoded=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 return 'GK1.'+encoded+'.'+checksum(encoded);
}

export function readBackupCode(value,slot){
 try{
  requireValid(typeof value==='string'&&value.length<=MAX_BYTES);
  const match=/^GK1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(value.replace(/\s/g,''));
  requireValid(match&&checksum(match[1])===match[2]);
  const binary=atob(match[1].replaceAll('-','+').replaceAll('_','/'));
  const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
  return unpack(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),slot);
 }catch{
  throw new BackupError('Check the code and paste the whole Geng Kuih backup again. Your progress is unchanged.');
 }
}
