---
title: "try-with-resources 会保留哪个异常？"
kind: concept
description: "Java 21 中的操作失败，关闭两个资源时又出错。逐步找出主异常和其他失败记录。"
keywords: ["try-with-resources", "AutoCloseable", "getSuppressed", "getCause", "IOException", "finally", "被抑制的异常"]
tags: [interview, error-handling]
sidebar_position: 10
related: [java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**复制失败，随后关闭两个资源时都抛出异常。`catch` 会收到哪一个？** 复制失败仍然是主异常。Java 21 会按打开资源的逆序关闭它们，并把两个关闭失败的异常附在主异常上。用 `getSuppressed()` 可以查看它们。

## 预测关闭顺序 {#order}

假设输入资源 A 和输出资源 B 都不是 null，关闭时各自抛出一个新的 `IOException`。A 先打开，B 先关闭。按照 [try-with-resources 的规则](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3)，即使关闭 B 失败，程序仍会尝试关闭 A。

| 清理前的情况 | `catch` 收到的异常 |
| --- | --- |
| 复制失败 | 主异常为 `copy A to B`，依次附加 `close B` 和 `close A`。 |
| 复制成功 | 主异常为 `close B`，附加 `close A`。 |
| 打开 B 失败 | 主异常为打开 B 时的异常，附加 `close A`。 |

如果打开 B 失败，程序根本不会进入 `try` 块。只有 A 完成了初始化，因此只会关闭 A。如果代码块执行成功，但关闭输出资源失败，调用方仍会收到失败结果，因为缓冲区中的数据可能要到关闭时才真正写出。

## 复现两次清理失败 {#run}

将程序保存为 `CloseDemo.java`，用 JDK 21 运行 `java CloseDemo.java`。两个资源都刻意在关闭时抛出异常。第一次调用在代码块内失败，第二次则正常完成代码块内的操作。

<!-- include: example -->

<!-- include: output -->

## 什么时候用 getCause 或 getSuppressed？ {#suppressed}

**原因**（cause）解释上层操作为何失败。例如 `new IOException("export", e)` 会保留 `e` 作为原因。**被抑制的异常**（suppressed exceptions）则记录传递主异常时遇到的其他失败。在这个例子中应该查看原异常的 `e.getSuppressed()`。即使用新异常包装 `e`，两个关闭失败的异常仍然附在 `e` 上。

将整个异常对象交给日志记录器，才能保留堆栈跟踪和附加的异常。只记录 `e.getMessage()` 会丢失这些信息。示例使用的普通异常默认开启抑制功能，详见 [Throwable](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html#getSuppressed())。

**换成 finally 可以吗？** 在 `finally` 里先调用 `b.close()` 再调用 `a.close()`，一旦关闭 B 时抛出异常，就可能覆盖原来的失败，并跳过 A。对于自己负责关闭、实现了 `AutoCloseable` 的资源，优先使用 `try-with-resources`。如果流是借用的，先约定由谁负责关闭。
