# Sam’s Notes

[English](README.md) · [简体中文](README.zh-Hans.md)

這是一個用 Docusaurus 建立的三語筆記站。英文、香港繁體中文及簡體中文共用同一套版面。即使未有文章，首頁、所有主題、我的收藏、瀏覽紀錄和找不到頁面都可以使用。發佈第一篇筆記後，系統會按檔案路徑建立主題、側欄及搜尋索引。

## 預覽繁中版

先安裝 Git 和 npm，使用 [.nvmrc](.nvmrc) 指定的 Node 22。在項目根目錄執行以下指令。若已選好 Node 版本，可略過 `nvm use`。

```sh
nvm use
npm ci --ignore-scripts --no-fund --no-audit
npm run start -- --locale zh-Hant --host 127.0.0.1 --port 4317 --no-open
```

開啟 `http://127.0.0.1:4317/knowledge-base/zh-Hant/`。開發模式每次只載入一種語言。按 Ctrl+C 停止後，執行以下指令便可在同一個預覽切換三種語言。

```sh
npm run verify
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

英文首頁是 `http://127.0.0.1:4317/knowledge-base/`，簡中版是 `http://127.0.0.1:4317/knowledge-base/zh-Hans/`。網址前綴取決於 [site.json](site.json) 和[部署設定](maintenance/development.md#site-address)。

## 日常修改

- **[更換文案](maintenance/DESIGN.md#更換站名和文案)**　在 [site.json](site.json) 設定站名、各語言的兩段式首頁標題、描述和搜尋提示。已使用的站點應保留原有 `storage`，方便讀者繼續使用本機收藏和紀錄。
- **寫筆記**　執行 `npm run note -- --preview concept` 只會顯示大綱。決定動筆後再按照[寫作指南](CONTRIBUTING.md#create-a-note)建立草稿。英文可先發佈，譯文覆核後才上架。
- **使用 Git**　先閱讀 [.githooks](.githooks)，再執行一次 `npm run hooks` 啟用本機檢查。提交訊息採用 Conventional Commits。本機驗證不會發佈網站。

## 維護入口

| 工作 | 文檔 |
| --- | --- |
| 了解設計和修改位置 | [設計指南](maintenance/DESIGN.md) · [產品原則](maintenance/DESIGN.md#產品設計原則) · [程式架構](maintenance/DESIGN.md#程式架構) |
| 寫筆記、建立主題、翻譯 | [寫作](CONTRIBUTING.md) · [內容模型](maintenance/content-model.md) · [翻譯](maintenance/content-model.md#translate-and-check) |
| 檢查搜尋、收藏及瀏覽紀錄 | [搜尋與篩選](maintenance/DESIGN.md#搜尋與排序) · [手動驗收](maintenance/development.md#手動驗收) |
| 測試、提交、設定 GitHub Pages | [開發流程](maintenance/development.md) · [自動化及部署](maintenance/development.md#github-actions-and-pages) · [協作指引](AGENTS.md) |

搜尋在瀏覽器內執行，收藏及瀏覽紀錄可匯出成 JSON。維護文檔留在倉庫內，不會出現在筆記目錄。
