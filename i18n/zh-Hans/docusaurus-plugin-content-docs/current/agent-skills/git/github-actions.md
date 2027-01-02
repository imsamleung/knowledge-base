---
title: "如何为技能仓库设计 GitHub Actions"
kind: how-to
description: "规划持续集成、可下载预览和受控发布。从一次文件遗漏比较手动触发、标签触发和 Release Please。"
keywords: ["GitHub Actions", "workflow_dispatch", "pull_request", "持续集成", "Release Please", "upload-artifact", "Dependabot", "SHA-256", "CI 流程图"]
tags: [git, github-actions, distribution]
sidebar_position: 30
related: [agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

评审者需要**在公开前先试用实际交付的 ZIP**。先确保能从干净的仓库副本构建技能包。这个设计通过 PR 生成预览包，另行批准后，才由可信任务创建发布草稿。

![CI 失败就返回 PR 修正。预览通过后验证合并结果，再批准要发布的提交。](./figures/actions-gates.svg)

**为什么要检查两次？** PR 预览只代表当时测试的版本。Squash 合并后，`main` 会有另一个提交。先测试最终修订并记下完整 SHA，再在可信任务中构建并验证发布文件。即使文件名相同，也不应直接发布不受信任的 PR 产物。

## 分开检查、预览和发布 {#jobs}

| 建议工作流 | 触发条件 | 成果及好处 | 成本或限制 |
| --- | --- | --- | --- |
| `ci.yml` | 目标为 `main` 的 `pull_request`，以及推到 `main` 的 `push` | 合并前尽早发现问题，合并后再核对集成结果 | 两次运行可能重复工作，必需检查宜精简 |
| `preview.yml` | PR 或手动请求 | 提供临时 ZIP 和 SHA-256 校验值，测试实际交付内容 | 占用存储空间且会到期，例如可保留七天 |
| `release.yml` | 对 `main` 已批准的提交执行 `workflow_dispatch` | 创建有标签和已评审附件的发布草稿 | 需要维护者授权并完成发布 |

如果预览成本低，可以合并到 CI 的其中一项任务，省去第二个工作流。跨工具测试成本较高时，可由评审者按需请求预览。参见 GitHub 的[事件筛选](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)和[工作流产物](https://docs.github.com/en/actions/tutorials/store-and-share-data)。临时产物可能在读者安装前已经过期。

## 按仓库分配检查 {#checks}

| 对象 | 在干净副本中检查 | 能发现的问题 |
| --- | --- | --- |
| 领域技能包 | 验证名称、描述、相对路径和示例，构建所有承诺交付的格式并核对清单 | 提示词漏掉必需规则，或单个技能 ZIP 依赖其他文件夹 |
| 目录 | 按完整 commit SHA 获取每个批准的来源，核对名称和版本，重新生成工具清单并组装整合包 | 指定提交与版本不符，或开发者本地仓库掩盖了遗漏的依赖 |
| 安装后的技能包 | 解压到全新项目，列出技能，测试应该触发和不应触发的请求 | 工具发现技能，但触发条件太宽而选错技能 |

[actions/checkout](https://github.com/actions/checkout) 默认只获取一个提交。要明确将目录指定的来源分别检出到不同路径。获取前核对允许的仓库，将外来文件作为数据处理。如果测试需要模型或凭据，列明哪些检查仍需人工执行。日志和压缩包都不应包含私人输入。

## 找出解压后没有技能的原因 {#zip}

工作区有 `.agents/skills/work-story/SKILL.md`，测试也通过。预览工作流直接上传文件夹，下载后却找不到技能。[actions/upload-artifact](https://github.com/actions/upload-artifact#uploading-hidden-files) 默认会忽略隐藏文件和文件夹。

1. 按交付清单准备文件。根据所选格式，包含 `.agents/` 或 `.claude-plugin/` 等必需路径，排除 `.git/`、凭据和私人记录。
2. 将选定文件打成名称明确的 ZIP。检查压缩包内的条目，包括名称以点号开头的文件夹，再计算校验值。
3. 上传 ZIP 和校验值。在另一个干净的任务中[下载产物](https://github.com/actions/download-artifact)，核对校验值，解开内层 ZIP，确认预期路径存在，再测试这批文件。
4. 如果检查失败，暂停发布。一律上传仓库的隐藏文件可能会同时公开机密。

**验收方法。** 评审者只拿到下载的 ZIP。安装后应找到 `.agents/skills/work-story/SKILL.md` 和所有被引用的文件。如果工具列出技能名称，却无法打开参考文件，说明发现技能这一步通过了，但技能包仍未通过验收。

## 选择一种发布触发方式 {#triggers}

| 触发方式 | 适用场景 | 好处 | 成本 |
| --- | --- | --- | --- |
| [手动触发](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) | 不常发布 | 维护者可以选择时机和候选版本 | 默认分支必须已有该工作流，同时要验证选定的 Git 引用和版本 |
| 推送发布标签 | 团队已有评审和保护标签的做法 | 一次 Git 操作就能启动打包 | `v*` 也会匹配无效版本，发布前须核对版本和提交 |
| [Release Please](https://github.com/googleapis/release-please-action) | 修改频繁，并一致采用[约定式提交](https://www.conventionalcommits.org/en/v1.0.0/) | 自动维护发布 PR、建议版本和变更日志 | 须设置权限和规则，Squash 标题失准可能导致改动分类出错 |

指定一个工作流负责创建标签和发布条目。两个工作流同时处理可能互相冲突。采用 Release Please 时，自定义 ZIP 仍需另设打包和上传步骤。

## 保护发布步骤 {#guardrails}

来自不受信任 PR 的检查只需仓库读取权限，不应获得发布凭据。第三方 Actions 应锁定经过评审的完整 commit SHA，可由 [Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates) 提议更新。只向需要写入的受信任发布任务授予 `contents: write`。参见 [GitHub Actions 安全指南](https://docs.github.com/en/actions/reference/security/secure-use)和[任务权限](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

手动发布时，锁定 `main` 上已批准的提交，在受信任环境中重新构建并测试，将通过验证的同一批文件放入草稿。核对标签最终指向该提交。[GitHub CLI 的 `--verify-tag`](https://cli.github.com/manual/gh_release_create) 会检查标签是否存在，仍须另行确认它指向预期提交。公开前核对文件名、校验值和发布说明。任何检查失败都应保留候选版本，暂缓公开。
