// 只读分课提要与当前盘。引擎原标、局部盘据、讲义要求分开呈现。
import {readFileSync} from 'node:fs';
import {ZHI,GAN,fiveRelation,relations,xunFacts} from '../../../tools/liuren-deterministic.mjs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';

const book=JSON.parse(readFileSync(new URL('北海课经.json',import.meta.url),'utf8'));
const names=new Map();
for(const [k,c] of Object.entries(book)){
 for(const word of [k,...c.相关]){
  if(names.has(word))throw Error('重名须分读 '+word);
  names.set(word,k);
 }
}
// 检索以讲义主条为准。只合并有据的异称。引擎细名可导读，不能拿来替换主条的条件。
// 据本室核定引擎的课经特征和格名、北海分课提要与校记。此表不写回引擎和讲义。
const 同称=new Set(['元胎','反吟','知一','高盖乘轩','淫逸','联茹','连茹','屯福']);
const 异写=new Map([['蒿失','蒿矢'],['昂星','昴星'],['淫佚','淫泆'],['并栏射','井栏射'],['溟蒙','溟濛']]);
const 分格={
 昴星:['昂星','虎视','掩目','转蓬','腾蛇掩目'],返吟:['井栏','并栏射'],淫泆:['淫佚'],
 八专:['独足'],玄胎:['生胎','绝胎','病胎','蓦越'],度厄:['长幼度厄'],盘珠:['回环(深度)'],
 轩盖:['高盖乘轩','高盖'],连珠:['顺茹','逆茹','夹定','夹定三传','夹定虚一'],
 灾厄:['伏殃','丧门'],魄化:['飞魂'],
 间传:['逆间','逆间传','登三天','涉三渊','向三阳','出三阳','冥阴','极阴','悖戾','负暄',
  '凝阴','时遁','转悖','变盈','溟濛','溟蒙','回明','断间传','入冥','盈阳']
};
// 只取讲中确有题辞的连茹细名，保留三传次序。
const 题辞=new Map();
for(const [tr,t] of Object.entries(book.连珠.逐传)){
 const 词=t.讲中引语.split(/[，、]/)[0];
 if(['正和','升阶','丽明','迎阳','流金','重阴'].includes(词))题辞.set(词,tr);
}
题辞.set('联芳','卯寅丑');
分格.连珠.push(...题辞.keys());
for(const [主条,别称] of Object.entries(分格)){
 if(!Object.hasOwn(book,主条))throw Error('课经缺主条 '+主条);
 for(const s of 别称){
  if(names.has(s)&&names.get(s)!==主条)throw Error('课名重叠 '+s);
  names.set(s,主条);
 }
}
const 标准写法=s=>s.normalize('NFKC').replace(/\s/g,'');
function 取名(s){
 const 词=标准写法(s);
 return names.has(词)?词:词.replace(/[课格卦]$/u,'');
}
const resolve=s=>names.get(取名(s));
export function courseNames(){
 const out=Object.fromEntries(Object.keys(book).map(k=>[k,[]]));
 for(const [词,名] of names)out[名].push(词);
 return out;
}
export function courseLink(s,tr){
 const 词=取名(s),可查=names.get(词)??null;
 if(词==='重审斩关')return {可查:null,归类:'合列，分开查',另查:['重审','斩关']};
 if(词==='阴不备'||词==='阳不备')return {可查:null,归类:'先分有无克遥，不按不备一名定课',另查:['别责','芜淫']};
 if(!可查||可查===词)return {可查};
 let 归类=同称.has(词)?'异名':异写.has(词)?'异写转查':'相关格归篇';
 if(词==='高盖')归类=tr&&tr!=='午卯子'?'近名参读，本传不合午卯子':'近名参读，核午卯子、月份与占类';
 if(词==='飞魂')归类='原格参读魄化，另核灾厄所记游魂起例';
 if(词==='蓦越')归类='参读玄胎。先核三传皆孟，另核日鬼乘马发用';
 if(词==='伏殃'||词==='丧门')归类='神煞参读，另核是否发用';
 if(词==='不备')归类='参读别责，不备有克另辨芜淫';
 if(词==='极阴'&&tr&&tr!=='丑亥酉')归类='间传参读，原标与丑亥酉式不同';
 if(题辞.has(词))归类='联茹题辞 '+题辞.get(词)+(tr&&tr!==题辞.get(词)?'，与本传不同':'');
 const 统一名=同称.has(词)?可查:异写.get(词);
 return {可查,归类,...(统一名?{统一名}:{})};
}
const restrains=(a,b)=>fiveRelation(a,b)==='克';
const join=(a,b)=>relations(a,b).some(r=>r.type==='六合');
const offset=(a,b)=>(ZHI.indexOf(b)-ZHI.indexOf(a)+12)%12;
const polar=s=>(GAN.includes(s)?GAN:ZHI).indexOf(s)%2;

