---
title: "Why volatile loses increments"
kind: concept
description: "Reproduce a lost update in Java 21, then choose between an atomic counter, a CAS loop and a lock."
keywords: ["volatile", "happens-before", "synchronized", "AtomicInteger", "CAS", "LongAdder", "race condition"]
tags: [interview, concurrency]
sidebar_position: 10
related: [java/concurrency/thread-pools, java/collections/lru-cache]
last_verified: "2027-01-01"
---

**Two threads each execute `count++` once. Can a `volatile int` starting at zero finish at one?** Yes. The read and the write each have visibility guarantees. Another thread can still act between them.

## How volatile loses an update {#lost-update}

A write to a volatile field happens-before subsequent reads of that same field in synchronization order. The [Java memory model](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5) permits both reads below to precede either write. [Increment](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.14.2) reads the value, adds one and stores the result.

| Thread action | Count |
| --- | ---: |
| A reads `0`. | 0 |
| B also reads `0`. | 0 |
| A writes `0 + 1`. | 1 |
| B writes `0 + 1` using its saved value. | 1 |

This race condition causes a lost update. Run `java CounterDemo.java` with JDK 21. A `CountDownLatch(2)` forces both threads to save the old value before either writes. The output `1 2` compares the split volatile increment with `AtomicInteger.incrementAndGet()`. This demonstrates one legal interleaving. Without the latch, a particular run could produce two for both counters.

<!-- shared: example -->

```java program
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

class CounterDemo {
  static volatile int volatileCount;
  static final AtomicInteger atomicCount = new AtomicInteger();

  public static void main(String[] args) throws Exception {
    var reads = new CountDownLatch(2);
    Callable<Void> increment = () -> {
      int old = volatileCount;
      reads.countDown();
      reads.await();
      volatileCount = old + 1;
      atomicCount.incrementAndGet();
      return null;
    };
    try (var pool = Executors.newFixedThreadPool(2)) {
      var a = pool.submit(increment);
      var b = pool.submit(increment);
      a.get();
      b.get();
    }
    System.out.println(volatileCount + " " + atomicCount.get());
  }
}
```

## Can AtomicInteger oversell the last seat? {#cas}

Yes, if the code checks `get() > 0` and then calls `decrementAndGet()` separately. With one seat, two callers can pass the test and drive the count to `-1`. Use compare-and-set (CAS) to commit only if the observed count still matches.

<!-- shared: reserve -->

```java
static boolean reserve(AtomicInteger seats) {
  while (true) {
    int n = seats.get();
    if (n <= 0) return false;
    if (seats.compareAndSet(n, n - 1)) return true;
  }
}
```

Starting at `1`, only one `compareAndSet(1, 0)` can succeed without a restock. The loser rereads `0` and returns `false`. A retry can repeat work, so keep external effects such as sending a confirmation outside the loop. This protects one shared counter within one JVM. Separate service instances need a shared authority for reservations, such as a database that checks and decrements the balance in one conditional update.

## When to use synchronized or LongAdder {#choice}

- **Publish a stop flag.** A `volatile boolean` can work when a worker checks it regularly. It cannot wake a thread already blocked on I/O.
- **Change one number.** Use [AtomicInteger](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html) for an exact atomic increment or conditional update. CAS retries can cost CPU under contention.
- **Keep two fields consistent.** If remaining seats and a passenger list must agree, guard the full check and update with `synchronized` on one shared monitor. Readers needing a consistent pair must use the same lock.
- **Collect busy metrics.** Consider [LongAdder](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html) for many concurrent writers. Its `sum()` can miss concurrent changes, so it is a poor admission check.
