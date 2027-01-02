---
title: "中階 Java 面試速查"
kind: reference
description: "10 條 Java 21 面試題，附簡答、追問和一段拆解服務延遲的模擬面試。"
keywords: ["Java 面試", "中階", "Java 21", "面試題", "程式設計面試", "ConcurrentHashMap", "computeIfAbsent"]
tags: [interview]
sidebar_position: 10
last_verified: "2027-01-01"
---

這 10 條題目以 Java 21 為準。練習時可以先遮住答案，試講一次預期結果。面試官改動一個條件時，指出原來的答案依賴哪項保證，再解釋這項保證是否仍然成立。

## 型別與集合 {#collections}

| 面試題 | 簡答與追問 |
| --- | --- |
| [兩個鍵的雜湊值相同，後寫的會覆蓋前一個嗎？](./collections/hashmap-keys.md#collision) | 鍵相等才會共用同一筆記錄。如果 `record` 裏的清單被人改動呢？ |
| [如何將整數加入一個存放數值的清單？](./collections/generics-pecs.md#bounds) | 從 `? extends T` 讀取，向 `? super T` 寫入。目標清單原本可以有小數嗎？ |
| [A 的第 3 版先到，第 1 版後到，應保留哪一版？](./collections/stream-duplicates.md#policy) | 要最高版本就用 `max`。改用平行串流，結果會否相同？ |
| [容量為 2，依次寫入 A、B，讀取 A，再寫入 C，誰會被移除？](./collections/lru-cache.md#trace) | LRU 會移除 B。如果只檢查 A 是否存在呢？ |

## 並發處理 {#concurrency}

| 面試題 | 簡答與追問 |
| --- | --- |
| [從零開始加兩次，結果可以是 1 嗎？](./concurrency/atomicity.md#lost-update) | 兩個執行緒都可能在寫入前讀到 0。如何確保最後一個座位只賣一次？ |
| [核心執行緒 1 條、上限 2 條、佇列容量 1，第四個工作會怎樣？](./concurrency/thread-pools.md) | 首三個工作都未完成，就會觸發拒絕策略。換成幾乎無上限的佇列呢？ |
| [一個呼叫者逾時，其他人會受影響嗎？](./concurrency/future-timeouts.md#timeouts) | 共用同一個 future 就可能受影響。可在副本設定逾時。遠端寫入又是否已經停止？ |
| [改用虛擬執行緒，下游的並發限制還適用嗎？](./concurrency/virtual-threads.md#permits) | 每個進行中的呼叫仍要從共用的信號量取得一個許可。如果限制是每秒請求數呢？ |

## 例外處理與 JVM 診斷 {#diagnostics}

| 面試題 | 簡答與追問 |
| --- | --- |
| [複製失敗，兩個資源關閉時也出錯，catch 會收到甚麼？](./diagnostics/suppressed-exceptions.md#order) | 複製失敗是主要例外，關閉時的例外按資源開啟的相反次序附上。如果開啟 B 時已失敗呢？ |
| [堆積記憶體用量上升，能否斷定有記憶體洩漏？](./diagnostics/heap-retention.md#diagnosis) | 在負載穩定時，比較同類垃圾回收後的存活資料量。哪些物件仍持有這些參照？ |

## 服務延遲模擬面試 {#incident}

**面試官**　「一個請求限時 200 ms，等咗 140 ms 先有執行緒處理，跟住要用 90 ms 呼叫下游。加執行緒好唔好？」

**應徵者**　「淨係呢兩段已經用咗 230 ms。開始呼叫下游嗰陣，其實只剩低 60 ms。我會分開量度排隊同下游回應時間。如果下游仲有容量，我會喺相同負載下稍為提高並發量，睇吓最慢嗰批請求嘅延遲同拒絕次數有咩變化。如果下游已經滿載，我會限制佇列長度，及早拒絕趕唔切完成嘅請求，再按剩餘時間設定客戶端嘅逾時上限。」

**面試官**　「如果好多請求都係查同一個鍵呢？」

**應徵者**　「我會考慮同一個鍵共用一次進行中嘅查詢。用 [ConcurrentHashMap.computeIfAbsent](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html#computeIfAbsent(K,java.util.function.Function)) 可以用一個原子操作登記共用嘅 future。入面嘅函數要快，所以我會將可能阻塞嘅 I/O 放喺外面做。每個呼叫者可以[為自己嘅副本設定逾時](./concurrency/future-timeouts.md#late-result)。查詢失敗要清理嗰陣，我會先確保個鍵仲指向今次查詢，避免刪錯之後嗰次嘅結果。」

這個設計假設不同呼叫者有權共用結果。如果回應會因租戶或權限而改變，鍵也要包括這些資料。單一 JVM 內共用查詢，仍可能令每個服務實例各自發出一次查詢。
