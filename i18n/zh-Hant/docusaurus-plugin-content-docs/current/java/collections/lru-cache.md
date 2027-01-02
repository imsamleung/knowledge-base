---
title: "用 LinkedHashMap 實作 LRU 快取"
kind: how-to
description: "實作一個只容納兩筆記錄的 Java 21 快取，追蹤讀取、更新和淘汰如何改變順序。"
keywords: ["LRU", "LinkedHashMap", "存取次序", "pollFirstEntry", "淘汰策略", "程式設計面試"]
tags: [interview, collections, caching]
sidebar_position: 40
related: [java/diagnostics/heap-retention, java/concurrency/atomicity]
last_verified: "2027-01-01"
---

**快取可存兩筆記錄。先寫入 A 和 B，讀取 A，再寫入 C，應移除哪個鍵？** 移除 **B**。LRU（Least Recently Used）會淘汰最久沒有使用的記錄。剛才讀取 A 成功，A 就成為最近使用的記錄。如果只看插入次序，被移除的就會是 A。

## 追蹤存取次序 {#trace}

左端是最久沒有使用的記錄，右端是最近使用的記錄。

| 操作 | 鍵的次序和原因 |
| --- | --- |
| `put("A", 1)` | `[A]`，首次寫入。 |
| `put("B", 2)` | `[A, B]`，剛好達到容量上限。 |
| `get("A")` | `[B, A]`，剛讀取了 A。 |
| `put("C", 3)` | `[A, C]`，加入 C，再移除 B。 |

在 Java 21 使用 `new LinkedHashMap<>(16, 0.75f, true)`，第三個引數啟用按存取次序排列。`16` 是雜湊表的初始容量。另設一個欄位儲存快取上限。成功的 `get` 或 `put` 會更新存取次序，`containsKey` 則會維持原有次序。詳見 [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html)。

## 實作淘汰規則 {#eviction}

寫入後，只有記錄數目**超過**上限才移除一筆。Java 21 的 [SequencedMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedMap.html#pollFirstEntry()) 提供 `pollFirstEntry()` 移除首筆記錄。較舊的 JDK 常用做法是建立 `LinkedHashMap` 子類別並覆寫 `removeEldestEntry`。

<!-- include: put -->

快取要求上限為正數，並拒絕 null 值，這樣 `null` 就能明確代表查無此鍵。雜湊分佈良好時，讀寫的預期時間複雜度為 `O(1)`，記錄數目為 `O(limit)`。限制記錄數目仍然無法直接限制佔用的位元組數。

## 測試邊界情況 {#run}

用 JDK 21 執行 `java LruDemo.java`，程式會印出 `[A, C]`，查詢 B 則得到 `null`。在示範程式內將 `cache.get("A")` 改為 `cache.entries.containsKey("A")`，鍵會變成 `[B, C]`，查詢 B 會得到 `2`。如果將讀取改為把 A 更新成 `9`，A 會移至右端，加入 C 前仍只有兩筆記錄。

<!-- include: example -->

## 多個執行緒共用時要改甚麼？ {#concurrency}

按存取次序排列時，讀取命中也可能改動節點之間的連結。單靠共用讀取鎖保護 `get`，仍可能有兩個執行緒同時修改結構。小型本機快取可以用同一把互斥鎖保護所有存取，更新和淘汰也要一次過完成。耗時的 I/O 放在鎖外，並預先決定如何處理兩個請求同時查不到同一個鍵的情況。

如果面試不准直接用現成的有序 Map，可以用雜湊表把鍵對應到雙向鏈結串列的節點。命中時將該節點抽出，接到尾端。超出容量時，從兩個結構移除首個節點及其對應記錄。雜湊表直接儲存節點，就不用每次掃描整條串列。
