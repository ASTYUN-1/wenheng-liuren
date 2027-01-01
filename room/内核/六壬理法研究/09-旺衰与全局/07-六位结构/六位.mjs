// 以天盘上神/干支本位为不同角色；地支关系才使用干寄宫。双向观测，不是两票。
import {ZHI,HOMES,relations,element,fiveRelation,growth} from '../../../tools/liuren-deterministic.mjs';
import {tripleFamilies} from '../../../tools/liuren-symbol-relations.mjs';
import {observe} from '../../08-研究工具/结构.mjs';
export const roles={A:'日干',B:'干上',C:'日支',D:'支上',E:'干阴',F:'支阴'};
const side=k=>'ABE'.includes(k)?'干':'支';
const lookup=(a,b)=>relations(a,b).slice(1).map(x=>x.type);
const key=(a,b)=>[a,b].sort().join('');
export const hand=(a,b)=>growth(element(a),b);
export function edge(a,b){
 const v=HOMES[a]??a,w=HOMES[b]??b; if(!ZHI.includes(v)||!ZHI.includes(w))throw Error('非法干支');
 const base=lookup(v,w);const other=lookup(w,v);
 const tags=base.filter(r=>r!=='刑');const arrows=[];
 if(base.includes('刑'))arrows.push(v+'刑'+w);
 if(v!==w&&other.includes('刑'))arrows.push(w+'刑'+v);
 if(arrows.length)tags.push('刑');
 const half=v===w?[]:tripleFamilies.filter(([t])=>t.includes(v)&&t.includes(w)).map(([t,e])=>e+'局缺'+[...t].find(c=>c!==v&&c!==w));
 return {本字:a+b,论支:v+w,五行:fiveRelation(a,b),支位间五行另查:fiveRelation(v,w),反向:fiveRelation(b,a),并见:tags,刑向:arrows,三合取二:half,前见后:hand(a,w),后见前:hand(b,v)};
}
// 原文“冲神加破”有口径分歧，列三项独立测试，不擅定课名。
export function breakTests(day,step,tr){
 if(!tr)return null;
 const start=tr[0],under=ZHI[(ZHI.indexOf(start)-step+12)%12];
 const result={};
 for(const [role,s] of [['干寄',HOMES[day[0]]],['日支',day[1]]]){
  const top=lookup(s,start),bottom=lookup(s,under),seat=lookup(start,under);
  result[role]={本位:s,初传:start,所临:under,冲神临自身破位:top.includes('六冲')&&seat.includes('六破'),冲神临本位破位:top.includes('六冲')&&bottom.includes('六破'),冲或破发用:top.includes('六冲')||top.includes('六破')};
 }
 return result;
}
export function six(input){
 const chart=observe(input),{day,upper}=chart;const [A,C]=day,[B,E,D,F]=upper;const points={A,B,C,D,E,F};
 const pairs={};for(const [i,u] of Object.keys(points).entries())for(const v of Object.keys(points).slice(i+1)){
  const vertices=u+v;const value=edge(points[u],points[v]);
  pairs[vertices]={...value,范围:side(u)===side(v)?side(u)+'侧':'跨侧',含阴:/[EF]/.test(vertices)};
 }
 const hits=(tag,cross,all)=>Object.keys(pairs).filter(k=>pairs[k].并见.includes(tag)&&(!cross||pairs[k].范围==='跨侧')&&(all||!pairs[k].含阴));
 const describe=(cross,all)=>{
  const result=Object.fromEntries(['六合','六破','六冲','六害','刑','自刑候选'].map(t=>[t,hits(t,cross,all)]));
  const{六合:h,六破:p,六冲:r,刑:x}=result;
  const combos=[];
  for(const i of r)for(const j of p)combos.push({冲:i,破:j,共位置:[...i].filter(c=>j.includes(c)).join('')||null,共支:[...pairs[i].论支].filter(c=>pairs[j].论支.includes(c)).join('')||null});
  return {...result,同边合破:h.filter(k=>p.includes(k)),同边合刑破:h.filter(k=>p.includes(k)&&x.includes(k)),冲破:combos};
 };
 const groups=tripleFamilies.filter(([t])=>[...t].every(b=>(HOMES[A]+upper+C).includes(b))).map(([t,e])=>({三支:t,五行:e,位置:[...t].map(b=>Object.keys(points).filter(k=>(HOMES[points[k]]??points[k])===b).join(''))}));
 const special=[];
 if(input.tr)for(const [triple,e] of tripleFamilies){if(![...triple].every(x=>input.tr.includes(x)))continue;
  const mid=triple[1]; const inspect=Object.fromEntries(['B','D'].map(k=>[k,edge(points[k],mid)]));
  special.push({支组:triple,五行:e,中神:mid,中传:input.tr[1],检查:inspect,三六相呼候选:['B','D'].filter(k=>inspect[k].并见.includes('六合')),合中犯煞候选:['B','D'].filter(k=>inspect[k].并见.some(r=>['六冲','六害','刑'].includes(r)))});
 }
 return {日柱:day,位移:chart.step,冲破异读:breakTests(day,chart.step,input.tr),位置:points,两两:pairs,四位全部:describe(false,false),四位跨侧:describe(true,false),六位全部:describe(false,true),六位跨侧:describe(true,true),六位三合齐支:groups,三传成组:special};
}
export function viewPair(map,uv){
 const [a,b]=uv;if(uv.length!==2||!Object.hasOwn(map.两两,key(a,b)))throw Error('须两不同位置，如DA');
 return edge(map.位置[a],map.位置[b]);
}
