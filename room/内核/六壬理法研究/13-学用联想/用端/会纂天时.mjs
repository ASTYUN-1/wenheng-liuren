// 《会纂指南》天时。只投影已核盘，不读题库，不改采用表，不生成天气预报。
import {readFileSync} from 'node:fs';
import {ZHI,element,fiveRelation,xunFacts} from '../../../tools/liuren-deterministic.mjs';
import {edge} from './关系作用.mjs';

const book=JSON.parse(readFileSync(new URL('会纂天时.json',import.meta.url),'utf8'));
const cards=book.条目,topics=[...new Set(Object.values(cards).flatMap(x=>x.分题))];
const unique=xs=>[...new Set(xs)],join=xs=>xs.filter(Boolean).join('、');
const pos=b=>ZHI.indexOf(b),shift=(b,n)=>ZHI[(pos(b)+12+n)%12];
const home='辰巳午未',seasons='辰戌丑未',water='亥子',yin='丑卯巳未酉亥';
const gan=b=>({木:'甲乙',火:'丙丁',土:'戊己',金:'庚辛',水:'壬癸'})[element(b)];
const windDir=b=>['北','东北偏北','东北偏东','东','东南偏东','东南偏南','南','西南偏南','西南偏西','西','西北偏西','西北偏北'][pos(b)];
const qi=x=>typeof x==='string'?x:x?'余气'+x.余气+'/土用'+x.土用:'气未定';
const lightning=p=>['腾蛇','螣蛇','朱雀'].includes(p.将);
const battle=(a,b)=>['克','被克'].includes(fiveRelation(a,b));
const visible=(s,tr)=>tr?[...s].every(x=>tr.includes(x)):false;

