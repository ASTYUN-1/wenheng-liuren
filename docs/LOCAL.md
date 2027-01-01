# 在本机运行

在仓库根目录执行。开发和测试使用 Python 3.11 以上及 Node.js 24。Windows 若拦截 npm 的 PowerShell 入口，可用 `npm.cmd`。

## 公开文件

```sh
python -X utf8 scripts/prepare.py --check
python -X utf8 scripts/prepare.py
node examples/compare.mjs
npm test
```

第一条核对两份公开清单和古籍。第二条把古籍按原有层次复制进两个版本各自的书籍库。文件已相同则跳过，发现同名异本会停止。加 `--version v55` 或 `--version v63` 可以只准备其中一版。

如只想检索原文，直接运行 `python -X utf8 scripts/search.py 发用 --limit 5`，不需要上述准备步骤。

## 旧排盘引擎

两版的 [引擎清单](../v55/tools/liuren-direct/legacy-engine-manifest.json) 相同。需要自行提供匹配的 8 个文件。源目录包含 `index.html`、`index.js` 和 `js/` 下的六个脚本。请仅使用自己有权在本机运行且来源可信的副本。

```sh
python -X utf8 scripts/prepare.py --engine "/path/to/排盘工具魔改"
node v55/tools/liuren-resolved-chart.mjs --datetime 2026-10-18T13:22
node v63/tools/liuren-resolved-chart.mjs --datetime 2026-10-18T13:22
```

将引号内的路径换成自己的目录。脚本逐项核对文件指纹，只复制清单内的内容。排盘命令使用固定的演示时间，可能在本地写入排盘存档。若出现版本不符，请保留原校验值，先核对文件来源及换行。

## 七书索引

历史检索器按七个指定版本建库。[登记表](../v55/knowledge/liuren-book-index/20261112/catalog.json)列出了文件名、编码和 SHA-256。《壬归》已随公开古籍提供，另六份文本须自行在本地准备。传入的目录应当直接包含 `北海闲人/` 和 `现代著作/`。

```sh
python -X utf8 scripts/prepare.py --books "/path/to/书籍库"
python -X utf8 v55/tools/liuren_book_search.py build
python -X utf8 v55/tools/liuren_book_search.py check
python -X utf8 v55/tools/liuren_book_search.py search 四课 --book RG --limit 1
```

63 版把命令路径中的 `v55` 换成 `v63`。目录锚点从通过校验的本地文本读取。七书索引不包含目录外的现代资料。部分独立方法还会按各自登记表查询其他原件，缺少原件时请保留未验证状态。

## 可选插件及模型宿主

```sh
npm install --prefix v55/.opencode --ignore-scripts --no-audit --no-fund
npm test
```

这会补齐默认测试中的插件接口检查。要调试 63 版的历史宿主，可对 `v63/.opencode` 单独安装。完整宿主接入还涉及模型访问、派发环境、读写权限和原版依赖。

两版都保留了 `opencode.example.json` 配置示例。在独立副本中检查 `__ROOT__`、`__HOME__`，分别对应版本目录和本机用户目录。按本机环境核对路径、模型标识、插件及最小读写权限。模型授权应在宿主本机管理。仓库没有可直接启用的在线服务，不能仅靠重命名配置或替换校验值恢复完整宿主。

本机书籍、引擎、存档、索引、凭据和依赖目录已经列入忽略规则。提交前仍请检查暂存列表。
