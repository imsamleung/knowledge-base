---
title: "ThreadPoolExecutor 何時會拒絕工作？"
kind: reference
description: "預測四個工作在有容量上限的 Java 21 執行緒池中如何分配，再選擇過載時的處理方法。"
keywords: ["ThreadPoolExecutor", "corePoolSize", "maximumPoolSize", "AbortPolicy", "CallerRunsPolicy", "RejectedExecutionException", "背壓", "執行緒池"]
tags: [interview, concurrency]
sidebar_position: 20
related: [java/concurrency/virtual-threads, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**核心執行緒 1 條、上限 2 條、佇列容量 1。依次提交四個工作會怎樣？** 假設 Java 21 的 `ThreadPoolExecutor` 正在運作，採用 `AbortPolicy`，能正常建立執行緒，提交期間沒有工作可以完成。

每行依次列出工作 ID、執行緒數目和排隊數目。工作被拒絕時則顯示拒絕結果。

| 輸出 | 決定 |
| --- | --- |
| `A 1 0` | 建立核心執行緒處理 A。 |
| `B 1 1` | 佇列接收 B。 |
| `C 2 1` | 佇列已滿，第二條執行緒直接處理 C。 |
| `D rejected` | 兩項上限都已達到，拒絕 D。 |

即使佇列採用先入先出（FIFO），C 仍可比 B 先開始，因為只有 B 進入佇列。A 和 C 的開始及完成次序都沒有保證。

## 為甚麼提高 maximumPoolSize 看似無效？ {#queue}

[ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html) 運作期間，若執行緒數目低於 `corePoolSize`，`execute` 會先嘗試建立執行緒。達到核心數目後，優先嘗試將工作放入佇列。佇列不接收，才嘗試增加執行緒，直至 `maximumPoolSize`。仍無法接收工作，就會執行拒絕策略。關閉執行緒池後提交工作也會被拒絕。

換成實際上近乎無上限的 `LinkedBlockingQueue`，B、C、D 都可以排在 A 後面。同樣四個工作，結果是 **1 條執行緒，3 個工作排隊**。這時單靠提高上限沒有作用。排隊期間要保留請求資料，輪到執行時可能已經超過呼叫者的時限。

## 重現 RejectedExecutionException {#run}

用 JDK 21 執行 `java PoolDemo.java`。輸出依次是 `A 1 0`、`B 1 1`、`C 2 1` 和 `D rejected`。兩個數字分別是提交時池內的執行緒數目和排隊數目。程式用同步閘控制工作，直至提交 D 後才在 `finally` 放行。之後才關閉執行緒池，等待工作完成。

<!-- include: example -->

將 `new ArrayBlockingQueue<>(1)` 換成 `new LinkedBlockingQueue<>()`，D 會印出 `D 1 3`。只改變佇列，就可以比較結果，毋須靠暫停幾毫秒來估計執行次序。

## 選 AbortPolicy 還是 CallerRunsPolicy？ {#rejection}

`AbortPolicy` 向提交工作的一方拋出 `RejectedExecutionException`。服務可立即回報失敗並記錄拒絕次數。當執行緒池仍在運作，[CallerRunsPolicy](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.CallerRunsPolicy.html) 會讓提交工作的執行緒自行執行被拒絕的工作。這種背壓（backpressure）可以令生產者放慢速度，也可能阻塞事件迴圈，或令實際下游呼叫數目超過池內執行緒的上限。執行緒池關閉後，這個策略會丟棄工作。

**原來的示範可以直接換成 CallerRunsPolicy 嗎？** D 會在提交工作的執行緒上等候放行，但負責放行的正是同一條執行緒，程式會停在這裏。測試時可以讓另一條執行緒負責放行，或讓 D 執行毋須等候的工作。
