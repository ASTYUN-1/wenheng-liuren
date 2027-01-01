// Coordinate/engineering scope projection. No qi total, role selection or weights.
import {buildFacts,element,kin,HOMES,hash} from './liuren-deterministic.mjs';
const fail=m=>{const e=Error('LIUREN_STRENGTH_SCOPE: '+m);e.code='LIUREN_STRENGTH_SCOPE';throw e;};
export function scopeCoordinates(c){
 const d=buildFacts(c),at=b=>c.heaven_earth.find(r=>r.di===b);
 const transmissions=c.transmissions.map(t=>({occurrence_id:'transmission:'+t.index,index:t.index,
  upper:'T:'+t.diZhi,general:'J:'+t.tianjiang,earth:'D:'+d.nodes.find(n=>n.symbol===t.diZhi).ground}));
 const lessons=c.lessons.map(l=>({occurrence_id:'lesson:'+l.index,index:l.index,upper:'T:'+l.tianpan,general:'J:'+l.tianjiang,
  lower_symbol:l.dizhi,lower_reference:(l.dizhi===c.day_stem?'S:':'T:')+l.dizhi,
  earth:'D:'+(l.dizhi===c.day_stem?HOMES[c.day_stem]:l.dizhi),
  lower_reference_scope:l.dizhi===c.day_stem?'本日日干自身局部值':'同字支作为天盘神的所在宫值；不是地盘环境值',
  earth_upper:'T:'+at(l.dizhi===c.day_stem?HOMES[c.day_stem]:l.dizhi).tian}));
 return {d,transmissions,lessons};
}
export function resolveStrengthScope(c,q){
 if(q.scope===undefined)return q;
 const s=q.scope;if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).some(k=>!['kind','ids','elements','kin','include_generals','include_lower','include_ground'].includes(k)))fail('invalid scope fields');
 if(!['transmissions','lessons','all_heaven','related'].includes(s.kind))fail('unknown scope kind');
 for(const k of ['include_generals','include_lower','include_ground'])if(s[k]!==undefined&&typeof s[k]!=='boolean')fail(k+' must be boolean');
 if(s.ids!==undefined&&(!Array.isArray(s.ids)||s.ids.length>37||s.ids.some(id=>typeof id!=='string')))fail('ids must contain at most 37 actor IDs');
 if(s.kind!=='related'&&s.ids!==undefined)fail('ids only for related scope');
 for(const [k,allowed] of [['elements',['木','火','土','金','水']],['kin',['兄弟','子孙','妻财','官鬼','父母']]])if(s[k]!==undefined&&(!Array.isArray(s[k])||!s[k].length||s[k].some(x=>!allowed.includes(x))))fail('invalid '+k);
 const {d,transmissions,lessons}=scopeCoordinates(c),known=new Set(d.nodes.flatMap(n=>['T:'+n.symbol,'J:'+n.general,'D:'+n.symbol]).concat('S:'+c.day_stem));
 const withGeneral=s.include_generals??['transmissions','lessons'].includes(s.kind),withGround=s.include_ground??false;
 let ids=[];
 if(s.kind==='transmissions')for(const x of transmissions)ids.push(x.upper,...(withGeneral?[x.general]:[]),...(withGround?[x.earth]:[]));
 if(s.kind==='lessons')for(const x of lessons)ids.push(x.upper,...(withGeneral?[x.general]:[]),...((s.include_lower??true)?[x.lower_reference]:[]),...(withGround?[x.earth]:[]));
 if(s.kind==='all_heaven'||s.kind==='related'){
  if(s.kind==='related'&&!s.ids?.length&&!s.elements?.length&&!s.kin?.length)fail('related requires explicit ids or factual element/kin filter');
  ids=s.ids?[...s.ids]:d.nodes.flatMap(n=>['T:'+n.symbol,...(withGeneral?['J:'+n.general]:[]),...(withGround?['D:'+n.ground]:[])]);
 }
 for(const id of ids)if(!known.has(id))fail('unsupported actor '+id+'; only T/J/D in this chart and S:day-stem have existing values');
 ids=[...new Set(ids)].filter(id=>(!s.elements||s.elements.includes(element(id.slice(2))))&&(!s.kin||s.kin.includes(kin(c.day_stem,id.slice(2)))));
 if(!ids.length)fail('no actor matches scope');
 if(q.actors!==undefined){if(!Array.isArray(q.actors)||q.actors.some(a=>!a||Object.keys(a).some(k=>!['id','role','basis'].includes(k))||!ids.includes(a.id))||new Set(q.actors.map(a=>a.id)).size!==q.actors.length)fail('actor declarations must be unique members of selected scope');}
 return {...q,actors:ids.map(id=>{const a=q.actors?.find(a=>a.id===id);return {id,role:a?.role??'模型未声明职责',basis:a?.basis??'程序范围查询；不代表选类、主次或专业取用'};})};
}
export function scopeManifest(c,ids,selector=null){
 const {transmissions,lessons}=scopeCoordinates(c),has=new Set(ids);
 return {selector,actor_ids:ids,presentation_priority:['transmissions','lessons','related'],
  transmissions:transmissions.filter(x=>has.has(x.upper)||has.has(x.general)||has.has(x.earth)),
  lessons:lessons.filter(x=>[x.upper,x.general,x.lower_reference,x.earth].some(id=>has.has(id))),
  appearances:ids.map(id=>({id,lesson_upper:lessons.filter(x=>x.upper===id||x.general===id).map(x=>x.index),
   lesson_lower_reference:lessons.filter(x=>x.lower_reference===id).map(x=>x.index),transmissions:transmissions.filter(x=>x.upper===id||x.general===id).map(x=>x.index),
   earth_positions_in_lessons:lessons.filter(x=>x.earth===id).map(x=>x.index),earth_positions_in_transmissions:transmissions.filter(x=>x.earth===id).map(x=>x.index)})),
  identity_policy:'occurrence按课/传序次保留；actor_ids按完整T/J/S/D身份去重。地盘位置不冒充天盘类神入传。',
  computation_policy:'逐对象基础及显式选定关系；无专业气势总分/权重/自动主次。地盘环境单列，不并入T/J/S统计。'};
}
export function chartStrengthScopes(c,profiles,{source='baseline'}={}){
 const {d,transmissions,lessons}=scopeCoordinates(c),maps=Object.fromEntries(Object.entries(profiles).map(([p,r])=>[p,new Map(r.rows.map(x=>[x.id,x]))]));
 const values=id=>Object.fromEntries(Object.entries(maps).map(([p,by])=>[p,by.get(id)?.strength===undefined?null:Math.round(by.get(id).strength*1000)/1000]));
 const branch=b=>({void_self:d.xun.void_branches.includes(b),void_ground:d.xun.void_branches.includes(d.nodes.find(n=>n.symbol===b).ground)});
 const global=d.nodes.map(n=>({id:'T:'+n.symbol,general:'J:'+n.general,earth:'D:'+n.ground,element:n.element,kin:n.kin.value,
  lesson_upper:n.lesson_slots,transmissions:n.transmission_slots,base_values:values('T:'+n.symbol),void:branch(n.symbol)}));
 const groups=key=>Object.fromEntries([...new Set(global.map(x=>x[key]))].map(v=>[v,global.filter(x=>x[key]===v).map(x=>x.id)]));
 return {schema:'liuren-strength-scopes-v1',facts_sha256:hash(c),reference_day_stem:c.day_stem,
  numeric_scope:source==='baseline'?'baseline single_palace only; no selected adjustments mixed in':'research scenario values; actual context retained per profile; not default baseline',
  value_source:source,value_field_policy:'base_values names refer to this source scenario; profiles remain separate, never averaged',
  profiles:Object.fromEntries(Object.entries(profiles).map(([p,r])=>[p,{model:r.model,profile_sha256:r.profile_sha256,month:r.context.month,season_profile:r.context.seasonProfile,context:r.context}])),
  presentation_priority:['transmissions','lessons','global_heaven'],
  transmissions:transmissions.map(x=>({...x,base_values:values(x.upper),general_base_values:values(x.general),earth_environment_values:values(x.earth),void:branch(x.upper.slice(2))})),
  lessons:lessons.map(x=>({...x,upper_base_values:values(x.upper),lower_reference_values:values(x.lower_reference),general_base_values:values(x.general),earth_environment_values:values(x.earth)})),
  global_heaven:{scope:'all_12_heaven_branches; not automatically question-related',members:global,by_element:groups('element'),by_kin:groups('kin')},
  occurrence_policy:'每课/每传保留序次，同一T对象重复出现不重复生成独立力量；无三传权重/合计/均值专业气势。',
  ground_policy:'D数值是现引擎固定月令环境基值，不是独立可比较的类神旺衰；与T/J/S分开。'};
}
