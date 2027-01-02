---
title: "虛擬執行緒如何限制下游呼叫？"
kind: how-to
description: "用信號量保護只有一個名額的下游服務，分辨並發上限、請求速率和 CPU 容量。"
keywords: ["virtual threads", "虛擬執行緒", "Semaphore", "tryAcquire", "Project Loom", "pinning", "JDK 21", "JDK 24"]
tags: [interview, concurrency]
sidebar_position: 40
related: [java/concurrency/thread-pools, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**服務改用虛擬執行緒後，可以向只容許 10 個並發呼叫的 API 同時發出 1,000 個請求嗎？** 上限仍然是 10。Java 21 為每個工作建立虛擬執行緒的成本較低，下游服務卻仍然只有 10 個名額。如果整個配額都屬於這個 JVM，可以用共用的 `Semaphore(10)` 包住實際呼叫。

## 用 Semaphore 限制同時進行的呼叫 {#permits}

這個 Java 21 例子只給一個許可，方便看清楚競爭情況。所有工作共用同一個信號量。`tryAcquire()` 失敗時會立即傳回。只有成功取得許可的呼叫者會進入 `try` 區塊，並負責呼叫 `release()`。

<!-- include: guard -->

工作結束時就要交還許可，即使拋出例外也一樣。如果 `work.run()` 只負責安排非同步 I/O，它就會過早傳回。在這種設計下，要等實際操作結束才交還許可。提交工作失敗時也要交還。

## 追蹤三條虛擬執行緒 {#run}

用 JDK 21 執行 `java PermitDemo.java`。A 取得許可並發出 `started` 訊號。A 等候 `finish` 期間，B 嘗試取得許可。主執行緒等 B 傳回後才讓 A 完成。A 交還許可後，C 才嘗試取得許可。

| 輸出 | 原因 |
| --- | --- |
| `B busy` | A 持有唯一的許可，B 略過這次呼叫。 |
| `A ok` | 主執行緒讓 A 繼續，完成工作。 |
| `C ok` | 許可已經交還，可以再次使用。 |

<!-- include: example -->

將許可數目改為 `2`，B 就會印出 `B ok`。程式刻意控制工作重疊的時段，不能用這個結果推斷遠端 API 的速度。

## 並發上限還未解決哪些問題？ {#limits}

- **等候時間。** 設有時限的 [tryAcquire](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Semaphore.html) 可以用掉部分請求時間來等候。只限制進行中的呼叫，等候的工作數目仍可持續增加。上游也要決定何時拒絕新工作。
- **速率和範圍。** 10 個並發名額在一秒內可以完成超過 10 次呼叫。每秒請求配額要另設速率限制。4 個 JVM 各自容許 10 個並發呼叫，合計就可達 40 個。
- **CPU 和連線。** [每個工作用一條虛擬執行緒](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html#newVirtualThreadPerTaskExecutor())，適合大量等候 I/O 的工作。增加可執行的執行緒無法增加 CPU 核心。已有上限的資料庫連線池可能已經足以限制資源用量。

## 何時要留意 pinning？ {#pinning}

在 [JDK 21](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)，虛擬執行緒在 `synchronized` 內阻塞時，可能一直佔用承載它的平台執行緒。更改鎖之前，先用 Java Flight Recorder 檢查是否經常出現持續時間長的 `jdk.VirtualThreadPinned` 事件。到 [JDK 24](https://docs.oracle.com/en/java/javase/24/core/virtual-threads.html)，單是持有 Java 監視器已不會引致這種 pinning。原生方法或外部函數呼叫仍可能引致 pinning。兩個版本都可能因互斥鎖而令多個呼叫者逐一執行。
