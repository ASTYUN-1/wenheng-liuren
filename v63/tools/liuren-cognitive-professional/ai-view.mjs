import {buildFacts,hash,kin} from '../liuren-deterministic.mjs';
import {computeStrength} from '../liuren-strength-engine.mjs';
import {calculateSelectedStrength} from '../liuren-palace-strength.mjs';

// Additive adapter only: all numbers come from the unchanged stable engines.
export function buildProfessionalAIView({chart,facts,strength,engineStrength,sourceVersion,chartVersion,roles=[]}={}){
 const c=facts??chart?.facts??chart;if(!c)throw Error('AI_VIEW_CHART_REQUIRED');
 const det=buildFacts(c),byBranch=new Map(det.nodes.map(n=>[n.symbol,n]));
 const raw=engineStrength??(strength?.rows?strength:null),publicResult=strength?.actors?strength:null;
 const checks=[];const expectedHash=hash(c);
 for(const [name,r] of [['strength',strength],['engineStrength',engineStrength]])if(r?.chart_sha256&&r.chart_sha256!==expectedHash)throw Error('AI_VIEW_CHART_VERSION_MISMATCH:'+name);
 if(raw&&publicResult){
  if(!raw.context?.seasonProfile||!publicResult.season_profile||raw.context.seasonProfile!==publicResult.season_profile)throw Error('AI_VIEW_CONTEXT_MISMATCH:season_profile');
  if(!raw.profile_sha256||!publicResult.profile_sha256||raw.profile_sha256!==publicResult.profile_sha256)throw Error('AI_VIEW_CONTEXT_MISMATCH:profile_sha256');
  if(raw.context.voidMode!=='included')throw Error('AI_VIEW_CONTEXT_MISMATCH:void_mode');
  if(raw.context.phase!=='outcome')throw Error('AI_VIEW_CONTEXT_MISMATCH:phase');
  if(raw.context.evaluation&&Object.keys(raw.context.evaluation).length)throw Error('AI_VIEW_CONTEXT_MISMATCH:unbound_evaluation');
 }
 if(!raw)checks.push({id:'engine_detail_missing',scope:'未提供底层结果，无法补出global_qi完整成员及pending原因；不从均值反推'});
 if(!publicResult)checks.push({id:'selected_receipt_missing',scope:'未提供公开单宫/选定关系回执，不声称已执行补算或去空对照'});
 const rawBy=new Map((raw?.rows??[]).map(r=>[r.id,r]));
 const ids=[...new Set([...(raw?.rows??[]).filter(r=>r.kind!=='ground').map(r=>r.id),...(publicResult?.actors??[]).map(r=>r.id)])];
 function coordinate(id){
  const r=rawBy.get(id),type=id.split(':')[0],symbol=id.slice(2);
  const n=type==='T'?byBranch.get(symbol):type==='J'?det.nodes.find(x=>x.general===symbol):null;
  return {id,kind:r?.kind??({T:'branch',J:'general',S:'day'}[type]??null),symbol,
   heaven_branch:n?.symbol??(type==='S'?det.day.upper:null),earth_branch:n?.ground??(type==='S'?det.day.home:null),general:n?.general??null,
   direct_yin:n?.direct_yin??det.day.direct_yin,lesson_slots:n?.lesson_slots??[],transmission_slots:n?.transmission_slots??[],
   kin:{reference:c.day_stem,value:kin(c.day_stem,symbol)},void_self:type==='T'?c.void_branches.includes(symbol):null,
   void_ground:c.void_branches.includes(n?.ground??det.day.home),void_carrier:type==='J'?c.void_branches.includes(n?.symbol):null,
   provenance:{chart_sha256:expectedHash,source:'trusted_chart+buildFacts',professional_role_selected:false}};
 }
 const actors=ids.map(id=>{
  const r=rawBy.get(id),a=publicResult?.actors.find(x=>x.id===id),s=publicResult?.review?.state_basis?.find(x=>x.id===id),q=publicResult?.quantity_basis?.rows?.find(x=>x.id===id);
  const pending=(raw?.coverage?.pending??[]).filter(x=>x.id===id).map(p=>({...p,affects:'专项作用解释或计算适配',forbidden_inference:'pending/null不等于无作用、无害或制救成功',next:'模型按原法审查实际条件；必要时补来源/输入'}));
  const unresolved=(s?.pending_action_conditions??[]).filter(rule=>!pending.some(x=>x.rule===rule));
  pending.push(...unresolved.map(rule=>({id,rule,scope:'公开回执只有规则代号，完整原因须查同一计算上下文',reason_status:'unavailable',forbidden_inference:'不得按零或已完成处理'})));
  return {id,identity:coordinate(id),
   role_assignments:roles.filter(x=>x.actor_id===id).map(x=>({...x,validation:'model_adjudication_required'})),
   caller_role:a?{role:a.role,basis:a.basis,semantic_role_validated:false}:null,
   calculation:{scope:publicResult?.scope??'single_palace_engine',body_base:q?.body_base??s?.base??r?.base??null,tomb_access:q?.tomb_access??s?.tomb_access??r?.access??null,
    void_retention:s?.void_retention??r?.retention??null,environmental_seed:r?.seed??null,local_net:q?.local_net??s?.local_net??r?.delta??null,
    single_palace:a?.single_palace??r?.strength??null,selected_adjusted:a?.adjusted??null,selected_delta:a?.delta??null,
    with_void:q?.with_void??null,without_void:q?.without_void??null,month_qi:s?.month_qi??r?.season??null,
    legacy_band:a?.level??null,band_status:'工程标签保留；2.5—5及季土profile解释仍开放，不等于当令/概率/成败',
    action_index:r?.action_index??null,action_index_status:r?.action_index===null?'pending':r?.action_index===undefined?'unavailable':'engineering_only'},
   factors:{references:s?.references??r?.refs??[],direct_relations:s?.direct_relations??raw?.audit?.ledger?.filter(x=>x.source===id||x.target===id)??[],mechanisms:r?.mechanisms??null},
   pending,professional_effect:{status:'not_adjudicated',target:null,scope:null,conditions:[],basis:null}};
 });
 const byId=new Map(actors.map(x=>[x.id,x]));
 const global=raw?.global_qi?{...raw.global_qi,scope:'baseline_active_heaven_branches; member selected values displayed separately',
  by_element:Object.fromEntries(Object.entries(raw.global_qi.by_element).map(([e,g])=>[e,{...g,members:g.actors.map(id=>byId.get(id)??{id,missing:true}),
   selected_scope_mean:g.actors.length?g.actors.reduce((sum,id)=>sum+(byId.get(id)?.calculation.selected_adjusted??byId.get(id)?.calculation.single_palace??0),0)/g.actors.length:null,
   selected_scope_mean_basis:'仅本次已提交对象改用补算值，其余仍为单宫；非全盘跨宫重算、非成败分数'}])),
  event_verdict_supported:false}:null;
 return {schema:'liuren-professional-ai-view-v1',chart_version:chartVersion??expectedHash,chart_sha256:expectedHash,source_version:sourceVersion??null,
  facts:{schema:c.schema,day_stem:c.day_stem,month_branch:c.month_branch,original_void:[...c.void_branches],actors:actors.map(a=>a.identity)},
  calculation:{model:publicResult?.model??raw?.model??null,profile_sha256:publicResult?.profile_sha256??raw?.profile_sha256??null,
   season_profile:publicResult?.season_profile??raw?.context?.seasonProfile??null,season_basis:publicResult?.season_basis??raw?.context?.seasonBasis??null,
   scope:publicResult?.scope??'single_palace_engine',applied_relations:publicResult?.applied_relations??[],already_local_or_blocked:publicResult?.already_local_or_blocked??[],actors,global_qi:global},
  explanation:{stages:'body_base→tomb/void seed→单宫平衡→本次已声明跨宫补算；without_void是同图去数值空减重算，事实旬空保留',
   pending:'原始引擎与公开回执可能采用不同神煞输入；各pending保留来源上下文，不擅自消除',
   reference:5,scale:[0,10],calibration:'engineering-unvalidated',open_items:['2.5—5语义','季土profile选择','综合数值与当令映射']},
  professional:{status:'model_review_required',roles,verdict:null,semantic_role_validated:false,professionalCorrectnessChecked:false},
  limitations:[...checks,{id:'scope_boundary',scope:'单宫不是综合裁决；选定关系只覆盖声明通路；均值不替代逐对象身份/职责/效力'},
   {id:'temporal_boundary',scope:'未来出旬/填空/月令/旺衰不能取消、削弱、替换原盘状态或翻转成败；仍可由原盘分析未来及应期'},
   {id:'source_boundary',scope:'原文/作者/用户/模型/工程参数分开；未核来源不冒充古籍'}],
  raw_receipts:{public_strength:publicResult,engine_coverage:raw?.coverage??null,engine_context:raw?.context??null}};
}

export function createStrengthAIView(chart,request,{shensha,roles=[],sourceVersion,chartVersion}={}){
 const c=chart?.facts??chart;
 const strength=calculateSelectedStrength(c,request);
 const engineStrength=computeStrength(c,{seasonProfile:request.season_profile,seasonBasis:request.season_basis,phase:'outcome'},{shensha});
 return buildProfessionalAIView({chart:c,strength,engineStrength,roles,sourceVersion,chartVersion});
}
