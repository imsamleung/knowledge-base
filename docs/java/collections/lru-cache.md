---
title: "Build an LRU cache with LinkedHashMap"
kind: how-to
description: "Implement a two-entry Java 21 cache and trace how reads, updates and eviction change its order."
keywords: ["LRU", "LinkedHashMap", "access order", "pollFirstEntry", "eviction", "coding interview"]
tags: [interview, collections, caching]
sidebar_position: 40
related: [java/diagnostics/heap-retention, java/concurrency/atomicity]
last_verified: "2027-01-01"
---

**A cache holds two entries. After writing A and B, reading A, then writing C, which key goes?** Evict **B**. Least recently used (LRU) eviction counts the successful read of A. Keeping insertion order would evict A instead.

## Trace access order {#trace}

The leftmost entry is the least recently used. The rightmost is the most recent.

| Action | Keys and reason |
| --- | --- |
| `put("A", 1)` | `[A]` after the first insert. |
| `put("B", 2)` | `[A, B]` fills the cache. |
| `get("A")` | `[B, A]` because A was just read. |
| `put("C", 3)` | `[A, C]` after inserting C and removing B. |

In Java 21, use `new LinkedHashMap<>(16, 0.75f, true)`. The third argument enables access order. The `16` is the initial hash table capacity. Keep the cache limit in a separate field. A successful `get` or `put` refreshes recency. `containsKey` leaves it unchanged. See [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html).

## Implement the eviction rule {#eviction}

After a write, evict only when the size **exceeds** the limit. The Java 21 [SequencedMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/SequencedMap.html#pollFirstEntry()) method `pollFirstEntry()` removes the first mapping. With older JDKs, a common alternative is overriding `removeEldestEntry` in a `LinkedHashMap` subclass.

<!-- shared: put -->

```java
void put(K key, V value) {
  entries.put(key, Objects.requireNonNull(value));
  if (entries.size() > limit) entries.pollFirstEntry();
}
```

The cache rejects nonpositive limits and null values so that a missing key can return `null` unambiguously. With well-distributed hashes, reads and writes take expected `O(1)` time and the cache holds `O(limit)` entries. Entry count alone cannot cap the number of bytes retained.

## Test the boundary cases {#run}

Run `java LruDemo.java` with JDK 21. It prints `[A, C]` and `null` for B. Change `cache.get("A")` to `cache.entries.containsKey("A")` inside the demo. The keys become `[B, C]` and B now returns `2`. Updating A to `9` in place of the read should refresh A while keeping the size at two before C arrives.

<!-- shared: example -->

```java program
import java.util.*;

class LruDemo<K, V> {
  private final int limit;
  private final LinkedHashMap<K, V> entries =
      new LinkedHashMap<>(16, 0.75f, true);

  LruDemo(int limit) {
    if (limit < 1) throw new IllegalArgumentException("limit");
    this.limit = limit;
  }

  V get(K key) {
    return entries.get(key);
  }

  void put(K key, V value) {
    entries.put(key, Objects.requireNonNull(value));
    if (entries.size() > limit) entries.pollFirstEntry();
  }

  public static void main(String[] args) {
    var cache = new LruDemo<String, Integer>(2);
    cache.put("A", 1);
    cache.put("B", 2);
    cache.get("A");
    cache.put("C", 3);
    System.out.println(cache.entries.keySet());
    System.out.println(cache.get("B"));
  }
}
```

## What changes with multiple threads? {#concurrency}

In an access-ordered map a hit can relink nodes. A shared read lock around `get` would allow concurrent mutations. For a small local cache, use one exclusive lock around all access, including the entire update and eviction. Do slow I/O outside that lock and decide how to handle two misses for the same key.

If library maps are off limits in the interview, use a hash table from key to node plus a doubly linked list. On a hit, unlink that node and append it to the tail. On overflow remove the head from both structures. Storing the node in the table avoids scanning the list.
