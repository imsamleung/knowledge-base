---
title: "Who times out with CompletableFuture?"
kind: reference
description: "Give one caller a deadline without failing every reader of a shared future, and explain why a timed-out write may still finish."
keywords: ["CompletableFuture", "orTimeout", "completeOnTimeout", "TimeoutException", "cancel", "join", "get"]
tags: [interview, concurrency, error-handling]
sidebar_position: 30
related: [java/concurrency/thread-pools, java/diagnostics/suppressed-exceptions]
last_verified: "2027-01-01"
---

**Two callers share a Java 21 `CompletableFuture`. One caller has just 20 ms to wait.** Give that caller `shared.copy().orTimeout(20, TimeUnit.MILLISECONDS)`. Applying `orTimeout` directly to `shared` can fail the result for everyone.

## Which timeout changes the future? {#timeouts}

Assume the result is still pending when the timeout takes effect. Here `ms` stands for `TimeUnit.MILLISECONDS`.

| Call | Effect |
| --- | --- |
| `shared.get(20, ms)` | The waiting thread gets `TimeoutException`. The future can still complete later. |
| `shared.orTimeout(20, ms)` | The same future completes exceptionally with `TimeoutException`. |
| `shared.completeOnTimeout("N/A", 20, ms)` | The same future completes normally with `"N/A"`. All readers see the fallback. |
| `shared.copy().orTimeout(20, ms)` | Only the copy times out. The source remains available to other readers. |

[CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html) returns the receiver from both timeout methods. `copy()` creates a dependent future. It shares the eventual successful value by reference and does not start another request. [Timed get](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html#get(long,java.util.concurrent.TimeUnit)) blocks the calling thread while it waits.

## Predict the late result {#late-result}

Run `java TimeoutDemo.java` with JDK 21. The producer deliberately calls `shared.complete("OK")` **after** the caller with the shorter deadline has observed the timeout. This fixes the order of events without assuming the scheduler fires at exactly 20 ms.

In both runs `join()` reports a failure caused by `TimeoutException`. The last two lines of each run reveal what happened to the shared result.

| Timeout applied to | Late completion and other reader |
| --- | --- |
| `shared` | `complete("OK")` returns `false`. The other reader prints `failed`. |
| `shared.copy()` | `complete("OK")` returns `true`. The other reader prints `OK`. |

<!-- shared: example -->

```java program
import java.util.concurrent.*;

class TimeoutDemo {
  static void test(boolean isolate) {
    var shared = new CompletableFuture<String>();
    var fast = isolate ? shared.copy() : shared;
    fast.orTimeout(20, TimeUnit.MILLISECONDS);
    try {
      fast.join();
    } catch (CompletionException e) {
      System.out.println(e.getCause().getClass().getSimpleName());
    }
    System.out.println(shared.complete("OK"));
    System.out.println(shared.handle((v, e) ->
        e == null ? v : "failed").join());
  }

  public static void main(String[] args) {
    test(false);
    test(true);
  }
}
```

For this exceptional completion `join()` throws an unchecked `CompletionException`. Inspect its cause. Calling `get()` on the already failed future wraps the failure in `ExecutionException`. A timeout of the blocking wait itself instead throws `TimeoutException` directly.

## Does cancel stop a write? {#cancellation}

`CompletableFuture.cancel(true)` can mark a pending future as cancelled. Its interrupt flag argument has no effect in this implementation. A database or HTTP operation can still finish after the caller gives up. Configure timeouts in the client doing the I/O and use its cancellation mechanism where supported.

**Would you retry an order submission?** The outcome is unknown after a timeout. Check the order by a stable request ID, or retry with the same idempotency key only if the service enforces deduplication. Budget any retry within the [remaining deadline](../interview-guide.md#incident). A successful fallback value could otherwise hide an unresolved write.
