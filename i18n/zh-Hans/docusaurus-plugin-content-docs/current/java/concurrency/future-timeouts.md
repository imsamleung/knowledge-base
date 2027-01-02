---
title: "CompletableFuture 超时会影响谁？"
kind: reference
description: "为单个调用方设置时限，保留其他人共享的结果，并解释为什么超时后写入仍可能成功。"
keywords: ["CompletableFuture", "orTimeout", "completeOnTimeout", "TimeoutException", "cancel", "join", "get", "超时"]
tags: [interview, concurrency, error-handling]
sidebar_position: 30
related: [java/concurrency/thread-pools, java/diagnostics/suppressed-exceptions]
last_verified: "2027-01-01"
---

**两个调用方共享一个 Java 21 `CompletableFuture`，其中一方只能等 20 ms。** 让这一方使用 `shared.copy().orTimeout(20, TimeUnit.MILLISECONDS)`。直接在 `shared` 上调用 `orTimeout`，可能让所有人都收到失败结果。

## 哪种超时会改变 future？ {#timeouts}

假设超时生效时还没有结果。下表用 `ms` 代表 `TimeUnit.MILLISECONDS`。

| 调用 | 影响 |
| --- | --- |
| `shared.get(20, ms)` | 等待的线程收到 `TimeoutException`。原来的 future 之后仍可以完成。 |
| `shared.orTimeout(20, ms)` | 同一个 future 以 `TimeoutException` 异常完成。 |
| `shared.completeOnTimeout("N/A", 20, ms)` | 同一个 future 以 `"N/A"` 正常完成。所有人都会看到这个兜底值。 |
| `shared.copy().orTimeout(20, ms)` | 只有副本超时，其他人仍可等待原来的结果。 |

[CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html) 的两个超时设置方法都返回原来的对象。`copy()` 创建一个依赖原结果的 future。成功时两者指向同一个结果对象，期间不会另外发起请求。[带超时的 get](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html#get(long,java.util.concurrent.TimeUnit)) 在等待期间会阻塞调用它的线程。

## 预测迟到的结果 {#late-result}

用 JDK 21 运行 `java TimeoutDemo.java`。程序刻意等到时限较短的调用方收到超时异常**之后**，才调用 `shared.complete("OK")`。这样就能固定事件顺序，无需假设调度器恰好在 20 ms 触发。

两次运行中，`join()` 报告的失败原因都是 `TimeoutException`。每次运行的最后两行输出显示了共享结果的差异。

| 设置超时的对象 | 迟到的结果和另一方的输出 |
| --- | --- |
| `shared` | `complete("OK")` 返回 `false`。另一方打印 `failed`。 |
| `shared.copy()` | `complete("OK")` 返回 `true`。另一方打印 `OK`。 |

<!-- include: example -->

在这个异常完成的例子中，`join()` 会抛出非受检异常 `CompletionException`，需要查看它包装的原因。如果对已经失败的 future 调用 `get()`，则会收到包装原异常的 `ExecutionException`。若只是 `get()` 本身等待超时，就会直接抛出 `TimeoutException`。

## cancel 能停止写入吗？ {#cancellation}

`CompletableFuture.cancel(true)` 可以将尚未完成的 future 标记为已取消。这个实现会忽略要求中断线程的参数。即使调用方已经放弃等待，数据库或 HTTP 操作仍然可能完成。应该在实际执行 I/O 的客户端设置超时，并在它支持取消时使用相应机制。

**提交订单超时，应该重试吗？** 这时订单的状态还不确定。可以用固定的请求 ID 查询订单，或者在服务确保能去重的前提下，用相同的幂等键（idempotency key）重试。重试也要计入[剩余时限](../interview-guide.md#incident)。返回看似成功的兜底值，可能会掩盖写入结果仍不确定的事实。
