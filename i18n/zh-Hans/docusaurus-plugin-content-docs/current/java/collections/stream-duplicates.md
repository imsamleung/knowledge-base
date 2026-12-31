---
title: "用 Collectors.toMap 处理重复键"
kind: how-to
description: "Java 21 流中出现重复 ID 时，如何决定是报错、保留最高版本，还是保留所有事件。"
keywords: ["Stream API", "Collectors.toMap", "groupingBy", "重复键", "IllegalStateException", "parallelStream"]
tags: [interview, streams, collections]
sidebar_position: 30
related: [java/collections/hashmap-keys, java/collections/generics-pecs]
last_verified: "2027-01-01"
---

**事件按 `A:3`、`B:2`、`A:1` 的顺序到达。A 应该保留哪个版本？** 如果需求是保留最高版本，答案就是 `3`。后到的事件也可能是旧版本。先问清楚重复 ID 代表数据错误、版本更新，还是需要保留的历史记录。

## 选择重复键的处理策略 {#policy}

| Java 21 收集器 | A 的结果 |
| --- | --- |
| `toMap(Event::id, Event::revision)` | 即使两个值相同，第二个 A 也会触发 `IllegalStateException`。 |
| `toMap(Event::id, Event::revision, Integer::max)` | 无论到达顺序如何，保留第 `3` 版。 |
| `groupingBy(Event::id)` | 把两个事件放入列表。按这个有序流的顺序，先是第 `3` 版，再是第 `1` 版。 |

[Collectors API](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html) 允许分别指定合并函数和创建 Map 的方式。这里还要求按 ID 首次出现的顺序列出结果。

<!-- include: merge -->

A 的初始值是 `3`，B 是 `2`。第二个 A 触发 `max(3, 1)`。按插入顺序排列的 [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html) 更新已有键的值时，位置保持不变。结果是 `{A=3, B=2}`。只需要找出每个键的最大值，就可以省去对全部事件排序的开销。

## 复现错误，再验证修复结果 {#run}

将程序保存为 `MergeDemo.java`，用 JDK 21 运行 `java MergeDemo.java`。程序先打印双参数收集器抛出的 `IllegalStateException`，再打印修复后的 `{A=3, B=2}`。如果将 `Integer::max` 换成 `(first, next) -> next`，同样的输入会让 A 变成 `1`。

<!-- include: example -->

## 并行流会选出同一个版本吗？ {#parallel}

版本号是非 null 的整数时，`max(max(3, 2), 1)` 和 `max(3, max(2, 1))` 都得到 `3`。[Collector 的约定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.html)要求分批计算再合并，结果仍然等价。减法不满足这条结合律，因为 `(3 - 2) - 1` 的结果是 `0`，但 `3 - (2 - 1)` 的结果是 `2`。合并函数也应避免依赖共享的可变状态。

**如果调用方需要整个事件呢？** 按版本号比较事件。如果版本号相同但内容不同，需要约定稳定的取舍规则，例如按唯一序号决定，或直接报告冲突。按到达先后取舍的前提是流有明确的元素顺序。
