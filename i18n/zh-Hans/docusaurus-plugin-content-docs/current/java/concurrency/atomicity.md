---
title: "为什么 volatile 仍会丢失更新？"
kind: concept
description: "用 Java 21 复现丢失更新，再判断何时使用原子计数器、CAS 循环或锁。"
keywords: ["volatile", "happens-before", "synchronized", "AtomicInteger", "CAS", "LongAdder", "竞态条件"]
tags: [interview, concurrency]
sidebar_position: 10
related: [java/concurrency/thread-pools, java/collections/lru-cache]
last_verified: "2027-01-01"
---

**两个线程各执行一次 `count++`。从零开始的 `volatile int` 最后可能是 1 吗？** 可以。读取和写入各自有可见性保证，但另一个线程仍可以在读写之间执行操作。

## volatile 如何丢失一次更新 {#lost-update}

按照同步顺序，对 volatile 字段的写入与随后对同一字段的读取之间存在 happens-before 关系。[Java 内存模型](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)允许下表中的两次读取都发生在任何一次写入之前。[自增操作](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.14.2)要先读取数值，加一，再写回结果。

| 线程的操作 | 计数 |
| --- | ---: |
| A 读到 `0`。 | 0 |
| B 也读到 `0`。 | 0 |
| A 写入 `0 + 1`。 | 1 |
| B 用刚才读到的旧值写入 `0 + 1`。 | 1 |

这种竞态条件（race condition）造成了更新丢失（lost update）。用 JDK 21 运行 `java CounterDemo.java`。`CountDownLatch(2)` 让两个线程都先保存旧值，之后才允许写入。输出 `1 2` 分别来自拆开读写的 volatile 自增操作和 `AtomicInteger.incrementAndGet()`。这只是其中一种合法的执行顺序。没有这个同步安排，某次运行时两个计数器也可能都得到 2。

<!-- include: example -->

## 用 AtomicInteger 和 CAS 能避免超卖吗？ {#cas}

如果先检查 `get() > 0`，再单独调用 `decrementAndGet()`，仍然可能超卖。只剩一个座位时，两个请求都可能通过检查，导致余量变成 `-1`。用比较并设置（CAS），就能在当前值仍等于刚才读到的值时才扣减。

<!-- include: reserve -->

从 `1` 开始，期间没有补回座位，就只有一次 `compareAndSet(1, 0)` 能成功。另一个请求重新读到 `0`，返回 `false`。重试可能让同一段代码重复执行，所以发送确认通知等操作要放在循环外。这个方法只保护一个 JVM 内共享的计数器。多个服务实例需要通过同一个共享系统确认预订，例如用数据库的条件更新一次完成检查和扣减。

## 何时使用 synchronized 或 LongAdder？ {#choice}

- **通知任务停止。** 如果工作线程定期检查标志位，可以用 `volatile boolean`。已经阻塞在 I/O 上的线程不会因为标志位改变而醒来。
- **修改一个数值。** [AtomicInteger](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html) 支持原子自增和条件更新。竞争激烈时，重试 CAS 会消耗 CPU。
- **保持两个字段一致。** 如果剩余座位和乘客名单必须吻合，就用同一个共享对象的 `synchronized` 锁保护整个检查和更新过程。需要一致结果的读取也要用同一把锁。
- **统计高频事件。** 多个线程频繁写入时可以考虑 [LongAdder](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html)。`sum()` 可能没有包含同时发生的更新，因此不宜用来判断是否接受预订。
