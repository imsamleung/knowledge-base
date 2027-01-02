---
title: "Choosing extends or super with PECS"
kind: reference
description: "Design a Java 21 method that appends integers to a list of numbers and explain which calls the compiler rejects."
keywords: ["PECS", "wildcards", "generics", "type erasure", "invariance"]
tags: [interview, generics]
sidebar_position: 20
related: [java/collections/hashmap-keys]
last_verified: "2027-01-01"
---

**How can one method append a `List<Integer>` to a `List<Number>`?** Bind the two arguments with a type parameter `T`. For the operation below, the source produces values of `T` and the destination consumes them. PECS stands for **Producer Extends, Consumer Super**.

<!-- shared: signature -->

```java
static <T> void append(List<? extends T> src, List<? super T> dst) {
  for (T item : src) dst.add(item);
}
```

## What can each wildcard do? {#bounds}

In Java 21 the type of a reference limits what you can do through it. Here are three common declarations.

<!-- copy-column -->
| Parameter | What you can rely on |
| --- | --- |
| `List<? extends Number>` | Read a `Number`. Adding `2` fails to compile because the actual list could be a `List<Double>`. |
| `List<? super Integer>` | Add an `Integer`. A read is only guaranteed to be an `Object` because a `List<Number>` could already contain `1.5`. |
| `List<Integer>` | Read and add integers if the list supports mutation. |

`extends` does not make the underlying list immutable. A call to `clear()` can compile. Even where the type allows `add`, a destination created by `List.of` rejects the write at runtime with `UnsupportedOperationException`.

## Why is List invariant? {#invariance}

If a `List<Integer>` could be assigned to a `List<Number>`, a caller could insert a `Double` through the second reference. The original caller would then read it as an `Integer`. [JLS §4.10](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.10) rules out this assignment. The [wildcard guidelines](https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html) let each parameter expose just the operations needed.

## Predict the call and its reverse {#example}

Run `java PecsDemo.java` with JDK 21. The source contains `[2, 3]` and the mutable destination starts with `[1.5]`. The explicit type argument makes the transfer type visible. The result is `[1.5, 2, 3]`.

<!-- shared: example -->

```java program
import java.util.*;

class PecsDemo {
  static <T> void append(List<? extends T> src, List<? super T> dst) {
    for (T item : src) dst.add(item);
  }

  public static void main(String[] args) {
    List<Integer> src = List.of(2, 3);
    List<Number> dst = new ArrayList<>();
    dst.add(1.5);
    PecsDemo.<Integer>append(src, dst);
    System.out.println(dst);
  }
}
```

Swap the arguments to `PecsDemo.<Integer>append(dst, src)`. Compilation fails because the source can now produce a `Double`. The method assumes distinct lists and a destination that supports `add`. Passing the same mutable list as both arguments risks modifying it during iteration.

## Can two overloads differ only by type argument? {#erasure}

`print(List<Integer>)` and `print(List<String>)` clash in the same class. Both signatures erase to `print(List)` under [JLS §4.6](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.6). Use distinct names for distinct operations, or one `print(List<?>)` when all it needs is an `Object` per element.
