---
title: "泛型 PECS 如何选择 extends 和 super"
kind: reference
description: "设计一个 Java 21 方法，把整数追加到数值列表中，并解释哪些调用无法通过编译。"
keywords: ["PECS", "通配符", "泛型", "类型擦除", "type erasure", "不变性"]
tags: [interview, generics]
sidebar_position: 20
related: [java/collections/hashmap-keys]
last_verified: "2027-01-01"
---

**同一个方法如何把 `List<Integer>` 的元素追加到 `List<Number>`？** 用类型参数 `T` 关联两个实参。源列表提供 `T`，目标列表接收 `T`。PECS 即 **Producer Extends, Consumer Super**。

<!-- include: signature -->

## 通配符允许哪些操作？ {#bounds}

在 Java 21 中，引用的类型决定了可以通过它执行哪些操作。通配符（wildcard）可以指定元素类型的上限或下限。

<!-- copy-column -->
| 参数 | 编译器提供的保证 |
| --- | --- |
| `List<? extends Number>` | 可以读取 `Number`。添加 `2` 无法通过编译，因为实际列表可能是 `List<Double>`。 |
| `List<? super Integer>` | 可以添加 `Integer`。读取时只保证得到 `Object`，因为 `List<Number>` 可能已经包含 `1.5`。 |
| `List<Integer>` | 列表支持修改时，可以读取和添加整数。 |

`extends` 不保证底层列表的内容固定不变。调用 `clear()` 仍能通过编译。即使类型允许 `add`，由 `List.of` 创建的目标列表也会在运行时抛出 `UnsupportedOperationException`。

## 为什么 List 的类型参数具有不变性？ {#invariance}

假如能把 `List<Integer>` 赋给 `List<Number>`，调用方就能通过第二个引用插入 `Double`。原来的调用方却会把它当作 `Integer` 读取。[JLS §4.10](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.10) 禁止这种赋值。根据[通配符使用指南](https://docs.oracle.com/javase/tutorial/java/generics/wildcardGuidelines.html)设计参数，就可以只开放所需的操作。

## 对调源列表和目标列表会怎样？ {#example}

用 JDK 21 运行 `java PecsDemo.java`。源列表是 `[2, 3]`，可修改的目标列表初始为 `[1.5]`。示例显式指定类型实参，便于看出要传递的是整数。结果为 `[1.5, 2, 3]`。

<!-- include: example -->

对调参数，改成 `PecsDemo.<Integer>append(dst, src)`，就无法通过编译，因为新的源列表可能提供 `Double`。这个方法假设两个列表互相独立，目标列表支持 `add`。传入同一个可修改的列表作为两个实参，可能会在迭代过程中修改它。

## 重载方法可以只靠类型实参区分吗？ {#erasure}

在同一个类中，`print(List<Integer>)` 和 `print(List<String>)` 会冲突。根据 [JLS §4.6](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.6)，两个方法的签名经过类型擦除（type erasure）后都是 `print(List)`。操作不同时可以分别命名。如果只需要把每个元素当作 `Object` 处理，一个 `print(List<?>)` 就够了。
