import {rgTerm,rgView} from './壬归.mjs';
import {plateForRG} from './graph.mjs';
import {skeleton} from './提纲.mjs';
// Pure research projection. No case, book text, outcomes, model calls or input-dependent I/O.
import {readFileSync} from 'node:fs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';
import {edge} from './关系作用.mjs';
import {ZHI,GAN,HOMES,kin,fiveRelation as relation} from '../../../tools/liuren-deterministic.mjs';
import {hand} from '../../09-旺衰与全局/07-六位结构/六位.mjs';
const lib=JSON.parse(readFileSync(new URL('理法关联.json',import.meta.url),'utf8'));
export const mechanisms=Object.keys(lib.机制);
export function principleSchema(z){
  const word=z.string().trim().min(1).max(36),pos=z.string().min(1).max(8);
  return z.strictObject({terms:z.array(word).min(1).max(6).optional(),at:pos.optional(),toward:pos.optional(),
    interest:z.enum(['所需','所忧','待定']).optional()}).optional();
}
const mod=i=>(i+12)%12;
const normalize=x=>x.replace(/吊丧/g,'丧吊').replace(/会篡|汇串|会串/g,'会纂').replace(/大六壬指南会纂|指南会纂|会纂指南/g,'会纂').replace(/必法|毕法赋/g,'毕法').replace(/類象|类项/g,'类象').replace(/課體/g,'课体').replace(/\s/g,'');
// 按明确查词翻阅方法。书目查询不读取题面、盘面或研究档，和候选机制分开。
const readings=Object.entries(lib.期数研读);
const glossary=readings.map(([id,{题名,别名}])=>[id,[id,题名,...别名].map(normalize)]);
function lookupReading(terms){
  const hits=new Map(),matched=new Set(),groups=new Set();
  for(const term of terms){
    const q=normalize(term);
    const exact=glossary.filter(([,words])=>words.includes(q));
    // 具体词优先于「何时」「多少」一类的泛称，保留一个问句提及的不同条目。
    const specific=exact.length?exact:glossary.filter(([id,words])=>!id.endsWith('01')&&words.some(w=>q.includes(w)));
    const found=specific.length?specific:glossary.filter(([id,words])=>id.endsWith('01')&&words.some(w=>q.includes(w)));
    for(const [id] of found){
      matched.add(term);
      if(id.endsWith('01'))groups.add(id[0]);
      const {别名,...row}=lib.期数研读[id];
      hits.set(id,{id,...row});
    }
  }
  if(!hits.size)return null;
  const menu=readings.filter(([id])=>groups.has(id[0])).map(([id,r])=>id+' '+r.题名);
  return {matched,view:{条目:[...hits.values()].slice(0,6),...(menu.length?{可查:menu}:{}),
    ...(hits.size>6?{另可点查:[...hits.keys()].slice(6)}:{}),
    说明:'按词查书，非本盘命中或算法推荐。原法摘意是转述，辨析为研究读法；L 是底本物理行。按编号或题名可再查，《应期与取数》有对应讲义。'}};
}
function assoc(terms){
  const ids=new Set(),laws=new Set(),books=[],chapters=[],yu=[],unknown=[];
  for(const raw of terms){
    const w=normalize(raw);let found=false;
    const match=s=>normalize(s).includes(w);
    for(const row of lib.百法){
      const parts=row.条目.filter(x=>match(x.名));
      if(!parts.length&&!match(row.篇名)&&!(row.异名&&match(row.异名))&&![`毕法${row.法}`,`第${row.法}法`,String(row.法),row.法名,'毕法'+row.法名,`毕法第${row.法}法`].includes(w))continue;
      found=true;laws.add(row.法);
      if(!books.some(x=>x.法===row.法))books.push({法:row.法,篇名:row.篇名,据:row.据,审题:row.审题,附条:parts.length?parts:[...row.条目]});
      else for(const part of parts){const a=books.find(x=>x.法===row.法).附条;if(!a.includes(part))a.push(part)}
    }
    for(const [章,c] of Object.entries(lib.会纂))if(match('会纂'+章+'章')||c.关联.some(match)){
      found=true;ids.add(c.参照机制);if(!chapters.some(x=>x.章===章))chapters.push({章,...c});
    }
    for(const y of lib.玉连环)if(match(y.标题)||w==='玉连环'+y.标题.split(' ')[0]||w==='玉连环第'+y.章+'章'||w==='玉连环'+y.章||w==='一字诀玉连环'||w==='玉连环'){
      found=true;ids.add(y.章===16?'life':'time');if(!yu.includes(y))yu.push(y);
    }
    for(const [k,r] of Object.entries(lib.机制))if(k===w||r.据.some(ref=>w===lib.书号[ref[0]])||[...r.结构,...r.客体与类象,...r.机制,...r.附条与近义].some(match)){
      ids.add(k);found=true;
    }
    if(!found)unknown.push(raw);
  }
  for(const [k,r] of Object.entries(lib.机制))if(r.毕法.some(n=>laws.has(n)))ids.add(k);
  return {ids,目录:{毕法:books.slice(0,6),会纂:chapters.slice(0,6),玉连环:yu.slice(0,5),未收词:unknown,
    总数:{毕法:books.length,会纂:chapters.length,玉连环:yu.length},另可点查:[...chapters.slice(6).map(c=>c.章+'章'),...yu.slice(5).map(y=>'玉连环'+y.章)],提示:'仅书目及关联，非命中；宽词请改查具体篇名或法号。查整法时列所收附条，未做全格认证。'}};
}
const describe=(g,k)=>{
  const n=g.nodes[k];return {位:k,字:n.value,...(n.layer==='天盘'?{临:n.临??null,将:n.将??null,五气:n.五气??null,自身临地:n.自临??null,旬空:n.旬空??null,坐空:n.坐空??null}:{}),
    对日:kin(g.day[0],n.value),日见:hand(g.day[0],HOMES[n.value]??n.value)};
};
const opposite=(a,b)=>{const v=edge(a,b);return [v.五行.startsWith('被')?b+v.反向+a:a+v.五行+b,...v.并见.filter(t=>t!=='刑'),...v.刑向]};
const clue=(item)=>({结构:item.结构,机制:item.机制,倾向:item.倾向,撤回:item.撤回,毕法关联:item.毕法,据:item.据});
const pairName=(a,b)=>a+'→'+b;
const three=['初','中','末'];
export function reason(job,g,images,roles){
  const p=job.principle??{},n=g.nodes;
  if(job.principle===null||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!['terms','at','toward','interest'].includes(k)))throw Error('principle 只接受 terms、at、toward、interest');
  const terms=p.terms??[],interest=p.interest??'待定';
  if(p.terms===null||p.interest===null||!Array.isArray(terms)||terms.length>6||p.terms!==undefined&&!terms.length||terms.some(t=>typeof t!=='string'||!t.trim()||t.length>36)||!['所需','所忧','待定'].includes(interest))throw Error('关联词或作用立场不合要求');
  for(const pos of [p.at,p.toward])if(pos!==undefined&&(typeof pos!=='string'||!Object.hasOwn(n,pos)))throw Error('理法取位必须在本盘');
  if(p.interest!==undefined&&!p.at)throw Error('所需或所忧须指定 at，不应用于全盘');
  if(job.association==='关闭')return {状态:'关闭'};
  const plate=plateForRG(g),rg=rgView(g,terms,plate);
  const reading=lookupReading(terms);
  const {ids,目录}=assoc(terms.filter(t=>!rgTerm(t)||t.trim()==='壬归')),target=p.toward??job.seek?.to??'A';
  if(reading){
    目录.未收词=目录.未收词.filter(t=>!reading.matched.has(t));
    // at 是解课者已经选定的位，不据查词挑神。照录盘上所见，不把例课资料补入简盘。
    if(p.at){
      const src=n[p.at],site=src.layer==='天盘'?plate?.[src.value]:null;
      reading.view.指定位置={位:p.at,层:src.layer,字:src.value,
        ...(site?{乘将:site.将,所临:site.临,旬遁:site.遁,阴神:site.直接阴神,五气:site.支五气,旬空:site.旬空,坐空:site.坐空}:{})};
    }
  }
  const text=[job.topic,job.question,job.background,job.stage,job.use?.action].filter(Boolean).join('；');
  const A=n.A.value,has=!!g.tr;
  const v=k=>n[k].value,rel=(a,b)=>relation(v(a),v(b)),hit=(a,b,t)=>edge(v(a),v(b)).并见.includes(t);
  const word=k=>k+v(k),line=(a,b)=>pairName(word(a),word(b))+'：'+opposite(v(a),v(b)).join('、');
  const empty=k=>n[k].旬空||n[k].坐空;
  const notes=[],read=(k,positions,detail,priority=0)=>{
    const item=lib.机制[k];const uniq=[...new Set(positions)];
    const termsHere=[...item.结构,...item.客体与类象,...item.机制,...item.附条与近义].filter(w=>w.length>=2&&text.includes(w));
    const score=priority+Math.min(3,termsHere.length)+(ids.has(k)?100:0)+(terms.includes(k)?100:0)+(p.at&&uniq.includes(p.at)?2:0);
    notes.push({score,id:k,位置:uniq,盘据:detail,题面线索:termsHere.slice(0,4),
      层次:['office','marriage','asset','scope','time','life','power','capacity','many'].includes(k)?'问域或位置复查':'结构线索，非全格认定',...clue(item)});
  };
  const bases=['B','E','D','F',...(has?three:[])];
  const unique=bases.filter((k,i)=>bases.findIndex(t=>v(t)===v(k))===i);
  const targetLabel=job.roles?.[target]?.name??n[target].name;
  const external=k=>k===target||(n[k].layer===n[target].layer&&v(k)===v(target))?'同层同字，非对外作用':line(k,target);
  const money=/交易款|款项|求财|讨债|回款|收款|给付|借款|还款|欠款|转账|支付|付款|买卖|工资|薪资|货款|到账|交款|结算|收钱|房租|报酬/.test(text);
  const office=/仕宦|升迁|调任|录用|任职|晋升|提拔|转岗|到岗|赴任|工作|入职|升职|辞职|岗位|职位|免职|加薪|久任|离职|俸禄/.test(text);
  const exam=/考试|面试|评卷|考核|考取|阅卷|会试|录取|评审/.test(text);
  const marital=/成婚|婚姻|议婚|再婚|婚后|夫妻|结婚|续弦|订婚|离婚/.test(text);
  // Editorial chapter discovery is independent of geometry and never creates a fact.
  const q=job.question;
  const fields=[['讨债',/讨债|追款|讨款|催款|欠款|追债|欠的钱|还钱|要账/],['行人',/行人|何时到|什么时候回|何日到|几时回|到家|到站|回来了吗/],
    ['趋谒',/求见|拜访|见面|能见到|见领导/],['迁移',/搬家|移居|迁居|搬迁/],['买卖',/成交|交易|卖出|买卖|卖掉|买入/],['占讼',/诉讼|官司|仲裁|起诉/],['出行',/出行|出发|启程|出差|动身/]];
  const names=fields.filter(([,rx])=>rx.test(q)).map(([k])=>k);
  if(marital)names.push('婚姻');if(exam)names.push('选举');if(office)names.push('仕宦');
  if(money)names.push('求财');
  const topicMap={考试:'选举',家宅:'阳宅',交易:'买卖',出行:'出行',农桑:'田蚕',畜养:'六畜',款项:'求财'};
  if(Object.hasOwn(topicMap,job.topic))names.push(topicMap[job.topic]);
  const chapterRows=[...new Set(names)].slice(0,3).map(章=>{const x=lib.会纂[章];return {章,据:x.据,审题:x.审题,另查毕法:x.毕法}});
  const hitNodes=fn=>unique.filter(i=>fn(n[i],i)).map(i=>word(i));
  const emptyList=bases.filter(empty);
  if(emptyList.length){
    const causes=new Map();
    for(const k of emptyList)for(const [label,key] of [['旬空',v(k)],['坐空',n[k].临]])if(n[k][label]){
      if(!causes.has(key))causes.set(key,[]);causes.get(key).push(k+label);
    }
    read('void',emptyList,{按空支合并:Object.fromEntries(causes),分辨:'同一空支可影响不同环节，不以重复次数加重。'},1);
  }
  if(hit('A','C','六合')&&hit('B','D','六合'))read('horizontal',['A','C','B','D'],[line('A','C'),line('B','D')],2);
  if(hit('B','C','六合')&&hit('D','A','六合'))read('cross',['B','C','D','A'],{交叉:[line('B','C'),line('D','A')],所求:job.purpose??'未定'},2);
  if(['生','被生','克'].includes(rel('B','C'))&&rel('B','C')===rel('D','A'))read('crossEffect',['B','C','D','A'],[line('B','C'),line('D','A')],2);
  if(rel('D','B')==='生'&&rel('B','A')==='生')read('bridge',['D','B','A'],[line('D','B'),line('B','A'),line('D','A')],3);
  if(rel('A','B')==='生'&&n.B.将对支==='被生')read('drain',['A','B'],[line('A','B'),v('B')+'生'+n.B.将],3);
  const harmed=[['B','A'],['E','B'],['D','C'],['F','D']].filter(([x,y])=>rel(x,y)==='克');
  if(money&&harmed.length)read('transfer',harmed.flat(),harmed.map(([x,y])=>({制:line(x,y),若干取支与:'AB'.includes(y)?'取方条件受限':'给方条件受限'})),4);
  const under=harmed.filter(([x])=>['E','F'].includes(x));
  if(under.length)read('yin',under.flatMap(([x,y])=>[x,y,y==='B'?'C':'A']),under.map(([x,y])=>({内层:line(x,y),对侧:line(y,y==='B'?'C':'A'),
    壬归生合受制全式:x==='F'&&rel('D','A')==='生'&&hit('D','A','六合')})),2);
  const lu='寅卯巳午巳午申酉亥子'[GAN.indexOf(A)];
  if(v('B')===lu&&hand(A,lu)==='帝旺')read('prosper',['A','B'],{日禄:lu,日行十二运:hand(A,lu),所临:n.B.临,空陷:!!empty('B')},4);
  const candidate=p.at??job.seek?.to;
  const take=candidate&&n[candidate].layer==='天盘'?[candidate]:[];
  const strong=take.filter(k=>n[k].五气&&n[k].将);
  if(strong.length)read('capacity',strong,strong.map(k=>({对象:word(k),支五气:n[k].五气,自临:n[k].自临,
    将:n[k].将,将对支:n[k].将对支,临地对支:relation(n[k].临,v(k)),受者:word(target),对目标:external(k)})),2);
  const managed=take.length?strong:unique.filter(k=>n[k].将对支==='被克'&&['贵人','朱雀'].includes(n[k].将)&&/领导|文书|主管|批准|权限/.test(text));
  if(managed.length)read('power',[...managed,target],managed.map(k=>({位置:k,内部:`${n[k].将}对${v(k)}：${n[k].将对支}`,
    支克将:n[k].将对支==='被克',外部:external(k),另查文书与权力:/文书|批准|审批/.test(text)?hitNodes(t=>['贵人','朱雀'].includes(t.将)):[]})),2);
  const multi=unique.filter(k=>bases.filter(o=>v(o)===v(k)).length>1);
  if(multi.length&&(p.at||job.seek||ids.has('many')||/同位|兼位|同一处|几件事/.test(text)))
    read('many',multi,multi.map(k=>({本字:v(k),将:n[k].将??null,兼位:bases.filter(o=>v(o)===v(k)),
      假设:images?.候选?.filter(x=>x.位置.includes(k)).map(x=>x.可能的象)??[]})),1);
  const luAt=under.filter(([,y])=>v(y)===lu);
  if(luAt.length&&(office||money||/禄|俸|晋官|参劾/.test(text)))read('salary',luAt.flat(),{日禄:lu,直接受制:luAt.map(([x,y])=>line(x,y))},6);
  if(money){
    const specific=[['朱雀',/合同|文书|票据|文件|收据|回执|凭证/],['六合',/交易|买卖|合同|成交/],['贵人',/上级|主管|领导/],['勾陈',/诉讼|争讼/]].filter(([,rx])=>rx.test(text)).map(([j])=>j);
    const subjects=['青龙',...specific];const spots=unique.filter(k=>subjects.includes(n[k].将));
    if(spots.length)read('asset',spots,{通类及分查:subjects,课传内:spots.map(k=>({处:word(k),将:n[k].将,将对支:n[k].将对支,对受者:external(k)})),
      范围:'只在四上、三传内找；未列之将不代表全盘没有。'},3);
  }
  const wars=unique.filter(k=>n[k].将对支==='被克');
  if(wars.length)read('war',wars,wars.map(k=>({处:word(k),神克将:v(k)+'克'+n[k].将,下临:n[k].临,地克神:relation(n[k].临,v(k))==='克',
    为发用:has&&v(k)===v('初'),自身临地:n[k].自临})),1);
  if(has){
    const x=v('初'),y=v('中'),z=v('末');
    const runs=[];
    for(const [a,b,c] of [three,[...three].reverse()]){
      const op=rel(a,b);if(!['生','克'].includes(op)||op!==rel(b,c))continue;
      const same=v(c)===v(target)&&n[target].layer==='天盘';
      const proof={顺序:[line(a,b),line(b,c)],终端:word(c),对干:line(c,'A'),对支:line(c,'C'),接到干:rel(c,'A')===op,
        另核目标:targetLabel,终端对目标:same?'同支复现，非第三段':line(c,target),受限处:three.filter(empty)};
      read(op==='生'?'chain':'press',[a,b,c,'A','C',target],proof,5);runs.push(op);
      if(op==='生'&&rel(c,'A')==='生'&&rel(c,'C')==='生'){
        const goals=/开挖|动工|改造|施工|开工|拆除|扩建|挖开|迁改|修建|动土/.test(text);
        read('object',[a,b,c,'A','C'],{传内:proof.顺序,两端:[proof.对干,proof.对支],
          干取:job.roles?.A?.name??'待定',支取:job.roles?.C?.name??'待定',
          改变要求:goals?'问到改变现状，另核是否有权动、能动、已经动；不能把对人和场所的保护当作施工证据。':'先问要维持还是改变。未定目标时不推成败。'},goals?8:2);
      }
      if(exam&&op==='生')read('study',[a,b,c,target],{终端:word(c),向日:line(c,'A'),向另一端:proof.终端对目标,目标假设:targetLabel,
        课传中标帘幕:hitNodes(t=>t.煞?.includes('帘幕贵人')),缺将煞:!n.初.将,
        帘幕核对:!ZHI.includes(g.帘幕定位)?{状态:'本盘缺定位，不自定试官'}:{采用表:g.帘幕定位,
          目标是该天盘支:n[target].layer==='天盘'&&v(target)===g.帘幕定位,
          终端与帘幕:v(c)===g.帘幕定位?'终端同位，不能再加一层相生':opposite(v(c),g.帘幕定位),
          提醒:'贵人和帘幕不可互换。若所取与采用表不一致，另列口径，不可换起法凑合。'}},5);
    }
    if(rel('A','初')==='生'&&rel('初','中')==='生'&&rel('中','末')==='生'&&rel('末','A')==='克')read('return',['A',...three],
      [line('A','初'),line('初','中'),line('中','末'),line('末','A')],5);
    if(rel('末','初')==='生'){
      const f={回援:line('末','初'),初对干:kin(A,x),末对干:kin(A,z),初空陷:!!empty('初'),末空陷:!!empty('末')};
      read('head',['初','末','A'],f,2);
      if(kin(A,x)==='官鬼'&&kin(A,z)==='妻财')read('tail',['初','末','A'],{...f,先区分:empty('初')&&empty('末')?'两端同受限，不能只取一名':empty('初')?'受端：抱鸡不斗近形':empty('末')?'源端：枉作恶人近形':'未见两端空陷，仍须辨所助者'},4);
      if(rel('初','A')==='生'&&rel('末','A')==='克')read('blade',['末','初','A'],[line('末','初'),line('初','A'),line('末','A')],5);
    }
    if(rel('中','初')==='克')read('turn',['中','初','A'],{施制:line('中','初'),用途:line('初','A'),中是初阴:n.中.临===x,
      立场:p.at==='初'?interest:'待定'},3);
    if(three.some(empty))read('phase',three,{按位:three.map(k=>word(k)+(empty(k)?'空或陷':'未见空陷')),需分问:/归期|何时|多久|何日|到达|久任|维持|持续/.test(text)?'查等待或持续期，不把后段不继读作从未发生':'另问当前是起头、途中、还是后续。'},2);
    const step=(a,b)=>mod(ZHI.indexOf(b)-ZHI.indexOf(a));
    if(three.every(empty)&&step(x,y)===step(y,z)&&[1,11].includes(step(x,y)))read('advice',three,step(x,y)===1?'进茹三处空陷':'退茹三处空陷',4);
    if(rel('A','初')==='克'&&rel('初','中')==='克'&&rel('中','末')==='克')
      read('wealthControl',['A',...three],{所制:[line('A','初'),line('初','中'),line('中','末')],是否财问:money},money?5:1);
    if(three.every(k=>n[k].临&&relation(n[k].临,v(k))==='克'))
      read('tripleWar',three,three.map(k=>n[k].临+'克'+word(k)),4);
    const family=tripleFamilies.find(([t])=>[...t].every(u=>g.tr.includes(u)));
    const unit=family?.[1];
    if(family){
      const center=family[0][1];
      const collisions=['B','D'].flatMap(k=>{
        const e=edge(v(k),center),tags=e.并见.filter(t=>['刑','六冲','六害','自刑候选'].includes(t));
        return tags.length?[{位:word(k),并见:tags,刑向:e.刑向,空陷:!!empty(k)}]:[];
      });
      if(collisions.length)read('bond',[...three,'B','D'],{齐支:family[0],中神:center,非固定中传:true,冲突:collisions},3);
      const supports=key=>relation(unit,v(key));
      if(/住宅|房|家宅|人宅|搬迁|迁居|租住/.test(text)&&['生被生','被生生','生克','克生'].includes(supports('A')+supports('C'))){
        const type={'生被生':'局生干脱支','被生生':'局生支脱干','生克':'局生干克支（人旺弃宅近形）','克生':'局生支克干（卖宅备患近形）'};
        read('house',[...three,'A','C'],{试按局行:unit,作用:type[supports('A')+supports('C')],传支逐一:three.map(k=>[line(k,'A'),line(k,'C')])},5);
      }
    }
    const eachWealth=three.every(k=>rel('A',k)==='克'),groupWealth=!!unit&&relation(A,unit)==='克';
    if(eachWealth||groupWealth){
      const supports=k=>rel(k,'A')==='克'&&(eachWealth?three.every(i=>rel(i,k)==='生'):relation(unit,v(k))==='生');
      read('fullWealth',[...three,'B','D'],{逐支全财:eachWealth,三合财局候选:groupWealth?unit:null,生干上日鬼:supports('B'),生支上日鬼:supports('D'),
        限制:'三合齐支仅提出局行读法；承接空陷及天将反制另核。'},4);
    }
    if(x!==z&&v('B')!==v('D')&&((x===v('B')&&z===v('D'))||(x===v('D')&&z===v('B'))))read('request',['B','D','初','末'],x===v('B')?'干上发、归支上':'支上发、归干上',3);
    const st=[hand(A,x),hand(A,z)];if(['长生墓','墓长生'].includes(st.join('')))read('growth',['初','末','A'],st,4);
    const burial=['中','末'].filter(k=>hand(x,v(k))==='墓');if(burial.length)read('burial',['初',...burial],{入墓主体:x,墓位:burial,初相对干:kin(A,x)},2);
    if(n.初.将对支==='克'&&relation(n.初.临,x)==='克')read('clamp',['初'],{初类:kin(A,x),两制:[n.初.临+'克'+x,n.初.将+'克'+x]},5);
    if(marital&&!['物','地点','宅','组织'].includes(job.roles?.C?.kind)&&!['物','地点','宅','组织'].includes(job.roles?.A?.kind))read('marriage',['A','B','C','D','初','末'],{正象:[line('D','B'),line('D','A')],变象:line('末','初'),末对干:kin(A,z),初对干:kin(A,x),
      暗鬼:'未据遁干核定；不据此断讼'},4);
    if(office)read('office',three,{铸印支序:g.tr==='巳戌卯',发用乘虎:n.初.将?n.初.将==='白虎':null,
      发用马:n.初.煞?n.初.煞.filter(t=>t.includes('马')):null,空陷:three.filter(empty),递路:runs,分问:'举荐、获任、赴任、实权、久任请各核一项。'},4);
  }
  const persons=Object.keys(n).filter(k=>/^[命年]\d+上?$/.test(k));
  if(persons.length)read('life',persons,{分位:persons.map(k=>({位:word(k),受初末夹:!has?null:new Set([v('初'),v('末')]).size===2&&['初','末'].every(a=>[1,11].includes(mod(ZHI.indexOf(v(a))-ZHI.indexOf(v(k))))),对干:line(k,'A')})),待核:g.年命待核},2);
  if(n.时){
    const pos=['时','时上'];read('time',pos,{正时:v('时'),天盘同字乘将:n.时.本字乘将??null,时位所见:word('时上'),时上所乘:n.时上.将,与干:line('时','A'),与支:line('时','C'),正时旬空:g.旬空.includes(v('时'))},1);
    if(has&&(v('时')===v('初')||hit('时','初','六冲')))read('agency',[...pos,'初'],line('时','初'),3);
  }
  if(p.at||job.seek||ids.has('scope'))read('scope',[p.at??job.seek?.to??target,target],{假设:p.at?word(p.at):null,所向:word(target),角色:p.at?job.roles?.[p.at]??null:null,立场:interest},1);
  // 单查书页不扩大结构候选；与原目录同名的查词仍保留原先的六项展示。
  const expand=terms.some(t=>!reading?.matched.has(t))||ids.size>0||Object.values(目录.总数).some(Boolean);
  const ordered=notes.sort((a,b)=>b.score-a.score),show=ordered.slice(0,expand?6:4).map(({score,...rest})=>rest);
  const facts=[...new Set([...show.flatMap(t=>t.位置),...(p.at?[p.at,target]:[])])].map(k=>describe(g,k));
  // The same symbol can serve different roles. Join by actual coordinates only.
  const bridges=[];
  function connect(position,reading){
    const visible=show.filter(m=>m.位置.some(k=>position.includes(k))).map(m=>m.id);
    if(visible.length&&bridges.length<6)bridges.push({位置:position,假设:reading,可复查:visible});
  }
  for(const c of images?.候选??[])connect(c.位置,c.可能的象);
  for(const row of roles?.三位联读??[])for(const site of row.取位)connect(site.位置,site.试取+'：'+site.义);
  let test;
  if(p.at){
    const k=p.at,src=n[k],t=n[target];
    const repeated=k===target||src.layer===t.layer&&src.value===t.value;
    const lower=src.layer==='天盘'?[...new Set(bases.filter(u=>n[u].临===src.value))]:[];
    const limit=lower.find(u=>rel(u,k)==='克');
    const weak=src.layer==='天盘'&&(empty(k)||limit);
    test={取位:word(k),作用所向:word(target),立场:interest,直接:repeated?'同层同字，不构造对外作用':line(k,target),
      ...(limit?{阴制:line(limit,k)}:{}),
      同位:src.layer==='天盘'?bases.filter(u=>v(u)===src.value):[k],
      需核:weak?(interest==='所需'?'所需一端受限：原来靠它完成的步骤还有谁能接手？':interest==='所忧'?'所忧一端也受限：它还能实际施力吗？不能据此担保无事。':'该位受限，先定它是必要条件还是阻力。'):'未从已见空陷或上一层克制确证失力；不表示必然有效。'};
  }
  const route=show.find(t=>t.id==='chain'||t.id==='press');
  const discrimination=[];
  if(route){
    const f=route.盘据;
    if(!f.接到干)discrimination.push('传内有连续作用，但没有沿同一方向继续到日干。若仍说切身受益或受害，须另找接到本人或目标的路径。');
    if(f.受限处.length)discrimination.push(`先核${f.受限处.join('、')}的职责，分清是源头不能提供、中间不能转交，还是受端不能落实；反向递传时源头也反向。`);
  }
  if(show.some(t=>t.id==='return')&&show.some(t=>t.id==='study'))discrimination.push('个人的耗力与考卷受到重视不是同一判断。先核受评对象及幕贵取位，再决定两条读法能否并存；不能用录取结果倒选。');
  if(show.some(t=>t.id==='tail')&&show.some(t=>t.id==='marriage'))discrimination.push('初末作夫妇与初末作鬼财，同一条生不能重复计证。另问婚后纠纷才核暗鬼、所害何位，不得用纠纷倒断不成婚。');
  if(show.some(t=>t.id==='office')&&show.some(t=>t.id==='phase'))discrimination.push('分别列任职本身和持续任职的依据。若只能证有行动趋势，不得把空陷一律推迟到上任后。');
  const structure=skeleton(g,terms);
  if(structure)目录.未收词=目录.未收词.filter(t=>!['提纲','丧门','吊客','回环','课内藏','败气','全逢'].includes(t));
  const bookCodes=[...new Set(show.flatMap(t=>t.据.map(x=>x[0])).concat(terms.length?['G','B','C','U','T','Q','J']:chapterRows.length?['C']:[]))];
  if(rg&&!bookCodes.includes('R'))bookCodes.push('R');
  if(structure)for(const entry of Object.values(structure))for(const pin of entry.据??[])if(!bookCodes.includes(pin[0]))bookCodes.push(pin[0]);
  return {...(reading?{期数研读:reading.view}:{}),...(rg?{壬归:rg}:{}),...(structure?{提纲拆解:structure}:{}),状态:notes.length?'候选待核':(structure||rg)?'仅结构复查':reading?'仅研读':'未触发',目标:target,...(test?{定向检验:test}:{}),候选:show,取象交点:bridges,并见辨析:discrimination,位置:facts,另有:ordered.slice(show.length).map(t=>t.id),
    会纂分问:chapterRows,...(terms.length?{目录,关联筛查:[...ids].map(id=>({id,结构:lib.机制[id].结构,
      状态:show.some(r=>r.id===id)?'见候选':notes.some(r=>r.id===id)?'另有，可按代号点查':'无此触发或材料不足'}))}:{}),
    书号:Object.fromEntries(bookCodes.map(k=>[k,lib.书号[k]])),
    限制:'用词只排查找次序，非格局证明。按课传本支验形；题域分支、假定职责和古籍解释不等于事实。简盘缺将、正时或年命不代填。'};
}
