---
title: "try-with-resources 會保留哪個例外？"
kind: concept
description: "Java 21 的操作失敗，關閉兩個資源時又出錯。逐步找出主要例外和其餘失敗記錄。"
keywords: ["try-with-resources", "AutoCloseable", "getSuppressed", "getCause", "IOException", "finally", "受抑制的例外"]
tags: [interview, error-handling]
sidebar_position: 10
related: [java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**複製失敗，之後關閉兩個資源時都拋出例外。`catch` 會收到哪一個？** 複製失敗仍是主要例外。Java 21 會按開啟資源的相反次序將它們關閉，並將兩個關閉失敗的例外附在主要例外上。用 `getSuppressed()` 可以查看它們。

## 預測關閉次序 {#order}

假設輸入資源 A 和輸出資源 B 都不是 null，關閉時各自拋出一個新的 `IOException`。A 先開啟，B 先關閉。按照 [try-with-resources 的規則](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3)，即使關閉 B 失敗，程式仍會嘗試關閉 A。

| 清理前的情況 | `catch` 收到的例外 |
| --- | --- |
| 複製失敗 | 主要例外是 `copy A to B`，依次附上 `close B` 和 `close A`。 |
| 複製成功 | 主要例外是 `close B`，附上 `close A`。 |
| 開啟 B 失敗 | 主要例外是開啟 B 時的例外，附上 `close A`。 |

如果開啟 B 失敗，程式根本不會進入 `try` 的主體。只有 A 完成初始化，因此只會關閉 A。如果主體成功，但關閉輸出資源失敗，呼叫者仍會收到失敗結果，因為緩衝區內的資料可能到關閉時才真正寫出。

## 重現兩次清理失敗 {#run}

將程式儲存為 `CloseDemo.java`，用 JDK 21 執行 `java CloseDemo.java`。兩個資源都刻意在關閉時拋出例外。第一次呼叫在主體內失敗，第二次則正常完成主體的操作。

<!-- include: example -->

<!-- include: output -->

## 何時用 getCause 或 getSuppressed？ {#suppressed}

**成因**（cause）解釋上層操作為何失敗。例如 `new IOException("export", e)` 會保留 `e` 作為成因。**受抑制的例外**（suppressed exceptions）則記錄傳遞主要例外時遇到的其他失敗。在本例應查看原有例外的 `e.getSuppressed()`。即使用新例外包裹 `e`，兩個關閉失敗的例外仍然附在 `e` 上。

將整個例外物件交給日誌記錄器，才能保留堆疊追蹤和附加的例外。只記錄 `e.getMessage()` 會遺失這些資料。本例使用的一般例外預設會啟用抑制功能，詳見 [Throwable](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html#getSuppressed())。

**改用 finally 可以嗎？** 在 `finally` 先呼叫 `b.close()` 再呼叫 `a.close()`，一旦關閉 B 時拋出例外，就可能蓋過原本的失敗，並跳過 A。對於自己負責關閉、實作了 `AutoCloseable` 的資源，優先用 `try-with-resources`。如果串流是借用的，先約定由誰負責關閉。
