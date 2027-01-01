# 专业守门、AI视图和检索隔离

公开入口：`index.mjs`。本包不改稳定排盘/旺衰算法，不替模型选类神或裁成败。

`guard({state,action,result})` 与 `project({state})` 可直接注入 `createRuntime({professional})`。读取 `state.packet.value.professional`、有效 `entries[].content.professional` 及 `action.changes.upsert`。正式裁决只接受原裁决者认证submit的 `result.professional`，宿主必须将其保存为依赖绑定的judgment条目。普通upsert不能夹带verdict。失效条目及其内专业ID不能从packet旧快照复活。`dispatch`/`STOP handoff`查准备义务，`submit`实际结果及`deliver`/`STOP completed`查逐问裁决。

`validateProfessionalRecord(record,{phase,chartVersion,sourceVersion})` 返回 `{ok,errors,warnings,issues,professionalCorrectnessChecked:false}`。record包含 `sources,subquestions,roles,evidence,relations,disputes,verdicts,temporal_uses,quantity_uses` 数组；每项稳定id。sources的 `type` 使用query-policy公开来源枚举，并保留locator/version。专业正文见 `output/liuren-dynamic-upgrade-20261116/professional/条件化专业规则-63.md`；字段齐全不等于其条件成立。

正式提交record须同时包含`chart_version`、`source_version`、`packet_version`、`packet_sha256`。从当前动态context的`professional.current_binding`读取并照抄四项；chart_version是宿主已绑定的chartSha256，不擅换成另一层facts hash；packet_version为整数，packet_sha256是当前完整packet canonical摘要。缺一项或对应旧版都拒。校验调用应同时传`chartVersion,sourceVersion,packetVersion,packetSha256`；准备handoff可以使用外层绑定，正式裁决者须在submit中显式声明当前四项，不由主智能体事后给旧record补标签。

`createStrengthAIView(chartFacts,request,{shensha,roles,sourceVersion,chartVersion})` 实际调用原有 `calculateSelectedStrength` 和 `computeStrength`；request完全沿现有strength参数。已取得同上下文计算结果时，改用 `buildProfessionalAIView({chart,strength,engineStrength,...})` 避免重复计算。返回schema为 `liuren-professional-ai-view-v1`，分facts/calculation/explanation/professional/limitations/raw_receipts；带逐对象位置、课传、六亲、各阶段数值、pending完整原因和global_qi成员身份。旧公开数值原样保留。未知pending原因明确缺口，role仍标模型待审。最终Codex/OpenCode公开入口需由集成层真实挂接后单独验收。

`evaluateQueryPolicy(query)` 和 `filterQueryResults(results,policy)` 可供原生工具使用。`executeScopedQuery(query,{search,runRetrievalMode})` 在调用可信search后端前检查授权，再过滤结果后交分析上下文；search必须返回规范数组，不可将未过滤原文先塞给模型。普通run只允原书/规则；研究须runRetrievalMode和query.mode同时research、researchAuthorized=true、blind=true及excludedCaseIds。结果每项须给source_type/source_id/canonical_source_id/locator/conditions/limitations；blind下必须显式contains_outcome和sealed_evaluation布尔值及case_id（经验非单案可null，原案必填），缺失拒。排除列表同时对source/canonical/case/关联案身份生效。此适配器是可运行的策略及执行边界，未独自恢复或重建早期两库索引。若原后端仍有全局禁两库，须在集成层增加单独研究入口，不能偷偷修改普通默认。

示例：

```js
import * as professional from './index.mjs';
const policy = professional.evaluateQueryPolicy({
  mode:'research', researchAuthorized:true, action:'search-experience',
  gap:'制救条件缺口', purpose:'比较相同条件和反例',
  sourceTypes:['experience'], blind:true, excludedCaseIds:['holdout-001']
});
const result = await professional.executeScopedQuery({...policy,
  mode:'research', researchAuthorized:true, action:'search-experience',
  gap:'制救条件缺口', purpose:'比较相同条件和反例'
}, {runRetrievalMode:'research', search:trustedNormalizedLibrarySearch});
```

不可把来源分类和contains_outcome的自填声明当作答案隔离已语义验证；来源后端须保留真实来源，模型仍须核条件/反证。

验证：`node --test tests/liuren-cognitive-professional/*.test.mjs`。固定演示重新计算：`node output/liuren-dynamic-upgrade-20261116/professional/capture-tools.mjs`。样本无现实求测，不调用模型，不能证明预测改进。
上下文投影：`project({state,contextOnly:true})`只返回有界专业契约、当前绑定、分类总数、前8个未决争点ID/错误引用及省略计数，不返回完整record或AI视图。正文通过运行时分页索引、`read_entry`或`read_packet`按需取得；未在短版显示不表示没有反证。默认`project({state})`保留完整投影，供受控按需读取及审计兼容。
