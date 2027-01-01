# 第 63 版 · 动态认知候选

历史版本标识为 `20261116-cognitive-runtime-63`。采用 2026 年 11 月 16 日的候选交付包。当时保留了 55 版的独立裁决，同时吸收了 62 版的专项规则和工具更新。

## 前提变了，哪些地方需要重看？

每一轮，模型读取当前问题、证据、争议和未完成的工作，再选择继续、深入、回访、核证或停止。程序记录动作、材料版本与依赖。前提被修正时，依赖它的旧证据、报告或复核会失效。模型仍需判断应该怎样修正结论。

| 想了解的内容 | 文件 |
| --- | --- |
| 决策、依赖、失效与恢复 | [动态运行时](tools/cognitive-runtime/index.mjs) |
| 长材料如何分次阅读 | [上下文投影](tools/cognitive-runtime/context-projection.mjs) |
| 如何记录分歧和反证 | [专业规则](runtime/liuren/20261116-cognitive-runtime-63/references/cognitive-professional.md) |
| 怎样与独立裁决者交接 | [宿主接口](tools/liuren-cognitive-host.mjs) |
| 如何复现前提修改 | [最小演示](../examples/compare.mjs) · [运行时测试](tests/cognitive-runtime/runtime.test.mjs) |

从仓库根目录运行以下命令即可查看虚构输入下的行为。

```sh
node examples/compare.mjs
node --test v63/tests/cognitive-runtime/context-budget.test.mjs v63/tests/liuren-cognitive-professional/professional.test.mjs
```

## 当时的验收状态

这一版留下了候选工程和测试。原生宿主的完整模型派发、回读、复核及交付尚未通过端到端验收，预测有效性也未建立。后续另有增量试验和独立的 v6 试点，都没有混入这份候选版本。

历史文件保留当时的指令与环境假设。请勿把旧发布脚本直接指向日常工作区。先读[本地接入说明](../docs/LOCAL.md)与[版本范围](../docs/SOURCES.md)。
