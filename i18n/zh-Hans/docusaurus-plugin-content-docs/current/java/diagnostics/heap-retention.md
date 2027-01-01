---
title: "如何排查 JVM 堆内存持续增长？"
kind: how-to
description: "用小型缓存和 jcmd 区分内存分配与对象滞留，再判断何时需要排查内存泄漏。"
keywords: ["JVM", "memory leak", "内存泄漏", "GC.class_histogram", "jcmd", "heap dump", "GC roots", "OutOfMemoryError"]
tags: [interview, jvm, caching]
sidebar_position: 20
related: [java/collections/lru-cache, java/concurrency/thread-pools]
last_verified: "2027-01-01"
---

**流量突增，堆内存（heap）使用量也在上升。这代表有内存泄漏吗？** 先等负载稳定，再比较几次同类垃圾回收后的存活数据量。如果高峰过去后基线回落，可能只是临时分配了大量对象。负载稳定时基线仍持续上升，就值得追查程序还持有哪些已经不再需要的对象。

## 从 GC root 跟踪引用 {#retention}

一个仍然可达的应用类有一个静态 Map，每个不同的 ID 指向一个 `Page`。每个 Page 都持有一个 1,024 字节的数组。只要类仍然可达，Map 仍持有强引用，垃圾回收（garbage collection）就会保留这些页面。创建页面的请求即使已经结束，这条引用路径也不会自行消失。下表统计每一步仍然存活的 `Page` 实例数。

| 缓存操作及操作后的键 | 页面数 |
| --- | ---: |
| 插入 1 和 2 → `1, 2` | 2 |
| 插入 3 和 4 → `1, 2, 3, 4` | 4 |
| 移除 1 和 2 → `3, 4` | 2 |

到最后一次测量时，程序里没有其他对象持有已移除的页面。若仍有请求在使用某个页面，即使缓存已经将它移除，它仍可能继续存活。这个小实验说明了对象为何会滞留。正常增长且有用的缓存初期也可能表现出相同的趋势。

## 用 jcmd GC.class_histogram 测量 {#histogram}

用 JDK 21 在本机启动一个允许工具连接、用完即可关闭的测试 JVM。[jcmd 手册](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)将这条命令列为高影响操作，可能让应用暂停。请勿用生产服务做这个练习。

1. 将程序保存为 `HeapDemo.java`，在一个终端运行 `java HeapDemo.java`。程序会打印 PID，再停在 `entries=2`。
2. 在同一台机器上用相同用户打开另一个 POSIX shell，粘贴**这个示例程序**打印的 `pid=…` 一行，设置 shell 变量。每次程序暂停时都执行下面的命令。
3. 在第一个终端按 Enter 前往 `entries=4`，再按一次前往 `entries=2`。每次停下都要测量。最后再按 Enter 退出。

<!-- include: command -->

<!-- include: example -->

在 HotSpot 21.0.12 上，`HeapDemo$Page` 的 `#instances` 列从 **2 增至 4，再回落至 2**。字节数一列只计算页面对象本身。单独的 `byte[]` 会和其他字节数组一起计入 `[B`。排名和字节数都无法指出是谁持有这些对象。

## 生产环境出现问题时如何排查？ {#diagnosis}

- **在相似条件下比较。** 预热后跟踪多个回收周期的请求量、缓存条目数、分配速率和回收后的存活数据量。一次峰值或一次 `OutOfMemoryError` 可能有多种原因。先读取详细错误信息，确认增长的是否是 Java 堆。
- **找出持有者。** 类直方图能缩小排查范围。必要时，按服务的数据处理规定获取堆转储（heap dump），检查支配对象（dominator）和通往 GC roots 的路径。转储可能包含敏感数据，也需要时间和磁盘空间。
- **验证修复。** 为这个缓存设置[有容量上限的淘汰策略](../collections/lru-cache.md#eviction)。回放相同组合的 ID，比较保留页面数、命中率和延迟。增大堆可能只是推迟下一次故障，原有的引用路径仍然存在。

Oracle 的[内存泄漏排查指南](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html)介绍了存活数据量的趋势和引用路径。
