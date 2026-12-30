---
name: project-goals
description: 為三語筆記站訂立可觀察的成功條件，判斷文章、搜尋、閱讀體驗、私人資料、建站或發佈改動是否可以交付。把已確認且能重現的要求放進本機和 CI 檢查。
---

# 怎樣才算完成

讀者能從任何語言的入口找到可信的答案，直接開啟、引用和再次查閱。作者可從零篇開始逐步發佈。每次只挑受影響的情境，說清楚起始狀態、操作、預期結果及最容易被改壞的行為。新門檻要有基準和理由。

| 範圍 | 可觀察的結果 | 最接近問題的證據 |
| --- | --- | --- |
| 空站與首篇 | 三語首頁文案完整，空站每語五個 HTML 頁面，零主題、文章路徑和索引項目。首篇英文筆記自動形成一個主題，中文頁標示英文原文。 | `npm run test:empty`、`npm run test:first` |
| 內容與翻譯 | 草稿沒有正式路徑，未列出的文章可直達，兩者均不進入公開搜尋。譯文保留行為欄位和明確指定的英文錨點。來源版本經覆核才記錄。 | `npm run note -- check`、`npm run check:build`、[翻譯覆核](../../../maintenance/content-model.md#review-the-translation) |
| 閱讀與引用 | 從頭讀能說明輸入、決定及結果。直接開啟章節能查到適用版本、數值及限制。切換語言仍在對應章節，複製結果準確。 | [試讀並重現](../../../CONTRIBUTING.md#implementation-walkthroughs)、`npm run test:reader` |
| 搜尋與目錄 | 在[閱讀情境](../../../tests/browser/reader.spec.ts)查 `FIX-42`，三語均開到 `fields/values/table#lookup`。索引不全可保留輸入重試。返回長清單能找回位置和焦點。 | `npm run evaluate:search`、`npm run test:reader`、`npm run test:scale` |
| 私人資料 | 跨語言及重複匯入仍是同一項。移除後可復原。私人查詢不進入網址，損壞資料不被覆寫。 | [資料測試](../../../tests/personal.test.mjs)、[長清單](../../../tests/browser/scale.spec.ts)、`npm run test:e2e` |
| 操作與無障礙 | 桌面和窄屏、鍵盤和觸控、深淺色下都能完成任務。關閉浮層後焦點可見。停用 JavaScript 仍能讀正文和首個結果。 | `npm run test:e2e`、`npm run test:reader`、[手動驗收](../../../maintenance/development.md#手動驗收) |
| 複用與發佈 | 新站空白、三語、儲存鍵獨立，沒有來源文章、Skill、歷史或遠端。根目錄及項目前綴均可用。PR 只驗證，兩項檢查均通過才可按條件發佈。 | [建站測試](../../../tests/new-site.test.mjs)、臨時新站、[部署條件](../../../maintenance/development.md#events-and-gates)及實際執行紀錄 |

## 把穩定規則交給程式

同類決定有一致理由時，按[設計原則](../design-principles/SKILL.md)歸納，將可觀察的結果補到對應一行。先找現成檢查。資料結構交給型別或編譯器，排序和狀態交給單元測試，焦點及路由交給瀏覽器。用一個應通過和一個應失敗的例子驗證，讓現有[提交及 CI 流程](../../../maintenance/development.md#check-a-change)執行。避免為一次偏好加硬性限制。

只要求規劃時列驗收方法。實作時按 [AGENTS.md](../../../AGENTS.md) 驗證，交代實際結果和未驗證範圍。分開列出自動測試、人手覆核和線上結果。
