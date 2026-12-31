---
title: "如何調查 JVM 堆積記憶體持續增長？"
kind: how-to
description: "用小型快取和 jcmd 分辨記憶體配置與物件滯留，再判斷何時需要調查記憶體洩漏。"
keywords: ["JVM", "memory leak", "記憶體洩漏", "GC.class_histogram", "jcmd", "heap dump", "GC roots", "OutOfMemoryError"]
tags: [interview, jvm, caching]
sidebar_position: 20
related: [java/collections/lru-cache, java/concurrency/thread-pools]
last_verified: "2027-01-01"
---

**流量突然增加，堆積記憶體（heap）用量也上升。這代表有記憶體洩漏嗎？** 先等負載穩定，再比較幾次同類垃圾回收後的存活資料量。如果高峰過後基線回落，可能只是一時配置了大量物件。在負載穩定時基線仍持續上升，就值得追查程式還持有哪些已經用不着的物件。

## 從 GC root 追蹤參照 {#retention}

一個仍可到達的應用程式類別有個靜態 Map，每個不同的 ID 指向一個 `Page`。每個 Page 都持有一個 1,024 位元組的陣列。只要類別仍可到達，而 Map 仍持有強參照，垃圾回收（garbage collection）就會保留這些頁面。建立頁面的請求即使已經結束，這條參照路徑也不會自行消失。下表統計每一步仍然存活的 `Page` 實例數目。

| 快取操作及操作後的鍵 | 頁面數 |
| --- | ---: |
| 加入 1 和 2 → `1, 2` | 2 |
| 加入 3 和 4 → `1, 2, 3, 4` | 4 |
| 移除 1 和 2 → `3, 4` | 2 |

到最後一次量度時，程式中沒有其他物件持有已移除的頁面。若仍有請求在使用某個頁面，即使快取已將它移除，它仍可繼續存活。這個小實驗示範物件為何會滯留。正常增長而且有用的快取，初期也可能出現相同走勢。

## 用 jcmd GC.class_histogram 量度 {#histogram}

用 JDK 21 在本機啟動一個容許工具連接、用完即可關閉的測試 JVM。[jcmd 手冊](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)將這個指令列為高影響操作，可能令應用程式暫停。請勿用正式服務做這個練習。

1. 將程式儲存為 `HeapDemo.java`，在一個終端機執行 `java HeapDemo.java`。程式會印出 PID，再停在 `entries=2`。
2. 在同一部電腦，以相同使用者開啟另一個 POSIX shell，貼上**這個示範程式**印出的 `pid=…` 一行，設定 shell 變數。每次程式暫停時，都執行下方的指令。
3. 在第一個終端機按 Enter 前往 `entries=4`，再按一次前往 `entries=2`。每次停下都要量度。最後再按 Enter 結束程式。

<!-- include: command -->

<!-- include: example -->

在 HotSpot 21.0.12，`HeapDemo$Page` 的 `#instances` 欄由 **2 增至 4，再回落至 2**。位元組欄只計算頁面物件本身。獨立的 `byte[]` 會和其他位元組陣列一起計入 `[B`。排名和位元組數目都無法指出是誰持有這些物件。

## 正式環境出現問題時如何調查？ {#diagnosis}

- **在相近條件下比較。** 暖機後追蹤多個回收週期的請求量、快取記錄數目、配置速率和回收後的存活資料量。一次高峰或一次 `OutOfMemoryError` 可能有多種成因。先讀取詳細錯誤訊息，確認增長的是否 Java heap。
- **找出持有者。** 類別直方圖能縮窄調查範圍。有需要時，按服務的資料處理規定取得堆積傾印（heap dump），檢查支配物件（dominator）和通往 GC roots 的路徑。傾印可能包含敏感資料，也需要時間和磁碟空間。
- **驗證修正。** 為這個快取設定[有容量上限的淘汰策略](../collections/lru-cache.md#eviction)。重播相同組合的 ID，比較保留頁面數目、命中率和延遲。加大 heap 可能只會延遲下一次故障，原有的參照路徑仍然存在。

Oracle 的[記憶體洩漏疑難排解指南](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html)介紹了存活資料量的走勢和參照路徑。
