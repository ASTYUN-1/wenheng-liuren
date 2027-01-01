# 动态认知运行时

这是实际执行的 Node 状态机。它在可信问题/盘/来源 packet 准备完成之后接管分析到交付的控制，保存事实、假设、证据、争点、义务、依赖、报告和复核版本。模型每轮给公开诊断和动作，程序核结构、权限、版本、预算及执行条件。程序不选类神、不替模型裁吉凶，也不根据字段齐全证明专业充分。

## 可运行入口

从工作区根目录运行，Node 24 无额外 npm 依赖：

```powershell
node --test tests/cognitive-runtime/*.test.mjs
node tools/cognitive-runtime/cli.mjs init --id demo --mode development --packet output/liuren-dynamic-upgrade-20261116/runtime/model-driven-synthetic/packet.json --binding output/liuren-dynamic-upgrade-20261116/runtime/model-driven-synthetic/binding.json --materials output/liuren-dynamic-upgrade-20261116/runtime/model-driven-synthetic/materials.json
node tools/cognitive-runtime/cli.mjs request --id demo --out output/demo-decision-request.json
```

外层实际模型读取 request 后，给 `liuren-cognitive-decision-v1` JSON，逐字复制 requestId 和 expectedVersion，写入决策文件，再执行：

```powershell
node tools/cognitive-runtime/cli.mjs decide --id demo --file output/demo-decision.json
node tools/cognitive-runtime/cli.mjs request --id demo
node tools/cognitive-runtime/cli.mjs context --id demo
node tools/cognitive-runtime/cli.mjs status --id demo
node tools/cognitive-runtime/cli.mjs recover --id demo
```

`--out` 使用独占创建，不覆盖既有证据。所有命令支持 `--store DIRECTORY`。`decide` 默认立即执行内置动作；外部宿主动作需要真实认证桥，可用 `--execute false` 保存已核决策后由宿主执行。CLI 不接受 JSON 自称 caller，不提供伪认证正式派发。`--mode live` 在普通 CLI 中会失败；可信宿主通过下述 API 初始化 live 状态。

## 动作与状态

决策的 diagnosis 只保存公开缺口和依据，不要求隐藏思维。action 严格字段为 `id,type,operation,target,purpose,gap,expectedChange,inputs,changes?,stopReason?`。

| 动作 | 可执行操作与作用 |
| --- | --- |
| CONTINUE | `record` / `assert_obligation` 写有来源条目、问题与义务；按具体工作继续 |
| DEEPEN | `read_material` 按已绑定材料ID读完整原文，可据结果登记新证据 |
| REVISIT | `revise` 修改已存在对象，强制传递失效所有后继；`correct_packet` 必须真实宿主重新认证 |
| VERIFY | `read_packet` / `read_entry` 核完整原盘/条目；读取带版本和hash，不以摘要限制信息访问 |
| STOP | `completed` 正常完成；`handoff` 暂停分析等待唯一裁决者；`needs_information` / `budget_exhausted` / `fault` 终止并保留缺口 |

动作大类允许模型按实际缺口组织分析路径。`revise` 必须是 REVISIT，正式外部操作统一走宿主桥。`handoff` 在事件/结果中明确标记边界并将 phase 设为 awaiting_adjudication，运行本身保留，随后可派唯一裁决者；其余停止原因写入 termination。`completed` 必须已有当前完整报告、原文阅读、五项有效复核、完整交付，且所有固定义务及问题得到处理。固定义务不能通过 init.obligations 删除。

DEEPEN/VERIFY还可以实际执行 `operation:'capability'`，例如 `target:'strength_01',inputs:{capability:'strength',request:{action:'strength',strength:{...现有参数}},dependsOn:[{id:'premise',version:1}]}`。程序只执行宿主初始化时注入的capabilities白名单只读闭包，不从模型接收模块路径或shell。执行有deadline和AbortSignal；超时/异常记fault且不伪造结果。成功写入kind=fact、source.type=tool_fact的版本条目，保存输入/原始回执全文及hash、packet/来源绑定；上游变更会使计算和依赖解释失效。CLI和OpenCode均注册 `tools/liuren-cognitive-capabilities.mjs` 的既有旺衰计算及原书book_search，后者只接受固定query/books/limit，普通能力不接案例/经验入口。工具事实仍不自动等于专业作用或成败。

