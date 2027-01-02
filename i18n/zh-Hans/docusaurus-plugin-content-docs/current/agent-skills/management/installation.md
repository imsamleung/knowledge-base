---
title: "在不同 AI 工具中安装和测试技能"
kind: how-to
description: "将同一套指令制成提示词、文件夹或插件，分别核对工具发现了什么、实际执行了什么，以及如何回退更新。"
keywords: ["Agent Skills", "SKILL.md", "Codex", "Claude Code", "Gemini CLI", "OpenCode", "插件市场", "ZIP", "跨工具", "交付流程图"]
tags: [agent-skills, distribution]
sidebar_position: 30
related: [agent-skills/management/skill-design, agent-skills/git/releases]
last_verified: "2027-01-02"
---

两个人要用同一个工作记录技能。一人只有聊天窗口，另一人可以安装团队工具。前者适合收到一份完整提示词，后者可以使用技能文件夹或插件。两边用同一段自述验收。

![同一份 work-story 源文件可制成独立提示词、技能文件夹、项目 ZIP 或插件。](./figures/delivery-formats.svg)

**做一次缺失文件测试。** 假设区分团队与个人成果的规则放在 `references/credit.md`。如果只写“请阅读 credit.md”，没有附件的聊天工具就无从读取。独立提示词要直接包含规则。文件夹和 ZIP 则要在无法访问源仓库时，仍能从安装位置打开参考文件。

## 选择交付方式 {#delivery}

| 交付方式 | 适用场景 | 优点 | 取舍 |
| --- | --- | --- | --- |
| 可独立使用的提示词 | 聊天界面不支持技能 | 粘贴即可，无需安装 | 每次要手动使用，文件访问和脚本要另找办法 |
| 单个技能文件夹 | 只需处理一项任务 | 体积小，容易检查和移除 | 遗漏配套文件可能导致技能失效 |
| 项目起始模板或离线 ZIP | 团队想采用一组指定技能 | 可复现已评审的文件组合，无需逐一下载 | 要替换旧副本，处理本地修改 |
| 通过市场安装插件 | 多人需要搜索技能包并管理安装 | 一个包可提供多个流程 | 各工具的清单、信任设置和更新方式不同 |

制作提示词时，要包含关键判断规则和必读参考内容。将“打开所附模板”换成实际字段。如果聊天界面无法运行某一步所需的工具，说明限制或提供人工检查方法，避免声称功能完全相同。

## 选择一个安装范围 {#scope}

1. 先检查来源、参考资料、可执行文件和所需权限。将 ZIP 解压到临时文件夹，核对预期文件清单。保留现有技能的本地修改，避免直接覆盖。
2. 如果要团队共享指定版本，选择项目级安装。用户级安装方便跨项目使用，但可能出现第二份副本。每次只测试一个范围。
3. 把整个 `work-story/` 文件夹复制到选定位置。留意是否多套了一层，变成 `work-story/work-story/SKILL.md`。按照工具文档重新加载。

| 工具 | 项目级示例 | 用户级示例 |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/` | `~/.agents/skills/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | `~/.claude/skills/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | 别名 `.agents/skills/` | 别名 `~/.agents/skills/` |
| [OpenCode](https://opencode.ai/docs/skills/) | 兼容路径 `.agents/skills/` | 兼容路径 `~/.agents/skills/` |

以上是直接放置技能文件夹的例子。实际使用时需要核对工具版本和工作区信任设置。插件可能在命令前加上自己的名称。如果通过市场分发，可从同一份来源生成并验证 `.agents/plugins/marketplace.json` 的 [Codex 清单](https://developers.openai.com/codex/plugins/build)和 `.claude-plugin/marketplace.json` 的 [Claude Code 清单](https://code.claude.com/docs/en/plugins/create-marketplace)。

## 分项测试和回退 {#check}

目标是让不同工具作出相同的关键判断。例如有人只提供一段自述，并拒绝分享附件，工作记录技能仍应生成有用的草稿。先准备空白测试项目、虚构数据及一份经过评审的技能。试用这个[完整示例](./skill-design.md#example)无需注册代码托管平台。

| 检查 | 通过的证据 | 失败时先查 |
| --- | --- | --- |
| 能否发现 | 工具列出预期技能和位置 | 文件夹放错、隐藏文件遗漏或工作区信任设置 |
| 能否正确选用 | 明确要求时会执行，翻译请求则不会触发 | 名称重复或描述过于宽泛 |
| 行为是否正确 | 工作坊示例只记录一次签到工作，出席人数未知 | 版本错误、参考资料遗漏或规则冲突 |
| 能否移植 | 全新项目无需读取作者的源仓库也能通过 | 绝对路径、脚本或未说明的工具依赖 |

记下工具版本、技能包修订、安装范围、输入和实际结果。只查过文档，标记为**文档列明**。工具列出技能，可标记为**已发现技能**。只有真正执行过的案例才可标记为**已测试行为**。

更新前分别保存旧版本和本地修改。替换受管理的文件后，重新加载并重复测试。如果有检查未通过，还原旧文件夹或重新安装上一版，再确认实际加载的副本。移除技能时要保留用户记录。
