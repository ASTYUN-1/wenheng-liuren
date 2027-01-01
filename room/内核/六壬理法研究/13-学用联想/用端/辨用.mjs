// 单盘辨用：只整理位置事实。角色、现实动作、能否达成由读者判断。
import {ZHI,element,kin} from '../../../tools/liuren-deterministic.mjs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';
import {plateForRG} from './graph.mjs';
import {edge} from './关系作用.mjs';

const homes={贵人:'丑',腾蛇:'巳',螣蛇:'巳',朱雀:'午',六合:'卯',勾陈:'辰',青龙:'寅',天空:'戌',白虎:'申',太常:'未',玄武:'亥',太阴:'酉',天后:'子'};
const branches=['六合','六冲','六害','六破','刑'];
const step=(x,y)=>(ZHI.indexOf(y)-ZHI.indexOf(x)+12)%12;
const keys=(x,allowed)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>allowed.includes(k));
const text=x=>typeof x==='string'&&x.trim()&&x.length<=200;
const unique=xs=>[...new Set(xs)];
function pair(a,b){
  const e=edge(a,b);
  const rel=e.五行.startsWith('被')?b+e.反向+a:a+e.五行+b;
  return {五行:rel,支对:[...e.并见.filter(t=>branches.includes(t)&&t!=='刑').map(t=>e.论支[0]+t+e.论支[1]),...unique(e.刑向)]};
}

