---
title: "在不同 AI 工具安裝及測試技能"
kind: how-to
description: "將同一套指引製成提示詞、資料夾或外掛程式，分開核對工具找到甚麼、實際執行甚麼，以及如何還原更新。"
keywords: ["Agent Skills", "SKILL.md", "Codex", "Claude Code", "Gemini CLI", "OpenCode", "外掛程式市集", "ZIP", "跨工具", "交付流程圖"]
tags: [agent-skills, distribution]
sidebar_position: 30
related: [agent-skills/management/skill-design, agent-skills/git/releases]
last_verified: "2027-01-02"
---

兩個人要用同一個工作紀錄技能。一人只有對話視窗，另一人可安裝團隊工具。前者適合收到一份完整提示詞，後者可用技能資料夾或外掛程式。兩邊用同一段自述驗收。

![同一份 work-story 來源可製成獨立提示詞、技能資料夾、項目 ZIP 或外掛程式。](./figures/delivery-formats.svg)

**試一次缺檔測試。** 假設區分團隊與個人成果的規則放在 `references/credit.md`。只寫「請閱讀 credit.md」，沒有附件的對話工具便無從讀取。獨立提示詞要直接包含規則。資料夾及 ZIP 則要在無法讀取原始倉庫時，仍能從安裝位置開啟參考檔。

## 選擇交付方式 {#delivery}

| 交付方式 | 適用情境 | 優點 | 取捨 |
| --- | --- | --- | --- |
| 可獨立使用的提示詞 | 對話介面不支援技能 | 貼上即可，毋須安裝 | 每次要手動使用，檔案存取和腳本要另找做法 |
| 單一技能資料夾 | 只需處理一項任務 | 體積小，容易檢查和移除 | 遺漏配套檔案可能令技能失效 |
| 項目起始範本或離線 ZIP | 團隊想採用一組指定技能 | 可重現已審閱的檔案組合，毋須逐一下載 | 要更換舊副本，處理本機修改 |
| 透過市集安裝外掛程式 | 多人需要搜尋套件及管理安裝 | 一個套件可提供多個流程 | 各工具的清單、信任設定及更新方式有別 |

製作提示詞時，要包含關鍵判斷規則及必讀參考內容。將「開啟所附範本」換成實際欄位。若對話介面無法執行某一步所需的工具，說明限制或提供人手檢查方法，避免聲稱功能完全相同。

## 選擇一個安裝範圍 {#scope}

1. 先檢查來源、參考資料、可執行檔案及所需權限。將 ZIP 解壓到暫存資料夾，核對預期檔案清單。保留現有技能的本機修改，避免直接覆寫。
2. 若要團隊共用指定版本，選擇項目層級。在使用者層級安裝方便跨項目使用，但可能出現第二份副本。每次只測一個範圍。
3. 把整個 `work-story/` 資料夾複製到選定位置。留意有否多包一層，變成 `work-story/work-story/SKILL.md`。按工具文件重新載入。

| 工具 | 項目層級範例 | 使用者層級範例 |
| --- | --- | --- |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/` | `~/.agents/skills/` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/` | `~/.claude/skills/` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | 別名 `.agents/skills/` | 別名 `~/.agents/skills/` |
| [OpenCode](https://opencode.ai/docs/skills/) | 相容路徑 `.agents/skills/` | 相容路徑 `~/.agents/skills/` |

以上是直接放置技能資料夾的例子。實際使用時須核對工具版本及工作區信任設定。外掛程式可能會在指令前加上自己的名稱。若經市集分發，可從同一份來源產生並驗證 `.agents/plugins/marketplace.json` 的 [Codex 清單](https://developers.openai.com/codex/plugins/build)及 `.claude-plugin/marketplace.json` 的 [Claude Code 清單](https://code.claude.com/docs/en/plugins/create-marketplace)。

## 分項測試與還原 {#check}

目標是讓不同工具作出相同的關鍵判斷。例如有人只提供一段自述，並婉拒分享附件，工作紀錄技能仍應產生有用的草稿。先準備空白測試項目、虛構資料及一份經審閱的技能。試用這個[完整範例](./skill-design.md#example)毋須註冊程式碼託管平台。

| 檢查 | 通過的證據 | 失敗時先查 |
| --- | --- | --- |
| 能否找到 | 工具列出預期技能及位置 | 資料夾放錯、隱藏檔案遺漏或工作區信任設定 |
| 能否正確選用 | 明確要求時會執行，翻譯請求則不會觸發 | 名稱重複或描述過於寬泛 |
| 行為是否正確 | 工作坊範例只記錄一次簽到工作，出席人數未明 | 版本錯誤、參考資料遺漏或規則衝突 |
| 能否移植 | 全新項目毋須讀取作者的原始倉庫也能通過 | 絕對路徑、腳本或未說明的工具依賴 |

記下工具版本、套件修訂、安裝範圍、輸入及實際結果。只查過文件，標示為**文件列明**。工具列出技能，可標示為**已找到技能**。只有真正執行過的案例才可標示為**已測試行為**。

更新前分別保存舊版本和本機修改。更換受管理的檔案後，重新載入並重做測試。若有檢查不通過，還原舊資料夾或重新安裝上一版，再確認實際載入的副本。移除技能時要保留使用者紀錄。
