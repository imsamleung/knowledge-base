---
title: "直接提交、GitHub Flow 與 Git Flow 如何選擇？"
kind: reference
description: "比較直接整合、短期拉取請求與長期發佈分支，為小型技能倉庫選擇容易審閱及復原的做法。"
keywords: ["GitHub Flow", "Git Flow", "主幹開發", "分支保護", "壓縮合併", "拉取請求", "main", "develop", "分支策略"]
tags: [git, collaboration]
sidebar_position: 10
related: [agent-skills/git/releases, agent-skills/git/github-actions, agent-skills/decision-guide]
last_verified: "2027-01-02"
---

## 甚麼情況適合 GitHub Flow？ {#models}

| 方法 | 適用情境 | 好處 | 代價 |
| --- | --- | --- | --- |
| 直接提交到 `main` | 只有一名作者、容易復原的私人試驗 | 即時得到回饋，步驟少 | 獨立檢查完成前，錯誤已進入共用分支 |
| 短期分支配合拉取請求（GitHub Flow） | 小型公開套件或目錄 | 可聚焦審閱差異、預覽結果及要求檢查通過 | 開立 PR 及等候 CI 需時 |
| `develop` 配合發佈及緊急修正分支（Git Flow） | 同時支援多條版本線，需穩定版本及回補修正 | 可獨立修正已發佈版本，同時開發下一版 | 合併和解決衝突的工作增加，亦可能漏了回補修正 |

小型公開技能倉庫適合**從狀態良好的 `main` 開短期分支**。修改通過審閱及測試即可合併，[何時發佈](./releases.md#cadence)則可另行決定。

[主幹開發](https://dora.dev/capabilities/trunk-based-development/)重視頻繁整合。直接提交和經審閱的短期分支都可以符合這項原則。若功能分支維持數星期，便會失去大部分好處。可對照 [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) 及 [Git Flow 原文與作者後來的建議](https://nvie.com/posts/a-successful-git-branching-model/)。

## 跟進一個拉取請求 {#pr}

假設獨立提示詞遺漏了「未知結果須保留為未知」的規則，但技能資料夾仍正常運作。要修正的是套件內產生提示詞的程式及測試。

1. 確認工作目錄沒有未處理的修改，本機基準與目標 `main` 一致。從該處建立 `fix/preserve-unknown-outcomes`，其他工作保留在原有分支。
2. 提供能重現問題的虛構輸入、預期結果及修正後的提示詞。避免將私人紀錄放入差異檔。
3. 向 `main` 提交拉取請求（PR），說明改了甚麼、哪些行為維持不變、測試過哪些安裝格式。確認 ZIP 脫離原始倉庫仍可使用。
4. 檢查通過及處理所有審閱意見後合併，刪除已合併分支。如果目錄需要重新鎖定版本，待**套件的目標提交已存在**，再另開一次修改。

分支名稱可表達意圖。`feature/portfolio-review` 增加功能，`fix/missing-reference` 修復功能，`docs/install-guide` 修改指引，`refactor/prompt-renderer` 保持行為並重整程式，`chore/update-actions` 維護工具。這些前綴是團隊約定，Git 不會憑名稱決定如何發佈。

## 選擇合併方法 {#merge}

| 方法 | 保留甚麼 | 代價 | 何時用 |
| --- | --- | --- | --- |
| Squash 壓縮合併 | 每個 PR 一次提交 | 中途提交的識別碼不會出現在主分支 | 有多次試驗提交的單一改動 |
| Merge commit 合併提交 | 原有提交和分支界線 | 歷史圖較複雜，復原時要多作判斷 | 需要保留完整過程的系列修改 |
| Rebase and merge 變基合併 | 一系列線性排列的獨立修改 | 提交識別碼會改變，每次提交都要整理好 | 各步都有獨立價值的修改 |

選用 Squash 時，標題應能獨立表達改動，例如 `fix(prompt): preserve unknown outcomes`。若發佈工具會讀取提交訊息，要核對**最終**訊息。工具未必會看到分支名稱及中途提交。詳見 [GitHub 合併方法](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges)。

## 保護主分支 {#protection}

為 `main` 設定[分支規則](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)，要求經 PR 合併、通過每個 PR 都會執行的檢查，並處理所有審閱討論。禁止強制推送及刪除。單人維護時可要求 PR，但將強制批准人數設為零。有第二位審閱者後，再要求一人獨立批准。若路徑篩選令必需檢查整個略過，PR 可能一直等候。

若合併後提示詞失效，可提交復原用的 PR，再測試原本失敗的例子。[Git revert](https://git-scm.com/docs/git-revert) 會記錄一個抵銷原改動的新提交。若套件已經發佈，還要推出修正版及檢查目錄鎖定的版本。復原分支內容不會更換已安裝的檔案。
