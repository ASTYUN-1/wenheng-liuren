// Simulated host dependency for tests. No production authentication or CLI switch.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {runResolvedChart} from '../../liuren-resolved-chart.mjs';
import {AUDIT_SCHEMA,REVIEW_CHECKS} from '../../liuren-consistency-audit.mjs';
export const ROOT=fileURLToPath(new URL('../../../',import.meta.url));
export const hash=x=>createHash('sha256').update(x).digest('hex');
export const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
let chart;
export async function input(){
 chart??=await runResolvedChart({datetime:'2026-10-18T13:22',timezone:'Asia/Shanghai'},{persist:false});
 const text='合成工程测试：验证工具传输是否完成，不预测现实结果。';
 return {schema:'liuren-adjudication-input-v2',request_id:'r3_'+randomUUID(),chart:{source:'程序盘，仅工程测试',facts:structuredClone(chart.facts)},
 questions:[{id:'Q_test',domain:'weather',text,subject:'传输测试',stage:'未知',deadline:'本轮',success_criteria:'工具传输完整',alternatives:[],tasks:['outcome'],task_basis:[{task:'outcome',origin:'user_requested',request_quote:text,reason:'工程验收'}]}],
 entities:[{id:'S_test',question_ids:['Q_test'],referent:'测试对象',branch:chart.facts.day_stem,mapping_basis:'仅传输测试'}],facts:[],observations:[],method_materials:[],focus_issues:[],unknowns:['没有专业占断'],
 input_review:{questions:[{question_id:'Q_test',request_quote:text,success_basis:'工程验收',stage_origin:'unknown',stage_basis:'未知',route:{event:text,focus:'overall',primary_entity_ids:[],selection_basis:'仅工程测试',time_scope:'本轮'}}],facts:[],neutrality_review:'无现实成败倾向'}};
}
export function audit(p,body){return {schema:AUDIT_SCHEMA,questions:p.questions.map(q=>({question_id:q.id,request_quote:q.text,stage_origin:'unknown',stage_basis:'未知',success_review:'工程验收',answer_quote:body.slice(0,100),candidates:[],counterevidence:{present:false,relation_ids:[],report_quote:'',resolution:'工程测试无专业反证',basis_refs:[]}})),relations:[],calculations:[],quantity_reviews:[],omission_review:'未进行专业判断'};}
export function review(body,{checked=false}={}){return {report_sha256:hash(body),checks:REVIEW_CHECKS.map(check=>({check,status:checked?'checked':'unresolved',report_quote:body.slice(0,100),basis:'只验传输门禁，不证明专业语义',evidence_refs:check==='role_stage_consistency'?['route:Q_test']:['input']}))};}
export async function harness(t,{packet:providedPacket}={}){
 const folder=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'liuren-r3-')));
 t.after(async()=>{assert.equal(path.dirname(folder),await fs.realpath(os.tmpdir()));assert.ok(path.basename(folder).startsWith('liuren-r3-'));await fs.rm(folder,{recursive:true,force:true});});
 const currentPointer=await json(path.join(ROOT,'.opencode/liuren-active.json'));
 // This fixture exercises legacy complete-flow compatibility, never weakens a 63 task.
 const pointer=currentPointer.release==='20261116-cognitive-runtime-63'?await json(path.join(ROOT,'output/liuren-architecture-phase1-20261116/snapshots/55/.opencode/liuren-active.json')):currentPointer;
 await fs.cp(path.join(ROOT,pointer.runtime),path.join(folder,pointer.runtime),{recursive:true});
 async function copy(rel){const target=path.join(folder,rel);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(ROOT,rel),target);}
 for(const entry of await fs.readdir(path.join(ROOT,'tools'),{withFileTypes:true}))if(entry.isFile()&&/\.(mjs|json)$/.test(entry.name))await copy('tools/'+entry.name);
 await fs.cp(path.join(ROOT,'tools/liuren-direct'),path.join(folder,'tools/liuren-direct'),{recursive:true});
 for(const rel of ['tools/cognitive-runtime','tools/liuren-cognitive-professional'])await fs.cp(path.join(ROOT,rel),path.join(folder,rel),{recursive:true});
 for(const rel of ['排盘工具魔改/js/lunar.js','.opencode/oh-my-opencode-slim.jsonc'])await copy(rel);
 for(const row of (await json(path.join(ROOT,'tools/liuren-direct/legacy-engine-manifest.json'))).files)await copy('排盘工具魔改/'+row.path);
 const sources=new Set();function sourcePaths(v){if(v&&typeof v==='object'){if(v.source?.path)sources.add(v.source.path);for(const child of Object.values(v))sourcePaths(child);}}sourcePaths(await json(path.join(ROOT,'tools/liuren-method-registry.json')));for(const rel of sources)await copy(rel);
 pointer.classSelectionTrial={enabled:false};pointer.files={};pointer.localModuleOverrides={};pointer.bookRetrieval={files:{}};
 pointer.workflowImplementation=Object.fromEntries(Object.entries(pointer.workflowImplementation).filter(([rel])=>/^tools\/[^/]+\.(mjs|json)$/.test(rel)));
 for(const rel of Object.keys(pointer.workflowImplementation))pointer.workflowImplementation[rel]=hash(await fs.readFile(path.join(folder,rel)));
 pointer.workflowImplementation['tools/liuren-codex-state.mjs']=hash(await fs.readFile(path.join(folder,'tools/liuren-codex-state.mjs')));
 pointer.fixture_purpose='R3 isolated test; not activated';await fs.writeFile(path.join(folder,'.opencode/liuren-active.json'),JSON.stringify(pointer,null,2));
 const bridge=await import(pathToFileURL(path.join(folder,'tools/liuren-codex.mjs')).href),p=providedPacket??await input();
 let spawnCount=0,followupCount=0,current={role:'main',session_id:'test-main'};
 const host={evidenceScope:'simulated-host-not-authentication',caller:async()=>current,
 spawn:async({dispatch_id})=>{spawnCount++;return {agent_id:'test-child',dispatch_id,parent_session_id:'test-main',model_attestation:null};},
 followup:async({target,recheck_id})=>{followupCount++;return {target,recheck_id};},
 authorizeChange:async()=>({event_id:'test-user-event',source:'simulated user message',quote:'测试授权',reason:'工程测试'})};
 const start=(extra={},adapter=host)=>bridge.execute({action:'packet',purpose:'transport-test',packet:p,original_question:p.questions[0].text,...extra},adapter);
 const saved=await start(),run=saved.run;
 const call=(action,extra={},adapter=host)=>bridge.execute({action,run,...extra},adapter);
 const main=()=>current={role:'main',session_id:'test-main'};
 const child=(id='test-child')=>current={role:'adjudicator',session_id:id,parent_session_id:'test-main'};
 const read=async(module)=>{let request={page:1,page_count:1,...(module?{module}:{})};while(request)request=(await call('read',request)).next_request;};
 const submit=async(body='合成报告，不预测现实。')=>{const file=path.join(run,'report-draft.md');await fs.writeFile(file,body);return call('submit',{report_file:file,audit:audit(p,body)});};
 const submitted=async(body)=>{await call('dispatch');child();await read();await submit(body);main();};
 const reportRead=async()=>{let request={action:'report-read',run,page:1},body='';while(request?.action==='report-read'){const r=await bridge.execute(request,host);body+=r.body;request=r.next_request;}return body;};
 const reviewed=async(body)=>{await reportRead();await read('report');return call('review',{review:review(body)});};
 const findings=body=>[{check:'answer_constraints',report_quote:body.slice(0,100),evidence_refs:['input'],evidence:'工程原问',request:'只核传输'}];
 return {folder,p,pointer,bridge,host,start,run,saved,call,main,child,read,submit,submitted,reportRead,reviewed,findings,caller:c=>current=c,counts:()=>({spawnCount,followupCount})};
}
