// 日常室和固定室共用。只在查找时读取本室用端，不计算盘面或自动研读。
import {readFileSync} from 'node:fs'
import {inquiryIndex} from './辨用.mjs'
import {functions} from './取类.mjs'
import {plateForRG} from './graph.mjs'
import {readBook,courseNames,courseLink} from './北海课经.mjs'
import {book as 分章} from './会纂六章.mjs'
import {bounds} from './会纂余章.mjs'
const 读=路径=>JSON.parse(readFileSync(new URL(路径+'.json',import.meta.url),'utf8'))
const 别名=读('查用'),库=读('理法关联'),天时=读('会纂天时')
const 篇名=new Map(库.百法.map(t=>[t.法,t.篇名]))
const 称谓={婚姻:'婚恋',贼盗:'失物',选举:'考试'}
const 分问词=题=>[题,...取词(别名.分问[题])]
// 章名和分问各自点查。两者的对读关系只作提示，不用于替解课者选章。
const 章节词=章=>[章,称谓[章],章+'章','会纂'+章+'章',...取词(别名.章名[章])]
const 查章=(章,实查)=>实查?{命令:'分占',补充:{category:称谓[章]??章}}:点查('会纂'+章+'章')
const 提示范围=章=>章==='占讼'?'仅文献对读，不作现实法律判断。':章==='疾病'?'仅文献和盘位对照，不用于医疗判断。':章==='讨债'?'先核有无既定欠款。普通收款可查分问/回款。':章==='贼盗'?'先辨自失和盗事，不据此指人。':章==='选举'?'学习掌握与评选录取分开。':bounds[章]??''
const 对象=值=>值!==null && typeof 值==='object' && !Array.isArray(值)
const 清理=原=>原.normalize('NFKC').toLowerCase().replace(/\s/g,'').replaceAll('螣蛇','腾蛇').replaceAll('元武','玄武').replace(/会篡|汇纂|會纂|會篡|会串/g,'会纂').replace(/(?:大六壬)?(?:指南(?:会纂|汇算|会算)|(?:会纂|汇算|会算)指南)/g,'会纂').replace(/^《会纂》/,'会纂').replaceAll('心境','心镜')
// 简写只解本室条号，不用底本行号猜章。原文、异文和取法与按盘研读共用同一条。
export function articleChapter(id){
 if(typeof id!=='string')return
 if(Object.hasOwn(天时.条目,id))return '天时'
 if(Object.hasOwn(分章.条目,id))return 分章.行文[分章.条目[id].行].章
}
function 条文标识(open){
 if(typeof open!=='string')return open
 const 号=清理(open).replace(/^[ct]/,c=>c.toUpperCase())
 const 章=articleChapter(号)
 return 章?'条文/'+章+'/'+号:open
}
const 去重=数组=>[...new Set(数组)]
const 校验=(成立,信息)=>{if(!成立)throw new Error(信息)}
const 取词=串=>串?串.split('|'):[]
const 点查=关键词=>({命令:'理法',补充:{principle:{terms:[关键词]}}})
const 序号=数=>'第'+数+'法'
const 号词=数=>[序号(数),'第'+数+'条','毕法'+数,'毕法赋'+数,'毕法第'+数+'法','毕法赋第'+数+'法']
// 同题联系只供找讲次，盘据另列。主条及相关词来自课经入口自己的名字表。
const 导航=别名.课经导航
// 本地引擎实见、尚无可靠归篇的标签。避免把较长名称按其中的短词误并。
const 待核原标=new Set(取词(导航.待核原标))
const 课经号=名=>'课经/'+名
function 参读课经(词组){
 const 课名=去重(词组.flatMap(取词)).slice(0,4)
 if(!课名.length)return {}
 return {课经参读:Object.fromEntries(课名.map(k=>[课经号(k),导航.提醒[k]]))}
}
const 数字=表记=>{
 if(/^\d+$/.test(表记))return Number(表记)
 const 字='零一二三四五六七八九'
 if(表记==='一百'||表记==='百')return 100
 if(/^[一二三四五六七八九]$/.test(表记))return 字.indexOf(表记)
 if(/^[一二三四五六七八九]?十[一二三四五六七八九]?$/.test(表记)){
  let [十,个]=表记.split('十')
  return (十?字.indexOf(十):1)*10+(个?字.indexOf(个):0)
 }
 return NaN
}
// 只从明确选择的分题提供参读线索。不从原问、背景或章名补分题。
const 分题对读={
 阳宅:{人宅:['宅况','共住'],修造:['宅况'],家事:['忧家'],损益:['宅况']},
 迁移:{新旧:['宅况','择项'],修造:['宅况']},田蚕:{谷类:['农事'],三传:['农事'],蚕桑:['农事']},
 出行:{动身:['启程']},
 贼盗:{失因:['失物'],寻回:['失物'],应期:['失物']},
 仕宦:{任用:['求职','赴任'],升迁:['升迁'],代理:['差遣'],调动:['调动','差遣'],迁期:['升迁','调动'],留任:['留任']},
 趋谒:{见面:['访人'],请托:['谒求'],呈递:['呈递'],进退:['访人','谒求'],应期:['谒求']},
 买卖:{买入:['买入'],卖出:['卖出'],成交:['成交'],运销:['外销'],旧约:['成交']},
 讨债:{追讨:['追讨'],候款:['候款'],到账:['回款'],早晚:['回款']},
 行人:{归否:['等归'],动身:['等归'],所在:['寻人'],音信:['音信']},
 婚姻:{成婚:['婚议'],婚聘:['婚议'],媒介:['婚议'],持续:['婚后','分离'],再缘:['复合'],关系:['交往','婚议','婚后']},
 选举:{作答:['考试'],评阅:['考试'],名次:['考试'],放榜:['考试','入围','录取'],录取:['入围','录取']}
}
export function chapterHints(章,tags=[]){
 const 指引=别名.同题提示[章]
 if(!指引)return undefined
 const {留意,选读,另辨}=指引
 if(!tags.length||!选读)return {留意}
 const 侧重=另辨&&tags.find(t=>另辨[t])
 const 题=去重(tags.flatMap(t=>分题对读[章]?.[t]??[]))
 const 参读=导航.分题[章]?tags.map(t=>导航.分题[章][t]):题.map(t=>导航.分问[t])
 const 提示={留意:侧重?另辨[侧重]:留意,分题:tags,...参读课经(参读)}
 if(题.length)提示.分问=题.map(x=>'分问/'+x)
 // 多个分题先各取一个，再补充同题选读。没有列入提示的原条仍可按编号查。
 const groups=tags.map(t=>选读[t]).filter(Boolean)
 const 编号=去重([...groups.map(row=>row[0]),...groups.flat()]).slice(0,3)
 const 卡=(章==='天时'?天时:分章).条目
 if(编号.length)提示.章内选读=Object.fromEntries(编号.map(id=>['条文/'+章+'/'+id,卡[id].题]))
 // 单查音信不牵入归程。
 if(章==='行人'&&tags.length===1&&tags[0]==='音信'){
  提示.留意='消息由谁发、谁收到？回信、转告和本人回来分开核实。'
  return 提示
 }
 const {参照机制,毕法}=库.会纂[章]
 提示.参照机制={['机制/'+参照机制]:库.机制[参照机制].结构.join(' · ')}
 提示.书目关联毕法=Object.fromEntries(毕法.map(n=>['毕法/'+n,篇名.get(n)]))
 return 提示
}
function 建索引(){
 const 本象=读('../../15-取象与作用/用端/本象').逐项,单义=读('单义投影')
 const 分题={天时:去重(Object.values(天时.条目).flatMap(t=>t.分题)),...分章.分题}
 const 各章=new Map(Object.keys(分题).map(章=>[章,[]]))
 for(const [编号,条] of Object.entries(天时.条目))各章.get('天时').push([编号,条])
 for(const [编号,条] of Object.entries(分章.条目))各章.get(分章.行文[条.行].章).push([编号,条])
 const 对读=题=>Object.keys(别名.对读).filter(章=>别名.对读[章].includes(题)).map(章=>({
   标识:'会纂/'+章,范围:各章.has(章)?'可核盘':'仅书目',入口:查章(章,各章.has(章))
 }))
 const 卡=new Map(),提要=[]
 const 注册=(标识,名称,短句,词,详情)=>{
   校验(!卡.has(标识),'重复的索引号 '+标识)
   const 词表=去重(词.filter(Boolean).map(清理)).sort((a,b)=>b.length-a.length)
   卡.set(标识,{标识,名称,短句,词表,详情})
   提要.push({标识,名称})
 }
 for(const {题,辨问,据,限制} of inquiryIndex){
   注册('分问/'+题,题,辨问,分问词(题),()=>({辨问,据,限制,可对读:对读(题),...参读课经([导航.分问[题]]),入口:{命令:'辨用',补充:{review:{ask:题}}},位置:'心镜 → 分占',限度:'题名供选择，按原问决定是否适用。'}))
 }
 const 按名=courseNames()
 for(const [名,词组] of Object.entries(按名)){
  const 词=[...词组.flatMap(t=>[t,t+'课',t+'格',t+'卦']),...取词(导航.盘面词[名])]
  注册(课经号(名),名,'北海课经。按讲义核辨格、读法与限度。',词,()=>({
    入口:{命令:'课经',补充:{study:名}}
  }))
 }
 // 书目、章内条号和实际合形分别处理。普通查询不展开原文，也不给失主自动加盗藏分题。
 for(const [章,书目] of Object.entries(库.会纂)){
   const 可核=各章.has(章),条目=各章.get(章)??[],入口=查章(章,可核)
   const 范围=可核?'可核盘':'仅书目',界限=提示范围(章)
   const 摘要=范围+'。'+界限+(可核?分题[章].join('、'):书目.审题)
   注册('会纂/'+章,章+'章',摘要,章节词(章),()=>({
     范围,审题:书目.审题,书目定位:[书目.据,...书目.同名章首],书目关联毕法:书目.毕法,
     ...(可核?{分题:分题[章],条目:条目.map(([编号,条])=>({编号,题:条.题,分题:条.分题})),按章:{命令:'会纂',补充:{chapter:章}}}:{}),
     入口,可对读:(别名.对读[章]??[]).map(题=>'分问/'+题),限度:界限+'章名和关联法号只供找书。'
   }))
   for(const [编号,条] of 条目){
     const 标识='条文/'+章+'/'+编号
     const 入口={命令:'会纂',补充:{chapter:章,study:[编号]}}
     const 行文=章==='天时'?天时.底本[条.行]??{定位:['另附旁证']}:分章.行文[条.行]
     注册(标识,章+' '+编号+' '+条.题,界限+条.分题.join('、'),[编号,条.题,...取词(别名.条文别名[标识]),...条.分题.map(t=>章+t)],()=>({
        章,编号,...行文,分题:条.分题,取法:条.取法,理法:条.理法,变化与限度:条.变化与限度,参读:条.参读,
        书目:章==='天时'?天时.书目:分章.书目,入口,
        限度:界限+'此处只读文献。要核本盘条件，将入口中的补充字段加到同一盘。'
     }))
   }
 }
 for(const 动作 of functions){
   注册('动作/'+动作,动作,'从动作反查哪些盘位可能承担它。',[动作,...取词(别名.动作[动作])],()=>({入口:{命令:'取类',补充:{seek:{action:动作}}},待定:'seek.to 须填有根据的本盘目标位，当前未指定，不能直接执行。',位置:'依用找象',限度:'候选不等于已经认定的人物或动作。'}))
 }
 for(const 法 of 库.百法){
  const {法:号,篇名,法名,异名,条目,审题,据}=法
  const 可查=Object.entries(库.机制).filter(([,条])=>条.毕法.includes(号)).map(([id,条])=>({标识:'机制/'+id,看点:条.结构[0]}))
  注册('毕法/'+号,序号(号)+' '+篇名,审题,[...号词(号),法名,篇名,异名,...条目.map(x=>x.名)],()=>({审题,据,...(异名?{异名}:{}),附条:条目,可再查:可查,入口:点查(序号(号)),限度:'这里只核条目归属。法号、附条与本局实际符合的分支须分别看。'}))
 }
 for(const [id,条] of Object.entries(库.机制)){
  const 标识='机制/'+id
  注册(标识,条.结构.join(' · '),条.倾向,[...条.结构,...条.附条与近义,...条.客体与类象,...条.机制],()=>({...条,入口:点查(条.结构[0]),限度:'这是研究整理，采用与否要另核本盘条件。'}))
 }
 for(const [序,条] of Object.entries(库.期数研读)){
  注册('期数/'+序,序+' '+条.题名,条.辨析,[序,条.题名,...条.别名],()=>({...条,入口:点查(序),限度:'保留原摘意和出处性质，未选择应期或数值。'}))
 }
 for(const 条 of 库.玉连环){
  const 编='玉连环'+条.章
  注册('玉连环/'+条.章,编+' '+条.标题,条.审题,[编,'玉连环第'+条.章+'章',条.标题],()=>({...条,入口:点查(编),限度:'只提供书目与审题线索。'}))
 }
 for(const [名,条] of Object.entries(本象)){
  const 投影=单义[名]||[]
  const 词表=[名,...条.flatMap(x=>x.象义.split('、')),...投影.flatMap(x=>[x.trait,...x.hints])]
  注册('神将/'+名,名,条.slice(0,4).map(t=>t.象义).join('、'),词表,()=>({本象:条,用途线索:投影.map(x=>({据:x.refs,从:x.base,推至:x.trait})),可选入口:点查('壬归类传:'+名),限度:'词语与物性只能帮助查找。用类传须先有取类依据，简盘缺将不补。'}))
 }
 const 入口表=[
  ['看盘','看盘|排盘|原盘|四课三传|十二宫|年命|八门联读','查看盘面、原列课体和核定毕法。只给盘，不加原问。',{命令:'看盘',所需:'仅同一盘，固定室传空对象。'}],
  ['年命','年命|变体门|同盘分人|同课异断|同课同问|本命|行年|命上神|年上神|年命填实|行年解祸|命上|年上神将|填空|空位对读|年命不空|年命救应|年命互救|空神临命','逐人核年、命及上神，分辨本字与空支相同、空神临命和救应所及。',{命令:'年命',所需:'同盘，原问可随。有明确所查天支可选传 focus。'}],
  ['查用','查用|工具目录|找工具','按词发现入口和同盘线索。',{命令:'查用',补充:{lookup:{list:'工具'}}}],
  ['自检','自检|核对清单','核对本室模式及文件。',{命令:'自检',所需:'不传题面或起法。'}],
  ['分占','分占|分类占|按占类','按占类和分题核同盘。',{命令:'分占',所需:'同盘、category 和 topic。只给占类可看分题，查用的会纂目录列出全表。'}],
  ['理法','理法|理器|查理法','按法号、专题或书名查证。',{命令:'理法',所需:'同盘和 principle.terms。'}],
  ['辨用','辨用|辨问','查双方、分问、一宫及条件。',{命令:'辨用',所需:'同盘和 review。按分问查时指定 review.ask。'}],
  ['取类','取类|类神|依用找象','由象看用途，或从动作反查盘位。',{命令:'取类',所需:'同盘与原问，按需传 seek。'}],
  ['关系','关系|关系作用|同对并见','核同盘位置和作用方向。',{命令:'关系',所需:'同一盘。'}],
  ['旁通','旁通|旁通复查','找另一种看法或复查指定盘据。',{命令:'旁通',所需:'同一盘，可加 reading 或 shelf。'}],
  ['心镜','心镜|心镜分占|分问','按原问选分问查辨用。各条据录分别看，不把综合整理全归入一本书。',{命令:'查用',补充:{lookup:{list:'分问'}}}],
  ['会纂','会纂|分占|分类占','lookup.list 选会纂看目录，lookup.open 可直接填 C211 等条号读原文。',{命令:'会纂',所需:'同盘加 chapter 和 topic，或直接给同章 study 编号数组。'}],
  ['毕法','毕法|毕法赋','看盘只报本盘具备的分支，另可按法号或附格名查书。',{命令:'查用',补充:{lookup:{list:'毕法'}}}],
  ['课经','课经|北海课经|北海闲人|北海仙人|课体|课名|课体原标|课经特征|64课经|六十四课经','在查用可按课名、相关格查找，lookup.list 选课经。带盘用课经可核部分形与分支。',{命令:'课经',所需:'给同一盘，可加 study 指定课名。日常室无盘可查书。'}],
  ['三宫','三宫|绛宫|玉堂|明堂','完整盘旁参天亥子丑临仲，与天罡所临同源。',{命令:'辨用',补充:{review:{sangong:true}}}],
  ['试路','试路|转生|制源|中介缺位','指定有依据的三处，核中间人能否传递或制源。',{命令:'辨用',所需:'review.route 的 kind、from、via、to、role、without'}],
  ['本家','本家|本家对读','有具体缺口才查所选宫位。',{命令:'辨用',所需:'review.home 的 mode、at、why'}],
  ['比较','比较|择项|二选一|竞争|两个岗位','仅在各选项都有同一标准的落位依据时比较。',{命令:'辨用',所需:'review.compare 取位与所向见操作.md，不按顺序配位。'}],
  ['换参照','换参照|类推|跨占|换个角度','找另一件事中相似的施受关系。',{命令:'旁通',补充:{shelf:true}}],
  ['制救','救神|救处|制救|德煞|冲墓|合墓|合冲|刑破|一冲多墓','核同对并见、墓的冲合、日德候解、救处复核。',{命令:'关系'}],
  ['课传回看','回看四课|课传回看|一宫|支阴和支上|干阴和干上','看两侧、逐传及同字兼位。',{命令:'辨用'}],
  ['提纲','全逢|回环|丧吊|干支皆败|提纲','核不同组合的取位范围。',点查('提纲')],
  ['壬归','壬归|类传|类阴','复核干支、用传。已经有明确的类神才点查其类传。',点查('壬归')],
  ['异读','两种解释|共用盘据|异读|同源','两种解释已经形成时，比较实际共用的盘据。',{命令:'异读',所需:'随题提供 readings 中的两至四段标注。'}],
  ['应期','应期|何时|什么时候|哪一天|几号|哪天|多久','先辨要定的是哪一个动作，再按需查词。',点查('应期')],
  ['取数','取数|多少钱|多少个|多少分|几分|几件|多少笔','先辨所数对象和单位。',点查('取数')]]
 for(const [名,词,短句,入口] of 入口表)注册('工具/'+名,名,短句,取词(词),()=>({短句,入口}))
 function 读盘(g){
  if(!g)return null
  const 本盘=readBook({},g,plateForRG(g))
  const 原标=本盘.原盘课名?.map(({可查,另查,...词})=>({...词,标识:可查?课经号(可查):null,...(另查?{另查:另查.map(课经号)}:{})}))
  const 另见线索=Object.keys(本盘.盘据线索).map(课经号).filter(id=>!原标?.some(t=>t.标识===id))
  const 课经={...(原标?{原标}:{}),另见线索,...(本盘.同名异说?{同名异说:本盘.同名异说}:{}),
   说明:'原标照录，相关格归篇不等同。另见线索只核局部，未列不作反证。用标识点读。'}
  if(!g.看盘索引)return {提示:'简盘未列毕法赋及原标，不补分支。',课经}
  const 盘列=Object.entries(g.看盘索引.毕法赋).map(([号,分支])=>({标识:'毕法/'+号,分支}))
  return {提示:'毕法只列同盘核定分支，查书不增加命中。',盘列,课经}
 }
 function 查用({lookup={}}={},g){
  校验(对象(lookup)&&Object.keys(lookup).every(x=>['term','open','list','limit'].includes(x)),'lookup 只收 term、open、list、limit。')
  const {term,open,limit=7}=lookup
  const list=typeof lookup.list==='string'&&清理(lookup.list)==='会纂'?'会纂':lookup.list
  校验([term,open,list].filter(v=>v!==undefined).length<=1,'term、open、list 每次只用一项。')
  校验(Number.isInteger(limit)&&limit>=1&&limit<=卡.size,'limit 应是 1 至 '+卡.size+' 的整数。')
  if(open!==undefined){
    const 课词=typeof open==='string'&&open.startsWith('课经/')?open.slice(3).trim():''
    const 对照=课词&&courseLink(课词,g?.tr)
    if(对照?.另查)return {标识:open,名称:课词,归类:对照.归类,另查:对照.另查.map(课经号),入口:{命令:'课经',补充:{study:对照.另查}}}
    const id=对照?.可查?课经号(对照.可查):条文标识(open)
    校验(卡.has(id),'找不到这个标识，请先查词或查目录。')
    const {标识,名称,详情}=卡.get(id)
    if(课词){
     const 书=readBook({study:课词},g,plateForRG(g))
     const {逐传,...条}=书.研读[0]
     const 原标=书.原盘课名?.filter(x=>x.可查===名称||x.另查?.includes(名称))
     return {标识,名称,...(对照.归类?{查词:课词,归类:对照.归类}:{}),...(对照.统一名?{统一名:对照.统一名}:{}),书:书.书,说明:书.说明,...条,...详情(),
      ...(原标?.length?{原标}:{}),...(书.范围?{范围:书.范围}:{}),
      ...(书.同名异说&&['芜淫','解离'].includes(名称)?{同名异说:书.同名异说}:{}),
      ...(名称==='连珠'&&书.联茹对读?{联茹对读:书.联茹对读}:{}),
      ...(逐传?{逐传提示:'无盘用课经查连珠可展开全部逐传，同盘只对读本传。'}:{})}
    }
    const 盘据=标识.startsWith('毕法/')?读盘(g):null
    const 内容=详情()
    // 仅理法表中确知为书号的字段可用这份对照。分问、期数与会纂条号另有各自的编号。
    const 引用=/^(毕法|机制|玉连环)\//.test(标识)?[...内容.据,...(内容.附条??[]).map(t=>t.据)]:[]
    const 书号=Object.fromEntries(Object.entries(库.书号).filter(([k])=>引用.some(s=>s.startsWith(k))))
    const 原盘分支=盘据?.盘列?.find(x=>x.标识===标识)
    return {标识,名称,...内容,...(Object.keys(书号).length?{书号}:{}),...(原盘分支?{原盘所列分支:原盘分支.分支}:{}),...(盘据&&!原盘分支&&标识.startsWith('毕法/')?{原盘提示:'未提供该法分支，不能据此反断。'}:{})}
  }
  const 类型=去重(提要.map(t=>t.标识.split('/')[0]))
  if(list!==undefined){
    校验(类型.includes(list)||typeof list==='string'&&list.startsWith('条文/')&&各章.has(list.slice(3)),'目录可用 '+类型.join('、')+' 或 条文/章名')
    const 条目=提要.filter(t=>t.标识.startsWith(list+'/')).map(t=>{
      if(list!=='会纂')return t
      const 章=t.标识.slice(3)
      return 各章.has(章)?{...t,范围:'可核盘',category:称谓[章]??章,可选分题:分题[章]}:{...t,范围:'仅书目'}
    })
    if(list==='课经')for(const t of 条目)t.可搜=按名[t.名称].slice(1)
    if(list==='工具')for(const t of 条目)t.入口=卡.get(t.标识).详情().入口
    return {目录:list,条目}
  }
  const 盘据=读盘(g),额外=盘据?{原盘索引:盘据}:{}
  if(term===undefined)return {...额外,目录:Object.fromEntries(类型.map(k=>[k,提要.filter(t=>t.标识.startsWith(k+'/')).length])),可按盘核对:[...各章.keys()],用法:'lookup.list 选会纂看占类和分题，用 category 与 topic 调分占。lookup.open 点读标识或条号，lookup.term 查提炼出的术语。'}
  校验(typeof term==='string'&&term.trim()&&term.length<=2000,'须给出非空的查询词。')
  const 上限=limit
  let 词=清理(term)
  const 指名=courseLink(词,g?.tr)
  const 未对上=!指名.可查&&!指名.另查&&(待核原标.has(词)||待核原标.has(词.replace(/[课格卦]$/u,''))||
    盘据?.课经.原标?.some(t=>!t.标识&&!t.另查&&清理(t.原标)===词))
  const 词组=词.split(/[、,，与及或/]/).flatMap(t=>courseLink(t).可查?[t]:t.split('和'))
  const 并查=词组.length>1&&词组.every(t=>courseLink(t).可查)
  const 课语境=并查||/课经|课体|课名|北海[闲仙]人|课传|四课|三传|课象|课格|成格|原标/.test(词)
  const 指定号=new Set()
  词=词.replace(/第([一二三四五六七八九十百0-9]+)(?=[、,，和]第[一二三四五六七八九十百0-9]+[条法])/g,'第$1法')
  if(/^\d{1,3}$/.test(词))词=序号(Number(词))
  词=词.replace(/(?:毕法赋?|第)(?:第)?([一二三四五六七八九十百0-9]+)(?:条|法)/g,(t,n)=>{
    const 号=数字(n)
    if(号>=1&&号<=100)指定号.add('毕法/'+号)
    return ' '
  })
  const 命中=[]
  for(const {标识,名称,短句,词表} of 卡.values()){
    const 类=标识.split('/')[0]
    const 号中=指定号.has(标识)
    const 明指神将=类==='神将'&&(词===名称||词.includes('乘'+名称)||词.includes(名称+'乘')||词.includes('天盘'+名称))
    const 词中=号中?名称.split(' ')[0]:明指神将?名称:词表.find(t=>{
      if(类==='课经'){
        if(未对上)return false
        if(指名.可查)return 名称===指名.可查&&t===词
        if(指名.另查)return 指名.另查.includes(名称)&&t===名称
        if(!词.includes(t))return false
        if(t==='井栏'&&词.includes('井栏关')&&!词.replaceAll('井栏关','').includes(t))return false
        if(/^(自信|不得已|全局|死绝|微服|入墓|出狱|新故|回春|天心|顾祖|富贵|荣华|虎斗|物类|出户|向阳|退间|出三阳|黎明|和美|比用|自任|重审|连珠|绝嗣|合欢|解离|亨通|独足|纯阴|纯阳|闭口|孤寡|求财急取)$/.test(t)&&!课语境)return false
        return true
      }
      if(词===t)return true
      if(['会纂','分问','动作'].includes(类))return false
      if(类==='工具'&&['关系','自检','查用','课体','课名','原盘','看盘','旁通','分占','取类','排盘'].includes(t))return false
      if(类==='条文'&&/^[tc]\d+[a-z]?$/.test(t))return new RegExp('(?:^|[^a-z0-9])'+t+'(?![a-z0-9])').test(词)
      if(类==='工具'&&t==='会纂')return 词.includes('会纂')
      if(类==='工具'&&['毕法','毕法赋'].includes(t))return false
      if(类==='神将')return false
      if(t.length<2)return false
      if(/^(?:玉连环|毕法赋?)\d+$/.test(t))return new RegExp(t+'(?![0-9])').test(词)
      return 词.includes(t)
    })
    if(!词中)continue
    const 明确=号中||词中===词
    const 权=({课经:12,分问:8,动作:7,毕法:6,玉连环:6,工具:5,期数:5,机制:4,神将:3,会纂:各章.has(标识.slice(3))?10:4,条文:11})[类]
    const 名中=词中===清理(名称)
    let 提示=短句
    if(类==='神将'&&!明指神将){
      const 线索=单义[名称].filter(v=>[v.trait,...v.hints].some(s=>清理(s)===词中))
      const 命义=本象[名称].filter(v=>v.象义.split('、').map(清理).includes(词中))
      const 来自=去重([...命义.map(v=>v.象义),...线索.map(v=>v.base+' → '+v.trait)])
      if(!来自.length)continue
      提示='取象线索　'+来自.join('、')+'。还须另核盘位与用途。'
    }
    const 类型分=明确?100:0
    const 次序=类型分+(类==='课经'&&指名.可查?30:0)+(号中||名中?18:0)+权+Math.min(词中.length,8)+(类==='毕法'&&词中.endsWith('格')?15:0)
    命中.push({标识,名称,查到:类==='课经'&&指名.另查?词:词中,提示,次序})
  }
  命中.sort((a,b)=>b.次序-a.次序)
  const 结果=命中.slice(0,上限).map(({次序,...项})=>{
    const {入口,待定}=卡.get(项.标识).详情()
    const 选题=项.标识.startsWith('会纂/')?分题[项.标识.slice(3)]:undefined
    if(项.标识.startsWith('课经/')){
     const 引=courseLink(项.查到,g?.tr)
     const 别称=引.可查===项.名称||引.另查?.includes(项.名称)?引.归类:null
     const {辨格}=readBook({study:项.名称}).研读[0]
     return {...项,提示:辨格,...(别称?{归类:别称}:{}),...(引.统一名?{统一名:引.统一名}:{}),入口}
    }
    const 题外=项.标识.startsWith('分问/')?参读课经([导航.分问[项.名称]]):{}
    return {...项,...题外,...(入口?{入口}:{}),...(待定?{待定}:{}),...(选题?{可选分题:选题}:{})}
  })
  return {...额外,...(未对上?{原标提示:'引擎用名「'+词+'」暂无可靠的北海课经对应，保留原名。'}:{}),可查:结果,共:命中.length,...(命中.length>上限?{其余:命中.length-上限}:{}),
    说明:结果.length?'按词查找。用 lookup.open 点读标识，选定 category 与 topic 再核盘。书目关联不代表本盘命中。':'未找到对应词，可换用分问题名、课名、动作或法号。'}
 }
 return 查用
}