正式报告只能首次提交，或消耗唯一原会话recheck发出的新版本许可。用REVISIT使旧报告失效不会增加裁决配额；不能另授权submit覆盖旧报告。相同request/回执仍幂等。正式判断、报告、review不能作为新正式结果的当前有效前提；它们保留在历史中。每次正式采用之后再检查全部有效依赖版本与无环，防止旧formal_judgment v1变成v2的自依赖。

条目使用 `{id,kind,content,dependsOn:[{id,version}],source?,scope?}`；runtime 自行维护 version/status。事实须有 source。普通模型只能写事实、假设、证据、关系、争点等，不能写正式 judgment/report/review，也不能经嵌套 verdicts 或 professional_record_type 别名夹带正式判断。新条目依赖已存在的有效版本，批内新建前提后继分两步写。循环依赖、陈旧引用、原条目种类变化均拒绝。

自动决策 context 默认最多65536个UTF8字节及48个条目，宿主在 `createRuntime({contextPolicy:{maxBytes,maxEntries,readPageBytes}})` 配置并于初始化固化；模型无权更改。最小字节预算16384，默认读取页4096字节。当前有效判断、未解争点、受影响对象和最近结果优先；义务、问题、条目总数/未解争点数、省略数量与分页入口常驻。`professional.project` 自动只请求 `contextOnly:true` 短版，不灌入全量专业记录。

大条目、原始工具回执、报告与lastResult在自动context中给明确摘要、hash、完整读取引用；完整state/packet/material/entry/执行结果不删除。`read_index target:'entries' inputs:{cursor:0,limit:8,kind:'dispute',unresolvedOnly:true}` 分页发现所有未解反证；同操作也读questions/obligations/materials/host等索引。`read_entry/read_packet/read_material` 可加 `inputs:{offsetBytes:0,maxBytes:4096}` 按UTF8边界读取JSON正文，按返回nextOffsetBytes续页；read_material同时保留id。`read_result target:动作ID` 分页读原始结果；`read_professional target:'professional'` 分页读完整当前专业投影。非条目section全文也可用read_index的offsetBytes/maxBytes模式。分页hash用于核同一版本，不把自动省略解释成证据不存在。

预算只约束runtime自动组装的当前决策context。显式完整工具读取结果、完整state大小及Codex/OpenCode宿主会话历史如何缓存/压缩由各自协议控制，不能据此声称整个宿主历史token恒定。

## 可信宿主 API

`index.mjs` 导出 `createRuntime`、`createHostBridge` 及动作/复核/义务常量。实例方法：

```js
const runtime = createHostBridge({
  storeDir,
  professional, // 真实 tools/liuren-cognitive-professional 包
  authenticate: async ({caller, operation, state}) => {
    // 必须由拥有原生会话上下文的适配器核 session/parent/agent/task。
    // JSON自报身份、一个可复制token字符串、普通CLI参数均不是证明。
    return await owningHostAuthenticates(caller, operation, state);
  }
});
await runtime.init({id, packet, packetReceipt, binding:{release,chartSha256,sourceVersion}, mode:'live', caller});
const request = await runtime.requestDecision(id);
const accepted = await runtime.acceptDecision(id,{requestId:request.requestId,expectedVersion:request.expectedVersion,decision});
// 内置动作
await runtime.execute(id,{expectedVersion:accepted.version,action:accepted.action});
// 或：原生宿主动作
const hostRequest = await runtime.hostRequest(id,{expectedVersion:accepted.version,action:accepted.action,caller});
```

hostRequest 先落盘 pendingHost、idempotencyKey 和当前版本，再允许宿主执行 `dispatch/recheck/submit/read_report/review/deliver/correct_packet`。`hostReceipt(id,{requestId,receipt,caller})` 要求：

