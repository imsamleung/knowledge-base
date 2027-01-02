---
title: "直接提交、GitHub Flow 和 Git Flow 如何选择？"
kind: reference
description: "比较直接集成、短期拉取请求和长期发布分支，为小型技能仓库选择便于评审和回退的做法。"
keywords: ["GitHub Flow", "Git Flow", "主干开发", "分支保护", "压缩合并", "拉取请求", "main", "develop", "分支策略"]
tags: [git, collaboration]
sidebar_position: 10
related: [agent-skills/git/releases, agent-skills/git/github-actions, agent-skills/decision-guide]
last_verified: "2027-01-02"
---

## 什么场景适合 GitHub Flow？ {#models}

| 方法 | 适用场景 | 好处 | 成本 |
| --- | --- | --- | --- |
| 直接提交到 `main` | 只有一名作者、容易回退的私人试验 | 反馈快，步骤少 | 独立检查完成前，错误已进入共享分支 |
| 短期分支配合拉取请求（GitHub Flow） | 小型公开技能包或目录 | 可集中评审差异、预览结果并要求检查通过 | 创建 PR 和等待 CI 需要时间 |
| `develop` 配合发布和紧急修复分支（Git Flow） | 同时支持多条版本线，需要稳定版本并回补修复 | 可独立修复已发布版本，同时开发下一版 | 合并和解决冲突的工作增加，也可能漏掉回补 |

小型公开技能仓库适合**从状态良好的 `main` 创建短期分支**。修改通过评审和测试即可合并，[何时发布](./releases.md#cadence)可以另行决定。

[主干开发](https://dora.dev/capabilities/trunk-based-development/)强调频繁集成。直接提交和经过评审的短期分支都可以符合这项原则。如果功能分支保留数周，就会失去大部分好处。可对照 [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) 和 [Git Flow 原文与作者后来的建议](https://nvie.com/posts/a-successful-git-branching-model/)。

## 跟进一个拉取请求 {#pr}

假设独立提示词遗漏了“未知结果须保留为未知”的规则，而技能文件夹仍正常工作。需要修复的是包中生成提示词的程序和测试。

1. 确认工作区没有未处理的修改，本地基准与目标 `main` 一致。从该处创建 `fix/preserve-unknown-outcomes`，其他工作保留在原有分支。
2. 提供能复现问题的虚构输入、预期结果及修正后的提示词。避免将私人记录放入差异文件。
3. 向 `main` 提交拉取请求（PR），说明改了什么、哪些行为保持不变、测试过哪些安装格式。确认 ZIP 脱离源仓库仍可使用。
4. 检查通过并处理所有评审意见后合并，删除已合并分支。如果目录需要重新锁定版本，待**技能包的目标提交已存在**，再单独修改。

分支名称可以表达意图。`feature/portfolio-review` 增加功能，`fix/missing-reference` 修复功能，`docs/install-guide` 修改指南，`refactor/prompt-renderer` 保持行为并重构程序，`chore/update-actions` 维护工具。这些前缀是团队约定，Git 不会凭名称决定如何发布。

## 选择合并方法 {#merge}

| 方法 | 保留什么 | 成本 | 何时用 |
| --- | --- | --- | --- |
| Squash 压缩合并 | 每个 PR 一次提交 | 中间提交的标识符不会出现在主分支 | 包含多次试验提交的单一改动 |
| Merge commit 合并提交 | 原始提交和分支边界 | 历史图较复杂，回退时要多作判断 | 需要保留完整过程的系列修改 |
| Rebase and merge 变基合并 | 一系列线性排列的独立修改 | 提交标识符会改变，每次提交都要整理好 | 各步都有独立价值的修改 |

选择 Squash 时，标题应能独立表达改动，例如 `fix(prompt): preserve unknown outcomes`。如果发布工具会读取提交消息，要核对**最终**消息。工具未必能看到分支名称和中间提交。详见 [GitHub 合并方法](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges)。

## 保护主分支 {#protection}

为 `main` 设置[分支规则](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)，要求通过 PR 合并、通过每个 PR 都会运行的检查，并处理所有评审讨论。禁止强制推送和删除。单人维护时可要求 PR，但将强制批准人数设为零。有第二位评审者后，再要求一人独立批准。如果路径筛选导致必需检查被整个跳过，PR 可能一直等待。

如果合并后提示词失效，可以提交回退用的 PR，再测试原本失败的示例。[Git revert](https://git-scm.com/docs/git-revert) 会记录一个抵消原改动的新提交。如果技能包已经发布，还要推出修复版并检查目录锁定的版本。回退分支内容不会替换已经安装的文件。
