// 《会纂指南》分类占。只核可复现的局部条件，原句和异读随编号展开。
import {readFileSync} from 'node:fs';
import {ZHI,GAN,element,kin,fiveRelation,growth,xunFacts} from '../../../tools/liuren-deterministic.mjs';
import {edge} from './关系作用.mjs';
import {weatherStars} from './会纂天时.mjs';
import {extra,matchExtra,reminders} from './会纂财讼.mjs';
import {rest,matchRest,bounds} from './会纂余章.mjs';
export const book=JSON.parse(readFileSync(new URL('会纂六章.json',import.meta.url),'utf8'));
for(const name of ['分题','行文','条目','书目']){
 for(const part of [extra,rest])for(const [key,value] of Object.entries(part[name])){
  if(Object.hasOwn(book[name],key)&&book[name][key]!==value)throw Error('会纂目录重号 '+key);
  book[name][key]=value;
 }
}
const cards=book.条目, chapters=Object.keys(book.分题);
const idsFor=ch=>Object.keys(cards).filter(id=>book.行文[cards[id].行].章===ch);
const uniq=xs=>[...new Set(xs)],list=xs=>xs.filter(Boolean).join('、');
const pos=b=>ZHI.indexOf(b),step=(b,n)=>ZHI[(pos(b)+n+24)%12],delta=(a,b)=>(pos(b)-pos(a)+12)%12;
const turn=(a,b)=>{const n=delta(a,b);return n===0?'同位':n===6?'对冲':n<6?'顺'+n:'逆'+(12-n)};
const rel=fiveRelation,over=(a,b)=>rel(a,b)==='克',feed=(a,b)=>rel(a,b)==='生';
const clash=(a,b)=>over(a,b)||over(b,a);
const relation=(a,b)=>{
 const e=edge(a,b);
 return [a+e.五行+b,...e.并见.filter(t=>t!=='刑'),...uniq(e.刑向),...e.三合取二].join('·');
};
const has=(a,b,s)=>edge(a,b).并见.includes(s),pair=(a,b)=>has(a,b,'六合');
const ally=(a,b)=>pair(a,b)||!!edge(a,b).三合取二.length;
const group=xs=>new Set(xs).size===3&&['寅午戌','巳酉丑','申子辰','亥卯未'].some(row=>[...xs].every(x=>row.includes(x)));
const mate=b=>ZHI.find(x=>pair(b,x)),season='辰未戌丑',mid='子卯午酉';
const phase=b=>'仲季孟'[pos(b)%3],yang=b=>pos(b)%2===0;
const qi=v=>typeof v==='string'?v:v?'余气'+v.余气+'/土用'+v.土用:'月气缺';
const stage=(b,t)=>ZHI.find(x=>growth(b,x)===t);
const notices={...bounds,...reminders,
 婚姻:'先核关系阶段和双方身份。财官、干支、年命可共用同一处。刑合、破合并看，不凭单格断婚变或私德。',
 贼盗:'先分遗失和已知盗事。物类与财另核，追人方向不作物藏处。不得据此指认真人。',
 选举:'科举借读须先区分掌握、作答、评阅、过线、名次与最终录取。学会与否不能由榜象代答。',
 出行:'先定问的是动身、去留、路段还是水陆。不同读法中的干支分工不能拼接。安全与路况依现实信息。',
 行人:'标明哪个人是行人。音信、动身、归向、到达各自核实。现实失联应及时寻求实际帮助。',
 疾病:'仅作传统文献和盘位对照。不得据此作诊断、预后、生死、选医、用药或治疗判断。'
};
function topicsOf(ch,topic){
 if(topic===undefined)return [];
 const allowed=book.分题[ch],xs=Array.isArray(topic)?topic:[topic];
 if(!xs.length||xs.length>allowed.length||xs.some(t=>!allowed.includes(t)))throw Error(ch+'分题可选 '+allowed.join('、'));
 return uniq(xs);
}

