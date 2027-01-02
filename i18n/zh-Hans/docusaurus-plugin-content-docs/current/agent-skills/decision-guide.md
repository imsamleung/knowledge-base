---
title: "如何选择 Agent Skills 管理方式"
kind: reference
description: "比较四种管理方式，判断哪些内容可以共享、应该存放在哪里，以及何时值得发布新版本。"
keywords: ["Agent Skills", "SKILL.md", "管理方法", "技能目录", "GitHub Flow", "main", "发布"]
tags: [agent-skills, git]
sidebar_position: 1
related: [agent-skills/management/repositories, agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

先从最简单的做法开始，让用户自己保管私人数据。等到另一个工作区也需要同样的处理方法，就可以整理成技能包。如果多个技能包分别维护，读者又需要统一查找或组合使用，再建立目录。

## 根据使用场景选择起点 {#setups}

| 场景 | 建议起点 | 好处 | 成本或调整时机 |
| --- | --- | --- | --- |
| 一个人想用一段自述写简历 | 提示词和私人草稿 | 无需安装或提供 Git 历史 | 下次要重新说明规则 |
| 同一团队反复开展同类评审 | 在团队仓库加入项目技能 | 指南、示例和项目一起更新 | 其他团队需要复制技能才能复用 |
| 多人使用同一流程，各自保管记录 | 共享一个领域技能包，各自使用私人工作区 | 一次修复可供多人采用，无需共享记录 | 需要有人发布更新并测试安装 |
| 不同领域有各自的维护者和发布时间 | 每个领域一个仓库，另设锁定版本的目录 | 集中查找经过测试的技能包组合 | 每次升级都要再更新目录 |

一位维护者可以把六个相关的职业发展技能放在同一个包里。如果已有跨领域目录，只需在目录记录技能包位置、版本和提交。每项改动通过短期分支提交评审，按需发布，就不用独自维护六套发布流程。

## 根据问题查阅 {#decisions}

| 遇到的问题 | 可以比较的方案 |
| --- | --- |
| 哪些指令只应在需要时使用？ | [提示词、项目规则、技能与脚本](./management/skill-design.md#forms) |
| 哪些文件可以公开？ | [私人工作区、领域仓库、单一仓库与目录](./management/repositories.md#models) |
| 其他 AI 工具的用户如何使用？ | [提示词、技能文件夹、插件与离线包](./management/installation.md#delivery) |
| 私人副本如何更新？ | [快照、符号链接、Git submodule 与 subtree](./git/sync-skills.md#methods) |
| 开发要先建分支吗？ | [直接提交、GitHub Flow 与 Git Flow](./git/branching.md#models) |
| 每次合并都要发布吗？ | [按需、定期或每次满足条件时发布](./git/releases.md#cadence) |
| GitHub Actions 应该执行哪些任务？ | [检查、预览与发布](./git/github-actions.md#jobs) |
| 为什么安装后仍是旧版本？ | [用两个本地 Git 仓库做离线练习](./git/trace-version.md#result) |

## 追踪一次修改 {#example}

读者发现简历草稿把整个团队的工作都算到了自己头上。把原文留在私人工作区，用虚构段落复现问题，再到**领域技能包**里修正贡献归属规则和测试。

如果技能包已供他人使用，先评审修改、预览实际交付的文件，再发布修复版。若由目录指定版本，测试技能包后再更新目录锁定的版本。最后核对读者工作区实际安装的版本。即使技能包已修复，现有安装仍可能沿用旧指令。

假如出错的只是某个人记录中的日期，修正那份私人记录即可，技能包和目录都无需发布新版。