```js
{schema:'liuren-cognitive-host-receipt-v1',requestId,stateVersion,
 status:'succeeded',taskId,result,hostEvidence:{/* 真实宿主证据 */}}
```

`status` 还可以为 failed/unknown。dispatch 成功绑定唯一原裁决者；后续请求及回执 taskId 必须相同。recheck 只一次，须当前报告连续原句和当前证据引用。submit 的 result 为 `{report,dependsOn,professional}`，正式 professional 必须显式绑定 `chart_version/source_version/packet_version/packet_sha256`，与当前 state.binding 和 packet 精确匹配；不能替旧报告补字段伪造当前来源。真实结果再次经专业 guard 后才采用为 formal_judgment，报告依赖这个判断版本。

read_report 返回 `{reportSha256,fullyRead:true}`。review 返回 `{reportSha256,checks}`，五项名称沿既有 REVIEW_CHECKS，每项须 checked、basis、当前 reportQuote、有效 evidenceRefs；unresolved 不可交付。review 自身依赖报告及每项证据，任何一项前提改动都会使旧 review/delivery 失效。deliver 返回 `{reportSha256,complete:true}`，仍核当前报告、复核和义务。

`previewHostReceipt` 使用完全相同的正式结果采用/guard 逻辑，但不写认知状态。宿主可用它先核实际结果，再保存旧 flow 数据，再提交正式 receipt。两个存储不因此变成原子事务：异常后仍须 pendingHost 对账，读取与交付端必须核 runtime 中有效报告与hash。

## 异常与恢复

状态通过每run磁盘锁、版本比较、临时文件原子rename提交。同决策/动作/回执重放必须摘要一致，内置动作重复提交返回原结果，不重复扣执行次数。工具结果不能 patch 预算、身份、版本或停止状态。

预算控制行动数、决策数、墙钟、重复动作、连续拒绝及无进展；模型超时记 fault。外部动作超时或传输失败但不知是否执行，保留 unknown pendingHost；recover 只返回原 request/idempotencyKey 并更新对账版本，禁止重派。原生宿主查询实际任务后以 reconciled:true 回当前版本回执，才继续；只有可信宿主证明 definitelyNotExecuted:true 才能解除失败预留。

活锁不被删除。死PID主锁可恢复。恢复临界区另有带PID/token的 lease；若恢复进程自身崩溃，报 ABANDONED_RECOVERY_LEASE，写owner前崩溃报 RECOVERY_OWNER_UNAVAILABLE。运维需先停止该run其他writer、核实owner确实不存在，再显式移除该run的 .lock-recovery 后重试；不自动删除未知或活lease。文件损坏/缺失版本不静默创建新盘。进程PID重用会保守阻塞而非强行抢锁。

## 已验和边界

当前42项测试通过，最终结果与源码hash见runtime验收记录。测试包括250条证据/30条未解反证的固定字节预算、巨大原始回执、UTF8分页完整重构、宿主预算不可由模型改写，以及实际专业包守门和正式record采用、依赖传递、旧报告/复核失效、越权/非法输出、超时、幂等、未知宿主回执、preview无写、两个子进程竞争及杀死锁持有进程后恢复。测试认证使用进程内fixture对象身份，只验控制合同，不是原生宿主认证。

实现者 Sol 对合成开发packet的9轮实际模型驱动在 `output/liuren-dynamic-upgrade-20261116/runtime/model-driven-synthetic/`。每轮读取真实 request 后再给decision，原始 request/decision/result均保存；实际发生DEEPEN、REVISIT及后继失效、按需VERIFY。最终是 needs_information；未进行正式可信排盘/裁决/交付，不能称真实宿主 completed。

本模块没有网络、模型SDK或spawn能力。`run({adapter:{kind:'fixture'|'host-model',decide}})` 是外层模型适配协议，不会让普通Node直接调用本会话原生子智能体。专业guard审计声明字段、引用及采用边界，无法理解全部自由文本或保证时间语义绝无偷换；仍需原裁决者及五项实质复核。预测准确率、模型遵守稳定性及跨模型成本对照未由此验证。网站/服务器、活动指针和冻结历史包不在本模块修改范围。
