import {createHash} from 'node:crypto';

export const DEFAULT_CONTEXT_POLICY=Object.freeze({maxBytes:65536,maxEntries:48,readPageBytes:4096});
const json=v=>JSON.stringify(v??null);
export const utf8Bytes=v=>Buffer.byteLength(typeof v==='string'?v:json(v),'utf8');
export const contentHash=v=>createHash('sha256').update(json(v)).digest('hex');
export function contextPolicy(value={}){
 const p={...DEFAULT_CONTEXT_POLICY,...value};
 if(Object.keys(value).some(k=>!Object.hasOwn(DEFAULT_CONTEXT_POLICY,k))||!Number.isInteger(p.maxBytes)||p.maxBytes<16384||p.maxBytes>1048576||!Number.isInteger(p.maxEntries)||p.maxEntries<1||p.maxEntries>200||!Number.isInteger(p.readPageBytes)||p.readPageBytes<256||p.readPageBytes>4096)throw Object.assign(new Error('COGNITIVE_RUNTIME: INVALID_CONTEXT_POLICY'),{code:'INVALID_CONTEXT_POLICY'});
 return p;
}
function prefix(text,bytes){let n=Math.min(text.length,bytes);while(utf8Bytes(text.slice(0,n))>bytes)n--;if(n&&/[\uD800-\uDBFF]/.test(text[n-1]))n--;return text.slice(0,n);}
export function compact(value,limit,readRef){
 if(utf8Bytes(json(value))<=limit)return structuredClone(value);
 return {omitted:true,bytes:utf8Bytes(json(value)),sha256:contentHash(value),preview:prefix(json(value),Math.max(0,Math.floor((limit-300)/6))),readRef};
}
export function readPage(value,inputs,policy){
 const text=json(value),offset=inputs.offsetBytes??0,max=inputs.maxBytes??policy.readPageBytes,total=utf8Bytes(text);
 if(!Number.isInteger(offset)||offset<0||offset>total||!Number.isInteger(max)||max<1||max>policy.readPageBytes)throw Object.assign(new Error('COGNITIVE_RUNTIME: INVALID_READ_PAGE'),{code:'INVALID_READ_PAGE'});
 const buf=Buffer.from(text);if(offset<total&&(buf[offset]&0xc0)===0x80)throw Object.assign(new Error('COGNITIVE_RUNTIME: INVALID_READ_PAGE_BOUNDARY'),{code:'INVALID_READ_PAGE_BOUNDARY'});
 let end=Math.min(total,offset+max);while(end>offset&&end<total&&(buf[end]&0xc0)===0x80)end--;
 if(end===offset&&end<total)throw Object.assign(new Error('COGNITIVE_RUNTIME: READ_PAGE_TOO_SMALL'),{code:'READ_PAGE_TOO_SMALL'});
 return {page:{text:buf.subarray(offset,end).toString('utf8'),offsetBytes:offset,nextOffsetBytes:end<total?end:null,totalBytes:total,sha256:contentHash(value),complete:end===total}};
}
export function projectContext(state,{policy,professional,operations,legalActions,capabilities,elapsedMs}){
 const s=state,all=Object.values(s.entries),indexRef=(section,extra={})=>({operation:'read_index',target:section,inputs:{cursor:0,limit:8,...extra}});
 const counts={entries:all.length,byKind:{},invalidated:all.filter(e=>e.status!=='valid').length,unresolvedDisputes:all.filter(e=>e.kind==='dispute'&&e.status==='valid'&&e.content?.status!=='resolved').length,questions:s.questions.length,unresolvedQuestions:s.questions.filter(q=>q.status!=='resolved').length,pendingObligations:s.obligations.filter(o=>o.status!=='fulfilled').length};
 for(const e of all)counts.byKind[e.kind]=(counts.byKind[e.kind]??0)+1;
 const affected=new Set(s.events.slice(-8).filter(e=>e.type==='dependencies_invalidated').flatMap(e=>e.ids??[]));
 const latest=new Set([s.lastResult?.result?.entryId,s.lastResult?.result?.entry?.id]);
 const score=e=>(e.kind==='dispute'&&e.status==='valid'&&e.content?.status!=='resolved'?100:0)+(e.kind==='judgment'&&e.status==='valid'?110:0)+(affected.has(e.id)?80:0)+(latest.has(e.id)?70:0)+(['question','hypothesis'].includes(e.kind)?40:0);
 const ranked=all.map((e,i)=>({e,i})).sort((a,b)=>score(b.e)-score(a.e)||b.i-a.i).map(x=>x.e);
 const entries=ranked.slice(0,policy.maxEntries).map(e=>({id:e.id,kind:e.kind,version:e.version,status:e.status,sha256:contentHash(e),content:compact(e.content,900,{operation:'read_entry',target:e.id}),dependsOn:compact(e.dependsOn,700,{operation:'read_entry',target:e.id}),readRef:{operation:'read_entry',target:e.id,inputs:{offsetBytes:0,maxBytes:policy.readPageBytes}}}));
 const resultRef={operation:'read_result',target:s.lastResult?.actionId??'none',inputs:{offsetBytes:0,maxBytes:policy.readPageBytes}};
 const c={schema:'liuren-cognitive-context-v2',id:s.id,version:s.version,mode:s.mode,phase:s.phase,
  packet:{version:s.packet.version,sha256:s.packet.sha256,summary:compact(s.packet.summary,2200,{operation:'read_packet',target:'packet'}),fullReadOperation:'read_packet'},binding:compact(s.binding,1400,{operation:'read_index',target:'binding'}),
  entries,currentJudgments:entries.filter(e=>e.kind==='judgment'&&e.status==='valid'),obligations:compact(s.obligations,4200,indexRef('obligations')),questions:compact(s.questions,3600,indexRef('questions')),
  invalidated:compact(all.filter(e=>e.status!=='valid').map(e=>e.id),1500,indexRef('entries',{status:'invalidated'})),recentEvents:s.events.slice(-8).map(e=>({seq:e.seq,type:e.type,operation:e.operation??null,actionId:e.actionId??null})),
  lastResult:compact(s.lastResult,10000,resultRef),host:compact(s.host,2200,{operation:'read_index',target:'host'}),pendingHost:compact(s.pendingHost,1600,{operation:'read_index',target:'pendingHost'}),termination:compact(s.termination,1200,{operation:'read_index',target:'termination'}),
  budget:{limits:s.budget,usage:s.metrics,elapsedMs},legalActions,operations,capabilities:compact(capabilities,2000,indexRef('capabilities')),professional:compact(professional,6000,{operation:'read_professional',target:'professional',inputs:{offsetBytes:0,maxBytes:policy.readPageBytes}}),
  contextProjection:{policy,counts,includedEntries:entries.length,omittedEntries:all.length-entries.length,entryIndex:indexRef('entries'),currentJudgmentIndex:indexRef('entries',{kind:'judgment',status:'valid'}),unresolvedCounterevidenceIndex:indexRef('entries',{kind:'dispute',unresolvedOnly:true}),unresolvedQuestionsIndex:indexRef('questions',{unresolvedOnly:true}),notice:'Automatic context is a budgeted projection. Omitted or summarized evidence still exists, including counterevidence. Page through indexes and read versioned entries, packet, materials, professional record or result references before judging sufficiency.'},professionalReview:'Structure checks do not establish professional sufficiency.'};
 const size=()=>utf8Bytes(json(c));
 while(size()>policy.maxBytes&&c.entries.length){c.entries.pop();c.currentJudgments=c.entries.filter(e=>e.kind==='judgment'&&e.status==='valid');c.contextProjection.includedEntries=c.entries.length;c.contextProjection.omittedEntries=all.length-c.entries.length;}
 if(size()>policy.maxBytes){for(const key of ['lastResult','professional','obligations','questions','host','pendingHost','termination','invalidated']){const ref=key==='lastResult'?resultRef:key==='invalidated'?indexRef('entries',{status:'invalidated'}):{operation:key==='professional'?'read_professional':'read_index',target:key,inputs:{offsetBytes:0,maxBytes:policy.readPageBytes}};c[key]=compact(c[key],700,ref);if(size()<=policy.maxBytes)break;}}
 // This final guard fails closed; no oversized automatic decision request can escape.
 if(size()>policy.maxBytes)throw Object.assign(new Error('COGNITIVE_RUNTIME: CONTEXT_BUDGET_TOO_SMALL'),{code:'CONTEXT_BUDGET_TOO_SMALL'});
 return c;
}
