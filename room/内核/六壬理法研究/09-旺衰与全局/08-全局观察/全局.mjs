// 只用当次盘。看盘可另取本盘的核定毕法分支和课经特征，不查旧案或反馈，不自动判吉凶。
import {runResolvedChart} from '../../../tools/liuren-resolved-chart.mjs';
import {scanBasicBifa} from '../../../tools/liuren-bifa-basic.mjs';
import {ZHI,validateChart,kin,element,fiveRelation} from '../../../tools/liuren-deterministic.mjs';
import {six,hand,edge} from '../07-六位结构/六位.mjs';
import {season,qi} from './余气.mjs';
import {observe} from '../../08-研究工具/结构.mjs';
const unique=xs=>[...new Set(xs)];
const markedNames=new Set(['岁病符','月死神','月死气','日退神','日进神','日禄','日德','季孤辰','季寡宿','太岁','日驿马','月破','旬丁','帘幕贵人','支德','月生气']);
function sequence(f,s){
 const [a,b,c]=f.transmission_sequence,g=f.day_stem;
 const steps=[[g,a],[a,b],[b,c],[c,g]].map(([x,y])=>fiveRelation(x,y));
 const five=[a,b,c].map(element);const tri=s.三传成组[0];
 return {环向:'干对初、初对中、中对末、末对干',五行:steps,初中末五行:five.join(''),恩多怨深式:steps.join('')==='生生生克',初生中中生末末生日式:steps.slice(1).every(i=>i==='生'),三传均同五行:unique(five).length===1,初末同字:a===c,三合:tri??null};
}
// 与 AI 盘一致，按实际昼夜和采用表已定位的神煞核对。只取条件齐全的分支。
function matchedBifa(f,active){
 const {matches}=scanBasicBifa({
  ...f,nobleman:{rule:f.nobleman.rule,zhouye:f.nobleman.actual_zhouye},
  heaven_earth:f.heaven_earth.map(({di,tian,tianjiang})=>({di,tian,tianjiang,
   shensha:active.filter(s=>s.places.some(p=>p.tian===tian)).map(s=>[s.id,s.name])}))
 });
 const hits={};
 for(const {law_number,name} of matches)(hits[law_number]??=[]).push(name);
 return hits;
}
// 原课经同时列出若干备选附格。只摘同名课的“特征”，同一课名保留首条。
function kejingFeatures(types,blocks){
 const seen=new Set(),entries=[];
 for(const block of blocks??[]){
  if(!Array.isArray(block))continue;
  const title=block[0]?.key?.trim();
  const short=title?.replace(/^[一二三四五六七八九十]+、\s*/,'');
  const name=short?.match(/^(.+?)课(?:\s*\p{Script=Han}{1,4}卦)?$/u)?.[1]
    ??short?.match(/^(.+?)格（\1课）$/u)?.[1];
  if(!name||!types.includes(name)||seen.has(name))continue;
  const feature=block.find(line=>line?.key==='特征')?.value;
  if(typeof feature!=='string'||!feature.trim())continue;
  entries.push([title,feature.trim()]);
  seen.add(name);
 }
 return Object.fromEntries(entries);
}
export async function analyze(request,{full=false,withIndex=false}={}){
 const result=await runResolvedChart(request,{persist:false,includeReadings:withIndex});
 if(!result.ok||result.archive||result.shensha_archive||!result.validation.ok)throw Error('原引擎未通过或产生额外存档');
 const f=result.facts,{at,on}=validateChart(f);const {day_stem:g,day_branch:z,hour_branch:hour}=f;
 const q=season(f.month_branch,f.event_datetime),upper=f.lessons.map(l=>l.tianpan).join(''),tr=f.transmissions.map(t=>t.diZhi).join('');
 const input={day:f.day_pillar,upper,tr},base=observe(input),m=six(input);
 const cols=['B','E','D','F','初','中','末'];const columnChars=[...upper,...tr];
 const active=result.shensha_resolution.items.filter(item=>item.status==='resolved');
 const where=b=>cols.filter((_,i)=>columnChars[i]===b);
 function panel(t){
  const {di,tianjiang:j,xungan}=on(t);const stars=active.filter(k=>k.places.some(p=>p.tian===t)&&(full||markedNames.has(k.name))).map(k=>k.name);
  return {支:t,临:di,遁:xungan,六亲:kin(g,t),支五气:qi(t,q),地五气:qi(di,q),日见支:hand(g,t),支临地:hand(t,di),支对日:fiveRelation(t,g),支对临地:fiveRelation(t,di),旬空:f.void_branches.includes(t),坐空:f.void_branches.includes(di),将:j,将五气:qi(j,q),将乘气:qi(t,q),将见乘支:hand(j,t),将临地:hand(j,di),将对支:fiveRelation(j,t),神将战:({克:'将克神·外战',被克:'神克将·内战'})[fiveRelation(j,t)]??'无相克',将对日:fiveRelation(j,g),临地对支:fiveRelation(di,t),直接阴神:at(t).tian,阴神乘将:at(t).tianjiang,同位:where(t),煞:stars};
 }
 const layer=b=>({本字:b,本支五气:qi(b,q),本字作天盘:panel(b),本宫所见:panel(at(b).tian),上之阴:at(at(b).tian).tian,本字对日:edge(b,g),本字对支:edge(b,z)});
 const persons=(f.year_life?.participants??[]).map(p=>{const mark=v=>v?{来源:v.source,柱:v.pillar,...layer(v.branch),上神对本位:edge(at(v.branch).tian,v.branch)}:null;
  return {id:p.id,本命:mark(p.birth),行年:mark(p.xingnian),候选:(p.xingnian_candidates??[]).map(k=>[k.sex,k.branch]),冲突:p.conflicts,缺项:p.missing};});
 const uniq=unique(columnChars);const seats=Object.fromEntries((full?ZHI:uniq).map(b=>[b,panel(b)]));
 const stars=Object.fromEntries(active.filter(i=>full||markedNames.has(i.name)).map(i=>[i.name,i.places.map(p=>p.tian).join('')]));
 const lines=Object.fromEntries(Object.entries(m.两两).map(([k,v])=>[k,`${v.本字} 前对后${v.五行}｜支位${v.论支}${v.论支===v.本字?'':`（若另论两支：${v.支位间五行另查}）`} ${[...v.并见.filter(r=>r!=='刑'),...v.刑向].join('、')||'—'}`]));
 const outline=b=>{const v=seats[b];return `${b}${v.支五气 instanceof Object?v.支五气.余气+'/'+v.支五气.土用:v.支五气}临${v.临}自${v.支临地}·日见${v.日见支}·${v.将}${v.旬空?'·旬空':''}${v.坐空?'·坐空':''}`};
 const notes=[];
 if(q.段==='待定')notes.push('无实际公历时刻，斜线前余气、后土用。不能替古课选一个有利结果。');
 if(m.四位跨侧.冲破.length)notes.push('干支双方四个位置有冲有破；查共享哪个位置，分别落在接洽还是兑现。');
 else if(m.六位跨侧.冲破.length)notes.push('跨侧冲破依赖阴神才齐；先核阴神为何能作用于所问，不以多找一层自动改判。');
 if(m.六位跨侧.同边合破.length)notes.push('同一对支合破并见；先分关系、代价、维持和完成，不算正负抵消。');
 if(uniq.length<7)notes.push('课传有同支复现。位置可多义，重复本身不加票。');
 if(base.trView.传向候选.端点与课位逆向||base.trView.传向候选.往返或异读)notes.push('传向存在坐标分歧；不要凭本字断谁先行动。');
 if([...tr].some(t=>where(t).length&&f.void_branches.includes(t)&&['旺','相'].includes(seats[t].支五气)))notes.push('传有得时而空者，分别陈述所受支持与兑现限制，不能以旺抹空或以空抹旺。');
 const early=seats[tr[0]];if(early.临地对支==='克')notes.push('发用受所临地克：同时列用神自身与地的五气。《壬归》区分得某气和为某气所胜，不能重复计分。');
 const dominant=Object.fromEntries([...'木火土金水'].map(v=>[v,uniq.filter(t=>element(t)===v).join('')]));
 const vantage=t=>{const p=panel(t);const y=panel(p.直接阴神);return {支:t,类阴:y.支,阴乘:y.将,阴五气:y.支五气,阴对本:fiveRelation(y.支,t),阴对干:fiveRelation(y.支,g),阴对支:fiveRelation(y.支,z),阴空:y.旬空,阴坐空:y.坐空}};
 const out={版本:'六位观察/2.0-试用',原盘:{四柱:f.pillars,月将:f.month_general,占时:hour,旬空:f.void_branches,贵法:f.nobleman,课体原标:f.chart_types,设置:result.input.settings},月气:q,总览:{干:g,干五气:qi(g,q),支:z,支五气:qi(z,q),四课:Object.fromEntries(cols.slice(0,4).map((k,i)=>[k,outline(upper[i])])),三传:[...tr].map(outline),课传分布:dominant,课传不同天盘支:uniq.join(''),其中旬空:uniq.filter(b=>seats[b].旬空),其中坐空:uniq.filter(b=>seats[b].坐空),课传:sequence(f,m)},位置:m.位置,两两:full?m.两两:lines,四位跨侧:m.四位跨侧,含阴跨侧:m.六位跨侧,冲破异读:m.冲破异读,课传同位与传向:base.trView,逐位:seats,沿类追阴:Object.keys(seats).map(vantage),先锋:{...layer(hour),说明:'占时本字、该字作天盘、时位上神（月将）分开；非三份独立证据。'},年命:persons,神煞:{策略版本:result.shensha_resolution.release,指纹:result.shensha_resolution.policy_sha256,采用表已定位:stars,天乙贵人所乘:f.nobleman.heaven_branch,说明:'天乙按贵人天将，非帘幕贵人；只载采用表 resolved，未列不等于不存在。按天盘支归属。'},复查:notes,边界:'仅当次排盘与结构提示。日干五行本身论生克，干寄仅作支位；五行十二运水土同申。将五气按项目天将本行，将乘气按所乘天盘支，不据将名或旺衰直接裁吉凶。'};
 if(full)Object.assign(out,{结构:m,课传两两:Object.fromEntries(Object.entries(base.edges).map(([k,v])=>{const [a,b]=k.split('/').map(n=>base.positions[n]);return [k,edge(a,b)]}))});
 if(withIndex){
  out.原盘.毕法赋=matchedBifa(f,active);
  out.原盘.课经特征=kejingFeatures(f.chart_types,result.originalReadings?.keJing);
  // 只有行年、性别未明时，两种反推结果与已知本命分开。均不建立命位。
  for(const [i,p] of (f.year_life?.participants??[]).entries()){
   if(p.birth_candidates?.length)persons[i].本命候选=p.birth_candidates.map(k=>[k.sex,k.branch]);
  }
 }
 return out;
}
if(import.meta.main){let raw='';process.stdin.setEncoding('utf8');for await(const t of process.stdin)raw+=t;const result=await analyze(JSON.parse(raw.replace(/^\uFEFF/,'')),{full:process.argv.includes('--full')});console.log(JSON.stringify(result,null,2))}