// Q 卷神煞指南的月、日、干另表。月建寅为正月。与同名本象、引擎采用表分开。
export function weatherStars(day,month){
 const [a,b]=day,i=pos(b),m=(pos(month)+10)%12;
 const byDay={日劫煞:'巳寅亥申'[i%4],日雷电:'辰辰未未戌戌丑丑寅寅卯卯'[i],
  日雨师:shift('申',i),日晴朗:shift('午',i),干飞符:'巳辰卯寅丑午未申酉戌'['甲乙丙丁戊己庚辛壬癸'.indexOf(a)]};
 return month?{...byDay,月风伯:shift('申',-m),月风煞:shift('寅',-m),月雷公:'寅亥申巳'[m%4],
  月雷煞:'亥申巳寅'[m%4],月劫煞:'亥申巳寅'[m%4],月雨师:'子卯午酉'[m%4],
  月雨煞:shift('子',m),月电煞:shift('巳',m)}:byDay;
}
function pick(topic){
 if(topic===undefined)return [];
 const ts=Array.isArray(topic)?topic:[topic];
 if(!ts.length||ts.length>topics.length||ts.some(t=>!topics.includes(t)))throw Error('天时分题可选 '+topics.join('、'));
 return unique(ts);
}
function unready(g){
 const h=g.upper,lower=[g.nodes.A.寄,h[0],g.day[1],h[2]],rigid='甲丙戊庚壬'.includes(g.day[0]);
 const four=lower.map((b,i)=>h[i]+b);
 if(new Set(four).size!==3)return;
 const pair=[[0,3],[1,2]].find(([a,b])=>four[a]===four[b]);
 if(!pair)return;
 const lost=pair[rigid?1:0],sun=lost%2===1;
 return {sun,说明:pair.map(i=>'一二三四'[i]).join('、')+'课同为'+four[lost][0]+'加'+four[lost][1]+'，'+(rigid?'刚日先干':'柔日先支')+'，缺第'+'一二三四'[lost]+'课，'+(sun?'阴不备，阳备取晴':'阳不备，阴备取雨')};
}
export function matchWeather(g,plate){
 const {day,upper,tr}=g,full=Boolean(plate),known=unique(upper+(tr??'')),first=tr?.[0];
 const seats={},which={},all={},stars=weatherStars(day,g.月气?.月建);
 const voids=xunFacts(day),letters=['干上','干阴','支上','支阴','初','中','末'];
 for(const [i,key] of ['B','E','D','F','初','中','末'].entries()){
  const n=g.nodes[key];if(!n)continue;
  (which[n.value]??=[]).push(letters[i]);
  seats[n.value]={支:n.value,临:n.临,旬空:n.旬空,坐空:n.坐空,遁:voids.xungan[n.value]};
 }
 const sky=plate??seats,rows=Object.values(sky),byJ=name=>rows.find(p=>p.将===name);
 const dragon=byJ('青龙'),tiger=byJ('白虎'),noble=byJ('贵人'),gang=sky.辰;
 const loc=b=>which[b]?.join('/')??'课传外';
 const flags=p=>[p.旬空&&'旬空',p.坐空&&'坐空'].filter(Boolean).join('/');
 const at=p=>p.支+'临'+p.临+'（'+join([loc(p.支),flags(p)])+'）';
 const spot=p=>p.将+'乘'+at(p);
 const body=p=>({天:p.支,地:p.临,将:p.将,兼位:which[p.支]??[],遁:p.遁,支气:p.支五气,将气:p.将五气,旬空:p.旬空,坐空:p.坐空,神将:p.神将战,神对地:fiveRelation(p.支,p.临)});
 const belongs=bs=>[...bs].filter(b=>known.includes(b));
 const waterSeen=belongs(water),wet=waterSeen.map(b=>sky[b]);
 const inUse=rows.filter(p=>which[p.支]),inPass=unique(tr??'').map(b=>sky[b]);
 const starList=keys=>keys.filter(k=>known.includes(stars[k])).map(k=>k+'在'+stars[k]+'（'+loc(stars[k])+'）');
 const gather=(keys,pred)=>inUse.flatMap(p=>{
  const names=keys.filter(k=>stars[k]===p.支);
  if(pred(p))names.push(p.支+(p.将??'')+'本象');
  return names.length?[{...body(p),所据:names}]:[];
 });
 const put=(id,状态,盘据,细查,取意)=>{all[id]={状态,盘据,细查,取意}};
 const miss=(id,note,detail)=>put(id,'未合',note,detail);
 const need=(id,note='缺十二宫乘将')=>put(id,'缺据',note);
 const test=(id,p,ok,intent,side,meaning)=>{
  if(!p)return need(id);
  if(ok)put(id,'合形',spot(p)+'，'+intent,body(p),meaning);
  else if(side)put(id,'旁参',spot(p)+'，'+side,body(p));
  else miss(id,spot(p),body(p));
 };
 // 全盘直取。所临只读地盘，所乘只读天支。
 if(gang){
  const dark=yin.includes(gang.临);
  const detail='寅巳未'.includes(gang.临)?'兼风象':'丑酉'.includes(gang.临)?'兼雨象':'';
  put('T01','合形',join([at(gang),dark?'指阴，雨意，先辨只阴未雨':'指阳，晴意',detail]),body(gang),dark?'雨':'晴');
 }else need('T01','未见天辰位置');
 test('T02',noble,water.includes(noble?.临),'雨意'+(noble?.旬空?'，乘空量或小':''),null,'雨');
 test('T03',dragon,dragon?.临==='寅','龙归庙，晴意',null,'晴');
 test('T04',dragon,home.includes(dragon?.临),'升天，雨意'+(dragon?.临==='辰'?'（《粹言》不含辰）':''),dragon?.临==='申'?'仅合《粹言》升天':'','雨');
 test('T05',tiger,'寅卯'.includes(tiger?.临),'烈风象','寅卯'.includes(tiger?.支)?'只乘寅卯，非临':'','风');
 for(const [id,bs,label] of [['T06','亥子','雨'],['T07','巳午','晴']]){
  const found=[...bs].map(b=>sky[b]).filter(Boolean),fits=found.filter(p=>home.includes(p.临));
  if(fits.length)put(id,'合形',join(fits.map(at))+'，'+label+'意',found.map(body),label);
  else if(found.length<2)need(id,'简盘未见全部'+bs+'落宫');
  else miss(id,join(found.map(at)),found.map(body));
 }
 if(full)put('T08','查法','雨看龙临'+dragon.临+'（'+windDir(dragon.临)+'），风看虎临'+tiger.临+'（'+windDir(tiger.临)+'）',[body(dragon),body(tiger)]);
 else need('T08');
 const dates=[sky.未,sky.子].filter(Boolean);
 if(dates.length)put('T09','查法',join(dates.map(p=>(p.支==='未'?'风':'雨')+'候取'+at(p)+'，下支'+p.临+'，按行可参'+gan(p.临)))+(dates.length<2?'，另一路缺位':''),dates.map(body));
 else need('T09','未见天未、天子所临');
 if(full){
  const birds=rows.filter(lightning),hits=birds.filter(p=>p.临==='卯'||p.支==='卯'||p.遁==='丁');
  if(hits.length)put('T10','旁参',join(hits.map(p=>spot(p)+(p.遁==='丁'?'遁丁':'')))+'，卯丁相遇范围待辨',birds.map(body));
  else miss('T10','未见蛇雀临卯、乘卯或同遁丁',birds.map(body));
 }else need('T10');
 // 候期单独返回。同一支既是水神又遁水干，只占一行。
 const candidates=rows.filter(p=>water.includes(p.支)||['壬','癸'].includes(p.遁));
 const rainDate=p=>({...body(p),取自:join([water.includes(p.支)&&'水支',['壬','癸'].includes(p.遁)&&'水遁']),候干:gan(p.临)});
 const active=candidates.filter(p=>which[p.支]);
 if(active.length)put('T11','查法',join(active.map(p=>(['壬','癸'].includes(p.遁)?p.遁:'')+at(p)+'候'+gan(p.临))),candidates.map(rainDate));
 else if(tr)miss('T11','课传未见亥子或旬遁壬癸',candidates.map(rainDate));
 else need('T11','四上未见，缺三传');
 if(!tr)need('T12','三传未给，不能核定替代条件');
 else if(wet.length&&!wet.some(p=>p.旬空))miss('T12','课传已有非旬空水神，未见旬空亥子',wet.map(body));
 else if(!dragon)need('T12','有替代条件，缺青龙所乘');
 else{
  const b=dragon.支,c='丑子亥戌酉申未午巳辰卯寅'[pos(b)],over=rows.find(p=>p.临===c);
  put('T12','查法',(wet.length?'水神见旬空':'课传无亥子')+'，龙乘'+b+'合'+c+(b==='子'?'':'（类推）')+'。夹注地'+c+'上见'+over.支+'，北海天'+c+'下临'+sky[c].临+(wet.some(p=>!p.旬空)?'，另有实水，不舍本路':''),
   {所见水:wet.map(body),龙:body(dragon),夹注:body(over),北海:body(sky[c])});
 }
 const rainForce=p=>{
  const r=p.支,q=p.支五气,strong=['旺','相'].includes(q),weak=['休','囚','死'].includes(q),checks=fiveRelation(r,day[0])==='克';
  const extra=join([checks&&'克日',fiveRelation(r,upper[0])==='克'&&'克干上',battle(r,p.临)&&(fiveRelation(r,p.临)==='克'?'上克下':'下克上'),...unique(edge(r,p.临).刑向)]);
  const memo=!tr?.includes(r)?'仅课上':strong&&checks?(p.旬空||p.坐空?'旺克日而空，力有疑':'旺相克日，参大雨'):weak&&p.旬空?'休废旬空，参微雨':'';
  return join([at(p)+'，水气'+qi(q),extra,memo]);
 };
 if(wet.length)put('T13','旁参',join(wet.map(rainForce)),wet.map(body));
 else if(tr)miss('T13','课传无亥子，本条不定雨势');
 else need('T13','四上无亥子，三传未给');
 // 神煞与本象并读。见于课传、两类并见、条件已齐分别表达。
 const wind=gather(['月风伯','月风煞'],p=>'寅巳未'.includes(p.支)||p.将==='白虎');
 const thunder=gather(['月雷公','月雷煞','日雷电','月电煞'],p=>p.支==='卯');
 const cloud=gather([],p=>'丑辰未戌寅亥子'.includes(p.支));
 const rain=gather(['月雨师','月雨煞','日雨师'],p=>'亥子丑酉'.includes(p.支)||['青龙','腾蛇','螣蛇'].includes(p.将));
 for(const [id,a,b,one,two,open] of [['T14',wind,thunder,'风','雷','煞动待辨'],['T15',cloud,rain,'云','雨','未定骤雨']]){
  const overlap=a.filter(p=>b.some(q=>q.天===p.天)).map(p=>p.天);
  const detail={[one]:a,[two]:b,兼取同支:overlap};
  const view=xs=>xs.map(p=>p.天+'（'+loc(p.天)+'）').join('、');
  if(a.length&&b.length)put(id,'旁参',one+'见'+view(a)+'，'+two+'见'+view(b)+'，'+(overlap.length?join(overlap)+'同位，':'')+open,detail);
  else if(!full)need(id,'缺月建或将，已知项不足以并看');
  else miss(id,'未核到'+one+two+'两类并见',detail);
 }
 const ding=inUse.filter(p=>p.遁==='丁').map(p=>'旬丁在'+at(p));
 const swift=[...ding,...starList(['月劫煞','日劫煞'])];
 put('T16',swift.length?'旁参':'待考',swift.length?'北海异读，'+join(swift)+'，仅参急猛':'“下真”待考，已知位未见丁劫',swift);
 const fly=stars.干飞符;
 if(known.includes(fly))put('T17','合形','飞符在'+at(sky[fly])+'，有风雨再论来得快',body(sky[fly]));
 else if(tr)miss('T17','飞符在'+fly+'，不入课传');
 else need('T17','飞符在'+fly+'，四上未见，缺三传');
 for(const [id,b,c,label] of [['T18','丑','酉','雨'],['T19','未','寅','风']]){
  const p=sky[b],together=visible(b+c,tr);
  if(p?.临===c)put(id,'合形',at(p)+'，大'+label+'象',{...body(p),亦同传:together},label);
  else if(together)put(id,'旁参',b+c+'同传，《粹言》例，未合正加',body(p));
  else if(p)miss(id,at(p)+'，未加'+c,body(p));
  else need(id,'未知天'+b+'的位置');
 }
 if(!full)need('T20');
 else{
  const p=sky[upper[0]],front=['腾蛇','螣蛇','朱雀','六合','勾陈','青龙'].includes(p.将);
  if(['贵人','天空'].includes(p.将))put('T20','待考','干上乘'+p.将+'，本位或对位不强分',body(p));
  else put('T20','旁参','干上'+p.支+'乘'+p.将+'居贵'+(front?'前，底本风，《粹言》雨':'后，底本雨，《粹言》风'),{干上:body(p),贵:body(noble),顺逆:g.起课资料?.贵法.direction});
 }
 if(!gang){need('T21','未见天辰位置');need('T22','缺罡所临')}
 else if(seasons.includes(gang.临)){
  put('T21','合形',at(gang)+'，四季晴象',body(gang),'晴');
  const seq=ZHI.map((_,i)=>shift(day[1],i)).slice(0,(pos(gang.临)-pos(day[1])+12)%12+1);
  put('T22','查法','北海从日支含当日数 '+seq.join('→')+'，第'+seq.length+'天候晴',{由:day[1],至:gang.临,含今日:seq.length});
 }else{miss('T21',at(gang)+'，非四季');miss('T22','罡未加季，不起此数')}
 const bd=rows.filter(p=>['丙','丁'].includes(p.遁));
 if(!bd.length)need('T23','未见旬遁丙丁所临');
 else put('T23','查法',join(bd.map(p=>p.遁+at(p)+'候'+p.临+'日晴'))+(bd.length===1?'，另一路未见':''),bd.map(body));
 const base={申:'水母',巳:'巽风',卯:'震雷',酉:'兑泽'};
 const items=belongs('申巳卯酉');
 if(items.length){
  const flow=tr?.match(/申[亥子]/)?.[0];
  const link=flow?'，传中申'+(sky.申.将?'乘'+sky.申.将:'')+'生下一传'+flow[1]:'';
  put('T24','旁参',join(items.map(b=>b+'取'+base[b]+'（'+loc(b)+'）'))+link,items.map(b=>body(sky[b])));
 }
 else if(tr)miss('T24','四象未入课传');
 else need('T24','四上未见，缺三传');
 put('T25','查法',full?'详列月、日、干煞和课传旺衰':'仅日支、日干煞，月与将缺',{月建:g.月气?.月建,另排煞位:stars,在课传:starList(Object.keys(stars)),课传:inUse.map(body)});
 const role=unready(g);
 if(role)put('T26','合形',role.说明,{四上:upper,日:day},role.sun?'晴':'雨');
 else miss('T26','四上'+upper+'，不合一四或二三同位且实三课');
 for(const [id,group,label] of [['T27','亥卯未','风'],['T28','寅午戌','热旱'],['T29','巳酉丑','晦'],['T30','申子辰','阴'],['T31',seasons,'土']]){
  if(!tr){need(id,'缺三传');continue}
  const soil=id==='T31';
  if(soil?![...tr].every(b=>seasons.includes(b)):!visible(group,tr)){miss(id,'三传'+tr+'不合此形');continue}
  const name=cards[id].题.slice(0,2),mark=g.看盘索引?.课体?.filter(t=>t.includes(name)||t.includes('游子'));
  const horse=full?shift('午',2*((pos(g.月气.月建)+10)%12%6)):null;
  const details={三传:[...tr].map(b=>body(sky[b])),原盘相关课名:mark};
  if(soil)Object.assign(details,{重复:inPass.length!==3,旬丁入传:inPass.some(p=>p.遁==='丁'),月天马:horse,天马入传:horse?tr.includes(horse):null});
  const view=soil?'皆土，底本晴，北海亦取阴雨':'齐支，取'+label+(id==='T30'?'，《粹言》作雨':'');
  put(id,'合形','三传'+tr+view+'，只核传形',details,soil?'晴':label);
 }
 if(full&&tr){
  const p=sky[first],pair=q=>'戌未'.includes(q.支)&&['白虎','六合'].includes(q.将);
  test('T32',p,'寅卯'.includes(first)&&p.将==='太阴','风雪象，'+(fiveRelation(first,day[0])==='克'?'兼克日':'未克日'));
  const duration=inUse.filter(q=>['青龙','天后'].includes(q.将));
  if(duration.length)put('T33','旁参','雪意已立再看 '+join(duration.map(q=>spot(q)+(water.includes(q.支)&&tr.includes(q.支)?'，'+(q.将==='青龙'?'暂':'久'):'，未乘水入传'))),duration.map(body));
  else miss('T33','龙后不入课传');
  test('T34',p,pair(p),'合《粹言》雪形，仍看寒凝');
  const si=sky.巳,signs=[water.includes(si.临)&&'临水',/^(腾|螣)蛇$/.test(si.将)&&'乘蛇',si.遁==='辛'&&'遁辛'].filter(Boolean);
  if(signs.length||which.巳)put('T35','旁参',spot(si)+(signs.length?'，'+join(signs):'')+'，冬至后与寒凝条件另核',{...body(si),符合:signs});
  else miss('T35','巳在课传外，未会水地、蛇或辛',body(si));
  const wetTr=inPass.filter(q=>water.includes(q.支));
  const ok=wetTr.filter(q=>['玄武','天后','青龙','太阴'].includes(q.将));
  const wars=[];
  for(const q of inPass){
   if(q.神将战!=='无相克')wars.push(q.支+q.将+q.神将战);
   if(battle(q.支,q.临))wars.push(q.支+'临'+q.临+'上下克');
  }
  for(const [a,b] of [[0,1],[1,2],[0,2]])if(battle(tr[a],tr[b]))wars.push('初中末'[a]+'与'+'初中末'[b]+'克');
  const detail={入传水:wetTr.map(body),传中所查克战:wars,范围:'逐传神将、天地及三传两两，未定原句专指哪层'};
  if(ok.length)put('T36','旁参',join(ok.map(spot))+'，'+(wars.length?'查见克战，范围待辨':'所查三层未见克战')+'，另辨寒暖',detail);
  else miss('T36',wetTr.length?'入传亥子未乘四将':'亥子未入传',detail);
  if(!g.起课资料)need('T37','缺月将');
  else if(first===g.起课资料.月将)put('T37','旁参','月将'+first+'发用乘'+p.将+'，参见日色',body(p),'晴');
  else miss('T37','初传'+first+'非月将'+g.起课资料.月将);
 }else{
  for(const id of ['T32','T33','T34','T35','T36','T37'])need(id,!tr?'缺三传与将':id==='T37'?'缺月将':'缺天将');
 }
 return all;
}

