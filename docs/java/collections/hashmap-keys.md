---
title: "How HashMap matches keys"
kind: concept
description: "Predict what a hash collision, an equal key and a mutated list do to a Java 21 map."
keywords: ["equals", "hashCode", "hash collision", "mutable key", "record", "List.copyOf"]
tags: [interview, collections]
sidebar_position: 10
related: [java/collections/lru-cache, java/collections/stream-duplicates]
last_verified: "2027-01-01"
---

**Two keys have the same hash. Will the second `put` overwrite the first?** Only if the keys are equal. In a Java 21 `HashMap`, the hash narrows the search to a bucket. Key equality decides whether to replace a value or add a mapping.

## Trace a collision with equals and hashCode {#collision}

A hash collision occurs when different keys have the same hash code. `"FB"` and `"Ea"` both have hash code `2236`. For these two-character strings the calculation is `70 × 31 + 66` and `69 × 31 + 97`. Their characters differ, so `equals` returns `false`.

| Operation | Effect on the map |
| --- | --- |
| `put("FB", 1)` | Size 1. First mapping. |
| `put("Ea", 2)` | Size 2. Same hash, different key. |
| `put(new String("FB"), 3)` | Size 2. A distinct object compares equal to `"FB"` and replaces its value. |

The final lookups return `3` for `"FB"` and `2` for `"Ea"`. The [Object contract](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode()) requires equal objects to have the same hash. Override both methods when defining value equality. A constant hash meets that one requirement but concentrates lookups in a single bucket. [HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html) assumes good dispersion for expected constant-time lookup.

## Can a record be a mutable key? {#mutable-key}

A Java 21 [record](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html) fixes its component references. A caller can still edit a list behind one of those references. Suppose a fare of `18` is stored for route `[A]` and the caller appends `B`. The generated equality and hash of a record holding the original list now reflect `[A, B]`. [Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html) leaves behavior unspecified when a stored key changes in a way that affects equality. A failed lookup is one possible symptom.

Take a snapshot when constructing the key.

<!-- shared: route -->

```java
record Route(List<String> stops) {
  Route { stops = List.copyOf(stops); }
}
```

Now changing the caller's list leaves the stored route at `[A]`. A new `Route(List.of("A"))` still retrieves `18`. [List.copyOf](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)) rejects null elements and shares the elements themselves. Strings work here. For mutable stops, store immutable stop IDs. If order has no business meaning, decide on a canonical order before storing and looking up keys.

## Reproduce both lookups {#run}

Save as `KeyDemo.java` and run `java KeyDemo.java` with JDK 21. The three lines are `2236 2236`, `2 3 2` and `18`. The middle line gives the size followed by the two values.

<!-- shared: example -->

```java program
import java.util.*;

class KeyDemo {
  record Route(List<String> stops) {
    Route { stops = List.copyOf(stops); }
  }

  public static void main(String[] args) {
    var labels = new HashMap<String, Integer>();
    labels.put("FB", 1);
    labels.put("Ea", 2);
    labels.put(new String("FB"), 3);
    System.out.println("FB".hashCode() + " " + "Ea".hashCode());
    System.out.println(labels.size() + " " + labels.get("FB")
        + " " + labels.get("Ea"));

    var stops = new ArrayList<>(List.of("A"));
    var fares = new HashMap<Route, Integer>();
    fares.put(new Route(stops), 18);
    stops.add("B");
    System.out.println(fares.get(new Route(List.of("A"))));
  }
}
```

**Follow-up. Would a concurrent map fix the route?** It would still use the key's equality rules. Stabilize the key first, then choose the map based on which operations need to be atomic.
