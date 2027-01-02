---
title: "HashMap 如何判斷兩個鍵是否相同"
kind: concept
description: "用 Java 21 比較雜湊碰撞、鍵相等，以及清單改動後的查詢結果。"
keywords: ["equals", "hashCode", "雜湊碰撞", "可變鍵", "record", "List.copyOf"]
tags: [interview, collections]
sidebar_position: 10
related: [java/collections/lru-cache, java/collections/stream-duplicates]
last_verified: "2027-01-01"
---

**兩個鍵的雜湊值相同，第二次 `put` 會覆蓋第一次寫入的值嗎？** 只有鍵相等才會覆蓋。Java 21 的 `HashMap` 先用雜湊值縮小搜尋範圍，定位到一個桶（bucket），再按鍵是否相等決定更新原有的值，還是新增一筆記錄。

## 用 equals 和 hashCode 追蹤一次碰撞 {#collision}

雜湊碰撞（hash collision）指不同的鍵有相同的雜湊值。`"FB"` 和 `"Ea"` 的雜湊值都是 `2236`。兩個字串的計算分別是 `70 × 31 + 66` 和 `69 × 31 + 97`。字元不同，`equals` 會傳回 `false`。

| 操作 | 對 Map 的影響 |
| --- | --- |
| `put("FB", 1)` | 加入第一筆記錄。 |
| `put("Ea", 2)` | 雜湊值相同，鍵不同，增至兩筆記錄。 |
| `put(new String("FB"), 3)` | 新物件與 `"FB"` 相等，更新原有的值，仍有兩筆記錄。 |

最後查詢 `"FB"` 會得到 `3`，查詢 `"Ea"` 則得到 `2`。根據 [Object 的規定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode())，相等的物件必須有相同的雜湊值。自行定義物件相等的條件時，應一併覆寫兩個方法。即使所有鍵都傳回同一個雜湊值也符合這項規定，但所有查詢都會集中在同一個桶。[HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html) 要在雜湊分佈良好時，查詢才有預期的常數時間表現。

## record 作為鍵，內容仍會改變嗎？ {#mutable-key}

Java 21 的 [record](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html) 固定了各個元件的參照，呼叫者仍可修改參照所指的清單。假設路線 `[A]` 的車費是 `18`，呼叫者之後在清單加上 `B`。如果直接保留原有清單，record 自動產生的相等比較和雜湊值就會按 `[A, B]` 計算。[Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) 沒有規定鍵存入後發生這種影響相等比較的變動時，查詢應有甚麼結果。查不到原有記錄是其中一個可能的現象。

要避開可變鍵（mutable key）這個問題，建立鍵時先複製當時的清單內容。

<!-- include: route -->

即使呼叫者改動原本的清單，已儲存的路線仍是 `[A]`。用新的 `Route(List.of("A"))` 仍可查到 `18`。[List.copyOf](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)) 不接受 null 元素，複製後的清單也會共用原有元素。這裏的字串不可變，所以適用。如果車站物件可以改動，就改存不可變的車站 ID。若業務上不區分次序，寫入和查詢前都要按同一規則排序。

## 重現兩次查詢 {#run}

將程式儲存為 `KeyDemo.java`，用 JDK 21 執行 `java KeyDemo.java`。三行輸出依次是 `2236 2236`、`2 3 2` 和 `18`。中間一行先列出記錄數目，再列出兩個鍵的值。

<!-- include: example -->

**換成支援並發存取的 Map 能解決路線問題嗎？** 它仍然依賴鍵的相等規則。先確保鍵保持穩定，再考慮哪些操作需要原子性，據此選擇合適的 Map。
