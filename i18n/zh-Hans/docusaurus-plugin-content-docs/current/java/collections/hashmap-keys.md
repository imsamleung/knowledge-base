---
title: "HashMap 如何判断两个键是否相同"
kind: concept
description: "用 Java 21 对比哈希冲突、键相等以及修改列表后的查询结果。"
keywords: ["equals", "hashCode", "哈希冲突", "可变键", "record", "List.copyOf"]
tags: [interview, collections]
sidebar_position: 10
related: [java/collections/lru-cache, java/collections/stream-duplicates]
last_verified: "2027-01-01"
---

**两个键的哈希值相同，第二次 `put` 会覆盖第一次写入的值吗？** 只有键相等才会覆盖。Java 21 的 `HashMap` 先通过哈希值缩小查找范围，定位到一个桶（bucket），再根据键是否相等决定更新原来的值还是新增一条记录。

## 用 equals 和 hashCode 跟踪一次哈希冲突 {#collision}

哈希冲突（hash collision）指不同的键有相同的哈希值。`"FB"` 和 `"Ea"` 的哈希值都是 `2236`。两个字符串的计算过程分别是 `70 × 31 + 66` 和 `69 × 31 + 97`。字符不同，所以 `equals` 返回 `false`。

| 操作 | 对 Map 的影响 |
| --- | --- |
| `put("FB", 1)` | 插入第一条记录。 |
| `put("Ea", 2)` | 哈希值相同，键不同，增至两条记录。 |
| `put(new String("FB"), 3)` | 新对象与 `"FB"` 相等，更新原来的值，仍有两条记录。 |

最后查询 `"FB"` 得到 `3`，查询 `"Ea"` 得到 `2`。根据 [Object 的约定](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode())，相等的对象必须有相同的哈希值。自行定义对象相等的条件时，应同时重写这两个方法。即使所有键都返回同一个哈希值也符合这条约定，但所有查询都会集中在同一个桶。[HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html) 的查询达到预期常数时间的前提是哈希分布良好。

## record 作为键，内容还会变化吗？ {#mutable-key}

Java 21 的 [record](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html) 固定了组件的引用，调用方仍能修改引用指向的列表。假设为路线 `[A]` 存了票价 `18`，调用方随后在列表中追加了 `B`。如果直接保存原来的列表，record 自动生成的相等比较和哈希值就会基于 `[A, B]` 计算。键存入后发生这种影响相等比较的变化时，[Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) 没有规定查询会得到什么结果。查不到原记录是可能的表现之一。

要避免可变键（mutable key）带来的问题，构造键时先复制当时的列表内容。

<!-- include: route -->

这样，即使调用方改动原列表，存储的路线仍是 `[A]`。用新的 `Route(List.of("A"))` 依然能查到 `18`。[List.copyOf](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)) 不接受 null 元素，复制后的列表仍与原列表共享元素。这里的字符串不可变，因此适用。如果站点对象可变，就改存不可变的站点 ID。如果业务不区分顺序，写入和查询前都要按相同规则排序。

## 复现两次查询 {#run}

将程序保存为 `KeyDemo.java`，用 JDK 21 运行 `java KeyDemo.java`。三行输出依次为 `2236 2236`、`2 3 2` 和 `18`。中间一行先列出记录数，再列出两个键的值。

<!-- include: example -->

**换成支持并发访问的 Map 能解决路线问题吗？** 它同样依赖键的相等规则。先确保键保持稳定，再考虑哪些操作需要原子性，据此选择合适的 Map。
