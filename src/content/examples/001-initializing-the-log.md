---
logId: 1
slug: initializing-the-log
title: "Initializing the log"
description: "A local draft for finding the shape of a technical journal."
publishedAt: 2026-10-29
revision: 1
tags: [notes, systems]
thesis: "A useful technical note makes its assumptions visible and its reasoning reproducible."
draft: true
---

This is a **draft example**, included to preview the site locally. It is not a published entry or a statement of the author's opinions. Replace it with your own writing, or keep it as a formatting reference.

## A place to think in public

The format is deliberately simple: a question, a few observations, and enough detail for someone else to follow the reasoning. An entry can be a small discovery, an experiment, or a careful record of uncertainty.

The log keeps a permanent identity even as the text changes. This example is `LOG_001`. Its title and revision can evolve; its identifier and permalink should stay put.

> Good notes distinguish what was observed, what was inferred, and what is still unknown.

## Working with the medium

Markdown handles most of the work. Use second- and third-level headings to give longer entries a table of contents. Ordinary links, lists, tables, figures, and footnotes remain readable without JavaScript.[^plain]

### A small calculation

For a process with serial fraction $s$ and $p$ workers, an idealized speedup is:

$$
S(p) = \frac{1}{s + \frac{1-s}{p}} \tag{1}
$$

The equation is a model, not a measurement. State the assumptions before using it to explain a real system.

### A reproducible fragment

```python
def ideal_speedup(serial_fraction: float, workers: int) -> float:
    if workers < 1:
        raise ValueError("workers must be positive")
    return 1 / (serial_fraction + (1 - serial_fraction) / workers)

print(ideal_speedup(0.1, 8))
```

The code is highlighted when the site builds. The copy control is a small convenience; selecting the original text works too.

| Workers | Serial fraction | Idealized speedup |
| ---: | ---: | ---: |
| 1 | 0.10 | 1.00× |
| 2 | 0.10 | 1.82× |
| 4 | 0.10 | 3.08× |
| 8 | 0.10 | 4.71× |

### Make the structure visible

``` mermaid
flowchart LR
    Q[Question] --> M[Model]
    M --> E[Experiment]
    E --> N[Notes]
    N --> Q
```

The diagram's source remains available if JavaScript is disabled or rendering fails.

![A simple pipeline from observation through model to experiment, with a feedback arrow.](/images/research-loop.svg)

*Figure 1. A local SVG image used to demonstrate ordinary Markdown figures.*

## Before publishing

1. Replace this example with your own writing.
2. Check the date, summary, topics, and permanent slug.
3. Preview on a small screen as well as a large one.
4. Change `draft` to `false` only when the entry is ready.

The [technical showcase](/entries/technical-demo/) demonstrates richer MDX figures and static charts. Draft-to-draft links are for local previews; remove or update them before publication.

## References

- [Astro's Markdown guide][markdown]
- [KaTeX supported functions](https://katex.org/docs/supported.html)

[^plain]: The page is static HTML. Diagram rendering, copy buttons, and reading progress are progressive enhancements.

[markdown]: https://docs.astro.build/en/guides/markdown-content/
