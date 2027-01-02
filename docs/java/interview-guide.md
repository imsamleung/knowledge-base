---
title: "Java interview questions for mid-level engineers"
kind: reference
description: "Ten Java 21 interview questions with short answers, follow-ups and a worked service incident for mid-level engineers."
keywords: ["Java interview", "mid-level", "Java 21", "interview questions", "coding interview", "ConcurrentHashMap", "computeIfAbsent"]
tags: [interview]
sidebar_position: 10
last_verified: "2027-01-01"
---

For each Java 21 question, try giving the result aloud before looking at the answer. A useful follow-up changes one condition. Explain which guarantee you relied on and whether it still holds.

## Types and collections {#collections}

| Interview question | Short answer and follow-up |
| --- | --- |
| [Will a hash collision replace a key?](./collections/hashmap-keys.md#collision) | Only equal keys share the mapping. What if a record holds a list that the caller edits? |
| [How do you append integers to a list of numbers?](./collections/generics-pecs.md#bounds) | Read from `? extends T` and write into `? super T`. Can the destination already contain a double? |
| [A arrives at revision 3, then 1. Which wins?](./collections/stream-duplicates.md#policy) | Use `max` for the highest revision. Would a parallel reduction keep the same result? |
| [A two-entry cache sees A, B, a read of A, then C. Who goes?](./collections/lru-cache.md#trace) | LRU evicts B. Would checking only for the presence of A change the answer? |

## Concurrency {#concurrency}

| Interview question | Short answer and follow-up |
| --- | --- |
| [Can two increments leave a count of one?](./concurrency/atomicity.md#lost-update) | Both can read zero before either writes. How would you reserve the last seat once? |
| [One core worker, two maximum, one queue slot. Where does task four go?](./concurrency/thread-pools.md) | With the first three still pending, the rejection handler runs. What if the queue has no practical bound? |
| [Can one caller time out a shared result?](./concurrency/future-timeouts.md#timeouts) | Yes. Set the timeout on a copy to isolate that caller. Has the remote write stopped? |
| [Do virtual threads remove a downstream limit?](./concurrency/virtual-threads.md#permits) | Each active call needs a permit from a shared semaphore. What changes if the quota is calls per second? |

## Exceptions and JVM diagnostics {#diagnostics}

| Interview question | Short answer and follow-up |
| --- | --- |
| [The copy and both closes fail. What reaches the catch block?](./diagnostics/suppressed-exceptions.md#order) | The copy failure carries the close failures in reverse resource order. What if opening B failed? |
| [Does rising heap use prove a leak?](./diagnostics/heap-retention.md#diagnosis) | Compare live data after similar collections under steady load. What still holds the objects? |

## A worked follow-up on latency {#incident}

**Interviewer.** A request has a 200 ms budget. It waits 140 ms for a worker. The downstream call takes 90 ms. Should we add threads?

**Candidate.** “Even before other overhead, that's 230 ms. Only 60 ms remained when the call started. I'd measure queue wait separately from downstream time. If the dependency has spare capacity, I'd test a small increase in concurrency under the same load and watch tail latency and rejections. If it is saturated, I'd bound the queue, reject work that cannot finish in time and pass the remaining deadline to the client.”

**Interviewer.** What if many of the requests are for the same key?

**Candidate.** “I'd consider sharing one in-flight lookup per key. [ConcurrentHashMap.computeIfAbsent](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html#computeIfAbsent(K,java.util.function.Function)) can install a value atomically. The mapping function should be short, so I'd keep blocking I/O out of it. Each caller can [time out its own copy](./concurrency/future-timeouts.md#late-result). I'd remove a failed entry only if it still points to that attempt, so a late cleanup cannot evict a newer result.”

The design assumes callers are allowed to share the same result. Include tenant and permission scope in the key when they affect the response. Sharing within one JVM still permits one lookup per service instance.
