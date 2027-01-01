// 只在研究用端统一《六壬大全》卷一口径；不改既有排盘器和历史输出。
import {branchRelations} from '../../../android-custom/src/branch-relations.mjs';
import {edge as base} from '../../09-旺衰与全局/07-六位结构/六位.mjs';
import {ZHI,HOMES,fiveRelation,element,growth} from '../../../tools/liuren-deterministic.mjs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';

const z=x=>HOMES[x]??x;
const rules=ZHI.flatMap(branchRelations).flatMap(g=>g.entries);
const arrows=new Set(rules.filter(r=>r.side==='主动'&&r.term.includes('刑')).map(r=>r.term));
const harmLines=['子未','丑午','寅巳','卯辰','酉戌','申亥'];
const cache=new Map();
export function edge(a,b){
  const key=a+b;
  if(!cache.has(key)){
    const raw=base(a,b);
    const dir=[z(a)+'刑'+z(b),z(b)+'刑'+z(a)].filter(s=>arrows.has(s));
    const tags=raw.并见.filter(r=>r!=='刑');
    if(dir.length)tags.push('刑');
    cache.set(key,{...raw,刑向:dir,并见:tags});
  }
  return cache.get(key);
}
const has=(a,b,t)=>edge(a,b).并见.includes(t);
const feeds=(a,b)=>fiveRelation(a,b)==='生';
const checks=(a,b)=>fiveRelation(a,b)==='克';
const uniq=v=>[...new Set(v)];
const plain=r=>r.startsWith('六')?r.slice(1):r;
function labels(a,b){
  const e=edge(a,b),f=e.五行;
  return [f.startsWith('被')?b+f.slice(1)+a:a+f+b,
    ...e.并见.filter(t=>t!=='刑').map(t=>z(a)+plain(t)+z(b)),...e.刑向];
}
export const profile='《六壬大全》卷一：寅刑巳、巳刑申、丑刑戌、戌刑未，子卯互刑；辰午酉亥自刑另查。干本行论生克，寄宫论支。';
// 上下专义只从真正的天盘落地取。不可拿查询参数次序代替加临。
export function seated(nodes){
  const out=new Map();
  for(const [k,n] of Object.entries(nodes)){
    if(n.layer!=='天盘'||!n.临)continue;
    const a=n.value,b=n.临,term=a+'加'+b;
    if(out.has(term)){out.get(term).位.push(k);continue;}
    const e=edge(a,b);
    if(!e.并见.length)continue;
    const row={位:[k],加临:term,并见:labels(a,b)};
    if(e.并见.includes('六害')){
      const i=harmLines.findIndex(pair=>pair.includes(a)&&pair.includes(b));
      row.害向=`大全${1074+i} ${term}，不可互换上下；先查妨碍落在哪一步。`;
    }
    if(e.并见.includes('六破'))row.破向=['午卯','辰丑','酉子','戌未','亥寅','申巳'].includes(a+b)?'卷一正举 '+a+'破'+b:'六反皆然，反向不照搬专断';
    out.set(term,row);
  }
  return [...out.values()];
}
const intent={维持:'要维持的是哪项联系？区分一端改动、改约、暂断和关系解除。',解除:'要解除的是哪项牵绊？冲动一端未必脱开，合也可能留住障碍。',未定:'先辨要保的联系还是要解的牵绊。'};
const reference={德:'大全995–996、4229；壬归258、263；毕法4414',合:'大全988–996、1005–1012、4262',刑害:'大全1066、1074–1085、1093–1098',制:'壬归413、425、763、965；大全1025、1029',化:'毕法全解1102–1112、1131–1137',墓:'壬归200、779、879；大全1039–1040、1060、4615',局:'大全4262；金针1573'};
const asks={六合:'是接上还是牵住？查维系或解除所必需的条件。',六冲:'冲到哪一端？查改动、冲动或冲散，不预定分离。',刑:'谁刑谁？所伤是人还是维持关系的一环？',六破:'损了哪部分完整性，是否能补换？',六害:'妨碍了谁的哪一步？同见不等于实际加临。',自刑候选:'同字重现不另造人物；核自刑成立所需的位置。'};
// 书载结构条件与一般五行链分列。只提示核对，不把试读角色当事实。
function namedChecks(n){
  const {A:{value:a},B:{value:b},D:{value:d},F:{value:f}}=n;
  const results=[];
  const add=(据,结构,追问)=>results.push({据,结构,追问});
  if(checks(b,a)&&checks(d,b))add('大全1029',`支上${d}克干上${b}，${b}克日${a}`,'先核干上是否真为所忧，支上能否制到它；不指认有人来救。');
  if(feeds(d,a)&&checks(f,d))add('壬归413',`支阴${f}克支上${d}，${d}生${a}`,has(d,a,'六合')?'生合且受阴制；若是承办者，能否行动与有无意愿分读。':'仅见生，非生合全式；查所依条件是否受制。');
  // 不从天盘同字反推本命，逐人核实他自己的年、命上神。
  for(const [id,node] of Object.entries(n))if(/^[年命]\d+上$/.test(id)){
    const stop=uniq([n.初?.value,n.中?.value,n.末?.value,b,d].filter(x=>x&&checks(x,a)&&checks(node.value,x)));
    if(stop.length)add('壬归877–879；大全1027、6503；金针2670',`${id}${node.value}制${stop.join('、')}，所制者克日${a}`,
      '核此人是否为占人、所制是否为患；若确涉争议，可查本人有无说明或举证的机会。勿把本支当上神；能自辩不等于已获解决。');
  }
  if(!n.初)return results;
  const u=n.初.value,m=n.中.value,e=n.末.value;
  if(checks(u,a)&&feeds(u,e)&&feeds(e,a))add(growth(element(a),e)==='长生'?'大全1030；毕法1133':'毕法1133近形，未取大全1030长生全式',`初${u}克日，生末${e}，末生日${a}`,`初末可转生不等于经中传贯通。中${m}怎样承接？末是否空、受制？`);
  if(n.中.临===u&&checks(m,u))add('壬归425',`中${m}为初${u}上神且克初`,'制住的是主问要用的条件，还是要去的阻力？按所问分读，不直接断救。');
  if(checks(n.初.临,u)&&checks(e,n.初.临))add('壬归146',`初${u}受所临${n.初.临}克，末${e}制其所临`,'还须核发用乘将、末能否制到；只记下克与末制，未核全条。');
  return results;
}
function groupByValue(nodes){
  const map=new Map();
  for(const [k,n] of Object.entries(nodes)){
    if(!map.has(n.value))map.set(n.value,[]);
    map.get(n.value).push(k);
  }
  return map;
}
// 两端可先选定任意关系，第三处对两端可一攻一助，或只动一端。
// 列出实际箭头，不把“受刑”沿反方向当成“刑”，更不把第三者拟作人。
export function readPair(graph,left,right){
  const n=graph.nodes,a=n[left].value,b=n[right].value;
  const pairs=groupByValue(n),direct=edge(a,b),rows=[];
  for(const [k,slots] of pairs){
    if(z(k)===z(a)||z(k)===z(b))continue;
    const ka=edge(k,a),kb=edge(k,b);
    const prompts=[];
    const otherEnd=(x,y)=>{
      if(has(x,y,'六合')&&has(k,x,'六冲'))prompts.push(`${z(k)}冲${z(x)}，同时害${z(y)}；查合是否依赖被冲的一端。`);
      if(has(x,y,'六冲')&&has(k,x,'六合'))prompts.push(`${z(k)}合${z(x)}，查能否牵住冲的一端，不能以合抹冲。`);
      if(checks(k,x)&&feeds(x,y))prompts.push(`${k}制${x}，受限的是给${y}的助力。`);
      if(checks(k,x)&&checks(x,y))prompts.push(`${k}制${x}，先辨${x}克${y}是阻碍还是必要约束。`);
      if(checks(x,y)&&feeds(x,k)&&feeds(k,y))prompts.push(`若取${x}经${k}转生${y}，核中间位置的来路和受制；两生必带首克尾。`);
    };
    if(z(a)!==z(b)) {otherEnd(a,b);otherEnd(b,a);}
    const tags=uniq([...ka.并见,...kb.并见]);
    for(const [v,r] of [[a,ka],[b,kb]]){
      if(r.刑向.includes(z(k)+'刑'+z(v)))prompts.push(`${z(k)}刑${z(v)}，查受刑端是否还承担本对所需的作用。`);
      if(r.刑向.includes(z(v)+'刑'+z(k)))prompts.push(`${z(v)}刑${z(k)}，按此箭头核受者；反向另查。`);
      if(r.并见.includes('六破'))prompts.push(`查${z(k)}、${z(v)}之间哪部分需更改，不把破等同整件事中止。`);
      if(r.并见.includes('六害')&&!has(a,b,'六合'))prompts.push(`核${z(k)}、${z(v)}的阻隔是否涉及原关系所需环节。`);
    }
    if(!tags.length&&!prompts.length)continue;
    rows.push({第三字:k,所在:slots,对首:labels(k,a),对次:labels(k,b),查:prompts.length?prompts:tags.map(t=>asks[t]).filter(Boolean)});
  }
  return {位置:[left,right],两端:[a,b],本对:labels(a,b),问:direct.并见.map(t=>asks[t]).filter(Boolean),第三处:rows};
}

