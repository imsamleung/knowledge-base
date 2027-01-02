---
title: "如何為技能倉庫設計 GitHub Actions"
kind: how-to
description: "規劃持續整合、可下載預覽及受控發佈。從一次檔案遺漏比較手動觸發、標籤觸發及 Release Please。"
keywords: ["GitHub Actions", "workflow_dispatch", "pull_request", "持續整合", "Release Please", "upload-artifact", "Dependabot", "SHA-256", "CI 流程圖"]
tags: [git, github-actions, distribution]
sidebar_position: 30
related: [agent-skills/git/branching, agent-skills/git/releases]
last_verified: "2027-01-02"
---

審閱者需要**在公開前先試用實際交付的 ZIP**。先確保能從乾淨的倉庫副本建置套件。這個設計由 PR 產生預覽包，另經批准後，才交由受信任的工作建立發佈草稿。

![CI 失敗便返回 PR 修正。預覽通過後驗證合併結果，再批准要發佈的提交。](./figures/actions-gates.svg)

**為甚麼要檢查兩次？** PR 預覽只代表當時測試的版本。Squash 合併後，`main` 會有另一個提交。先測試最終修訂並記下完整 SHA，再在受信任的工作中建置及驗證發佈檔案。即使檔名相同，也不應直接將未受信任 PR 的產物發佈。

## 分開檢查、預覽及發佈 {#jobs}

| 建議工作流程 | 觸發條件 | 成果及好處 | 代價或限制 |
| --- | --- | --- | --- |
| `ci.yml` | 目標為 `main` 的 `pull_request`，以及推到 `main` 的 `push` | 合併前盡早發現問題，合併後再核對整合結果 | 兩次執行可能重複工作，必需檢查宜精簡 |
| `preview.yml` | PR 或手動要求 | 提供暫存 ZIP 及 SHA-256 校驗值，測試實際交付內容 | 佔用儲存空間並會到期，例如可保留七天 |
| `release.yml` | 對 `main` 已批准的提交執行 `workflow_dispatch` | 建立有標籤及經審閱附件的發佈草稿 | 需要維護者授權並完成發佈 |

如果預覽成本低，可以合併到 CI 的其中一項工作，省去第二個流程。跨工具測試成本較高時，審閱者可按需要啟動預覽。可參閱 GitHub 的[事件篩選](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)及[工作流程產物](https://docs.github.com/en/actions/tutorials/store-and-share-data)。暫存產物可能在讀者安裝前已過期。

## 按倉庫分配檢查 {#checks}

| 對象 | 在乾淨副本中檢查 | 能發現的問題 |
| --- | --- | --- |
| 領域套件 | 驗證名稱、描述、相對路徑及範例，建置所有承諾交付的格式並核對清單 | 提示詞漏掉必需規則，或單一技能 ZIP 依賴其他資料夾 |
| 目錄 | 按完整 commit SHA 取得每個核准來源，核對名稱及版本，重新產生工具清單並組裝整合包 | 指定提交與版本不符，或開發者本機倉庫掩蓋了遺漏的依賴 |
| 安裝後的套件 | 解壓到全新項目，列出技能，測試應觸發及不應觸發的請求 | 工具找到技能，但觸發條件太寬而選錯技能 |

[actions/checkout](https://github.com/actions/checkout) 預設只擷取一個提交。要明確將目錄指定的來源分別取到不同路徑。擷取前核對允許的倉庫，將外來檔案當作資料處理。若測試需要模型或憑證，列明哪些檢查仍要人手進行。日誌及壓縮檔都不應包含私人輸入。

## 找出解壓後沒有技能的原因 {#zip}

工作目錄有 `.agents/skills/work-story/SKILL.md`，測試也通過。預覽流程直接上載資料夾，下載後卻找不到技能。[actions/upload-artifact](https://github.com/actions/upload-artifact#uploading-hidden-files) 預設會略過隱藏檔案及資料夾。

1. 按交付清單準備檔案。根據所選格式，加入 `.agents/` 或 `.claude-plugin/` 等必需路徑，排除 `.git/`、憑證及私人紀錄。
2. 將選定檔案製成有明確名稱的 ZIP。檢查壓縮檔內的項目，包括名稱由點號開頭的資料夾，再計算校驗值。
3. 上載 ZIP 及校驗值。在另一個乾淨的執行環境[下載產物](https://github.com/actions/download-artifact)，核對校驗值，解開內層 ZIP，確認預期路徑存在，再測試這批檔案。
4. 若檢查失敗，暫停發佈。若一律上載倉庫的隱藏檔案，可能會一併公開機密。

**驗收方法。** 審閱者只拿到下載的 ZIP。安裝後應找到 `.agents/skills/work-story/SKILL.md` 及所有被引用的檔案。若工具列出技能名稱，卻無法開啟參考檔案，代表搜尋成功，但套件仍未通過驗收。

## 選擇一種發佈觸發方式 {#triggers}

| 觸發方式 | 適用情境 | 好處 | 代價 |
| --- | --- | --- | --- |
| [手動觸發](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) | 不常發佈 | 維護者可選擇時機和候選版本 | 預設分支必須已有該工作流程，亦要驗證選定的 Git 參照及版本 |
| 推送發佈標籤 | 團隊已有審閱及保護標籤的做法 | 一次 Git 操作便啟動封裝 | `v*` 亦會匹配無效版本，發佈前須核對版本及提交 |
| [Release Please](https://github.com/googleapis/release-please-action) | 修改頻繁，並一致採用[約定式提交](https://www.conventionalcommits.org/en/v1.0.0/) | 自動維護發佈 PR、建議版本及變更紀錄 | 須設定權限及規則，Squash 標題失準可能令改動分類出錯 |

指派一個流程負責建立標籤及發佈項目。兩個流程同時處理可能互相衝突。採用 Release Please 時，自訂 ZIP 仍需另設封裝及上載步驟。

## 保護發佈步驟 {#guardrails}

來自未受信任 PR 的檢查只需倉庫讀取權限，不應取得發佈憑證。第三方 Actions 應鎖定經審閱的完整 commit SHA，可由 [Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/configuring-dependabot-version-updates) 提議更新。只向需要寫入的受信任發佈工作授予 `contents: write`。可參閱 [GitHub Actions 安全指引](https://docs.github.com/en/actions/reference/security/secure-use)及[工作權限](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

手動發佈時，鎖定 `main` 上已批准的提交，在受信任環境重新建置及測試，將同一批通過驗證的檔案放入草稿。核對標籤最終指向該提交。[GitHub CLI 的 `--verify-tag`](https://cli.github.com/manual/gh_release_create) 會檢查標籤是否存在，仍須另行確認它指向預期提交。公開前核對檔名、校驗值及發佈說明。任何檢查失敗都應保留候選版本，暫緩公開。
