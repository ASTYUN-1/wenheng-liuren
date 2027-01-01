// 仅以两份固定引擎枚举表检验“这几处能不能分开”。不读案例索引，不作频率占断。
import {readFileSync} from 'node:fs';
import {hash} from '../../../tools/liuren-deterministic.mjs';
import {project} from './graph.mjs';
const sources={孟仲季:'36b47982a89d6bbedfcbe19978d4b7be52fd33eff47e138a2363bb0a594719c4',深度:'2c788ab1d82b9cc3fdee53d0d1d03bd610494303ccdc952de5a0c2f44e8c42ce'};
const cache=new Map();
function matrix(mode,factsOf){
 if(cache.has(mode))return cache.get(mode);
 const raw=readFileSync(new URL(`../../02-盘面结构/取传-${mode}.json`,import.meta.url),'utf8').replace(/\r\n/g,'\n');
 const {rows,engineManifest}=JSON.parse(raw);
 const manifest=readFileSync(new URL('../../../tools/liuren-direct/legacy-engine-manifest.json',import.meta.url),'utf8');
 if(hash(raw)!==sources[mode]||hash(manifest)!==engineManifest||rows.length!==720)throw Error('取传表或排盘版本有变，待复核');
 const table=rows.map(({day,upper,tr})=>({day,upper,tr,keys:new Set(factsOf(project({day,upper,tr})).facts.keys())}));
 cache.set(mode,table);return table;
}
// 就地找反例：在与本次观察同形的盘里，哪些未被提及的关系会翻转？
function discover(g,hits,keys,factsOf){
 const {list,facts}=factsOf(g);
 const all=[],vary=[];
 for(const k of list){
   const f=facts.get(k);
   if(f.roles.length!==2||!f.roles.every(x=>/^[ABCDEF初中末]$/u.test(x))||['续传','上神'].includes(f.label)||keys.includes(k))continue;
   const positive=hits.filter(h=>h.keys.has(k));
   if(positive.length===hits.length){all.push(k);continue}
   const other=hits.find(h=>!h.keys.has(k));
   if(!positive.length||!other)continue;
   const {day,upper,tr}=other;
   vary.push({另看:k,同见:positive.length,反例:{day,upper,...(g.tr?{tr}:{})}});
 }
 return {另外总见:all,另有例外:vary.sort((a,b)=>b.同见-a.同见).slice(0,6),
   意义:'只看本盘另有的两位关系。总见不另加票；优先展示容易错认成必然的近例，非重要性或胜率。若只余一式，不作推广。'};
}
function review(mode,g,keys,factsOf){
 const rows=matrix(mode,factsOf);
 const base=rows.find(r=>r.day===g.day&&r.upper===g.upper);
 if(g.tr!==null&&base.tr!==g.tr)return {略过:'本盘三传不合此表，不以表改盘'};
 const result={同时满足:0}, hits=[];
 const gaps=keys.map(去掉=>({去掉,仅少此项:0}));
 for(const r of rows){
   const absent=keys.filter(k=>!r.keys.has(k));
   if(!absent.length){result.同时满足++;hits.push(r)}
   if(absent.length!==1)continue;
   const slot=gaps[keys.indexOf(absent[0])];slot.仅少此项++;
   if(!slot.反例||r.day===g.day&&slot.反例.day!==g.day)slot.反例={day:r.day,upper:r.upper,...(g.tr?{tr:r.tr}:{})};
 }
 if(hits.length>1)result.同形再看=discover(g,hits,keys,factsOf);
 result.逐处抽掉=gaps;return result;
}
export function counter(g,found,factsOf){
 const keys=found.filter(f=>f.roles.every(k=>/^[ABCDEF初中末]$/u.test(k))&&!/^(乘|气)/u.test(f.label)).map(f=>f.key);
 if(keys.length<2)return;
 const skip=found.map(f=>f.key).filter(k=>!keys.includes(k));
 const result={只比:keys,未纳入:skip,说明:'两口径各720式，不能相加。仅少此项为0，表示保留其余已标条件时拆不开，不另计证；反例是结构对照，可能另有差异，不是现实反例或替换原盘。'};
 try{for(const name of Object.keys(sources))result[name]=review(name,g,keys,factsOf)}
 catch(e){return {状态:'未运行',说明:'固定取传表或引擎指纹不可复核，不作同现推论。'}}
 return result;
}
