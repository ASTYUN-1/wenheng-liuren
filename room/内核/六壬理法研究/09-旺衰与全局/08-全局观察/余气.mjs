// 复用手机端当前余气口径。限固定的本机历算脚本，变版须核对，不执行题包中任何代码。
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {element,seasonal,ZHI} from '../../../tools/liuren-deterministic.mjs';
const parts=[['stage/assets/data/JS/crypto-js.js','280ce967f7e0d1401da7701dd146582c47a43ea87e823f009fccb0fa39136d14'],['stage/assets/data/JS/lrpp.js','6e760e8a6cc6b39554da2a770e6f2afe2dc7ef83e2933c5df5390afe595ad721'],['src/phone-almanac.js','2dc28bf65f979f8bee6ff521d19ce4aafc494c31b0d0bbe7113518e2872d34cb']];
let alm;
function calendar(){if(alm)return alm;
 const noop=()=>{};const ctx=vm.createContext({structuredClone,console:{log:noop},window:{},document:{},localStorage:{getItem:()=>null,setItem:noop}});
 for(const [f,digest] of parts){const b=fs.readFileSync(new URL('../../../android-custom/'+f,import.meta.url));if(createHash('sha256').update(b).digest('hex')!==digest)throw Error('手机历算源指纹变化：'+f);vm.runInContext(b.toString('utf8'),ctx,{filename:f,timeout:15000})}
 alm=ctx.PhoneAlmanac;return alm;
}
export function residue(iso){
 const m=/^(\d{4})-(\d{2})-(\d{2})[T ](\d\d):(\d\d)(?::00)?(?:\+08:00)?$/.exec(iso);if(!m)throw Error('仅接受北京时间，精确到分');
 const [y,month,d,h,i]=m.slice(1).map(Number);if(y<1000||y>2100)throw Error('年超范围');
 return {...calendar().residue({y,m:month,d,h,i})};
}
export function season(month,iso){
 if(!ZHI.includes(month))throw Error('月支有误');
 const info=iso?residue(iso):null,quarter='辰未戌丑'.includes(month);
 if(info&&info.branch!==month)throw Error(`交节月${info.branch}与原月建${month}不同，须核时间与取月口径`);
 const mode=!quarter?'当季':!info?'待定':info.early?'余气':'土用';
 const table=Object.fromEntries([...'木火土金水'].map(v=>{const early=seasonal(v,month,'four-seasons'),late=seasonal(v,month,'quarter-earth');return [v,mode==='待定'?{余气:early,土用:late}:mode==='土用'?late:early]}));
 return {月建:month,北京时间:iso||null,段:mode,交节:info?.term,起点:info?.start,切土:quarter?info?.end:undefined,五气:table,说明:mode==='待定'?'缺实际公历占时，余气与土用并列；不采用手工四柱参考日':'季月从手机引擎交节瞬间起前12整日沿前季，余段用土；非季月用当季。非古籍秒级定说。'};
}
export const qi=(value,s)=>s.五气[element(value)];
