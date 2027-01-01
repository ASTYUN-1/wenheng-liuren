// 两端共用的盘面投影。只解释位置和方向，不读取题库、原断、书籍或反馈。
import {analyze} from '../../09-旺衰与全局/08-全局观察/全局.mjs';
import {observe} from '../../08-研究工具/结构.mjs';
import {edge,seated,profile} from './关系作用.mjs';
import {roles} from '../../09-旺衰与全局/07-六位结构/六位.mjs';
import {HOMES,xunFacts} from '../../../tools/liuren-deterministic.mjs';

// Session-local coordinates only; do not transmit a full plate to the structure worker.
const plates=new WeakMap();
export const plateForRG=g=>plates.get(g);
export function project(chart, full=null) {
  const {day,upper,tr,life=[]}=chart;
  if(typeof upper!=='string'||!/^[子丑寅卯辰巳午未申酉戌亥]{4}$/.test(upper))throw Error('四上须四个地支');
  if (!Array.isArray(life)||life.length>12) throw Error('life 为最多十二人的数组');
  const o=observe({day,upper,tr,life});
  const nodes={},edges=[],people=full?.年命??o.life;
  const pos=(id,name,value,layer)=>{
    const n=nodes[id]={name,value,layer};
    if(layer==='天盘') {
      const p=full?.逐位[value];
      const seat=o.seats[value]??people.flatMap(t=>[t.本命,t.行年]).find(t=>t?.上神?.天===value)?.上神;
      if(p)Object.assign(n,{临:p.临,旬空:p.旬空,坐空:p.坐空,五气:p.支五气,自临:p.支临地,日见:p.日见支,将:p.将,将对支:p.将对支,煞:p.煞});
      else if(seat)Object.assign(n,{临:seat.地,旬空:seat.旬空,坐空:seat.坐空,自临:seat.临地});
    }
  };
  for(const [k,name] of Object.entries(roles))pos(k,name,o.positions[name.replace('日','')],k==='A'?'干':k==='C'?'地盘':'天盘');
  if(tr)for(const [i,id] of ['初','中','末'].entries())pos(id,id+'传',tr[i],'天盘');
  const put=(a,r,b)=>edges.push([a,r,b]);
  for(const [a,b] of ['AB','BE','CD','DF'])put(a,'上神',b);
  if(tr){put('初','续传','中');put('中','续传','末')}
  if(full){pos('时','占时',full.原盘.占时,'地盘');nodes.时.本字乘将=full.逐位[full.原盘.占时].将;pos('时上','时上',full.先锋.本宫所见.支,'天盘');put('时','上神','时上')}
  const warnings=[];
  for(const [i,p] of people.entries()){
    if(p.冲突?.length||p.候选?.length) warnings.push({序:i+1,冲突:p.冲突,候选:p.候选});
    for(const k of ['本命','行年']){
      const t=p[k];if(!t)continue;
      const id=(k==='本命'?'命':'年')+(i+1);
      pos(id,k+(i+1),t.本字??t.地支,'地盘');pos(id+'上',k+(i+1)+'上',t.本宫所见?.支??t.上神.天,'天盘');put(id,'上神',id+'上');
    }
  }
  const keys=Object.keys(nodes);
  for(const [i,u] of keys.entries())for(const v of keys.slice(i+1)){
    const a=nodes[u].value,b=nodes[v].value,e=edge(a,b);
    if(a===b)put(u,'同字',v);
    if(e.五行.startsWith('被'))put(v,e.反向,u);else put(u,e.五行,v);
    for(const r of e.并见)if(r!=='刑')put(u,r,v);
    for(const r of e.刑向)if(r[0]===(HOMES[a]??a))put(u,'刑',v);else put(v,'刑',u);
    if(e.前见后==='长生')put(u,'见长生',v);
    if(e.后见前==='长生')put(v,'见长生',u);
  }
  nodes.A.寄=HOMES[day[0]];
  const graph={schema:'liuren-rel/1',...(full?{岁煞定位:{岁支:full.原盘.四柱[0]?.[1],丧门:full.神煞?.采用表已定位?.丧门,吊客:full.神煞?.采用表已定位?.吊客},帘幕定位:full.神煞?.采用表已定位?.帘幕贵人??null}:{}),刑法:profile,加临:seated(nodes),day,upper,tr:tr??null,起法:full?'项目排盘':'给定四上；三传与年命未认证',旬空:xunFacts(day).void_branches,月气:full?.月气??null,年命待核:warnings,nodes,edges};
  if(full)plates.set(graph,full.逐位);
  return graph;
}
export async function fromRequest(input,{withIndex=false}={}){
  if(Boolean(input.chart)===Boolean(input.request))throw Error('只给 chart 或 request 之一');
  if(input.chart){
    if(Object.keys(input.chart).some(k=>!['day','upper','tr','life'].includes(k)))throw Error('简盘仅接受 day upper tr life');
    for(const p of input.chart.life??[])if(Object.keys(p).some(k=>!['birth','year'].includes(k)))throw Error('年命仅支持 birth、year');
    return project(input.chart);
  }
  const r=input.request;
  if(Object.keys(r).some(k=>!['datetime','mode','pillars','month_general','participants','settings'].includes(k)))throw Error('只提交指定时刻、完整手四柱和已知年命；其他起法请用已核简盘');
  if(r.settings!==undefined&&(!r.settings||typeof r.settings!=='object'||Array.isArray(r.settings)||Object.entries(r.settings).some(([k,v])=>!(k==='guiren'?['甲戊庚牛羊','甲羊戊庚牛']:k==='zhouye'?['昼贵','夜贵','自动选择']:[]).includes(v))))throw Error('未识别的起贵设置');
  if(r.mode==='manual-pillars'){
    if(r.datetime||!r.month_general||!r.pillars||Object.keys(r.pillars).some(k=>!['year','month_branch','day','hour_branch'].includes(k)))throw Error('手四柱须明确完整起法');
  }else if(r.mode||r.pillars||r.month_general||typeof r.datetime!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(r.datetime))throw Error('正时须明确北京时间 YYYY-MM-DDTHH:mm');
  if(r.participants!==undefined&&(!Array.isArray(r.participants)||r.participants.length>12||r.participants.some(p=>!p||Object.keys(p).some(k=>!['sex','birth_branch','xingnian_branch'].includes(k)))))throw Error('仅传确定的年命支和已知性别');
  const f=await analyze(r,{full:true,withIndex});
  const g=project({day:f.结构.日柱,upper:['B','E','D','F'].map(k=>f.位置[k]).join(''),tr:f.课传同位与传向.传支},f);
  if(withIndex){
    const {毕法赋,课体原标,课经特征,四柱,月将,占时,贵法,设置}=f.原盘;
    g.看盘索引={毕法赋,课体:课体原标,课经特征};
    g.起课资料={四柱,月将,占时,贵法,设置};
    g.人物资料=f.年命.map((p,i)=>({
      性别:r.participants?.[i]?.sex,命源:p.本命?.来源,年源:p.行年?.来源,
      本命候选:p.本命候选,行年候选:p.候选,冲突:p.冲突
    }));
  }
  return g;
}

