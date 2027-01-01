# Automatio for Zotero

[English](README.md) | 简体中文

就 [Zotero](https://www.zotero.org) 文库中的条目向 AI 智能体提问。[Automatio](https://automatio.ai) 的智能体会在网上查找资料，答案会成为一条笔记，并附上所用网页的链接。

![就一个条目提问，以及写有答案的笔记](docs/answer.zh-CN.png)

## 功能

| 位置 | 命令 | 得到什么 |
| --- | --- | --- |
| 右键点击一个或多个条目 | **Automatio → 就所选条目提问…** | 问题的答案，作为该条目下的笔记。选中多个条目时，笔记放在当前打开的分类中。 |
| 右键点击一个或多个条目 | **Automatio → 查找相关文献** | 最多十篇密切相关的文献，附标题、作者、年份和链接。 |
| 右键点击一个分类 | **用 Automatio 就此分类提问…** | 针对该分类全部条目的答案，作为分类中的笔记。 |
| **工具 → Automatio** | **研究一个问题…** | 答案成为“我的文库”中的一条新笔记。 |

适合提的问题：`这个结果有没有被其他研究重复验证？`、`这些研究中哪些以儿童为对象？`、`这些论文在哪些地方意见不一致？`

笔记会立即出现，并显示 Automatio 正在处理。十几秒到若干分钟后，答案会替换这段文字。其间可以关闭 Zotero，插件会在下次启动时继续。

Zotero 的界面语言为简体中文时，插件显示中文。欢迎在 issue 中指正译文。

## 设置

1. 从[最新版本](https://github.com/automatio-co/automatio-zotero/releases/latest)下载 `automatio.xpi`。在 Firefox 中请右键点击链接并另存。
2. 在 Zotero 中打开**工具 → 插件**，点击齿轮，选择从文件安装插件。
3. 在 [automatio.ai](https://automatio.ai) 注册，并在 [Integrations, API Keys](https://automatio.ai/integrations?tab=api-keys) 创建密钥，勾选 **Agent runs**。**Max credits per job** 用来限制一个问题最多消耗多少积分。
4. 在 Zotero 中选择**工具 → Automatio → 设置 API 密钥…**，粘贴密钥。

插件支持 Zotero 8 至 11，并通过 Zotero 自动更新。

## 费用

插件免费。使用它需要一个 Automatio 账号，注册免费，赠送 1,000 积分，无需银行卡。每个问题按工作量消耗积分。赠送的积分用完后，付费套餐每月 18 美元起（[价格](https://automatio.ai/pricing)）。

## 限制

- 答案由 AI 撰写，可能有错。引用之前请先打开来源核对。
- 智能体能看到条目的标题、作者、年份、刊名、DOI、网址和摘要。它看不到你的 PDF、批注和笔记，也打不开付费墙后的页面。
- 条目很多的分类可能放不下：先省略摘要，再省略排在最后的条目。插件会告诉你省略了多少条。

## 你的数据

- 插件只连接一个服务 `https://automatio.ai`，并且只在你使用命令或仍有未完成的问题时连接。发送的内容是你的 API 密钥、你的问题，以及上面列出的条目信息。
- 你的问题和答案保存在你的 Automatio 账号中，直到你删除：[隐私政策](https://automatio.ai/privacy)、[服务条款](https://automatio.ai/terms-of-service)。
- 密钥保存在你电脑上 Zotero 的密码存储中。
- 插件不收集使用数据。

## 帮助

请写信到 [support@automatio.ai](mailto:support@automatio.ai)，或在这里提交 issue。

MIT 许可证。插件包含 [marked](https://github.com/markedjs/marked)（MIT）。
