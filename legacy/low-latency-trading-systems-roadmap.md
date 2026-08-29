# Low-Latency Trading Systems Roadmap

## Purpose
This roadmap is for the exact target you clarified:

**Become the kind of engineer who designs and builds the ultra-low-level `C++` systems used in `HFT` and quant infrastructure.**

That means the core is still:
- modern `C++`,
- cache and CPU behavior,
- multithreading and tail latency,
- operating systems and virtualization,
- networking,
- measurement and reliability,

but the **projects and later branches are explicitly oriented toward trading systems** rather than generic infrastructure.

## Are HFT and Quant the Same Here?
Not exactly, but for the systems work you care about, the roadmap is mostly the same for a long time.

The split is:
- `HFT systems engineers` focus more on market data, order entry, exchange connectivity, risk controls, and extremely latency-sensitive execution paths.
- `Quant infrastructure engineers` focus more on historical data plants, replay, simulation, execution analytics, research platforms, and production systems that serve strategies.

For **ultra-low-level systems engineers in finance**, these roles share the same trunk:
- strong `C++`,
- hardware awareness,
- Linux and networking fluency,
- measurement discipline,
- market microstructure and exchange protocol literacy.

So your guess is mostly right:

**The roadmap is largely the same. The projects should absolutely be oriented toward trading systems.**

## Formal Tree Structure
The visual version is in `low-latency-trading-systems-flowchart.svg`.

```text
Goal: Become a low-latency trading systems engineer
|
+-- Build the core systems trunk
|   |
|   +-- C++ as a systems language
|   +-- CPU, cache, memory, and NUMA behavior
|   +-- Concurrency, atomics, queues, and tail latency
|   +-- Linux, scheduler, virtual memory, and virtualization
|   +-- TCP/UDP/multicast, sockets, epoll, io_uring, NIC behavior
|   +-- Measurement, profiling, fault handling, and reliability
|   +-- Market microstructure and exchange protocol literacy
|
+-- Apply the trunk to trading systems
    |
    +-- Market-data systems
    |   |
    |   +-- UDP multicast feed handlers
    |   +-- Gap detection, replay, normalization
    |   +-- Order book reconstruction and capture pipelines
    |
    +-- Order-entry and execution systems
    |   |
    |   +-- Session state, gateways, binary and FIX-like protocols
    |   +-- Risk checks, kill switches, reject handling
    |   +-- Latency budgets and deterministic hot paths
    |
    +-- Quant infrastructure systems
        |
        +-- Historical data plants and storage
        +-- Replay and simulation engines
        +-- Research-serving data systems
        +-- Execution analytics and production observability
```

## Core Trunk
### 1. `C++` for Predictable Systems
Focus on:
- lifetime and ownership,
- value and move semantics,
- allocation strategy,
- layout-aware data structures,
- templates and zero-cost abstractions,
- `std::pmr`,
- cost-aware API design,
- compiler behavior and benchmarking.

What good looks like:
- You can read a hot path and predict allocations, copies, branch hazards, and likely cache behavior.

### 2. CPU, Cache, and Memory
Focus on:
- cache hierarchy,
- cache lines and false sharing,
- coherence effects,
- branch prediction,
- prefetching,
- `TLB` behavior,
- page tables,
- huge pages,
- `NUMA`,
- time measurement and hardware clocks.

What good looks like:
- You can explain why an optimization improved average latency but made `p99.9` worse.

### 3. Concurrency and Tail Latency
Focus on:
- the `C++` memory model,
- atomics and orderings,
- fences,
- queue design,
- backpressure,
- thread affinity,
- workload placement,
- bounded pipelines,
- lock-free tradeoffs.

What good looks like:
- You know when a mutex is fine, when it is not, and when lock-free complexity is actually justified.

### 4. Linux, Kernel Behavior, and Virtualization
Focus on:
- scheduler behavior,
- syscalls,
- `futex`,
- `mmap`,
- page faults,
- page cache,
- `cgroups`,
- namespaces,
- containers,
- `KVM`,
- `virtio`,
- `SR-IOV`,
- `IOMMU` basics.

What good looks like:
- You can reason about how the kernel or VM layer is affecting jitter, throughput, and tail latency.

### 5. Networking and I/O Path
Focus on:
- `TCP`,
- `UDP`,
- multicast,
- retransmission and loss,
- sequence gaps and replay,
- socket tuning,
- `epoll`,
- `io_uring`,
- NIC queues,
- RSS and offloads,
- packet capture and diagnosis.

What good looks like:
- You can trace a message from NIC to userspace and explain where time or loss occurs.

### 6. Measurement, Profiling, and Reliability
Focus on:
- `perf`,
- flame graphs,
- tracing,
- `bpftrace` or eBPF-based tooling,
- histogram-based latency measurement,
- queueing intuition,
- recovery paths,
- fault injection,
- operational controls.