let 索引
export function lookup(job,g){
 索引??=建索引()
 return 索引(job,g)
}

// 入口之间只互指，不运行另一种解法。原问不自动选章、分题、位置或研读编号。
export function relatedQuestions(提示){
 const ask=(提示?.分问??[]).map(x=>x.slice('分问/'.length))
 return ask.length?{同题可查:{命令:'辨用',可选分问:ask,用法:'按原问选一项填 review.ask。各看出处，共用盘据不叠加。'}}:{}
}
export function otherEntries(terms,unknown){
 const rows=[]
 for(const term of terms){
  const found=lookup({lookup:{term,limit:12}}).可查
  const choices=found.filter(t=>{
   if(unknown.includes(term)&&t.标识.startsWith('毕法/'))return true
   if(t.标识.startsWith('课经/')&&courseLink(term).另查?.includes(t.名称))return true
   return 清理(term)===t.查到&&(/^(分问|会纂|条文|动作|课经)\//.test(t.标识)||unknown.includes(term))
  })
  if(choices.length)rows.push({词:term,可选:choices.slice(0,5).map(t=>t.标识)})
 }
 return rows.length?{另查:{命令:'查用',用法:'用 lookup.open 点读标识。未收词仅指当前理法目录。',分列:rows}}:{}
}
