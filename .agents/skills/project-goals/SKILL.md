---
name: project-goals
description: 把三語筆記站的需求轉成可觀察的成功條件，按受影響的子系統選擇證據。適用於定義範圍、訂立驗收標準、檢查完成度，或判斷改動是否可以交付。
---

# 怎樣才算完成

整體目標是讓讀者從任一語言的入口找到可信的答案，直接開啟、引用和再次查閱，也讓作者能從零篇開始逐步發佈。衡量讀者或作者能做到甚麼。文章數、點擊量和停留時間本身無法證明這些結果。

把需求寫成可檢查的情境，交代起始狀態、操作、預期結果，以及最容易被改壞的既有行為。只取下表受影響的部分，按[測試對照表](../../../maintenance/development.md#check-a-change)選用相應的 `npm run` 指令。

| 範圍 | 可觀察的成功條件 | 可用證據 |
| --- | --- | --- |
| 空站與首篇 | 空站三語可導覽，公開主題、文章路徑和索引項目均為零。發佈首篇英文筆記後，三語各有一個主題，中文頁標明英文原文。 | [空站驗收](../../../maintenance/development.md#空白網站)、`test:empty`、`test:first` |
| 內容質素 | 首次閱讀能解釋例子的輸入、決定和結果，直接查閱能辨識版本和限制。資料來源可核對，實測、模擬和示意清楚區分。 | [寫作指引](../../../CONTRIBUTING.md#implementation-walkthroughs)、重現例子、從章節連結試讀 |
| 撰寫與發佈 | 作者只加來源檔便能建立主題。草稿沒有正式路徑，未列出的文章仍可直達，兩者都不出現在公開搜尋。 | [內容可見性](../../../maintenance/content-model.md#identity-and-visibility)、`note -- check`、`check:build` |
| 搜尋與目錄 | 指定查詢能打開預期文章或章節。用反例排除誤配，索引失敗後可保留輸入重試。返回長目錄時還原篩選、位置和焦點。 | [搜尋驗證](../../../maintenance/architecture.md#check-search)、`evaluate:search`、`test:reader`、`test:scale` |
| 閱讀與翻譯 | 直接打開章節時，標題不被置頂欄遮擋。切換語言仍在對應章節，指令、數值與複製結果相同。英文可以先發佈，已覆核的譯文要對應正確來源版本。 | [翻譯覆核](../../../maintenance/translation.md#review-the-translation)、`check:i18n`、`test:reader` |
| 收藏與紀錄 | 同一篇跨語言只佔一個 ID。重複匯入不會增加副本，移除可以復原，損壞資料不被覆寫。 | [資料復原](../../../maintenance/architecture.md#storage-and-recovery)、`test:e2e`、`test:reader` |
| 操作與無障礙 | 桌面、窄屏幕、鍵盤和兩種配色均能完成指定操作。關閉浮層後焦點有去處。停用 JavaScript 仍可讀正文和第一個例子。 | [手動驗收](../../../maintenance/development.md#手動驗收)、`test:e2e`、`test:reader` |
| 複用設計 | 新站保留三語介面，使用獨立的儲存鍵。只有[清單](../../../scripts/starter.txt)內的檔案會帶過去，文章、Git 歷史、遠端連線及本倉庫專用的 Skill 均留在來源站。 | [建站測試](../../../tests/new-site.test.mjs)、實際產生的臨時新站 |
| 建置與部署 | 網域根目錄及項目前綴下的連結和資源可用。PR 只驗證，發佈須符合既有條件。 | [部署條件](../../../maintenance/automation.md#events-and-gates)、建置結果、相關 Actions 執行紀錄 |

若只要求規劃，列出驗收方法即可。實作或驗收時，按 [AGENTS.md](../../../AGENTS.md) 執行相應檢查。指出每項結果是通過、未通過或尚未驗證，附上能重現的輸入及實際觀察。區分自動測試、人手覆核與線上結果。

例如要求「三語搜尋都能直接查表」，可用[隔離閱讀測試](../../../tests/browser/reader.spec.ts)的 `FIX-42`。三個版本均要開啟文章 `fields/values/table` 的 `#lookup` 章節，並能讀到該值。只找到文章標題仍未達標。新提出的數值門檻要交代基準與理由，避免把單次測量當成長期承諾。
