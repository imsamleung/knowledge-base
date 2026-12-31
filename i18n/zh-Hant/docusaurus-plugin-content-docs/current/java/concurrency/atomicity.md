---
title: "為甚麼 volatile 仍會漏計？"
kind: concept
description: "用 Java 21 重現更新遺失，再判斷何時用原子計數器、CAS 迴圈或鎖。"
keywords: ["volatile", "happens-before", "synchronized", "AtomicInteger", "CAS", "LongAdder", "競爭條件"]
tags: [interview, concurrency]
sidebar_position: 10
related: [java/concurrency/thread-pools, java/collections/lru-cache]
last_verified: "2027-01-01"
---

**兩個執行緒各自執行一次 `count++`。從零開始的 `volatile int` 最後可以是 1 嗎？** 可以。讀取和寫入各自有可見性保證，但另一個執行緒仍可在讀取和寫入之間執行操作。

## volatile 如何遺失一次更新 {#lost-update}

按同步次序，寫入 volatile 欄位與其後讀取同一欄位之間有 happens-before 關係。[Java 記憶體模型](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)容許下表的兩次讀取都發生在任何一次寫入之前。[遞增操作](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.14.2)要先讀取數值，加一，再寫回結果。

| 執行緒的操作 | 計數 |
| --- | ---: |
| A 讀到 `0`。 | 0 |
| B 也讀到 `0`。 | 0 |
| A 寫入 `0 + 1`。 | 1 |
| B 用剛才讀到的舊值寫入 `0 + 1`。 | 1 |

這種競爭條件（race condition）令一次更新遺失（lost update）。用 JDK 21 執行 `java CounterDemo.java`。`CountDownLatch(2)` 令兩個執行緒都先儲存舊值，之後才可以寫入。輸出 `1 2` 分別來自拆開讀寫的 volatile 遞增操作，以及 `AtomicInteger.incrementAndGet()`。這是其中一種合法的執行次序。沒有這個同步安排，某次執行時兩個計數器也可能同樣得到 2。

<!-- include: example -->

## 用 AtomicInteger 和 CAS 能避免超賣嗎？ {#cas}

如果先檢查 `get() > 0`，再另行呼叫 `decrementAndGet()`，仍可超賣。剩下一個座位時，兩個請求都可能通過檢查，令餘額跌至 `-1`。用比較並設定（CAS），就能在當前數值仍等於剛才讀到的數值時才扣減。

<!-- include: reserve -->

由 `1` 開始，期間沒有補回座位，就只有一次 `compareAndSet(1, 0)` 能成功。另一個請求重新讀到 `0`，傳回 `false`。重試可能令同一段程式重複執行，所以發送確認通知等操作要放在迴圈外。這個方法只保護一個 JVM 內共用的計數器。多個服務實例要透過同一個共用系統確認預訂，例如用資料庫的條件更新一次過檢查和扣減餘額。

## 何時用 synchronized 或 LongAdder？ {#choice}

- **通知工作停止。** 如果執行緒定期檢查旗標，可用 `volatile boolean`。已經阻塞在 I/O 的執行緒不會因旗標改變而醒來。
- **修改一個數值。** [AtomicInteger](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html) 支援原子遞增和有條件更新。競爭激烈時，重試 CAS 會消耗 CPU。
- **維持兩個欄位一致。** 如果剩餘座位和乘客名單必須吻合，就用同一個共用物件的 `synchronized` 鎖保護整個檢查和更新過程。需要一致結果的讀取也要用同一把鎖。
- **統計高頻事件。** 多個執行緒頻繁寫入時可考慮 [LongAdder](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html)。`sum()` 可能未包括同期的更新，因此不宜用來決定是否接受預訂。
