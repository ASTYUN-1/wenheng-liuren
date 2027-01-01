// 只用本次盘。类三传另列，绝不改写原传。原书 R 为本地《壬归》文本 LF 行。
import {ZHI,GENERALS,HOMES,kin,fiveRelation} from '../../../tools/liuren-deterministic.mjs';
import {hand} from '../../09-旺衰与全局/07-六位结构/六位.mjs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';
import {edge} from './关系作用.mjs';

const pair=(a,b)=>{
  const r=edge(a,b);
  return {从:a,向:b,五行:r.五行,并见:r.并见.filter(x=>x!=='刑'),刑向:r.刑向};
};
export const rgTerm=w=>/^(?:壬归|壬归类传[：:].+)$/.test(w.trim());
export function rgView(g,raw,plate){
  const terms=raw.map(w=>w.trim()).filter(rgTerm);
  if(!terms.length)return undefined;
  const names=[...new Set(terms.filter(w=>w!=='壬归').map(w=>w.slice(5).trim().replace(/^天乙$/,'贵人').replace(/^元武$/,'玄武').replace(/^螣蛇$/,'腾蛇')))];
  if(names.some(s=>!GENERALS.includes(s)&&!ZHI.includes(s)))throw Error('壬归类传：后接一个明确的天将名或天盘单支，不代取。');
  const [A,C]=g.day,[B,E,D,F]=g.upper;
  const step=(ZHI.indexOf(B)-ZHI.indexOf(HOMES[A])+12)%12;
  const above=x=>ZHI[(ZHI.indexOf(x)+step)%12];
  const under=x=>ZHI[(ZHI.indexOf(x)+12-step)%12];
  const transfer=(a,b,c)=>({本位:a,阳:b,阴:c,阳对本:pair(b,a),阴对阳:pair(c,b),阴对本:pair(c,a)});
  const result={本传:g.tr,四课对待:{干侧:transfer(A,B,E),支侧:transfer(C,D,F),支上对干:pair(D,A),支阴对干:pair(F,A),
    提醒:'R323、409–415。先按原问定谁取谁与。扣门、见闻与投宿等题日辰所指会改变。'},
    读法:'R933–937：先说明类为何可取。以类将所乘天支或明确指定的天支为类初，循本宫两次取上。另按日干与类初各算六亲。不是起另一盘，不按有利与否选起点。'};
  const he=(x,y)=>edge(x,y).并见.includes('六合');
  const fd=fiveRelation(F,D);
  result.四课对待.支阴复核={
    生合受制:fiveRelation(D,A)==='生'&&he(D,A)&&fd==='克',
    撮合候选:['生','比和'].includes(fd)&&he(F,A),
    阴阳同支:F===D,
    条件:'R413 人我对待。生合按兼生兼六合试读，日干以寄宫论合。前者问愿帮能否做，后者另核居间者；同支不凭空添人，两式不互为否定。'};
  if(g.tr){
    const [u,m,e]=g.tr, yin=above(u);
    const endpoints=[hand(A,u),hand(A,e)];
    const family=tripleFamilies.find(([s])=>[...s].every(z=>g.tr.includes(z)));
    result.用传复核={用阴:yin,中是用阴:m===yin,用对干:pair(u,A),用阴对用:pair(yin,u),中对用:pair(m,u),末对用:pair(e,u),末对中:pair(e,m),末对干:pair(e,A),
      日见初末:endpoints,三合齐支:family?.[0]??null,
      要问:'R425 先问用助谁、阻谁，再看用阴。R220末制初不等于末制中。R190、427首尾生墓与三合齐支分查，另核末将旺衰。'};
  }
  if(!names.length){result.提示='要比较类传，可在 principle.terms 加 壬归类传:青龙 或 壬归类传:申。未指定时不遍搜取吉。';return result}
  const groups=new Map(),pending=[];
  for(const s of names){
    const t=ZHI.includes(s)?s:Object.values(plate??{}).find(x=>x.将===s)?.支;
    if(!t){pending.push(s);continue}
    if(!groups.has(t))groups.set(t,[]);groups.get(t).push(s);
  }
  if(pending.length)result.未定位={所取:pending,原因:'缺可信乘将，不能用天将本家替代。'};
  result.类传=[...groups].map(([x,asked])=>{
    const y=above(x),z=above(y),chain=[x,y,z];
    const info=chain.map((v,i)=>{
      const n=plate?.[v],d=under(v);
      if(n&&(n.临!==d||n.直接阴神!==above(v)))throw Error('类传与盘上加临不符');
      return {位:['类初','类中','类末'][i],支:v,将:n?.将??null,临:d,对日:kin(A,v),对类初:kin(x,v),
        支五气:n?.支五气??null,自身临地:hand(v,d),日见支:hand(A,v),旬空:g.旬空.includes(v),坐空:g.旬空.includes(d),
        兼位:Object.entries(g.nodes).filter(([,s])=>s.layer==='天盘'&&s.value===v).map(([k])=>k)};
    });
    return {所取:asked,支序:chain.join(''),各位:info,受力:{临地对初:pair(under(x),x),类初对将:plate?.[x]?.将?fiveRelation(x,plate[x].将):null,
      类中对初:pair(y,x),类末对中:pair(z,y),类末对初:pair(z,x),类初对干:pair(x,A),类中对干:pair(y,A),类中对干上:pair(y,B),类中对类将:plate?.[x]?.将?fiveRelation(y,plate[x].将):null},
      核问:'R295、361–363、965–969：类阴伤类还是伤人？末制的是初还是中？先看各自的作用，不能见两克即作救。',
      ...(new Set(chain).size<3?{复现:'同支返见，不增加人物、证据或独立步骤。'}:{})};
  });
  return result;
}
