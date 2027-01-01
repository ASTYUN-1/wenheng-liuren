import {atomic,locked,ordinary,taskIdentity,fingerprint,now,reject,reportBinding,sameBinding} from './liuren-codex-state.mjs';
import {chartQuery} from './liuren-chart-view.mjs';
import {createStrengthAIView} from './liuren-cognitive-professional/index.mjs';
// Codex host adapter. Reuses current chart, source and packet implementations.
// No model API or OpenCode session/database mutation. Strength uses shared tools.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {savePacket,loadPacket,PAGE_SIZE} from './liuren-adjudication-files.mjs';
import {readBoundReference,boundMethodToolsEnabled} from './liuren-core-handoff.mjs';
import {compute,requestNeedsChart} from './liuren-deterministic-io.mjs';
import {resolveChartArchive} from './liuren-adjudication-files.mjs';
import {checkSubmission,reportMarkdown} from './liuren-adjudication-output.mjs';
import {audited,checkAudit,checkDeliveryReview,checkRecheckFindings,AUDIT_GUIDE,REVIEW_CHECKS,receiptRows} from './liuren-consistency-audit.mjs';

export const ROOT=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const RUNS=path.join(ROOT,'output/codex-liuren');
const sha=x=>createHash('sha256').update(x).digest('hex');
const readJSON=async p=>JSON.parse((await fs.readFile(p,'utf8')).replace(/^\uFEFF/,''));
const emit=x=>process.stdout.write(JSON.stringify(x,null,2)+'\n');
const fail=m=>{throw new Error('LIUREN_CODEX: '+m);};
const writeJSON=(p,x)=>fs.writeFile(p,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const MODEL={model:'gpt-6.1-sol',reasoning_effort:'high',fork_turns:'none'};

export async function status(root=ROOT){
 const pointer=await readJSON(path.join(root,'.opencode/liuren-active.json'));
 if(!/^runtime\/liuren\/[A-Za-z0-9_-]+$/.test(pointer.runtime))fail('invalid active runtime');
 const manifest=await readJSON(path.join(root,pointer.runtime,'manifest.json')),mismatches=[];
 const identity='{'+Object.keys(manifest.files).sort().map(k=>JSON.stringify(k)+': '+JSON.stringify(manifest.files[k])).join(', ')+'}';
 if(pointer.release!==manifest.release||pointer.methodVersion!==manifest.version||sha(identity)!==manifest.version)mismatches.push('active pointer/manifest identity');
 for(const [file,expected] of Object.entries(manifest.files)){
  const target=path.resolve(root,pointer.runtime,file);
  if(!target.startsWith(path.resolve(root,pointer.runtime)+path.sep))fail('manifest path escapes runtime');
  try{if(sha(await fs.readFile(target))!==expected)mismatches.push(file);}catch{mismatches.push(file);}
 }
 for(const [file,expected] of Object.entries(pointer.workflowImplementation??{})){
  try{if(sha(await fs.readFile(path.join(root,file)))!==expected)mismatches.push(file);}catch{mismatches.push(file);}
 }
 for(const [file,expected] of Object.entries(pointer.files??{})){
  try{if(sha(await fs.readFile(path.join(root,'.opencode/skills',file)))!==expected)mismatches.push('skill:'+file);}catch{mismatches.push('skill:'+file);}
 }
 for(const [key,item] of Object.entries(pointer.localModuleOverrides??{})){
  const target=path.resolve(root,item.file);
  if(key!=='daliuren-paipan'||!manifest.modules[key]||!target.startsWith(path.resolve(root)+path.sep)){mismatches.push('operation:'+key);continue;}
  try{if(sha(await fs.readFile(target))!==item.sha256)mismatches.push('operation:'+key);}catch{mismatches.push('operation:'+key);}
 }
 for(const [file,expected] of Object.entries(pointer.bookRetrieval?.files??{})){
  try{if(sha(await fs.readFile(path.join(root,file)))!==expected)mismatches.push('book:'+file);}catch{mismatches.push('book:'+file);}
 }
 return {schema:'liuren-codex-status-v1',ready:mismatches.length===0,
  root,release:pointer.release,runtime:pointer.runtime,method_version:pointer.methodVersion,
  adjudicator:MODEL,native_subagent_required:true,mismatches,
  domains:Object.keys(manifest.modules).filter(k=>manifest.modules[k].file.startsWith('domains/')),
  modules:Object.keys(manifest.modules),professional_content_changed:Boolean(pointer.confirmedJudgmentPolicy),judgment_policy:pointer.confirmedJudgmentPolicy??null,
  identity_capability:'unavailable-in-cli',workflow_ready:false,
  note:'ready checks local files only. CLI has no attested caller/dispatch adapter; identity-sensitive actions fail closed. No accuracy claim.'};
}
async function runContext(run){
 if(typeof run!=='string')fail('run is required');
 const base=await fs.realpath(RUNS),dir=path.resolve(run);
 if(path.dirname(dir)!==base||!/^codex-[a-f0-9-]{36}$/.test(path.basename(dir))||await fs.realpath(dir)!==dir)fail('invalid run directory');
 const record=await readJSON(path.join(dir,'run.json'));
 if(!['liuren-codex-run-v1','liuren-codex-run-v2'].includes(record.schema))fail('invalid run manifest');
 const loaded=await loadPacket(ROOT,record.packet_ref);
 if(loaded.envelope.parent_session_id!==record.owner)fail('packet owner differs');
 if(sha(record.adjudicator_prompt)!==record.adjudicator_prompt_sha256)fail('role prompt changed');
 return {dir,record,loaded};
}
function spawnMessage(dir){
 return `你是本次大六壬独立裁决子智能体。仅执行本任务，不再派子智能体。工作目录：${ROOT}。本任务run：${dir}。\n`+
 `使用JSON请求文件调用 node tools/liuren-codex.mjs --request 请求文件。先调用 {"action":"role","run":${JSON.stringify(dir)}} 读取本任务绑定的专业指令与宿主映射；再以 {"action":"read","run":${JSON.stringify(dir)},"page":1,"page_count":1} 读取全部核心，按next_request接续。每次shell读取设置足够输出额度；若出现显示截断，重读补齐，不能把回执当成已读全文。\n`+
 '只使用本任务核心、绑定参考及compute；不读取主会话、其他任务、案例库、经验库或已知答案。主智能体候选可纠正，从完整盘查漏。原书按需查。完整报告写到本run/report-draft.md，再调用submit，成功后只回小回执。不得把内部推理当报告。若role标明transport-test，只验证传输，不作专业占断。';
}
// host is an embedding capability, NEVER read from request JSON, environment or a file.
// No production implementation is available in this Codex CLI. Test adapters are not authentication.
export async function execute(req,host){
 try{return await executeInternal(req,host);}catch(e){
  if(req?.run)try{const {dir}=await runContext(req.run);await fs.appendFile(path.join(dir,'failures.jsonl'),JSON.stringify({at:now(),action:req.action,error:e.message})+'\n');}catch{}
  throw e;
 }
}
async function executeInternal(req,host,inLock=false){
 if(!req||typeof req!=='object'||Array.isArray(req))fail('request object required');
 if(req.action==='status')return status();
 if(req.action==='compute'&&!req.run){
  if(!req.request||typeof req.request.action!=='string')fail('compute requires request.action');
  if(req.request.action==='source')fail('source使用现有materials入口或已绑定任务；不开放任意来源读取');
  let chart;
  if(requestNeedsChart(req.request)){
   if(!req.request.archive)fail('未绑定run的盘面计算须带可信archive');
   chart=(await resolveChartArchive(ROOT,{chart:{source:'Codex main calculation',archive:req.request.archive}})).chart;
  }else if(req.request.archive)fail('此计算不使用archive');
  let value=compute(req.request,chart?.facts,{root:ROOT});
  const active=await readJSON(path.join(ROOT,'.opencode/liuren-active.json'));
  if(req.request.action==='strength'&&active.cognitiveRuntime?.enabled)value={...value,professional_ai_view:createStrengthAIView(chart.facts,req.request.strength,{sourceVersion:active.methodVersion,shensha:chart.engine_context?.shensha_resolution})};
  const folder=path.join(ROOT,'output/liuren-computations');await fs.mkdir(folder,{recursive:true});
  await writeJSON(path.join(folder,randomUUID()+'.json'),{request:req.request,result:value});
  return value;
 }
 if(req.action==='materials'){
  const r=req.request;
  if(!r||!['method','book_search','book_outline','shensha'].includes(r.action))fail('materials supports method/book_search/book_outline/shensha only; no case/experience retrieval');
  return {schema:'liuren-codex-materials-v1',content:execFileSync(process.env.LIUREN_PYTHON??'python',
   ['-X','utf8',path.join(ROOT,'tools/liuren-materials.py'),'--request',JSON.stringify(r)],
   {cwd:ROOT,encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024,windowsHide:true})};
 }
 if(req.action==='packet'){
  const health=await status();if(!health.ready)fail('active implementation mismatch: '+health.mismatches.join(', '));
  if(typeof req.original_question!=='string'||!req.original_question.trim())fail('original_question required');
  const packet=structuredClone(req.packet);if(!packet)fail('packet required');
  packet.input_origin={source_text:req.original_question,source_sha256:sha(req.original_question),source_identity:'supplied by caller; not host-attested'};
  const owner='codex-'+randomUUID(),saved=await savePacket(ROOT,packet,owner),loaded=await loadPacket(ROOT,{file_path:saved.file_path,sha256:saved.sha256});
  const cfg=await readJSON(path.join(ROOT,'.opencode/oh-my-opencode-slim.jsonc')),professional=cfg.agents?.['liuren-adjudicator']?.prompt;
  if(typeof professional!=='string'||!professional.trim())fail('missing adjudicator instructions');
  const identity=taskIdentity(loaded.envelope.packet,req.original_question,{method_version:health.method_version,prompt_sha256:sha(professional)});
  let caller=null;if(host)caller=await host.caller();
  if(host&&(!caller?.session_id||caller.role!=='main'))reject('MAIN_IDENTITY_REQUIRED');
  let relation=null,authorization=null;
  if(req.relation){
   const r=req.relation;
   if(!['event_change','time_change','chart_correction','authorized_readjudication'].includes(r.kind)||!/^lt-[a-f0-9]{64}$/.test(r.previous_task_id??''))reject('TASK_RELATION_INVALID');
   const previous=await readJSON(path.join(RUNS,'logical',r.previous_task_id,'admission.json'));
   const old=await readJSON(path.join(RUNS,previous.owner,'state.json'));
   if(!host?.authorizeChange)reject('TASK_CHANGE_AUTHORIZATION_UNAVAILABLE');
   authorization=await host.authorizeChange({relation:r,identity,previous:old});
   if(!authorization?.event_id||!authorization.source||!authorization.quote||!authorization.reason)reject('TASK_CHANGE_SOURCE_REQUIRED');
   if(r.kind==='authorized_readjudication'&&old.status!=='delivered')reject('ORIGINAL_TASK_NOT_TERMINAL');
   if(r.kind==='chart_correction'&&old.identity.chart_sha256===identity.chart_sha256)reject('CORRECTED_CHART_UNCHANGED');
   relation={kind:r.kind,previous_task_id:r.previous_task_id,authorization};
  }
  const key=fingerprint({objective:identity.objective_sha256,...(relation?.kind==='authorized_readjudication'?{authorization_event:authorization.event_id}:{})}),task_id='lt-'+key;
  const registry=path.join(RUNS,'logical'),slot=path.join(registry,task_id);await fs.mkdir(registry,{recursive:true});await ordinary(RUNS);await ordinary(registry);
  let fresh=false;try{await fs.mkdir(slot);fresh=true;}catch(e){if(e.code!=='EEXIST')throw e;}await ordinary(slot);
  return locked(slot,async()=>{
   const admissionFile=path.join(slot,'admission.json');
   if(!fresh){
    let admission;try{admission=await readJSON(admissionFile);}catch(e){if(e.code==='ENOENT')reject('TASK_INITIALIZATION_INCOMPLETE_RECOVERY_REQUIRED');throw e;}
    const {dir}=await runContext(path.join(RUNS,admission.owner));
    return locked(dir,async()=>{
     const state=await readJSON(path.join(dir,'state.json'));
     if(state.main_session_id!==(caller?.session_id??null))reject('TASK_OWNER_MISMATCH');
     const supplement=identity.background_sha256!==state.identity.background_sha256||identity.original_sha256!==state.identity.original_sha256;
     if(supplement){state.supplements??=[];state.supplements.push({at:now(),packet_ref:{file_path:saved.file_path,sha256:saved.sha256},identity,status:'assessment_required_no_dispatch'});await atomic(path.join(dir,'state.json'),state);}
     return {schema:'liuren-codex-packet-v2',logical_task_id:task_id,run:dir,recovered:true,status:state.status,dispatch_allowed:false,background_update:supplement?'assessment_required':null,packet_ref:(await readJSON(path.join(dir,'run.json'))).packet_ref,next_request:{action:'task-status',run:dir}};
    });
   }
   const dir=path.join(RUNS,owner);await fs.mkdir(dir);
   const record={schema:'liuren-codex-run-v2',owner,logical_task_id:task_id,created_at:now(),release:health.release,method_version:health.method_version,
    purpose:req.purpose==='transport-test'?'transport-test':'judgment',requested_adjudicator:MODEL,packet_ref:{file_path:saved.file_path,sha256:saved.sha256},
    adjudicator_prompt:professional,adjudicator_prompt_sha256:sha(professional),validation_scope:'transport-only; production caller identity unavailable'};
   const state={schema:'liuren-codex-state-v2',logical_task_id:task_id,run_id:owner,identity,relation,main_session_id:caller?.session_id??null,status:'created',
    adjudication_id:randomUUID(),dispatch_id:randomUUID(),recheck_generation:0,current_report:null,review:null,read_receipts:[],identity_scope:host?.evidenceScope??'unavailable'};
   await writeJSON(path.join(dir,'run.json'),record);await writeJSON(path.join(dir,'state.json'),state);
   await writeJSON(admissionFile,{logical_task_id:task_id,owner,created_at:now()});
   const spawn={task_name:'liuren_adjudicator_'+owner.slice(6,14),...MODEL,message:spawnMessage(dir)};
   await writeJSON(path.join(dir,'dispatch-request.json'),spawn);
   return {schema:'liuren-codex-packet-v2',logical_task_id:task_id,run:dir,reading:saved.reading,packet_ref:record.packet_ref,status:state.status,
    dispatch_plan:spawn,next_request:{action:'dispatch',run:dir},identity_capability:host?.evidenceScope??'unavailable',note:'dispatch_plan is not dispatch authorization. Only the embedded host adapter can dispatch/bind. CLI fails closed.'};
  });
 }
 const {dir,record,loaded}=await runContext(req.run);
 if(record.schema==='liuren-codex-run-v1'){
  if(!['role','read','result'].includes(req.action))reject('LEGACY_RUN_READ_ONLY_NO_AUTOMATIC_MIGRATION');
  if(req.action==='result'){
   let receipt;try{receipt=await readJSON(path.join(dir,'receipt-recheck.json'));}catch(e){if(e.code!=='ENOENT')throw e;receipt=await readJSON(path.join(dir,'receipt.json'));}
   if(!['report.md','report-recheck.md'].some(n=>receipt.report_file===path.join(dir,n)))reject('REPORT_PATH_INVALID');
   const body=await fs.readFile(receipt.report_file,'utf8');if(sha(body)!==receipt.report_sha256)reject('REPORT_HASH_MISMATCH');
   return {...receipt,body,historical_read_only:true,identity_verified:false};
  }
 }
 if(record.schema==='liuren-codex-run-v2'&&!inLock)return locked(dir,()=>executeInternal(req,host,true));
 const stateFile=path.join(dir,'state.json'),state=record.schema==='liuren-codex-run-v2'?await readJSON(stateFile):null;
 if(state&&(state.logical_task_id!==record.logical_task_id||state.run_id!==record.owner))reject('STATE_TASK_MISMATCH');
 const saveState=()=>atomic(stateFile,state);
 async function identity(role){
  if(!host||typeof host.caller!=='function')reject('IDENTITY_UNAVAILABLE_FAIL_CLOSED');
  const c=await host.caller();
  if(!c?.session_id||!state?.main_session_id)reject('CALLER_IDENTITY_MISSING');
  if(role==='main'&&(c.role!=='main'||c.session_id!==state.main_session_id))reject('MAIN_IDENTITY_MISMATCH');
  if(role==='adjudicator'&&(c.role!=='adjudicator'||!state.agent_id||c.session_id!==state.agent_id||c.parent_session_id!==state.main_session_id))reject('SUBMITTER_IDENTITY_MISMATCH');
  if(role==='reader'&&!((c.role==='main'&&c.session_id===state.main_session_id)||(c.role==='adjudicator'&&c.session_id===state.agent_id&&c.parent_session_id===state.main_session_id)))reject('READER_IDENTITY_MISMATCH');
  return c;
 }
 if(req.action==='task-status')return {logical_task_id:state.logical_task_id,run_id:state.run_id,status:state.status,dispatch_id:state.dispatch_id,agent_id:state.agent_id??null,current_report:state.current_report,recheck:state.recheck??null,identity_scope:state.identity_scope};
 if(req.action==='dispatch'){
  await identity('main');if(state.status!=='created')reject('DUPLICATE_DISPATCH_REJECTED_RECOVER_ORIGINAL');
  if(typeof host.spawn!=='function')reject('HOST_DISPATCH_UNAVAILABLE');
  state.status='dispatch_pending';await saveState();
  // Durable reservation precedes the side effect. A lost response must be reconciled, never retried.
  try{
   const spawn=await readJSON(path.join(dir,'dispatch-request.json'));
   const event=await host.spawn({spawn,task_id:state.logical_task_id,dispatch_id:state.dispatch_id,adjudication_id:state.adjudication_id});
   if(!event?.agent_id||event.dispatch_id!==state.dispatch_id||event.parent_session_id!==state.main_session_id)reject('HOST_DISPATCH_BINDING_INVALID');
   state.agent_id=event.agent_id;state.dispatch_event=event;state.actual_model_verified=false;state.status='agent_bound';await saveState();
   return {agent_bound:true,agent_id:state.agent_id,dispatch_id:state.dispatch_id,actual_model_verified:state.actual_model_verified,identity_scope:state.identity_scope};
  }catch(e){state.status='dispatch_failed';state.dispatch_error=e.message;await saveState();throw e;}
 }
 if(req.action==='reconcile-dispatch'){
  await identity('main');if(!['dispatch_pending','dispatch_failed'].includes(state.status)||!host.reconcileDispatch)reject('DISPATCH_RECONCILIATION_UNAVAILABLE');
  const event=await host.reconcileDispatch({dispatch_id:state.dispatch_id,task_id:state.logical_task_id});
  if(!event?.agent_id||event.dispatch_id!==state.dispatch_id||event.parent_session_id!==state.main_session_id)reject('HOST_DISPATCH_BINDING_INVALID');
  state.agent_id=event.agent_id;state.dispatch_event=event;state.actual_model_verified=false;state.status='agent_bound';await saveState();return {agent_bound:true,agent_id:state.agent_id};
 }
 if(req.action==='role')return {purpose:record.purpose,professional_instructions:record.adjudicator_prompt,
  host_mapping:{liuren_adjudication_read:'action=read, same run; module/material_id optional. Codex uses page_count=1 to avoid shell output truncation; the original page_count=4 is an OpenCode transport convention, not a professional rule.',
   liuren_compute:'action=compute, request=original computation arguments',
   liuren_adjudication_submit:'write full report-draft.md inside this run, action=submit, report_file=absolute draft path; new audited runs also pass audit object. action=audit, mode=receipts lists actual receipts; mode=check checks result/audit before submission.',
   task:'not available; child does not spawn',
   tool_help:'action=status returns current module/domain IDs; use the existing compute guide for exact request schemas'},
  ...(audited(loaded.envelope.packet)?{consistency_guide:AUDIT_GUIDE}:{}),
  test_instruction:record.purpose==='transport-test'?'Only verify complete core and one bound module, then submit an explicitly labelled transport test receipt. Do not predict outcomes.':null};
 if(req.action==='bind')reject('IDENTITY_BIND_REQUIRES_HOST_DISPATCH_NOT_JSON');
 if(req.action==='read'){
  const reader=state?await identity('reader'):null;
  let raw=loaded.raw,details={view:loaded.readView,view_sha256:loaded.viewSha256};
  if(req.module||req.material_id){const source=await readBoundReference(ROOT,loaded,req);raw=source.content;const {content,...meta}=source;details={view:'reference',...meta,view_sha256:sha(raw)};}
  const pages=Math.ceil(raw.length/PAGE_SIZE),page=req.page??1,count=req.page_count??1;
  if(!Number.isInteger(page)||page<1||page>pages||!Number.isInteger(count)||count<1||count>4)fail('invalid page/page_count');
  const end=Math.min(pages,page+count-1),content=raw.slice((page-1)*PAGE_SIZE,end*PAGE_SIZE);
  if(state)await fs.mkdir(path.join(dir,'reads'),{recursive:true});
  if(state)await writeJSON(path.join(dir,'reads',randomUUID()+'.json'),{task_id:state.logical_task_id,reader_session_id:reader.session_id,at:now(),...details,page,page_end:end,pages,content_sha256:sha(content),packet_sha256:record.packet_ref.sha256});
  return {...details,page,page_end:end,pages,remaining_pages:Array.from({length:Math.max(0,pages-end)},(_,i)=>end+i+1),content,
   next_request:end<pages?{...req,page:end+1,page_count:count}:null,
   note:'Receipt records emitted text; it cannot establish semantic understanding or authenticate reader identity.'};
 }
 if(req.action==='compute'){
  await identity('reader');
  if((req.request?.quantity_method||['imagery','evaluation'].includes(req.request?.action))&&!boundMethodToolsEnabled(loaded))fail('旧任务未绑定确定性工具方法，不混用新方法');
  if(['strength','quantity','imagery','evaluation','calendar','methods'].includes(req.request?.action)){
   if(['strength','evaluation'].includes(req.request?.action)&&JSON.parse(loaded.raw).chart?.strength_model?.id!=='liuren-palace-strength-v1')fail('旧任务未绑定当前单宫算法；沿原资料领取结果，另开新任务才使用新算法');
   let value=compute(req.request,loaded.envelope.packet.chart.facts,{root:ROOT,
    quantityCoupling:loaded.envelope.packet.consistency_policy?.quantity_coupling_required===true,decisionContext:loaded.envelope.packet,
    receipts:req.request.quantity_adjustment?await calculationReceipts():[]});
   if(req.request.action==='strength'&&record.release==='20261116-cognitive-runtime-63')value={...value,professional_ai_view:createStrengthAIView(loaded.envelope.packet.chart.facts,req.request.strength,{sourceVersion:record.method_version,shensha:loaded.envelope.packet.chart.engine_context?.shensha_resolution})};
   const folder=path.join(dir,'calculations');await fs.mkdir(folder,{recursive:true});
   const file=path.join(folder,randomUUID()+'.json'),payload={request:req.request,result:value};await writeJSON(file,payload);
   return audited(loaded.envelope.packet)?{...value,calculation_receipt:{path:file,sha256:sha(await fs.readFile(file))}}:value;
  }
  if(req.request?.action==='chart')return chartQuery(loaded.envelope.packet.chart.facts,loaded.envelope.packet.deterministic.adopted_shensha,req.request.symbols);
  return compute(req.request,loaded.envelope.packet.chart.facts,{root:ROOT});
 }
 async function calculationReceipts(){let names=[];try{names=await fs.readdir(path.join(dir,'calculations'));}catch(e){if(e.code!=='ENOENT')throw e;}const out=[];for(const name of names){const file=path.join(dir,'calculations',name),raw=await fs.readFile(file,'utf8');out.push({ref:{path:file,sha256:sha(raw)},...JSON.parse(raw)});}return out;}

 if(req.action==='audit'){
  await identity('reader');
  const receipts=await calculationReceipts();
  if(req.mode==='receipts')return {calculation_receipts:receiptRows(receipts),guide:AUDIT_GUIDE};
  if(req.mode!=='check'||req.result===undefined)fail('audit requires mode=receipts or mode=check with result/audit');
  return checkAudit(loaded.envelope.packet,req.result,req.audit,receipts);
 }
 async function currentReport(){
  const b=reportBinding(state),r=state.current_report;
  if(!['report.md','report-recheck.md'].some(n=>r.report_file===path.join(dir,n)))reject('REPORT_PATH_INVALID');
  await ordinary(r.report_file);const body=await fs.readFile(r.report_file,'utf8');if(sha(body)!==r.report_sha256)reject('REPORT_HASH_MISMATCH');
  return {binding:b,receipt:r,body};
 }
 function noPending(){if(state.recheck&&state.recheck.status!=='completed')reject(state.recheck.status==='dispatch_failed'?'RECHECK_DISPATCH_FAILED':'RECHECK_PENDING');}
 async function readGate(c,current){
  noPending();const receipt=state.read_receipts.find(r=>sameBinding(r.binding,current.binding)&&r.reader_session_id===c.session_id&&r.complete===true);
  if(!receipt)reject('REPORT_READ_INCOMPLETE');
  const pages=Math.ceil(current.body.length/PAGE_SIZE),seen=new Set();
  for(const ref of receipt.page_refs){
   if(path.dirname(ref.path)!==path.join(dir,'report-reads'))reject('REPORT_READ_RECEIPT_TASK_MISMATCH');
   await ordinary(ref.path);const raw=await fs.readFile(ref.path,'utf8');if(sha(raw)!==ref.sha256)reject('REPORT_READ_RECEIPT_CHANGED');const r=JSON.parse(raw);
   if(!sameBinding(r.binding,current.binding)||r.reader_session_id!==c.session_id||r.pages!==pages||!Number.isInteger(r.page)||r.page<1||r.page>pages||r.content_sha256!==sha(current.body.slice((r.page-1)*PAGE_SIZE,r.page*PAGE_SIZE)))reject('REPORT_READ_RECEIPT_MISMATCH');seen.add(r.page);
  }
  if(seen.size!==pages)reject('REPORT_READ_INCOMPLETE');
  // Keep the existing professional report-method requirement, bound to this run and main reader.
  const method=await readBoundReference(ROOT,loaded,{module:'report'}),methodPages=Math.ceil(method.content.length/PAGE_SIZE),methodSeen=new Set();
  let names=[];try{names=await fs.readdir(path.join(dir,'reads'));}catch(e){if(e.code!=='ENOENT')throw e;}
  for(const name of names){const r=await readJSON(path.join(dir,'reads',name));if(r.task_id!==state.logical_task_id||r.reader_session_id!==c.session_id||r.id!=='report'||r.packet_sha256!==record.packet_ref.sha256||r.view_sha256!==sha(method.content)||!Number.isInteger(r.page)||!Number.isInteger(r.page_end)||r.page<1||r.page_end>methodPages||r.page_end<r.page||r.page_end-r.page>=4)continue;if(r.content_sha256!==sha(method.content.slice((r.page-1)*PAGE_SIZE,r.page_end*PAGE_SIZE)))continue;for(let p=r.page;p<=r.page_end;p++)methodSeen.add(p);}
  if(methodSeen.size!==methodPages)reject('REPORT_METHOD_READ_INCOMPLETE');
  return receipt;
 }
 if(req.action==='submit'){
  const c=await identity('adjudicator');
  if(!['agent_bound','recheck_pending'].includes(state.status)||state.recheck&&state.recheck.status!=='running')reject('SUBMISSION_STATE_OR_DUPLICATE_REJECTED');
  const reportFile=path.resolve(req.report_file??'');if(path.dirname(reportFile)!==dir)reject('REPORT_DRAFT_OUTSIDE_RUN');await ordinary(reportFile);
  const report=await fs.readFile(reportFile,'utf8'),checked=checkSubmission(ROOT,report,loaded.envelope.packet);if(!checked.ok)fail(JSON.stringify(checked.issues));
  const seen=new Set();let files=[];try{files=await fs.readdir(path.join(dir,'reads'));}catch(e){if(e.code!=='ENOENT')throw e;}
  for(const name of files){const r=await readJSON(path.join(dir,'reads',name));if(r.task_id!==state.logical_task_id||r.reader_session_id!==c.session_id||r.view!==loaded.readView||r.view_sha256!==loaded.viewSha256||r.packet_sha256!==record.packet_ref.sha256||!Number.isInteger(r.page)||!Number.isInteger(r.page_end)||r.page<1||r.page_end>loaded.pages||r.page_end<r.page||r.page_end-r.page>=4)continue;if(r.content_sha256!==sha(loaded.raw.slice((r.page-1)*PAGE_SIZE,r.page_end*PAGE_SIZE)))continue;for(let p=r.page;p<=r.page_end;p++)seen.add(p);}
  if(seen.size!==loaded.pages)reject('CORE_READ_INCOMPLETE');
  const body=reportMarkdown(checked.result),version=state.recheck_generation+1,file=path.join(dir,version===1?'report.md':'report-recheck.md');
  // wx refuses overwrites, including orphan writes left by a crash. Such orphans require inspection.
  await fs.writeFile(file,body,{flag:'wx',mode:0o600});
  const receipt={schema:'liuren-codex-receipt-v2',task_id:state.logical_task_id,run:dir,adjudication_id:state.adjudication_id,agent_id:c.session_id,
   report_id:randomUUID(),report_version:version,recheck_generation:state.recheck_generation,status:checked.status,report_file:file,report_sha256:sha(body),
   audit:req.audit??null,consistency_check:checkAudit(loaded.envelope.packet,body,req.audit,await calculationReceipts()),packet_ref:record.packet_ref,
   core_pages_emitted:seen.size,submitted_at:now(),validationScope:'transport-only',professionalContentChecked:false,identity_scope:state.identity_scope,actual_model_verified:state.actual_model_verified};
  await writeJSON(path.join(dir,version===1?'receipt.json':'receipt-recheck.json'),receipt);
  state.report_history??=[];state.report_history.push(receipt);state.current_report=receipt;state.review=null;state.read_receipts=[];state.status=version===1?'report_submitted':'revised_report_submitted';
  if(state.recheck){state.recheck.status='completed';state.recheck.completed_at=now();}await saveState();return receipt;
 }
 if(['result','report-read'].includes(req.action)){
  const c=await identity('main');noPending();const current=await currentReport(),{binding,receipt,body}=current,pages=Math.ceil(body.length/PAGE_SIZE),page=req.page??1;
  if(!Number.isInteger(page)||page<1||page>pages)reject('REPORT_PAGE_INVALID');
  const content=body.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE),folder=path.join(dir,'report-reads');await fs.mkdir(folder,{recursive:true});await ordinary(folder);
  const row={binding,reader_session_id:c.session_id,call_id:randomUUID(),at:now(),page,pages,content_sha256:sha(content)},file=path.join(folder,row.call_id+'.json');await writeJSON(file,row);
  let read=state.read_receipts.find(r=>sameBinding(r.binding,binding)&&r.reader_session_id===c.session_id);
  if(!read){read={binding,reader_session_id:c.session_id,page_refs:[],complete:false};state.read_receipts.push(read);}
  read.page_refs.push({path:file,sha256:sha(await fs.readFile(file))});
  const seen=new Set();for(const ref of read.page_refs){const r=await readJSON(ref.path);if(sameBinding(r.binding,binding)&&r.reader_session_id===c.session_id)seen.add(r.page);}
  const remaining=Array.from({length:pages},(_,i)=>i+1).filter(p=>!seen.has(p));read.complete=!remaining.length;read.at=now();
  if(read.complete&&!['reviewed','delivered'].includes(state.status))state.status=receipt.report_version===1?'report_read':'revised_report_read';await saveState();
  return {...receipt,page,pages,body:content,complete:read.complete,read_receipt:read.complete?read:null,remaining_pages:remaining,review_checks:REVIEW_CHECKS,
   next_request:remaining.length?{action:'report-read',run:dir,page:remaining[0]}:{action:'review',run:dir},note:read.complete?'完整报告读取已完成：仅证明受控接口已输出全部正文页，不证明理解。':'报告尚未完整输出。'};
 }
 if(req.action==='review'){
  const c=await identity('main'),current=await currentReport();await readGate(c,current);
  const check=checkDeliveryReview(req.review,current.body,{packet:loaded.envelope.packet,receipts:await calculationReceipts()});if(!audited(loaded.envelope.packet)||!check.ok)reject('REVIEW_REJECTED '+JSON.stringify(check.issues));
  const folder=path.join(dir,'reviews');await fs.mkdir(folder,{recursive:true});
  const row={binding:current.binding,reader_session_id:c.session_id,at:now(),review:req.review,check};await writeJSON(path.join(folder,randomUUID()+'.json'),row);
  state.review=row;state.status='reviewed';await saveState();return {review_saved:true,unresolved:check.unresolved,next_request:{action:'deliver',run:dir}};
 }
 if(req.action==='recheck'){
  await identity('main');if(state.recheck)reject('RECHECK_ALREADY_ATTEMPTED');const current=await currentReport();
  if(!audited(loaded.envelope.packet)||!checkRecheckFindings(loaded.envelope.packet,current.body,req.findings,await calculationReceipts()))reject('RECHECK_EVIDENCE_REQUIRED');
  if(!state.agent_id)reject('ORIGINAL_AGENT_MISSING');
  const message='同一任务仅补核这些具体缺口：'+JSON.stringify(req.findings)+'。沿用原问、盘和绑定资料，不从头重裁。修订完整正文并submit；无法解决则明确缺口。只补核一次。';
  state.recheck_generation=1;state.recheck={id:randomUUID(),status:'pending',target:state.agent_id,message,findings:req.findings,original_report:current.binding,requested_at:now()};
  state.review=null;state.read_receipts=[];state.status='recheck_pending';await saveState();
  await writeJSON(path.join(dir,'consistency-recheck.json'),state.recheck);
  return {recheck_reserved:true,recheck_id:state.recheck.id,old_review_invalidated:true,next_request:{action:'recheck-dispatch',run:dir}};
 }
 if(req.action==='recheck-dispatch'){
  await identity('main');if(state.recheck?.status!=='pending')reject('RECHECK_NOT_DISPATCHABLE');
  state.recheck.status='dispatch_pending';await saveState();
  try{
   if(!host.followup)reject('HOST_FOLLOWUP_UNAVAILABLE');
   const event=await host.followup({target:state.agent_id,message:state.recheck.message,recheck_id:state.recheck.id});
   if(event?.target!==state.agent_id||event.recheck_id!==state.recheck.id)reject('RECHECK_TARGET_MISMATCH');
   state.recheck.event=event;state.recheck.status='running';await saveState();return {recheck_pending:true,target:state.agent_id};
  }catch(e){state.recheck.status='dispatch_failed';state.status='recheck_dispatch_failed';state.recheck.error=e.message;await saveState();throw e;}
 }
 if(req.action==='reconcile-recheck'){
  await identity('main');if(!['dispatch_pending','dispatch_failed'].includes(state.recheck?.status)||!host.reconcileRecheck)reject('RECHECK_RECONCILIATION_UNAVAILABLE');
  const event=await host.reconcileRecheck({target:state.agent_id,recheck_id:state.recheck.id});
  if(event?.target!==state.agent_id||event.recheck_id!==state.recheck.id)reject('RECHECK_TARGET_MISMATCH');
  state.recheck.event=event;state.recheck.status='running';state.status='recheck_pending';await saveState();return {recheck_pending:true};
 }
 if(req.action==='deliver'){
  const c=await identity('main'),current=await currentReport();await readGate(c,current);
  if(!sameBinding(state.review?.binding,current.binding)||state.review.reader_session_id!==c.session_id)reject('DELIVERY_REVIEW_REQUIRED_FOR_CURRENT_VERSION');
  // Re-evaluate checks instead of trusting an editable saved ok boolean.
  const check=checkDeliveryReview(state.review.review,current.body,{packet:loaded.envelope.packet,receipts:await calculationReceipts()});if(!check.ok)reject('REVIEW_REJECTED');
  const gaps=[...(current.receipt.consistency_check?.issues??[]).map(x=>x.message),...check.unresolved.map(x=>x.basis)];
  const notice=gaps.length?'> 一致性核对仍有未解决项，本报告不能视为已完成核验：\n'+[...new Set(gaps)].map(s=>'> - '+s.replaceAll('\n',' ')).join('\n')+'\n\n':'';
  state.status='delivered';state.delivered_at=now();state.delivery_binding=current.binding;await saveState();
  return {...current.receipt,body:notice+current.body,process_status:gaps.length?'completed_with_gaps':'checks_recorded',delivery_review:state.review,professionalContentChecked:false};
 }
 fail('unsupported action');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2);
  const req=args.length===1&&args[0]==='status'?{action:'status'}:
   args.length===2&&args[0]==='--request'?await readJSON(args[1]):null;
  if(!req)fail('usage: node tools/liuren-codex.mjs status | --request UTF8_JSON_FILE');
  emit(await execute(req));
 }catch(e){process.stderr.write(e.message+'\n');process.exitCode=1;}
}
