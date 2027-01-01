// Offline comparison protocol. Sealed outcomes are never put in model inputs.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const read=async p=>JSON.parse((await fs.readFile(p,'utf8')).replace(/^\uFEFF/,''));
const write=async(p,v)=>{await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,JSON.stringify(v,null,2)+'\n',{flag:'wx'});};
const modes=['55','fused','dynamic'];
const fail=s=>{throw Error('LIUREN_EVALUATION: '+s);};
export async function plan({directory,cases,conditions,purpose='engineering'}){
 if(!['engineering','prediction-blind'].includes(purpose))fail('invalid purpose');
 if(!conditions?.model||!conditions?.materialVersion||!conditions?.budget)fail('model, materialVersion and budget required');
 if(!Array.isArray(cases)||!cases.length)fail('cases required');
 await fs.mkdir(directory,{recursive:true});
 const ids=new Set(),rows=[];
 for(const c of cases){
  if(!/^[a-zA-Z0-9_-]+$/.test(c.id??'')||ids.has(c.id))fail('case id invalid/duplicate');ids.add(c.id);
  if(purpose==='prediction-blind'&&c.knownDevelopmentSample)fail('known development sample cannot enter predictive blind evaluation');
  if(!c.question||!c.packet)fail('question and neutral packet required');
  // Allowlist prevents accidental inclusion of feedback, old explanations or answer keys.
  const visible={schema:'liuren-evaluation-input-v1',id:c.id,question:c.question,packet:c.packet,conditions,knownDevelopmentSample:Boolean(c.knownDevelopmentSample),purpose};
  const serialized=JSON.stringify(visible).toLowerCase();
  if(/"(answer|feedback|known_outcome|reference_answer|reality_feedback)"\s*:/.test(serialized))fail('answer/feedback key in packet');
  const sourceSha=hash(visible);
  await write(path.join(directory,'sealed',c.id+'.json'),{id:c.id,outcome:c.outcome??null,sha256:hash(c.outcome??null),sealedAt:new Date().toISOString()});
  for(const mode of modes)await write(path.join(directory,'inputs',c.id+'-'+mode+'.json'),{...visible,mode,input_sha256:sourceSha});
  rows.push({id:c.id,input_sha256:sourceSha,knownDevelopmentSample:Boolean(c.knownDevelopmentSample),answerSealed:c.outcome!==undefined});
 }
 const v={schema:'liuren-evaluation-plan-v1',id:randomUUID(),purpose,conditions,modes,cases:rows,modelInputDirectory:'inputs',sealedOutcomeDirectory:'sealed',predictiveValidationCompleted:false};
 await write(path.join(directory,'plan.json'),v);return v;
}
export async function record({directory,result}){
 const p=await read(path.join(directory,'plan.json')),c=p.cases.find(x=>x.id===result.caseId);
 if(!c||!modes.includes(result.mode)||result.input_sha256!==c.input_sha256)fail('input binding mismatch');
 if(hash(result.conditions)!==hash(p.conditions))fail('conditions differ from comparison plan');
 if(!['engineering-synthetic','actual-model','actual-host'].includes(result.evidenceScope))fail('evidenceScope required');
 if(typeof result.report!=='string'||!result.report.trim())fail('report required');
 const metrics=result.metrics??{};
 const row={...result,schema:'liuren-evaluation-result-v1',metrics:{roleSelection:null,counterevidence:null,rollbackCorrectness:null,invalidActions:null,stability:null,outcomeError:null,numericError:null,calls:null,tokens:null,elapsedMs:null,...metrics},recordedAt:new Date().toISOString(),report_sha256:hash(result.report)};
 if(row.metrics.tokens!==null&&(!Number.isFinite(row.metrics.tokens)||row.metrics.tokens<0))fail('tokens must be actual numeric evidence or null');
 await write(path.join(directory,'results',result.caseId+'-'+result.mode+'.json'),row);return row;
}
export async function compare({directory,revealOutcomes=false}){
 const p=await read(path.join(directory,'plan.json')),rows=[];
 if(p.schema!=='liuren-evaluation-plan-v1'||hash(p.modes)!==hash(modes))fail('comparison plan schema/modes mismatch');
 for(const c of p.cases){
  const results={};
  for(const mode of modes){
   const input=await read(path.join(directory,'inputs',c.id+'-'+mode+'.json'));
   const {mode:inputMode,input_sha256:inputSha,...visible}=input;
   if(inputMode!==mode||input.id!==c.id||inputSha!==c.input_sha256||hash(visible)!==c.input_sha256||hash(input.conditions)!==hash(p.conditions)||input.purpose!==p.purpose)fail('comparison input artifact binding mismatch: '+c.id+'/'+mode);
   let result;try{result=await read(path.join(directory,'results',c.id+'-'+mode+'.json'));}catch(e){if(e.code!=='ENOENT')throw e;results[mode]=null;continue;}
   if(result.schema!=='liuren-evaluation-result-v1'||result.caseId!==c.id||result.mode!==mode||result.input_sha256!==c.input_sha256)fail('comparison result artifact binding mismatch: '+c.id+'/'+mode);
   if(hash(result.conditions)!==hash(p.conditions))fail('comparison conditions differ: '+c.id+'/'+mode);
   if(typeof result.report!=='string'||!result.report.trim()||result.report_sha256!==hash(result.report))fail('comparison report hash mismatch: '+c.id+'/'+mode);
   if(!['engineering-synthetic','actual-model','actual-host'].includes(result.evidenceScope))fail('comparison evidenceScope invalid');
   if(result.metrics?.tokens!==null&&(!Number.isFinite(result.metrics?.tokens)||result.metrics.tokens<0))fail('comparison tokens invalid');
   results[mode]=result;
  }
  let sealedOutcome;
  if(revealOutcomes){sealedOutcome=await read(path.join(directory,'sealed',c.id+'.json'));if(sealedOutcome.id!==c.id||sealedOutcome.sha256!==hash(sealedOutcome.outcome))fail('sealed outcome binding mismatch');}
  rows.push({id:c.id,knownDevelopmentSample:c.knownDevelopmentSample,results,...(revealOutcomes?{sealedOutcome}:{})});
 }
 return {schema:'liuren-evaluation-comparison-v1',purpose:p.purpose,conditions:p.conditions,rows,complete:rows.every(r=>modes.every(m=>r.results[m])),actualModelComparisons:rows.filter(r=>modes.every(m=>r.results[m]?.evidenceScope==='actual-model')).length,predictiveValidityEstablished:false,notes:['same condition/input/report hashes revalidated at comparison; report metrics are assessor observations, not proof of semantic correctness','engineering-synthetic results cannot establish prediction accuracy','tokens unavailable remain null; sealed directory is excluded from model inputs but filesystem isolation requires host permissions']};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const [action,requestPath]=process.argv.slice(2),req=await read(requestPath);if(!['plan','record','compare'].includes(action))fail('usage: plan|record|compare request.json');console.log(JSON.stringify(await ({plan,record,compare}[action])(req),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
