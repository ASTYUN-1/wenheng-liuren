// 结构反查与开放补词分开。只用单义、当次图、已标注的少数原文提示；不送给开放计算进程。
import {readFileSync} from 'node:fs';
import {edge} from './关系作用.mjs';
const source=JSON.parse(readFileSync(new URL('单义投影.json',import.meta.url),'utf8'));
const parallels=JSON.parse(readFileSync(new URL('同象复核.json',import.meta.url),'utf8'));
function compareOrigins(job,sites){
  const out=[];
  for(const group of parallels){
    const cue=group.线索.find(w=>job.question.includes(w));
    if(!cue)continue;
    const readings=sites.filter(s=>group.分支[s.node.value]).map(s=>({...placement(s),...group.分支[s.node.value]}));
    if(readings.length<2)continue;
    out.push({同象:group.同象,触发:cueContext(job,cue),原词:cue,不同来路:readings,分辨:group.分辨,
      边界:'只比较当前课传的可取角度；不是同一事物已经出现多次，也不是独立证据。'});
  }
  return out;
}
const slots=['B','D','E','F','初','中','末'];
const marks=(a,b)=>{
  const e=edge(a,b),[x,y]=e.论支;
  return {五行:e.五行.startsWith('被')?b+e.反向+a:a+e.五行+b,
    支对:x+y,并见:e.并见.filter(r=>r!=='刑'),刑向:e.刑向};
};
function meaning(n,kind){
  return [n.value,n.将].flatMap(k=>(source[k]??[]).filter(kind).map(v=>({据:v.refs,出处字:k,义:v.base,层级:v.level,...(v.ask?{核问:v.ask,限制:v.stop}:{})})));
}
function locate(g,focus){
  const n=g.nodes;
  const picked=new Set(focus.map(k=>{
    if(n[k])return (n[k].layer==='天盘'?n[k]:n[k==='A'?'B':k==='C'?'D':k+'上'])?.value;
    if(/^天.$/.test(k))return k[1];
    if(/^地.$/.test(k))return Object.values(n).find(p=>p.临===k[1])?.value;
  }));
  const by=new Map();
  for(const id of slots){
    const node=n[id]; if(!node||!node.将||(focus.length&&!picked.has(node.value)))continue;
    if(!by.has(node.value))by.set(node.value,{node,ids:[]});
    by.get(node.value).ids.push(id);
  }
  return [...by.values()];
}
function placement({node:s,ids}){
  return {字将:s.value+s.将,位置:ids,状态:{五气:s.五气,临:s.临,旬空:s.旬空,坐空:s.坐空,将对支:s.将对支}};
}
// 用本对实际箭头；同一支在多位只列一次。刑与克分开，互刑、反向或本位/表现不一致时保留冲突。
function speech(job,n,site,marriage){
  const {node:s,ids}=site;
  const kinds=meaning(s,v=>v.trait==='口头说法'||v.trait==='说话'||v.trait==='争执');
  if(!kinds.length)return null;
  const quoted=s.value==='巳'&&s.将==='朱雀';
  const hand=ids.filter(k=>k==='B'||k==='D');
  const result={...placement(site),性质:kinds,
    专条:quoted?'北海《神将释》431、郭本《六壬大全》1672：朱雀乘巳可取骂詈。日干分支另有条件，不移植争吵原因。':undefined,
    候选:quoted?'先核是否有斥责、难听的话；也可能是围绕文字或条款的口角。':'从言语、交涉或争论查起。',
    主导侧:null,另读:'上神也可能是该侧收到的话或所受的条件。若只在传达他人要求，撤回主动施压。',
    区分:'谁的话使另一方不得不回应？是单向斥责、相互争执，还是转述？不由发用断谁先开口或先提出。'};
  if(hand.length!==1){result.止于='未落唯一一侧的直接上神；阴神、传位或将名不能单独指定说话者。';return result;}
  const [from,to,base,peer]=hand[0]==='B'?['B','D','A','C']:['D','B','C','A'];
  const targets=[peer,to].map(id=>({位:id,...marks(s.value,n[id].value)}));
  result.作用=targets;
  const people=[base,peer,from,to,...ids].map(k=>job.roles?.[k]).filter(Boolean);
  if(people.some(r=>r.kind!=='人'&&r.kind&&r.kind!=='未知')){result.止于='取位含非人对象，先辨规范、文本或条件的限制，不指定个人言语施受。';return result;}
  // 若两侧同字或刑向不唯一，不从有口舌跳到某一方主导。
  if(job.roles?.[base]?.name&&job.roles[base].name===job.roles?.[peer]?.name){result.止于='两本位同名，先核是否同一人，不推出两方主导关系。';return result;}
  result.同源提醒=targets[0].支对===targets[1].支对?'对侧本位与上神同支，刑向只计一次。':undefined;
  const outward=targets.some(t=>t.刑向.includes(s.value+'刑'+t.支对[1]));
  const inward=targets.some(t=>t.刑向.includes(t.支对[1]+'刑'+s.value));
  const force=targets[0].五行===s.value+'克'+n[peer].value;
  const reverse=targets.some(t=>t.五行===n[t.位].value+'克'+s.value);
  if(!outward||inward||reverse||s.旬空||s.坐空||s.将对支==='被克'){
    result.止于='刑向不足、另有反制或该位效力待核。可查谁承压，不由有争论指定单方主导。';return result;
  }
  // 单向制到对侧要求，不等于制到了本人；同一干支寄宫需另核日干本行。
  const person=targets[0];
  if(!person.刑向.includes(s.value+'刑'+person.支对[1])){
    result.止于='所刑在对侧上神而非本位，先查争执针对的是不是一项要求，不升级为对本人施压。';return result;
  }
  const a=job.roles?.[base],b=job.roles?.[peer];
  const names=a?.kind==='人'&&b?.kind==='人'&&a.name!==b.name?[a.name,b.name]:null;
  const genders=marriage&&!people.length&&!/同性|两位男|两位女|两名男|两名女|女女|男男/.test(job.question+(job.background??''));
  const [left,right]=names??(genders?(base==='A'?['男方','女方']:['女方','男方']):[base+'侧',peer+'侧']);
  result.前提=names?'依调用者的人物假设，仍须核位。':genders?'仅在传统干男支女、上神取本人表达的假设下。':'干支仅是位置，须有双方身份及表达归属的依据。';
  result.主导侧=force?base:null;
  result.方向候选=`${left}的表达可能使${right}承压，${force?'优先核前者是否主导争执':'只有刑向，尚缺同向五行克的支持'}。`;

  return result;
}
// 用现有合寻找会动到它的另一支；不拿全盘任选的空字当结局。
function documents(g,sites,domain){
  const n=g.nodes;
  const checks=[['A','C'],['B','D'],['初','中']].filter(([i,j])=>n[i]&&n[j]&&edge(n[i].value,n[j].value).并见.includes('六合'));
  const rows=[];
  for(const site of sites){
    const {node:s,ids}=site,doc=meaning(s,v=>v.kind==='凭证'&&!v.ask);
    if(!doc.length)continue;
    const bridgeMap=new Map();
    checks.forEach(([i,j])=>{
      const [x,y]=edge(n[i].value,n[j].value).论支;
      if([x,y].includes(s.value))return;
      const hit=[x,y].find(v=>edge(s.value,v).并见.includes('六冲'));
      if(!hit)return;
      const other=hit===x?y:x;
      const row=bridgeMap.get(hit)??{位置:[],被冲:hit,牵连:other,结构:`${x}${y}合，${s.value}冲${hit}、害${other}`};
      row.位置.push(i+j);bridgeMap.set(hit,row);
    });
    const end=ids.includes('末'),start=ids.includes('初');
    const bridges=[...bridgeMap.values()];
    const real=bridges.some(t=>t.位置.includes('AC')||t.位置.includes('BD'));
    const roleConflict=ids.some(id=>['人','组织','宅','地点'].includes(domain.roles?.[id]?.kind));
    const specific=end&&!start&&real&&domain.change&&!roleConflict;
    const item={...placement(site),性质:doc,
      语境旁证:s.将==='青龙'?'《六壬金针》2670–2671 曾在申辩语境取龙为文书；非青龙固定本义，不另加票。':undefined,
      角色:start&&end?'发端与归计同支，先辨同一事物复现':start?'发端：表达意向、提交或拟议':end?'归计：辨办结与结果记录':ids.includes('中')?'移易：经手、转交或核验':'一方所持、所见的文本',
      触及既合:bridges,可试取:roleConflict?'位置已有其他角色，先比较身份，不能直接兼作证件':specific?domain.proof:'文字、记录或凭据，具体用途待核',
      区分:specific?'若只是提出、申请、沟通或移动，不能当作关系已变更的证明。须另证所冲之合就是主问关系。':'区分提议、申请、答复、办结凭证。不能因同属文书而彼此替代。',
      效力:s.旬空||s.坐空?'先定哪一环由它承担，空才约束那一环；不以空反选对象或直接断结果。':'没有空陷也不证明已经签发、收到或生效。'};
    rows.push(item);
  }
  return rows;
}
// 通用逆查：给一个实际动作和目标位置，从单义索引回查可能承担动作的支将。
// 既不强迫图中关系方向沿传次，也不接受凭据名或人物姓名作答案。
const traits={表达:['口头说法','说话','争执'],凭证:['书面凭据','书面记录'],传递:['传递','消息'],经办:['办理手续','经办人','中介'],授权:['授权','掌权者'],给付:['款项','财物','待遇','交易'],移动:['出入','通行','行程','运输','车辆']};
// An explicitly requested function may surface a secondary sense. Unlike the
// general document checks it cannot promote a private deed into a final certificate.
Object.assign(traits,{
  推荐:['推荐'],召请:['召集','召见'],统筹:['组织','团体','统筹'],评审:['评阅','把关'],
  记录:['登记','记录者','书面记录'],签印:['签印','印章','职分凭证'],约定:['契约','合同文本','私约','口头约定'],
  任用:['任职','晋升','升任'],转述:['转达','中介','往来信息'],执行:['执行','行动','辅助办事者'],
  受阻:['受限制','受约束','迟滞','迁延','牵连'],储存:['容纳','盛装','收纳','储藏','仓库','库房','收藏'],供能:['供能','供热','动力设备','补给'],遮盖:['遮盖','篷罩','隐蔽'],索取:['索取'],联接:['粘合','联接','牵连'],
  围护:['围护','围墙','墙体'],照明:['照明','通光','灯具'],供水:['供水','取水处','井泉'],排水:['导水','排水','水道'],
  耕作:['田地','耕作','耕地','园地','田产'],联系:['联接','转达','中介','往来信息'],
  迁居:['迁移','居所','房屋','居室'],异常:['异常','意外','受损'],损耗:['受损','耗费','遗失','弃置'],婚议:['议婚','缔结婚约','婚议','婚事','婚礼']
});
for(const [op,items] of Object.entries(traits))for(const t of items){
  if(!Object.values(source).flat().some(v=>v.trait===t))throw Error(`${op}缺少性质：${t}`);
}
export const functions=Object.keys(traits);
function reverseLookup(seek,g,sites){
  if(!seek)return undefined;
  const target=g.nodes[seek.to],readings=[];
  for(const site of sites){
    const {node:s,ids}=site;
    const traitsHere=meaning(s,v=>traits[seek.action].includes(v.trait));
    if(!traitsHere.length)continue;
    const repeat=ids.includes(seek.to)||s.value===target.value;
    const effects=repeat?null:marks(s.value,target.value);
    const side=ids.includes('B')?'干上':ids.includes('D')?'支上':ids.includes('E')?'干阴':ids.includes('F')?'支阴':'只在传位';
    const step=['初','中','末'].filter(k=>ids.includes(k));
    readings.push({...placement(site),性质:traitsHere,侧:side,传位:step,对目标:effects,
      待辨:repeat?'同字或本位复现，只说明角色可能重合，不能编造另一人或一次交付。':
        `这个位置能否承担「${seek.action}」？若只负责前一步，不能替代目标环节。须另核方向与题面。`});
  }
  return {查找:seek.action,所向:seek.to,目标字:target.value,候选:readings,边界:'查找词不是已知事实。只比性质、位置及关系，不凭命中指定现实身份。'};
}
// Third-site tests: identify three different anchored functions before reading edges.
// Role order is an analytical question, not chronological order or proof of causation.
export const threeSiteTests=[
 ['文本、经手与权限','凭证','经办','授权','谁拿到什么文本、代谁处理、谁能批准？仅转交文件不能算已经批准。'],
 ['初评、转交与决定','评审','经办','授权','评分、转交与决定是否由不同环节承担？初评不是最终录取。'],
 ['提名、审查与任用','推荐','评审','任用','推荐是否进入审查，考察意见是否改变任用？提名不等于任命。'],
 ['约定、表态与实行','约定','表达','执行','有约定又有口头表态，哪件实际行动证明履行？'],
 ['款、传递与凭据','给付','传递','凭证','是申请用的材料、出账记录还是收方凭据？款项和通知可以不在同一阶段。'],
 ['签印、授权与凭据','签印','授权','凭证','核谁有权、谁用印、文本是否已经生效。盖章处不等于批准人。'],
 ['约定、转达与给付','约定','转述','给付','谁作约、谁转述、谁真正付出？若只是转述，撤回已支付。'],
 ['保管、移动与损耗','储存','移动','损耗','核最后保管处、是否转手、何处才发现短少；遗失不是被盗。'],
 ['水源、排水与阻碍','供水','排水','受阻','先查水源、流经位置和受阻处是不是同一水路。'],
 ['供能、启动与异常','供能','执行','异常','不能启动、供给不足和设备受损能否区分？不凭此直接定位故障。'],
 ['传话、牵线与婚议','表达','经办','婚议','双方本人表态与中间人意见是否一致？不据此断登记或分离。']
];
// A term that names a transaction, role or message is not itself a transfer.
const payment=/资金|款项|付款|付钱|费用|货款|打款|转账|汇款|汇出|到账|回款|收款|结算|转款|支付|账款|金额|薪资|报酬|工资/;
const device=/设备|机器|电机|灯具|电器|电源|电脑|主机|电池|发动机/;
function cueContext(job,cue){
  const origin=job.question.includes(cue)?'原问':'背景';
  const text=origin==='原问'?job.question:job.background;
  const i=text.indexOf(cue),start=text.slice(0,i).split(/[；。，！？]/).at(-1).slice(-10);
  return {来源:origin,近文:start+cue,提示:/没有|没能|未能|并非|尚未|未曾|不曾|并不|没|未|不是/.test(start)?'含否定，不能当作已发生':/听说|据说|转述|称|说过/.test(start)?'含转述，先查来源':'仅提及'};
}
function compareLinks(rows){
  const [a,b,c]=rows.map(t=>t.site.node);
  return [[a,b],[b,c],[a,c]].map(([x,y])=>{
      const r=marks(x.value,y.value);
      const repeated=(x.旬空&&y.坐空&&x.value===y.临)||(y.旬空&&x.坐空&&y.value===x.临);
      const [left,right]=[x,y].map(n=>rows.find(t=>t.site.node===n).op);
      const direction=edge(x.value,y.value).五行;
      const check={生:`${left}提供什么条件给${right}？对方能接到吗？`,被生:`${right}反过来支持${left}，是否先需后者提供条件？`,
        克:`${left}限制的是${right}本身还是其办理条件？`,被克:`${right}是否反过来制约${left}？`,比和:`${left}、${right}是否同一环节的两种描述？`}[direction];
      return {...r,两端:[left,right],作用复查:check,...(repeated?{复查:'旬空、坐空同源，不叠加。'}:{})};
    });
}
function pivot(links,alternative){
  return compareLinks(alternative).flatMap((newLink,i)=>{
    const prev=links[i];
    if(prev.支对===newLink.支对)return [];
    const labels=t=>[...t.并见,...t.刑向];
    const before=labels(prev),after=labels(newLink);
    return [{两端:prev.两端,原支对:prev.支对,改取支对:newLink.支对,
      原作用:prev.五行,改取作用:newLink.五行,改取复查:newLink.作用复查,
      保留:before.filter(t=>after.includes(t)),撤回:before.filter(t=>!after.includes(t)),
      新见:after.filter(t=>!before.includes(t)),...(newLink.复查?{同源提醒:newLink.复查}:{})}];
  });
}
function chainChecks(job,sites){
  if(sites.length<3)return [];
  const text=job.question+'；'+(job.background??'');
  const slotsByAction=new Map();
  for(const site of sites){
    const {node:n}=site;
    for(const sym of [n.value,n.将])for(const v of source[sym]??[]){
      const cues=v.hints.filter(w=>w.length>1&&text.includes(w)&&(w!=='负责'||/负责(?!人)/.test(text)))
        .sort((a,b)=>Number(job.question.includes(b))-Number(job.question.includes(a))||b.length-a.length);
      if(!cues.length)continue;
      for(const op of functions){
        if(!traits[op].includes(v.trait))continue;
        if(op==='给付'&&!payment.test(text))continue;
        if(op==='移动'&&v.trait==='车辆')continue; // a vehicle alone is not a movement
        if(op==='执行'&&v.trait==='辅助办事者')continue;
        if(!slotsByAction.has(op))slotsByAction.set(op,[]);
        for(const cue of cues){
          if(op==='给付'&&!payment.test(cue))continue;
          if(op==='经办'&&cue==='负责')continue;
          if(op==='授权'&&['签字','盖章','用印','公章'].includes(cue))continue;
          if(op==='传递'&&['信息','消息','通知'].includes(cue))continue;
          slotsByAction.get(op).push({site,op,sym,v,cue});
        }
      }
    }
  }
  const results=[];
  for(const [title,one,two,three,ask] of threeSiteTests){
    if(three==='异常'&&!device.test(text))continue;
    if(three==='婚议'&&!/媒|牵线|介绍|中间人/.test(text))continue;
    const groups=[one,two,three].map(op=>slotsByAction.get(op));
    if(groups.some(g=>!g))continue;
    let best=null;
    const choices=new Map();
    for(const a of groups[0])for(const b of groups[1])for(const c of groups[2]){
      const rows=[a,b,c],key=rows.map(t=>t.site.node.value).join('');
      if(new Set(key).size!==3)continue;
      if(!rows.some(t=>job.question.includes(t.cue)))continue;
      if(rows.some(t=>rows.some(u=>t!==u&&u.cue.includes(t.cue))))continue;
      const score=rows.filter(t=>job.question.includes(t.cue)).length;
      if(!choices.has(key)||choices.get(key).score<score)choices.set(key,{rows,score});
      if(!best||best.score<score)best={rows,score,key};
    }
    if(!best)continue;
    const rows=best.rows,links=compareLinks(rows);
    const alt=[...choices].filter(([key])=>key!==best.key).sort((a,b)=>b[1].score-a[1].score)[0]?.[1];
    const other=alt?.rows.map(({site,op,cue,v})=>({...placement(site),职责:op,词:cue,义:v.trait,据:v.refs,词境:cueContext(job,cue),...(v.stop?{限制:v.stop}:{})}));
    results.push({题眼:title,取位:rows.map(({site,op,sym,v,cue})=>({...placement(site),试取:op,据字:sym,义:v.trait,据:v.refs,题面词:cue,词境:cueContext(job,cue),...(v.stop?{限制:v.stop}:{})})),
      作用:links,同题可选位置组合:choices.size,...(other?{另一路待排:other,换位差异:pivot(links,alt.rows)}:{}),区分:ask,
      边界:'研究设问，顺序不是传次。题面词可能是否定或转述，须核角色。至多展示两种取位，位置不等于人数，多种绑定不叠票。'});
    if(results.length===2)break;
  }
  return results;
}
export function classify(job,g){
  const seek=job.seek;
  if(seek!==undefined&&(!seek||typeof seek!=='object'||Array.isArray(seek)||Object.keys(seek).some(k=>!['action','to'].includes(k))||!functions.includes(seek.action)||typeof seek.to!=='string'||!Object.hasOwn(g.nodes,seek.to)))throw Error('seek 须给受支持的 action 和本盘位置 to');
  if(job.association==='关闭')return {状态:'关闭'};
  const sites=locate(g,job.focus??[]);
  if(!sites.length)return {状态:'暂缓',止于:'简盘无将或焦点不在已核课传，不补造支将。'};
  const q=job.question,topic=job.topic??'待定';
  const marriage=/离婚|離婚|夫妻|夫妇|婚姻/.test(q)&&['人际','争议','待定'].includes(topic);
  const conflict=/不问|不是问|没有争|并未争|没吵|没骂|没有骂|只是转述|只是转达|并非|并无|转述|谣言|传闻|听说|听人说|工资|收入|财力|财产|分割|遗失|丢失|补办|复印|真伪|真假|不是离婚|不离婚|不想离|没有吵|未曾吵|没有发生口角/.test(q+" "+(job.background??""));
  const people=!/^(如何|怎样|怎么看|未知)[？?。！]*$/.test(q.trim())&&(marriage||['人际','争议'].includes(topic))&&!conflict;
  const divorce=marriage&&/离婚|離婚/.test(q);
  const cancel=['交易','办理','文书','争议','人际'].includes(topic)&&/解约|解除合同|解除协议|退租|终止合同/.test(q);
  const exit=['人际','办理','争议','文书'].includes(topic)&&/辞职|离职|解除劳动关系/.test(q);
  const change=!conflict&&(divorce||cancel||exit)&&job.purpose!=='维持'&&!/不考虑|不涉及|不打算|没有要|怎么劝|谁先|为什么|原因|不同意解约|不解除|不解约/.test(q);
  const docScope=divorce||cancel||exit||['办理','考试','文书','交易','争议'].includes(topic);
  const words=people?sites.map(s=>speech(job,g.nodes,s,marriage)).filter(Boolean):[];
  const docs=docScope?documents(g,sites,{change,roles:job.roles,proof:divorce?'婚姻已解除的凭据（如离婚证）':exit?'离职已经办结的凭据（如离职证明）':'合约已经解除的凭据（如解约确认书）'}):[];
  const 依用找象=reverseLookup(seek,g,sites);
  const 三位联读=chainChecks(job,sites),同象异取=compareOrigins(job,sites);
  if(!同象异取.length&&!三位联读.length&&!words.length&&!docs.length&&!依用找象?.候选.length)return {状态:'暂缓',依用找象,止于:'当前范围未找到贴题位置。'};
  return {状态:'待核假设',问域:topic,依用找象,三位联读,同象异取,言语施受:words,文书分工:docs,
    边界:'这是另一路本象与关系反查，非补词命中或古书整断。话题词只定查什么，不证明事实；不靠位置数、吉凶标签或冲合次数投票。'};
}
