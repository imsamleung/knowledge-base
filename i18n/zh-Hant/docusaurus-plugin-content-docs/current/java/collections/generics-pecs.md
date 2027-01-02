---
title: "泛型 PECS 如何選擇 extends 和 super"
kind: reference
description: "設計一個 Java 21 方法，將整數加入數值清單，並解釋哪些呼叫無法通過編譯。"
keywords: ["PECS", "萬用字元", "泛型", "型別擦除", "type erasure", "不變性"]
tags: [interview, generics]
sidebar_position: 20
related: [java/collections/hashmap-keys]
last_verified: "2027-01-01"
---

**同一個方法如何將 `List<Integer>` 的元素加到 `List<Number>`？** 用型別參數 `T` 連繫兩個引數。來源提供 `T`，目標接收 `T`。PECS 即 **Producer Extends, Consumer Super**。

<!-- include: signature -->

## 萬用字元容許哪些操作？ {#bounds}

在 Java 21，參照的型別決定了可以透過它執行哪些操作。萬用字元（wildcard）可以指定元素型別的上限或下限。

<!-- copy-column -->
| 參數 | 編譯器提供的保證 |
| --- | --- |
| `List<? extends Number>` | 可讀取 `Number`。加入 `2` 無法通過編譯，因為實際清單可能是 `List<Double>`。 |
| `List<? super Integer>` | 可加入 `Integer`。讀取時只保證得到 `Object`，因為 `List<Number>` 可能已有 `1.5`。 |
| `List<Integer>` | 清單支援修改的話，可讀取和加入整數。 |

`extends` 不保證底層清單的內容固定不變。呼叫 `clear()` 仍可通過編譯。即使型別容許 `add`，以 `List.of` 建立的目標清單也會在執行時拋出 `UnsupportedOperationException`。

## 為甚麼 List 的型別參數具有不變性？ {#invariance}

假如可以將 `List<Integer>` 指派給 `List<Number>`，呼叫者就能透過第二個參照加入 `Double`。原來的呼叫者卻會把它當作 `Integer` 讀取。[JLS §4.10](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.10) 禁止這種指派。按[萬用字元使用指引](https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html)設計參數，就可以只開放所需的操作。

## 對調來源和目標會怎樣？ {#example}

用 JDK 21 執行 `java PecsDemo.java`。來源是 `[2, 3]`，可修改的目標原有 `[1.5]`。例子明確寫出型別引數，讓讀者看出要傳送的是整數。結果是 `[1.5, 2, 3]`。

<!-- include: example -->

對調引數，改成 `PecsDemo.<Integer>append(dst, src)`，就無法通過編譯，因為新來源可以提供 `Double`。這個方法假設兩份清單互相獨立，而且目標支援 `add`。若兩個引數都是同一份可修改的清單，就可能在迭代期間改動它。

## 多載方法可以只靠型別引數區分嗎？ {#erasure}

在同一個類別中，`print(List<Integer>)` 和 `print(List<String>)` 會衝突。根據 [JLS §4.6](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.6)，兩個方法的簽名經型別擦除（type erasure）後都是 `print(List)`。操作不同時可用不同名稱。如果只需將每個元素當作 `Object` 處理，一個 `print(List<?>)` 已足夠。
