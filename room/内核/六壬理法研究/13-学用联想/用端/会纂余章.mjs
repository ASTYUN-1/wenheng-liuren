// 余十一章。只报位置和限定子式，不由原句生成结论。
import {readFileSync} from 'node:fs';
import {ZHI,kin,element,growth,seasonal} from '../../../tools/liuren-deterministic.mjs';
import {edge} from './关系作用.mjs';
export const rest=JSON.parse(readFileSync(new URL('会纂余章.json',import.meta.url),'utf8'));
export const bounds={
 阳宅:'先分人和宅，列生克由谁到谁。能住、修造、迁居和人在其中受益分别查。不可据古象断安危。',
 阴地:'辰阴、坐支与冲位分开。古代地形取象不能代替勘查。',
 迁移:'干旧支新、干人支宅、课静传动是不同读法。能离旧处与新处有利分开。',
 香火:'先分所指、材料、加工和安奉。仅供文献取象。',
 孕产:'只对读古籍与盘位。不用于医疗、孕期、性别、生死、隐私或亲子判断。',
 武事:'J题武举，限古代武试的文字与象数分类。',
 隐遁:'古籍中问自身处境，分当下与经过。只辨象义，不提供规避追查的方法。',
 逃亡:'古籍问他人，取类与相制分开。不定位、追踪或指认真人。',
 田蚕:'分田类和时段，蚕命与养蚕者之命分开。不以古法指导生产。',
 六畜:'先定动物类别。种属、所乘、旺衰和能否寻回分别查，不断健康或去向。',
 岁占:'分岁支、岁上、岁阴和个人行年。J补论以三传为范围，不由类象歌推出灾变。'
};
export function matchRest(ch,ctx){
 const {g,full,life,allLife,under,on,gen,by,star,spot,inSet,empty,hollow,view,test,read,need,noLife,noTr,
 list,uniq,delta,step,stage,at,pair,relation,group,feed,over,ding,stem,year,month,sun,si,mi,horse,salary,de,noble,dragon,tiger,
 cloth,bird,black,state,grave,birth,wheels,road,rev,still,tri,known,H,advance,back,ref,phase,yang}=ctx;
 const {day,upper:h,tr:t}=g,[a,c]=day,[b,e,d,f]=h,[i,m,l]=t??'';
 const k=x=>kin(a,x),T=[...t??''],heads=[b,d],base=[H,c],houses=[d,f],units=[...h,...T];
 const missing='缺完整盘或乘将',whole=(n,fn)=>full?fn():need(n,missing),via=(n,fn)=>t?fn():need(n,noTr);
 const mark=x=>list([spot(x),k(x),month?seasonal(x,month):'缺月建',under(x)&&'临地'+growth(x,under(x))]);
 const show=xs=>[...xs].map(mark),allData={四上:h,三传:t??noTr},mutual={干上:relation(b,a),支上:relation(d,c),两上:relation(b,d),干上对支:relation(b,c),支上对干:relation(d,a)};
 const plus=x=>step(x,1),opp=x=>step(x,6),net=b===plus(H)&&d===plus(c),cap=(x,y,z)=>x!==y&&[x,y].every(v=>v===plus(z)||v===step(z,-1));
 const fullTag=full?null:missing,forms=g.看盘索引?.课体??[],named=x=>forms.some(v=>v.includes(x)),snake=by('腾蛇'),hook=by('勾陈'),six=by('六合'),queen=by('天后');
 const hits=x=>units.flatMap((v,j)=>v===x?[['干上','干阴','支上','支阴','初','中','末'][j]]:[]);
 const harm=(x,y)=>edge(x,y).并见.some(v=>/刑|冲|害|破/.test(v)),split=(x,y)=>edge(x,y).并见.some(v=>/破|冲/.test(v));
 const tiers=life.map(({id,x,u})=>({位:id,本支:x,上神:u,所乘:spot(u),本支同字:hits(x),上神同字:hits(u)}));
 const byLife=(n,fn)=>life.length?fn():need(n,noLife);
 const markers=names=>Object.fromEntries(names.map(v=>[v,star(v)?spot(star(v)):'本盘未列此煞']));
 const battle=()=>({初:spot(i),神对将:relationOf(i,gen(i)),将对神:relationOf(gen(i),i),地对神:relation(under(i),i)});
 const relationOf=(x,y)=>x+(over(x,y)?'克':feed(x,y)?'生':feed(y,x)?'受生于':over(y,x)?'受克于':'比')+y;
 const trap=()=>a==='丙'&&b==='戌'&&b===snake;
 const roster=(n,xs)=>read(n,show(xs).join('、'),[...xs].map(x=>({支:x,所见:hits(x),所临:under(x)??'缺',将:gen(x)??'缺',月气:month?seasonal(x,month):'缺月建'})));
 if(ch==='阳宅'){
  test(28,[b===c&&'支临干寄 '+spot(c)],{...mutual,支对日:k(c),日见支:state(c),支阴:spot(f)});
  test('28a',[d===H&&'干寄临支 '+spot(H)],{...mutual,干寄:H,干支同位:H===c});
  via(29,()=>test(29,[cap(i,l,c)&&'初末夹支'+c,cap(i,l,d)&&'初末夹支上'+d,d===noble&&'贵临支'],tri,null,fullTag));
  test('29a',wheels(),{...allData,动处:full?battle():missing},null,list([!t&&noTr,fullTag]));
  const flow=(n,fn,label)=>via(n,()=>{
   const set=group(t),center=T.find(x=>'子午卯酉'.includes(x)),same=T.every(fn);
   test(n,[same&&'三传逐位皆'+label,set&&fn(center)&&'三合局按'+center+'论'+label],
     {逐传:T.map(x=>[spot(x),relation(x,a),relation(x,c)]),逐位成立:same,合局:set,局中神:set?center:'无'},!same&&T.some(fn)&&'仅部分传 '+list(T.filter(fn).map(spot)));
  });
  flow(30,x=>feed(c,x)&&feed(x,a),'脱支生干');flow('30a',x=>feed(a,x)&&feed(x,c),'脱干生支');
  flow(31,x=>feed(x,c)&&over(x,a),'生支克干');flow('31a',x=>feed(x,a)&&over(x,c),'生干克支');
  // B4699、G6981–6985 以三合之气论六亲，另留三传逐字的窄读。中神未必是中传。
  const center=t&&group(t)?T.find(x=>'子午卯酉'.includes(x)):null;
  const byGroup=center?k(center):null,each=T.map(k);
  const manner=src=>byGroup===src?'三合'+element(center)+'局作'+src:each.every(v=>v===src)?'逐传皆'+src:'';
  via(32,()=>{
   const wealth=manner('妻财'),third=houses.every(x=>over(x,a)),both=heads.every(x=>over(x,a)),own=over(b,a)&&over(d,c);
   test(32,[wealth&&third&&wealth+'生三四日鬼',wealth&&both&&wealth+'生两上日鬼（粹言）',own&&each.includes('妻财')&&'两上各鬼且传见财（北旁式）'],
    {三四:houses.map(mark),传:tri,逐传:each,局亲:byGroup,三四日鬼:third,两上日鬼:both,各鬼:own},houses.some(x=>over(x,a))&&'三四有日鬼，未足全式');
  });
  test('32a',[b===c&&(feed(c,e)||over(e,c))&&'支加干再受脱克',d===H&&(feed(a,f)||over(f,a))&&'干寄加支再受脱克'],{支来再上:relation(e,c),干往再上:relation(f,a)});
  via(33,()=>{const z=T.find(x=>'子卯午酉'.includes(x));test(33,group(t)?heads.map(x=>pair(z,x)&&'局中神'+z+'合'+x):[],{三合:group(t),局中对两上:group(t)?heads.map(x=>relation(z,x)):[],带伤:group(t)&&heads.some(x=>harm(z,x))})});
  test('33a',[pair(b,d)&&pair(H,c)&&'上下合',pair(b,d)&&harm(H,c)&&'上合下有刑冲破害'],{上:relation(b,d),下:relation(H,c)});
  whole(34,()=>test(34,[d===salary&&over(c,d)&&'支克禄',d===salary&&feed(d,c)&&'禄生支',d===salary&&growth(d,c)==='墓'&&'禄入墓'],{禄:mark(salary),支:relation(c,d)},d===salary&&'禄临支'));
  test('34a',[d===grave&&'日墓临支',growth(c,d)==='墓'&&'支墓临支',d===sun&&'月将临支'],{支上:spot(d),日墓:grave,支墓:stage(c,'墓'),月将:sun??missing},null,fullTag);
  whole(35,()=>test(35,[d===sun&&feed(d,c)&&'月将临支生支'],{太阳:spot(sun),临支:d===sun,生支:feed(sun,c),岁:year,贵:noble},feed(sun,c)&&'生支而未临支'));
  whole('35a',()=>test('35a',[b===horse&&d===salary&&'干马支禄'],{禄:mark(salary),马:mark(horse)}));
  test(36,[net&&'两乘前辰',...heads.map(x=>'辰戌'.includes(x)&&'魁罡'+spot(x))],mutual);
  test('36a',[over(b,a)&&over(d,c)&&'各克',over(b,c)&&over(d,a)&&'交克',heads.every(x=>over(x,a))&&'两日鬼'],mutual);
  test(37,[...houses.map(x=>over(x,a)&&'日鬼'+spot(x)),year&&d===opp(year)&&'岁破临支'],{三四:houses.map(mark),岁破:year?opp(year):missing},null,fullTag);
  test('37a',[feed(a,b)&&feed(c,d)&&'皆脱',feed(c,b)&&feed(a,d)&&'互脱'],mutual);
  whole(38,()=>{
   const arrived=d===tiger,clash=opp(d)===snake,from=[...hits(snake).filter(x=>['初','中','末'].includes(x)),...life.filter(v=>v.u===snake).map(v=>v.id+'上')];
   const detail={虎临支:arrived,支上:spot(d),蛇:spot(snake),蛇冲支上:clash,来处:from,传与命年同支:T.includes(snake)&&life.some(v=>v.u===snake),仅由命年带入:!T.includes(snake)&&life.some(v=>v.u===snake),本支同蛇:life.filter(v=>v.x===snake).map(v=>v.id),命年:tiers};
   test(38,[arrived&&clash&&from.length&&list(from)+'蛇冲宅虎'],detail,arrived&&'虎临支，'+(clash?'冲蛇来处未合':'蛇未对冲'),!allLife&&noLife);
  });
  whole('38a',()=>test('38a',d===dragon?[d===star('月生气')&&'龙乘月生气',feed(d,a)&&'龙生日',feed(d,c)&&'龙生支']:[],{龙:mark(dragon),月生气:star('月生气')}));
  whole('38b',()=>test('38b',[[e,f].includes(dragon)&&[e,f].includes(tiger)&&'二四龙虎',[i,l].includes(dragon)&&[i,l].includes(tiger)&&cap(i,l,d)&&'初末龙虎夹支上',opp(d)===tiger&&'虎冲支上'],{二四:e+f,龙虎:show([dragon,tiger]),支上:d}));
  whole(39,()=>read(39,'寅'+(tiger==='寅'?'乘虎':'未乘虎')+'，支上'+spot(d),{常:spot(cloth),虎:spot(tiger),...markers(['月死气','丧门']),日绝:stage(ref,'绝')}));
  whole('39a',()=>{const x='午酉子卯'[si];test('39a',[x===ding&&over(x,c)&&'季火鬼兼旬丁克支'],{季火鬼:spot(x),旬丁:spot(ding),对支:relation(x,c)})});
  whole(40,()=>test(40,[snake==='午'&&over('午',a)&&'午蛇克干',ding===tiger&&over('丁',c)&&'旬丁虎克支'],{蛇:spot(snake),虎:spot(tiger),丁:spot(ding),丁支对支:relation(ding,c),临宅:d}));
  whole('40a',()=>{const hate=step('戌',-mi);test('40a',[star('月血支')===d&&'血支入宅',star('月血忌')===d&&'血忌入宅',hate===d&&'月厌入宅'],{...markers(['月血支','月血忌']),月厌:spot(hate),起法:'正月戌逆行'})});
  whole(41,()=>{const bothAt=xs=>['丧门','吊客'].every(n=>xs.includes(star(n)));test(41,[bothAt(heads)&&'两上丧吊全',bothAt(T)&&'三传丧吊全'],markers(['丧门','吊客']))});
  whole('41a',()=>test('41a',[d===step(year,-1)&&over(d,c)&&'旧岁临支克支'],{旧岁:spot(step(year,-1)),天鬼酉午卯子:spot('酉午卯子'[mi%4]),与旧岁同位:step(year,-1)==='酉午卯子'[mi%4]}));
  whole(42,()=>read(42,'课体原标 '+(list(forms)||'未列'),{三交:named('三交'),九丑:named('九丑'),三传:t}));
  for(const [id,src,bridge,target] of [['42a','妻财','官鬼','父母'],[43,'官鬼','父母','兄弟'],['43a','兄弟','子孙','妻财'],[44,'父母','兄弟','子孙'],['44a','子孙','妻财','官鬼']]){
   via(id,()=>{
    const places=[['干上',b],['支上',d],...life.map(v=>[v.id+'上',v.u])];
    const choose=role=>places.filter(([,x])=>k(x)===role).map(([位,x])=>({位,支:x,所乘:spot(x),空陷:!!hollow(x)}));
    const source=manner(src),through=choose(bridge),receivers=choose(target);
    const main=through.filter(v=>v.位==='干上'||v.位==='支上'),linked=through.filter(v=>!main.includes(v));
    const print=xs=>list(xs.map(v=>v.位+v.支+(v.空陷?'空陷':'')));
    const extraLife=['42a',44].includes(id);
    const details={传:show(T),逐传:each,局亲:byGroup,所克:target,受者所见:receivers,中转:through,两上:show(heads),
     年命用法:extraLife?'大全明点年命，仍核受者与空实':'命年另列旁参，不并入两上',
     旁法制源:id==='42a'?choose('兄弟'):[],所缺:allLife?'身份待核':noLife};
    test(id,[source&&main.length&&source+'，'+print(main)+'为'+bridge+'可转生'+target,
      extraLife&&source&&linked.length&&source+'，'+print(linked)+'见'+bridge+'（大全年命式）'],
     details,list([source&&source+'，另核'+bridge, !source&&each.includes(src)&&'传中见'+src+'，未作全局',!extraLife&&linked.length&&'命年旁参'+print(linked)]),
     source&&extraLife&&!allLife?noLife:null);
   });
  }
  read(45,'支旁'+step(c,-1)+plus(c)+'，支冲'+opp(c)+'，支上冲'+opp(d),{二四:e+f,旁邻:[step(c,-1),plus(c)].map(x=>spot(on(x)))});
  whole('45a',()=>test('45a',[element(snake)==='金'&&'金蛇',element(tiger)==='木'&&'木虎'],{蛇:spot(snake),虎:spot(tiger)}));
  roster(46,'卯酉');roster('46a','未巳');read(47,'课传木土 '+(view(known.filter(x=>'木土'.includes(element(x))))||'未见'),mutual);
 }
 if(ch==='阴地'){
  read(50,'支阴'+f+'坐'+d+'，坐位对冲'+opp(d),{主山:spot(f),坐:spot(d),两上:relation(d,b),山坐:relation(f,d)});
  read('50a','支冲'+spot(opp(c))+'，朱雀'+(bird?spot(bird):missing),{支冲:opp(c),坐冲:opp(d),案山:bird??missing});
  test(51,[pair(H,c)&&pair(b,d)&&'上下合',pair(H,d)&&pair(c,b)&&'交车合',over(b,a)&&over(d,c)&&'各被克'],mutual);
  whole('51a',()=>read('51a','左'+spot(dragon)+'，右'+spot(tiger),[dragon,tiger].map(x=>relation(x,under(x)))));
  whole(52,()=>test(52,[d===tiger&&(grave===d||growth(c,d)==='墓')&&'支上墓虎',hollow(bird)&&'雀空陷',edge(under(bird),bird).刑向.length&&'雀临刑'],{虎:mark(tiger),雀:mark(bird),临地:relation(bird,under(bird))}));
  whole('52a',()=>read('52a','季龙'+mark('辰未戌丑'[si])+'，穴'+spot(snake),{季龙:'辰未戌丑'[si],青龙:spot(dragon),蛇临支:d===snake}));
  whole(53,()=>read(53,'玄武'+spot(black)+'，土将乘土 '+(list([noble,cloth,hook,by('天空')].filter(x=>element(x)==='土').map(spot))||'无'),{玄乘:element(black),所临:under(black),遁:stem[black],水将:show([black,queen])}));
  whole('53a',()=>read('53a','勾陈乘'+hook+'为内，上见'+on(hook)+'为外',{内:mark(hook),外:mark(on(hook)),水口:show([by('太阴'),queen]),罗城:spot(snake)}));
  const scenery=known.map(x=>({支:x,遁:stem[x],临地:under(x)?relation(x,under(x)):'缺',月气:month?seasonal(x,month):'缺月建'}));
  read(54,'课传所遁 '+list(known.map(x=>x+stem[x])),scenery);
  read(55,'课传遁壬癸 '+(list(known.filter(x=>'壬癸'.includes(stem[x])).map(spot))||'未见'),scenery);
 }
 if(ch==='迁移'){
  const moving={旧:mark(b),新:mark(d),...mutual,课体:forms,三传:tri,初战:full?battle():missing};
  test(58,wheels(),moving,null,list([!t&&noTr,fullTag]));
  via('58a',()=>test('58a',[at('戌','亥')&&'魁度天门',T.every(hollow)&&'三传皆空陷，仅核前段'],{三传:tri,日支退一:mark(step(c,-1)),初退一:mark(step(i,-1)),魁:spot('戌')},null,under('戌')?null:missing));
  const route={日长生:birth,日墓:grave,初末:t?[state(i),state(l)]:noTr,罗网:net,冲网:net?known.filter(x=>heads.some(y=>opp(y)===x)):[],三传:tri};
  via(59,()=>test(59,[i===birth&&l===grave&&'初生末墓'],route));
  test('59a',[b===grave&&'日墓临干',b===star('羊刃')&&'刃临干',b===grave&&i===birth&&'出墓寻生'],{干上:spot(b),...route},null,fullTag);
  whole(60,()=>test(60,[b===salary&&state(b)==='帝旺'&&!hollow(b)&&'干上旺禄不空',back&&T.every(hollow)&&'返吟三传皆空陷'],{禄:mark(salary),日见禄:state(salary),返吟:back,三传:tri}));
  whole('60a',()=>test('60a',[named('昴星')&&T.some(x=>x===tiger||x===snake)&&'昴星传见蛇虎'],moving));
  const own=[state(b),growth(c,d)],cross=[state(d),growth(c,b)],weak=xs=>xs.every(x=>['死','绝'].includes(x));
  test(61,[own.every(x=>x==='帝旺')&&'干支各旺',net&&'前辰罗网'],{各乘:own,两上:heads});
  test('61a',[weak(own)&&'各乘死绝',weak(cross)&&'互乘死绝'],{各乘:own,互乘:cross,两上:heads});
  test(62,[t&&i===grave&&l===birth&&'初墓末生',at('辰','寅')&&'辰临寅',full&&at(noble,'亥')&&'贵临亥'],{...route,贵:spot(noble),辰:spot('辰')},null,list([!t&&noTr,fullTag]));
  test('62a',[still&&inSet(ding)&&'伏吟见丁',still&&inSet(horse)&&'伏吟见马',named('九丑')&&'原标九丑'],{旬丁:spot(ding),驿马:spot(horse),伏吟:still,课体:forms},null,fullTag);
  via(63,()=>test(63,['辰戌'.includes(i)&&'魁罡发用',heads.some(x=>'辰戌'.includes(x))&&'魁罡在两上'],{三传:tri,传虎:hits(tiger).filter(x=>'初中末'.includes(x)),两上:heads},null,fullTag));
  whole('63a',()=>test('63a',[trap()&&'丙上戌乘蛇'],{干上:spot(b),冲墓:inSet(opp(grave)),三传:route}));
 }
 if(ch==='香火'){
  whole(66,()=>{const xs=[noble,by('天空')];test(66,xs.map(x=>over(x,a)&&gen(x)+'乘鬼'+spot(x)),{贵空:show(xs),三四:show(houses)})});
  whole('66a',()=>read('66a','画看'+spot(black)+'，课传土神 '+(view(known.filter(x=>element(x)==='土'))||'未见'),{三四:show(houses),土鬼:show(known.filter(x=>element(x)==='土'&&over(x,a)))}));
  const material=known.map(x=>({支:x,五行:element(x),将:full?element(gen(x)):missing,临地:under(x)?element(under(x)):'缺'}));
  read(67,'课传五行 '+list(material.map(v=>v.支+v.五行)),{所见:material,木金:material.filter(v=>v.五行==='木'&&[v.将,v.临地].includes('金')),金火:material.filter(v=>v.五行==='金'&&[v.将,v.临地].includes('火'))});
  read('67a','支两课 '+relation(d,c)+'，'+relation(f,d),mutual);
 }
 if(ch==='孕产'){
  const fetus=stage(ref,'胎'),side=stage(c,'胎'),shade=x=>yang(x)?'阳':'阴',tone=xs=>[...xs].map(shade).join('');
  const mix=tiers.map(v=>({...v,本支对胎:relation(v.本支,fetus),上神对胎:relation(v.上神,fetus)}));
  const lifeView=()=>list(life.map(v=>v.id+v.x+'上'+spot(v.u)));
  byLife(83,()=>read(83,lifeView(),{命年:tiers,两起:'妇命与妻年分查，身份须另定'}));
  byLife(84,()=>read(84,'申所加 '+(list(life.filter(v=>v.u==='申').map(v=>v.id))||'已给命年未见')+'，'+lifeView(),tiers));
  read(85,'干'+a+'上'+b+'，阴阳'+('甲丙戊庚壬'.includes(a)===yang(b)?'比':'不比'),{干上:b,干阴:e});
  via(86,()=>read(86,'三传'+t+(group(t)?'合'+element(T.find(x=>'子午卯酉'.includes(x)))+'局':'非四组三合'),tri));
  const polarity=('甲丙戊庚壬'.includes(a)?'阳':'阴')+tone(b+e);
  read('86a','干、干上、干阴 '+polarity,{两外同中异:polarity[0]===polarity[2]&&polarity[0]!==polarity[1]});
  read(87,'四上'+tone(h)+'，三传'+(t?tone(t):noTr),{辰加干:b==='辰',全体同类:t?new Set(tone(h+t)).size===1:noTr});
  read(88,'四课下上 '+list([a,b,c,d].map((x,j)=>x+h[j])),{干支相加:b===c||d===H,四上异字数:uniq(h).length,原标:full?forms:missing});
  read(89,'日建'+c+'见'+(list(hits(c))||'无')+'，月建'+(month?month+'见'+(list(hits(month))||'无'):'缺'),{日建:hits(c),月建:month?hits(month):'缺',命年:tiers,三传:t??noTr});
  read(90,'干胎'+spot(fetus)+'，支胎'+spot(side),{同位:fetus===side,日建:c,月建:month??'缺'});
  whole(91,()=>read(91,'胜光'+spot('午')+'，日胎'+spot(fetus),{胜光所临:under('午'),日胎冲:opp(fetus),纳音:'仅录原法，不由命支推纳音'}));
  whole(92,()=>read(92,'日胎'+mark(fetus),{胎作鬼:over(fetus,a),兼月死气:star('月死气')===fetus,生:spot(birth),养:spot(stage(ref,'养'))}));
  byLife('92a',()=>read('92a',list(mix.map(v=>v.位+v.本支对胎)),{胎:fetus,命年:mix,缺:allLife?'仍核身份':noLife}));
  if(under(fetus))read(93,'胎'+mark(fetus),{临地:relation(fetus,under(fetus)),胎位上:spot(on(fetus))});else need(93,'胎所临未见');
  read(94,'干端'+relation(b,a)+'，支端'+relation(d,c),mutual);
  whole(95,()=>read(95,list([six,queen].map(x=>gen(x)+' '+relation(under(x),x))),[six,queen].map(x=>({所乘:spot(x),下克神:over(under(x),x),下对将:relationOf(under(x),gen(x))}))));
  test(96,[at('卯','戌')&&'卯加戌',at('戌','卯')&&'戌加卯'],{卯:spot('卯'),戌:spot('戌')},null,under('卯')&&under('戌')?null:missing);
  test(97,[b===c&&'支临干',d===H&&'干寄临支',under(fetus)&&growth(fetus,under(fetus))==='长生'&&'胎临生'],{干寄:H,支:c,两上:heads,胎:mark(fetus)},null,under(fetus)?null:missing);
  via('97a',()=>{const clip=(x,y)=>[1,-1].some(n=>[...t+y].every((v,j)=>v===step(x,(j+1)*n)));test('97a',[(clip(b,d)||clip(d,b))&&'两上连夹三传'],{两上:heads,三传:t})});
  const hate=month?step('戌',-mi):null,blocks=uniq([...(net?heads:[]),...(b===grave?[grave]:[]),...(hate&&inSet(hate)?[hate]:[])]);
  test(98,[net&&'前辰罗网',b===grave&&'干上日墓',trap()&&b===hate&&'丙上戌蛇兼厌'],{两上:heads,日墓:grave,正戌逆行月厌:hate,蛇:spot(snake)},null,fullTag);
  byLife('98a',()=>{const rows=life.flatMap(v=>blocks.filter(x=>split(v.u,x)).map(x=>({位:v.id+'上',上神:v.u,对象:x,关系:relation(v.u,x),冲墓:x===grave&&x===b&&v.u===opp(x)})));
   test('98a',rows.filter(v=>v.冲墓).map(v=>v.位+v.上神+'冲干上日墓'+grave),{命年:tiers,所见网墓厌:blocks,冲破:rows},list(rows.map(v=>v.位+v.关系)),list([!allLife&&noLife,fullTag]));});
  whole(99,()=>read(99,'贵'+road+'，传'+(advance?'顺':rev?'逆':'杂或未定'),{三传:t,魁度:at('戌','亥'),贵登:at(noble,'亥')}));
  whole(100,()=>read(100,'日胎'+spot(fetus)+'作'+k(fetus),{胎:fetus,乘玄武:fetus===black}));
  whole('100a',()=>test('100a',[i===noble&&'初传乘贵'],{初:mark(i),生日:feed(i,a),临干支命年:[H,c,...life.map(v=>v.x)].includes(under(i))}));
  via(101,()=>read(101,'三传'+t+(T.every(x=>phase(x)==='孟')?'皆孟':'非全孟'),{三传:show(T),寅:mark('寅')}));
  byLife(103,()=>read(103,'X912对读 '+lifeView(),{命年:tiers,传送:spot('申')}));
 }
 if(ch==='武事'){
  roster(181,'巳申');
  if(under('申'))read(182,'申所临属'+phase(under('申')),{午特指:under('申')==='午'});else need(182,'申所临未见');
  via(183,()=>read(183,'与初传同字 '+(list(hits(i).filter(v=>!['初','中','末'].includes(v)))||'四上未见'),{四上:h,发用:i,月气:month?seasonal(i,month):'缺月建'}));
 }
 if(ch==='隐遁'){
  test(228,[net&&'干支前辰',at('辰','寅')&&'罡塞',named('登三天')&&'原标登三天'],{两上:heads,课体:forms},null,fullTag);
  whole('228a',()=>read('228a','干上'+mark(b)+'，传'+list(tri),{干上:mark(b),三传:show(T)}));
  via(229,()=>{const ghosts=T.filter(x=>over(x,a));test(229,ghosts.map(x=>k(b)==='子孙'&&over(b,x)&&'干上'+spot(b)+'制传鬼'+spot(x)),{干上:mark(b),传鬼:show(ghosts)})});
  byLife('229a',()=>test('229a',[...life.map(v=>[ding,horse].includes(v.u)&&v.id+'上'+v.u+(v.u===ding?'丁':'')+(v.u===horse?'马':'')),b===tiger&&over(b,a)&&'干上虎鬼'],{旬丁:ding,驿马:horse,命年:tiers},null,list([!allLife&&noLife,fullTag])));
  whole(230,()=>test(230,[trap()&&'丙上蛇墓',named('昴星')&&T.some(x=>x===snake||x===tiger)&&'昴星传见蛇虎'],{课体:forms,干上:spot(b),三传:tri}));
  whole('230a',()=>read('230a','日长生'+birth+'，月德干'+'丙甲壬庚'[mi%4]+'，季天目'+'辰未戌丑'[si],{直符:star('直符')??'本盘未列',异文:'C苦，J佳'}));
  test(231,[...known.map(x=>!empty(x)&&over(stem[x],a)&&x+'遁'+stem[x]+'克日'),at('戌','亥')&&'明犬当门'],{课传旬遁:known.map(x=>x+stem[x])},null,list([!t&&noTr,!under('戌')&&missing]));
  whole('231a',()=>read('231a','原标 '+(list(forms)||'未列'),{课体:forms,初传:battle()}));
  via(232,()=>read(232,'发用'+mark(i)+'，休旺远近两说并存',{三传:show(T),两上:mutual}));
 }
 if(ch==='逃亡'){
  const x='卯戌巳子辰申午丑寅酉未亥'[ZHI.indexOf(c)];
  whole(235,()=>read(235,'日德'+de+'，支刑'+c+'刑'+x,{德:hits(de),刑:hits(x),自刑:x===c}));
  whole('235a',()=>test('235a',[over(de,x)&&'德克刑',over(x,de)&&'刑克德'],{德:de,刑:x,关系:relation(de,x)},'无相克'));
  read(236,'课传亲属 '+view(known),{年命:tiers,行年本支:tiers.filter(v=>v.位.startsWith('年')),缺:allLife?'身份另核':noLife});
  whole('236a',()=>read('236a','酉戌与空阴分别取类',{酉:hits('酉'),戌:hits('戌'),空:hits(by('天空')),阴:hits(by('太阴'))}));
  read(237,still?'伏吟':back?'返吟':'非伏返',{问事:'不从盘推盗事',玄武:full?hits(black):missing});
  read('237a','C作成，Q、J作戌。仅校字。',{河魁同字:hits('戌')});
 }
 if(ch==='田蚕'){
  read(257,'课传五行 '+list(known.map(x=>x+element(x))),show(known));
  via(258,()=>read(258,'早、中、晚依次 '+T.map(mark).join('、'),T.map((x,j)=>({序:j+1,支:x,月气:month?seasonal(x,month):'缺月建',位置:spot(x),刑害:known.filter(y=>edge(x,y).并见.some(s=>/刑|害/.test(s))).map(y=>relation(x,y))}))));
  test('258a',[at('子','午')&&'子加午',at('巳','午')&&'巳加午'],{午上:spot(on('午')),蚕命:spot('午')},inSet('子')&&'课传见子',!on('午')&&missing);
  roster(259,'戌亥丑寅卯申辰未');
  const births=life.filter(v=>v.id.startsWith('命'));
  if(!births.length)need('259a','缺养蚕者命支');
  else test('259a',births.map(v=>(over(v.x,'午')||v.x==='子')&&v.id+' '+relation(v.x,'午')),{人选待核:tiers,蚕命:'午',命对蚕:births.map(v=>relation(v.x,'午')),蚕对命:births.map(v=>relation('午',v.x)),午上:spot(on('午')),人上对午上:on('午')?life.map(v=>v.id+'上 '+relation(v.u,on('午'))):'缺午上'});
 }
 if(ch==='六畜'){
  roster(262,'巳午卯未');roster(263,'戌亥卯酉');read(264,'犬猫鸡马 '+show('戌寅酉午').join('、'),{属类:show('戌寅酉午'),另看日驿马:mark(horse),驿马阴神:spot(on(horse))});
  whole(265,()=>read(265,'类神乘将 '+list([...'丑未卯亥'].map(spot)),{龙:dragon,虎:tiger,通读:show('戌寅酉午丑未卯亥')}));
  whole(266,()=>read(266,'月气与临地分列，墓、死、绝三字分别查',[...'戌寅酉午丑未卯亥'].map(x=>({支:x,宫:spot(x),月气:seasonal(x,month),临地:growth(x,under(x))}))));
 }
 if(ch==='岁占'){
  const track=x=>{
   const y=on(x),z=on(y);
   return {本支:x,上神:y,阴神:z,本支在传:t.includes(x),上在传:t.includes(y),阴在传:t.includes(z),上对本:relation(y,x),阴对上:relation(z,y),阴对本:relation(z,x),上位:spot(y),阴位:spot(z)};
  };
  whole(269,()=>read(269,'按地盘十二宫列天支与五行',ZHI.map(x=>({地:x,天:on(x),五行:element(on(x)),在传:t.includes(on(x))}))));
  whole(270,()=>read(270,'岁支'+year+'，日干'+a+'，日支'+c,known.map(x=>({支:x,对日:relation(x,a),对辰:relation(x,c)}))));
  whole(271,()=>read(271,'岁'+year+' → 上'+on(year)+' → 阴'+on(on(year)),{岁:track(year),三传:t,命年:tiers}));
  whole('271a',()=>read('271a','起课月建'+month+' → 上'+on(month)+' → 阴'+on(on(month)),{月:track(month),各月支另起对照:[...'寅卯辰巳午未申酉戌亥子丑'].map(track),三传:t}));
  whole(272,()=>read(272,'岁、月、日分别取上，三传'+t,{岁:track(year),月:track(month),日:track(c)}));
  for(const [id,xs] of [['272a','寅卯'],[273,'辰巳午未'],[274,'申酉戌亥'],[275,'子丑']]){
   read(id,'课传所见 '+(view([...xs].filter(inSet))||'未见'),[...xs].map(x=>({支:x,出现:hits(x),将:gen(x)??'缺',岁月同位:full?['岁','岁上','岁阴','月','月上','月阴'].filter((_,j)=>[year,on(year),on(on(year)),month,on(month),on(on(month))][j]===x):missing})));
  }
 }
}
