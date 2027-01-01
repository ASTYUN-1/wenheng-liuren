// Deterministic provenance only. No role, imagery or event judgments.
import {hash,buildFacts} from './liuren-deterministic.mjs';
const bundles=new WeakMap();
const fail=message=>{throw Error('AI_VIEW_CONTEXT_MISMATCH:'+message);};
const payload=result=>{const {strength_receipt,professional_ai_view,calculation_receipt,trial_judgment_basis,...rest}=result;return rest;};
export function strengthRequestIdentity(q){return {mode:q.mode,season_profile:q.season_profile,season_basis:q.season_basis,...(q.scope?{scope:q.scope}:{}),
 actors:q.actors?.map(a=>({id:a.id,role:a.role,basis:a.basis})),links:(q.links??[]).map(l=>({source:l.source,target:l.target,basis:l.basis}))};}
export function bindStrengthBundle(chart,request,strength,engineStrength,{shensha,chartIdentity=null,sourceVersion=null,chartVersion=null}={}){
 const factsHash=hash(chart);
 if(engineStrength.chart_sha256!==factsHash||strength.chart_sha256!==factsHash)fail('chart');
 const context=structuredClone({facts_sha256:factsHash,profile_sha256:engineStrength.profile_sha256,source_version:sourceVersion,chart_version:chartVersion,chart_identity:chartIdentity,
  engine_context:engineStrength.context,shensha:{status:shensha?.items?'provided':'not_provided',sha256:shensha===undefined?null:hash(shensha)},
  request:strengthRequestIdentity(request),selected_policy:strength.selected_policy,
  graph_sha256:hash({ledger:engineStrength.audit.ledger,blocked:engineStrength.audit.blocked_edges,selected:strength.applied_relations})});
 const receipt={schema:'liuren-strength-context-v1',facts_sha256:factsHash,
  binding_coverage:{same_calculation:true,facts:true,source_version:sourceVersion!==null,outer_chart_version:chartVersion!==null,archive:chartIdentity!==null,
   missing:[...(sourceVersion===null?['source_version']:[]),...(chartVersion===null?['outer_chart_version']:[]),...(chartIdentity===null?['archive_identity']:[])],
   note:'同次engine绑定不证明外层归档或来源身份完整；缺失项不阻断自由专业文字。'},
  chart_identity:chartIdentity,context,context_sha256:hash(context),
  engine_result_sha256:hash(engineStrength),public_result_sha256:hash(payload(strength))};
 receipt.binding_sha256=hash(receipt);
 strength.strength_receipt=receipt;
 bundles.set(strength,{strength,engineStrength,receipt});
 return strength;
}
export function getStrengthBundle(strength){return bundles.get(strength)??null;}
export function verifyStrengthBundle(chart,strength,engineStrength){
 const stored=getStrengthBundle(strength),raw=engineStrength??stored?.engineStrength,r=strength?.strength_receipt;
 if(!r){if(raw)fail('unbound_legacy_results; no same-calculation receipt');return {engineStrength:null,bound:false};}
 const {binding_sha256,...body}=r;
 if(hash(body)!==binding_sha256)fail('binding_receipt_changed');
 if(r.schema!=='liuren-strength-context-v1'||r.facts_sha256!==hash(chart)||strength.chart_sha256!==hash(chart))fail('chart_binding');
 if(hash(r.context)!==r.context_sha256||hash(payload(strength))!==r.public_result_sha256)fail('public_receipt_changed');
 if(!raw)return {engineStrength:null,bound:false,missing:'same-calculation engine detail unavailable; no recomputation or guessing'};
 if(hash(raw)!==r.engine_result_sha256||raw.chart_sha256!==r.facts_sha256||raw.profile_sha256!==r.context.profile_sha256||hash(raw.context)!==hash(r.context.engine_context))fail('engine_context_or_result');
 return {engineStrength:raw,bound:true,receipt:r};
}
export function extractStrengthFacts(chart,ids){
 const d=buildFacts(chart),h=hash(chart),wanted=new Set(ids??d.nodes.flatMap(n=>['T:'+n.symbol,'J:'+n.general]).concat('S:'+d.day.symbol));
 const output=[];
 function add(id,position,flags){if(!wanted.has(id))return;output.push({id,facts_sha256:h,position,
  void_facts:Object.entries(flags).map(([kind,value])=>({id:`${id}/${kind}`,kind,value,source:'trusted_chart+buildFacts',facts_sha256:h})),
  semantic_interpretation:'model_required; shared fact references do not determine semantic duplication'});}
 for(const n of d.nodes){
  const position={heaven:n.symbol,earth:n.ground,general:n.general,direct_yin:n.direct_yin,lesson_slots:n.lesson_slots,transmission_slots:n.transmission_slots};
  add('T:'+n.symbol,position,{void_self:d.xun.void_branches.includes(n.symbol),void_ground:d.xun.void_branches.includes(n.ground)});
  add('J:'+n.general,position,{void_carrier:d.xun.void_branches.includes(n.symbol),void_ground:d.xun.void_branches.includes(n.ground)});
  const upper=chart.heaven_earth.find(r=>r.di===n.symbol);
  add('D:'+n.symbol,{earth:n.symbol,upper:'T:'+upper.tian,general:'J:'+upper.tianjiang}, {void_position:d.xun.void_branches.includes(n.symbol)});
 }
 add('S:'+d.day.symbol,{home:d.day.home,upper:d.day.upper,direct_yin:d.day.direct_yin,lesson_slots:[1]},
  {void_home:d.xun.void_branches.includes(d.day.home),void_upper:d.xun.void_branches.includes(d.day.upper),void_yin:d.xun.void_branches.includes(d.day.direct_yin)});
 return output;
}
