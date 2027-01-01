import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {plan,record,compare} from '../liuren-cognitive-evaluate.mjs';
test('sealed answer is absent from all comparable inputs and unknown tokens stay null',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'liuren-eval-'));
 const conditions={model:'requested-model; actual unprovided',materialVersion:'development-v1',budget:{actions:8}};
 const p=await plan({directory,conditions,cases:[{id:'dev',question:'synthetic protocol check',packet:{facts:[{id:'f',text:'source A'}]},outcome:'SEALED_SECRET',knownDevelopmentSample:true}]});
 for(const mode of p.modes){const input=await fs.readFile(path.join(directory,'inputs',`dev-${mode}.json`),'utf8');assert.equal(input.includes('SEALED_SECRET'),false);await record({directory,result:{caseId:'dev',mode,input_sha256:p.cases[0].input_sha256,conditions,evidenceScope:'engineering-synthetic',report:'transport only',metrics:{calls:0}}});}
 const v=await compare({directory});assert.equal(v.complete,true);assert.equal(v.actualModelComparisons,0);assert.equal(v.rows[0].results.dynamic.metrics.tokens,null);assert.equal(JSON.stringify(v).includes('SEALED_SECRET'),false);
});
test('known sample and embedded feedback reject predictive blind use',async()=>{
 const conditions={model:'x',materialVersion:'x',budget:{actions:1}};
 await assert.rejects(()=>plan({directory:path.join(os.tmpdir(),'eval-'+Date.now()),conditions,purpose:'prediction-blind',cases:[{id:'dev',question:'q',packet:{},knownDevelopmentSample:true}]}),/known development/);
 await assert.rejects(()=>plan({directory:path.join(os.tmpdir(),'eval-'+Date.now()),conditions,cases:[{id:'dev',question:'q',packet:{feedback:'known'}}]}),/feedback key/);
});
test('conditions and immutable duplicate records cannot silently drift',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'liuren-eval-')),conditions={model:'x',materialVersion:'x',budget:{actions:1}};
 const p=await plan({directory,conditions,cases:[{id:'dev',question:'q',packet:{}}]});const result={caseId:'dev',mode:'55',input_sha256:p.cases[0].input_sha256,conditions,evidenceScope:'engineering-synthetic',report:'r'};
 await assert.rejects(()=>record({directory,result:{...result,conditions:{...conditions,model:'y'}}}),/conditions differ/);await record({directory,result});await assert.rejects(()=>record({directory,result}),/EEXIST/);
});


test('compare revalidates saved result and input artifact bindings against plan',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'liuren-eval-revalidate-')),conditions={model:'x',materialVersion:'x',budget:{actions:1}};
 const p=await plan({directory,conditions,cases:[{id:'dev',question:'q',packet:{facts:['neutral']}}]});
 for(const mode of p.modes)await record({directory,result:{caseId:'dev',mode,input_sha256:p.cases[0].input_sha256,conditions,evidenceScope:'engineering-synthetic',report:'r'}});
 const resultPath=path.join(directory,'results/dev-dynamic.json'),original=await fs.readFile(resultPath,'utf8');
 for(const mutate of [r=>r.caseId='other',r=>r.mode='55',r=>r.input_sha256='changed',r=>r.conditions.model='changed',r=>r.conditions.budget.actions=99,r=>r.report='changed',r=>r.report_sha256='changed']){
  const r=JSON.parse(original);mutate(r);await fs.writeFile(resultPath,JSON.stringify(r));await assert.rejects(()=>compare({directory}),/comparison/);await fs.writeFile(resultPath,original);
 }
 const inputPath=path.join(directory,'inputs/dev-dynamic.json'),inputOriginal=await fs.readFile(inputPath,'utf8');
 const input=JSON.parse(inputOriginal);input.packet.facts=['tampered'];await fs.writeFile(inputPath,JSON.stringify(input));await assert.rejects(()=>compare({directory}),/input artifact binding/);await fs.writeFile(inputPath,inputOriginal);
 assert.equal((await compare({directory})).complete,true);
});
