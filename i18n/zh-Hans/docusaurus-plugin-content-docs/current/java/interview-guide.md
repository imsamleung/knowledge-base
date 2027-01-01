---
title: "中级 Java 工程师面试速查"
kind: reference
description: "10 道 Java 21 面试题，附简答、追问和一段排查服务延迟的模拟面试。"
keywords: ["Java 面试", "中级", "Java 21", "面试题", "编程面试", "ConcurrentHashMap", "computeIfAbsent"]
tags: [interview]
sidebar_position: 10
last_verified: "2027-01-01"
---

这 10 道题以 Java 21 为准。练习时，先遮住答案，试着说出预期结果。面试官改变一个条件时，说明原来的结论依赖哪项保证，再解释这项保证是否依然成立。

## 类型与集合 {#collections}

| 面试题 | 简答与追问 |
| --- | --- |
| [两个键的哈希值相同，后写的会覆盖先写的吗？](./collections/hashmap-keys.md#collision) | 只有相等的键才对应同一条记录。如果调用方改动了 `record` 里的列表呢？ |
| [如何把一组整数追加到存放数值的列表？](./collections/generics-pecs.md#bounds) | 从 `? extends T` 读取，向 `? super T` 写入。目标列表原来可以有小数吗？ |
| [A 的第 3 版先到，第 1 版后到，应该保留哪一版？](./collections/stream-duplicates.md#policy) | 需要最高版本就用 `max`。换成并行流，结果还一样吗？ |
| [容量为 2，依次写入 A、B，读取 A，再写入 C，淘汰谁？](./collections/lru-cache.md#trace) | LRU 淘汰 B。如果只检查 A 是否存在呢？ |

## 并发编程 {#concurrency}

| 面试题 | 简答与追问 |
| --- | --- |
| [从零开始自增两次，结果可能是 1 吗？](./concurrency/atomicity.md#lost-update) | 两个线程都可能在写入之前读到 0。如何确保最后一个座位只卖一次？ |
| [核心线程数 1，最大线程数 2，队列容量 1，第四个任务会怎样？](./concurrency/thread-pools.md) | 前三个任务都没完成，就会触发拒绝策略。换成几乎无界的队列呢？ |
| [一个调用方超时，会影响其他人吗？](./concurrency/future-timeouts.md#timeouts) | 共享同一个 future 就可能受影响。可以在副本上设置超时。远端写入也停止了吗？ |
| [用上虚拟线程，还需要限制下游并发吗？](./concurrency/virtual-threads.md#permits) | 每个执行中的调用仍要从共享信号量获得一个许可。如果限制的是每秒请求数呢？ |

## 异常处理与 JVM 诊断 {#diagnostics}

| 面试题 | 简答与追问 |
| --- | --- |
| [复制失败，关闭两个资源时也出错，catch 会收到什么？](./diagnostics/suppressed-exceptions.md#order) | 复制失败是主异常，关闭时的异常按资源打开的逆序附加。如果打开 B 就失败了呢？ |
| [堆内存使用量增长，能否断定存在内存泄漏？](./diagnostics/heap-retention.md#diagnosis) | 在负载稳定时，比较同类垃圾回收之后的存活数据量。谁还持有这些对象的引用？ |

## 服务延迟模拟面试 {#incident}

**面试官**　“一个请求限时 200 ms，在线程池里排了 140 ms 的队，调用下游又要 90 ms。应该增加线程吗？”

**候选人**　“光这两段就要 230 ms，开始调用下游时其实只剩 60 ms。我会把排队时间和下游响应时间分开测。如果下游还有余量，我会在相同负载下小幅提高并发量，观察尾延迟和拒绝次数。如果下游已经饱和，我会限制队列长度，尽早拒绝来不及完成的请求，并按照剩余时间设置客户端超时。”

**面试官**　“如果很多请求都在查同一个键呢？”

**候选人**　“我会考虑让同一个键共享一次进行中的查询。[ConcurrentHashMap.computeIfAbsent](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html#computeIfAbsent(K,java.util.function.Function)) 可以原子地放入共享的 future。映射函数要尽快返回，所以我会把可能阻塞的 I/O 放到函数外。每个调用方可以[给自己的副本设置超时](./concurrency/future-timeouts.md#late-result)。查询失败后，只有键仍指向这次查询时才删除这条记录，以免清理得太晚，误删更新的结果。”

这个设计假设不同调用方有权共享结果。如果响应随租户或权限变化，键也要包含这些信息。在一个 JVM 内共享查询，仍可能让每个服务实例各发出一次查询。
