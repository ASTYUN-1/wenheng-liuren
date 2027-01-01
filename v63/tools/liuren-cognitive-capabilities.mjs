// Registered read-only capabilities; no arbitrary shell, path, API or model execution.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {compute} from './liuren-deterministic-io.mjs';
import {resolveChartArchive} from './liuren-adjudication-files.mjs';
import {createStrengthAIView} from './liuren-cognitive-professional/index.mjs';
const exec=promisify(execFile);
export function createLocalCapabilities({root}){
 async function bound(binding){const p=JSON.parse(await fs.readFile(path.join(root,'.opencode/liuren-active.json'),'utf8'));if(p.methodVersion!==binding.sourceVersion)throw Error('CAPABILITY_SOURCE_VERSION_CHANGED: use the task bound reference reader or explicitly rebind preparation');return p;}
 return {
  strength:{readOnly:true,version:'liuren-strength-existing-v1',execute:async({packet,binding,request,signal})=>{
   await bound(binding);if(signal.aborted)throw Error('ABORTED');
   const input=request?.action?request:{action:'strength',strength:request};
   if(input.action!=='strength'||Object.keys(input).some(k=>!['action','strength'].includes(k)))throw Error('CAPABILITY_STRENGTH_ONLY');
   const chart=(await resolveChartArchive(root,{chart:packet.chart})).chart;
   const value=compute(input,chart.facts,{root});
   return {...value,professional_ai_view:createStrengthAIView(chart.facts,input.strength,{sourceVersion:binding.sourceVersion,chartVersion:binding.chartSha256,shensha:chart.engine_context?.shensha_resolution})};
  }},
  book_search:{readOnly:true,version:'liuren-original-book-search-v1',execute:async({binding,request,signal})=>{
   await bound(binding);
   if(!request||typeof request.query!=='string'||!request.query.trim()||Object.keys(request).some(k=>!['query','book','limit'].includes(k))||(request.book!==undefined&&typeof request.book!=='string'))throw Error('CAPABILITY_BOOK_QUERY_INVALID');
   const response=await exec(process.env.LIUREN_PYTHON??'python',['-X','utf8',path.join(root,'tools/liuren-materials.py'),'--request',JSON.stringify({...request,action:'book_search'})],{cwd:root,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4*1024*1024,signal});
   return {schema:'liuren-cognitive-book-receipt-v1',sourceVersion:binding.sourceVersion,query:request,raw:response.stdout,sourceType:'classical_or_modern_author_as_returned',semanticReadingComplete:false};
  }}
 };
}
