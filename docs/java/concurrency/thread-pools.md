---
title: "When ThreadPoolExecutor rejects work"
kind: reference
description: "Predict the fate of four tasks in a bounded Java 21 executor and choose how to respond to overload."
keywords: ["ThreadPoolExecutor", "corePoolSize", "maximumPoolSize", "AbortPolicy", "CallerRunsPolicy", "RejectedExecutionException", "backpressure"]
tags: [interview, concurrency]
sidebar_position: 20
related: [java/concurrency/virtual-threads, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**With one core worker, a maximum of two and a queue of one, what happens to four tasks?** Assume a running Java 21 `ThreadPoolExecutor` using `AbortPolicy`, a working thread factory and tasks that cannot finish yet.

Each row gives the task ID, worker count and queue size, or the rejection result.

| Output | Decision |
| --- | --- |
| `A 1 0` | Start the core worker with A. |
| `B 1 1` | The queue accepts B. |
| `C 2 1` | The queue is full. A second worker takes C directly. |
| `D rejected` | Both limits are reached. Reject D. |

C can start before B even with a FIFO queue. Only B entered the queue. Neither the order in which A and C start nor their completion order is guaranteed.

## Why maximumPoolSize can appear to do nothing {#queue}

In a running [ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html), `execute` first tries to create a worker below `corePoolSize`. After that it tries the queue. A failed offer lets it grow toward `maximumPoolSize`. If it cannot accept the task, the rejection handler runs. Shutdown can also cause rejection.

With an effectively unbounded `LinkedBlockingQueue`, B, C and D can all wait behind A. The same four submissions leave **one worker and three queued tasks**. Increasing only the maximum would have no effect here. A long queue holds request data and spends time that may exceed the caller's deadline.

## Reproduce RejectedExecutionException {#run}

Run `java PoolDemo.java` with JDK 21. The output is `A 1 0`, `B 1 1`, `C 2 1` and `D rejected`. The numbers are pool size and queue size at submission. A latch holds the workers until after D. The `finally` block releases them before the executor closes and waits for termination.

<!-- shared: example -->

```java program
import java.util.concurrent.*;

class PoolDemo {
  public static void main(String[] args) {
    var gate = new CountDownLatch(1);
    Runnable task = () -> {
      try {
        gate.await();
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
      }
    };
    try (var pool = new ThreadPoolExecutor(
        1, 2, 30, TimeUnit.SECONDS, new ArrayBlockingQueue<>(1),
        new ThreadPoolExecutor.AbortPolicy())) {
      try {
        for (String id : new String[]{"A", "B", "C", "D"}) {
          try {
            pool.execute(task);
            System.out.println(id + " " + pool.getPoolSize()
                + " " + pool.getQueue().size());
          } catch (RejectedExecutionException e) {
            System.out.println(id + " rejected");
          }
        }
      } finally {
        gate.countDown();
      }
    }
  }
}
```

Replace `new ArrayBlockingQueue<>(1)` with `new LinkedBlockingQueue<>()`. D now prints `D 1 3`. This isolates the queue choice without relying on sleep durations.

## AbortPolicy or CallerRunsPolicy? {#rejection}

`AbortPolicy` throws `RejectedExecutionException` to the submitter. A service can fail fast and record the rejection. [CallerRunsPolicy](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.CallerRunsPolicy.html) makes the submitter execute a rejected task while the pool is running. This backpressure can slow a producer, stall an event loop or let more calls reach a downstream service than the worker limit suggests. After shutdown this policy discards the task.

**Would the same demo work with caller-runs?** D would wait on the latch inside the submitting thread, which is also responsible for releasing it. That circular wait hangs the demo. To test this policy, have another thread release the latch or give D independent work.
