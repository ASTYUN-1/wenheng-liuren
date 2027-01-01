import {SOURCE_TYPES,evaluateQueryPolicy} from './query-policy.mjs';
const fields=['sources','subquestions','roles','evidence','relations','disputes','verdicts','temporal_uses','quantity_uses'];
const present=v=>typeof v==='string'&&v.trim().length>0;
const formalTypes=new Set(['verdict','verdicts','judgment','judgments']);
const inactive=new Set(['invalid','invalidated','superseded','stale']);
const bindingFields=['chart_version','source_version','packet_version','packet_sha256'];
// This is a structural authority check, not detection of conclusions in prose.
export function containsFormalVerdict(v){
 if(!v||typeof v!=='object')return false;
 if(Array.isArray(v))return v.some(containsFormalVerdict);
 if(formalTypes.has(v.professional_record_type))return true;
 return Object.entries(v).some(([k,x])=>(formalTypes.has(k)&&(Array.isArray(x)?x.length>0:x!==null&&typeof x==='object'))||containsFormalVerdict(x));
}
export function validateProfessionalRecord(record={},options={}){
 const errors=[],warnings=[],strict=['completed','handoff','adjudication','delivery'].includes(options.phase);
 const issue=(code,path,message)=>errors.push({code,path,message});
 const need=(v,path,message)=>{if(!present(v))issue('MISSING_PUBLIC_BASIS',path,message);};
 const arrays={};
 for(const f of fields){if(record[f]!==undefined&&!Array.isArray(record[f]))issue('RECORD_ARRAY',f,'须为数组');arrays[f]=(Array.isArray(record[f])?record[f]:[]).filter((x,i)=>{if(!x||typeof x!=='object'||Array.isArray(x)){issue('RECORD_OBJECT',f+'.'+i,'每项须为对象');return false;}return true;});}
 const maps={};
 for(const f of fields){maps[f]=new Map();for(const x of arrays[f]){if(!x||!present(x.id)){issue('MISSING_ID',f,'每个记录须有稳定ID');continue;}if(maps[f].has(x.id))issue('DUPLICATE_ID',f+'.'+x.id,'ID重复');maps[f].set(x.id,x);}}
 const ref=(id,f,path)=>{if(!maps[f].has(id))issue('DANGLING_REFERENCE',path,'未登记引用 '+id);};
 const sources=(x,path,required=false)=>{if(required&&!(x.source_ids?.length))issue('SOURCE_REQUIRED',path,'须引用原文/用户/模型/工程参数的来源记录');for(const id of x.source_ids??[])ref(id,'sources',path+'.source_ids');};
 const deps=new Map();
 for(const x of arrays.sources){if(!SOURCE_TYPES.includes(x.type))issue('SOURCE_TYPE','sources.'+x.id,'不可混用原文、现代作者、用户、模型、工程参数和反馈');if(strict){need(x.locator,'sources.'+x.id+'.locator','须有可回读位置');need(x.version,'sources.'+x.id+'.version','须绑定来源版本');}if(x.type==='classical'&&x.fabricated===true)issue('FABRICATED_CLASSICAL','sources.'+x.id,'禁止伪造古籍原文');}
 for(const q of arrays.subquestions){if(strict)for(const f of ['event','participant','stage','success_criterion'])need(q[f],'subquestions.'+q.id+'.'+f,'逐问保留事件/当事人/阶段/成功标准');}
 for(const r of arrays.roles){const p='roles.'+r.id;ref(r.question_id,'subquestions',p+'.question_id');sources(r,p,strict);if(strict){need(r.duty,p+'.duty','职责须说明现实事项');need(r.actor_id,p+'.actor_id','须有程序盘对象');need(r.priority,p+'.priority','首要/辅助/条件身份须明确');}
  if(r.priority==='primary'&&r.manifestation==='absent'&&!r.plate_search)issue('PRIMARY_PLATE_SEARCH',p,'首要未入课传仍须查天地盘，不得弃用');
  if(r.replaces_primary===true&&['manifestation_only','score_only','void_only'].includes(r.replacement_basis))issue('ROLE_AUTO_REPLACEMENT',p,'辅助入传/高分/首要空弱不能自动替换职责');
  if(r.fixed_weight!==undefined)issue('UNAPPROVED_FIXED_WEIGHT',p,'不预置类神裁决比例');
 }
 for(const e of arrays.evidence){const p='evidence.'+e.id;sources(e,p,strict);if(e.question_id)ref(e.question_id,'subquestions',p+'.question_id');for(const id of e.role_ids??[])ref(id,'roles',p+'.role_ids');
  if(strict){for(const f of ['layer','target','scope','status','basis'])need(e[f],p+'.'+f,'须区分事实/解释/判断及目标范围状态公开依据');if(!Array.isArray(e.conditions))issue('CONDITIONS_REQUIRED',p,'条件须显式记录；无附加条件可用空数组');}
  if(e.score_meaning&&['probability','seasonal_dominance','outcome'].includes(e.score_meaning))issue('SCORE_SEMANTIC_OVERREACH',p,'0—10/5为工程参照，不等于概率、当令或成败');
  if(e.ghost_interpretation==='stronger_means_more_harm')issue('ADOPTED_GHOST_RULE',p,'旺鬼不为害口径保留；不可改为越旺越害');
  if(e.child_role==='medicine_control'&&e.automatic_equal_drain===true)issue('CHILD_TASK_CONFLICT',p,'医药制鬼任务不能机械等量叠加脱气');
  deps.set(e.id,e.depends_on??[]);
 }
 for(const e of arrays.evidence)for(const d of e.depends_on??[])ref(typeof d==='string'?d:d.id,'evidence','evidence.'+e.id+'.depends_on');
 const visiting=new Set(),done=new Set();function visit(id){if(visiting.has(id)){issue('EVIDENCE_CYCLE','evidence.'+id,'证据依赖成环');return;}if(done.has(id))return;visiting.add(id);for(const d of deps.get(id)??[])visit(typeof d==='string'?d:d.id);visiting.delete(id);done.add(id);}for(const id of deps.keys())visit(id);
 for(const r of arrays.relations){const p='relations.'+r.id;for(const id of r.evidence_ids??[])ref(id,'evidence',p);if(strict){for(const f of ['type','source','target','scope','basis'])need(r[f],p+'.'+f,'关系须说明方向、施受、范围及依据');if(!Array.isArray(r.conditions))issue('CONDITIONS_REQUIRED',p,'作用条件须记录');}if(r.type==='rescue'&&!r.relief_target)issue('RESCUE_TARGET',p,'救应须说明解除哪个具体阻碍');if(r.fact_implies_effect===true)issue('FACT_NOT_EFFECT',p,'五行/刑合事实不自动证明现实作用兑现');}
 for(const d of arrays.disputes){const p='disputes.'+d.id;for(const id of [...d.support_ids??[],...d.counter_ids??[]])ref(id,'evidence',p);if(d.status==='resolved'){if(!['retain','revise','overturn','undetermined'].includes(d.resolution))issue('DISPUTE_RESOLUTION',p,'须保留/修正/推翻/未定');for(const f of ['target','scope','basis','conditions_analysis','counter_analysis'])need(d[f],p+'.'+f,'须公开同一结果、作用范围、条件及最强反证的实质取舍');if(d.resolution==='undetermined'&&!d.gaps?.length)issue('UNDETERMINED_GAPS',p,'未定须保留具体缺口');}}
 for(const v of arrays.verdicts){const p='verdicts.'+v.id;ref(v.question_id,'subquestions',p);for(const id of v.evidence_ids??[])ref(id,'evidence',p);for(const id of v.dispute_ids??[])ref(id,'disputes',p);if(['vote_count','fixed_weights','omen_count'].includes(v.method))issue('NO_VOTING',p,'吉凶/神煞/格名/智能体数量不裁成败');if(strict){need(v.basis,p+'.basis','须有公开判断依据');need(v.outcome,p+'.outcome','须保留当前裁决');if(!v.counter_review)issue('COUNTER_REVIEW_REQUIRED',p,'须明确最强有效反证/无有效反证的依据');}}
 for(const t of arrays.temporal_uses){const p='temporal_uses.'+t.id;sources(t,p,strict);const future=['future_exit_void','future_fill_void','future_month','future_strength'].includes(t.basis_type);
  if(future&&!['preserve','cancel','weaken','replace','overwrite'].includes(t.original_state_operation))issue('TEMPORAL_OPERATION_REQUIRED',p,'未来时间用途须显式声明原盘操作；仅preserve合法，缺失/拼错不等于已核');
  if(future&&['cancel','weaken','replace','overwrite'].includes(t.original_state_operation))issue('FUTURE_REWRITES_ORIGINAL',p,'未来出旬/填空/月令/旺衰不得取消、削弱、替换原盘状态；正反吉凶方向均禁');
  if(future&&t.reverses_outcome===true)issue('FUTURE_FLIPS_OUTCOME',p,'不能以未来时间转化翻转原盘成败，用途标签timing亦不豁免；考试出成绩已出旬不能改通过，旺鬼未来转衰再害不能默认采用');
  if(t.basis_type==='new_reality_fact'&&(!t.revisit_id||!t.new_fact_id))issue('REALITY_REVISIT_REQUIRED',p,'新现实事实可显式回溯，须绑定事实及REVISIT记录');
  if(strict&&!['timing','original_chart_forecast','explicit_revisit'].includes(t.purpose))issue('TEMPORAL_PURPOSE',p,'区分应期、由原盘分析未来与新事实显式回溯');
 }
 for(const q of arrays.quantity_uses){const p='quantity_uses.'+q.id;sources(q,p,strict);if(q.void_adjustment==='automatic_second_half')issue('VOID_DOUBLE_HALVING',p,'旺衰空减不自动等于数量已减或必须二次折半');if(q.algorithm_approved_from_known_outcome===true)issue('OUTCOME_FIT_NOT_VALIDATION',p,'40折半接近22不得批准算法');if(strict&&!Array.isArray(q.void_ledger))issue('VOID_LEDGER_REQUIRED',p,'数量须说明状态空减、数量折减、应期及已计入环节');}
 if(strict){for(const f of ['sources','subquestions','roles'])if(!arrays[f].length)issue('PROFESSIONAL_RECORD_REQUIRED',f,'阶段要求公开专业记录');if(options.phase!=='handoff')for(const q of arrays.subquestions)if(!arrays.verdicts.some(v=>v.question_id===q.id))issue('QUESTION_NOT_COVERED','subquestions.'+q.id,'完成交付须逐问有当前裁决或有界未定');}
 const formalStrict=['completed','adjudication','delivery'].includes(options.phase)||options.requireBindings===true;
 for(const [field,opt,code] of [['chart_version','chartVersion','CHART_VERSION'],['source_version','sourceVersion','SOURCE_VERSION'],['packet_version','packetVersion','PACKET_VERSION'],['packet_sha256','packetSha256','PACKET_SHA256']]){
  const valid=field==='packet_version'?Number.isInteger(record[field])&&record[field]>=1:present(record[field]);
  if(formalStrict&&!valid)issue(code+'_REQUIRED',field,'正式专业记录须显式绑定当前盘/来源/packet版本及packet摘要，不得以缺失绕过');
  if(options[opt]!==undefined&&record[field]!==undefined&&record[field]!==options[opt])issue(code,field,'专业材料绑定与当前运行不一致');
 }
 warnings.push({code:'SEMANTIC_REVIEW_REQUIRED',path:'record',message:'结构/引用和已声明边界通过不证明取用、条件、反证裁决或预测正确；自由文本仍须模型专业复核'});
 return {schema:'liuren-professional-validation-v1',ok:!errors.length,errors,warnings,issues:errors,professionalCorrectnessChecked:false};
}
export function collectProfessionalRecord(state={},action={}){
 const record={};for(const f of fields)record[f]=[];
 const add=(r,{formal=false}={})=>{if(!r||typeof r!=='object')return;for(const f of fields){if(f==='verdicts'&&!formal)continue;for(const v of Array.isArray(r[f])?r[f]:[]){if(!v||typeof v!=='object')continue;const i=record[f].findIndex(x=>x.id===v.id);if(i<0)record[f].push(v);else record[f][i]=v;}}for(const f of bindingFields)if(r[f]!==undefined)record[f]=r[f];};
 add(state.packet?.value?.professional);add(state.professional);
 const base=Array.isArray(state.entries)?state.entries:Object.values(state.entries??{}),entries=new Map(base.map(x=>[x.id,x]));
 for(const e of action.changes?.upsert??action.changes?.entries??[]){const old=entries.get(e.id);entries.set(e.id,{...e,status:'valid',version:e.version??((old?.version??0)+1)});}
 const invalid=new Set([...entries.values()].filter(e=>inactive.has(e.status)).map(e=>e.id));
 // Defend standalone consumers too: do not trust a 'valid' label whose dependency
 // is absent, invalidated, or bound to an earlier entry version.
 let changed=true;while(changed){changed=false;for(const e of entries.values()){if(invalid.has(e.id))continue;if((e.dependsOn??[]).some(d=>{const target=entries.get(typeof d==='string'?d:d.id);return !target||invalid.has(target.id)||(typeof d==='object'&&d.version!==target.version);})){invalid.add(e.id);changed=true;}}}
 const invalidProfessionalIds=new Set();for(const e of entries.values())if(invalid.has(e.id)){invalidProfessionalIds.add(e.id);const r=e.content?.professional??e.content;for(const f of fields)for(const x of Array.isArray(r?.[f])?r[f]:[])if(x?.id)invalidProfessionalIds.add(x.id);if(r?.id)invalidProfessionalIds.add(r.id);}
 for(const e of entries.values()){if(invalid.has(e.id))continue;const c=e.content,formal=['judgment','report'].includes(e.kind);add(c?.professional??c,{formal});const mapping={evidence:'evidence',relation:'relations',dispute:'disputes',judgment:'verdicts',question:'subquestions',role:'roles',source:'sources'};if(c?.professional_record_type&&fields.includes(c.professional_record_type)&&(c.professional_record_type!=='verdicts'||formal))add({[c.professional_record_type]:[{...c,id:c.id??e.id}]},{formal});else if(mapping[e.kind]&&(c?.question_id||['question','source'].includes(e.kind)))add({[mapping[e.kind]]:[{...c,id:c.id??e.id}]},{formal});}
 for(const f of fields)record[f]=record[f].filter(x=>!invalidProfessionalIds.has(x.id));
 return record;
}
export function guard({state={},action={},result:actionResult}={}){
 const requested=action.stop_reason??action.stopReason??action.reason??action.stop?.reason??action.stop?.kind;
 const phase=action.operation==='dispatch'?'handoff':action.operation==='deliver'?'delivery':action.operation==='submit'&&actionResult?'completed':action.type==='STOP'||action.kind==='STOP'||action.action==='STOP'?(requested==='completed'?'completed':requested==='handoff'||requested==='handoff_adjudication'?'handoff':'analysis'):'analysis';
 const projected=state;
 const candidate=action.operation==='submit'&&actionResult?(actionResult.professional??{}):collectProfessionalRecord(projected,action);
 const result=validateProfessionalRecord(candidate,{phase,chartVersion:state.binding?.chartSha256,sourceVersion:state.binding?.sourceVersion,packetVersion:state.packet?.version,packetSha256:state.packet?.sha256});
 if(containsFormalVerdict(state.packet?.value))result.errors.push({code:'PREPARATION_VERDICT_FORBIDDEN',path:'packet',message:'中性packet不得预装正式裁决或nested/alias裁决对象'});
 for(const e of [...Object.values(state.entries??{}),...action.changes?.upsert??[]]){if(inactive.has(e.status))continue;const formal=containsFormalVerdict(e.content);if(formal&&!['judgment','report'].includes(e.kind))result.errors.push({code:'VERDICT_AUTHORITY_REQUIRED',path:'entries.'+e.id,message:'任意候选/事实/争点及nested/alias均不能夹带正式verdict；须原裁决者认证submit采用'});if((action.changes?.upsert??[]).includes(e)&&formal)result.errors.push({code:'VERDICT_SUBMIT_REQUIRED',path:'changes.'+e.id,message:'正式verdict不得通过普通upsert写入'});}
 const current=collectProfessionalRecord(state),next=collectProfessionalRecord(projected,action);
 for(const t of next.temporal_uses){if(t.basis_type!=='new_reality_fact'||current.temporal_uses.some(x=>x.id===t.id))continue;const fact=Object.values(state.entries??{}).find(x=>x.id===t.new_fact_id)??action.changes?.upsert?.find(x=>x.id===t.new_fact_id);const revisit=(action.type==='REVISIT'&&action.id===t.revisit_id)||state.actions?.some(x=>x.id===t.revisit_id&&x.type==='REVISIT');if(!fact||fact.kind!=='fact'||['invalidated','stale'].includes(fact.status)||!revisit)result.errors.push({code:'REALITY_REVISIT_NOT_BOUND',path:'temporal_uses.'+t.id,message:'新事实回溯须绑定有效fact及真实REVISIT动作，不能只填标签'});}
 const query=action.query??action.inputs?.query??action.input?.query;
 if(query){const p=evaluateQueryPolicy(query);result.errors.push(...p.errors);if(query.mode==='research'&&state.packet?.value?.retrievalMode!=='research')result.errors.push({code:'RESEARCH_STATE_REQUIRED',path:'query.mode',message:'普通占断运行不可通过单个检索参数切换研究模式，需packet.retrievalMode绑定research'});}
 result.ok=result.errors.length===0;result.issues=result.errors;
 return result;
}
export function project({state={},contextOnly=false}={}){
 const r=collectProfessionalRecord(state),v=validateProfessionalRecord(r);
 if(contextOnly){
  const limit=8,short=(value,max=160)=>typeof value==='string'?value.slice(0,max):value;
  const unresolved=r.disputes.filter(x=>x.status!=='resolved'||x.resolution==='undetermined');
  const entries=Array.isArray(state.entries)?state.entries:Object.values(state.entries??{});
  const formal=entries.filter(e=>['judgment','report'].includes(e.kind)&&!inactive.has(e.status));
  return {schema:'liuren-professional-context-v1',semantic_review_required:true,
   current_binding:{chart_version:short(state.binding?.chartSha256??null,256),source_version:short(state.binding?.sourceVersion??null,256),packet_version:state.packet?.version??null,packet_sha256:short(state.packet?.sha256??null,256)},
   binding_projection_truncated:[state.binding?.chartSha256,state.binding?.sourceVersion,state.packet?.sha256].some(value=>typeof value==='string'&&value.length>256),
   professional_counts:Object.fromEntries(fields.map(f=>[f,r[f].length])),
   review_summary:{open_disputes_total:unresolved.length,open_dispute_refs:unresolved.slice(0,limit).map(x=>({id:short(x.id),id_truncated:typeof x.id==='string'&&x.id.length>160,status:short(x.status??'unknown',32),resolution:short(x.resolution??null,32)})),guard_issues_total:v.errors.length,guard_issue_refs:v.errors.slice(0,limit).map(x=>({code:short(x.code,80),path:short(x.path,180)}))},
   full_record_access:{operations:['read_professional','read_packet','read_entry'],formal_entry_refs:formal.slice(0,limit).map(e=>({id:short(e.id),version:e.version??null})),instruction:'按运行时分页/索引定位完整专业投影、原始条目或packet professional；短版不提供全文，不证明没有未显示反证。'},
   omitted:{open_dispute_refs:Math.max(0,unresolved.length-limit),guard_issue_refs:Math.max(0,v.errors.length-limit),formal_entry_refs:Math.max(0,formal.length-limit)},
   invariant:'模型判断专业取舍；程序只核结构/引用/来源/版本/公开义务，未来时间不得反写原盘',preparation_required:['题意/成功标准','职责首取及条件递补','完整可信盘及天地盘定位','中性证据和争点'],adjudicator_required:['有效作用/制救','最强反证实质取舍','逐问裁决及数量应期','回答与当前裁决一致']};
 }
 return {professional:r,open_disputes:r.disputes.filter(x=>x.status!=='resolved'||x.resolution==='undetermined'),guard_issues:v.errors,semantic_review_required:true,
  current_binding:{chart_version:state.binding?.chartSha256??null,source_version:state.binding?.sourceVersion??null,packet_version:state.packet?.version??null,packet_sha256:state.packet?.sha256??null},
  invariant:'模型判断专业取舍；程序只核结构/引用/来源/版本/公开义务，未来时间不得反写原盘',preparation_required:['题意/成功标准','职责首取及条件递补','完整可信盘及天地盘定位','中性证据和争点'],adjudicator_required:['有效作用/制救','最强反证实质取舍','逐问裁决及数量应期','回答与当前裁决一致']};
}
