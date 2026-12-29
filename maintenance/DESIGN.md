# 三語筆記站設計與重建指令

這份規格適用於空白網站，也適用於已有數百篇筆記的知識庫。讀者可以從首頁搜尋一個值、按主題找資料，或直接打開文章的某個章節。文章數量為零時，網站仍有完整的三語介面。

[建立另一個空站](#建立另一個空站) · [給 Codex 的指令](#給-codex-的指令) · [更換站名和文案](#更換站名和文案) · [畫面規格](#畫面規格) · [功能與用例](#功能與用例) · [程式架構](#程式架構) · [驗收](#驗收)

## 建立另一個空站

**這個倉庫已經是空站。** 只想在這裏寫筆記，可直接看[繁中快速入門](../README.zh-Hant.md)。需要獨立項目時，從已有提交的來源倉庫根目錄執行以下指令。將 `field-notes` 和 `Field Notes` 換成新資料夾名稱及站名。

```sh
nvm use
npm run new:site -- ../field-notes "Field Notes"
cd ../field-notes
npm ci --ignore-scripts --no-fund --no-audit
npm run hooks
npm run note -- check --strict
npm run verify
npm run serve -- --host 127.0.0.1 --port 4317 --no-open
```

在瀏覽器開啟 `http://127.0.0.1:4317/field-notes/zh-Hant/`。移除 `zh-Hant/` 可預覽英文，改成 `zh-Hans/` 可預覽簡中。若已使用 [.nvmrc](../.nvmrc) 指定的 Node 22，可略過 `nvm use`。`npm run hooks` 只啟用新倉庫的本機 Git 檢查。

[建立工具](../scripts/new-site.mjs)只讀取同一個 `HEAD` 和當中的[檔案清單](../scripts/starter.txt)。先提交想沿用的共用改動。父目錄須已存在，目標須在來源項目以外，使用小寫英數及連字號，且尚未建立。工具會拒絕原有目錄、同名儲存鍵及清單內的符號連結。

| 新站帶入 | 新站另行建立或留空 |
| --- | --- |
| 三語介面、樣式、字型授權、內容工具、測試、維護指南和 GitHub Actions | `main` 沒有提交、分支歷史、標籤或遠端連線 |
| 來源站已提交的 UI 文案和主題樣式 | 新站名、npm 名稱、獨立的本機儲存鍵和 `local/field-notes` 預覽設定 |
| 英文及兩個譯文目錄的 `.gitkeep` | 無文章、博客、範例主題、翻譯紀錄、搜尋資料、瀏覽紀錄或既有建置產物 |

測試使用的虛構筆記由程式在臨時目錄產生。它們不會出現在新站。更換站名後再按下節調整首頁文案。新站首次提交前可用 `git status --short --branch` 和 `git diff --cached` 檢視內容。日後才按[發佈指南](automation.md)設定 GitHub。

## 給 Codex 的指令

### 從目前項目建立全新的三語網站

在來源項目開啟 Codex，可直接貼上整段。示例選用新的資料夾及站名，也可以連同你自己的三語文案一起貼上。

```text
請閱讀 maintenance/DESIGN.md、AGENTS.md 和 site.json，以這個項目目前已提交的設計建立另一個 Docusaurus 網站。
新目錄是 ../field-notes，站名是 Field Notes。先檢查 Git 狀態和目標路徑，保留來源項目及未提交的改動。
執行 npm run new:site -- ../field-notes "Field Notes"。目標若已存在便停止寫入該目錄。
之後只修改新站。保留英文預設、香港繁體中文、簡體中文、深淺色模式、導覽、空白畫面、搜尋、目錄、收藏、瀏覽紀錄、閱讀工具、測試和 GitHub Actions。
用我提供的文案更新 site.json 和需要本地化的介面標籤。未提供的介面文字沿用原有三語版本。
不要加入文章、假主題、博客、舊譯文、舊 Git 歷史、遠端連線、個人資料或追蹤服務。
按 .nvmrc 選 Node，執行 npm ci --ignore-scripts、npm run note -- check --strict、npm run verify 和 npm run test:e2e。
再用 npm run test:first、npm run test:reader 和 npm run test:scale 驗證之後加入內容的情況。測試資料只可出現在臨時目錄。
檢查 1440px、390px 和 320px 三語畫面。確認正式建置每種語言都沒有文章路徑、主題或索引項目。
最後列出預覽指令、文案位置、Git 狀態和驗證結果。不要推送或發佈。
```

### 已有 Docusaurus 項目

以下指令在目標項目使用。先把來源項目放在旁邊，並把第一行改成實際路徑。

```text
設計來源在 ../knowledge-base。請先讀來源的 maintenance/DESIGN.md 和兩個項目的協作規則。
保留目標站的 Git 歷史、未提交檔案、現有網址、已有內容及品牌。把來源當成唯讀設計參考。
比對兩邊的 Docusaurus 版本、package.json、鎖檔、語言、路由和 theme 覆寫。列出衝突後逐項合併，不要整份覆蓋。
對齊三語設定、色彩、字體、導覽、主題目錄、文章版面、搜尋與私人清單。每個外掛只註冊一次，每個首頁只保留一個路由。
保留目標站原有 storage 鍵。若從未設定，使用一個跟來源站不同的穩定鍵。
如果目標站沒有文章，維持空白，切勿加入展示內容。有文章才把原本的路由及文案接上新介面，提供舊連結的對照和驗證結果。
在臨時目錄測試第一篇文章。完成後執行 npm run verify 及 npm run test:e2e，按設計指南驗收三語、鍵盤、深淺色和手機版。
回報改過的檔案、需要覆核的差異、未能執行的測試和本機預覽方法。不要推送或發佈。
```

### 日後只換介面文案

```text
請按 maintenance/DESIGN.md 更新本項目的三語介面文案，使用下方提供的站名、首頁標題、描述和搜尋提示。
保留英文標題斷詞所需的空格，香港繁中和簡中各自採用自然的用語。檢查導覽、空白提示、按鈕名稱和 404 頁面。
保留網址、儲存鍵、互動和排版。不要建立文章。執行 npm run verify 和 npm run test:e2e，列出仍待我提供的文案。
```

## 更換站名和文案

| 要改甚麼 | 修改位置及注意事項 |
| --- | --- |
| 站名、標語、預設項目名稱 | [site.json](../site.json) 的 `title`、`tagline` 和 `repository`。正式網址可由環境變數覆蓋。同步修改三份 README 的標題。 |
| 首頁大標題 | `locales.en.heading`、`locales.zh-Hant.heading`、`locales.zh-Hans.heading` 各含兩段。第二段用強調色。英文第一段末尾按需留空格，中文字直接相連。 |
| 首頁描述及搜尋框 | 同一語言的 `description` 供頁面描述使用，`placeholder` 應舉出該站讀者會搜尋的資料類型。 |
| 共用文字及無障礙名稱 | [useLibrary.ts](../src/useLibrary.ts) 集中常用名稱。元件的 `t(en, hk, cn)` 處理局部訊息。Docusaurus 的原生控制項用 [繁中](../i18n/zh-Hant) 和 [簡中](../i18n/zh-Hans) 內的 `code.json` 與 `docusaurus-theme-classic/navbar.json`。 |
| 識別圖案、顏色、字型 | [mark.svg](../static/img/mark.svg) 同時用於導覽列和瀏覽器圖示。[palette.css](../src/styles/palette.css) 控制主題。改字型時一併更新 [授權檔](../static/licenses)。 |
| 收藏與瀏覽紀錄 | `storage` 是穩定前綴。在同一網域建立另一個項目時使用不同值。已發佈項目只改站名時保留原值。 |

網站預設語言為 `en`。繁中的路徑代號是 `zh-Hant`，HTML 語言是 `zh-Hant-HK`。簡中兩者均為 `zh-Hans`。切換語言保留所讀頁面。以下路徑均省略網域、項目前綴及可選的語言前綴。

## 畫面規格

### 首頁與導覽

```text
[圖案 站名]  主題  我的收藏  瀏覽紀錄                      搜尋  語言  明暗

                         軟件工程筆記
                  [ 🔍  搜尋筆記、指令、API…      / ]
                      最近瀏覽的筆記（有才顯示）

按主題瀏覽                                                所有主題 →
┌───────────────────────────────────────────────────────────────┐
│                       攤開的書本圖案                          │
│                       暫時未有筆記                            │
│                 發佈後，筆記會按主題排列。                    │
└───────────────────────────────────────────────────────────────┘
```

- 站名連回首頁。桌面導覽高 3.875rem，左側跟隨閱讀位置顯示選取狀態，右側保留搜尋、語言及明暗切換。頁面本身已有搜尋框時，頂部搜尋只顯示圖示。
- 首頁 H1 置中，背後為 19px 間距的淡色點陣。搜尋框寬度最多 42rem，高度至少 3.65rem。沒有資料時用虛線圓角框、書本圖案、一行狀態和一句說明。保留「所有主題」入口。
- 首篇文章發佈後，主題卡取代空白提示。首頁最多列六個主題，窄版最多四個。最近瀏覽只顯示仍存在的一篇。收藏和快速查閱各最多三篇，快速查閱先選不同主題。有資料才顯示該組。
- 手機把主要導覽放入抽屜，語言、模式和搜尋留在頂部。抽屜內可用 Tab 巡覽，Esc 關閉並將焦點交回開啟按鈕。

### 各頁的資訊次序

| 入口 | 先看到甚麼 | 操作及空白狀態 |
| --- | --- | --- |
| [首頁](../src/pages/index.tsx) `/` | 大標題、搜尋、最近瀏覽、按主題瀏覽 | 首頁搜尋接受鍵盤輸入。空站顯示三個常用頁面捷徑，輸入後交代暫時未有筆記。 |
| [所有主題](../src/pages/topics.tsx) `/topics/` | 頁名、標籤入口、篩選及主題卡 | 卡頭打開主題。分類有獨立連結及篇數。沒有分類或標籤時省去相應項目。 |
| [主題目錄](../src/directory/TopicPage.tsx) `/topics/<topic>/` | 主題名稱、返回入口、篩選、分類及文章 | 跳至分類保留全部文章，篩選才縮窄結果。只得一篇也保留分類標題。命中別名時顯示摘要及關鍵字。 |
| [標籤](../src/theme/DocTagsListPage/index.tsx) `/docs/tags/` | 標籤與篇數 | 依 Docusaurus 的永久連結打開[結果頁](../src/theme/DocTagDocListPage/index.tsx)。空站沒有標籤入口。 |
| [文章](../src/theme/DocItem/Layout/index.tsx) `/docs/<topic>/<slug>/` | 導覽路徑、頁名、類型、核對日期與操作 | 參考資料略過閱讀時間。背景連結在正文前，延伸閱讀、引用及標籤在文末。每篇可以直接打開。 |
| [我的收藏](../src/pages/bookmarks.tsx) `/bookmarks/` | 頁名、備份、還原、篩選、排序及卡片 | 空白時說明如何收藏，仍可匯入備份。移除按鈕與文章連結分開。 |
| [瀏覽紀錄](../src/pages/history.tsx) `/history/` | 日期、時間、文章、收藏及移除 | 依本機日期分組，只在有紀錄而且沒有篩選時顯示整批清除。 |
| [找不到頁面](../src/theme/NotFound/index.tsx) | 404、當前語言標題、搜尋與所有主題 | 由網址前綴辨認語言。搜尋連到該語言的 `/#search`，抵達後聚焦搜尋框。 |

### 顏色、字體與間距

[樣式入口](../src/styles/site.css) 載入[語意色及尺寸](../src/styles/palette.css)，再套入 Infima 變數。第一次進站用深色，讀者可自行切換。程式碼在淺色使用 GitHub 配色，在深色使用 VS Dark。

| CSS 變數 | 淺色 | 深色 | 使用位置 |
| --- | --- | --- | --- |
| `--surface-page` | `#fff` | `#0b1120` | 頁面、導覽 |
| `--surface-sidebar` | `#f8fafc` | `#0f172a` | 側欄、卡片底、表頭 |
| `--surface-raised` | `#fff` | `#1e293b` | 輸入框、浮層 |
| `--surface-selected` | `#eef2ff` | `#23304b` | 選取及指向狀態 |
| `--surface-code` | `#f1f5f9` | `#1c2741` | 行內程式碼 |
| `--text-primary` | `#0f172a` | `#f1f5f9` | 標題 |
| `--text-body` | `#26344a` | `#d6deec` | 正文 |
| `--text-muted` | `#475569` | `#a2b1c8` | 摘要、提示及數字 |
| `--border-subtle` | `#e2e8f0` | `#28354c` | 分隔線 |
| `--border-control` | `#79869a` | `#74839d` | 輸入及操作邊界 |
| `--accent` | `#4f46e5` | `#a5b4fc` | 連結、重點文字 |
| `--focus-ring` | `#4f46e5` | `#818cf8` | 鍵盤焦點框 |
| `--success` | `#047454` | `#6ee7bc` | 成功、部分主題圖示 |
| `--warning` | `#92400e` | `#fbd38d` | 警告、部分主題圖示 |
| `--danger` | `#b42335` | `#fda4af` | 破壞性操作 |

- 英數使用隨站提供的 Inter，程式碼使用 JetBrains Mono。繁中依次選用 PingFang HK、Noto Sans HK、Noto Sans TC 和 Microsoft JhengHei，簡中選用 PingFang SC、Noto Sans SC 和 Microsoft YaHei。無須載入外部字型服務。
- 大螢幕首頁標題為 `clamp(2.4rem, 4.4vw, 3.45rem)`，字重 700，行高 1.15。窄版縮至 1.8–2.4rem。文章正文 1.04rem，英文行高 1.75，中文 1.82。螢幕闊度 ≤740px 時正文 1rem。
- 版面上限 1480px，瀏覽頁 1144px，窄清單 840px，正文 48rem。左右留白為 `clamp(1rem, 3.5vw, 2.75rem)`。主題卡最小欄寬 19.75rem，窄於此值時佔滿一欄，卡間距 1rem。
- 控制項、面板及卡片的圓角分別為 8、10、14px。主要點按區至少 44px 高，焦點框 2px 並留 3px 間距。顏色過渡 150ms。[減少動態效果](../src/styles/motion.css)會停用動畫、過渡及平滑捲動。

### 響應式配置

| 條件 | 版面變化 |
| --- | --- |
| 視窗 ≥1280px | [文章](../src/styles/reader.css)左邊為主題側欄，中間為正文，右邊有 15rem 置頂章節目錄。無章節時釋放右欄。 |
| 視窗 997–1279px | 左欄 `clamp(256px, 19vw, 272px)`。章節目錄移到正文頂部。只有一節時直接顯示連結，多節才顯示可展開目錄。 |
| 視窗 ≤996px | 收起側欄和桌面導覽，手機抽屜提供頁面及文章入口。[語言選單](../src/styles/navigation.css)在 ≤560px 顯示圖示。≤359px 隱藏可見站名，保留輔助技術可讀名稱。 |
| 瀏覽容器 ≤41rem | 首頁只顯示四個主題，收藏及快速查閱改為單欄。收藏頁在容器 ≥39rem 為兩欄，≥60rem 為三欄。 |
| 目錄容器 ≥60rem | 有 2–8 個分類且沒有篩選時，右側設 16rem 分類跳轉列。更窄或分類更多時改用展開式選單。 |
| 正文容器 ≤36rem | 兩欄可複製表格逐列上下排列。一般闊表格在本身範圍捲動，鍵盤也可操作。 |
| 視窗闊度 ≤620px 或高度 ≤500px | 搜尋對話框由 `min(700px, 94vw)`、高度上限 88dvh，改為 96vw、上限 98dvh，保留關閉按鈕。 |
| 視窗高度 ≤420px | 日期、分類、行內章節目錄和跳轉列取消置頂，為橫向手機留出閱讀空間。 |

斷點分為視窗及容器兩種。測試時要量度實際可用闊度，尤其是開啟側欄、放大字體及橫向觀看時。

## 功能與用例

### 搜尋、篩選與返回

| 讀者操作 | 預期結果 | 主要檔案 |
| --- | --- | --- |
| 在首頁按 `/`，或在其他頁按 Ctrl+K、⌘K | 首頁聚焦搜尋框。全站快捷鍵開啟搜尋對話框。`/` 也可聚焦可見的私人清單篩選欄。跳過正在編輯的輸入欄及中文輸入法組字。 | [SearchBar](../src/theme/SearchBar/index.tsx) |
| 搜尋欄保持空白 | 列出最多三篇最近瀏覽和三篇收藏，去除重複、失效和正在閱讀的項目，再列出所有主題、收藏及紀錄。 | [Find](../src/search/Find.tsx) |
| 輸入錯誤代碼、帶引號的片語或中文詞語 | 首次有查詢而且有文章時才下載該語言索引。最多顯示十個結果，精確標題連到文章頂部，章節命中可直接跳轉。可縮窄至單一主題，失敗時保留輸入及提供重試。 | [排序規則](search.md) |
| 使用方向鍵、Enter 及 Esc | 上下鍵移動選取項目，Enter 打開選項，Esc 關閉建議或對話框。組字期間 Enter 留給輸入法。 | [搜尋樣式](../src/styles/search.css) |
| 開啟 `/topics/<topic>/?category=<group>#references` | 只列出該分類及子分類的操作指南和參考資料。清除文字和分類後保留快速查閱範圍。一般分類連結只跳至標題。 | [主題卡](../src/directory/TopicCard.tsx) |
| 篩選目錄，再進入文章並返回 | 公開篩選使用 `q` 和 `category`，畫面先變，150ms 後更新網址。返回時還原篩選、已顯示批次、捲動及連結焦點。記憶體保留最多 30 個返回位置。 | [清單狀態](../src/directory/useList.tsx) |
| 在很長的文章側欄定位 | 同層超過 20 個連結時，瀏覽器先顯示目前文章附近的八個，可篩選或展開全部。靜態 HTML 保留完整清單。 | [DocSidebarItems](../src/theme/DocSidebarItems/index.tsx) |

公開清單在計數不多於六個、沒有查詢和分類條件時隱藏篩選欄。零結果提供重設。若重設後輸入框消失，將焦點移到 H1。私人清單有內容便可搜尋，篩選字串只留在記憶體。

### 閱讀與引用

- **複製連結。** [文章工具](../src/article/Tools.tsx)保留網站和語言前綴，移除查詢及原有片段。複製章節時加上指定的 `#id`。剪貼簿不可用時提示手動複製。
- **切換語言。** 優先沿用有效片段，其次尋找相同章節並按段內比例定位，再退回整頁比例。暫存位置以同一篇文章、不同語言及一分鐘內的切換為限。未有譯文時沿用英文並清楚標示。
- **查表及複製。** `<!-- copy-column -->` 緊貼兩欄表格，每列首格只放一段行內程式碼。按複製只取該值。普通表格每欄要有表頭，數字欄可用 `---:`。詳見[內容模型](content-model.md#tables-and-code)。
- **閱讀程式。** 直接顯示短片段。工具列標明語言，支援複製，行太長時可切換自動換行。長程式按用途用 `implementation`、`program` 或 `local` 收合。翻譯可用具名標記共用來源程式，避免複製出不同版本。
- **放大圖表。** [SVG 檢視器](../src/theme/MDXComponents/Img.tsx)以圖片替代文字命名。用加減鍵按 25% 調整至 100%–500%，方向鍵平移，`0` 重設，Esc 返回。若站內 SVG 同時含 `data-lane="read"` 和 `data-lane="write"`，可分開突顯讀取或寫入路徑，按「全部路徑」還原。下載保留原圖。正文仍須解釋圖表。
- **對照結果。** [Walkthrough](../src/theme/MDXComponents/index.tsx)顯示輸入、逐步決定、可展開詳情和結果。註明已核對、模擬或示意。第一個情境寫入靜態 HTML。需要操作時才在同一篇加入 `Experiment`，標題旁的入口連到 `#experiment`。空站沒有預設實驗。
- **延伸閱讀。** 背景概念、手選文章、反向引用和最多三篇相同標籤建議依序去重。滑鼠指向或鍵盤聚焦可預覽摘要。捲過 `min(視窗高度 × 0.6, 420px)` 後才出現[回到頁首](../src/theme/BackToTopButton/index.tsx)，啟動後聚焦 H1 並保留網址。

### 收藏、紀錄與資料安全

1. 收藏按最近加入或本地化標題排序，每次顯示 24 篇。搜尋、主題和多個標籤採交集。按住卡片時暫停套用尚未完成的文字篩選，以免點選目標移位。切換主題清除已選標籤，保留搜尋和排序。第七個以後的標籤可以展開，已選標籤仍可移除。
2. 紀錄保留最近 50 個不同的文章 ID。跨語言重看只更新同一項的位置與本機時間。沒有時間的項目歸入「較早前」。可以搜尋日期、時間和筆記資料。
3. 移除後顯示五秒復原提示。鍵盤聚焦復原按鈕時暫停倒數。可在同頁按 Ctrl+Z 或 ⌘Z，編輯欄和對話框內除外。復原會保留其間新增的項目。
4. 三語共用 `sam-notes-v1`，內容版本為 2。未知 ID 留在資料內，清單只顯示仍可開啟的文章。無法讀取、格式不符或寫入衝突時顯示警告，避免覆蓋原值。
5. [備份與還原](../src/reading/Backup.tsx)在收藏頁進行。JSON 包含版本、收藏及紀錄的 ID，省略瀏覽時間。匯入上限 12 MiB，保留現有順序、合併及去重。資料只在瀏覽器處理。

## 程式架構

```text
site.json + docs/ + i18n/
       │
       └─ scripts/library.mjs → scripts/prepare.mjs
            ├─ .generated/library.json → Docusaurus 設定、側欄、主題路由
            └─ .generated/public/search/<locale>.json → 有查詢時載入

src/pages/ + src/theme/ + src/styles/ → build/（三語靜態頁面）
       ├─ src/core/                 → 識別、排序、儲存格式
       ├─ src/directory/、src/search/ → 目錄、篩選、章節搜尋
       ├─ src/reading/、src/article/  → 個人清單、複製、切換語言
       └─ scripts/check-build.mjs   → 路由、連結、語言、索引及錨點檢查
```

[設定檔](../docusaurus.config.ts)啟用 Classic 主題、頁面、網站地圖及自訂資料外掛。只有存在文章路徑才載入 Docs 外掛。目錄和搜尋來自同一次編譯，兩者均排除未列出的文章。文章介面保留 Docusaurus 的路由、翻譯和 Markdown 支援。

[內容編譯](../scripts/library.mjs)按 `docs/<topic>/<slug>.md` 或 `.mdx` 建立永久 ID。主題及分類中繼資料均可省略。譯文沿用英文相對路徑。介面元件不需要知道任何實際主題。文章專用程式及資產放在獨立位置，避免列入新站清單。詳見[模組分工](architecture.md#where-to-make-a-change)。

### 之後加入第一篇筆記

先預覽大綱。這條指令不會建立檔案。

```sh
npm run note -- --preview concept
```

確定要開始寫作時，才執行以下示例。可換成自己的文章類型、路徑及標題。

```sh
npm run note -- concept backend/cache-key "How cache keys work"
```

這會建立 `docs/backend/cache-key.md` 草稿。寫好後移除 `draft: true` 及 `<!-- draft -->`，重新執行 `npm run verify`。系統會建立 `/topics/backend/` 和 `/docs/backend/cache-key/`。只有英文版本時，中文介面會清楚標明原文語言。[寫作步驟](../CONTRIBUTING.md#create-a-note)及[翻譯流程](translation.md)有完整說明。

## 驗收

```sh
npm run verify
npx playwright install chromium
npm run test:e2e
SITE_BASE_URL=/ npm run test:empty
npm run test:first
npm run test:reader
npm run test:scale
```

第一次安裝測試瀏覽器後可以略過安裝指令。`test:e2e` 使用剛建置的網站，其餘四組在臨時目錄自行建置。不同桌面與手機尺寸共用同一套操作檢查。

- [ ] 空站三個版本各有五個基本頁面。`npm run note -- check --strict` 顯示零篇公開筆記及零條文章路徑。三個搜尋索引均為空陣列。
- [ ] 1440px 和 390px 在深淺色下都能完成搜尋、切換語言與返回。320px 可以打開抽屜、關閉並繼續鍵盤操作。
- [ ] 第一篇、未翻譯、草稿、非公開清單文章、長目錄和空結果各有可預期的顯示方式。沒有文章時不會產生假的主題卡。
- [ ] 頁面重載後保留公開篩選和章節位置。私人查詢、收藏、瀏覽紀錄及還原檔案不會進入網址或建置輸出。
- [ ] 驗收後工作目錄沒有新增文章、測試資料、匯出檔或個人資料。更詳細的步驟見[手動驗收](../ACCEPTANCE.zh-Hant.md)。