function clues(g,plate){
 const found={};
 const note=(k,s)=>{(found[k]??=[]).push(s)};
 const {day,upper,tr,nodes,起课资料:base}=g;
 const [a,c]=day,[b,e,d,f]=upper,home=nodes.A.寄;
 const top=[...upper],low=[a,b,c,d],given=upper+(tr??'');
 const direct=top.map((v,i)=>fiveRelation(v,low[i]));
 const up=direct.filter(x=>x==='克').length,down=direct.filter(x=>x==='被克').length;
 const count='四个课位上克'+up+'、下贼'+down;
 const distinct=new Set(top).size;
 const step=offset(home,b);
 if(step===0)note('伏吟','天地同位');
 if(step===6)note('返吟','天地相冲，'+(up+down?'有克':'无克'));
 // 重复课不按位置重复计克。这里只列可以直接复核的形，不参与取传。
 if(distinct===4){
  if(up===1&&!down)note('元首',count);
  if(down===1)note('重审',count+(up?'':'，兼始入'));
  if(down===3||up===3)note('度厄',count+(down===3?'，长度厄':'，幼度厄'));
  if(down===4||up===4)note('无禄绝嗣',count+(down===4?'，绝嗣':'，无禄'));
  const eligible=top.filter((s,i)=>direct[i]===(down?'被克':'克'));
  if(eligible.length>1){
   const same=eligible.filter(s=>polar(s)===polar(a));
   note(same.length===1?'比用':'涉害',count+'，同类候选'+eligible.join('')+'，与干相比'+(same.join('')||'无')+'。仅查取法前提');
  }
 }else if(up+down)note('芜淫','四上有重，实余'+distinct+'位，上下有克。仅不备一路');
 if(!up&&!down&&step!==0&&step!==6){
  const incoming=top.filter(s=>restrains(s,a)),outgoing=top.filter(s=>restrains(a,s));
  if(b===d&&e===f&&distinct===2)note('八专','一三、二四各同，无直接克，不取遥');
  else if(incoming.length||outgoing.length)note('遥克',incoming.length?'上神克干，查蒿矢':'日干克上神，查弹射');
  else if(distinct===3)note('别责','实余三课，无直接克、无遥');
  else if(distinct===4)note('昴星','四课全，无直接克、无遥');
 }
 if(restrains(a,d)&&restrains(c,b))note('解离','真解离一路，干'+a+'克支上'+d+'，支'+c+'克干上'+b+'。夫妻行年正格另核');
 if(restrains(b,c)&&restrains(d,a))note('芜淫','交克一路，干上'+b+'克支'+c+'，支上'+d+'克干'+a);
 if(join(home,d)&&join(c,b))note('合欢','交车合，干寄'+home+'合支上'+d+'，支'+c+'合干上'+b+'。只记交合');
 if(join(b,d)){
  for(const k of ['合欢','和美'])note(k,'两上六合 '+b+d+'，两条共用');
 }
 if(top.includes('辰'))note('死奇','天罡辰见四上，单见不下断');
 const {xun,xungan}=xunFacts(day),head=xun[1];
 const qi='子戌'.includes(head)?'丑':'申午'.includes(head)?'子':'亥';
 const ganQi='午巳辰卯寅丑未申酉戌'[GAN.indexOf(a)];
 const at=z=>['干上','干阴','支上','支阴','初','中','末'].filter((_,i)=>given[i]===z).join('、');
 for(const [kind,z] of [['旬奇',qi],['干奇',ganQi]])if(given.includes(z))note('三奇',kind+z+'在'+at(z));
 const guard=[['干上',b],['支上',d],['发用',tr?.[0]]].filter(([,z])=>z&&'辰戌'.includes(z));
 if(guard.length)note('斩关',guard.map(([pos,z])=>pos+z).join('、'));
 if(plate){
  const noble=Object.values(plate).find(p=>p.将==='贵人');
  if(noble&&'卯酉'.includes(noble.临))note('励德','贵人乘'+noble.支+'临地盘'+noble.临);
  const pillars=base.四柱.map(x=>x?.[1]);
  if(pillars.length===4&&pillars.every(z=>z&&top.includes(z)))note('盘珠','四建'+pillars.join('')+'皆见四上，查天心'+(new Set(pillars).size<4?'，有重字须复核':''));
 }
 if(!tr)return found;
 const [i,m,l]=tr,zs=[...tr];
 const delta=offset(i,m);
 if(delta===offset(m,l)&&[1,2,10,11].includes(delta))note([1,11].includes(delta)?'连珠':'间传',tr+(delta<3?'顺进':'逆退')+'，每段'+Math.min(delta,12-delta)+'位');
 if(zs.every(z=>top.includes(z)))note('盘珠','回环，三传'+tr+'均见四上');
 if(zs.every(z=>'寅申巳亥'.includes(z)))note('玄胎','三传皆孟 '+tr);
 if(zs.every(z=>'子午卯酉'.includes(z)))note('三交','仅据三传皆仲 '+tr+'，严说另核日、干支上与所乘');
 if(tr==='巳戌卯')note('铸印','初巳、中戌、末卯，次序相符');
 if(tr==='午卯子')note('轩盖','传式午卯子，'+(base?'原盘月支'+base.四柱[1][1]:'月令未给')+'，须另核正七月、占类与败处');
 if([...given].every(z=>polar(z)===polar(i)))note('六纯','四上及三传皆'+(polar(i)?'阴':'阳'));
 if(tr.includes(head))note('六仪',xun+'旬首'+head+'在'+at(head));
 if(xungan[i]==='癸'&&nodes.初.临===head)note('闭口','旬尾'+i+'加旬首'+head+'发用');
 const family=tripleFamilies.find(([set])=>[...set].every(z=>tr.includes(z)));
 if(family){
  const name=({木:'曲直',火:'炎上',水:'润下',金:'从革'})[family[1]];
  note('全局',tr+'三合'+family[1]+'局，'+name);
  note('合欢','三传三合，与全局同据');
 }else if(zs.every(z=>'辰戌丑未'.includes(z))){
  note('全局','三传皆土，查稼穑，另论于三合');
  const marks=[];
  for(const z of new Set(given)){
   if(xungan[z]==='丁')marks.push('旬丁'+z+'在'+at(z));
   if(plate?.[z].煞.includes('天马'))marks.push('天马'+z+'在'+at(z));
  }
  note('游子','三土，'+(marks.join('、')||'四上三传未见已知动因')+(!plate?'，缺月令不排除天马':'')+'。按四上、三传标位，课见范围另辨');
 }
 if(['申酉戌','酉戌亥'].includes(tr))note('全局',tr+'，见从革宽说，非三合金局');
 if(plate){
  const hour=base.占时,jiang=plate[i].将;
  if(restrains(i,a)&&restrains(hour,a))note('天网','初'+i+'、时支'+hour+'皆克干'+a);
  if('卯酉'.includes(i)&&['天后','六合'].includes(jiang))note('淫泆',i+'发用乘'+jiang+'，不可据以指人');
  if(jiang==='玄武'&&(i===head||nodes.初.临===head))note('闭口','玄武乘'+i+'临'+nodes.初.临+'发用，旬首'+head);
  if(jiang==='贵人'&&[base.四柱[0][1],base.月将].includes(i))note('龙德','贵人发用，'+i+'为'+[i===base.四柱[0][1]?'太岁':'',i===base.月将?'月将':''].filter(Boolean).join('兼'));
 }
 return found;
}
export function readBook(job,g=null,plate=null){
 const {study}=job;
 const 源=study===undefined?[]:Array.isArray(study)?study:[study];
 const q=源.flatMap(s=>typeof s==='string'?courseLink(s).另查??[s]:[s]);
 if(study!==undefined&&(!q.length||q.some(s=>typeof s!=='string'||!s.trim()||!resolve(s.trim()))))throw Error('请用课经目录中的课名或相关格名');
 const out={书:'北海闲人《大六壬64课经精讲解注》整理提要',说明:'E 为北海原行，G 为大全参读位置。相关格仅供导航。辨格依讲义归纳，读法与限度含整理意见。'};
 if(!g&&!q.length)return {...out,目录:Object.keys(book),检索补名:分格,相关格:Object.fromEntries(Object.entries(book).filter(([,c])=>c.相关.length).map(([k,c])=>[k,c.相关]))};
 if(g){
  const raw=g.看盘索引?.课体??[];
  out.原盘课名=plate?raw.map(s=>({原标:s,...courseLink(s,g.tr)})):null;
  out.盘据线索=clues(g,plate);
  if(book.连珠.逐传[g.tr])out.联茹对读={三传:g.tr,...book.连珠.逐传[g.tr],提醒:'引语仅供联想，再对日干看各传六亲、所乘、空实。'};
  if(raw.includes('芜淫')&&out.盘据线索.解离&&!out.盘据线索.芜淫)out.同名异说='原标芜淫。本讲此处为干支各克对方上神，见真解离一路。原标留存，勿倒转作用方向。';
  out.范围=(plate?'依本盘，原标照录。':'简盘只按给定位次，缺将时月令不补，未认证取传。')+(!g.tr?'三传未给。':'')+'只核部分形与分支，不判整格、主次或结果。未列不作反证。涉及疾病只供文献对照。';
 }
 if(q.length){
  const 转查=[...new Set(源.map(s=>s.trim()))].map(原词=>({原词,...courseLink(原词,g?.tr)})).filter(x=>x.归类);
  if(转查.length)out.名称对照=转查;
  out.研读=[...new Set(q.map(s=>resolve(s.trim())))].map(k=>{
   const {逐传,...card}=book[k];
   return {课名:k,...card,...(g?{本条盘据:out.盘据线索[k]??'未列，依讲义另核'}:逐传?{逐传}:{})};
  });
 }
 return out;
}