// 分题只裁剪展示。按编号可回查未合、缺据和同章异读。
export function readWeather(g,plate,{topic,study,catalog}){
 const tags=pick(topic);
 if(catalog!==undefined&&typeof catalog!=='boolean')throw Error('catalog 只收布尔值');
 if(study!==undefined&&(!Array.isArray(study)||!study.length||study.length>Object.keys(cards).length||study.some(id=>typeof id!=='string'||!Object.hasOwn(cards,id))))throw Error('请按目录给 study 编号数组，如 ["T01","T04"]');
 if(!tags.length&&!study&&!catalog)return {章:'天时',分题:[],可选分题:topics,用法:'选 topic 核盘，或用 study 指定条号。'};
 const all=matchWeather(g,plate);
 const ids=Object.keys(cards).filter(id=>cards[id].分题.some(t=>tags.includes(t)));
 const selected=status=>ids.filter(id=>all[id].状态===status);
 const present=id=>id+' '+cards[id].题+'　'+all[id].盘据;
 const reference=['T14','T15','T25'];
 const display=status=>selected(status).filter(id=>!reference.includes(id)).map(present);
 const caution=[];
 const sides=side=>ids.filter(id=>all[id].取意===side);
 const fair=sides('晴'),wet=sides('雨');
 if(fair.length&&wet.length)caution.push('晴 '+fair.join('/')+' 与雨 '+wet.join('/')+' 并见。先分天色与落雨，无时序依据不排先后。');
 if(ids.includes('T21')&&all.T21.取意&&all.T01.取意)caution.push('T01、T21 都取天辰，一处两读。');
 if(ids.includes('T04')&&all.T04.取意){
  const b=all.T04.细查.天;
  if('巳午'.includes(b))caution.push('T04 与 T07 共用'+b+'临'+plate[b].临+'。龙升天和火在天位取意相反，核这位所乘、月气和入传与否。');
  if(water.includes(b))caution.push('T04 与 T06 共用'+b+'临'+plate[b].临+'，勿将龙、水分作两票。');
 }
 if(ids.includes('T31')&&all.T31.取意)caution.push('T31 同一土传有晴阴异读。');
 if(tags.includes('应期'))caution.push('区分风候、雨候与晴候。先有其事，再看期限和空墓。候期不作发生依据。');
 if(tags.includes('雪'))caution.push('雪先辨寒凝与水气。另核季节、当地条件和冬至界限，不按有雨即有雪推。');
 const summary={章:'天时',分题:tags,用法:'特定加临看全盘，另标课传。合形仅指所列条件，共位不计票，未见不作反断。',合形:display('合形'),旁参:display('旁参'),查法:display('查法')};
 const refs=ids.filter(id=>reference.includes(id)&&['旁参','查法'].includes(all[id].状态));
 if(refs.length)summary.按需查=refs.map(k=>({T14:'T14 风雷类象并见，未定煞动',T15:'T15 云雨类象并见，未定骤雨',T25:'T25 另排煞位与旺衰'})[k]);
 if(tags.includes('雪')&&all.T36.状态==='未合')caution.push('T36 '+all.T36.盘据+'，这一路雪证不足。');
 if(tags.includes('应期')&&tags.includes('晴雨')&&trWaterShared(all))caution.push('T09 与 T11 同取天子时，候支与转出的候干同源。');
 if(caution.length)summary.合看=caution;
 if(!plate)summary.简盘=(g.tr?'只核四上与给定三传，未认证取传。':'只核四上，缺三传。')+'另列日柱可得项。未知宫位、月气、将不补。';
 for(const s of ['缺据','待考'])if(selected(s).length)summary[s]=selected(s);
 if(catalog){
  summary.可选分题=topics;
  summary.目录=Object.fromEntries(Object.keys(cards).map(id=>[id,[cards[id].题,all[id].状态,cards[id].分题]]));
 }
 if(study){
  summary.总论=book.总论;
  summary.研读=Object.fromEntries(unique(study).map(id=>{
   const {行,...card}=cards[id],{取意,...chart}=all[id];
   return [id,{...card,...(book.底本[行]??{定位:['另附旁证']}),本盘:chart}];
  }));
  summary.书目=book.书目;
 }
 return summary;
}

function trWaterShared(all){
 return all.T09.状态==='查法'&&all.T11.状态==='查法'&&all.T11.细查.some(p=>p.天==='子'&&p.兼位.length);
}
