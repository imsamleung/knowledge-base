---
title: "Limit downstream calls with virtual threads"
kind: how-to
description: "Protect a one-slot dependency with a semaphore, and distinguish concurrency limits from request rates and CPU capacity."
keywords: ["virtual threads", "Semaphore", "tryAcquire", "Project Loom", "pinning", "JDK 21", "JDK 24"]
tags: [interview, concurrency]
sidebar_position: 40
related: [java/concurrency/thread-pools, java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**A service switches to virtual threads. Can it now send 1,000 calls at once to an API that allows ten?** Keep the limit at ten. Java 21 can create a virtual thread per task cheaply, but the remote service still has ten slots. Put a shared `Semaphore(10)` around the actual call if this JVM owns that entire allowance.

## Bound the call with Semaphore {#permits}

This Java 21 example uses one permit so that the contention is visible. All tasks share the same semaphore. A failed `tryAcquire()` returns immediately. Only a successful caller enters the `try` block and owes a `release()`.

<!-- shared: guard -->

```java
static final Semaphore slots = new Semaphore(1);

static String call(Runnable work) {
  if (!slots.tryAcquire()) return "busy";
  try {
    work.run();
    return "ok";
  } finally {
    slots.release();
  }
}
```

Release the permit when the work has finished, including when it throws. If `work.run()` only schedules asynchronous I/O, it returns too early. In that design, keep the permit until the operation actually ends and release it on submission failure too.

## Trace three virtual threads {#run}

Run `java PermitDemo.java` with JDK 21. A takes the permit and signals `started`. B tries while A is waiting for `finish`. Only after B returns does the main thread let A finish. C tries after A has released the permit.

| Printed line | Reason |
| --- | --- |
| `B busy` | A owns the only permit. B skips the call. |
| `A ok` | The main thread releases A to finish its work. |
| `C ok` | The permit is available again. |

<!-- shared: example -->

```java program
import java.util.concurrent.*;

class PermitDemo {
  static final Semaphore slots = new Semaphore(1);

  static String call(Runnable work) {
    if (!slots.tryAcquire()) return "busy";
    try {
      work.run();
      return "ok";
    } finally {
      slots.release();
    }
  }

  public static void main(String[] args) throws Exception {
    var started = new CompletableFuture<Void>();
    var finish = new CompletableFuture<Void>();
    Callable<String> quick = () -> call(() -> {});
    try (var tasks = Executors.newVirtualThreadPerTaskExecutor()) {
      var a = tasks.submit(() -> call(() -> {
        started.complete(null);
        finish.join();
      }));
      try {
        started.join();
        System.out.println("B " + tasks.submit(quick).get());
      } finally {
        finish.complete(null);
      }
      System.out.println("A " + a.get());
      System.out.println("C " + tasks.submit(quick).get());
    }
  }
}
```

Change the permit count to `2`. B now prints `B ok`. The program controls the overlap, so these results say nothing about the speed of the remote API.

## What does a concurrency limit leave out? {#limits}

- **Waiting.** A timed [tryAcquire](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Semaphore.html) can spend part of the request budget waiting. A limit on active calls alone leaves the number of waiting tasks unbounded. Set an admission policy upstream.
- **Rate and scope.** Ten concurrent calls can finish more than ten times in a second. A requests-per-second quota needs rate control. Four JVMs each allowing ten calls can reach forty in total.
- **CPU and connections.** [A virtual thread per task](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html#newVirtualThreadPerTaskExecutor()) suits many tasks waiting for I/O. More runnable threads cannot add CPU cores. A bounded database connection pool may already enforce the resource limit.

## When does pinning matter? {#pinning}

On [JDK 21](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html), a virtual thread blocking inside `synchronized` can hold on to its carrier platform thread. Look for long, frequent `jdk.VirtualThreadPinned` events in Java Flight Recorder before changing locks. On [JDK 24](https://docs.oracle.com/en/java/javase/24/core/virtual-threads.html), holding a Java monitor alone no longer causes this pinning. Native or foreign calls can still pin. Mutual exclusion can still serialize callers on either version.
