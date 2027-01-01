import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {executeScopedQuery} from './liuren-cognitive-professional/index.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export async function researchScopedQuery({query,runRetrievalMode='ordinary'}){
 return executeScopedQuery(query,{runRetrievalMode,search:async q=>{
  const raw=execFileSync(process.env.LIUREN_PYTHON??'python',['-X','utf8',path.join(root,'tools/liuren-cognitive-research-backend.py')],{cwd:root,input:JSON.stringify(q),encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:4*1024*1024});
  const parsed=JSON.parse(raw);if(!Array.isArray(parsed))throw Error('RESEARCH_BACKEND_RESULT_INVALID');return parsed;
 }});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const req=JSON.parse((await fs.readFile(process.argv[2],'utf8')).replace(/^\uFEFF/,''));console.log(JSON.stringify(await researchScopedQuery(req),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
