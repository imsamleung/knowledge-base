---
title: "Which exception survives try-with-resources?"
kind: concept
description: "Trace an operation failure and two close failures, then recover the full exception chain in Java 21."
keywords: ["try-with-resources", "AutoCloseable", "getSuppressed", "getCause", "IOException", "finally"]
tags: [interview, error-handling]
sidebar_position: 10
related: [java/concurrency/future-timeouts]
last_verified: "2027-01-01"
---

**A copy fails and both resources throw when closed. Which exception reaches the catch block?** The copy failure stays primary. Java 21 closes the resources in reverse order and attaches both close failures to the primary exception. Inspect them with `getSuppressed()`.

## Predict the close order {#order}

Assume two non-null resources, input A and output B, each throwing a fresh `IOException` on close. A opens first. B closes first. The [try-with-resources rules](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3) still give A a chance to close after B fails.

| Before cleanup | What reaches `catch` |
| --- | --- |
| Copy failed | Primary `copy A to B` with `close B` and `close A` suppressed in that order. |
| Copy succeeded | Primary `close B` with `close A` suppressed. |
| Opening B failed | The failure opening B with `close A` suppressed. |

If opening B fails, execution never enters the body. Only A finished initialization, so only A is closed. If the body succeeds but closing an output fails, the caller still gets a failure. A close may be the point where buffered data is flushed.

## Reproduce two failures during cleanup {#run}

Save as `CloseDemo.java` and run `java CloseDemo.java` with JDK 21. Each resource deliberately throws on close. The first call fails inside the body and the second completes the body normally.

<!-- shared: example -->

```java program
import java.io.IOException;

class CloseDemo {
  record Resource(String name) implements AutoCloseable {
    public void close() throws IOException {
      throw new IOException("close " + name);
    }
  }

  static void test(boolean fail) {
    try (var a = new Resource("A"); var b = new Resource("B")) {
      if (fail) throw new IOException("copy " + a.name() + " to " + b.name());
    } catch (IOException e) {
      System.out.println("primary " + e.getMessage());
      for (var other : e.getSuppressed()) {
        System.out.println("suppressed " + other.getMessage());
      }
    }
  }

  public static void main(String[] args) {
    test(true);
    test(false);
  }
}
```

<!-- shared: output -->

```text
primary copy A to B
suppressed close B
suppressed close A
primary close B
suppressed close A
```

## getCause or getSuppressed? {#suppressed}

A **cause** explains why a higher-level operation failed. For example, `new IOException("export", e)` retains `e` as its cause. **Suppressed exceptions** record other failures encountered while propagating the primary failure. In this example, inspect `e.getSuppressed()` on the original exception. Wrapping it leaves those two failures attached to `e`.

Pass the exception object to the logger so its stack trace and attached failures are available. Logging only `e.getMessage()` loses those details. The example uses ordinary exceptions with suppression enabled, as described by [Throwable](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html#getSuppressed()).

**Could I write the same thing with finally?** A simple `finally` that calls `b.close()` and then `a.close()` can replace the original failure and skip A if closing B throws. Prefer `try-with-resources` for resources you own that implement `AutoCloseable`. For a borrowed stream, agree on cleanup responsibility before using it.
