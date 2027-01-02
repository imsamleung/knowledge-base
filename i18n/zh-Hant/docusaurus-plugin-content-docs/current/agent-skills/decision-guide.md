---
title: "如何選擇 Agent Skills 管理方式"
kind: reference
description: "比較四種管理方式，判斷哪些內容可以分享、應放在哪裏，以及何時值得發佈新版。"
keywords: ["Agent Skills", "SKILL.md", "管理方法", "技能目錄", "GitHub Flow", "main", "發佈"]
tags: [agent-skills, git]
sidebar_position: 1
related: [agent-skills/management/repositories, agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

先從最簡單的做法開始，讓使用者自行保管私人資料。當另一個工作區需要同一套處理方法，就值得整理成套件。到不同套件各自維護，而讀者需要在同一處查找或組合使用，才值得建立目錄。

## 按使用情境選擇起點 {#setups}

| 情境 | 建議起點 | 好處 | 代價或轉換時機 |
| --- | --- | --- | --- |
| 一個人想用一段自述撰寫履歷 | 提示詞與私人草稿 | 毋須安裝或提供 Git 紀錄 | 下次要重新交代規則 |
| 同一團隊反覆做相同審閱 | 在團隊倉庫加入項目技能 | 指引、範例與項目一同更新 | 其他團隊要複製技能才可重用 |
| 多人沿用同一流程，各自保管紀錄 | 共用一個領域套件，各自使用私人工作區 | 修正一次便可供多人採用，毋須分享紀錄 | 需要有人發佈更新及測試安裝 |
| 不同領域有各自的維護者和發佈時間 | 每個領域一個倉庫，另設鎖定版本的目錄 | 集中查找已測試的套件組合 | 每次升級都要再更新目錄 |

一個人維護六個相關的職涯技能，可以將它們放在同一套件。若已有跨領域目錄，只需在目錄記下套件位置、版本及提交。每項改動以短期分支提交審閱，按需要發佈，便毋須獨力維護六套發佈流程。

## 按問題查閱 {#decisions}

| 遇到的問題 | 可比較的方案 |
| --- | --- |
| 哪些指引只應在有需要時使用？ | [提示詞、項目規則、技能與腳本](./management/skill-design.md#forms) |
| 哪些檔案可以公開？ | [私人工作區、領域倉庫、單一倉庫與目錄](./management/repositories.md#models) |
| 其他 AI 工具的使用者如何採用？ | [提示詞、技能資料夾、外掛程式與離線套件](./management/installation.md#delivery) |
| 私人副本如何更新？ | [快照、符號連結、Git submodule 與 subtree](./git/sync-skills.md#methods) |
| 開發要先開分支嗎？ | [直接提交、GitHub Flow 與 Git Flow](./git/branching.md#models) |
| 每次合併都要發佈嗎？ | [按需要、定期或每次符合條件時發佈](./git/releases.md#cadence) |
| GitHub Actions 應該執行哪些工作？ | [檢查、預覽與發佈](./git/github-actions.md#jobs) |
| 為甚麼安裝後仍然是舊版？ | [用兩個本機 Git 倉庫做離線練習](./git/trace-version.md#result) |

## 追蹤一次修改 {#example}

讀者發現履歷草稿將全隊的工作算在自己身上。把原文留在私人工作區，用虛構段落重現問題，再到**領域套件**修正貢獻歸屬規則及測試。

如果套件已供他人使用，先審閱修改、預覽實際交付的檔案，再發佈修正版。若由目錄指定版本，測試套件後便更新目錄鎖定的版本。最後核對讀者工作區實際安裝的版本。即使套件已修正，現有安裝仍可能沿用舊指引。

假如出錯的只是某人紀錄中的日期，修正該份私人紀錄便可，套件和目錄都毋須發佈新版。
