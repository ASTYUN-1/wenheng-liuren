# 第 55 版 · 独立裁决

历史版本标识为 `20261114-tool-reliability-55`，冻结于 2026 年 11 月 14 日。

这一版把“谁准备材料”和“谁做判断”分开。准备者保留问题原意、当时已知的事实、盘面和有争议的地方。裁决者独立阅读材料，逐问给出判断和依据。复核者检查引用、计算、职责、阶段和结论是否对得上。必要时由原裁决者补核一次。

## 读一条完整路线

1. 从[研判入口](runtime/liuren/20261114-tool-reliability-55/entry.md)进入[共同判断规范](runtime/liuren/20261114-tool-reliability-55/references/judgment-core.md)，再按实际所问选择[专项](runtime/liuren/20261114-tool-reliability-55/domains/)。
2. 对照[取用与定位](runtime/liuren/20261114-tool-reliability-55/methods/positioning.md)和[分析路由](tools/liuren-analysis-route.mjs)，看程序负责检查哪些输入。
3. 读[独立裁决](runtime/liuren/20261114-tool-reliability-55/methods/adjudication.md)与[输入输出约束](tools/liuren-adjudication-contract.mjs)，看看已知答案怎样被挡在输入之外。
4. 对照[一致性核对](tools/liuren-consistency-audit.mjs)、[交付流程](tools/liuren-flow-control.mjs)和[测试样例](tools/tests/liuren-consistency-audit.test.mjs)。

在仓库根目录可以单独运行以下测试。

```sh
node --test v55/tools/tests/liuren-adjudication-contract.test.mjs v55/tools/tests/liuren-consistency-audit.test.mjs
```

这个历史版本在日常研判时不检索案例或经验库。维护工具保留源码，案例与经验数据不随仓库发布。原工程中的宿主路径和运行记录只说明历史环境。安装和校验以[当前接入说明](../docs/LOCAL.md)为准。