export function matchSix(g,plate,ch,direction){
 if(!chapters.includes(ch))throw Error('分占需明确章名');
 if(direction!==undefined&&(ch!=='出行'||!ZHI.includes(direction)))throw Error('direction 仅出行可用，须为已知去方地支');
 const {day,upper:h,tr:t,nodes}=g,[a,c]=day,[b,e,d,f]=h,H=nodes.A.寄,[i,m,l]=t??'';
 const full=!!plate,rigid=GAN.indexOf(a)%2===0,info=g.起课资料,month=g.月气?.月建,year=g.岁煞定位?.岁支;
 const hour=info?.占时,sun=info?.月将,road=info?.贵法?.direction,forward=road==='顺行';
 const {xungan:stem,xun,void_branches:voids}=xunFacts(day),first=xun[1],last=step(first,9),ding=step(first,3);
 const seats={},roles={},known=uniq(h+(t??'')),all={};
 for(const [idx,x] of [...h+(t??'')].entries())(roles[x]??=[]).push(['干上','干阴','支上','支阴','初','中','末'][idx]);
 for(const n of Object.values(nodes))if(n.layer==='天盘'&&n.临)seats[n.value]={支:n.value,临:n.临,旬空:n.旬空,坐空:n.坐空};
 const sky=plate??seats,rows=Object.values(sky),under=x=>sky[x]?.临,on=x=>rows.find(v=>v.临===x)?.支;
 const gen=x=>sky[x]?.将,by=key=>rows.find(v=>v.将===key)?.支,star=key=>rows.find(v=>v.煞?.includes(key))?.支;
 const at=(x,y)=>under(x)===y,both=(x,y)=>at(x,y)||at(y,x),outside=t?'课传外':'四上外，三传缺';
 const loc=x=>roles[x]?.join('/')??outside,empty=x=>voids.includes(x),fallen=x=>sky[x]?.坐空;
 const hollow=x=>empty(x)||fallen(x),flags=x=>[empty(x)&&'旬空',fallen(x)&&'坐空'].filter(Boolean).join('/')||'实';
 const spot=x=>x?(gen(x)??'')+x+(under(x)?'临'+under(x):'落宫缺')+'('+loc(x)+'，'+(under(x)?flags(x):empty(x)?'旬空':'坐空未核')+')':'缺位';
 const k=x=>kin(a,x),picks=(xs,fn)=>uniq(xs).filter(fn),placed=(xs,fn)=>list(picks(xs,fn).map(spot));
 const view=xs=>list(uniq(xs).map(x=>k(x)+spot(x))),inSet=x=>known.includes(x);
 const life=Object.entries(nodes).filter(([key])=>/^[命年]\d+$/.test(key)).map(([id,n])=>({id,num:id.slice(1),x:n.value,u:nodes[id+'上'].value}));
 const years=life.filter(r=>r.id[0]==='年'),lap=uniq([b,d,...life.map(r=>r.u)]);
 const people=life.map(r=>r.id+r.x+'上'+r.u),where=x=>list([b===x&&'干上',...life.filter(r=>r.u===x).map(r=>r.id+'上')]);
 const entry=xs=>list(xs.map(x=>x+'在'+loc(x)));
 const allLife=life.length>0&&life.every(r=>life.some(o=>r.num===o.num&&r.id!==o.id))&&!g.年命待核.length;
 const horse='寅亥申巳'[pos(c)%4],heaven=star('天马'),de=star('日德'),salary=star('日禄');
 const noble=by('贵人'),curtain=g.帘幕定位,black=by('玄武'),dragon=by('青龙'),queen=by('天后'),bird=by('朱雀'),tiger=by('白虎'),cloth=by('太常');
 const mi=month?(pos(month)+10)%12:null,si=month?Math.floor(mi/3):null,du='丑子寅巳申'[GAN.indexOf(a)%5];
 // 与本室看盘一致，五行顺行、水土同宫（北 6935 戊墓辰）。
 const ref=({木:'寅',火:'巳',土:'辰',水:'亥',金:'申'})[element(a)],state=x=>growth(ref,x);
 const birth=stage(ref,'长生'),grave=stage(ref,'墓'),fv=weatherStars(day,month);
 const checkState=x=>[spot(x),state(x),relation(x,a)].join('·');
 const cycle=t&&[...t].every(x=>h.includes(x)),round=b===first&&d===last||d===first&&b===last;
 const rev=t&&[i,m].every((x,j)=>delta(x,t[j+1])>6),advance=t&&[i,m].every((x,j)=>delta(x,t[j+1])%6!==0&&delta(x,t[j+1])<6);
 const strides=n=>t&&delta(i,m)===n&&delta(m,l)===n;
 const echo=t&&group(t)&&(pair(m,b)||pair(m,d)),still=b===H,back=b===step(H,6);
 const wheels=()=>[cycle&&'循环 '+t+'皆在四上',round&&'周遍 两上'+b+d+'分占旬首尾'];
 const barriers=xs=>list([...xs].filter(x=>mid.includes(under(x))).map(x=>spot(x)+({子:'天关',卯:'天隔',午:'地关',酉:'地隔'})[under(x)]));
 const tri=t?['初','中','末'].map((name,j)=>name+spot(t[j])):[];
 const put=(n,状态,盘据,细查)=>{all['C'+n]={状态,盘据,细查}};
 const need=(n,note='缺十二宫或乘将',detail)=>put(n,'缺据',note,detail);
 const read=(n,s,r)=>put(n,'查法',s,r);
 const test=(n,parts,detail,side,missing)=>{
  const match=list(parts);
  if(match)put(n,'合形',list([match,missing]),detail);
  else if(side)put(n,'旁参',list([side,missing]),detail);
  else if(missing)need(n,missing,detail);
  else put(n,'未合','未见本条所列子式',detail);
 };
 const noTr='缺三传',noLife='命年未全，仅核已给位置';
 const check=(n,ok,fn,msg)=>ok?fn():need(n,msg);
 const roleDetail={四上:h,三传:t,命年:people};
 if(ch==='婚姻'){
  const mates=known.filter(x=>['妻财','官鬼'].includes(k(x))),money=mates.filter(x=>k(x)==='妻财');
  const mateView=view(mates)||'所给课传未见财官';
  for(const n of [70,72])test(n,mates.filter(empty).map(x=>k(x)+spot(x)+'旬空'),mateView,
   placed(mates,fallen)||null,!t?noTr:null);
  const pairInfo='干上对支上 '+relation(b,d);
  const trouble=clash(b,d)||has(b,d,'刑');
  test(71,[trouble&&pairInfo,echo&&ally(b,d)&&'传合局，中神合两上一端，两上相合'],{两上:pairInfo,各临:[relation(b,a),relation(d,c)],交看:[relation(b,c),relation(d,a)],三传:t,合局:!!(t&&group(t)),中神合一端:!!echo},pairInfo,t?null:noTr);
  const add=[];
  for(const r of life)for(const s of life)if(r.num!==s.num&&r.x===s.u)add.push(r.id+r.x+'加'+s.id+s.x+' '+relation(r.x,s.x)+' '+flags(r.x));
  test('71a',add,people,null,!allLife||life.length<4?'两人命年未全':null);
  if(t){
   test(73,[empty(i)&&!empty(m)&&empty(l)&&'初末旬空，中实于旬'],tri);
   const z=mate(l);
   test('73a',[feed(i,m)&&feed(m,l)&&feed(l,a)&&i+'生'+m+'生'+l+'生'+a],{生向:[relation(i,m),relation(m,l),relation(l,a)],末合:spot(z)},'末'+l+'六合'+z+'，有成事依据再候期');
   test(80,[k(i)==='妻财'&&!hollow(i)&&empty(m)&&empty(l)&&'初财实中末旬空',k(i)==='妻财'&&empty(i)&&[m,l].some(x=>k(x)==='妻财'&&!hollow(x))&&'初财旬空，后复见实财'],tri);
  }else for(const n of [73,'73a',80])need(n,noTr);
  check(74,full,()=>test(74,[k(cloth)==='妻财'&&'财乘太常 '+spot(cloth),at(cloth,birth)&&'太常临日长生 '+spot(cloth),
   element(a)==='水'&&inSet(ding)&&'水日见丁 '+spot(ding),at('戌','亥')&&'戌加亥',both('子','丑')&&'子丑'.includes(cloth)&&'牛女相加 '+spot(cloth)],{太常:spot(cloth),日长生:birth,旬丁:spot(ding)}));
  const seen=uniq([...known,...life.map(r=>r.u)]),parents=seen.filter(x=>k(x)==='父母');
  test(75,[t&&[...t].every(x=>k(x)==='妻财')&&[b,d].some(x=>k(x)==='官鬼'&&feed(i,x))&&'三传皆财生两上之鬼',
   money.length&&parents.length&&'财'+money.join('')+'克父母'+parents.join(''),
   ...money.filter(x=>!empty(x)&&over(stem[x],a)).map(x=>'财'+x+'遁'+stem[x]+'克'+a)],{课传与命上:view(seen),年命:people},null,t?null:noTr);
  const after=xs=>[queen,by('六合')].every(x=>xs.includes(x));
  check(76,full,()=>test(76,[after([b,d])&&'两上见后合',after(t)&&'三传见后合',over(dragon,c)&&'青龙'+dragon+'克支'+c,over(queen,a)&&'天后'+queen+'克干'+a],{龙:spot(dragon),后:spot(queen),引从:'另核'}));
  const family=seen.filter(x=>['父母','子孙'].includes(k(x)));
  const rels=family.map(x=>[spot(x),seen.filter(y=>y!==x&&(over(y,x)||has(y,x,'刑'))).map(y=>relation(y,x))]);
  if(full)read(77,'后乘'+queen+'取阴'+on(queen)+'，龙乘'+dragon+'取阴'+on(dragon),{亲属:rels,阴神:[spot(on(queen)),spot(on(dragon))]});
  else need(77,'龙后乘将缺，亲属只核已见',rels);
  const A=over(b,c)&&over(d,a),B=over(a,d)&&over(c,b);
  test(78,[A&&'干上'+b+'克支'+c+'，支上'+d+'克干'+a+'（夹注解离，北芜淫）',B&&'干'+a+'克支上'+d+'，支'+c+'克干上'+b+'（北解离）'],
   {甲式:[relation(b,c),relation(d,a)],乙式:[relation(a,d),relation(c,b)]});
  const bodies=g.看盘索引?.课体??[],bad=/(戊|壬)[子午]|[乙己辛][卯酉]/.test(day);
  const lowers=[a,b,c,d],war=lowers.map((x,j)=>clash(x,h[j])?relation(x,h[j]):null).filter(Boolean);
  check('78a',full,()=>test('78a',[bodies.some(x=>x.includes('昴星'))&&'核定昴星',bodies.some(x=>x.includes('九丑'))&&war.length&&'九丑有克'],{课体:bodies,日:day,时:hour,四课克:war},bad&&'仅九丑日，另核全格'));
  const pairs=[H,b,c,d].map((x,j)=>h[j]+x),record=new Set(),missing=[];
  for(const j of rigid?[0,1,2,3]:[2,3,0,1]){if(record.has(pairs[j]))missing.push('一二三四'[j]+'课'+(j%2?'阴':'阳')+'不备');record.add(pairs[j])}
  const alone=full?[star('季孤辰'),star('季寡宿')].filter(inSet):[];
  test(79,[missing.length&&(rigid?'刚日先干 ':'柔日先支 ')+list(missing),alone.length===2&&'孤寡并见'+alone.join('')],{课对:pairs,孤寡:alone},null,full?null:'季煞缺');
 }
 if(ch==='贼盗'){
  const cash=known.filter(x=>k(x)==='妻财'),ghosts=known.filter(x=>k(x)==='官鬼'),kids=known.filter(x=>k(x)==='子孙');
  read(240,'财位 '+(placed(cash,()=>true)||'已见处无财')+'，专类另核',{财:view(cash),官鬼:view(ghosts),子孙:kids.map(x=>spot(x)+qi(sky[x]?.支五气)),玄武:full?spot(black):'缺将'});
  check(245,t,()=>read(245,'本课 '+t+'，初末 '+relation(i,l),tri),noTr);
  const times=full?[year,month,a,hour].map((x,j)=>over(x,black)?'岁月日时'[j]+x+'克玄乘'+black:null):[];
  test(246,[...cash.filter(hollow).map(x=>'财'+spot(x)),at(last,first)&&'旬尾'+last+'加旬首'+first+'闭口'],
   {首尾:first+last,财:view(cash),克玄:full?list(times)||'未见':'缺将'},null,!full&&(!under(last)||!t)?'闭口或三传未核':null);
  if(!full)for(const n of [241,'241a',242,243,244,'245a',247,248,249,250,251,252,253,254])need(n);
  else{
   const x=black,y=on(x),z=on(y),path=x+y+z,here=under(x),away=under(here);
   const D={玄三传:path,逐位:[x,y,z].map(spot),贵路:road,本课:t};
   read(241,'玄乘'+x+'临'+here+'，来取'+here+'。天'+here+'临'+away+'，去取'+away,{来:here,去:away,玄阴:y});
   const rope='酉午卯子'[pos(month)%4],cord=step(rope,6);
   test('241a',[inSet(rope)&&'悬索'+spot(rope),inSet(cord)&&'长绳'+spot(cord),x===horse&&'玄乘日驿马'+x],{月建:month,悬索:rope,长绳:cord,玄:spot(x)});
   test(242,['酉戌亥子丑寅'.includes(here)&&'玄临夜地'+here,x==='午'&&'玄乘午',here==='申'&&'玄临申'],{玄:spot(x),同位:list([x===ding&&'丁',x===horse&&'驿马',x===sun&&'月将'])});
   test(243,[first===x&&'旬首乘玄'+x,at('戌','亥')&&'戌加亥',inSet(x)&&ghosts.some(v=>over(v,x))&&'鬼'+ghosts.filter(v=>over(v,x)).join('')+'克玄乘'+x],{游都:spot(du),玄:spot(x),鬼:view(ghosts)});
   const rivals=ghosts.flatMap((r,j)=>ghosts.slice(j+1).filter(s=>has(r,s,'刑')||has(r,s,'六冲')).map(s=>relation(r,s)));
   test(244,[k(d)==='子孙'&&'支上日脱'+d,ghosts.includes(star('月生气'))&&'鬼乘月生气'+star('月生气'),kids.length&&'课传子孙'+kids.join(''),...rivals],{鬼:view(ghosts),子孙:view(kids)});
   const hiding=ZHI.filter(v=>feed(y,v)&&yang(y)!==yang(v));
   read('245a','限盗藏。玄阴'+y+'生异性支'+hiding.join('或'),{...D,藏物候支:hiding});
   const coverage={课传见玄:inSet(x),所给命年上见玄:where(x),命年:people,贵路:road,玄:spot(x),蛇:spot(by('腾蛇'))};
   if(!inSet(x)&&forward&&!where(x)&&!allLife)need(247,'贵顺，课传未见玄。命年未核全，不定自失',coverage);
   else test(247,[!inSet(x)&&forward&&!where(x)&&'贵顺，课传与已给命年上未见玄，可复核自失'],coverage,
    inSet(x)?'课传有玄，遗忘和盗失仍须另辨':where(x)?'玄在'+where(x):'贵逆，不合贵顺玄藏');
   test(248,[...wheels(),inSet(x)&&['官鬼','子孙'].includes(k(x))&&k(x)+'乘玄'+x,still&&'伏吟'+road+'取'+step(c,forward?1:-1),back&&'返吟取玄乘支之冲'+step(x,6)],D);
   read(249,'玄三传 '+path+'，'+road+'查玄'+(forward?'末'+z:'初'+x),{...D,神将:sky[x].神将战,乘与地:relation(x,here),地克乘:over(here,x),乘克玄:over(x,'子')});
   test(250,[y===year&&'玄阴见岁', ['勾陈','朱雀','白虎','青龙','六合','太阴'].includes(gen(y))&&'玄阴乘'+gen(y),y===ding&&'玄阴旬丁',[...path].some(v=>v===b||v===d)&&'玄传见两上之一'],D);
   test(251,[clash(x,y)&&'玄初中'+relation(x,y)+'，另查玄末'+z,...years.filter(r=>over(r.u,x)).map(r=>r.id+'上'+r.u+'克玄乘'+x)],D,null,years.length?null:'行年缺');
   test(252,[['白虎','勾陈','腾蛇','六合'].includes(gen(z))&&'玄末乘'+gen(z),over(y,x)&&'玄中'+y+'克玄初'+x,over(z,y)&&'玄末'+z+'克玄中'+y],D);
   put(253,'待考',road+'，玄初'+x+'、玄阴'+y+'，里数尺度未定',D);
   read(254,'仅大伙古法。亡神'+spot(step(first,1))+'，天目'+spot(season[si]),{旬:xun,月建:month});
  }
 }
 if(ch==='选举'){
  const miss=allLife?null:noLife;
  if(!full)for(const n of [174,'174a','175a',176,177,'177a'])need(n);
  else{
   const gang=['辰','戌'].filter(v=>where(v)&&[first,sun,year,month].includes(v));
   test(174,[curtain&&where(curtain)&&'幕贵'+curtain+'临'+where(curtain),...gang.map(x=>x+'兼'+list([x===first&&'旬首',x===sun&&'月将',x===year&&'岁',x===month&&'建'])+'临'+where(x))],
    {用贵:spot(noble),幕贵:spot(curtain),命年:people},null,curtain?miss:'幕贵未定');
   const dou=both('丑','未');
   test('174a',[dou&&'丑未'.includes(b)&&'丑未相加临干'+b,over(bird,year)&&'朱雀乘'+bird+'克岁'+year],
    {丑未:[spot('丑'),spot('未')],岁建:year+month,朱:spot(bird)},dou&&'丑未相加，未临干');
   test('175a',[gen(i)==='腾蛇'&&gen(l)==='青龙'&&'初蛇末龙，龙奋',gen(i)==='青龙'&&gen(l)==='腾蛇'&&'初龙末蛇，蛇封'],tri);
   const bookends=[i,l].includes(curtain)&&[i,l].includes(noble);
   const held=life.flatMap(r=>[[r.id,r.x],[r.id+'上',r.u]]).filter(([,v])=>[noble,curtain].every(x=>[step(v,-1),step(v,1)].includes(x)));
   test(176,held.map(([id,v])=>noble+curtain+'夹'+id+v+(bookends?'，初末二贵':'')),
    {二贵:[noble,curtain],初末占二贵:bookends,命年:people,月将:spot(sun),六阳:'取位待定'},
    inSet(sun)&&'月将'+sun+'入课传，未定六阳',curtain?miss:'幕贵未定');
   test(177,[at(de,'亥')&&'日德'+de+'加亥',at('戌','亥')&&'戌加亥',inSet(first)&&'旬首'+spot(first)],{德:spot(de),魁:spot('戌'),旬:xun});
   const trueBird=bird==='午',underDing=on('午')===ding;
   test('177a',[trueBird&&'真朱乘午'+(over(bird,year)?'，克岁':'')+(curtain&&over(bird,curtain)?'，克幕':'')],
    {朱:spot(bird),岁:year,幕:curtain,午遁:stem.午,午阴神:spot(on('午')),北疑读:underDing?'午阴见丁，仍待临榜条件':'午阴不见丁'},
    curtain&&over(bird,curtain)&&'非真朱，朱乘'+bird+'克幕'+curtain);
  }
  test(175,[where('酉')&&'酉临'+where('酉')+'，原赋与北对中否有异',both('辰','未')&&'辰未相加'],
   {酉:spot('酉'),酉对干:relation('酉',a),年命:people,辰未:[spot('辰'),spot('未')]},null,!full?'辰未所临未全或命年缺':miss);
  test('176a',[b===grave&&'干上'+b+'为日墓'],{干上:b,日墓:grave},'辰戌'.includes(b)&&'干上'+b+'非墓，回看魁罡');
  const low=[a,b,c,d],four=[year,month,c,hour],same=uniq(four).length!==4;
  test(178,[full&&four.every(x=>h.includes(x))&&'四建'+four.join('')+'皆在四上'+(same?'（有重字）':''),
   low.every((x,j)=>feed(x,h[j]))&&'四下生上，源消根断',low.every((x,j)=>feed(h[j],x))&&'四上生下，雨露润泽'],
   {逐课下对上:low.map((x,j)=>relation(x,h[j])),四建:full?four:'缺岁月时',四上:[...h].map(spot)},null,full?null:'四建未核');
 }
 if(ch==='出行'){
  const benefits=x=>list([['长生','帝旺'].includes(state(x))&&state(x),x===de&&'日德',pair(H,x)&&'合寄',k(x)==='妻财'&&'日财']);
  const travel=under(H);
  check(119,travel,()=>read(119,'游干'+a+'寄'+H+'临'+travel+'，'+state(travel)+'，干上另为'+b,
   {本行:relation(a,travel),寄宫支象:edge(H,travel).并见,德:de,相地:'待考'}),'缺游干落地');
  if(t){
   const hits=[m,l].map((x,j)=>{const vals=list([...edge(H,x).并见.filter(v=>['刑','六冲','六害'].includes(v)),
    clash(x,a)&&relation(x,a),hollow(x)&&flags(x),['墓','绝'].includes(state(x))&&state(x)]);
    return vals&&'中末'[j]+x+'见'+vals});
   test('119a',hits,[checkState(m),checkState(l)]);
   test(120,[!hollow(i)&&empty(m)&&empty(l)&&'初实，中末旬空',
    hollow(i)&&hollow(m)&&benefits(l)&&!hollow(l)&&'初中空陷，末'+l+'见'+benefits(l)],tri,
    hollow(i)&&hollow(m)&&'初中空陷，末'+l+flags(l)+'，再核末助');
   read(123,'用对干 '+relation(i,a)+'，用对支 '+relation(i,c),{陆:checkState(b),水:relation(d,c),发用:spot(i)});
   const soils=[...t].every(x=>season.includes(x));
   test(131,[soils&&[...t].some(x=>x===heaven||x===ding)&&'三传土，传见'+list([t.includes(ding)&&'旬丁',heaven&&t.includes(heaven)&&'天马']),
    t==='丑戌未'&&'丑戌未退',t==='辰未戌'&&'辰未戌进'],{三传:t,天马:heaven,旬丁:ding},null,full?null:'天马缺');
  }else for(const n of ['119a',120,123,131])need(n,noTr);
  test(121,[under(horse)&&hollow(horse)&&'日驿马'+spot(horse),month&&season.includes(month)&&inSet(month)&&'台土'+month,barriers('辰')],{马:spot(horse),罡:spot('辰'),月建:month},null,full?null:'月建或全盘缺');
  test(122,[(a==='辛'&&b==='亥'||a==='丁'&&b==='子')&&'北例 '+relation(b,a)+'，寄宫'+relation(H,b)],{干上:spot(b),进退:'须另取径复核'});
  const wells=Object.keys(sky).filter(x=>'卯酉辰'.includes(under(x)));
  const water=wells.filter(x=>'亥子丑'.includes(x)).map(x=>'北河覆井 '+spot(x));
  const hidden=wells.filter(x=>['壬','癸'].includes(stem[x])).map(x=>(stem[x]==='壬'?'书例':'类推旁参')+'遁'+stem[x]+'覆井 '+spot(x));
  test(124,[...water,...hidden.filter(s=>s.startsWith('书例')),both('卯','辰')&&'卯辰相加',year&&at('子',year)&&'子加岁支',season.includes(under('亥'))&&'亥加季'],
   {岁:year,干上:b,寄宫取河:water,遁干取河:hidden,天子覆井:wells.includes('子')},list([hidden.find(s=>s.startsWith('类推')),'卯辰'.includes(b)&&'卯辰之一加干']),full?null:'全盘及岁支缺');
  const overYear=life.filter(r=>over(b,r.u)).map(r=>r.id+'上'+r.u),overBase=life.filter(r=>over(b,r.x)).map(r=>r.id+r.x);
  const robbery=list([b===fv.日劫煞&&'日劫',b===fv.月劫煞&&'月劫']);
  check(125,full,()=>test(125,[b===black&&robbery&&overYear.length&&'干上玄兼'+robbery+'克'+list(overYear),
   b===tiger&&overBase.length&&'干上虎克'+list(overBase)],{干上:spot(b),劫煞:robbery,克命年:overBase,克命年上:overYear},
   b===tiger&&overYear.length&&'仅核虎克年命上',allLife?null:noLife));
  test(126,[...life.filter(r=>r.x===d&&ally(d,c)).map(r=>r.id+d+'加支'+c+' '+relation(d,c)),
   '酉戌亥子丑寅'.includes(under(horse))&&'马居夜 '+spot(horse)],{马:spot(horse),命年:people,加支:life.filter(r=>r.x===d).map(r=>r.id+growth(r.x,c))},null,!allLife?noLife:!under(horse)?'马落地缺':null);
  const wind=list([at('丑','酉')&&'丑加酉',at('未','寅')&&'未加寅']);
  if(!direction||!full)need(127,list([!direction&&'去方未定',!full&&'全盘缺',wind]),{丑未:wind});
  else{
   const u=on(direction),stop='卯午酉子'[si];
   read(127,'去'+direction+'方，方上'+spot(u)+'，'+state(u)+list([u===de&&'见德',direction===stop&&'灭没方',direction===fv.干飞符&&'飞符方']),
    {方上对干:relation(u,a),对年上:years.map(r=>r.id+'上 '+relation(u,r.u)),灭没:stop,飞符:fv.干飞符,风雨:wind});
  }
  read(128,'本地干上 '+k(b)+spot(b)+'，外乡支上 '+k(d)+spot(d),[checkState(b),checkState(d)]);
  test(129,[at('辰',birth)&&'辰临日长生'+birth,hour&&t&&over(hour,a)&&over(i,a)&&'占时'+hour+'与初'+i+'同克干'],{罡:spot('辰'),生:birth,占时:hour,初:i},null,full?null:'占时或全盘缺');
  if(full){
   const p=sky[i].支五气,q=sky[l].支五气,v='初'+i+qi(p)+'，末'+l+qi(q);
   if(typeof p==='string'&&typeof q==='string')test(130,[(['旺','相'].includes(p)&&!['旺','相'].includes(q)||['囚','死'].includes(p)&&q==='旺')&&v],{初:p,末:q},v);
   else need(130,'季月用气未决 '+v);
  }else need(130,'月气缺');
  const cg=stage(c,'墓');
  test(132,known.flatMap(x=>[k(x)==='妻财'&&x===grave&&'财兼日墓'+x,k(x)==='妻财'&&x===cg&&'财兼支墓'+x]),{日墓:grave,支墓:cg,死绝:placed(known,x=>['死','绝'].includes(state(x)))},null,t?null:noTr);
  const snakes=known.filter(x=>['白虎','腾蛇'].includes(gen(x)));
  test(133,[...snakes.flatMap(x=>[over(x,a)&&'作鬼 '+spot(x),!empty(x)&&over(stem[x],a)&&'遁鬼 '+spot(x)+'遁'+stem[x]]),
   ...uniq([b,i].filter(Boolean)).filter(x=>x===grave||hollow(x)).map(x=>'墓空 '+spot(x)),
   noble&&at(noble,'亥')&&'贵临亥',de&&at(de,'亥')&&'德加亥'],{虎蛇:snakes.map(spot),日墓:grave,禄:salary},null,full?null:'乘将或传缺');
 }
 if(ch==='行人'){
  const horseList=uniq([horse,heaven].filter(Boolean)),names=life.map(r=>r.id+r.x+'在'+loc(r.x));
  const whereYear=years.map(r=>r.id+'游'+spot(r.x)),covered=years.filter(r=>under(r.x));
  const missing=years.length===0?'缺行人行年':covered.length!==years.length?'所给行年落宫未全':null;
  const gates=life.filter(r=>under(r.x)).map(r=>r.id+r.x+'临'+under(r.x));
  const distal=xs=>xs.map(r=>r.id+r.x+'距支上'+d+' '+Math.min(delta(r.x,d),delta(d,r.x))+'位，'+loc(r.x));
  const timing=v=>spot(v)+(under(v)?'临'+phase(under(v)):'');
  test(136,[inSet(horse)&&'日驿马'+spot(horse),inSet(heaven)&&'天马'+spot(heaven),...life.filter(r=>inSet(r.x)).map(r=>r.id+spot(r.x))],
   {命年:names,马:entry(horseList)},null,list([!allLife&&noLife,!full&&'天马未核',!t&&noTr]));
  if(t){
   const near=x=>[1,11].includes(delta(l,x));
   test(137,[rev&&!forward&&road&&t.includes(tiger)&&'传逆贵逆，白虎入传',near(H)&&'末邻干寄',near(c)&&'末邻日支',b===c&&'支加干',d===H&&'干加支'],
    {初中:turn(i,m),中末:turn(m,l),贵路:road,虎:spot(tiger),末:l,干寄:H,支:c},null,full?null:'贵路和将缺');
   test(138,[b!==d&&i===d&&l===b&&'支上传干上',b!==d&&i===b&&l===d&&'干上传支上',over(b,d)&&'干上'+b+'克支上'+d,over(d,b)&&'支上'+d+'克干上'+b,d===H&&over(a,c)&&'干加支克支'],
    {两上:b+d,初末:i+l},b===d&&i===b&&l===d&&'两上同位，起讫不分');
   const moves=list([inSet(ding)&&'旬丁'+ding,inSet(horse)&&'驿马'+horse]);
   const disputes=[...t].filter(x=>has(H,x,'刑')||clash(x,a)).map(x=>relation(x,a));
   test(139,[still&&rigid&&moves&&'刚日伏吟见'+moves,still&&!rigid&&moves&&disputes.length&&'柔日伏吟见'+moves+'，传对干有刑克'],{动:moves,刑战:disputes},still&&moves&&'伏吟有动，刑战另辨');
   test(140,[hollow(i)&&'远端初'+spot(i),hollow(l)&&'近端末'+spot(l)],tri);
   test(141,[hollow(m)&&'中传'+spot(m),back&&'返吟'+(rigid?'刚日':'柔日'),[...mid].every(x=>under(x)&&growth(x,under(x))==='绝')&&'四仲临绝'],{三传:tri,四仲:[...mid].map(spot)},null,full?null:'四仲落地未全');
   const tomb=stage(i,rigid?'墓':'绝');
   const seasonTour=full?'丑子亥戌'[si]:null;
   const speed=list([under('辰')&&'罡'+timing('辰'),under(du)&&'游都'+timing(du),seasonTour&&'季游神'+timing(seasonTour)]);
   const due='初'+i+(rigid?'墓':'绝')+tomb+'，取其下'+(under(tomb)??'未见');
   if(under(tomb))read(150,list([speed,due]),{候支:under(tomb),墓绝支:tomb});
   else need(150,list([speed,due]));
   read(152,'用对支'+turn(c,i)+'，对支上'+turn(d,i)+'，游干临'+(under(H)??'未见'),{日支:c,支上:d,初:i,游干:spot(H)});
   test(155,[i===grave&&'用为日墓'+i,m===stage(i,'墓')&&'中为初墓'+m,strides(2)&&'进间',strides(10)&&'退间'],tri);
   test(156,[group([H,c,l])&&'末与干寄支成局'+l+H+c,...['辰','戌'].filter(x=>horseList.includes(on(x))).map(x=>x+'阴神见马'+on(x)),
    ['辰','戌'].some(inSet)&&horseList.some(inSet)&&'魁罡与马同入课传'],{干寄:H,支:c,末:l,马:entry(horseList)},H===c&&ally(H,l)&&'干寄与支重字，仅三合取二',full?null:'天马及全盘缺');
   test(161,[...wheels(),over(i,l)&&'初'+i+'克末'+l,over(l,i)&&'末'+l+'克初'+i],{...roleDetail,首尾:first+last});
   test(162,[echo&&'传合局，中神合两上一端',...'辰戌'.split('').filter(x=>[b,d].includes(x)).map(x=>x+'见两上'),b===step(H,1)&&d===step(c,1)&&'两上各乘前一辰'],
    {合局:group(t),中对两上:[relation(m,b),relation(m,d)],干支前:step(H,1)+step(c,1)});
   const gate=[b,d,i].some(x=>'辰戌'.includes(x)),shade=full?step(month,1):null;
   const walking=[...t].every(x=>season.includes(x))&&horseList.some(inSet)&&inSet(ding);
   const motion=rev?'传退':advance?'传进':'进退未定';
   test(163,[walking&&'三传土见马丁 '+motion,gate&&'斩关 '+motion,shade&&inSet(shade)&&inSet(ding)&&'游煞与丁 '+motion],{月游煞:shade,丁:ding,马:entry(horseList),三传:t},null,full?null:'月、天马缺');
  }else for(const n of [137,138,139,140,141,150,152,155,156,161,162,163])need(n,noTr);
  if(full){
   const gnd=under(black),friends=x=>({六合:mate(x),三合:[step(x,4),step(x,8)]});
   test(142,[season.includes(gnd)&&'玄临地季'+gnd+'，地合'+mate(gnd),season.includes(black)&&l===black&&'玄乘季入末，中传'+m],
    {玄武:spot(black),地合:friends(gnd),用合:friends(i),中:m});
   test(143,[hour===noble&&h.includes(hour)&&'正时乘贵入四上'],{时:spot(hour),贵:spot(noble),游年:whereYear},list(whereYear),missing);
   const general='酉子卯午'[Math.floor(((pos(year)+1)%12)/3)];
   read(153,'按古里程另选，所临不直接定期',{三千里:spot(general),千里:spot(year),五百里:spot(month),百里:spot(H),五十里:spot(hour)});
   put(154,'待考',road+'，用'+i+'，过限须核行人方位',{东南两方:{限:'酉',至:on('子')},西北两方:{限:'卯',至:on('午')},游:'丑子亥戌'[si],戏:'巳子酉辰'[si],马:entry(horseList)});
   const messengers={朱雀:bird,天鸡:step('酉',-mi),信神:'申戌寅丑亥辰巳未巳未申戌'[mi]};
   const letters=Object.entries(messengers).filter(([,x])=>inSet(x)),msg=letters.some(([,x])=>x===i);
   test(159,letters.map(([tag,x])=>(tag===gen(x)?'':tag+'在')+spot(x)+(horseList.includes(x)?'，同马':'，仅入课传，未与马同位')),{信位:messengers,马:horseList,信神:'北6660转写待校'});
   test(160,[msg&&'信神发用 '+relation(i,a)+(over(a,i)?'，北列例外':''),!msg&&over(a,i)&&'干克用，用非三信神',at(H,hour)&&'游干临时'+hour],{信位:messengers,初:spot(i),干寄:H,占时:hour});
  }else for(const n of [142,143,153,154,159,160])need(n);
  if(!covered.length)for(const n of [144,145])need(n,missing);
  else{
   read(144,list(covered.map(r=>r.id+timing(r.x))),whereYear);
   read(145,list(covered.map(r=>r.id+relation(r.x,under(r.x))+'·'+growth(r.x,under(r.x))+'·'+loc(r.x))),whereYear);
  }
  check(146,life.length,()=>read(146,list([...distal(life),...gates]),{支上:d,年命:names}),'命年缺');
  if(!years.length)read(147,'未给行年，借支看所在 '+relation(d,c)+' '+qi(sky[d]?.支五气),spot(d));
  else put(147,'未合','已有行年，若非行人须重辨角色',whereYear);
  check(148,years.length,()=>read(148,list(years.map(r=>'干上对'+r.id+'上 '+relation(b,r.u))),{干支上:[spot(b),spot(d)],劫:[fv.日劫煞,fv.月劫煞]}),'行年缺');
  test(149,years.filter(r=>h.includes(r.x)).map(r=>r.id+r.x+'在'+[...h].flatMap((x,j)=>x===r.x?['一二三四'[j]]:[]).join('/')+'课'),{年:whereYear,有信未至另查:'从支上'+d+'含本位顺数第四为'+step(d,3)},null,years.length?null:'行年缺');
  read(151,view(known),roleDetail);
  read(157,'天罡辰相对干上'+b+turn(b,'辰')+'，相对支上'+d+turn(d,'辰'),{干上:b,支上:d});
  test(158,[barriers('辰戌')],['辰','戌'].map(spot),null,full?null:'魁罡落地未全');
  const clock={岁:year,月:month,旬:first,候己:step(first,5),干寄:H,日支:c,时:hour};
  read(164,list(Object.entries(clock).filter(([,x])=>inSet(x)).map(([name,x])=>name+x+'在'+loc(x)))||'所给位置未见时标',{时标:clock,节:'未核',发用遁:stem[i]});
 }
 if(ch==='疾病'){
  const ghosts=known.filter(x=>k(x)==='官鬼'),kids=known.filter(x=>k(x)==='子孙'),parents=known.filter(x=>k(x)==='父母');
  if(!full){
   const partial='缺将、煞或全盘，未核其余子式';
   for(const n of [106,107,108,109,110,111,112,113,114,115,116])need(n,partial);
   test(107,lap.filter(x=>k(x)==='子孙').map(x=>'子孙'+spot(x)),people,null,partial);
   if(t){
    test(108,[k(i)==='官鬼'&&k(l)==='父母'&&'初鬼末父',[...t].every(x=>k(x)==='官鬼')&&[b,d].some(x=>k(x)==='父母')&&'传鬼两上见父'],tri,null,partial);
    test(109,[strides(10)&&'逆间',t==='戌申午'&&'戌申午',strides(11)&&parents.some(x=>t.includes(x)&&hollow(x))&&'退茹见父空陷'],tri,null,partial);
    test(113,[i===grave&&l===birth&&'初墓末生',i===birth&&l===grave&&'初生末墓'],tri,null,partial);
    test(115,wheels(),roleDetail,null,partial);
   }
   test(110,[a==='庚'&&at('申','卯')&&'庚日申加卯'],roleDetail,null,partial);
   test(111,[['金','水'].includes(element(a))&&inSet(ding)&&element(a)+'日丁为'+k('丁')+'，'+spot(ding),
    ...ghosts.filter(empty).map(x=>'日鬼旬空'+spot(x))],roleDetail,null,partial);
   test(112,[[b,d].includes(grave)&&'日墓覆干或支'+spot(grave)],roleDetail,null,partial);
   test(116,[at('子','巳')&&'子临巳'],roleDetail,at('卯','戌')&&'卯临戌，贵路未核',partial);
  }
  if(full){
   const signs=keys=>keys.flatMap(name=>{const x=star(name);return x&&inSet(x)?[name+spot(x)]:[]});
   const doctors=[star('天医'),star('地医')].filter(Boolean),tombYear=step(year,-5),bath=season[si];
   const snakes=x=>['腾蛇','白虎'].includes(gen(x)),guests=uniq([H,...life.map(r=>r.x)]);
   test(106,[over(tiger,a)&&'白虎乘日鬼'+tiger+(tiger===horse?'兼日马':''),dragon===star('月生气')&&'生气乘龙'+dragon],
    {虎:spot(tiger),鬼:view(ghosts),龙:spot(dragon),死墓绝空:placed(known,x=>['死','墓','绝'].includes(state(x))||hollow(x))});
   test(107,[...lap.filter(x=>k(x)==='子孙').map(x=>'子孙'+spot(x)+'在'+list([where(x),x===d&&'支上'])),
    doctors.includes(noble)&&where(noble)&&'贵医临'+where(noble),cloth===star('月死气')&&'太常乘死气'],
    {医:doctors.map(spot),丧吊等:signs(['丧门','吊客','月死气','岁病符']),命年:people},null,allLife?null:noLife);
   test(108,[k(i)==='官鬼'&&k(l)==='父母'&&'初鬼末父',[...t].every(x=>k(x)==='官鬼')&&[b,d].some(x=>k(x)==='父母')&&'传鬼两上见父',
    black===grave&&'玄乘日墓'+grave+(a==='戊'&&i==='辰'?'，亦合北严式':'，仅合夹注'),state(b)==='沐浴'&&growth(c,d)==='沐浴'&&'干支皆败',
    ...ghosts.filter(x=>state(x)==='死'||x===star('月死气')).map(x=>'鬼兼死位 '+spot(x))],{三传:tri,玄:spot(black),脱:view(kids),后:spot(queen)});
   test(109,[at('辰','寅')&&'辰临寅',at(noble,'寅')&&'贵临寅',...guests.filter(x=>at(x,'寅')).map(x=>x+'临寅'),
    at('戌','亥')&&'戌加亥',at(noble,'亥')&&'贵临亥',strides(11)&&parents.some(x=>t.includes(x)&&hollow(x))&&'退茹见父空陷',
    strides(10)&&'逆间',t==='戌申午'&&'戌申午'],{三传:tri,三身:guests},null,allLife?null:noLife);
   test(110,[a==='庚'&&at('申','卯')&&'庚日申加卯',a==='丙'&&b==='戌'&&gen(b)==='腾蛇'&&'丙寄巳上戌乘蛇',...signs(['月血忌','月血支']),
    ...[cloth,queen].filter(x=>inSet(x)&&over(x,a)).map(x=>gen(x)+'乘日鬼'+x)],{申:spot('申'),干上:spot(b)});
   test(111,[['金','水'].includes(element(a))&&inSet(ding)&&element(a)+'日丁为'+k('丁')+'，'+spot(ding),
    ...ghosts.filter(empty).map(x=>'日鬼旬空'+spot(x)),...uniq([tombYear,grave]).filter(x=>snakes(x)&&'卯酉'.includes(under(x))).map(x=>'墓乘蛇虎临卯酉 '+spot(x))],
    {岁墓:tombYear,日墓:grave,旬丁:ding,新旧:'须由题面给出'});
   const cap=stage(c,'墓');
   test(112,[[b,d].includes(grave)&&'日墓覆干或支'+spot(grave),salary===last&&'禄遁癸',growth(salary,under(salary))==='绝'&&'禄临绝',
    ...life.filter(r=>r.u===cloth&&cloth===cap&&over(cloth,a)).map(r=>r.id+'上日支华盖乘常作鬼')],{禄:spot(salary),两上:b+d,日支华盖:cap,命年:people},null,allLife?null:noLife);
   const bodies=g.看盘索引?.课体??[],arrow=bodies.some(v=>v.includes('蒿矢'));
   test(113,[arrow&&known.some(x=>element(x)==='金')&&'蒿矢见金',('壬癸'.includes(stem[bath])||'亥子'.includes(on(bath)))&&'浴盆在'+bath+'，见水'+(inSet(bath)?'，入课传':'，在课传外'),
    i===grave&&l===birth&&'初墓末生',i===birth&&l===grave&&'初生末墓'],{课体:bodies,浴盆:spot(bath),遁:stem[bath],阴:on(bath),生墓:birth+grave,三传:tri},!arrow&&bodies.includes('遥克')&&'遥克，蒿矢须另核');
   test(114,[i===tiger&&gen(l)==='腾蛇'&&'初虎末蛇',i===tiger&&l===dragon&&'初虎末龙',...doctors.filter(x=>over(x,a)&&inSet(x)).map(x=>'医作日鬼入课传 '+spot(x))],
    {三传:tri,天地医:doctors.map(spot),子孙:view(kids)});
   test(115,[...uniq([de,salary].filter(Boolean)).filter(x=>hollow(x)||growth(x,under(x))==='绝').map(x=>list([x===de&&'德',x===salary&&'禄'])+spot(x)+'·'+growth(x,under(x))),
    k(noble)==='子孙'&&'子孙乘贵 '+spot(noble),...wheels()],{德:spot(de),禄:spot(salary),贵:spot(noble)});
   test(116,[at('卯','戌')&&!forward&&'卯加戌贵逆',at('子','巳')&&'子临巳'],{...roleDetail,贵路:road,课体:bodies},at('卯','戌')&&'卯临戌，贵顺');
  }
 }
 const extension=Object.hasOwn(rest.分题,ch)?matchRest:Object.hasOwn(extra.分题,ch)?matchExtra:null;
 if(extension)extension(ch,{advance,back,ref,phase,yang,g,plate,full,life,allLife,under,on,gen,by,star,spot,where,inSet,empty,hollow,flags,view,
   test,read,need,noLife,noTr,list,uniq,delta,step,stage,at,both,pair,relation,group,feed,over,
   first,last,ding,stem,year,month,sun,si,mi,horse,salary,de,noble,curtain,dragon,tiger,cloth,bird,black,
   state,grave,birth,strides,wheels,road,rev,still,tri,info,known,H});
 return all;
}
export function readSix(g,plate,{chapter:ch,topic,study,catalog,direction}){
 if(!chapters.includes(ch))throw Error('分占需明确章节，支持天时、'+chapters.join('、'));
 if(direction!==undefined&&(ch!=='出行'||!ZHI.includes(direction)))throw Error('direction 仅出行可用，须为已知去方地支');
 const ids=idsFor(ch);
 if(catalog!==undefined&&typeof catalog!=='boolean')throw Error('catalog 须为布尔值');
 if(study!==undefined&&(!Array.isArray(study)||!study.length||study.length>ids.length||study.some(k=>!ids.includes(k))))throw Error('study 只收本章编号数组');
 const tags=topicsOf(ch,topic);
 if(!tags.length&&!study&&!catalog)return {章:ch,分题:[],可选分题:book.分题[ch],用法:notices[ch]+' 选 topic 核盘，或用 study 指定条号。'};
 const all=matchSix(g,plate,ch,direction);
 const selected=ids.filter(id=>cards[id].分题.some(t=>tags.includes(t)));
 const out={章:ch,分题:tags,用法:notices[ch]+' 合形只指明列子式，原文须另辨。'};
 if(!plate)out.简盘=(g.tr?'三传由用户给出。':'只给四上。')+'缺宫、将、煞不补。';
 if(Object.hasOwn(extra.分题,ch)||Object.hasOwn(rest.分题,ch)){
  const matches=Object.entries(g.nodes).filter(([key])=>/^[命年]\d+$/.test(key));
  if(matches.length){
   const positions=new Map(Object.values(g.nodes).filter(n=>n.layer==='天盘'&&n.临).map(n=>[n.value,n]));
   const join=x=>[...g.upper+(g.tr??'')].flatMap((z,j)=>x===z?[['干上','干阴','支上','支阴','初','中','末'][j]]:[]);
   out.年命对读=matches.map(([id,n])=>{
    const x=n.value,u=g.nodes[id+'上'],v=u.value,w=plate?.[x]??positions.get(x);
    const marker=y=>list([y.旬空&&'旬空',y.坐空&&'坐空'])||'实';
    return {位:id,本支:x,本支对日:kin(g.day[0],x),本支同字:join(x),
     上神:v,上神乘将:u.将??'缺将',上神空实:marker(u),上神对日:kin(g.day[0],v),上神对本位:relation(v,x),上神同字:join(v),
     本字作天:w?{临:w.临,将:w.将??'缺将',空实:marker(w),临地:growth(x,w.临)}:'缺落宫'};
   });
   out.年命用法='逐人看本支、上神与本字作天，不把同字当填实。说清所改的是归属、经过还是结局。要查制救、阴神与缺项，再用同盘年命。';
  }
 }
 if(ch==='婚姻')out.配偶位=all.C70.细查;
 if(ch==='贼盗'&&tags.includes('藏处'))out.位置='先核物品形用、末次接触处和物类落宫。盗藏 C245a 和追人 C241 不能当作普通遗落地点。';
 if(lifeWarning(g))out.年命='可能涉及多人、候选或冲突，逐人核对，不能混配。';
 for(const s of ['合形','旁参','查法','缺据','待考']){
  const found=selected.filter(id=>all[id].状态===s);
  if(!found.length)continue;
  if(s==='缺据'){
   const missing={};
   for(const id of found)(missing[all[id].盘据]??=[]).push(id);
   out[s]=Object.entries(missing).map(([reason,keys])=>keys.join('/')+' '+reason);
  }else out[s]=found.map(id=>id+' '+cards[id].题+'　'+all[id].盘据);
 }
 const not=selected.filter(id=>all[id].状态==='未合');
 if(not.length)out.未合=not;
 if(catalog){out.可选分题=book.分题[ch];out.目录=Object.fromEntries(ids.map(id=>[id,[cards[id].题,all[id].状态,cards[id].分题]]))}
 if(study){
  out.书目=book.书目;
  out.研读=Object.fromEntries(uniq(study).map(id=>[id,{...cards[id],...book.行文[cards[id].行],本盘:all[id]}]));
 }
 return out;
}
function lifeWarning(g){return !!g.年命待核.length||Object.keys(g.nodes).some(k=>/^[命年](?!1$)\d+$/.test(k))}
