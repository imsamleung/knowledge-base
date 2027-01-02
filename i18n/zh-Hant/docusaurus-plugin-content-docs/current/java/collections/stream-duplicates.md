---
title: "用 Collectors.toMap 處理重複鍵"
kind: how-to
description: "Java 21 串流遇到重複 ID 時，如何決定要報錯、保留最高版本，還是保留所有事件。"
keywords: ["Stream API", "Collectors.toMap", "groupingBy", "重複鍵", "IllegalStateException", "parallelStream"]
tags: [interview, streams, collections]
sidebar_position: 30
related: [java/collections/hashmap-keys, java/collections/generics-pecs]
last_verified: "2027-01-01"
---

**事件按 `A:3`、`B:2`、`A:1` 的次序到達。A 應保留哪一版？** 如果要求是保留最高版本，答案就是 `3`。較遲收到的事件可以是舊版本。先問清楚重複 ID 代表資料錯誤、版本更新，還是需要保留的歷史記錄。

## 選擇重複鍵的處理方法 {#policy}

| Java 21 收集器 | A 的結果 |
| --- | --- |
| `toMap(Event::id, Event::revision)` | 即使兩個值相同，第二個 A 也會觸發 `IllegalStateException`。 |
| `toMap(Event::id, Event::revision, Integer::max)` | 不論到達次序，保留第 `3` 版。 |
| `groupingBy(Event::id)` | 將兩個事件放入清單。按這個有序串流的次序，先是第 `3` 版，再是第 `1` 版。 |

[Collectors API](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html) 容許分開指定合併函數和建立 Map 的方法。這裏還要求按 ID 首次出現的次序列出結果。

<!-- include: merge -->

A 的初值是 `3`，B 是 `2`。第二個 A 觸發 `max(3, 1)`。按插入次序排列的 [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html) 更新既有鍵的值時，位置維持不變。結果是 `{A=3, B=2}`。只需找出每個鍵的最大值，便可省去先為所有事件排序的工夫。

## 重現錯誤，再核對修正結果 {#run}

將程式儲存為 `MergeDemo.java`，用 JDK 21 執行 `java MergeDemo.java`。使用兩個引數的收集器時，程式會印出 `IllegalStateException`，接着印出修正後的 `{A=3, B=2}`。如果將 `Integer::max` 換成 `(first, next) -> next`，同樣的輸入會令 A 變成 `1`。

<!-- include: example -->

## 用平行串流會選出同一個版本嗎？ {#parallel}

版本號是非 null 的整數時，`max(max(3, 2), 1)` 和 `max(3, max(2, 1))` 都得到 `3`。[Collector 的規定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.html)要求分批計算再合併，結果仍須等效。減法不符合這項結合律，因為 `(3 - 2) - 1` 是 `0`，但 `3 - (2 - 1)` 是 `2`。合併函數也應避免依賴共用的可變狀態。

**如果呼叫者需要整個事件呢？** 按版本號比較事件。如果版本號相同但內容不同，要協定穩定的取捨規則，例如按唯一序號決定，或直接報告衝突。按到達先後取捨的前提，是串流有明確的元素次序。
