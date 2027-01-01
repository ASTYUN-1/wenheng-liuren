// 六章只核盘位。分题提示、读法和异文从同一份逐句表取得。
import {readFileSync} from 'node:fs';
import {element,growth,kin,fiveRelation as rel,seasonal} from '../../../tools/liuren-deterministic.mjs';
export const extra=JSON.parse(readFileSync(new URL('会纂财讼.json',import.meta.url),'utf8'));
export const reminders={
 仕宦:'先分获荐、任命、赴任、暂摄与能否久任。逐人看命年上承何神，不用官鬼一字定升降。',
 趋谒:'问见面、递到、允诺、办成分别取证。贵人也可指所处条件，不能据此补出中间人。',
 求财:'先说是新求一笔、长久生计，还是收回旧欠。财入课传以后还要看流向。仅供文献对照。',
 买卖:'北取干买支卖，先标明问者在哪边。谈妥、交割、盈亏与收到钱分别核。仅供文献对照。',
 讨债:'先定谁去催、谁在等。原有债务、愿还、能付、到账分看。Q和北所对位置未见独章，Y、B及北他章为旁证。仅供文献对照。',
 占讼:'先辨对讼或公讼。C日为己与Q、J日为客并存，主客不明时保留双读。仅供文献研读，不据古象判断现实输赢、刑罚或期限。'
};
export function matchExtra(ch,ctx){
 const {g,full,life,allLife,under,on,gen,by,star,spot,where,inSet,empty,hollow,flags,view,
   test,read,need,noLife,noTr,list,uniq,delta,step,stage,at,both,pair,relation,group,feed,over,
   first,last,ding,stem,year,month,sun,si,mi,horse,salary,de,noble,curtain,dragon,tiger,cloth,bird,black,
   state,grave,birth,strides,wheels,road,rev,still,tri,info,known,H}=ctx;
 const {day,upper:h,tr:t}=g,[a,c]=day,[b,,d]=h,[i,m,l]=t??'';
 const k=x=>kin(a,x), select=r=>known.filter(x=>k(x)===r);
 const cash=select('妻财'),ghost=select('官鬼'),parent=select('父母'),child=select('子孙'),peer=select('兄弟');
 const forms=g.看盘索引?.课体??[],named=re=>forms.some(x=>re.test(x));
 const missing='缺十二宫或乘将', combo=list([!full&&missing,!allLife&&noLife]);
 const whole=(id,fn)=>full?fn():need(id,missing);
 const via=(id,fn)=>t?fn():need(id,noTr);
 const loc=x=>list([spot(x),where(x)]),brief=x=>k(x)+spot(x);
 const layers=life.map(({id,x,u})=>({位:id,本支:x,上神:brief(u),对本位:relation(u,x),对日:relation(u,a),
   兼:list([u===year&&'岁',u===month&&'建',u===sun&&'月将',u===curtain&&'幕贵',u===first&&'旬首'])}));
 const two={两上:relation(b,d),各临:[relation(b,a),relation(d,c)],交看:[relation(b,c),relation(d,a)],支上:spot(d),干上:spot(b)};
 const cross={...two,干寄:H,支上对寄:relation(d,H),干上对支:relation(b,c),支方看干上:kin(c,b),干方看支上:k(d)};
 const lows=[a,b,c,d],outflow=lows.every((x,j)=>feed(x,h[j])),closed=at(last,first);
 const stages=()=>[...t].map(x=>brief(x)+'·日见'+state(x));
 const push=()=>[strides(1)&&'进茹',strides(11)&&'退茹',strides(2)&&'顺间',strides(10)&&'逆间'];
 const squeeze=(x,y,v)=>x!==y&&[x,y].every(z=>[step(v,-1),step(v,1)].includes(z));
 const yang=x=>delta('子',x)%2===0,shade=xs=>[...xs].every(yang)?'全阳':[...xs].every(x=>!yang(x))?'全阴':'阴阳杂';
 const color={四上:shade(h),三传:t?shade(t):noTr};
 const favors=()=>[squeeze(i,l,b)&&'初末夹干上'+b,noble&&squeeze(i,l,noble)&&'初末夹贵'+noble];
 const trCash=t&&[...t].every(x=>k(x)==='妻财');
 const pay=()=>[trCash&&over(b,a)&&'传财生干上鬼'+spot(b),trCash&&over(d,a)&&'传财生支上鬼'+spot(d)];
 const support=()=>feed(l,i)?list([k(i)==='官鬼'&&k(l)==='妻财'&&'末财生初鬼',k(i)==='父母'&&k(l)==='官鬼'&&'末鬼生初父',k(i)==='妻财'&&k(l)==='子孙'&&'末子生初财']):'';
 const terms=()=>({三传:stages(),末初:relation(l,i),末中:relation(l,m),中初:relation(m,i)});
 const late=()=>hollow(i)&&hollow(m)&&!hollow(l);
 const lastGood=()=>late()&&(k(l)==='妻财'||l===birth||l===de)&&'初中空陷，末实'+brief(l)+list([l===de&&'德',l===birth&&'长生']);
 const attack=()=>over(under(i),i)&&over(i,gen(i));
 const battle=()=>({地对初:rel(under(i),i),初对将:rel(i,gen(i)),将本行:gen(i)+element(gen(i)),初:spot(i)});
 const seal=()=>[at('戌','亥')&&'戌加亥',at('辰','寅')&&'辰加寅'];
 const net=b===step(H,1)&&d===step(c,1);
 const growthOn=x=>growth(x,under(x));
 const four=full?info.四柱.map(x=>x[1]):[];
 const noblePair=[noble,curtain],clamp=()=>[['干寄',H],...life.map(r=>[r.id,r.x])].filter(([,v])=>squeeze(noble,curtain,v));
 const warrens=()=>({鬼:view(ghost),父:view(parent),子:view(child),命年:layers});
 const relief=()=>ghost.flatMap(y=>[...child.map(x=>brief(x)+'制'+brief(y)),...parent.map(x=>brief(y)+'生'+brief(x)+'生'+a)]);
 const same=xs=>xs.map(x=>({位:brief(x),临地:growthOn(x),日见:state(x),时令:month?seasonal(x,month):'缺月建'}));
 const meet=()=>({末:spot(l),合支:step('丑',-delta('子',l))});
 const listed=x=>list([spot(x),...life.flatMap(r=>[r.x===x&&r.id+'本位',r.u===x&&r.id+'上'])]);
 if(ch==='仕宦'){
  const offices=full?[salary,dragon,cloth,noble].filter(Boolean):[];
  read(186,'干上'+b+state(b)+'，支上'+d+growth(c,d)+'，官鬼位'+(view(ghost)||'未见')+(list(pay())?'，'+list(pay())+'，先查有无官可催':'')+(!full?'，禄龙常贵缺':''),
   {...two,禄龙常贵:offices.map(loc),传财生上鬼:pay().filter(Boolean),官:ghost.map(x=>list([brief(x),x===year&&'岁',x===month&&'建',x===sun&&'月将',x===first&&'旬首']))});
  via(187,()=>test(187,[...favors(),color.四上==='全阳'&&color.三传==='全阳'&&'四上三传全阳'],{...color,初末:i+l,干上:b,贵:noble},null,full?null:'贵未核'));
  via('187a',()=>test('187a',[feed(i,m)&&feed(m,l)&&'初生中生末',feed(l,m)&&feed(m,i)&&'末生中生初',over(i,m)&&over(m,l)&&'初克中克末',over(l,m)&&over(m,i)&&'末克中克初'],terms()));
  via(188,()=>test(188,push().slice(2),stages()));
  whole('188a',()=>test('188a',[attack()&&'地克初、初克将',...[de,salary].filter(x=>at(x,'亥')).map(x=>list([x===de&&'德',x===salary&&'禄'])+'临亥'+spot(x))],battle()));
  whole(189,()=>test(189,[over(tiger,a)&&'虎鬼'+loc(tiger),d===salary&&'禄临支'+(b===horse?'且干上驿马，另论':''),
   net&&'两上各乘前辰',inSet(ding)&&'旬丁入课传'+spot(ding)],{禄:spot(salary),马:spot(horse),丁:spot(ding),虎:loc(tiger),两上:b+d}));
  whole(190,()=>test(190,[at('戌','亥')&&'魁度天门',at(noble,'寅')&&'贵临寅'],{贵:spot(noble),戌:spot('戌')}));
  whole(191,()=>test(191,['卯酉'.includes(under(noble))&&'贵临'+under(noble),over(bird,a)&&'雀乘鬼'+loc(bird)],
    {贵:spot(noble),贵路:road,四上:[...h].map(x=>{const n=road==='顺行'?delta(noble,x):delta(x,noble);return gen(x)+x+(n===0?'居中':n<=5?'前':'后')})}));
  const six={两上:[brief(b),brief(d)],三传:t?stages():noTr,命年:layers,待核:g.年命待核};
  if(!life.length)need('191a','缺年命，上神不能代填',six);
  else read('191a',list([...layers.map(x=>x.位+x.本支+'上'+x.上神+x.兼),combo,!t&&noTr]),six);
  whole(192,()=>test(192,[dragon,cloth].flatMap(x=>[hollow(x)&&spot(x)+'空陷',over(x,under(x))&&spot(x)+'克下',over(under(x),x)&&spot(x)+'受下克']),
   [dragon,cloth].map(x=>({乘神:spot(x),对下:relation(x,under(x)),旬丁对乘神:relation(ding,x),丁火对乘神:rel('丁',x)}))));
  whole(193,()=>read(193,[dragon,cloth].map(x=>spot(x)+'对干'+rel(x,a)+'，依夹注取'+(['克','生','比和'].includes(rel(x,a))?'内':'外')).join('、'),{城吏:['申','寅'].map(spot),初对干:relation(i,a)}));
  whole('193a',()=>read('193a','由寄'+H+'数至龙'+dragon+'得'+(delta(H,dragon)+1)+'，由支'+c+'数至龙得'+(delta(c,dragon)+1),{干年:delta(H,dragon)+1,支月:delta(c,dragon)+1,龙:spot(dragon)}));
 }
 if(ch==='趋谒'){
  read(167,'两上'+relation(b,d)+'，四上'+color.四上+'，三传'+color.三传,{...two,...color});
  const home=under(H);
  if(home)read(168,'守看'+relation(b,a)+'，往看寄'+H+'所临'+relation(home,a)+(outflow?'，四下生上':''),{干上:spot(b),干寄:spot(H),逐课:lows.map((x,j)=>relation(x,h[j]))});
  else need(168,'缺游干落处',{干上:spot(b),四下生上:outflow});
  test('168a',[...wheels(),salary===b&&'禄临干'+spot(b),state(b)==='帝旺'&&'旺临干'+spot(b)],{三传:tri,干上:spot(b),退路:'按题另核'},null,list([!full&&'禄缺',!t&&noTr]));
  test(169,[t&&hollow(i)&&!hollow(l)&&'初空陷末实'+brief(l)+'，吉另核',closed&&'旬尾加首',...seal()],{三传:tri,首尾:first+last},null,full?null:missing);
  via(170,()=>test(170,[...favors(),still&&'伏吟'],{初末:i+l,干上:b,丁:spot(ding),日马:spot(horse)},null,full?null:'贵未核'));
  if(!curtain||!full)need('170a','缺昼夜二贵');
  else test('170a',[noblePair.every(x=>over(under(x),x))&&'二贵皆受下克',...noblePair.flatMap(x=>[hollow(x)&&spot(x)+'空陷',pair(x,under(x))&&spot(x)+'合地',pair(x,b)&&x+'合干上',group(t)&&t.includes(x)&&x+'入传局',...life.filter(r=>pair(x,r.u)).map(r=>x+'合'+r.id+'上'+r.u)])],{二贵:noblePair.map(x=>[spot(x),relation(under(x),x)]),命年:layers},null,allLife?null:noLife);
  whole(171,()=>read(171,'德阴'+relation(on(de),a)+'，雀阴'+relation(on(bird),a)+'，末合'+meet().合支,{德:spot(de),德阴:spot(on(de)),雀:spot(bird),雀阴:spot(on(bird)),...meet()}));
  whole('171a',()=>test('171a',[i==='卯'&&'申酉'.includes(under(i))&&hollow(i)&&'卯发用临申酉空陷',named(/昴星/)&&[...t].some(x=>['腾蛇','白虎'].includes(gen(x)))&&'昴星蛇虎入传'],{课体:forms,三传:tri}));
 }
 if(ch==='求财'){
  const facts=cash.map(x=>({财:spot(x),阴:on(x)?brief(on(x)):'缺位',坐:k(under(x))+under(x),遁:empty(x)?'旬空':k(stem[x])+stem[x]}));
  test(196,[...pay(),...cash.flatMap(x=>[on(x)&&over(on(x),a)&&x+'财阴见鬼'+on(x),over(under(x),a)&&x+'财坐鬼'+under(x),!empty(x)&&over(stem[x],a)&&x+'财遁鬼'+stem[x]])],
   {...two,逐财:facts,鬼:view(ghost)},cash.length?'见财'+view(cash):null,list([!full&&'阴神仅核已知',!t&&noTr]));
  const unit=t&&group(t)?element([...t].find(x=>'子午卯酉'.includes(x))):null;
  const feedCash=unit&&k(unit)==='子孙'&&[b,d].filter(x=>k(x)==='妻财'&&feed(unit,x));
  test('196a',[salary===d&&feed(d,c)&&'禄临支受脱',feedCash?.length&&'三合脱局'+unit+'生两上所见财'+feedCash.join('')],
   {三传:t,合局:unit,两上:view([b,d]),禄:spot(salary)},null,list([!t&&noTr,!full&&'禄未核']));
  via(197,()=>test(197,[over(a,i)&&over(i,m)&&over(m,l)&&'干克初克中克末',k(i)==='妻财'&&feed(l,m)&&feed(m,i)&&'末生中生初财'],terms()));
  test('197a',[trCash&&'传全财',k(b)==='兄弟'&&'干上兄弟',t&&[...t].every(x=>k(x)==='兄弟')&&'传全兄弟',k(c)==='兄弟'&&'干支同气'],{父:view(parent),财:view(cash),比:view(peer)},null,t?null:noTr);
  test('197b',[t&&support()==='末子生初财'&&support(),b===c&&'支临干寄',d===H&&'干寄临支'],{...two,三传:tri},null,t?null:noTr);
  const home=under(H);
  test(198,[t&&lastGood(),home&&k(home)==='妻财'&&(over(b,a)||feed(a,b))&&'干上克脱，寄'+H+'临财'+home],
    {三传:tri,干上:brief(b),游干:spot(H)},null,list([!t&&noTr,!full&&'德或游干未核']));
  whole('198a',()=>test('198a',[i==='辰'&&at(i,'寅')&&'辰加寅发用',i==='戌'&&at(i,'亥')&&'戌加亥发用',
    (pair(noble,under(noble))||feed(under(noble),noble))&&'贵坐生合'+spot(noble),...cash.filter(x=>hollow(x)||growthOn(x)==='墓').map(x=>spot(x)+'临'+growthOn(x))],{贵:spot(noble),财:same(cash)}));
  const crack=x=>'巳丑酉'[delta('子',x)%3];
  test(199,[cash.includes(crack(c))&&'日破碎入财'+crack(c),month&&cash.includes(crack(month))&&'月破碎入财'+crack(month)],
   cross,'交看'+relation(b,c)+'、'+relation(d,a)+'，支上对寄'+relation(d,H),list([!month&&'缺月建',!t&&noTr]));
  read('199a','旬丁居'+brief(ding)+'，丁火对日为'+k('丁')+'，日马'+brief(horse),{日干:a,课传见丁:inSet(ding),课传见日马:inSet(horse),三传:t??noTr});
  const kept=t?[...t].filter(x=>!hollow(x)):[];
  test(200,[unit&&k(unit)==='官鬼'&&kept.length===1&&k(kept[0])==='妻财'&&'鬼局仅余实财'+kept[0],...cash.flatMap(x=>[growthOn(x)==='绝'&&x+'财临绝',state(x)==='绝'&&x+'日绝作财'])],
    {合局:unit,传实:kept,财:same(cash)},null,t?null:noTr);
  whole('200a',()=>{
   const happy='戌丑辰未'[si];
   test('200a',[k(black)==='妻财'&&'玄财'+spot(black),k(i)==='妻财'&&attack()&&'财发用内战',happy===dragon&&'龙乘天喜'+spot(happy),parent.includes(happy)&&'父母天喜'+spot(happy)],{...battle(),天喜:spot(happy)});
  });
  test(201,[named(/三奇|六仪|昴星/)&&forms.join('、'),wheels()[1],closed&&'旬尾加首'],{首尾:first+last,课体:forms},null,full?null:'课体及首尾临位未核全');
  via('201a',()=>test('201a',[net&&'两上乘前辰',b===grave&&'日墓覆干',still&&'伏吟',...seal()],meet(),'末合候支'+meet().合支,full?null:missing));
 }
 if(ch==='买卖'){
  read(204,'买方干上对支'+relation(b,c)+'，卖方支上对干'+relation(d,a)+'，对干寄'+relation(d,H),cross);
  via('204a',()=>test('204a',[support()],terms(),feed(l,i)&&'末生初，另辨所助'));
  const seats=[[b,growth(c,b)],[d,state(d)],[b,state(b)],[d,growth(c,d)]];
  test('204b',[seats[0][1]==='帝旺'&&seats[1][1]==='帝旺'&&'两上互旺',seats.some(([,s])=>['死','墓','绝'].includes(s))&&'两上互乘或各乘死墓绝',
    cash.includes(grave)&&'财兼日墓'+grave],{互乘:seats.slice(0,2),各乘:seats.slice(2),关神:'另核'},null,t?null:noTr);
  const old=year&&step(year,-1),live=star('月生气');
  test(205,[t&&lastGood(),old&&old===live&&'病符兼月生气'+spot(old)],{三传:tri,病符:spot(old),月生气:spot(live)},null,list([!full&&'岁月德未核',!t&&noTr]));
  if(!full||!curtain)need('205a','缺二贵或禄');
  else test('205a',[...clamp().map(([id,x])=>'二贵'+noble+curtain+'夹'+id+x),b===salary&&(state(b)==='帝旺'||a==='己')&&'旺禄临干'+spot(b)],
   {二贵:noblePair.map(spot),本位:life.map(r=>r.id+r.x),禄:spot(salary)},null,allLife?null:noLife);
  whole(206,()=>test(206,[at(noble,'亥')&&'贵登天门',at('戌','亥')&&'魁度天门',attack()&&'初传内战',over(gen(i),i)&&over(i,under(i))&&'初传外战候式'],battle()));
  whole('206a',()=>test('206a',[k(dragon)==='父母'&&'龙乘父母'+spot(dragon),dragon===live&&'龙乘月生气', ['妻财','父母'].includes(k(cloth))&&'太常乘'+brief(cloth)],{龙:brief(dragon),常:brief(cloth),生气:spot(live)}));
  whole(207,()=>test(207,[...[dragon,by('六合')].filter(x=>'寅卯'.includes(x)).map(spot),day==='己未'&&t==='酉酉酉'&&'独足，另核秋昼或酉将',
    over(tiger,a)&&'虎鬼'+spot(tiger),named(/九丑/)&&'九丑'],{月建:month,月将:sun,贵法:info.贵法,酉:spot('酉'),课体:forms}));
  test('207a',[closed&&'闭口'+brief(last),outflow&&'四下生上',wheels()[1],full&&four.every(x=>h.includes(x))&&'四建在四上'+(uniq(four).length<4?'有重字':'')],{四建:four,两上:b+d,首尾:first+last},null,full?null:missing);
  via(208,()=>test(208,[...push(),trCash&&'三传皆财'],{...color,传:stages(),父:view(parent)}));
  test('208a',[...cash.filter(x=>hollow(x)||['死','绝'].includes(growthOn(x))).map(x=>spot(x)+'临'+growthOn(x)),peer.length>1&&'比肩多支'+view(peer)],{财:same(cash),比:view(peer)},null,t?null:noTr);
 }
 if(ch==='讨债'){
  read(211,'往讨干我，静候支我。两上'+relation(b,d)+'，支上'+spot(d),{...two,往讨:[relation(b,d),relation(b,c)],已催静候:[relation(d,b),relation(d,a)],所据:'Y636-638、1457，依题先定'});
  read('211a',list(['财'+(view(cash)||'所给处未见'),!allLife&&noLife,!t&&noTr]),{日财:same(cash),两上:view([b,d]),命年:layers,另查:'实际受款人及债务是否已成立'});
  read(212,'交看'+relation(b,c)+'、'+relation(d,a)+'，三传'+(t?view(t):noTr),{...cross,制化:relief(),...warrens()});
  via('212a',()=>test('212a',[!hollow(i)&&hollow(m)&&'初实中陷',lastGood()||(late()&&'初中空陷末实'+brief(l)),support()&&support()+'，初'+flags(i)],terms(),null,full?null:'日德未核'));
  whole(213,()=>{
   const ys=step(year,6),ms=step(month,6);
   test(213,[...[tiger,by('腾蛇'),dragon].filter(x=>over(x,a)).map(x=>loc(x)+'克日'),inSet(ys)&&'岁破入课传'+spot(ys),inSet(ms)&&'月破入课传'+spot(ms)],{岁破:spot(ys),月破:spot(ms),青龙:loc(dragon),命年:layers});
  });
  via('213a',()=>test('213a',pay(),{两上:[brief(b),brief(d)],三传:stages(),制化:relief(),命年:layers},trCash&&'传皆财，未见两上鬼'));
 }
 if(ch==='占讼'){
  const hook=by('勾陈'),snake=by('腾蛇'),blade=salary&&step(salary,1);
  read(216,'先动为客、后应为主。'+(t?'初对干'+relation(i,a)+'，初对支'+relation(i,c):noTr),{...two,上克下:[over(b,a),over(d,c)],分歧:'C日为己，Q、J日为客。公讼另辨'});
  whole('216a',()=>read('216a','勾乘'+spot(hook)+'遁'+(stem[hook]??'空')+'，虎乘'+spot(tiger)+'遁'+(stem[tiger]??'空'),{勾乘木:element(hook)==='木',勾遁木:['甲','乙'].includes(stem[hook]),虎遁壬:stem[tiger]==='壬',虎刃:tiger===blade,禄前刃:blade}));
  test(217,relief(),warrens(),ghost.length&&'鬼'+view(ghost)+'，所给位置未见父子',t?null:noTr);
  read('217a','两上'+relation(b,d)+'，干见'+state(b)+'，支见'+growth(c,d),two);
  test(218,[...[...ghost,...parent,...child].filter(hollow).map(brief),inSet(grave)&&'日墓'+spot(grave)],{...warrens(),日墓:grave,月气:month?seasonal(grave,month):'缺月建'},null,t?null:noTr);
  via('218a',()=>test('218a',[over(i,m)&&over(m,l)&&over(l,a)&&'初克中克末克干',full&&attack()&&'发用内战'],{三传:tri,...(full?battle():{})},null,full?null:missing));
  via(219,()=>test(219,[support(),rev&&road==='逆行'&&'传逆贵逆'+(strides(10)?'兼逆间':'')],{...terms(),贵路:road},strides(10)&&'逆间',full?null:'贵路缺'));
  whole('219a',()=>test('219a',[at(noble,'寅')&&'贵临寅',at('辰','寅')&&'辰临寅',over(tiger,a)&&tiger===horse&&'虎鬼日马'+spot(tiger)],{贵:spot(noble),寅上:on('寅'),虎:spot(tiger),日马:horse}));
  whole(220,()=>read(220,[bird,hook].map(x=>loc(x)+'对日'+rel(x,a)).join('、'),{朱雀:brief(bird),勾陈:brief(hook),命年:layers}));
  whole(221,()=>test(221,[i===tiger&&l===snake&&'初虎末蛇',i==='午'&&at(i,'辰')&&'午加辰发用'],{三传:tri,午:spot('午')}));
  whole('221a',()=>test('221a',[over(bird,year)&&'雀'+bird+'克太岁'+year,snake===grave&&at(snake,'巳')&&'日墓乘蛇临巳'],{蛇:spot(snake),墓:grave,雀:spot(bird),岁:year}));
  whole(222,()=>test(222,[inSet(ding)&&'旬丁'+spot(ding),inSet(blade)&&'禄前刃'+spot(blade),sun===dragon&&where(sun)&&'月将青龙临'+where(sun)],
   {粹言丁刃同在两上:ding===blade&&[b,d].includes(ding),月将:spot(sun),龙:spot(dragon),月生气:spot(star('月生气')),命年:layers,支上:d},null,allLife?null:noLife));
  whole('222a',()=>{
   const pardon='寅午申子'[si],grace='戌丑辰未酉卯子午寅申巳亥'[mi];
   // 不混用异法。合形沿用北注，异表列在细查，不能把课例反填为默认规则。
   const six=step('未',2*mi),table='戌丑辰未卯酉子午亥寅巳申'[mi],stemP='戊甲戊甲'[si];
   const alt={大全六阴位:listed(six),大全月表:listed(table),天赦干支:stemP+pardon,本旬所遁:(stem[pardon]??'空')+pardon,遁支同合:stem[pardon]===stemP};
   test('222a',[pardon,grace].flatMap((x,j)=>[(inSet(x)||life.some(r=>[r.x,r.u].includes(x)))&&(j?'皇恩':'天赦')+listed(x)]),{北天赦:listed(pardon),北皇恩:listed(grace),异法:alt},null,allLife?null:noLife);
  });
  test(223,[both('卯','戌')&&'卯戌相加',t&&'巳酉'.includes(i)&&both('巳','酉')&&'巳酉相加发用',...wheels(),outflow&&'四下生上'],{三传:tri,两上:b+d,首尾:first+last},null,list([!full&&'相加未核全',!t&&noTr]));
  whole(224,()=>test(224,[[hook,tiger].every(x=>inSet(x)&&over(x,a))&&'勾虎入课传同克日',
    year===noble&&feed(noble,a)&&'岁乘贵生日'+spot(noble),year===noble&&a==='己'&&noble==='申'&&'己日申岁贵为长生，非五行相生'],
   {勾虎:[hook,tiger].map(brief),贵:spot(noble),岁:year,日见:state(noble)}));
  via(225,()=>{
   const atStop=x=>({支:x,上字:on(x)??'缺宫'}),end=step(l,6),abs=ghost.map(x=>({鬼:x,...atStop(stage(x,'绝'))}));
   read(225,'末冲'+end+'，其上'+(on(end)??'未给')+'，课传鬼绝'+(list(abs.map(x=>x.鬼+'绝于'+x.支))||'无可列'),{鬼绝:abs,末冲:atStop(end),三传:tri});
  });
 }
}
