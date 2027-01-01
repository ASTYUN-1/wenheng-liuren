/* Adapter to the bundled engine's own historical civil calendar, lunar months
   and apparent solar longitude. No Date parsing, host time zone or modern-year lookup. */
(function(e){
 const names=['正','二','三','四','五','六','七','八','九','十','十一','十二'];
 const jie=['清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪','小寒','立春','惊蛰'];
 const branches='辰巳午未申酉戌亥子丑寅卯',mod=(x,n)=>(x%n+n)%n;
 const monthsCache=new Map(),termCache=new Map();
 function civil(jd){const r=e.DD(jd);return {y:r.Y,m:r.M,d:r.D};}
 function day(t){const {y,m,d}=t;if(![y,m,d].every(Number.isInteger))throw Error('日期无效');const jd=e.JD(y,m,d),back=civil(jd);if(back.y!==y||back.m!==m||back.d!==d)throw Error('该日不在原引擎的民用历日期中');return jd;}
 function months(y){
  if(monthsCache.has(y))return monthsCache.get(y);
  const all=new Map();for(const a of [y,y+1]){
   e.SSQ.calcY(Math.round(e.JD(a,7,1)-e.J2000));const s=e.SSQ;
   for(let i=0;i<14;i++){const start=s.HS[i]+e.J2000-.5;const m=names.indexOf(s.ym[i])+1;
    if(m&&s.dx[i])all.set(start,{start,m,leap:i>0&&i===s.leap,days:s.dx[i]});}
  }
  const sorted=[...all.values()].sort((a,b)=>a.start-b.start), first=sorted.findIndex(r=>r.m===1&&!r.leap&&civil(r.start).y===y),next=sorted.findIndex((r,i)=>i>first&&r.m===1&&!r.leap);
  if(first<0||next<0)throw Error('原引擎未提供完整的农历年 '+y);
  const rows=sorted.slice(first,next);if(![12,13].includes(rows.length)||rows.some((r,i)=>r.days!==sorted[first+i+1].start-r.start))throw Error('农历月表不连续');
  monthsCache.set(y,rows);return rows;
 }
 function fromLunar(t){const r=months(t.y).find(x=>x.m===t.m&&x.leap===!!t.leap);if(!r||!Number.isInteger(t.d)||t.d<1||t.d>r.days)throw Error('该农历年月没有所选日期');return {...t,...civil(r.start+t.d-1)};}
 function toLunar(t){const j=day(t);for(const y of [t.y,t.y-1]){const r=months(y).find(x=>j>=x.start&&j<x.start+x.days);if(r)return {...t,y,m:r.m,d:1+j-r.start,leap:r.leap};}throw Error('不能定位农历月份');}
 function exact(n){if(!termCache.has(n))termCache.set(n,e.J2000+e.obb.qi_accurate(n*Math.PI/12));return termCache.get(n);}
 function residue(t){const j=day(t)+(t.h*60+t.i)/1440;
  if(!Number.isInteger(t.h)||!Number.isInteger(t.i)||t.h<0||t.h>23||t.i<0||t.i>59)throw Error('缺少有效钟表时间');
  let n=Math.floor((j-e.J2000+293)/365.2422*24);if(mod(n,2)===0)n--;
  while(exact(n)>j)n-=2;while(exact(n+2)<=j)n+=2;
  const a=exact(n),k=mod(n-1,24)/2,branch=branches[k],season='辰未戌丑'.includes(branch);
  return {branch,term:jie[k],start:e.JD2str(a).trim(),end:e.JD2str(a+12).trim(),early:season&&j<a+12,season};
 }
 e.PhoneAlmanac={day,civil,months,toLunar,fromLunar,residue};
})(globalThis);
