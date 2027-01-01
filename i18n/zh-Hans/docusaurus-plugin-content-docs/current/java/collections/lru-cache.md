---
title: "用 LinkedHashMap 实现 LRU 缓存"
kind: how-to
description: "实现一个只能存两条记录的 Java 21 缓存，跟踪读取、更新和淘汰如何改变顺序。"
keywords: ["LRU", "LinkedHashMap", "访问顺序", "pollFirstEntry", "淘汰策略", "编程面试"]
tags: [interview, collections, caching]
sidebar_position: 40
related: [java/diagnostics/heap-retention, java/concurrency/atomicity]
last_verified: "2027-01-01"
---

**缓存能放两条记录。先写入 A 和 B，读取 A，再写入 C，应该淘汰哪个键？** 淘汰 **B**。LRU（Least Recently Used）会淘汰最久没有使用的记录。刚刚读取 A 成功，A 就成了最近使用的记录。如果只看插入顺序，淘汰的会是 A。

## 跟踪访问顺序 {#trace}

最左边是最久没有使用的记录，最右边是最近使用的记录。

| 操作 | 键的顺序和原因 |
| --- | --- |
| `put("A", 1)` | `[A]`，首次写入。 |
| `put("B", 2)` | `[A, B]`，刚好达到容量上限。 |
| `get("A")` | `[B, A]`，刚刚读取了 A。 |
| `put("C", 3)` | `[A, C]`，插入 C，再淘汰 B。 |

在 Java 21 中使用 `new LinkedHashMap<>(16, 0.75f, true)`，第三个参数启用按访问顺序排列。`16` 是哈希表的初始容量。用单独的字段保存缓存上限。成功的 `get` 或 `put` 会更新访问顺序，`containsKey` 则会保持原来的顺序。详见 [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html)。

## 实现淘汰规则 {#eviction}

写入后，只有记录数**超过**上限才移除一条。Java 21 的 [SequencedMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedMap.html#pollFirstEntry()) 提供 `pollFirstEntry()` 来移除第一条记录。较早版本的 JDK 常用的做法是创建 `LinkedHashMap` 子类，重写 `removeEldestEntry`。

<!-- include: put -->

缓存要求上限为正数，并拒绝 null 值，这样 `null` 就能明确表示键不存在。哈希分布良好时，读写的预期时间复杂度为 `O(1)`，记录数为 `O(limit)`。限制记录数仍然无法直接限制占用的字节数。

## 测试边界情况 {#run}

用 JDK 21 运行 `java LruDemo.java`，程序会打印 `[A, C]`，查询 B 则得到 `null`。在示例中将 `cache.get("A")` 改成 `cache.entries.containsKey("A")`，键变为 `[B, C]`，查询 B 会得到 `2`。如果把读取改为将 A 更新成 `9`，A 会移至最右边，插入 C 前仍只有两条记录。

<!-- include: example -->

## 多个线程共享时需要改什么？ {#concurrency}

按访问顺序排列时，读命中也可能改动节点之间的链接。仅用共享读锁保护 `get`，仍可能有两个线程同时修改结构。小型本地缓存可以用同一把互斥锁保护所有访问，把更新和淘汰放在同一个临界区。耗时的 I/O 放在锁外，并提前决定如何处理两个请求同时查不到同一个键的情况。

如果面试不允许直接用现成的有序 Map，可以用哈希表将键映射到双向链表的节点。命中时把对应节点摘下，接到尾部。超出容量时，从两个结构中移除头节点及其对应记录。哈希表直接存储节点，就不用每次扫描整个链表。
