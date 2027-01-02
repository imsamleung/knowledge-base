---
title: "虚拟线程如何限制下游调用？"
kind: how-to
description: "用信号量保护只有一个名额的下游服务，区分并发上限、请求速率和 CPU 容量。"
keywords: ["virtual threads", "虚拟线程", "Semaphore", "tryAcquire", "Project Loom", "pinning", "JDK 21", "JDK 24"]
tags: [interview, concurrency]
sidebar_position: 40
related: [java/concurrency/thread-pools, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**服务改用虚拟线程后，能向只允许 10 个并发调用的 API 同时发出 1,000 个请求吗？** 上限仍然是 10。Java 21 为每个任务创建虚拟线程的成本较低，下游服务却仍然只有 10 个名额。如果整个配额都属于这个 JVM，可以用一个共享的 `Semaphore(10)` 保护实际调用。

## 用 Semaphore 限制并发调用 {#permits}

这个 Java 21 示例只给一个许可，方便看清竞争过程。所有任务共享同一个信号量。`tryAcquire()` 失败时立即返回。只有成功获取许可的调用方会进入 `try` 块，并负责调用 `release()`。

<!-- include: guard -->

任务结束时就要归还许可，即使抛出异常也一样。如果 `work.run()` 只负责安排异步 I/O，它就会过早返回。在这种设计下，要等实际操作结束才归还许可。提交任务失败时也要归还。

## 跟踪三个虚拟线程 {#run}

用 JDK 21 运行 `java PermitDemo.java`。A 获得许可并发出 `started` 信号。A 等待 `finish` 期间，B 尝试获取许可。主线程等到 B 返回才让 A 完成。A 归还许可后，C 才尝试获取许可。

| 输出 | 原因 |
| --- | --- |
| `B busy` | A 持有唯一的许可，B 跳过这次调用。 |
| `A ok` | 主线程让 A 继续，完成任务。 |
| `C ok` | 许可已经归还，可以再次使用。 |

<!-- include: example -->

把许可数改为 `2`，B 就会打印 `B ok`。程序刻意控制任务重叠的时段，无法用这个结果推断远端 API 的速度。

## 并发上限还没解决哪些问题？ {#limits}

- **等待时间。** 带超时的 [tryAcquire](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Semaphore.html) 可以花掉部分请求时间来等待。只限制正在执行的调用，等待中的任务数量仍可持续增加。上游也需要决定何时拒绝新任务。
- **速率和范围。** 10 个并发名额在一秒内可以完成超过 10 次调用。每秒请求配额需要单独限速。4 个 JVM 各自允许 10 个并发调用，合计就能达到 40 个。
- **CPU 和连接。** [每个任务使用一个虚拟线程](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html#newVirtualThreadPerTaskExecutor())，适合大量等待 I/O 的任务。增加可运行的线程无法增加 CPU 核心。已有上限的数据库连接池可能已经足以限制资源使用量。

## 何时需要关注 pinning？ {#pinning}

在 [JDK 21](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html) 中，虚拟线程在 `synchronized` 内阻塞时，可能一直占用承载它的平台线程。更改锁之前，先用 Java Flight Recorder 检查是否频繁出现持续时间长的 `jdk.VirtualThreadPinned` 事件。到了 [JDK 24](https://docs.oracle.com/en/java/javase/24/core/virtual-threads.html)，仅仅持有 Java 监视器已经不会导致这种 pinning。原生方法或外部函数调用仍可能导致 pinning。两个版本都可能因为互斥锁而让多个调用方串行执行。
