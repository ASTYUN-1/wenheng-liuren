// Codex run persistence, not a second professional workflow. No host authentication here.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {randomUUID,createHash} from 'node:crypto';
export const sha=x=>createHash('sha256').update(x).digest('hex');
export const json=async p=>JSON.parse((await fs.readFile(p,'utf8')).replace(/^\uFEFF/,''));
export const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export const fingerprint=v=>sha(canonical(v));
export const now=()=>new Date().toISOString();
export function reject(code){throw Error('LIUREN_CODEX: '+code);}
export async function atomic(p,value){
 const tmp=p+'.'+randomUUID()+'.tmp';await fs.writeFile(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});await fs.rename(tmp,p);
}
export async function ordinary(p){if((await fs.lstat(p)).isSymbolicLink()||await fs.realpath(p)!==p)reject('LINKED_STATE_PATH');}
// A dead process may leave a lock. Never expire a live/unknown lock by elapsed time.
export async function locked(dir,fn){
 await ordinary(dir);const lock=path.join(dir,'.lock'),guard=path.join(dir,'.lock-release'),token=randomUUID();let held=false;
 async function releaseOwner(expected){
  let handle;
  for(let n=0;n<3000;n++){
   try{handle=await fs.open(guard,'wx');break;}catch(e){if(e.code!=='EEXIST')throw e;await new Promise(r=>setTimeout(r,10));}
  }
  if(!handle)reject('LOCK_RELEASE_RECOVERY_REQUIRED');
  try{
   // Release/reclaim share an OUTSIDE guard: no one adds files to a directory being removed.
   const current=await json(path.join(lock,'owner.json')).catch(e=>{if(e.code==='ENOENT'||e instanceof SyntaxError)return null;throw e;});
   if(current?.token===expected.token){await fs.unlink(path.join(lock,'owner.json'));await fs.rmdir(lock);}
  }finally{await handle.close();await fs.unlink(guard);}
 }
 const owner={pid:process.pid,host:os.hostname(),token};
 for(let n=0;n<3000;n++){
  try{await fs.mkdir(lock);held=true;await fs.writeFile(path.join(lock,'owner.json'),JSON.stringify(owner),{flag:'wx'});break;}
  catch(e){
   if(held){await fs.rmdir(lock).catch(()=>{});throw e;}
   if(e.code!=='EEXIST')throw e;
   try{await ordinary(lock);}catch(err){if(err.code==='ENOENT')continue;throw err;}
   let previous;try{previous=await json(path.join(lock,'owner.json'));}catch(err){if(err.code!=='ENOENT'&&!(err instanceof SyntaxError))throw err;}
   if(previous?.token&&previous.host===os.hostname()&&Number.isInteger(previous.pid)&&previous.pid>0){
    let dead=false;try{process.kill(previous.pid,0);}catch(err){dead=err.code==='ESRCH';}
    if(dead){
     await releaseOwner(previous);
    }
   }
   await new Promise(r=>setTimeout(r,10));
  }
 }
 if(!held)reject('STATE_LOCK_BUSY_OR_RECOVERY_REQUIRED');
 try{return await fn();}finally{await releaseOwner(owner);}
}
export function taskIdentity(packet,original,version){
 const normalize=s=>s.normalize('NFKC').replace(/\s+/gu,' ').trim();
 // Raw user messages can gain background without changing the requested event.
 // Preserve both source forms in full identity; admit by structured event/question identity.
 const normalizedOriginal=normalize(original),objective={chart_sha256:fingerprint(packet.chart.facts),
  questions:packet.questions.map(({id,text,domain,subject,deadline,success_criteria,tasks,actor_entity_id})=>({id,text:normalize(text),domain,subject,deadline,success_criteria,tasks,actor_entity_id})),
  routes:packet.input_review?.questions.map(({question_id,route})=>({question_id,route})),professional:version};
 const background={facts:packet.facts,entities:packet.entities,observations:packet.observations,unknowns:packet.unknowns,stages:packet.questions.map(({id,stage})=>({id,stage}))};
 return {objective_sha256:fingerprint(objective),chart_sha256:objective.chart_sha256,background_sha256:fingerprint(background),full_task_sha256:fingerprint({objective,background,original_question:normalizedOriginal}),normalized_original_sha256:sha(normalizedOriginal),original_sha256:sha(original),objective};
}
export function reportBinding(state){
 const r=state.current_report;if(!r)reject(state.recheck?'RECHECK_REPORT_MISSING':'REPORT_MISSING');
 return {task_id:state.logical_task_id,report_id:r.report_id,report_sha256:r.report_sha256,report_version:r.report_version,recheck_generation:state.recheck_generation};
}
export const sameBinding=(a,b)=>a&&b&&canonical(a)===canonical(b);
