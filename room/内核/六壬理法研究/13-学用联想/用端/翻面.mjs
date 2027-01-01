// 从位置换到所指之物的本宫；“它上面是谁”和“它现在坐在哪里”分开。
import {ZHI,HOMES} from '../../../tools/liuren-deterministic.mjs';
import {plateForRG} from './graph.mjs';
export function above(g,n){
 const i=ZHI.indexOf(n.寄??n.value);
 return ZHI[(i+ZHI.indexOf(g.upper[0])-ZHI.indexOf(HOMES[g.day[0]])+12)%12];
}
export function orbit(g){
 const step=(ZHI.indexOf(g.upper[0])-ZHI.indexOf(HOMES[g.day[0]])+12)%12;
 const plate=plateForRG(g);
 const sites=new Map();
 for(const [k,n] of Object.entries(g.nodes)){
   const x=n.寄??n.value;
   if(!sites.has(x))sites.set(x,[]);
   sites.get(x).push(k);
 }
 const at=x=>{
   const n=plate?.[x];
   const slots=Object.entries(g.nodes).filter(([,v])=>v.layer==='天盘'&&v.value===x).map(([k])=>k);
   return x+(n?.将??'')+(slots.length?'('+slots.join('/')+')':'(旁见)');
 };
 const lines=[];
 for(const [x,who] of sites){
   const i=ZHI.indexOf(x),up=ZHI[(i+step)%12],down=ZHI[(i+12-step)%12];
   if(plate&&(plate[x].临!==down||plate[x].直接阴神!==up))throw Error('本宫坐标不符');
   lines.push(`${who.join('/')}取${x}为参照：本宫见${at(up)}；天盘${at(x)}临地${down}`);
 }
 return lines;
}
// 只给结构轮廓。按两个端点查经第三处的路，不给事情起名字，也不指定生克为利害。
export function paths(g,idx){
 const reps=new Map();
 for(const [k,n] of Object.entries(g.nodes)){
   if(!/^[ABCDEF初中末]$/u.test(k))continue;
   const id=n.layer+n.value;
   if(!reps.has(id))reps.set(id,[]);
   reps.get(id).push(k);
 }
 const groups=[...reps.values()],links=[];
 const signs=(a,b)=>['生','克'].filter(r=>idx.has(a+r+b));
 for(const [a] of groups)for(const [b] of groups)for(const [c] of groups){
   if(new Set([a,b,c].map(k=>g.nodes[k].value)).size!==3)continue;
   const [ab]=signs(a,b),[bc]=signs(b,c);
   if(!ab||!bc)continue;
   const between=[a,b,c].flatMap((x,i)=>[a,b,c].slice(i+1).flatMap(y=>['六合','六冲','六破','六害'].filter(r=>idx.has(x+r+y)).map(r=>x+r+y)));
   const direct=signs(a,c).map(r=>a+r+c).concat(signs(c,a).map(r=>c+r+a));
   const middle=groups.find(x=>x[0]===b);
   const entering=groups.filter(([x])=>x!==a&&x!==c&&x!==b&&idx.has(x+'克'+b)).map(([x])=>x+'克'+b);
   const text=`${a}${ab}${b}${bc}${c}；${[...direct,...between,...entering].join(' ')}`;
   links.push({text,b,order:middle.includes('中')?0:middle.includes('初')||middle.includes('末')?1:2});
 }
 const picks=new Map();
 for(const l of links.sort((a,b)=>a.order-b.order))if(!picks.has(l.b))picks.set(l.b,l.text);
 return {可换眼看的路:[...picks.values()].slice(0,5),说明:'只列四上三传与干支的部分两跳路，每个经处先举一条，传位优先；读同位表。路径不是时间。首尾五行由前两步决定，不是第三证。这里没有列尽场景，更不要求必须取中介。'};
}
