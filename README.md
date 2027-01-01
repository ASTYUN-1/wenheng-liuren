# 问衡六壬

把同一份材料交给 AI，怎样让它独立判断？有一条前提后来被纠正，已经写好的判断里，哪些还站得住？

这里保存了问衡在 2026 年 11 月做的两次尝试。第 55 版把准备材料、独立裁决和复核分开。第 63 版进一步记录证据之间的依赖，让模型有机会回头核对前提。

| 版本 | 从哪里读起 | 可以观察什么 |
| --- | --- | --- |
| [55 · 独立裁决](v55/) | [共同判断规范](v55/runtime/liuren/20261114-tool-reliability-55/references/judgment-core.md) · [17 个专项](v55/runtime/liuren/20261114-tool-reliability-55/domains/) | 输入如何保持中立，裁决之后如何核对原问、盘据和报告 |
| [63 · 动态认知候选](v63/) | [分析方法](v63/runtime/liuren/20261116-cognitive-runtime-63/references/cognitive-professional.md) · [运行时源码](v63/tools/cognitive-runtime/index.mjs) | 模型如何选择下一步，前提变化后如何识别受影响的判断 |
| [20 份六壬古籍](classics/) | [壬归](classics/佚名/壬归.txt) · [六壬心镜](classics/唐宋/六壬心镜-唐-徐道符.txt) · [六壬大全](classics/明代/六壬大全-明-郭载騋.txt) | 对照原文、定位出处，区分原书与项目归纳 |

## 一分钟看懂两版的区别

在仓库根目录运行。演示使用 Node.js 24 和虚构材料，无需模型密钥、网络或第三方排盘引擎。

```sh
node examples/compare.mjs
```

55 版先接收一份合成材料，再拒绝夹带已知结果的输入。63 版先登记周五交付的约定，再把交付时间改到下周一。运行时会标记依赖原约定的“周六验收”判断已经失效。可以直接修改[演示代码](examples/compare.mjs)，观察两次校验的结果。

## 查原文

用 Python 3.11 或更高版本按文字检索，结果带文件名和行号。书名筛选可以省略。

```sh
python -X utf8 scripts/search.py 四课 --book 壬归 --limit 3
```

## 跑测试

```sh
python -X utf8 scripts/prepare.py
npm test
```

准备命令校验公开文件，并为两版复制需要的古籍。默认测试无需安装 npm 包。缺少旧引擎和 OpenCode 插件时，各有一项依赖测试会明确跳过。

如需接上自己的排盘引擎副本、建七书索引或查宿主配置，见[本地接入说明](docs/LOCAL.md)。版本出处、删减与测试范围见[发布说明](docs/SOURCES.md)。

## 使用边界

这里是两个历史工作流的研究源码。63 版保留候选状态。测试检验的是程序行为，无法据此推断预测准确率。仓库不提供在线解课、MCP 服务地址、案例库或模型凭据。

自研程序与项目自撰说明按 [MIT](LICENSE) 发布。古籍原文及归属于原作者的引文单独标识，见[书目说明](classics/README.md)。