// 干侧、支侧各自叠位时，跨侧可只剩一个支对。压缩的是支对而非干的五行或角色。
function compressedSides(n){
  const left=uniq(['A','B','E'].map(id=>z(n[id].value)));
  const right=uniq(['C','D','F'].map(id=>n[id].value));
  if(left.length!==1||right.length!==1)return undefined;
  const a=left[0],b=right[0],last=n.末;
  const p=k=>({支:k.value,将:k.将??null,煞:k.煞??null,旬空:k.旬空,坐空:k.坐空});
  const fresh=v=>![a,b].includes(v);
  return {干侧寄支:a,支侧:b,不同支数:new Set([a,b]).size,干本行:labels(n.A.value,b)[0],两上:labels(a,b),
    先锋:n.时?{占时:n.时.value,时上:p(n.时上),另见支:fresh(n.时.value)}:null,
    归计:last?{...p(last),另见支:fresh(last.value),对干侧支:labels(last.value,a),对支侧支:labels(last.value,b),
      与先锋同支:last.value===n.时?.value}:null,
    反查:'跨侧支对重复，保留日干本行与上神施受差别。先锋、末传若另见一支，分别问它补的是情势还是验收所需的动作。不能只据喜煞、末空或换位复见定结果。'};
}
export function interactions(graph,{focus=[],purpose='未定',roles={}}={}){
  const n=graph.nodes,by=groupByValue(n),values=[...by.keys()];
  const byBranch=new Map();
  for(const [v,slots] of by)byBranch.set(z(v),[...(byBranch.get(z(v))??[]),...slots]);
  const branches=[...byBranch.keys()];
  const tian=values.filter(v=>by.get(v).some(k=>n[k].layer==='天盘'));
  const order=[...(graph.tr??'')];
  const state={};
  for(const v of values){
    const ids=by.get(v),s=ids.map(k=>n[k]).find(t=>t.layer==='天盘');
    state[v]={位:ids};
    if(v!==z(v))state[v].寄=z(v);
    if(s)Object.assign(state[v],{临:s.临,旬空:s.旬空,坐空:s.坐空,五气:s.五气??null,自临:s.自临,将:s.将});
    else state[v].五气=graph.月气?.五气?.[element(v)]??null;
  }
  // 干寄与同字天支只在支表中归并，不跨层借五行或空亡。
  const priority=v=>by.get(v).some(k=>focus.includes(k))?2:by.get(v).some(k=>Object.hasOwn(roles,k))?1:0;
  const marked=[...focus,...Object.keys(roles)].filter(k=>Object.hasOwn(n,k));
  const anchors=uniq([graph.day[0],graph.day[1],...marked.map(k=>n[k].value)]);
  const meet=[],mixed=[];
  for(const [i,x] of branches.entries())for(const y of branches.slice(i+1)){
    const rel=edge(x,y);
    if(rel.并见.length>1)mixed.push({支:x+y,并见:[...rel.并见.filter(t=>t!=='刑'),...rel.刑向]});
    if(!rel.并见.includes('六合'))continue;
    for(const [hit,other] of [[x,y],[y,x]]){
      const third=branches.find(k=>has(k,hit,'六冲'));
      if(!third)continue;
      meet.push({合:hit+other,两端:[byBranch.get(hit),byBranch.get(other)],冲处:byBranch.get(third),冲:third+'冲'+hit,害:third+'害'+other,
        传位:order.map((v,j)=>[hit,other,third].includes(v)?'初中末'[j]+v:null).filter(Boolean)});
    }
  }
  // 按课位、传位和实年命描述第三端。所有关系同列，不把多条分支硬串成时间。
  // 默认只围绕已有结合、冲突查旁支；专查任意一对则走 readPair。
  const touch=[];
  for(const [i,x] of branches.entries())for(const y of branches.slice(i+1)){
    const relation=edge(x,y).并见.find(t=>t==='六合'||t==='六冲');
    if(!relation)continue;
    for(const third of branches){
      if(third===x||third===y)continue;
      const sides=[x,y].flatMap(v=>{
        const e=edge(third,v);
        return [...e.刑向,...e.并见.filter(t=>['六破','六害'].includes(t)).map(t=>third+plain(t)+v)];
      });
      if(sides.length)touch.push({本对:x+plain(relation)+y,旁支:third,牵连:sides});
    }
  }
  const branchPairs=['AC','BD','AD','BC','AB','CD'];
  const axes=Object.fromEntries(branchPairs.map(([a,b])=>[a+b,edge(n[a].value,n[b].value).并见]));
  const links=[];
  const both=(pair,r)=>pair.split(' ').every(k=>axes[k].includes(r));
  if(both('AD BC','六合')){
    links.push('交合：分别核谁合向对侧，不能据两合定双方愿意。');
    if(both('AC BD','六冲'))links.push('交合兼两横冲：本位与两上各冲，查接洽和维持是否同一层。');
    if(both('AB CD','六冲'))links.push('交合兼两纵冲：查两侧各自能否承接。');
    if(both('AC BD','六害'))links.push('交合兼两横害：查两侧各自所求与妨碍。');
  }
  if(axes.BD.includes('六合')&&axes.AC.includes('六害'))links.push('上合下害：表现可合与本位相碍分看，不能据此指认欺瞒。');
  const family=tripleFamilies.find(([f])=>[...f].every(v=>order.includes(v)));
  let tri=null;
  if(family){
    const center=family[0][1];
    tri={三传齐支:family[0],中神:center,中传:order[1],两上:['B','D'].map(k=>{
      const x=n[k].value,rel=edge(x,center);
      const tags=rel.并见.filter(r=>['六合','六冲','六害'].includes(r));
      if(rel.刑向.includes(x+'刑'+center)||rel.并见.includes('自刑候选'))tags.push(x===center?'自刑候选':x+'刑'+center);
      return {位:k,支:x,并见:labels(x,center),触及中神:tags};
    }),查:'齐支不认成化。只核两上合、刑冲害中神（含自刑候选），反向刑或仅破另列，不套犯煞。'};
  }
  if(tri){
    const [familyName,phase]=family;
    const asGroup=(ids)=>{
      const members=ids.map(k=>z(n[k].value));
      const other=tripleFamilies.find(([abc])=>[...abc].every(v=>members.includes(v)));
      if(!other)return null;
      return {位:ids,字:members.join(''),三支:other[0],五行:other[1],侧对传局:fiveRelation(other[1],phase),
        与三传同组:other[0]===familyName};
    };
    tri.两侧对读={若按局气:phase,局对日:fiveRelation(phase,n.A.value),局对支:fiveRelation(phase,n.C.value),
      干侧含寄:asGroup(['A','B','E']),支侧:asGroup(['C','D','F']),
      核:'一侧齐支不等于成化。同组三字复见不可重复记票；查受生者、所耗来源、中神和双方的实际联系。'};
  }
  // 同一套天地盘的等距转动保留对冲。先核三传是否真正逐层取上，再看年命对应。
  const echoes=[];
  if(n.中?.临===n.初?.value && n.末?.临===n.中?.value && new Set(order).size===3){
    for(const id of Object.keys(n).filter(k=>/^[年命]\d+$/.test(k))){
      const peer=(id.startsWith('年')?'命':'年')+id.slice(1);
      if(!n[peer]||n[id+'上']?.value!==n[peer].value||!n[peer+'上'])continue;
      const seq=[n[id].value,n[peer].value,n[peer+'上'].value];
      if(seq.every((v,i)=>has(v,order[i],'六冲')))echoes.push({起位:id,相接:[id+'上',peer],末位:peer+'上',
        对照:seq.map((v,i)=>v+'冲'+order[i]),核:'年命本支的取值另有来源；两线同取上后，首冲即带出后两冲。分看所及，不作三份独立证据，不由此认定局破。'});
    }
  }
  // 墓取项目五行法；只看上覆之墓、天支所坐之墓，二者不互换。
  const tombs=[];
  function tomb(who,site,type){
    if(growth(element(who),site)!=='墓')return;
    const moving=tian.filter(v=>has(v,site,'六冲'));
    const holding=tian.filter(v=>has(v,site,'六合'));
    if(moving.length||holding.length)tombs.push({主体:who,墓:site,方式:type,冲墓:moving,合墓:holding});
  }
  for(const [a,r,b] of graph.edges)if(r==='上神')tomb(n[a].value,n[b].value,'覆墓');
  for(const v of tian)tomb(v,state[v].临,'坐墓');
  const graves=uniq(tombs.map(t=>JSON.stringify(t))).map(s=>JSON.parse(s));
  function power(v){
    const s=state[v], other=tian.filter(k=>checks(k,v));
    const conditions=[];
    if(s.旬空)conditions.push('本支旬空');
    if(s.坐空)conditions.push('坐空');
    if(checks(s.临,v))conditions.push('受地盘'+s.临+'克');
    if(s.自临==='墓')conditions.push('自坐墓');
    if(s.五气===null)conditions.push('月气未给');
    if(['囚','死'].includes(s.五气))conditions.push('五气'+s.五气);
    if(other.length)conditions.push('另受'+other.join('、')+'克');
    return {施者:v,待核:conditions,边界:conditions.length?'先核能否施力，不删原关系。':'未列限制不等于有效。'};
  }
  const rescues=[];
  for(const target of anchors){
    for(const x of tian){
      const act=fiveRelation(x,target);
      if(!['克','生'].includes(act))continue;
      const control=tian.filter(k=>k!==target&&checks(k,x));
      const convert=act==='克'?tian.filter(k=>feeds(x,k)&&feeds(k,target)):[];
      const below=checks(state[x].临,x);
      if(!control.length&&!convert.length&&!below)continue;
      rescues.push({所及:target,本作用:x+act+target,下制:below?state[x].临:null,制其源:control,转生经:convert,
        核:act==='生'?'查助力受制，施者耗力不等于受者得益。':'若此克为阻，制源或转生才可候救；若是所需，反查是否去掉了必要条件。'});
    }
  }
  // 日德须在所取天盘位置出现。干仅寄于该支、本命本字同支均不补作日德到场。
  const de=({甲:'寅',乙:'申',丙:'巳',丁:'亥',戊:'巳',己:'寅',庚:'申',辛:'巳',壬:'亥',癸:'巳'})[graph.day[0]];
  const virtue=tian.includes(de)?{
    日德:de,天位:by.get(de).filter(id=>n[id].layer==='天盘'),对日:labels(de,graph.day[0]),
    末传见德:n.末?de===n.末.value:null,末气:n.末?.五气??null,
    刑害查:uniq([...tian,state[de].临]).filter(k=>has(k,de,'六害')||edge(k,de).刑向.includes(k+'刑'+de)).map(k=>labels(k,de)),
    自身:power(de),核:'见德不即得救。分德在末且有气、德在课传另看末气；受害、受制或空陷不可直许化解。'
  }:null;
  // 经转者若是中传，干上克中与初生中可以同时发生。
  const via=[];
  if(order.length&&feeds(order[0],order[1])&&feeds(order[1],order[2])){
    for(const k of tian)if(feeds(k,order[0])&&checks(k,order[1]))via.push(`${k}生初${order[0]}，又克中${order[1]}。维持始端的做法是否也限制了承接？`);
  }
  const transmission=order.length?{传序:order.join(''),顺生:feeds(order[0],order[1])&&feeds(order[1],order[2]),逆生:feeds(order[2],order[1])&&feeds(order[1],order[0]),
    中传受制:tian.filter(k=>checks(k,order[1])),中传受生:tian.filter(k=>feeds(k,order[1])),中传支涉:tian.filter(k=>k!==order[1]&&edge(k,order[1]).并见.length).map(k=>labels(k,order[1])),
    首尾:labels(order[0],order[2])}:null;
  const bounded=rescues.sort((a,b)=>priority(b.所及)-priority(a.所及));
  const shown=bounded.filter((r,i)=>i<8||priority(r.所及)===2);
  const helpers=uniq(shown.flatMap(t=>[...t.制其源,...t.转生经]).concat(graves.flatMap(t=>t.冲墓)));
  const shared=helpers.filter(k=>new Set(graves.filter(g=>g.冲墓.includes(k)).map(g=>g.主体)).size>1);
  const focusQuestion=purpose==='维持'?'原约依赖被冲的一端吗？若能换方式维持，不能断散。':purpose==='解除'?'合是否正是要解除的牵绊？只有一端移动，原约束还在吗？':'这份合是所求、所凭，还是希望解除的牵绊？';
  const compressed=compressedSides(n);
  const highlight=[];
  if(meet.length){
    const selected=meet.find(r=>focus.length===2&&r.两端.every(ids=>ids.some(id=>focus.includes(id))))??meet.find(r=>r.传位.length===3)??meet[0];
    highlight.push(`${selected.合}合，${selected.冲}、${selected.害}。${focusQuestion}`);
  }
  if(compressed)highlight.push(compressed.反查);
  if(via.length)highlight.push(via[0]);
  if(tri?.两上.some(t=>t.触及中神.length))highlight.push(`三合中神${tri.中神}，中传${tri.中传}；分清聚合与承接。`);
  if(shared.length)highlight.push(`${shared.join('、')}冲及多项墓象，不得一次全解。`);
  const named=namedChecks(n);
  if(named.length)highlight.push(named[0].结构+'：'+named[0].追问);
  if(!highlight.length&&shown.length)highlight.push(shown[0].本作用+'：'+shown[0].核);
  return {先查:highlight,四课叠位:compressed,口径:profile,取向:intent[purpose]??intent.未定,字位:state,加临:graph.加临,同对并见:mixed,
    合冲害:meet,辨合:meet.length?'冲合之一端必害另一端，同源非三票。核是否动到维持联系的必要条件；也可从冲的一端被合反查，不认定冲散或解冲。':undefined,
    合冲旁见刑破害:touch,四点:links,同转复核:echoes,三传:transmission,承接受制:via,三合:tri,
    墓的冲合:graves,一冲涉多墓:shared,辨墓:graves.length?'五行墓，水土同辰，不称卷一十干墓。查冲者能否到位，合墓或有留滞；一冲不解两墓。':undefined,
    日德候解:virtue,有据对照:named,制救:shown,制救总数:bounded.length,另查:bounded.length>shown.length?'按所及位置指定focus查其余，强弱不按顺序。':undefined,
    救处复核:helpers.map(power),依据:reference,
    限度:'仅盘据与候选。位重不加票；空、坐空、受制、先后、角色另核。两生带首克尾，两克不自动相消。缺月气或将不得补造。'};
}
