---
title: "CompletableFuture 逾時會影響誰？"
kind: reference
description: "為單一呼叫者設定時限，保留其他人共用的結果，並解釋為何逾時後寫入仍可成功。"
keywords: ["CompletableFuture", "orTimeout", "completeOnTimeout", "TimeoutException", "cancel", "join", "get", "逾時"]
tags: [interview, concurrency, error-handling]
sidebar_position: 30
related: [java/concurrency/thread-pools, java/diagnostics/suppressed-exceptions]
last_verified: "2027-01-01"
---

**兩個呼叫者共用一個 Java 21 `CompletableFuture`，其中一方只能等 20 ms。** 給這一方使用 `shared.copy().orTimeout(20, TimeUnit.MILLISECONDS)`。直接在 `shared` 呼叫 `orTimeout`，可能令所有人都收到失敗結果。

## 哪種逾時會改變 future？ {#timeouts}

假設逾時生效時仍未有結果。下表用 `ms` 代表 `TimeUnit.MILLISECONDS`。

| 呼叫 | 影響 |
| --- | --- |
| `shared.get(20, ms)` | 等候的執行緒收到 `TimeoutException`。原本的 future 之後仍可完成。 |
| `shared.orTimeout(20, ms)` | 同一個 future 以 `TimeoutException` 異常完成。 |
| `shared.completeOnTimeout("N/A", 20, ms)` | 同一個 future 以 `"N/A"` 正常完成。所有人都會看到這個後備值。 |
| `shared.copy().orTimeout(20, ms)` | 只有副本逾時，其他人仍可等候原本的結果。 |

[CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html) 的兩個逾時設定方法都傳回原來的物件。`copy()` 建立一個依賴原結果的 future。成功時兩者指向同一個結果物件，期間不會另發請求。[設有時限的 get](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html#get(long,java.util.concurrent.TimeUnit)) 在等候期間會阻塞呼叫它的執行緒。

## 預測遲來的結果 {#late-result}

用 JDK 21 執行 `java TimeoutDemo.java`。程式刻意等到時限較短的呼叫者收到逾時例外**之後**，才呼叫 `shared.complete("OK")`。這樣便可固定事件次序，毋須假設排程器會準時在 20 ms 觸發。

兩次執行中，`join()` 回報的失敗成因都是 `TimeoutException`。每次最後兩行輸出顯示共用結果有何分別。

| 設定逾時的物件 | 遲來的結果和另一方的輸出 |
| --- | --- |
| `shared` | `complete("OK")` 傳回 `false`。另一方印出 `failed`。 |
| `shared.copy()` | `complete("OK")` 傳回 `true`。另一方印出 `OK`。 |

<!-- include: example -->

在這個異常完成的例子中，`join()` 會拋出毋須強制捕捉的 `CompletionException`。要查看它包裹的成因。如果對已經失敗的 future 呼叫 `get()`，則會收到包裹原有例外的 `ExecutionException`。若只是 `get()` 本身等候逾時，就會直接拋出 `TimeoutException`。

## cancel 能停止寫入嗎？ {#cancellation}

`CompletableFuture.cancel(true)` 可以將尚未完成的 future 標記為已取消。這個實作會忽略要求中斷執行緒的引數。即使呼叫者已放棄等候，資料庫或 HTTP 操作仍可能完成。應在實際執行 I/O 的客戶端設定逾時，並在它支援取消時使用相應機制。

**提交訂單逾時，應否重試？** 這時訂單的狀態未明。可以用固定的請求 ID 查詢訂單，或在服務確保能剔除重複請求的前提下，沿用相同的冪等鍵（idempotency key）重試。重試也要計入[剩餘時限](../interview-guide.md#incident)。傳回看似成功的後備值，可能會掩蓋寫入結果仍未確定的事實。
