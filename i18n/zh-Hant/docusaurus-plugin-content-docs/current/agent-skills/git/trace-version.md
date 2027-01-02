---
title: "用兩個 Git 倉庫追蹤目錄鎖定的版本"
kind: tutorial
description: "用兩個臨時本機倉庫驗證為何更新套件不會改變目錄的選版，以及怎樣只復原目錄更新。"
keywords: ["目錄鎖定版本", "Git SHA", "git show", "git revert", "離線練習", "VERSION", "main"]
tags: [git, versioning]
sidebar_position: 40
related: [agent-skills/management/repositories, agent-skills/git/releases]
last_verified: "2027-01-02"
---

## 先估計目錄會選哪個版本 {#result}

套件已更新至 `0.2.1`，安裝程式讀取的目錄仍指定 `0.2.0` 所在的提交。如果安裝程式遵照目錄設定，**取得的仍是 `0.2.0`**。下表顯示更新目錄，再單獨復原該次修改的結果。

| 操作 | 套件的 `main` | 目錄選定的版本 |
| --- | --- | --- |
| 在目錄記下套件的第一個提交 | `0.2.0` | `0.2.0` |
| 只更新套件 | `0.2.1` | `0.2.0` |
| 在目錄提交新的指定版本 | `0.2.1` | `0.2.1` |
| 復原目錄最後一次修改 | `0.2.1` | `0.2.0` |

這裏用 `VERSION` 代替完整的套件清單。`PIN` 儲存完整的 Git 提交識別碼。每次比較都讀取已提交的檔案，只修改工作目錄而未提交，不會影響結果。

## 動手做離線練習 {#run}

開啟新的終端機，準備 `sh`、`mktemp` 及支援 [`git init -b main`](https://git-scm.com/docs/git-init) 的 Git。範例已用 Git 2.47.0 驗證，毋須網絡、AI 工具或 GitHub 帳戶。腳本會在新的暫存資料夾建立兩個倉庫，各自在本機設定虛構提交者，執行後保留倉庫供檢查。整個過程不會安裝技能或對外發佈。

請一次過執行整段指令。如果只想推算結果，可逐次找出 `show_lab_versions` 的呼叫，與上表各行對照。

<!-- include: pin-demo -->

## 核對結果 {#verify}

暫存路徑之後應顯示以下四行。

<!-- include: pin-result -->

[`git show`](https://git-scm.com/docs/git-show) 先在**目錄倉庫**讀取 `HEAD:PIN`，再到**套件倉庫**讀取該提交的 `VERSION`。若在目錄倉庫查找套件的 SHA，便會失敗。套件倉庫若只擷取了部分歷史，也可能缺少指定提交。應從核准來源擷取該修訂，若無法取得就明確報錯。自動改用 `main` 會在沒有提示下改變結果。

[`git revert`](https://git-scm.com/docs/git-revert) 會在目錄新增一個提交，恢復原有選版，套件歷史維持不變。練習只驗證如何選取提交。現有安裝、發佈附件及模型行為要另外測試。

想再試一次，可略去最後的復原指令，重新執行整段範例。最後一行會改為選取 `0.2.1`。完成後，只需移除該次執行所顯示的暫存資料夾。
