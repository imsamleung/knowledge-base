---
title: "Handle duplicate keys in Collectors.toMap"
kind: how-to
description: "Choose between rejecting duplicate IDs, keeping the highest revision and preserving every event in a Java 21 stream."
keywords: ["Stream API", "Collectors.toMap", "groupingBy", "duplicate key", "IllegalStateException", "parallelStream"]
tags: [interview, streams, collections]
sidebar_position: 30
related: [java/collections/hashmap-keys, java/collections/generics-pecs]
last_verified: "2027-01-01"
---

**Events arrive in the order `A:3`, `B:2`, `A:1`. Which revision of A should survive?** If the requirement is the highest revision, keep `3`. A later arrival can carry an older revision. Ask whether a duplicate means invalid data, a newer version or a history worth keeping.

## Choose a duplicate key policy {#policy}

| Java 21 collector | Result for A |
| --- | --- |
| `toMap(Event::id, Event::revision)` | A second A triggers `IllegalStateException`, even if the values match. |
| `toMap(Event::id, Event::revision, Integer::max)` | Keep revision `3` regardless of arrival order. |
| `groupingBy(Event::id)` | Keep both events in a list, with revisions `3` then `1` for this ordered stream. |

The [Collectors API](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html) lets you specify the merge function separately from the map factory. Here the output must also list IDs in first-seen order.

<!-- shared: merge -->

```java
var latest = events.stream().collect(Collectors.toMap(
    Event::id, Event::revision, Integer::max, LinkedHashMap::new));
```

A starts at `3` and B at `2`. The second A invokes `max(3, 1)`. Updating an existing key in an insertion-ordered [LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html) leaves its position unchanged. The result is `{A=3, B=2}`. Sorting every event first would do extra work when only the maximum per key matters.

## Check the failure and the fix {#run}

Save the program as `MergeDemo.java` and run `java MergeDemo.java` with JDK 21. It prints `IllegalStateException` for the two-argument collector, then `{A=3, B=2}`. Replace `Integer::max` with `(first, next) -> next` and A drops to `1` for this input.

<!-- shared: example -->

```java program
import java.util.*;
import java.util.stream.*;

class MergeDemo {
  record Event(String id, int revision) {}

  public static void main(String[] args) {
    var events = List.of(new Event("A", 3), new Event("B", 2),
                         new Event("A", 1));
    try {
      events.stream().collect(Collectors.toMap(
          Event::id, Event::revision));
    } catch (IllegalStateException e) {
      System.out.println(e.getClass().getSimpleName());
    }
    var latest = events.stream().collect(Collectors.toMap(
        Event::id, Event::revision, Integer::max, LinkedHashMap::new));
    System.out.println(latest);
  }
}
```

## Will a parallel stream choose the same winner? {#parallel}

For non-null integer revisions, `max(max(3, 2), 1)` and `max(3, max(2, 1))` both give `3`. The [Collector contract](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collector.html) requires equivalent results when partitions are combined. Subtraction fails that test because `(3 - 2) - 1` gives `0` while `3 - (2 - 1)` gives `2`. Keep the merge function free of shared mutable state.

**What if the caller needs the entire event?** Compare events by revision. If two different payloads share a revision, agree on a stable tie-breaker such as a unique sequence number or report a conflict. A rule based on arrival order needs a defined encounter order.
