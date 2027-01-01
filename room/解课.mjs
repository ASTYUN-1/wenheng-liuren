import {readFileSync} from 'node:fs';
import {hash,element,fiveRelation,xunFacts} from './内核/tools/liuren-deterministic.mjs';
import {explore} from './内核/六壬理法研究/13-学用联想/用端/旁通.mjs';
import {fromRequest,plateForRG} from './内核/六壬理法研究/13-学用联想/用端/graph.mjs';
import {interactions} from './内核/六壬理法研究/13-学用联想/用端/关系作用.mjs';
import {classify} from './内核/六壬理法研究/13-学用联想/用端/取类.mjs';
import {discern,hourView,lifeReview} from './内核/六壬理法研究/13-学用联想/用端/辨用.mjs';
import {reason} from './内核/六壬理法研究/13-学用联想/用端/理法.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const config=JSON.parse(read('模式.json'));
const fixed=config.模式==='固定单课';
function verify(){
 const list=JSON.parse(read('核对清单.json'));
 for(const path in list)if(hash(read(path))!==list[path])throw Error(`与创建时内容不同：${path}。先请主持人复核。`);
 return {模式:config.模式,已核文件:Object.keys(list).length,含义:'只核本室清单内文件，不证明隔离或预测效果。'};
}
function checkKeys(o,keys){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))throw Error('只接本题允许字段，见操作.md')}
// 看盘 v2 仅改变输出，不向复查工具传入展示文本，不再排盘。
const lessons=['B','E','D','F'],passes=['初','中','末'];
const courseNames=new Set('元首 重审 始入 比用 知一 涉害 见机 察微 缀瑕 复等 遥克 蒿矢 弹射 昴星 昂星 别责 八专 伏吟 反吟 返吟 井栏射'.split(' '));
const flags=p=>[...(p.旬空?['旬空']:[]),...(p.坐空?['坐空']:[])];
function basic(g,request){
 const {xun}=xunFacts(g.day);
 const base={日干寄宫:g.nodes.A.寄,旬首:xun,旬空:g.旬空};
 if(!g.起课资料)return {起法:'给定四上',日柱:g.day,...base};
 const {四柱,月将,占时,贵法,设置}=g.起课资料;
 const manual=request.mode==='manual-pillars';
 return {起法:manual?'手柱':'正时',...(!manual?{北京时间:g.月气.北京时间,换将:设置.yuejiang}:{}),
  四柱,月将,占时,...base,贵人起例:贵法.rule,昼夜贵:贵法.actual_zhouye,贵人乘支:贵法.heaven_branch,
  贵人所临:贵法.earth_position,顺逆:贵法.direction,涉害设置:设置.shehai};
}
function lessonView(n){
 const lower={B:'A',E:'B',D:'C',F:'D'};
 const order={生:'上生下',被生:'下生上',克:'上克下',被克:'下克上',比和:'比和'};
 return Object.fromEntries(lessons.map(k=>{
  const down=n[lower[k]].value,up=n[k].value;
  return [n[k].name,{位:k,下:down,上:up,将:n[k].将,上下:order[fiveRelation(up,down)]}];
 }));
}
function passView(g,plate){
 if(!g.tr)return null;
 const rows={};
 for(const id of passes){
  const n=g.nodes[id],p=plate?.[n.value];
  rows[id]={六亲:p?.六亲,遁:p?.遁,支:n.value,将:p?.将,空亡:flags(n)};
 }
 // 课名与实际坐标分列。别责、八专等不能假定中、末必是前一传的上神。
 if(plate){
  const [a,b,c]=g.tr;
  rows.取传={课体所列:g.看盘索引.课体.filter(t=>courseNames.has(t)),
   初同上神:lessons.filter(k=>g.nodes[k].value===a).map(k=>g.nodes[k].name),
   中为初上:plate[a].直接阴神===b,末为中上:plate[b].直接阴神===c};
 }
 return rows;
}
function lifeView(g,count){
 return Array.from({length:count},(_,i)=>{
  const seq=i+1,p=g.人物资料?.[i],n=g.nodes;
  const mark=(id,source)=>{
   const base=n[id+seq],up=n[id+seq+'上'];
   return base?{支:base.value,上神:up.value,乘将:up.将,来源:source??'给定'}:null;
  };
  const person={序:seq,性别:p?.性别,本命:mark('命',p?.命源),行年:mark('年',p?.年源)};
  for(const k of ['本命候选','行年候选'])if(p?.[k]?.length)person[k]=Object.fromEntries(p[k]);
  if(p?.冲突?.length)person.冲突=p.冲突;
  return person;
 });
}
function palaceView(g,plate){
 const sky={},ground={},points={};
 const add=(map,s,name)=>(map[s]??=[]).push(name);
 for(const [id,n] of Object.entries(g.nodes)){
  if(n.layer==='天盘'){
   add(sky,n.value,n.name);
   points[n.value]=n;
  }else if(id==='A')add(ground,n.寄,'干寄');
  else add(ground,n.value,n.name);
 }
 if(!plate)return Object.fromEntries(Object.entries(points).map(([s,n])=>[s,{
  临:n.临,空亡:flags(n),神临地:n.自临,兼位:sky[s],地位:ground[n.临]??[]
 }]));
 add(sky,g.nodes.时.value,'先锋');
 return Object.fromEntries(Object.entries(plate).map(([s,p])=>[s,{
  临:p.临,将:p.将,遁:p.遁,六亲:p.六亲,空亡:flags(p),
  神行:element(s),将行:element(p.将),神气:p.支五气,将气:p.将五气,
  日见神:p.日见支,神临地:p.支临地,将临神:p.将见乘支,将临地:p.将临地,
  将对神:p.将对支,神对地:p.支对临地,神将战:p.神将战,
  阴神:p.直接阴神,阴将:p.阴神乘将,兼位:sky[s]??[],地位:ground[p.临]??[],煞:p.煞
 }]));
}
function chartView(g,plate,j,{来源,同盘核对}){
 const base={版本:'六壬看盘/2',来源,基础信息:basic(g,j.request)};
 if(plate){
  const {北京时间,...season}=g.月气;
  base.月气=season;
 }
 base.四课=lessonView(g.nodes);
 base.三传=passView(g,plate);
 base.年命=lifeView(g,j.request?.participants?.length??j.chart?.life?.length??0);
 if(!plate)return {...base,已见天支:palaceView(g),同盘核对};
 const {毕法赋,课体,课经特征}=g.看盘索引;
 return {...base,八门联读:hourView(g),十二宫:palaceView(g,plate),毕法赋,课经:{课体,原列特征:课经特征},同盘核对};
}
// 每课、每传、每宫各占一行。值仍是具名字段，读者不必记列序。
function formatChart(data){
 const groups=new Set(['四课','三传','年命','八门联读','十二宫','已见天支','课经']);
 const entry=([k,v])=>JSON.stringify(k)+': '+JSON.stringify(v);
 const lines=Object.entries(data).map(([k,v])=>{
  if(!groups.has(k)||!v||!Object.keys(v).length)return entry([k,v]);
  const list=Array.isArray(v);
  const rows=list?v.map(x=>JSON.stringify(x)):Object.entries(v).map(entry);
  return JSON.stringify(k)+': '+(list?'[':'{')+'\n    '+rows.join(',\n    ')+'\n  '+(list?']':'}');
 });
 return '{\n  '+lines.join(',\n  ')+'\n}';
}
const finder=()=>import('./内核/六壬理法研究/13-学用联想/用端/查用.mjs');
const courses=()=>import('./内核/六壬理法研究/13-学用联想/用端/北海课经.mjs');
async function run(mode,j){
 const receipt=verify();
 if(mode==='自检')return receipt;
 const base=['chart','request','question','background'];
 const opts=['topic','study','catalog','direction'];
 const extra={课经:['study'],查用:['lookup'],看盘:['view'],年命:['focus'],旁通:['reading','shelf'],异读:['readings'],理法:['principle'],关系:[],取类:['seek'],辨用:['review'],会纂:['chapter',...opts],分占:['category',...opts]};
 if(!Object.hasOwn(extra,mode))throw Error('不支持的模式，见操作.md');
 checkKeys(j,[...base,...extra[mode]]);
 if(fixed){if('chart' in j||'request' in j)throw Error('本室已定盘，请勿换盘');j.request=JSON.parse(read('固定起法.json'))}
 const {question,background,chart,request}=j;
 if(question!==undefined&&(typeof question!=='string'||!question.trim()||question.length>2000)||background!==undefined&&(!question||typeof background!=='string'||background.length>700))throw Error('原问或背景无效');
 if(mode==='查用'&&!('request' in j||'chart' in j))return {查用:(await finder()).lookup({lookup:j.lookup})};
 if(mode==='课经'&&!('request' in j||'chart' in j))return {课经:(await courses()).readBook(j)};
 if(mode==='旁通')return explore(j);
 if(mode==='看盘'&&(question||background))throw Error('看盘只收盘据，不附题面');
 if(mode==='看盘'&&j.view!==undefined&&!['v1','v2'].includes(j.view))throw Error('看盘 view 仅支持 v1 或 v2');
 const byType=mode==='分占',consult=byType||mode==='会纂';
 const sections={天时:'天时',婚恋:'婚姻',婚姻:'婚姻',感情:'婚姻',失物:'贼盗',贼盗:'贼盗',学业:'选举',考试:'选举',科举:'选举',选举:'选举',出行:'出行',行人:'行人',疾病:'疾病',
  仕宦:'仕宦',工作事业:'仕宦',工作:'仕宦',事业:'仕宦',求职:'仕宦',升迁:'仕宦',调动:'仕宦',留任:'仕宦',趋谒:'趋谒',求助:'趋谒',请托:'趋谒',拜访:'趋谒',
  求财:'求财',买卖:'买卖',交易:'买卖',讨债:'讨债',追讨:'讨债',回款:'讨债',候款:'讨债',占讼:'占讼',官讼:'占讼',诉讼:'占讼',
  阳宅:'阳宅',家宅:'阳宅',住宅:'阳宅',
  阴地:'阴地',阴宅:'阴地',
  迁移:'迁移',搬家:'迁移',迁居:'迁移',搬迁:'迁移',
  香火:'香火',神像:'香火',
  孕产:'孕产',胎产:'孕产',
  武事:'武事',武举:'武事',
  隐遁:'隐遁',
  逃亡:'逃亡',
  田蚕:'田蚕',农桑:'田蚕',
  六畜:'六畜',宠物:'六畜',家畜:'六畜',
  岁占:'岁占',流年:'岁占',流月:'岁占',年运:'岁占'};
 if(byType&&(typeof j.category!=='string'||!Object.hasOwn(sections,j.category)))throw Error('分占需明确占类，章名可选 '+[...new Set(Object.values(sections))].join('、'));
 let chapter=byType?sections[j.category]:j.chapter;
 // 指定的条号可确定唯一章名，不凭原问自动选章，也不覆盖明给的章名。
 if(mode==='会纂'&&chapter===undefined&&Array.isArray(j.study)&&j.study.length){
   const {articleChapter}=await finder();
   chapter=articleChapter(j.study[0]);
   if(!chapter||j.study.some(id=>articleChapter(id)!==chapter))throw Error('会纂省略章名时，study 须为同一章的有效条号。跨章请分开查。');
 }
 if(consult&&!Object.values(sections).includes(chapter))throw Error('会纂需明确受支持的章名');
 if(consult&&chapter!=='出行'&&j.direction!==undefined)throw Error('仅出行可指定去方地支');
 const g=await fromRequest(j,{withIndex:mode==='看盘'||mode==='年命'||mode==='查用'||mode==='课经'||consult}),plate=plateForRG(g);
 const identity=hash({day:g.day,upper:g.upper,tr:g.tr,period:g.月气,nodes:g.nodes,plate,待核:g.年命待核});
 const result={同盘核对:identity,日:g.day,四上:g.upper,三传:g.tr,来源:fixed?'固定快照':g.起法,旬空:g.旬空,年命待核:g.年命待核};
 if(mode==='年命')return {...result,年命:lifeReview(g,lifeView(g,request?.participants?.length??chart?.life?.length??0),j.focus)};
 if(mode==='查用')return {...result,查用:(await finder()).lookup({lookup:j.lookup},g)};
 if(mode==='课经')return {...result,课经:(await courses()).readBook(j,g,plate)};
 if(mode==='看盘'&&j.view!=='v1')return chartView(g,plate,j,result);
 if(mode==='看盘')return {...result,...g.看盘索引,月气:g.月气,...(plate?{八门联读:hourView(g)}:{}),盘位:g.nodes,十二宫:plate&&Object.values(plate).map(t=>[t.支+'临'+t.临,t.将,'遁'+t.遁,t.六亲,t.神将战,t.煞.join('、')]),说明:'A干 B干上 C支 D支上 E干阴 F支阴。上神顺序BEDF，时与时上分开；简盘缺项不补。'};
 if(mode==='异读'){
   if(!Array.isArray(j.readings)||j.readings.length<2||j.readings.length>4)throw Error('异读只比较2到4段已有读法，不为凑数强行增解');
   const rows=[];
   for(const reading of j.readings){
     if(typeof reading!=='string'||!reading.trim())throw Error('请提供有内容的独立读法');
     const o=await explore({reading,request,chart,question,background});
     const r=o.复查;
     rows.push({读法:reading,已核:r.盘据成立,未核:r.未核到,同源提醒:r.依赖提醒,拆证:r.拆证&&Object.fromEntries(['孟仲季','深度'].map(m=>[m,r.拆证[m]?.逐处抽掉?.filter(x=>!x.仅少此项).map(x=>x.去掉)??'未核']))});
   }
   const refs=new Set(rows.flatMap(r=>r.已核));
   return {...result,分读:rows,字面共用:[...refs].filter(k=>rows.filter(r=>r.已核.includes(k)).length>1),同位与同空:(await explore({chart,request})).盘,
    提醒:'只核括号中的盘据，未标注不等于错。共用关系不重复计票，没有共用也不代表独立。拆证栏列出相应口径下不能单独抽掉的已标关系，详查用旁通。由解课者判断同归、互补或互斥；不以多少裁决。'};
 }
 if(mode==='关系')return {...result,作用:interactions(g,j)};
 if(consult){
   const read=chapter==='天时'?(await import('./内核/六壬理法研究/13-学用联想/用端/会纂天时.mjs')).readWeather
    :(await import('./内核/六壬理法研究/13-学用联想/用端/会纂六章.mjs')).readSix;
   const {topic,study,catalog,direction}=j;
   const 会纂=read(g,plate,{chapter,topic,study,catalog,direction});
   const {chapterHints,relatedQuestions}=await finder();
   const 同题提示=会纂.分题.length?chapterHints(chapter,会纂.分题):undefined;
   return byType?{...result,分占:{占类:j.category,会纂,同题提示,...relatedQuestions(同题提示)}}:{...result,会纂,同题提示};
 }
 if(mode==='辨用'){
   if(!question&&j.review===undefined)throw Error('辨用请指定 review，如 {"ask":"回款"}。');
   return {...result,辨用:discern(g,j.review)};
 }
 if(mode==='取类'){
   if(!question)throw Error('取类需给原问');
   const 取类=classify(j,g);
   if(plate&&!j.seek&&取类.状态==='暂缓')取类.另查='有明确动作与所向时，可用查用找动作，再给 seek.action 和本盘的 seek.to。';
   return {...result,取类};
 }
 if(!question&&j.principle?.terms===undefined)throw Error('理法请指定 principle.terms。');
 const 理法=reason(j.principle?.terms!==undefined?{principle:j.principle}:j,g,null,null);
 if(理法.目录)Object.assign(理法.目录,(await finder()).otherEntries(j.principle.terms,理法.目录.未收词));
 return {...result,理法};
}
try{
 const mode=process.argv[2]??'自检';
 const job=mode==='自检'?{}:JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''));
 const result=await run(mode,job);
 console.log(result.版本==='六壬看盘/2'?formatChart(result):JSON.stringify(result,null,2));
}catch(e){console.error('未完成：'+e.message);process.exitCode=1}