What good looks like:
- You can defend a design in terms of speed, correctness, and recoverability.

### 7. Market Structure and Protocol Literacy
Focus on:
- limit order books,
- market data vs order entry,
- sequence numbers,
- fills, cancels, rejects,
- exchange sessions,
- snapshot and replay mechanics,
- binary market-data formats,
- `FIX`,
- binary order protocols such as `OUCH`-style models,
- `SBE`-style message thinking.

What good looks like:
- You understand what the system is actually processing, not just how fast it processes bytes.

## Best Study Sequence
### Phase 0: Linux and Measurement Baseline
Target:
- 1 to 2 weeks

Learn:
- `g++` or `clang++`
- `CMake`
- `gdb` or `lldb`
- `perf`
- `strace`
- `ss`
- `tcpdump`
- Wireshark
- `ethtool`

Exit condition:
- You can build, debug, profile, inspect sockets, and capture traffic without friction.

### Phase 1: `C++` Systems Foundations
Target:
- 4 to 8 weeks

Projects:
- arena allocator
- compact binary parser
- benchmark comparing contiguous layout vs pointer-heavy layout

Exit condition:
- You can reason about cost from source code and layout.

### Phase 2: Hardware and Concurrency
Target:
- 4 to 8 weeks

Projects:
- false-sharing benchmark
- `SPSC` ring buffer
- affinity-aware latency benchmark
- huge-page or `NUMA` experiment

Exit condition:
- You can measure and explain contention and memory effects.

### Phase 3: Linux, Virtualization, and I/O
Target:
- 4 to 8 weeks

Projects:
- `mmap`-backed writer
- VM vs container vs bare-metal jitter comparison
- socket and scheduler tuning lab

Exit condition:
- You can explain what the OS and platform layers are doing to your application.

### Phase 4: Trading Protocols and Market Data
Target:
- 4 to 8 weeks

Projects:
- binary market-data parser
- order book reconstruction engine
- `UDP` multicast feed listener with gap detection
- packet capture walkthrough of a trading-style message flow

Exit condition:
- You can parse, replay, and validate trading events correctly.

### Phase 5: Low-Latency Trading Systems
Target:
- 8 to 12 weeks

Projects:
- normalized feed handler
- order-entry gateway
- pre-trade risk-check engine
- latency harness for end-to-end path measurement

Exit condition:
- You can explain a realistic low-latency trading path from market data intake to order submission.

### Phase 6: Quant Infrastructure Systems
Target:
- ongoing

Projects:
- historical capture and archival pipeline
- replay simulator
- execution analytics service
- research-serving time-series store or feature-serving system

Exit condition:
- You can build the surrounding systems that strategies and execution engines depend on.

## How the Path Fits Together
The path makes sense because each phase explains the next class of failures you will hit:

1. **Phase 0 removes tool friction**
If building, debugging, profiling, and packet inspection are awkward, you will avoid the habits this field actually rewards.

2. **Phase 1 gives you a local cost model**
You learn to see allocations, copies, layout, and branch behavior in source code rather than treating performance as magic.

3. **Phase 2 makes that model survive contention**
Now you learn why code that looked good in isolation falls apart under queueing, false sharing, affinity mistakes, and tail-latency pressure.

4. **Phase 3 exposes the platform path**
You can finally explain what the kernel, scheduler, sockets, memory mapping, and virtualization layers are doing to the hot path.

5. **Phase 4 connects bytes to market meaning**
Packets become books, sequences, sessions, gaps, fills, rejects, and replay semantics instead of generic network traffic.

6. **Phase 5 closes the trading loop**
Feed handling, order entry, risk checks, timestamping, and failure handling start to fit together as one execution plant.

7. **Phase 6 builds the surrounding plant**
Replay, archival, analytics, simulation, and research-serving systems become the infrastructure around the fast path rather than a separate world.

### Parallel side threads to start early
- Read exchange market-data and order-entry specifications lightly from the beginning, not only when you reach the trading phases.
- Start thinking about timestamp quality and clock meaning as soon as you begin serious measurement work.
- Leave kernel bypass, `AF_XDP`, `DPDK`, or FPGA-heavy topics until after you can explain the kernel path clearly.

## Practice Map: Real Problems Tagged to the Roadmap
This is not literally every possible system in finance, but it covers the main classes of low-latency problems you will keep seeing and maps them to the roadmap.

1. **Zero-allocation wire decode**
Real problem: feed handlers and gateways cannot afford unpredictable parse cost or heap churn on every message.
Small practice slice: parse mock `ITCH`-style or `OUCH`-style binary messages into preallocated structs and benchmark allocations, copies, and branch-heavy variants.
Later integrated project: binary market-data parser or order-entry protocol adapter.
Roadmap tags: `C++`, `Market structure/protocols`, `Measurement/reliability`

