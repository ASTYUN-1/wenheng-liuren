// 研判侧纯函数。只依赖现有符号表；不读取案库、原断、反馈、研究结果或任何历史索引。
import {HOMES,xunFacts,kin,element,growth,fiveRelation,relations,ZHI} from '../../tools/liuren-deterministic.mjs';
import {tripleFamilies} from '../../tools/liuren-symbol-relations.mjs';
const mod=i=>(i%12+12)%12;
const branch=x=>{if(!ZHI.includes(x))throw Error(`不是单支: ${x}`);return x};
const move=(b,k)=>ZHI[mod(ZHI.indexOf(branch(b))+k)];
const phase=(x,y)=>fiveRelation(x,y);
function pair(a,b){
 const h=HOMES[a]??a,k=HOMES[b]??b;
 const extra=relations(h,k).slice(1).map(x=>x.type==='刑'?'前刑后':x.type);
 if(h!==k&&relations(k,h).some(x=>x.type==='刑'))extra.push('后刑前');
 return {五行:phase(a,b),支位:h+k,关系:extra,前在后:growth(a,k),后在前:growth(b,h)};
}
function triple(s){return tripleFamilies.filter(([t])=>[...t].every(x=>s.includes(x))).map(([t,v])=>t+v)}
// 文献位置限定：《毕法赋全解》1797–1826；只给同位候选，绝不把重复同字裁为行动主体。
export function link(upper,tr){
 const axis=(u,v)=>{const result=[];
  for(const [i,j,label] of [[0,2,'初末'],[0,1,'初中'],[1,2,'中末']]){
   if(tr[i]===tr[j])continue;
   for(const [a,b,direction] of [[u,v,'干→支'],[v,u,'支→干']]){
    if(a.includes(tr[i])&&b.includes(tr[j]))result.push({段:label,向:direction,支:tr[i]+tr[j],跨侧重字:b.includes(tr[i])||a.includes(tr[j])});
   }
  }return result};
 const main=axis(upper[0],upper[2]),wide=axis(upper.slice(0,2),upper.slice(2));
 return {初末主位:main.filter(x=>x.段==='初末'),相邻主位:main.filter(x=>x.段!=='初末'),双课扩展:wide.filter(x=>!main.some(y=>y.段===x.段&&y.向===x.向)),干支同上:upper[0]===upper[2],往返或异读:new Set(wide.map(r=>r.向)).size===2};
}
export function observe({day,upper,tr,life=[]}){
 const {void_branches:voids}=xunFacts(day),[g,z]=day,h=HOMES[g];
 if(typeof upper!=='string'||upper.length!==4)throw Error('upper 需四课上神，按一到四课');
 const [a,c,b,d]=[...upper].map(branch),step=mod(ZHI.indexOf(a)-ZHI.indexOf(h));
 if(move(z,step)!==b||move(a,step)!==c||move(b,step)!==d)throw Error('四课上下不合，确认是否按第一课起');
 if(tr!==undefined){if(typeof tr!=='string'||tr.length!==3)throw Error('tr 需初、中、末三支');[...tr].forEach(branch)}
 const at=x=>move(x,step),seat=x=>move(x,-step);
 const state=x=>({天:x,地:seat(x),旬空:voids.includes(x),坐空:voids.includes(seat(x)),日亲:kin(g,x),临地:growth(x,seat(x))});
 const positions={干:g,干上:a,干阴:c,支:z,支上:b,支阴:d,...(tr?{初:tr[0],中:tr[1],末:tr[2]}:{})};
 const names=Object.keys(positions),edges={};
 for(const [i,n] of names.entries())for(const m of names.slice(i+1))edges[n+'/'+m]=pair(positions[n],positions[m]);
 const axes={干上对支:pair(a,z),支上对干:pair(b,g),干上对干:pair(a,g),支上对支:pair(b,z),干寄对支:pair(h,z),两上:pair(a,b),两阴:pair(c,d)};
 // 书中“庚辛长生在巳，水土长生在申”取元素长生，不等于天干阴逆，也不替换五行生克。
 const growthEdges=Object.fromEntries([['干上对支',z,a],['支上对干',g,b],['干上对干',g,a],['支上对支',z,b]].map(([key,subject,place])=>[key,{对象:subject,所见:place,五行生克:phase(place,subject),五行顺行:growth(element(subject),place),按主体取运:growth(subject,place)}]));
 const [az,bg,ag,bz]=Object.values(axes).map(x=>x.五行);
 const tags=[];
 for(const [kind,left,right] of [['上交克下','克','克'],['下交克上','被克','被克'],['上交生下','生','生'],['下交生上','被生','被生']])if(az===left&&bg===right)tags.push(kind);
 if(ag===bz&&ag==='克')tags.push('各自受克');if(ag===bz&&ag==='生')tags.push('各自受生');
 for(const rel of ['六合','六冲','六害','六破'])if(axes.干上对支.关系.includes(rel)&&axes.支上对干.关系.includes(rel))tags.push('交'+rel.slice(-1));
 if(a===b)tags.push('两上同位');if(element(g)===element(z))tags.push('干支同五行');
 for(const rel of ['六合','六害','六冲','六破']){
  if(axes.干寄对支.关系.includes(rel)&&axes.两上.关系.includes(rel))tags.push('上下横'+rel[1]);
  if(axes.干上对干.关系.includes(rel)&&axes.支上对支.关系.includes(rel))tags.push('两纵'+rel[1]);
 }
 if(axes.两上.关系.includes('六合')&&axes.干寄对支.关系.includes('六害'))tags.push('上合下害');
 const mask=[az==='克',bg==='克',bg==='被克',az==='被克',ag==='克',bz==='克'].map(Number).join('');
 const seats=Object.fromEntries([...new Set(upper+(tr??''))].map(x=>[x,{...state(x),出现:names.filter(n=>n!=='干'&&n!=='支'&&positions[n]===x)}]));
 const evidence=[];
 if(axes.支上对干.五行==='生'){
   if(phase(b,z)==='克')evidence.push('支上克支');
   if(phase(d,b)==='克')evidence.push('支阴克支上');
   if(phase(d,z)==='克')evidence.push('支阴克支');
 }
 const dir=tr?link(upper,tr):null;
 if(dir){
  dir.仅本字端点=h===z?null:tr[0]===z&&tr[2]===h?'支→干':tr[0]===h&&tr[2]===z?'干→支':null;
  dir.端点与课位逆向=Boolean(dir.仅本字端点&&[...dir.初末主位,...dir.相邻主位,...dir.双课扩展].some(v=>v.向!==dir.仅本字端点));
 }
 const trView=tr?{传支:tr,传向候选:dir,发用所在课:[...upper].flatMap((x,i)=>x===tr[0]?[i+1]:[]),逐传同位:[...tr].map(x=>[...upper].flatMap((v,i)=>x===v?[i+1]:[])),三传全在四上:[...tr].every(x=>upper.includes(x)),逐传承上:[at(tr[0])===tr[1],at(tr[1])===tr[2]],三传三合:triple(tr),课传三合:triple(upper+tr)}:null;
 const who=life.map((p,i)=>{if(!p||(!p.birth&&!p.year))throw Error('人物须有本命或行年支');const marks={};for(const [key,label] of [['birth','本命'],['year','行年']])if(p[key]!==undefined){const v=branch(p[key]);marks[label]={地支:v,上神:state(at(v)),同字所在:names.filter(n=>positions[n]===v),上神同位:seats[at(v)]?.出现??[]}}return {序号:i+1,...marks}});
 return {day,step,upper,tr,evidence,mask,tags,positions,axes,growthEdges,seats,trView,life:who,edges};
}
export function brief(x){
 const {day,upper,tr,axes,growthEdges,tags,seats,trView,life}=x;
 const lines=Object.entries(axes).map(([k,e])=>`${k}：${e.五行}${e.关系.length?'；'+e.支位+e.关系.join('、'):''}`);
 const q=[];
 if(x.evidence.length)q.push('支上五行生干，同时见'+x.evidence.join('、')+'。区分本人受制、行动被阻、内部条件约束；仅在支确取对方时考虑，不能仅凭此断已承诺。');
 if(Object.values(growthEdges).some(e=>e.五行顺行==='长生'&&e.五行生克!=='生'))q.push('有长生位不等于五行生。保留两义，检查本问受者、另一侧处境、乘将和旺衰，不能两边择吉拼用。');
 if(tags.includes('交合')&&(tags.includes('上下横冲')||tags.includes('两纵冲')))q.push('若取接洽，区分发起、对方回应与后续兑现。横冲与纵冲指向不同位置，不重复记票。');
 if(tags.includes('上合下害'))q.push('上神之间合、下面两位害。是两人互动、还是人和地点？不能直接推断口是心非。');
 if(trView?.传向候选.端点与课位逆向)q.push('警告：把日支、干寄宫本字当两端，与从上神或阴神取传方向相反。先声明坐标，不据本字自动断谁主动。');
 if(trView?.传向候选.往返或异读)q.push('按不同课位或传段得到两向，不能直接断谁先主动；先说明用哪一段、哪两个位置。');
 if(tags.includes('干支同五行'))q.push('干支同五行，各受与交受不能当独立证据。');
 if(tags.includes('两上同位'))q.push('两上同一处，先分身份，再判断是否真有两方独立表态。');
 if(tags.includes('交合')||tags.includes('交害'))q.push('两条交合或交害由同一加临位移锁定。本问是否需要双方共同完成？不能据此认定两人均有意。');
 if(tags.includes('上交克下')||tags.includes('各自受克'))q.push('受约束的是各自条件还是对方的行为？若只核到一方，另一方如何仍属未知。');
 if(tags.includes('下交克上'))q.push('若解释为脱离，谁与何物脱离？这是所求还是所忌？与何时办结分开。');
 if(tr&& (seats[tr[2]].旬空||seats[tr[2]].坐空))q.push('若用末空否决，说明它阻断何事；若解释为后续，指出支持先完成的独立依据。');
 return {day,upper,tr,结构标记:tags,位置关系:lines,长生对照:growthEdges,重合与空实:seats,传与课:trView,年命:life,核查:q,边界:'只据输入符号；五行用日干本身，支关系才用寄宫。传支与年命按传入值标位，不据此认证起法、真实身份或成败。'};
}
