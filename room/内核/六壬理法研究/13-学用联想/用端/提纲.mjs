// 研究层：只分辨位置与成组条件。丧门、吊客读取本盘采用表，不重定神煞。
import {hand} from '../../09-旺衰与全局/07-六位结构/六位.mjs';
const terms=['丧门','吊客'];
export function pairScope(places,anchors){
  const covers=ids=>anchors.every(v=>ids.some(k=>places[k]===v));
  const both=covers(['B','D']),tr=covers(['初','中','末']);
  const union=covers(['B','D','初','中','末']);
  return {干支上齐:both,三传内齐:tr,合并范围齐:union,仅跨域凑齐:union&&!both&&!tr};
}
export function skeleton(g,termsIn=[]){
  const n=g.nodes,query=termsIn.join(' '),out={};
  const requested=/丧吊|吊丧|丧门|吊客|缟衣|七十二法|\b72\b|毕法72|必法72|全逢|提纲/.test(query);
  const anchors=terms.map(t=>g.岁煞定位?.[t]);
  if(anchors.some(b=>typeof b!=='string'||!(/^[子丑寅卯辰巳午未申酉戌亥]$/).test(b))||anchors[0]===anchors[1]||!g.tr){
    if(requested)out.丧吊={状态:'资料不足',缺:'需要原盘岁支、已定位的丧门吊客及三传，不以命支、行年或当前年份补。'};
  }else{
    const places=Object.fromEntries(Object.entries(n).filter(([,v])=>v.layer==='天盘').map(([k,v])=>[k,v.value]));
    const result=pairScope(places,anchors);
    if(requested||result.合并范围齐){
      const locations=anchors.map((b,i)=>({名:terms[i],支:b,位置:Object.keys(places).filter(k=>places[k]===b)}));
      out.丧吊={状态:'按位置分读',岁支:g.岁煞定位.岁支,构造:'异名配对，缺一不成此对',定位:locations,...result,
        边界:'G6869核干支上；B3538另核传中；合并是本地引擎检索口径。阴神、时上与年命上只旁列，同支不加票。只验构成，不作人事或健康结论。',据:['G6869','B3494','B3538','C41','C107']};
    }
  }
  const fail=[['A','B'],['C','D']].filter(([a,b])=>hand(n[a].value,n[b].value)==='沐浴').map(([a,b])=>`${a}${n[a].value}见${b}${n[b].value}`);
  if(fail.length||/干支皆败|败气|三十六法|\b36\b|毕法36|提纲/.test(query))out.干支皆败={构造:'同一关系分别验两侧，单侧成立仍保留局部信息',沐浴:fail,双侧皆见:fail.length===2,边界:'按两本位各自五行看上神；不是上神自身临地，也不是两处就发生两次。',据:['R62','G6709','B2332','B3494']};
  if(/提纲|回环|课内藏|盘珠/.test(query)&&g.tr){
    const upper=new Set(g.upper);const outside=[...new Set([...g.tr].filter(x=>!upper.has(x)))];
    out.回环={构造:'传支集合是否包含在四上之内',四上:g.upper,本传:g.tr,课外支:outside,三传不离四课:!outside.length,边界:'只核本书所述关系，不把不同课名和其他成立条件混同，不把闭合等同所求实现。',据:['R166','E8']};
  }
  return Object.keys(out).length?out:undefined;
}