2. **Cache-friendly event containers**
Real problem: hot-path state often becomes unstable because layout and pointer chasing destroy locality.
Small practice slice: compare flat contiguous event storage against pointer-heavy structures while measuring throughput and `p99` behavior.
Later integrated project: normalized event container for feed handling, books, or gateway state.
Roadmap tags: `C++`, `CPU/cache/memory`, `Measurement/reliability`

3. **Bounded cross-thread handoff**
Real problem: a fast stage is useless if handoff between threads creates jitter, contention, or unbounded queue growth.
Small practice slice: implement a pinned `SPSC` queue and measure bursty producer and consumer loads with explicit overload rules.
Later integrated project: feed-processing or gateway pipeline between ingress, decode, and downstream stages.
Roadmap tags: `Concurrency`, `CPU/cache/memory`, `Measurement/reliability`

4. **Scheduler and socket jitter triage**
Real problem: real latency regressions often come from socket settings, scheduler movement, offloads, or platform configuration rather than code changes.
Small practice slice: run the same message path under different socket buffers, affinity settings, offloads, and VM or container placement while tracking `p50` through `p99.9`.
Later integrated project: latency and jitter lab used to validate deployment and tuning choices.
Roadmap tags: `Linux/virtualization`, `Networking/I/O`, `Measurement/reliability`

5. **Multicast gap detection and replay hook**
Real problem: market-data feeds lose packets, arrive out of order, or require replay logic to restore continuity.
Small practice slice: build a `UDP` listener that tracks sequence numbers, detects gaps, and calls a simulated replay or recovery hook.
Later integrated project: production-style multicast feed handler with gap detection and recovery path.
Roadmap tags: `Networking/I/O`, `Market structure/protocols`, `Recovery/session semantics`

6. **Order-book reconstruction correctness**
Real problem: trading systems need book state that remains correct across snapshots, increments, and replay instead of only parsing bytes successfully.
Small practice slice: reconstruct a small order book from snapshot plus incremental events and add deterministic replay validation checks.
Later integrated project: order-book engine for market-data systems, analytics, or simulation.
Roadmap tags: `Market structure/protocols`, `C++`, `Measurement/reliability`

7. **Feed normalization pipeline**
Real problem: real systems often need one internal event model even when exchanges expose different binary layouts and semantics.
Small practice slice: normalize two mock feed formats into one internal event schema without per-message allocation and with explicit loss or gap metadata.
Later integrated project: exchange-agnostic normalized feed plant or internal event bus.
Roadmap tags: `C++`, `Concurrency`, `Market structure/protocols`, `Quant infra/data systems`

8. **Ingress timestamp integrity**
Real problem: latency analysis falls apart if timestamps are captured in inconsistent places or drift across hosts and stages.
Small practice slice: record timestamps at ingress, queue entry, handler start, and downstream publish points, then explain what each clock actually means.
Later integrated project: end-to-end latency harness with defensible event-time and processing-time measurements.
Roadmap tags: `Time sync/timestamping`, `Linux/virtualization`, `Measurement/reliability`

9. **Order gateway session state machine**
Real problem: order-entry systems are really state machines for sessions, acks, rejects, fills, disconnects, and sequence expectations.
Small practice slice: simulate an exchange session with login, order send, ack, reject, fill, disconnect, and reset paths.
Later integrated project: order-entry gateway with realistic session handling and operational controls.
Roadmap tags: `Market structure/protocols`, `Networking/I/O`, `Recovery/session semantics`, `C++`

10. **Pre-trade risk hot path**
Real problem: risk checks must stay bounded and predictable instead of becoming a correctness tax that wrecks the fast path.
Small practice slice: implement notional, rate, and duplicate-order checks over preallocated state and benchmark steady and bursty conditions.
Later integrated project: inline pre-trade risk engine beside a gateway or order router.
Roadmap tags: `C++`, `CPU/cache/memory`, `Concurrency`, `Measurement/reliability`

11. **Kill switch and control plane**
Real problem: production trading systems need clear, fast, and auditable ways to stop sending risk while preserving state awareness.
Small practice slice: add an administrative control path that blocks new orders, exposes state, and drains in-flight activity deterministically.
Later integrated project: operational control plane for gateway plus risk services.
Roadmap tags: `Recovery/session semantics`, `Market structure/protocols`, `Concurrency`, `Measurement/reliability`

12. **Warm restart and reconciliation**
Real problem: restarting a process without a coherent recovery model can leave books, sessions, and downstream state inconsistent.
Small practice slice: persist compact session or book state, kill the process, restore it, and reconcile replayed events against the recovered state.
Later integrated project: restart-safe feed handler, gateway, or control service.
Roadmap tags: `Recovery/session semantics`, `Linux/virtualization`, `Market structure/protocols`

