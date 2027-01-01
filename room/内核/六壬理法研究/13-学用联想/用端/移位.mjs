// 不要求用户先懂任何方法卡。保留解课者自己挑出的关系，每次只试换一个位置。
export function analogues(g,facts,links,comparable){
 const pool=Object.keys(g.nodes), trials=[], duplicates=[];
 const all=[...new Set(links.flatMap(f=>f.roles))];
 const same=(x,y)=>g.nodes[x].value===g.nodes[y].value && g.nodes[x].layer===g.nodes[y].layer;
 for(const start of all){
   const touching=links.filter(f=>f.roles.includes(start));
   for(const dest of pool){
     if(all.includes(dest))continue;
     if(same(start,dest))duplicates.push(start+'与'+dest+'同层同字');
     if(touching.some(f=>!comparable(g.nodes,{roles:f.roles.map(k=>k===start?dest:k),label:f.label})))continue;
     if(same(start,dest)&&!touching.some(f=>['上神','续传'].includes(f.label)))continue;
     const yes=[],no=[];
     for(const f of touching){
       const [a,b='']=f.roles.map(k=>k===start?dest:k);
       const key=a+f.label+b;
       (facts.has(key)?yes:no).push(key);
     }
     trials.push({改取:start+'→'+dest,对应:g.nodes[start].value+'→'+g.nodes[dest].value,仍成立:yes,不再成立:no,
       注意:all.filter(k=>same(k,dest)).map(k=>dest+'与'+k+'同位，不能增造一个对象')});
   }
 }
 // 不让大量同形遮掉只差一环的反面；按原位置轮取。
 const sample=rows=>{
   const picks=all.map(k=>rows.find(x=>x.改取.startsWith(k+'→'))).filter(Boolean);
   return {共:rows.length,例:[...new Set([...picks,...rows])].slice(0,6)};
 };
 return {同位另职:duplicates,可替换:sample(trials.filter(x=>!x.不再成立.length)),
   差一处:sample(trials.filter(x=>x.不再成立.length===1&&x.仍成立.length)),
   全失:sample(trials.filter(x=>!x.仍成立.length)),
   说明:'仅显示与换位处有关的约束，未标出的性质不参与。保持原盘不动，不主张新位合题；换人、物、先后或阴阳都要重说理由。无将等缺项不能当成反证。'};
}
// 用本次自然语言里自行选的关系临时造一个问题，不依赖固定模板或案例检索。
// 在本盘找同构的另一组位置，或只少一条约束的近似结构。将重复天支当同一对象，但不合并传次或上下坐标。
export function mirror(g,facts,links,comparable){
 const variables=[...new Set(links.flatMap(f=>f.roles))];
 const pairs=links.filter(f=>f.roles.length===2);
 if(!pairs.length||variables.length<2)return;
 if(variables.length>5)return {止于:'超过五个位置。全句已核；请另标真正决定差异的几处再作整组移位。'};
 const order=variables.slice().sort((a,b)=>links.filter(f=>f.roles.includes(b)).length-links.filter(f=>f.roles.includes(a)).length);
 const sites=Object.keys(g.nodes).filter(x=>/^[ABCDEF初中末]$/u.test(x)||variables.includes(x));
 const at=k=>g.nodes[k].layer+g.nodes[k].value;
 const collected=new Map(), used=new Set(), map=new Map();
 let visits=0,stop=false;
 function walk(i){
   if(++visits>40000){stop=true;return}
   if(i===order.length){
     const next=variables.map(k=>map.get(k));
     if(variables.filter((k,j)=>at(k)!==at(next[j])).length<2)return;
     const diff=[],keep=[];
     for(const f of links){
       const [x,y='']=f.roles.map(k=>map.get(k));
       const r=x+f.label+y;(facts.has(r)?keep:diff).push(r);
     }
     if(diff.length>1||keep.length<2)return;
     const key=JSON.stringify([next.map(at),diff.length]);
     if(!collected.has(key))collected.set(key,{换作:variables.map((k,j)=>k+'→'+next[j]+g.nodes[next[j]].value),仍见:keep,缺:diff});
     return;
   }
   const k=order[i];
   for(const dest of sites){
     if(stop)return;
     if(used.has(dest))continue;
     // 不将原来独立的两端折成同一天支，也不把同一处增成两物。
     if([...map].some(([u,v])=>(at(u)===at(k))!==(at(v)===at(dest))))continue;
     map.set(k,dest);used.add(dest);
     let lost=0;
     for(const f of links){
       if(!f.roles.every(x=>map.has(x)))continue;
       const roles=f.roles.map(x=>map.get(x));
       if(!comparable(g.nodes,{roles,label:f.label})){lost=2;break}
       if(!facts.has(roles[0]+f.label+(roles[1]??'')))lost++;
       if(lost>1)break;
     }
     if(lost<=1)walk(i+1);
     map.delete(k);used.delete(dest);
   }
 }
 walk(0);
 const results=[...collected.values()];
 return {同形:results.filter(r=>!r.缺.length).slice(0,3),近形:results.filter(r=>r.缺.length).slice(0,3),搜索截断:stop,
  说明:'至少两处换取，默认只在干支四上三传和本句涉及的位置间试。只按标出的关系比较，不认定不同位置可以互代。另核问意、归属和气力；每类最多举三例，不是穷尽性证明。'};
}
