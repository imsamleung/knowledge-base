---
title: "ThreadPoolExecutor 何时会拒绝任务？"
kind: reference
description: "预测四个任务在有容量上限的 Java 21 线程池中如何分配，再选择过载时的处理策略。"
keywords: ["ThreadPoolExecutor", "corePoolSize", "maximumPoolSize", "AbortPolicy", "CallerRunsPolicy", "RejectedExecutionException", "背压", "线程池"]
tags: [interview, concurrency]
sidebar_position: 20
related: [java/concurrency/virtual-threads, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**核心线程数 1，最大线程数 2，队列容量 1。依次提交四个任务会怎样？** 假设 Java 21 的 `ThreadPoolExecutor` 正在运行，使用 `AbortPolicy`，能正常创建线程，提交期间没有任务可以完成。

每行依次列出任务 ID、线程数和排队数。任务被拒绝时则显示拒绝结果。

| 输出 | 决策 |
| --- | --- |
| `A 1 0` | 创建核心线程处理 A。 |
| `B 1 1` | 队列接收 B。 |
| `C 2 1` | 队列已满，第二个线程直接处理 C。 |
| `D rejected` | 两项上限都已达到，拒绝 D。 |

即使队列采用先进先出（FIFO），C 仍能比 B 先开始，因为只有 B 进入了队列。A 和 C 的开始顺序和完成顺序都没有保证。

## 为什么提高 maximumPoolSize 看似无效？ {#queue}

[ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html) 运行期间，若线程数低于 `corePoolSize`，`execute` 会先尝试创建线程。达到核心线程数后，优先尝试入队。入队失败才尝试增加线程，直到 `maximumPoolSize`。仍然无法接收任务，就会执行拒绝策略。关闭线程池后提交任务也会被拒绝。

换成实际上近乎无界的 `LinkedBlockingQueue`，B、C、D 都可以排在 A 后面。同样四个任务，结果是 **1 个线程，3 个任务排队**。这时单独提高最大线程数没有效果。排队期间需要保留请求数据，轮到执行时可能已经超过调用方的时限。

## 复现 RejectedExecutionException {#run}

用 JDK 21 运行 `java PoolDemo.java`。输出依次是 `A 1 0`、`B 1 1`、`C 2 1` 和 `D rejected`。两个数字分别是提交时池内的线程数和排队数。程序用闭锁控制任务，直到提交 D 后才在 `finally` 中放行。之后才关闭线程池，等待任务完成。

<!-- include: example -->

将 `new ArrayBlockingQueue<>(1)` 替换成 `new LinkedBlockingQueue<>()`，D 会打印 `D 1 3`。只改变队列就能比较结果，无需靠暂停几毫秒来猜测执行顺序。

## 选择 AbortPolicy 还是 CallerRunsPolicy？ {#rejection}

`AbortPolicy` 向提交方抛出 `RejectedExecutionException`。服务可以立即返回失败并记录拒绝次数。当线程池仍在运行时，[CallerRunsPolicy](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.CallerRunsPolicy.html) 会让提交任务的线程自行执行被拒绝的任务。这种背压（backpressure）能让生产者放慢速度，也可能阻塞事件循环，或让实际下游调用数超过池内线程数的上限。线程池关闭后，这个策略会丢弃任务。

**原来的示例可以直接换成 CallerRunsPolicy 吗？** D 会在提交任务的线程上等待放行，负责放行的却是同一个线程，程序会卡在这里。测试时可以让另一个线程负责放行，或让 D 执行无需等待的任务。
