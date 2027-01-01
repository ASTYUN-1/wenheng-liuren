import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRuntime,digest} from '../cognitive-runtime/index.mjs';
import {createLocalCapabilities} from '../liuren-cognitive-capabilities.mjs';
import * as professional from '../liuren-cognitive-professional/index.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const read=async rel=>JSON.parse(await fs.readFile(path.join(root,rel),'utf8'));
async function harness(){
 const storeDir=await fs.mkdtemp(path.join(os.tmpdir(),'cognitive-capability-'));
 const active=await read('.opencode/liuren-active.json'),source=await read('output/liuren-dynamic-upgrade-20261116/professional/02-chart.json'),chart=source.facts??source;
 const runtime=createRuntime({storeDir,professional,capabilities:createLocalCapabilities({root})});
 await runtime.init({id:'development',mode:'development',packet:{question:'fixed neutral engineering example',chart:{source:'fixed program chart; engineering only',facts:chart}},binding:{release:active.release,sourceVersion:active.methodVersion,chartSha256:digest(chart)}});
 const act=async action=>{const req=await runtime.requestDecision('development');const a=await runtime.acceptDecision('development',{requestId:req.requestId,expectedVersion:req.expectedVersion,decision:{schema:'liuren-cognitive-decision-v1',requestId:req.requestId,expectedVersion:req.expectedVersion,diagnosis:{gap:action.gap,publicBasis:'actual local read-only capability integration test'},action}});return runtime.execute('development',{expectedVersion:a.version,action:a.action});};
 return {runtime,act};
}
test('guarded real strength and original-book calls write complete bound receipts to state',async()=>{
 const {runtime,act}=await harness(),strength=await read('output/liuren-dynamic-upgrade-20261116/professional/03-strength-request.json');
 const base={type:'VERIFY',operation:'capability',purpose:'verify registered deterministic implementation',gap:'actual tool receipt missing',expectedChange:'bound tool fact with complete receipt'};
 await act({...base,id:'strength-action',target:'strength-fact',inputs:{capability:'strength',request:strength,dependsOn:[]}});
 const before=await runtime.read('development');assert.equal(before.entries['strength-fact'].source.type,'tool_fact');assert.equal(before.entries['strength-fact'].content.receipt.professional_ai_view.schema,'liuren-professional-ai-view-v1');
 await act({...base,id:'book-action',target:'book-fact',inputs:{capability:'book_search',request:{query:'空亡',book:'LF',limit:1},dependsOn:[{id:'strength-fact',version:1}]}});
 const s=await runtime.read('development'),result=JSON.parse(s.entries['book-fact'].content.receipt.raw);assert.deepEqual(result.coverage.books,['LF']);assert.equal(result.coverage.cases_searched,false);assert.equal(result.coverage.experience_searched,false);assert.equal(s.entries['book-fact'].dependsOn[0].id,'strength-fact');assert.equal(s.metrics.actions,2);
});
test('capability registry rejects arbitrary shell and unrecognized book selector',async()=>{
 const {act}=await harness(),base={id:'bad',type:'DEEPEN',operation:'capability',target:'bad-result',purpose:'boundary check',gap:'unsafe capability',expectedChange:'rejection',inputs:{capability:'shell',request:{cmd:'echo should-not-run'},dependsOn:[]}};
 await assert.rejects(()=>act(base),/CAPABILITY_NOT_REGISTERED/);
 const caps=createLocalCapabilities({root}),active=await read('.opencode/liuren-active.json');await assert.rejects(()=>caps.book_search.execute({binding:{sourceVersion:active.methodVersion},request:{query:'空亡',books:['LF']},signal:new AbortController().signal}),/CAPABILITY_BOOK_QUERY_INVALID/);
});