// 不重排。地支本字、同名天神和本宫所见分列。支对取实支，日干只论五行。
export function lifeReview(g,persons,focus){
  const p=plateForRG(g),n=g.nodes;
  const sky=new Map(Object.values(n).filter(t=>t.layer==='天盘').map(t=>[t.value,t]));
  const point=s=>p?.[s]??sky.get(s);
  if(focus!==undefined&&(!ZHI.includes(focus)||!point(focus)))throw Error('年命 focus 须为本盘已见的一支天神');
  const targets={};
  const put=(s,place)=>(targets[s]??=[]).push(place);
  put(n.A.寄,'干寄');put(n.C.value,'日支');
  for(const k of ['B','E','D','F','初','中','末'])if(n[k])put(n[k].value,n[k].name);
  if(focus)put(focus,'所查');
  const present=s=>{
    const t=point(s);
    return t?{临:t.临,将:t.将,旬空:t.旬空,坐空:t.坐空,神气:t.支五气??t.五气,将对神:t.将对支}:null;
  };
  function relation(x,y){
    if(x===y)return '同字';
    const {五行,支对}=pair(x,y);
    const group=tripleFamilies.find(([zs])=>zs.includes(x)&&zs.includes(y));
    if(group)支对.push('三合取二·另支'+[...group[0]].find(t=>t!==x&&t!==y));
    return [五行,...支对].join('、');
  }
  const basis=Object.fromEntries(Object.entries(targets).map(([s,位])=>[s,{位,日亲:kin(g.day[0],s),天盘:present(s)}]));
  const names=['本命','命上神','行年','年上神'];
  // 同一目标受生又受克时，保留各自出自哪一层。日干按本行，干寄只作支位。
  const objects=[[g.day[0],['日干']],...Object.entries(targets)
    .map(([s,places])=>[s,places.filter(k=>k!=='干寄')]).filter(([,places])=>places.length)];
  // 用神克干时，明列反向的生与制。命上兼末传只改变归属，不能算两份力量。
  const first=n.初?.value,last=n.末?.value;
  const against=first&&kin(g.day[0],first)==='官鬼';
  const feedsFirst=against&&last&&edge(last,first).五行==='生';
  const people=persons.map(person=>{
    const {本命,行年,...meta}=person;
    if(person.冲突?.length)return {...meta,待核:{本命,行年},说明:'明示和推算冲突，保留原位，暂不据此分人。'};
    const row={...meta};
    for(const [place,up,mark] of [['本命','命上神',本命],['行年','年上神',行年]]){
      if(!mark){row[place]=row[up]=null;continue}
      const s=mark.支,u=mark.上神;
      const at=x=>({支:x,日亲:kin(g.day[0],x),对日干:pair(x,g.day[0]).五行,同字:targets[x]??[],
        对照:Object.fromEntries(Object.keys(targets).map(y=>[y,relation(x,y)]))});
      row[place]={...at(s),来源:mark.来源,本字作天:present(s)};
      row[up]={...at(u),...present(u),对本位:relation(u,s)};
      for(const [target,位] of objects){
        const a=edge(s,target).五行,b=edge(u,target).五行;
        if((a==='生'&&b==='克')||(a==='克'&&b==='生'))
          (row.一生一克??=[]).push({所对:target,位,[place]:s+a+target,[up]:u+b+target});
      }
    }
    if(本命&&行年)row.年命互看={年对命:relation(行年.支,本命.支),年上对命:relation(行年.上神,本命.支),
      命上对年:relation(本命.上神,行年.支),年上对命上:relation(行年.上神,本命.上神)};
    if(against){
      const links={};
      for(const key of names){
        const s=row[key]?.支;
        if(!s)continue;
        const tag=kin(g.day[0],s);
        if(tag==='妻财')links[key]=s+'生初'+first+(s===last?'（与末同字）':'');
        if(tag==='子孙')links[key]=s+'克初'+first;
        if(tag==='父母')links[key]='初'+first+'生'+s+'，'+s+'生干'+g.day[0];
        if(feedsFirst&&edge(s,last).五行==='克')links[key]=s+'克末'+last+'，末'+last+'生初'+first;
      }
      if(Object.keys(links).length)row.初克干复查=links;
    }
    return row;
  });
  const comparable=people.filter(a=>!a.待核);
  // 按两个空支分开核。同一空支作天，与有一神坐在此支，是两个方向。
  // 地盘仅比本字，简盘不因本字同支添造未见天神。
  const voids={};
  for(const z of g.旬空){
    const same=key=>comparable.filter(a=>a[key]?.支===z).map(a=>a.序);
    const personsAt=Object.fromEntries(names.map(k=>[k,same(k)]).filter(([,seq])=>seq.length));
    const roles=s=>(targets[s]??[]).filter(k=>k!=='日支'&&k!=='干寄');
    const seats=Object.keys(basis).filter(s=>basis[s].天盘?.临===z&&roles(s).length);
    const here=roles(z);
    if(!here.length&&!seats.length&&!Object.keys(personsAt).length)continue;
    const seated=comparable.flatMap(a=>['命上神','年上神'].filter(k=>a[k]?.临===z)
      .map(k=>({序:a.序,位:k,支:a[k].支})));
    voids[z]={天盘同支所见:here,坐此支上:seats.map(s=>({支:s,位:roles(s)})),年命同支序:personsAt,
      ...(seated.length?{坐此支的年命上神:seated}:{})};
  }
  const comparison={};
  if(comparable.length>1){
    for(const key of names){
      const xs=comparable.map(a=>a[key]?.支??null);
      comparison[key]={按序:xs,辨别:xs.includes(null)?'缺位':new Set(xs).size===1?'同位':'有别'};
    }
    const switches=[];
    for(const [i,a] of comparable.entries())for(const b of comparable.slice(i+1)){
      if(a.本命&&a.行年&&a.本命.支!==a.行年.支&&a.本命.支===b.行年?.支&&a.行年.支===b.本命?.支)
        switches.push([a.序,b.序]);
    }
    comparison.人员序=comparable.map(a=>a.序);
    if(switches.length)comparison.命年互换=switches;
  }
  return {共看:basis,逐人:people,...(Object.keys(voids).length?{空位对读:voids}:{}),...(comparison.人员序?{同盘分人:comparison}:{}),
    ...(against?{初克干辨法:[
      '先辨初传是所求还是所惧。生、制、转生只列五行方向，制者、承接者各查临乘、空实和职责。克初与克其来源分开看。',
      ...(feedsFirst?['《毕法》三十七法与《说约》日鬼条。末助初又逢空，须分助力能否送到、当事人自己是否卷入、所忧能否发生。年命与末同字不另加力，原空仍列。']:[])
    ]}:{}),
    读法:[
      '本命据生年，行年据此人当年所行。查本字入何处、上神临谁，又分别对本位、日干和所问之神看作用。若一生一克，原法或本题凭什么取这一层？能分属两件事就分说，分不清时保留两路。',
      '《玉连环》变体门、说约卷末数人及次客。先按同一件事看，换人后哪一位变了？同一组字分在命和年，职责可能互换。缺位与候选不作反证。',
      '《壬归》扣门以年上为我，启行论年命与课传互救。先指明何神能制、化或生扶哪一处，再辨谁做事、谁受益。临年命可关切己身，未必由本人出力。自辩、旁人扶助或外在条件改变，须另有依据。',
      '《粹言》行年解祸与丁神分占。所制或为阻力，或正是所需。分辨认人、谁得其利、先后与成否，旧判断在哪一步才需要改？',
      '《毕法》三十一法的中空末落空、《壬归》夹住虚一和《说约》三合缺神各有前提。三合取二只列另一支，不判成局。',
      '《秘本》有年命入传不论空之说，《断案》仍有与本命同字而论空者。空神临年命另有争议。若据填实改断，说明按哪一说、补哪一支哪一步，另一处空陷是否仍碍事。填实也可能使所惧有力，不抹原空。'
    ],
    口径:'共看按支合并同字，干寄只论支位，日亲以干为准。地位不标天盘空亡。本字作天和上神各看所临，简盘未见填 null，缺将不补。同源的位移不重复计票。不定主客、结果或名次。'};
}
// 同支对统计可去重，原位的象不能折掉。此处五行按支，日干另见传内。
function parallelLayers(n){
  return [['本位',n.A.寄,n.C.value],['阳神',n.B.value,n.D.value],['阴神',n.E.value,n.F.value]]
    .map(([层,干侧,支侧])=>({层,干侧,支侧,...pair(干侧,支侧)}));
}
function sides(n){
  const left=unique([n.A.寄,n.B.value,n.E.value]),right=unique([n.C.value,n.D.value,n.F.value]);
  function compare(a,b){
    const seen=new Set(),hits=[];
    for(const x of a)for(const y of b){
      const id=[x,y].sort().join('');
      if(x===y||seen.has(id))continue;
      seen.add(id);
      const r=pair(x,y);if(r.支对.length)hits.push(r);
    }
    return {不同支对:seen.size,有交: hits};
  }
  return {逐层:parallelLayers(n),干侧:left.join(''),支侧:right.join(''),干内:compare(left,left),支内:compare(right,right),跨侧:compare(left,right),
    范围:'逐层保留原位；仅内外支对统计去重，查合冲刑破害；不添传、不计同字自刑。无交不排除五行或中介，生克按支位，不代日干。'};
}
// 保留坐标而非按字折叠；“同字”不等于两个独立作用，也不凭复位推自刑。
function readBack(n){
  const ids=['A','B','E','C','D','F'];
  const at=(from,to)=>{
    const a=n[from].value,b=n[to].value;
    return a===b?{同字:a}:pair(a,b);
  };
  const row=k=>Object.fromEntries(ids.map(id=>[id,at(k,id)]));
  return {
    六位:Object.fromEntries(ids.map(id=>[id,n[id].name+n[id].value])),
    干阴对干阳:at('E','B'),支阴对支阳:at('F','D'),
    逐传:n.初?{初:row('初'),中:row('中'),末:row('末')}:null,
    读法:'初从何处起？中改变哪一方的什么条件？末使哪一步成立、改变或中止？同字按来路分职，不重计。A按干论生克、寄宫论支对。刑按字面方向；互破不定施事，生破并列不预断生效。'
  };
}
function shapes(g){
  const {A,B,C,D,E,F}=g.nodes,t=g.tr;
  const years=Object.entries(g.nodes).filter(([k])=>/^年\d+$/.test(k));
  const out=[];
  if(B.value===A.寄&&D.value===C.value)out.push('伏吟：原状究竟是什么？不动的是人、地点、权限还是结果？同字落在不同位置，各自指什么？');
  if(t){
    const d=step(t[0],t[1]);
    if([1,11].includes(d)&&step(t[1],t[2])===d)out.push((d===1?'进':'退')+'连支：先说哪几件事互相牵动，再从现实起点各走一步。走向不等于抵达，顺逆不等于喜忌。');
    if('卯酉'.includes(C.value)&&'卯酉'.includes(t[0]))out.push({龙战宽式:'日支、初传均见门户',严式另需行年卯酉:years.length?years.map(([k,v])=>[k,'卯酉'.includes(v.value)]):'未提供；不补定'});
    if(edge(t[1],t[2]).刑向.includes(t[1]+'刑'+t[2]))out.push('中刑末：即使由刑取传，也看刑及何事、如何牵动传归。');
  }
  if([B,D].some(p=>'辰戌'.includes(p.value)))out.push({斩关候查:'魁罡临干或支',魁罡发用:t?'辰戌'.includes(t[0]):null,分辨:'分列见关、动关和已过关。谁能放行？凭何越过？无现实门槛不硬套，取法有宽严。'});
  if([[A.寄,C.value],[B.value,D.value],[E.value,F.value]].every(([a,b])=>edge(a,b).并见.includes('六冲')))out.push('三层冲：本位、阳神、阴神贯穿相冲。合看整组气势，也看各层谁冲谁、谁制谁、乘何将。同源说明排法，不规定象的分量。');
  return out;
}
function layers(g,p){
  const seats=new Map();
  for(const [k,n] of Object.entries(g.nodes))if(n.layer==='天盘'){
    if(!seats.has(n.value))seats.set(n.value,[]);
    seats.get(n.value).push(k);
  }
  return [...seats].map(([z,at])=>{
    const v=p?.[z],n=g.nodes[at[0]];
    const row={位:at,神:z,临:n.临,旬空:n.旬空,坐空:n.坐空};
    if(!v)return row;
    return {...row,神气:v.支五气,将:v.将,将行:element(v.将),将气:v.将五气,将对神:v.将对支,将乘运:v.将见乘支,将临运:v.将临地};
  });
}
// 每次只验一条预先指定的作用。不给程序搜遍十二宫寻找通关者的机会。
function testRoute(n,r){
  if(!keys(r,['from','to','via','role','without','kind'])||!['转生','制源'].includes(r.kind)||!text(r.role)||!text(r.without))throw Error('试路需给 kind 转生/制源、from/via/to、role 现实职责和 without 缺位差别');
  const ids=[r.from,r.via,r.to];
  if(!ids.every(k=>typeof k==='string'&&Object.hasOwn(n,k)))throw Error('试路位置不在本盘');
  const [a,m,b]=ids.map(k=>n[k].value);
  if(new Set([a,m,b]).size!==3)throw Error('不能用同字复位再造中介');
  const feed=r.kind==='转生';
  const ok=feed?edge(a,m).五行==='生'&&edge(m,b).五行==='生':edge(a,b).五行==='克'&&edge(m,a).五行==='克';
  const restrict=unique(Object.values(n).map(x=>x.value)).filter(z=>z!==m&&edge(z,m).五行==='克');
  return {假设:r,原作用:pair(a,b),中介与源:pair(m,a),中介与目标:pair(m,b),另见克中介的字:restrict,形成立:ok,
    限度:!ok?'方向不符，撤回这条读法。':feed?'只核两生，不能消去直克。中介承担该动作有独立依据吗？受者能接到吗？':'只核两克。压住变化不等于恢复，先看被制的是所需还是所忧。'};
}
function checkHome(g,p,h){
  if(!keys(h,['at','why','mode'])||!['缺类','另察','同用','感应'].includes(h.mode)||!text(h.why))throw Error('本家需注明 mode 缺类/另察/同用/感应、at 和 why');
  const missing=h.mode==='缺类';
  if(typeof h.at!=='string'||(missing?!Object.hasOwn(homes,h.at):!Object.hasOwn(g.nodes,h.at)||g.nodes[h.at].layer!=='天盘'))throw Error('缺类填所缺将名，其他取已见天盘位置');
  if(!p)return {状态:'简盘未核天将，不以本家补将'};
  const source=missing?null:g.nodes[h.at],name=source?.将??h.at,home=homes[name];
  const active=Object.entries(g.nodes).filter(([,n])=>n.layer==='天盘');
  if(missing&&(active.some(([,n])=>homes[n.将]===home)||homes[g.nodes.时?.本字乘将]===home))throw Error('所找天将已见，不能借缺类重复取用');
  const asSky=p[home],asGround=Object.values(p).find(v=>v.临===home);
  const hits=active.filter(([,n])=>n.value===home).map(([k])=>k);
  const links=unique(active.map(([,n])=>n.value)).filter(z=>z!==home).map(z=>pair(z,home));
  return {假设:h,将:name,固定本家:home,本字入天盘位:hits,本字作天盘:[asSky.支,asSky.将,asSky.临],本字旬空:asSky.旬空,地盘本宫所见:[asGround.支,asGround.将],
    旁见:!hits.length,与已见各支:links,限制:'只查一层。固定本家、所乘支及其阴神不互代；位置关系双向保留。不得把本家空破直接传给将，也不得另加一票。'};
}
// 时本字、天盘时支所带的将、地时上神分列。只陈列形，不由位置猜来意。
export function hourView(g,focus){
  const p=plateForRG(g),n=g.nodes;
  if(focus!==undefined&&(typeof focus!=='string'||!ZHI.includes(focus)||focus.length!==1))throw Error('时类对照只接受已选定的一个天盘支');
  if(!p){if(focus!==undefined)throw Error('简盘无占时，不能作时类对照');return null}
  const t=n.时.value,u=n.时上.value,v=p[t];
  const coords=['B','E','D','F'],trans=g.tr?['初','中','末']:[];
  const same=(list,s)=>list.filter(k=>n[k].value===s);
  const identify=s=>({支:s,将:p[s].将,临:p[s].临,旬空:p[s].旬空,坐空:p[s].坐空});
  const compare=x=>{
    if(t===x)return {同字:t};
    const result=pair(t,x),b=x===n.A.value?n.A.寄:x;
    const family=t!==b&&tripleFamilies.find(([zs])=>zs.includes(t)&&zs.includes(b));
    if(family)result.同局两支=t+b+'（'+family[0]+'）';
    if(x===n.A.value&&t===b)result.同干寄=b;
    return result;
  };
  const rows=ids=>Object.fromEntries(ids.map(k=>[k,{字:n[k].value,...compare(n[k].value)}]));
  const body={先锋:t,值事:v.将,天时所临:v.临,地时上:identify(u),时支六亲:v.六亲,时支气:v.支五气,值事气:v.将五气,
    时支旬空:v.旬空,时支坐空:v.坐空,值事对时支:v.将对支,值事对日:v.将对日,干寄:n.A.寄,
    时对干支:rows(['A','C']),时对四上:rows(coords),时对三传:rows(trans),时对年命:rows(Object.keys(n).filter(k=>/^[命年]\d+上?$/.test(k))),
    时支兼位:same([...coords,...trans],t),逐传同见四上:Object.fromEntries(trans.map(k=>[k,same(coords,n[k].value)])),
    三传齐支:tripleFamilies.find(([zs])=>[...zs].every(x=>g.tr?.includes(x)))?.[0]??null,
    口径:'干用本行论生克、寄宫论支对。同局两支不是三合齐全。同字不添人物；同见四上不等于取传出处。'};
  if(focus!==undefined){
    const y=p[focus].直接阴神;
    body.时类对照={所选:identify(focus),类阴:identify(y),时与类:compare(focus),时与类阴:compare(y),
      类阴与类:y===focus?{同字:y}:pair(y,focus),类阴与日:pair(y,n.A.value),兼位:same([...coords,...trans],focus)};
  }
  return body;
}
// 《心镜》分占换位：只核同一宫的坐标，不按词命中猜人事或选择学说。
function mirror(g,p,focus){
  const n=g.nodes, a=n.A.value, b=n.B.value, c=n.C.value, d=n.D.value, f=n.F.value;
  const between=(x,y)=>x===y?{同字:x}:pair(x,y);
  const out={
    两侧:{干:a,干上:b,支:c,支上:d,支阴:f,支上对支:between(d,c),日干对支上:between(a,d),
      干上对支上:between(b,d),支阴对干上:between(f,b)},
    核问:'谁主动、谁接应？日干与干上不是同一施者。去访、相约、等归分看；说的是本人出现、消息到，还是事情办成？'
  };
  if(!p)return {...out,限度:'仅核给定四上。没有完整盘，不补将、时、天罡所临或取类。'};
  const seat=x=>({支:x,将:p[x].将,临:p[x].临,旬空:p[x].旬空,坐空:p[x].坐空});
  const ground=p.辰.临;
  out.天罡={所临:ground,分段:'寅申巳亥'.includes(ground)?'孟':'子午卯酉'.includes(ground)?'仲':'季',
    限制:'仅在本问确需时看。来言虚实：《心镜》郇注与《壬归》孟、季相反，仅作弱旁参，不凭此定真假或翻断；访人、期会与行人归期也不共用一断。'};
  out.天盘日支={...seat(c),所临对日干:between(p[c].临,a)};
  if(n.初){
    const hour=n.时.value,start=n.初.value;
    out.时用对日={时支:hour,发用:start,同支:hour===start,时支对日:between(hour,a),发用对日:between(start,a),
      同克日:edge(hour,a).五行==='克'&&edge(start,a).五行==='克',
      分辨:'只核时支与用支各对日干的方向，并非时克用。同字不加票；即使同克也不能直接确定事因与归宿。'};
  }
  if(!focus&&!n.初)return out;
  const x=focus??n.初.value, v=p[x],y=v.直接阴神;
  const at=Object.entries(n).filter(([,node])=>node.layer==='天盘'&&node.value===x).map(([k])=>k);
  out.一宫={取法:focus?'指定天盘支':'只看发用，未指定类神',...seat(x),兼位:at,兼时支:x===n.时.value,
    将对乘支:v.将对支,乘支对临地:v.支对临地,乘支对日:between(x,a),临地对日:between(v.临,a),
    同名地位所见:seat(y),阴对本:between(y,x),阴对日:between(y,a),
    本支入传:['初','中','末'].filter(k=>n[k]?.value===x),
    复查:'所问看这一物自身、所处环境还是它和人的关系？同名地位上神即本支之阴。辨所乘与所临，不把同字当作第二个人。'};
  return out;
}
// 只接读者按原问选定的一题，绝不根据事后材料、格名或关键词自动改问。
// 题中位置仅为可查处；不绑定具体人物，不把缺席解释为否。
const inquiries={
  开店:['55·C08/C12；北海《理法》；研究对读','问店能否维持，还是店主能赚多少？开门面法以干为客商、支为店业，查客如何接到店。','长生可察生计，不能代利润；店业不是所去的外地。','BD DC FD'],
  外销:['55·C12；R759–773；X952','干为行者，支为所往，彼地有何条件能接应此人？与问店在此地等客不同。','地方可去、找到买主、卖出、收款分开。没有目的地依据，不补方向。','DB DA BA 初末'],
  成交:['55·财务经营；X948、956；R359','双方就哪件东西、哪项条件达成约定才算成？辨意向、议定与交付。','若只问谈不谈得成，不另加到账门槛；不能凭六合或财现便定成交。','BD EB FD 初末'],
  回款:['55·C10/C13/D01；R285–301、357–363、389；X956仅辨卖出','问哪一笔、谁付给谁、以什么为已收？分付款意愿、可支付、已划出和本人能取用。','交易成立不保证钱已到。财爻、青龙是不同取法，不数票；同一财兼位不多算一笔。','BD EB FD DA FA'],
  追讨:['55·C11；北海《理法》L636–638；R409、413仅参干求','已知欠付，正要主动去讨：按此法干为讨者，支为欠款者。查干上对支上、支上对干上及支阴。','支上与日支分开。能施压不等于有款可付；已经催过而静待答复另见候款，不能择吉换位。','BD BC DA FD FA'],
  候款:['55·C11；北海《理法》L636–638','有既定欠款，已催过、现在静待对方答复：此法支为等待者、干为应答者，查支上对干上及干阴。','这不是所有回款的固定分配。分回应与实付；主动追讨另问，不因一处不利改变主客。','DB DC BC EB EC'],
  加薪:['55·升迁加薪、C08；CF-E17；研究转用','所问是正式调高薪资标准、增加一次性奖金，还是首笔差额实收？先辨有权定薪的一方和受益人。','任务加重、升职、调薪、钱到手可以不同。不能从禄旺推增量或金额。','BA DA BD FD'],
  寻人:['55·C26；CF-E01、E19；X982限失畜','所求是恢复联络、确认所在还是本人回来？年命俱明且与玄武同入时，当前处境可先查行年。','人受制可能难归，不能套捕获之利。年命未知不是已核未入；不指认遇害或被拘，不以此耽误现实求助。','BA DC BD 初末'],
  音信:['55·C25；X1138；R937','消息从谁处发出，谁收到？区分第三方带信、本人回复、本人来到。','收到话不等于话中所报之事已成；朱雀只在有信息职责时看。','BD EB FD 初末'],
  宅况:['55·C21/C22；X824、1184；R917–921','这次是问住的人、房屋本身，还是某个部位？按人宅法分查支上对宅、对人及其后续。','暂住、迁居、产权与实际损伤不是一问；不能从宅象认定现实隐患。','DC DA FD BA'],
  升迁:['X492、988；R445、773；U106','现职是什么？分有人荐、获任命、实际接权和待遇改变。谁能决定这一个位置？','职务变动不必升等。能代办、任务加重不代表正式取得。','BD DA FD EB'],
  调动:['X992、1000；U128–132；T4297','要调的是人、岗位、隶属还是地点？辨申请、批准、放行和实际到岗；问到哪一步为止？','差旅、临时借用与正式调转不能互代；工作地变不必职级变。','BA DC BD 初末'],
  留任:['X996、1000；R427；研究转用','想留的是现岗位、原单位还是待遇？主动求离与怕被调走的利害相反。','原状延续与获新承诺分开。暂缓调动不是永久留任。','BA DA FD 初末'],
  学业:['X612、670；R451、637；研究转用','所求是拿到资料、学会运用、按时完成还是通过评审？查投入如何成为可独立完成的成果。','有书、有老师、有人代做都不能直接当作本人掌握。','AB BE BA'],
  考试:['C174–178；B2148、4255；研究转用','只问是否达标，还是另有排名？分掌握、作答、评定与公布，评定按本题真实方式看。','客观计分不假设主考喜恶；不得由考试气氛、单一吉将报精确分数。','AB BE 初末'],
  入围:['C177；B4255；研究转用','固定门槛还是限额选拔？查评定落在谁身上，哪一步才算进入下一轮。','达到最低线不保证占有名额；只有最终结果不能倒推出失败轮次。','BD DA FD 初末'],
  录取:['U106；R451；C177；研究转用','学校或单位是否选中了本人？分别核录取、候补、通知、报到，辨材料交给谁、由谁确认。','材料送达、进入候选库或已有竞争不等于被录取；问者未问到岗不另加门槛。','DA BD FD 末A'],
  交往:['R413、473；研究转用','一次回应、双方愿续、正式确定关系分开看。下一次联系还需要谁发起？','同字复现与双方相合不直接证明两个人都主动。无据不猜动机。','BD EB FD DA'],
  复合:['U177–179；T4494；R425；研究转用','先前的关系是什么？分恢复联系、分歧平息和重新建立关系。所制去的是哪一项障碍？','停止争执不等于恢复，重新谈话也不等于双方重新承诺。','BD EB FD 末初'],
  分离:['R567；X332、376；研究转用','分暂时疏远、主动终止、实际分居、正式解除。哪一方在维持或切断什么？','乖别只给观察方向，冲突不足以证明分开，未正式解除也不能倒推和好。','BD EB FD 初末'],
  择项:['X888–890；R813–819；研究转用','先定比较目标与可选前提。各项用同一参照、同一取位理由。若都可行，差异在什么条件？','地点、人物没有可区分的已知依据时，不按列举顺序安盘，也不预设必有一优。',''],
  竞争:['X1244；研究转用','争的是同一名额吗？是各自达标还是必须彼此排位？先分清人和评价者。','同年、同位不强分。共同出现竞争或有强弱不等于知道谁被选中。',''],
  共住:['X832','接纳还是长期共住？谁在提供住所，谁承担开支？','一方供给不等于双方互益。','BD DC BA'],
  婚议:['X882–884；R495、557–561；55·C01/C02','分两方意向、媒介作用、是否议定。若支上克支，日干制支上与干上制支上须分读。','R559 限原局无交生互合才变通；议定与长久不等价，中传也不证明真有媒人。','BD DC AD'],
  婚后:['X902','先指明所问的受益人或受影响者，另查相关将所乘支。','不反推婚事成否，不以一方得益代双方。','BA DC BD'],
  农事:['X936；R680–696；55·C30','未定种类可从发用求类；已有所主，查该类所临、上神及与田的关系。','《心镜》注重见类，《壬归》指定作物不拘入传；分长势、收成、人所得。','BA DC AD FD'],
  买入:['X948、956','问买得到、价低，还是买到能用？有据才指定货物。','货物、价格、用途分开；勿拿卖方所得代买方。','BD'],
  卖出:['X954–956','已成交吗？分成交迟速、售价与实利。','利薄不是货滞；卖掉不等于已收款。','BA DC'],
  借物:['X962','分人愿意借、物能交付和到手时间。','另有月将加行年法；本栏不重排，不能拿正时盘代专法。','BD FD EB'],
  求职:['X988','尚在竞争名额，还是已经获任？核选择者、任命及所求职事。','收到消息、出现文书与录用不同。','BA DA BD'],
  赴任:['X992–996','确认已有任职前提，再分任地、到任与任期。','所乘、所临的计期口径不同，不混用。','BD BA DC'],
  差遣:['X1000','已在任还是争取职位？分派令、能否启行与中间耽搁。','有动意不等于已动；课体提示变化，尚须找所变的对象。','BA DC 初末'],
  失物:['X982、1020','物是否仍在、去向有无消息、能否归还失主，分别核对。','不指认现实人物；解除妨碍不等于归物。','ED FB'],
  等归:['X1122–1138','谁等谁？按所至方、已在途与否、到达何处分别查。','不得由有信推本人已到。无类不强取具体日期。','BD 初末'],
  启程:['X1154','想走、获准、能走、已走、途中如何，问的是哪一段？','先看哪一环能制约行者，不以马或冲独断。','BA DC 初末'],
  访人:['X1176','我去找他：居方、方上和用要分开；人是否在家、是否肯见？','未给去处不补方；不在原处仍可能途中相见。','BD'],
  期会:['X1180','约在哪里？双方能在同一时间到场吗？分未到、已过、未动。','本题在道；不套等归。正歌与三宫又说不可叠用。','BD 初末'],
  忧家:['X1184','身在外问家中，先以辰指家宅，再分所关何人。','不是问当前的房东或旅次。','DC FD'],
  投宿:['X1188','日作行客，辰作主人。谁向谁提供便利，哪一侧受损？','换成在外忧家，辰的指代要重看。','BD DA BC'],
  寄物:['X1192','接收代管是否受累？支上、支阴和天盘日支下神分查。','来话可信不等于适合代管。','DB FB AD'],
  谒求:['X1196；R413、445、451；55·C05','见到人、被接纳、所求获准，哪一步才够？对方有心，能否行权，所求之物又如何？','支阴制支上和支阴伤日不是一回事，不凭阴神添第三人。','BD DA FD FA'],
  呈递:['X800、1128–1132','分是否递出、由谁受理、是否批准与是否收到回信。','面见不是递送必需；不得只因有文书便定获准。','BD 初末'],
  来言:['X1200、R901','日作来言者，辰作听者。分所报事实、本人诚意和事后兑现。','天罡孟季有相反异说，只作弱旁参，不单据定真假或翻断。','DB AC'],
  酒食:['X1204','是原料、已制成、现有、足量，还是能供应？','有饮宴之象未必有现货。','BD']
};
// 两种取法用同一张盘。仅列明见财及青龙本位，不把盘外查见写成入传。
// 仅导出与分问同源的题名、出处和边界。不在目录里虚构一张盘。
export const inquiryIndex=Object.entries(inquiries).map(([题,[据,辨问,限制]])=>({题,据,辨问,限制}));
function moneyView(g,p){
  const a=g.nodes.A.value,sites=['B','E','D','F','初','中','末'].filter(k=>g.nodes[k]);
  const values=unique(sites.map(k=>g.nodes[k].value));
  const cash=values.filter(z=>edge(a,z).五行==='克');
  const dragon=p&&Object.values(p).find(x=>x.将==='青龙')?.支;
  const inspect=z=>{
    const base={支:z,课传位置:sites.filter(k=>g.nodes[k].value===z)};
    if(!p)return base;
    const v=p[z],y=v.直接阴神;
    return {...base,乘将:v.将,临:v.临,旬空:v.旬空,坐空:v.坐空,神将战:v.神将战,
      支五气:v.支五气,临地十二气:v.支临地,阴:y,阴对本:y===z?{同字:z}:pair(y,z),阴对日:pair(y,a),
      阴对支:y===g.nodes.C.value?{同字:y}:pair(y,g.nodes.C.value)};
  };
  return {参照:a,范围:g.tr?'四上与三传':'仅四上，未给三传',明财:cash,青龙所乘:dragon??null,
    同位合看:unique(dragon?[...cash,dragon]:cash).map(inspect),
    限制:'明财按日干所克列出；《壬归》另从青龙察财将。对读财阴与支阴须先定给付方，同位不重复取证。只列坐标，不指定哪支是该款；不含遁财和年命递补。未见不能径断无财，简盘不补将。'};
}
function inquiry(g,key,focus,p){
  if(typeof key!=='string'||!Object.hasOwn(inquiries,key))throw Error('分占仅接受操作说明中一个已知题名');
  const [据,辨问,限制,positions]=inquiries[key],n=g.nodes;
  const links={};
  for(const id of positions.split(' ').filter(Boolean)){
    const [a,b]=[...id].map(k=>n[k]?.value);
    if(a&&b)links[id]=a===b?{同字:a}:pair(a,b);
  }
  if(focus)for(const id of ['A','C']){
    const b=n[id].value;links['所选对'+id]=focus===b?{同字:b}:pair(focus,b);
  }
  return {题:key,据,辨问,盘上对读:links,
    ...(['回款','追讨','候款'].includes(key)?{财与龙:moneyView(g,p)}:{}),限制,口径:'按事前原问选择，非格局命中。A干、B干上、E干阴、C支、D支上、F支阴；支对按干寄，五行按干。'};
}
// 同盘只复核有独立依据的选项，不由顺序分配位置，也不打分、选优或改原盘。
function compareChoices(g,p,spec){
  if(!keys(spec,['kind','goal','toward','items'])||!['择项','竞争'].includes(spec.kind)||!text(spec.goal)
     ||!Array.isArray(spec.items)||spec.items.length<2||spec.items.length>6)
    throw Error('比较需 kind 择项/竞争、同一 goal、2–6个有据选项');
  const n=g.nodes;
  const locate=(at,ref=false)=>{
    if(typeof at!=='string')throw Error('比较位置需取本盘已知位');
    if(/^地[子丑寅卯辰巳午未申酉戌亥]$/.test(at)){
      if(!p)throw Error('简盘不补方上神');
      const node=Object.values(p).find(t=>t.临===at[1]);
      if(!node)throw Error('本盘无该方上神');
      return {组:'方上',字:node.支};
    }
    if(ref&&/^天[子丑寅卯辰巳午未申酉戌亥]$/.test(at)&&p)return {组:'天支',字:at[1]};
    if(!Object.hasOwn(n,at))throw Error('比较位置未提供，不能补造年命或盘位');
    if(ref)return {组:n[at].layer,字:n[at].value};
    const kind=/^命\d+上$/.test(at)?'命上':/^年\d+上$/.test(at)?'年上':
      ['B','D'].includes(at)?'两阳':['E','F'].includes(at)?'两阴':null;
    if(!kind)throw Error('选项限同一类方上、命上、年上、两阳或两阴');
    return {组:kind,字:n[at].value};
  };
  const sameOrPair=(a,b)=>a===b?{同字:a}:pair(a,b);
  const ref=spec.toward===undefined?null:locate(spec.toward,true);
  if(!ref&&spec.kind==='择项')throw Error('择项需要共同参照 toward');
  const list=spec.items.map(item=>{
    if(!keys(item,['label','at','why'])||!text(item.label)||!text(item.why))throw Error('每项须有代号 label、位置 at、取位根据 why');
    const {组,字}=locate(item.at),seat=p?.[字];
    return {代号:item.label.trim(),位置:item.at,根据:item.why,组,字,
      ...(seat?{将:seat.将,临:seat.临,旬空:seat.旬空,坐空:seat.坐空,支气:seat.支五气,将气:seat.将五气}:{}),
      ...(ref?{对参照:sameOrPair(字,ref.字)}:{})};
  });
  if(unique(list.map(a=>a.代号)).length!==list.length)throw Error('选项代号重复');
  if(unique(list.map(a=>a.组)).length!==1)throw Error('选项的取位口径不一致，不能混比');
  const overlap=unique(list.map(a=>a.字)).filter(z=>list.filter(a=>a.字===z).length>1);
  const pairs=[];
  if(spec.kind==='竞争')for(const [i,a] of list.entries())for(const b of list.slice(i+1)){
    pairs.push({两项:[a.代号,b.代号],关系:sameOrPair(a.字,b.字)});
  }
  return {类型:spec.kind,比较目标:spec.goal,共同参照:ref?{位置:spec.toward,...ref}:null,各项:list,
    同位难分:overlap.map(z=>({字:z,各项:list.filter(a=>a.字===z).map(a=>a.代号)})),
    ...(pairs.length?{逐对:pairs}:{}),
    限制:'只核盘位，不证明取位理由、资格、主客与目标。两方同位不能据此分优劣；年命待核先核本人。无唯一答案时保留并列或均不合。'};
}
function threePalaces(p){
  if(!p)throw Error('简盘不补三宫，请用已核完整盘');
  const which={亥:'绛宫',子:'明堂',丑:'玉堂'};
  const matches=Object.keys(which).filter(x=>'子午卯酉'.includes(p[x].临));
  if(matches.length!==1)throw Error('三宫位移不符，先复核盘');
  const x=matches[0];return {宫:which[x],天支:x,临仲:p[x].临,天罡临:p.辰.临,
    限制:'只在普通转盘上旁参。与天罡孟仲季同源，不加票；不是占时本字。等归、访人、在道期会和呈递分读，期会另有异说。'};
}
export function discern(g,options={}){
  if(!keys(options,['route','home','focus','ask','sangong','compare']))throw Error('辨用只接 route、home、focus、ask、sangong 或 compare');
  if(options.sangong!==undefined&&typeof options.sangong!=='boolean')throw Error('sangong 需为布尔值');
  const hour=hourView(g,options.focus);
  const p=plateForRG(g),n=g.nodes;
  const out={版本:'辨用/4',心镜:mirror(g,p,options.focus),先分:'谁原来有什么身份？谁能使哪件事发生？象指什么、在做什么、影响谁、能否起作用、与所问结果有何关系？可从任一点切入。',
    同位分层:layers(g,p),口径:p?'神气与将气分开；将乘运看天支，将临运看地支，五行顺行水土同申。墓绝作试读，不自动失效。':'简盘无将、月令、先锋，不补。',
    结构:sides(n),课传回看:readBack(n),形与边界:shapes(g),传内:g.tr?{初中:pair(n.初.value,n.中.value),中末:pair(n.中.value,n.末.value),末初:pair(n.末.value,n.初.value),末干:pair(n.末.value,n.A.value)}:null,
    年命:'归属不等于职责。人、状态、需求、后果分开；职责未定可不用。',复查:'问者关心的一步放回整件事看。相反的象能否先后成立，或同时落在不同方面？末传未必停在问到的这一步，不硬分阶段。'};
  if(p){
    const t=n.时.value,u=n.时上.value,q=Object.values(p).find(v=>v.将==='贵人');
    out.先锋={占时:t,本字乘将:n.时.本字乘将,时位见:u,时上乘将:n.时上.将,时上对末:g.tr?pair(u,n.末.value):null,时上对干:pair(u,n.A.value),时支对干:pair(t,n.A.value),
      八门联读:hour,回看:'由时与值事看哪一面？发用与课体让哪种解释更贴切、哪种应撤？中末作用到谁？原先的趋向还有没有实现条件？',
      贵人临地:q?.临,受贡候选:!!q&&'巳午'.includes(q.临),分辨:'贵人受贡按所临地，不是见午即是。认出有权者后还要看其能否、是否愿意行动。先锋不是答复本身。'};
  }
  if(options.ask!==undefined)out.心镜.分占=inquiry(g,options.ask,options.focus,p);
  if(options.compare!==undefined){
    out.比较=compareChoices(g,p,options.compare);
    if(['择项','竞争'].includes(options.ask)&&options.ask!==out.比较.类型)throw Error('分问与比较类型不一致');
  }
  if(options.sangong)out.心镜.三宫旁参=threePalaces(p);
  if(options.route!==undefined)out.试路=testRoute(n,options.route);
  if(options.home!==undefined)out.本家对读=checkHome(g,p,options.home);
  return out;
}
