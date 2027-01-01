import {counter} from './拆证.mjs';
import {above,orbit,paths} from './翻面.mjs';
// 开放语义由解课者提出。本模块只认可以从当前图复核的字、状态与有向关系。
import {fromRequest} from './graph.mjs';
import {readFileSync} from 'node:fs';
import {analogues,mirror} from './移位.mjs';
const data=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
const roots=data('../../15-取象与作用/用端/本象.json').逐项;
const book=data('理法关联.json');
const symmetric=new Set(['六合','六冲','六害','六破','比和','同字','自刑候选']);
const unique=a=>[...new Set(a)];

const factsOf=g=>{
  const facts=new Map(), list=[];
  const put=(key,roles,label,reverse)=>{
    const item={key,roles,label};facts.set(key,item);list.push(key);
    if(reverse)facts.set(reverse,item);
  };
  for(const [k,n] of Object.entries(g.nodes)){
    const suffix=['='+n.value,'本宫见'+above(g,n)];
    if(n.将)suffix.push('乘'+n.将);
    if(n.临)suffix.push('临'+n.临);
    if(n.旬空)suffix.push('旬空');
    if(n.坐空)suffix.push('坐空');
    if(typeof n.五气==='string')suffix.push('气'+n.五气);
    for(const s of suffix)put(k+s,[k],s);
  }
  for(const [a,r,b] of g.edges)put(a+r+b,[a,b],r,symmetric.has(r)?b+r+a:null);
  return {facts,list};
};
function index(g){
 const {facts,list}=factsOf(g);
 const groups=new Map();
 for(const [k,n] of Object.entries(g.nodes)){
   const id=n.layer+n.value;
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(k);
 }
 const same=Array.from(groups.values()).filter(x=>x.length>1);
 const shared=g.旬空.map(z=>({空支:z,旬空:[],坐空:[]}));
 for(const [k,n] of Object.entries(g.nodes))if(n.layer==='天盘')for(const f of shared){
   if(n.value===f.空支)f.旬空.push(k);
   if(n.临===f.空支)f.坐空.push(k);
 }
 const reps=new Set(Array.from(groups.values(),a=>a[0]));
 const edges=list.filter(k=>{const {roles,label}=facts.get(k);return roles.length===2 && (['上神','续传'].includes(label)||roles.every(x=>reps.has(x)))});
 const symbols=unique(Object.values(g.nodes).flatMap(n=>[n.value,n.将])).filter(k=>roots[k]);
 const source=Object.fromEntries(symbols.map(x=>[x,roots[x].map(o=>o.象义+'·'+o.层级).join(' / ')]));
 const view={日:g.day,四上:g.upper,三传:g.tr,起法:g.起法,旬空:g.旬空,月气:g.月气,年命待核:g.年命待核,
   位置:Object.fromEntries(Object.entries(g.nodes).map(([k,n])=>[k,[n.name+n.value,n.寄&&'寄'+n.寄,n.临&&'临'+n.临,n.将&&'乘'+n.将,n.旬空&&'旬空',n.坐空&&'坐空',n.五气,n.自临&&'自临'+n.自临,n.将对支&&'将对支'+n.将对支].filter(Boolean).join(' ')])),
   同层同字:same,同源空:shared.filter(x=>x.旬空.length+x.坐空.length>1),关系:edges.join(' '),刑法:g.刑法,
   提醒:'同层同字的五行、支对只列代表位，批注可用原位。上神、续传按原位列，不等于时间先后或作用方向。未给的将、月气、年命不补。'};
 return {facts,list,view,source,nodes:g.nodes};
}
function stems(g,roles){
 const names=unique(roles.flatMap(k=>[g.nodes[k].value,g.nodes[k].将]));
 return Object.fromEntries(names.filter(x=>roots[x]).map(x=>[x,roots[x].map(o=>[o.象义,o.层级,o.书证.map(t=>t.据).join('/'),o.不可推成].filter(Boolean).join(' · '))]));
}
// 对照时保留反例所在的原坐标，不用别处相同的支来补回。
function check(g,idx,reading,other){
 const refs=unique(Array.from(reading.matchAll(/〔([^〔〕\n]+)〕/gu),m=>m[1].trim()));
 if(refs.includes('')||(reading.match(/[〔〕]/g)||[]).length!==2*Array.from(reading.matchAll(/〔[^〔〕\n]+〕/gu)).length)throw Error('盘据用成对的〔〕，一对写一项');
 const found=unique(refs.map(k=>idx.facts.get(k)).filter(Boolean));
 const missing=refs.filter(k=>!idx.facts.has(k));
 const roles=unique(found.flatMap(f=>f.roles));
 const neighbors=idx.list.filter(k=>{const f=idx.facts.get(k);return f.roles.length===2&&!found.includes(f)&&f.roles.some(x=>roles.includes(x))});
 const result={原话仅作假设:reading,盘据成立:found.map(f=>f.key),未核到:missing,
   依赖提醒:found.filter(f=>f.roles.length===2&&f.roles.every(k=>g.nodes[k].layer==='天盘')&&g.nodes[f.roles[0]].value===g.nodes[f.roles[1]].value).map(f=>f.key+'是同一处兼位，不另立第二件事'),
   边界:!refs.length?'没有标注，保留想法，不称已有盘据。':missing.length?'有盘据未核到，先纠正或撤回依赖它的解释。':'只核括号内盘面事实，不认定括号外的人事、因果和结果。',
   原位还牵涉:neighbors.join(' '),本象备查:stems(g,roles)};
 if(other){
   const common=found.filter(f=>other.facts.has(f.key));
   const pending=found.filter(f=>!comparable(other.nodes,f));
   result.异盘同位={对照:other.view,仍见:common.map(f=>f.key),不再见:found.filter(f=>!common.includes(f)&&!pending.includes(f)).map(f=>f.key),材料不足:pending.map(f=>f.key),
    对照新增:other.list.filter(k=>!idx.facts.has(k)&&comparable(idx.nodes,other.facts.get(k))&&other.facts.get(k).roles.some(x=>roles.includes(x))),
    提醒:'同一个位置重新核字、将和空实。只撤回失去支撑的那半句。缺项不等于反证；不把对照盘冒充本课。'};
 }
 if(!missing.length&&found.length){
   result.换位试读=analogues(g,idx.facts,found,comparable);
   const shapes=mirror(g,idx.facts,found,comparable);
   if(shapes)result.整组换看=shapes;
   const report=counter(g,found,factsOf);
   if(report)result.拆证=report;
 }
 return result;
}
function comparable(nodes,{roles,label}){
 if(!roles.every(k=>Object.hasOwn(nodes,k)))return false;
 const n=nodes[roles[0]];
 const feature=['乘','气','临','旬空','坐空'].find(x=>label.startsWith(x));
 if(!feature)return true;
 return n[({乘:'将',气:'五气'})[feature]??feature]!=null;
}
function shelves(){
 return {读法:'先自己想，再从不同题材挑一段来改读；也可以全不选。以下为研究者转述或提问，非本盘命中，不能移植结局。',
   跨占对读:data('旁通对读.json'),
   期数书目:Object.entries(book.期数研读).map(([id,r])=>id+' '+r.题名),
   可回查:Object.entries(book.机制).map(([id,r])=>`${id}｜${r.倾向}（${r.据.slice(0,2).join('、')}）`),
   再查:'有原问与盘时，用理法的 principle.terms 查期数编号或题名；完整联想也用同一参数。条目供研读，不替本课选法。R壬归，B毕法赋全解；数字为本地LF行。'};
}
export async function explore(job){
 if(!job||typeof job!=='object'||Array.isArray(job))throw Error('请给单题对象');
 const {question,background,chart,request,reading,compare,shelf=false}=job;
 for(const x of [chart,request,compare,compare?.chart,compare?.request]){
   if(x!==undefined&&(!x||typeof x!=='object'||Array.isArray(x)))throw Error('本盘与对照须为对象');
 }
 if(Object.keys(job).some(k=>!['question','background','chart','request','reading','compare','shelf'].includes(k)))throw Error('只收本问、已知背景、本盘、试读、可选对照与书架');
 for(const [s,len] of [[question,2000],[background,700],[reading,3000]])if(s!==undefined&&(typeof s!=='string'||!s.trim()||s.length>len))throw Error('原问、背景或试读格式错误');
 if(typeof shelf!=='boolean'||(background&&!question)||(!question&&!chart&&!request))throw Error('至少须原问或本盘；遮题时不送背景');
 if(!chart&&!request&&(compare||reading))throw Error('批注与换盘必须有本盘');
 if(compare&&(!reading||typeof compare!=='object'||Object.keys(compare).some(k=>!['chart','request'].includes(k))))throw Error('对照须带试读，只收另一份 chart 或 request');
 const out={版本:'旁通/1',视角:!question?'只看盘':!chart&&!request?'只看事':'合看',...(question?{原问:question,事前已知:background??''}:{})};
 if(!chart&&!request){out.任务='不用术语，把陌生物件的名字抹掉，说清它怎样工作；找一种外观不同却同样运作的东西，再改动一个条件看何时不像。留下不看盘也能猜到的说法，不算盘的发现。'}
 else {
   const g=await fromRequest(job),idx=index(g);
   out.盘=idx.view;
   out.换参照=orbit(g);
   out.牵连=paths(g,idx.facts);
   out.任务=question?'留意熟悉的材料和个人倾向使你先想到什么，再核所取的象为何贴合原问、作用于谁。不同读法可以同归或互补，同源不加票；只有同一条件下结论互斥才须取舍，难分则说明。扣掉题面已知，另提新细节时选最可核的一条，也可不提。':'不猜占类或结局。先用日常话描述一组位置共同造成的处境；想一个远例，再想同形却不能套的反例。等见原问再定人和事。';
   if(reading)out.复查=check(g,idx,reading,compare?index(await fromRequest(compare)):null);
   else out.本象可跳过=idx.source;
   out.用法='先自由想，无需选词或填角色。复查时可在 reading 的自然语言里夹写〔D生A〕〔B乘朱雀〕〔初旬空〕〔中=亥〕等实际盘据；复查不证明故事。';
 }
 if(shelf)out.旁通=shelves();
 return out;
}
if(import.meta.main){
 try{let raw='';process.stdin.setEncoding('utf8');for await(const part of process.stdin)raw+=part;
   console.log(JSON.stringify(await explore(JSON.parse(raw.replace(/^\uFEFF/,''))),null,2));
 }catch(e){console.error(JSON.stringify({error:e.message}));process.exitCode=1}
}
