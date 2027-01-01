---
title: "Investigate a growing JVM heap"
kind: how-to
description: "Use a small cache and jcmd to distinguish heap allocation from retention, then decide what evidence warrants a leak investigation."
keywords: ["JVM", "memory leak", "GC.class_histogram", "jcmd", "heap dump", "GC roots", "OutOfMemoryError"]
tags: [interview, jvm, caching]
sidebar_position: 20
related: [java/collections/lru-cache, java/concurrency/thread-pools]
last_verified: "2027-01-01"
---

**Heap use climbs during a traffic spike. Is there a leak?** Compare the live heap after comparable collections once load has stabilized. A falling baseline after the burst fits temporary allocation. A baseline that keeps rising under stable load warrants a search for objects the application still holds but no longer needs.

## Trace the path from a GC root {#retention}

A static map in a live application class points to a `Page` for each distinct ID. Each page holds a 1,024-byte array. As long as the map keeps a strong reference and the class remains reachable, those pages survive garbage collection. Finishing the request that created a page does nothing to that path. Each row counts live `Page` instances.

| Cache change and remaining keys | Pages |
| --- | ---: |
| Insert 1 and 2 → `1, 2` | 2 |
| Insert 3 and 4 → `1, 2, 3, 4` | 4 |
| Remove 1 and 2 → `3, 4` | 2 |

At the last checkpoint the removed pages have no other owner in this program. An outstanding request holding a page could keep it alive even after eviction. This small experiment demonstrates retention. A growing useful cache could show the same initial pattern.

## Measure with jcmd GC.class_histogram {#histogram}

Use a disposable local JVM with JDK 21 and attach enabled. The [jcmd manual](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html) rates this command as high impact. It can pause the application. Keep this exercise off live services.

1. Save the program as `HeapDemo.java`. Run `java HeapDemo.java` in one terminal. It prints its PID and pauses at `entries=2`.
2. In a second POSIX shell on the same machine, as the same user, paste the `pid=…` line printed by **this demo** to set the shell variable. Run the command below at each pause.
3. Press Enter in the first terminal to reach `entries=4`, then again for `entries=2`. Take a measurement at each stop. Press Enter once more to exit.

<!-- shared: command -->

```bash
jcmd "$pid" GC.class_histogram | grep -F 'HeapDemo$Page'
```

<!-- shared: example -->

```java program
import java.io.*;
import java.util.*;

class HeapDemo {
  static class Page {
    final byte[] content = new byte[1024];
  }
  static final Map<Integer, Page> cache = new HashMap<>();

  public static void main(String[] args) throws IOException {
    var input = new BufferedReader(new InputStreamReader(System.in));
    System.out.println("pid=" + ProcessHandle.current().pid());
    for (int i = 1; i <= 4; i++) {
      cache.put(i, new Page());
      if (i % 2 == 0) {
        System.out.println("entries=" + cache.size());
        input.readLine();
      }
    }
    cache.remove(1);
    cache.remove(2);
    System.out.println("entries=" + cache.size());
    input.readLine();
  }
}
```

On HotSpot 21.0.12 the `#instances` column for `HeapDemo$Page` went from **2 to 4 to 2**. The byte column counts the page objects themselves. The separate `byte[]` objects appear under `[B` alongside other byte arrays. Neither the ranking nor the byte count identifies who owns them.

## How would you investigate a production incident? {#diagnosis}

- **Compare like with like.** Track request volume, cache entries, allocation rate and post-GC live data across several cycles after warm-up. One peak or one `OutOfMemoryError` has several possible explanations. Check the error detail and whether the growing memory is actually Java heap.
- **Find an owner.** A histogram narrows the candidate classes. If justified, use an approved heap dump to inspect dominators and paths to GC roots. Dumps can contain sensitive data and cost time and disk space. Follow the service's handling rules.
- **Test the fix.** For this cache, define a [bounded eviction policy](../collections/lru-cache.md#eviction). Replay the same mix of IDs and compare retained pages, hit rate and latency. A larger heap may postpone the next failure while the ownership path remains unchanged.

See Oracle's [memory leak troubleshooting guide](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html) for live-set trends and reference paths.