13. **Historical capture and replayable storage**
Real problem: strategies, simulation, and post-trade analysis need market data stored in a format that is efficient and replay-safe rather than only archived.
Small practice slice: build an append-only normalized writer plus a tiny index that can read back ranges deterministically.
Later integrated project: historical data plant for capture, storage, and replay.
Roadmap tags: `Quant infra/data systems`, `Linux/virtualization`, `C++`, `Market structure/protocols`

14. **Deterministic replay engine**
Real problem: replay and simulation are core infrastructure for debugging, research, and validating behavior under historical conditions.
Small practice slice: replay captured events at original speed, faster-than-real-time, and step mode while preserving event order and explicit timestamps.
Later integrated project: replay or simulation engine for market-data and execution stacks.
Roadmap tags: `Quant infra/data systems`, `Time sync/timestamping`, `Measurement/reliability`, `Market structure/protocols`

15. **Execution analytics timeline**
Real problem: teams need to explain slippage, reaction time, and path latency across market events, decisions, orders, and fills.
Small practice slice: join market events, order timestamps, acknowledgements, and fills into a per-order timeline with simple latency buckets.
Later integrated project: execution analytics or research-serving backend.
Roadmap tags: `Quant infra/data systems`, `Time sync/timestamping`, `Measurement/reliability`, `Market structure/protocols`

16. **Kernel-bypass comparison lab**
Real problem: some systems do need lower-overhead paths, but it is easy to reach for bypass before understanding what the kernel path is already doing.
Small practice slice: compare a kernel socket path against one advanced path in a controlled lab and explain where the improvement appears and what complexity it adds.
Later integrated project: optional `AF_XDP`, `DPDK`, or similar frontier experiment informed by evidence instead of hype.
Roadmap tags: `Advanced networking`, `Networking/I/O`, `Linux/virtualization`, `Measurement/reliability`

## Trading-Oriented Portfolio Projects
If you want your projects to map directly to what strong HFT and quant-infra engineers actually build, build these:

1. **Market-data packet lab**
Capture traffic, decode headers, annotate sequence behavior, and explain where latency or drops appear.

2. **`UDP` multicast feed handler**
Receive packets, track sequence numbers, detect gaps, support replay hooks, and normalize messages into an internal format.

3. **Order book reconstruction engine**
Rebuild book state from incremental market data and snapshots; validate correctness under replay.

4. **Order-entry gateway**
Maintain session state, send orders, process acks, rejects, and fills, and expose clear safety controls.

5. **Pre-trade risk engine**
Implement simple position, notional, rate, or duplicate-order checks with bounded latency.

6. **Latency and jitter lab**
Measure the effect of CPU pinning, buffer sizes, queue depth, batching, offloads, and virtualization on `p50`, `p99`, and `p99.9`.

7. **Historical data capture and replay system**
Persist normalized market data efficiently, then replay it into a simulator or downstream component.

8. **Execution analytics or research-serving backend**
Build the system that makes fills, slippage, timestamps, or replay data available for quant workflows.

## Reading Stack
### Core Systems
- Anthony Williams, `C++ Concurrency in Action`
- Michael Kerrisk, `The Linux Programming Interface`
- Brendan Gregg, `Systems Performance`
- W. Richard Stevens, `TCP/IP Illustrated, Volume 1`
- W. Richard Stevens, `UNIX Network Programming, Volume 1`
- Bryant and O'Hallaron, `Computer Systems: A Programmer's Perspective`

### Performance and Hardware
- `What Every Programmer Should Know About Memory`
- Intel optimization manuals
- Agner Fog optimization guides

### Trading Domain
- Larry Harris, `Trading and Exchanges`
- exchange market-data and order-entry specifications
- `FIX` documentation
- binary exchange protocol docs such as `ITCH`-style and `OUCH`-style protocols

## Design Principles
1. Keep the hot path small, explicit, and measurable.
2. Prefer bounded behavior over theoretical peak throughput.
3. Measure tail latency, not just averages.
4. Treat recovery, replay, and kill-switch logic as first-class engineering.
5. Learn the kernel path before reaching for kernel bypass.
6. Do not confuse complexity with performance.
7. Understand the market event as deeply as the machine event.

## What Success Looks Like
You are getting close to the target when you can:
- design a feed handler and explain its recovery behavior,
- design an order gateway and explain its failure modes,
- reconstruct an order book from raw events,
- measure and improve `p99.9` latency without fooling yourself,
- explain when a latency issue is CPU, cache, scheduler, network, or queue related,
- and support both the fast path and the downstream replay, analytics, and research systems.

## Final Guidance
The right mental model is not:

"Should I become HFT or quant?"

It is:

"How do I become the kind of low-level systems engineer who can build the market-data, execution, and quant-infrastructure systems those teams rely on?"

That is the stronger target, and it is exactly the one your roadmap and projects should optimize for.
