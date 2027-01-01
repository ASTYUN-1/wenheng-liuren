// Retrieval authorization and result filtering; no semantic applicability claim.
export const SOURCE_TYPES=Object.freeze(['classical','modern_author','user_adopted','model_inference','engineering_parameter','tool_fact','original_case','old_ai','reality_feedback','experience']);
const libraries=new Set(['original_case','old_ai','reality_feedback','experience']);
const ordinaryActions=new Set(['book_search','book_outline','read_source','rule_search']);
export function evaluateQueryPolicy(q={}){
 const errors=[], add=(code,message)=>errors.push({code,path:'query',message});
 const mode=q.mode??'ordinary';
 if(!['ordinary','research'].includes(mode))add('QUERY_MODE','mode须为ordinary/research');
 if(!q.gap?.trim()||!q.purpose?.trim())add('QUERY_PURPOSE','须绑定真实缺口及检索用途');
 const types=q.sourceTypes??['classical','modern_author'];
 if(!Array.isArray(types)||!types.length||types.some(x=>!SOURCE_TYPES.includes(x)))add('QUERY_SOURCE','来源类型无效');
 if(mode==='ordinary'&&(!ordinaryActions.has(q.action)||types.some(x=>libraries.has(x))))add('ORDINARY_LIBRARY_DISABLED','普通占断禁止案例/经验/旧AI/反馈及旧缓存；原书和书内原例可查');
 if(mode==='research'&&q.researchAuthorized!==true)add('RESEARCH_OPT_IN','两库研究须显式researchAuthorized=true，不由动作名称自动开启');
 if(mode==='research'&&(!Array.isArray(q.excludedCaseIds)||q.blind!==true))add('RESEARCH_ISOLATION','研究检索须提供excludedCaseIds及blind=true；封存评测对象/答案不进入查询');
 return {schema:'liuren-query-policy-v1',allowed:!errors.length,errors,mode,sourceTypes:Array.isArray(types)?types:[],excludedCaseIds:q.excludedCaseIds??[],blind:q.blind===true,
  resultRequirements:['source_type','source_id','canonical_source_id','locator','conditions','limitations'],semanticApplicabilityChecked:false};
}
export function filterQueryResults(results,policy){
 if(!policy?.allowed)throw Error('QUERY_POLICY_DENIED');
 const accepted=[],rejected=[],seen=new Set();
 for(const r of results??[]){
  let reason=null;
  if(!policy.sourceTypes.includes(r.source_type))reason='source_type_filtered';
  else if(!r.source_id||!r.canonical_source_id||!r.locator||!Array.isArray(r.conditions)||!Array.isArray(r.limitations))reason='missing_provenance_or_conditions';
  else if([r.source_id,r.canonical_source_id,r.case_id,...r.case_ids??[],...r.origin_keys??[]].some(id=>id&&policy.excludedCaseIds.includes(id))||r.sealed_evaluation===true)reason='evaluation_isolation';
  else if(policy.blind&&(typeof r.contains_outcome!=='boolean'||typeof r.sealed_evaluation!=='boolean'||!Object.hasOwn(r,'case_id')||(r.case_id!==null&&typeof r.case_id!=='string')||(r.source_type==='original_case'&&!r.case_id)))reason='blind_metadata_missing';
  else if(policy.blind&&r.contains_outcome===true)reason='answer_leakage';
  // A copied source is one source; distinct locators remain available, never independent votes.
  const key=r.canonical_source_id+'|'+r.locator;
  if(!reason&&seen.has(key))reason='same_source_duplicate';
  if(reason)rejected.push({source_id:r.source_id??null,reason});
  else {seen.add(key);accepted.push({...r,independence_key:r.canonical_source_id,applicability:'model_review_required',outcomeIsolation:'declared-metadata-only; semantic review still required'});}
 }
 return {accepted,rejected,semanticApplicabilityChecked:false};
}

// Adapter boundary: authorize before running a trusted retrieval implementation,
// then filter before any source text is exposed to the analysis context.
export async function executeScopedQuery(query,{search,runRetrievalMode='ordinary'}={}){
 const policy=evaluateQueryPolicy(query);
 if(query.mode==='research'&&runRetrievalMode!=='research')policy.errors.push({code:'RESEARCH_STATE_REQUIRED',path:'runRetrievalMode',message:'研究运行与单次查询必须同时显式开启'});
 policy.allowed=policy.errors.length===0;
 if(!policy.allowed)return {policy,executed:false,accepted:[],rejected:[],semanticApplicabilityChecked:false};
 if(typeof search!=='function')throw Error('TRUSTED_RETRIEVAL_ADAPTER_REQUIRED');
 const results=await search({...query,policy});
 if(!Array.isArray(results))throw Error('RETRIEVAL_RESULTS_MUST_BE_NORMALIZED_ARRAY');
 return {policy,executed:true,...filterQueryResults(results,policy)};
}
