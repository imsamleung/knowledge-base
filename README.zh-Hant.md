# Sam’s Notes

[English](README.md) · [简体中文](README.zh-Hans.md)

這個 Docusaurus 三語筆記站方便讀者直接打開章節、搜尋指令，並在瀏覽器收藏工程筆記。作者可以由空站開始，先發佈英文原文，再逐步加入繁中和簡中譯文。

## 在本機預覽三種語言

首次預覽只會在本機建置網站，不會發佈或新增文章。請準備 Git、npm 和 Node 22.14 或以上的 22.x 版本。若已選好相容的 Node 版本，可略過 `nvm use`。

1. 在剛下載的項目根目錄，按鎖檔安裝依賴並啟動預覽。`npm ci` 會重建本機的依賴目錄。

   ```sh
   nvm use
   npm ci --ignore-scripts --no-fund --no-audit
   npm run build
   npm run serve -- --host 127.0.0.1 --port 4317 --no-open
   ```

2. 開啟香港繁中首頁 `http://127.0.0.1:4317/knowledge-base/zh-Hant/`，切換至英文和簡中。你應該仍在首頁，控制項則會跟隨所選語言。
3. 開啟「所有主題」。空站會顯示提示，沒有示範文章。返回首頁，按 `/`，確認焦點移到搜尋框。
4. 按 Ctrl+C 停止伺服器。執行 `npm run note -- --preview concept` 可查看筆記大綱，過程不會建立檔案。

若網址不同，請核對[網站前綴](maintenance/development-and-deployment.md#site-address)。需要一邊修改一邊預覽時，可啟動[單語開發伺服器](maintenance/development-and-deployment.md#prepare-a-checkout)。

## 按需要查閱指南

維護指南以英文撰寫。以下連結直達相關章節。

| 需要 | 從這裏開始 |
| --- | --- |
| **入門教學** · 試用網站 | [在本機預覽三種語言](#在本機預覽三種語言) |
| **操作指南** · 撰寫和維護筆記 | [建立筆記](CONTRIBUTING.md#create-a-note) · [整理主題](maintenance/content-and-translation.md#organize-a-topic) · [翻譯與覆核](maintenance/content-and-translation.md#translate-and-check) |
| **操作指南** · 修改網站 | [更換文案](maintenance/design-and-architecture.md#change-the-site-copy) · [排查搜尋問題](maintenance/design-and-architecture.md#troubleshoot-search) · [預覽與排錯](maintenance/development-and-deployment.md#preview-and-troubleshoot) |
| **操作指南** · 驗證與發佈 | [選擇測試](maintenance/development-and-deployment.md#check-a-change) · [手動驗收](maintenance/development-and-deployment.md#manual-acceptance) · [Git 流程](maintenance/development-and-deployment.md#git-workflow) · [GitHub Pages](maintenance/development-and-deployment.md#set-up-and-maintain-publication) |
| **技術參考** · 查閱規格 | [文章欄位](maintenance/content-and-translation.md#front-matter) · [版面](maintenance/design-and-architecture.md#visual-design) · [模組分工](maintenance/design-and-architecture.md#module-map) · [CI 觸發條件](maintenance/development-and-deployment.md#events-and-gates) |
| **設計說明** · 了解取捨 | [產品原則](maintenance/design-and-architecture.md#product-principles) · [程式架構](maintenance/design-and-architecture.md#architecture) · [搜尋與排序](maintenance/design-and-architecture.md#search-and-ranking) · [資料保存與復原](maintenance/design-and-architecture.md#storage-and-recovery) |

## 參與項目

如要回報問題或建議改動，請參閱[貢獻指南](CONTRIBUTING.md)及 [PR 範本](.github/pull_request_template.md)。[AGENTS.md](AGENTS.md) 說明如何與編程助手協作。[維護文檔](maintenance)留在倉庫內，不會發佈成筆記。
