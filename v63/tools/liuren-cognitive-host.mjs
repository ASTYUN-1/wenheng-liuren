// OpenCode adapter: context is supplied by the native tool host, never parsed from JSON.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRuntime,digest} from './cognitive-runtime/index.mjs';
import * as professional from './liuren-cognitive-professional/index.mjs';
import {loadPacket} from './liuren-adjudication-files.mjs';
import {store as flowStore} from './liuren-flow-control.mjs';
import {reportMarkdown} from './liuren-adjudication-output.mjs';
import {createLocalCapabilities} from './liuren-cognitive-capabilities.mjs';
export function createOpenCodeCognitive({directory,client}){
 const trusted=new WeakSet();
 const runtime=createRuntime({storeDir:path.join(directory,'output/liuren-cognitive'),professional,capabilities:createLocalCapabilities({root:directory}),authenticate:async({caller,state})=>{
  if(!caller||!trusted.has(caller)||!['liuren','liuren-adjudicator'].includes(caller.agent))return false;
  const owner=state.binding.ownerSessionId;
  const info=await client.session.get({path:{id:caller.sessionID},query:{directory}});
  return !info.error&&(caller.agent==='liuren'?caller.sessionID===owner:info.data?.parentID===owner);
 }});
 async function enabled(){const p=JSON.parse(await fs.readFile(path.join(directory,'.opencode/liuren-active.json'),'utf8'));return p.release==='20261116-cognitive-runtime-63'||p.cognitiveRuntime?.enabled===true;}
 const caller=c=>{trusted.add(c);return c;};
 const intentFile=(id,requestId)=>path.join(directory,'output/liuren-cognitive',id,'submit-intent-'+requestId+'.json');
 async function submissionIntent(id,requestId){try{return JSON.parse(await fs.readFile(intentFile(id,requestId),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 async function reconcileSubmission(context,id){
  const state=await runtime.read(id),req=state.pendingHost;
  if(req?.action.operation!=='submit')return null;
  const intent=await submissionIntent(id,req.requestId);
  if(!intent)return {pending:true,operation:'submit',status:'prevalidation_failed_or_interrupted',next:'Correct actual professional/report data and retry same submit; no flow report was written by this adapter.'};
  let saved;try{saved=await (await flowStore(directory)).result(id,intent.taskId);}catch(e){if(!String(e).includes('NO_SAVED_RESULT'))throw e;}
  if(!saved)return {pending:true,operation:'submit',status:'validated_intent_not_saved',next:'Retry the identical submit; dispatch is not repeated.'};
  if(!saved.data.checked.ok||digest(reportMarkdown(saved.data.checked.result))!==intent.reportSha256)throw Error('LIUREN_COGNITIVE_RECONCILIATION_REPORT_MISMATCH');
  const receipt=await runtime.hostReceipt(id,{requestId:req.requestId,receipt:{schema:'liuren-cognitive-host-receipt-v1',requestId:req.requestId,stateVersion:req.stateVersion,status:'succeeded',taskId:intent.taskId,result:intent.result,hostEvidence:{source:'OpenCode stored flow artifact and prevalidated submit intent',reconciled:true,flowArtifact:saved.ref??saved.artifact??null,reportSha256:intent.reportSha256}},caller:caller(context)});
  return {...receipt,reconciled:true,reportSha256:intent.reportSha256};
 }
 async function exists(id){try{await runtime.read(id);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
 async function managed(id,loaded){
  if(await exists(id))return true;
  if(!loaded){
   let flow;try{flow=JSON.parse(await fs.readFile(path.join(directory,'output/liuren-flow-state',id+'.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
   const attempts=flow?.attempts??[];
   if(!attempts.length){if(!await enabled())return false;throw Error('LIUREN_COGNITIVE_STATE_REQUIRED: no bound historical packet proves an exemption');}
   const packets=await Promise.all(attempts.map(a=>loadPacket(directory,a.ref)));
   if(packets.some(p=>p.envelope.runtime_binding?.cognitive_required||p.referenceRegistry?.runtime?.endsWith('/20261116-cognitive-runtime-63')))throw Error('LIUREN_COGNITIVE_STATE_REQUIRED: new63 packet has no dynamic state; recover initialization before any host action');
   return false;
  }
  if(loaded.envelope.runtime_binding?.cognitive_required||loaded.referenceRegistry?.runtime?.endsWith('/20261116-cognitive-runtime-63'))throw Error('LIUREN_COGNITIVE_STATE_REQUIRED: new63 packet has no dynamic state; initialization failed or state is missing');
  return false; // Explicitly inspected old packet, whose original protocol has no cognitive binding.
 }
 async function initialize(context,packet,saved,pointer){
  if(!await enabled())return null;
  const id=context.sessionID;
  if(await exists(id))throw Error('LIUREN_COGNITIVE: same parent already has a dynamic task; use explicit corrected-packet action');
  return runtime.init({id,packet,binding:{release:pointer.release,sourceVersion:pointer.methodVersion,chartSha256:packet.chart?.archive?.sha256??digest(packet.chart),ownerSessionId:id},packetReceipt:{file_path:saved.file_path,sha256:saved.sha256},mode:'live',caller:caller(context)});
 }
 async function tool(context,args,id=context.sessionID){
  if(!await enabled()&&!await exists(id))throw Error('LIUREN_COGNITIVE: no current or bound dynamic task');
  if(!await exists(id))throw Error('LIUREN_COGNITIVE: prepare trusted packet before starting; packet creates the dynamic run');
  const req=args.request_json?JSON.parse(args.request_json):{};
  if(args.action==='context')return runtime.context(id);
  if(args.action==='request')return runtime.requestDecision(id);
  if(args.action==='recover')return await reconcileSubmission(context,id)??runtime.recover(id,{caller:caller(context)});
  if(args.action==='decide'){
   const accepted=await runtime.acceptDecision(id,{requestId:req.requestId,expectedVersion:req.expectedVersion,decision:req,caller:caller(context)});
   const external=['dispatch','recheck','submit','read_report','review','deliver','correct_packet'].includes(accepted.action.operation);
   return external?{...accepted,next:'Call the matching native tool; its guarded endpoint consumes this decision.'}:runtime.execute(id,{expectedVersion:accepted.version,action:accepted.action,caller:caller(context)});
  }
  throw Error('LIUREN_COGNITIVE: unsupported tool action');
 }
 async function reserve(context,id,operation,loaded){
  if(!await managed(id,loaded))return null;
  const s=await runtime.read(id),a=s.authorizedAction?.action??s.authorizedAction;
  if(operation==='submit'&&s.pendingHost?.action.operation==='submit')return s.pendingHost; // Same request only; intent hash makes resume idempotent.
  if(!a||a.operation!==operation)throw Error('LIUREN_COGNITIVE_DECISION_REQUIRED: '+operation+'; use liuren_cognitive request/decide for this current state');
  return runtime.hostRequest(id,{expectedVersion:s.version,action:a,caller:caller(context)});
 }
 async function receipt(context,id,req,{taskId,result={},status='succeeded',hostEvidence={}}){
  if(!req)return null;
  return runtime.hostReceipt(id,{requestId:req.requestId,receipt:{schema:'liuren-cognitive-host-receipt-v1',requestId:req.requestId,stateVersion:req.stateVersion,status,taskId,result,hostEvidence:{source:'OpenCode native context and session API',...hostEvidence}},caller:caller(context)});
 }
 async function previewReceipt(context,id,req,{taskId,result={},hostEvidence={}}){
  if(!req)return null;
  return runtime.previewHostReceipt(id,{requestId:req.requestId,receipt:{schema:'liuren-cognitive-host-receipt-v1',requestId:req.requestId,stateVersion:req.stateVersion,status:'succeeded',taskId,result,hostEvidence:{source:'OpenCode native context and session API',...hostEvidence}},caller:caller(context)});
 }
 async function prepareSubmission(context,id,req,{taskId,result}){
  if(!req)return null;
  const previous=await submissionIntent(id,req.requestId);
  let preview;
  try{preview=await previewReceipt(context,id,req,{taskId,result});}
  catch(error){
   // Preview has no external side effect and no flow report was written.
   if(!previous)await receipt(context,id,req,{taskId,status:'failed',hostEvidence:{definitelyNotExecuted:true,reconciled:true,phase:'receipt_prevalidation'},result:{validationError:error.code??error.message}});
   throw error;
  }
  const value={schema:'liuren-opencode-submit-intent-v1',requestId:req.requestId,taskId,result,reportSha256:digest(result.report),resultSha256:digest(result),stateVersion:req.stateVersion};
  if(previous&&previous.resultSha256!==value.resultSha256)throw Error('LIUREN_COGNITIVE_SUBMIT_INTENT_CHANGED');
  if(!previous)await fs.writeFile(intentFile(id,req.requestId),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
  return preview;
 }
 async function commitSubmission(context,id,req,{taskId,result}){
  if(!req)return null;
  const intent=await submissionIntent(id,req.requestId);
  if(!intent||intent.resultSha256!==digest(result)||intent.taskId!==taskId)throw Error('LIUREN_COGNITIVE_SUBMIT_INTENT_MISMATCH');
  const saved=await (await flowStore(directory)).result(id,taskId);
  if(!saved.data.checked.ok||digest(reportMarkdown(saved.data.checked.result))!==intent.reportSha256)throw Error('LIUREN_COGNITIVE_FLOW_REPORT_MISMATCH: stored report differs from this prevalidated intent; do not adopt or deliver');
  return receipt(context,id,req,{taskId,result,hostEvidence:{reportSha256:intent.reportSha256,flowArtifact:saved.ref??saved.artifact??null}});
 }
 async function bind(context,id,child,loaded){
  if(!await managed(id,loaded))return null;
  const s=await runtime.read(id);
  if(s.host.adjudicator===child)return null;
  if(s.pendingHost?.action.operation!=='dispatch')throw Error('LIUREN_COGNITIVE_DISPATCH_RECEIPT_REQUIRED');
  return receipt(context,id,s.pendingHost,{taskId:child,hostEvidence:{verifiedParent:id,verifiedChild:child,reconciled:true}});
 }
 return {runtime,enabled,managed,initialize,tool,reserve,receipt,previewReceipt,prepareSubmission,commitSubmission,reconcileSubmission,bind};
}
