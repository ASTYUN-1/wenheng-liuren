#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRuntime} from './index.mjs';
import * as professional from '../liuren-cognitive-professional/index.mjs';
import {createLocalCapabilities} from '../liuren-cognitive-capabilities.mjs';

export async function main(argv=process.argv.slice(2)){
 const [command,...rest]=argv,opts={};for(let i=0;i<rest.length;i+=2){if(!rest[i]?.startsWith('--')||rest[i+1]===undefined)throw Error('Expected --name value');opts[rest[i].slice(2)]=rest[i+1];}
 const read=async f=>JSON.parse((await fs.readFile(path.resolve(f),'utf8')).replace(/^\uFEFF/,''));
 const root=fileURLToPath(new URL('../../',import.meta.url));
 const runtime=createRuntime({storeDir:opts.store??'output/liuren-cognitive-state',professional,capabilities:createLocalCapabilities({root})});
 let result;
 if(command==='init'){result=await runtime.init({id:opts.id,mode:opts.mode??'development',packet:await read(opts.packet),binding:await read(opts.binding),materials:opts.materials?await read(opts.materials):{},budget:opts.budget?await read(opts.budget):{}});result={id:result.id,version:result.version,mode:result.mode,trustedPacket:result.packet.trusted};}
 else if(command==='request')result=await runtime.requestDecision(opts.id);
 else if(command==='context')result=await runtime.context(opts.id);
 else if(command==='status')result=await runtime.read(opts.id);
 else if(command==='recover')result=await runtime.recover(opts.id);
 else if(command==='decide'){
  const decision=await read(opts.file);result=await runtime.acceptDecision(opts.id,{requestId:decision.requestId,expectedVersion:decision.expectedVersion,decision});
  if(opts.execute!=='false'){result={decision:result,execution:await runtime.execute(opts.id,{expectedVersion:result.version,action:result.action})};}
 }
 else throw Error('Commands: init --id ID --packet FILE --binding FILE [--mode development]; request|context|status|recover --id ID; decide --id ID --file FILE [--execute false]. All accept --store DIRECTORY. Live identity is available only in an authenticated host adapter.');
 const raw=JSON.stringify(result,null,2)+'\n';if(opts.out)await fs.writeFile(path.resolve(opts.out),raw,{flag:'wx'});else process.stdout.write(raw);return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write(JSON.stringify({error:error.code??'CLI_ERROR',message:error.message,details:error.details??{}})+'\n');process.exitCode=1;});
