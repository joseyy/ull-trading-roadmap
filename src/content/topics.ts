import type { Topic } from './types';

/* ---------------------------------------------------------------------------
   Topics.

   Citations reference chapters and sections rather than page numbers, because
   page numbers depend on which edition/scan you end up holding. Add `page` to
   any citation once you have the PDF and the reader will jump straight there —
   see `Work.pageOffset` in library.ts for the printed-vs-PDF page mapping.
--------------------------------------------------------------------------- */

export const topics: Topic[] = [
  /* ======================================================================== */
  /* Root                                                                     */
  /* ======================================================================== */
  {
    id: 'goal',
    title: 'Build ultra-low-latency trading systems',
    tagline:
      'Become the engineer who designs the C++ systems HFT and quant teams run their money through.',
    track: 'trunk',
    phase: 'p0',
    subtopics: [
      { id: 'goal-trunk', label: 'One shared systems trunk', note: 'HFT and quant infra diverge late, not early.' },
      { id: 'goal-apply', label: 'Every topic tied to a real failure', note: 'Learn the mechanism by reproducing the symptom.' },
      { id: 'goal-measure', label: 'Measurement as the through-line', note: 'If you cannot measure it honestly, you have not learned it.' },
      { id: 'goal-bounded', label: 'Bounded beats fast', note: 'Predictability is the product; throughput is a side effect.' },
    ],
    whatGoodLooksLike: [
      'You can design a feed handler and defend its recovery behaviour under packet loss, not just its throughput.',
      'You can design an order gateway and enumerate its failure modes before writing code.',
      'You can say where a latency regression lives — CPU, cache, scheduler, NIC, queue, or clock — and prove it.',
      'You can build the replay, capture and analytics plant that surrounds the fast path, not only the fast path.',
    ],
    misconceptions: [
      'The question is not "HFT or quant?". Both roles sit on the same trunk for years; only the last mile differs.',
      'Low latency is not a synonym for high throughput. Optimisations that raise mean throughput routinely wreck p99.9.',
    ],
  },

  /* ======================================================================== */
  /* Trunk                                                                    */
  /* ======================================================================== */
  {
    id: 'cpp',
    title: 'C++ for predictable systems',
    tagline: 'Read a hot path and predict its allocations, copies, branches and cache traffic from the source.',
    track: 'trunk',
    phase: 'p1',
    parent: 'goal',
    subtopics: [
      {
        id: 'cpp-lifetime',
        label: 'Lifetime, ownership and value semantics',
        note: 'Move semantics, copy elision, and where a temporary actually dies. Smart pointers belong off the hot path: a shared_ptr copy is an atomic refcount increment on a separately-allocated control block, which is two cache misses and a lock-prefixed instruction you did not ask for.',
      },
      {
        id: 'cpp-alloc',
        label: 'Allocation strategy',
        note: 'Arenas, pools, freelists, std::pmr. The hot path allocates nothing. Placement new (C++20 construct_at) is the primitive an arena is built from — you own the storage, and construct into it. reserve() before the loop, because a growing vector is exactly the allocation you are trying to eliminate.',
      },
      {
        id: 'cpp-layout',
        label: 'Layout-aware data structures',
        note: 'SoA vs AoS, padding, hot/cold field splitting, intrusive containers. Know the invalidation rules: which operations invalidate iterators, pointers and references for each container. Intrusive designs make held pointers more attractive and more dangerous at once.',
      },
      {
        id: 'cpp-dispatch',
        label: 'Dispatch cost',
        note: 'Virtual calls vs CRTP vs std::variant vs a plain switch on a tag byte. `final` on a class or override lets the compiler devirtualise when it can prove the dynamic type.',
      },
      {
        id: 'cpp-exceptions',
        label: 'Exceptions and the determinism argument',
        note: 'Zero-cost until thrown — but a throw on the hot path is an unbounded event. noexcept is not decoration: std::vector will copy rather than move on reallocation unless your move constructor is noexcept. The alternatives are return codes, error enums and std::expected (C++23).',
      },
      {
        id: 'cpp-constexpr',
        label: 'Compile-time work',
        note: 'constexpr tables, template dispatch, precomputing what the hot path would otherwise derive. const / constinit / constexpr / consteval each promise something different, and a constexpr function only runs at compile time when the context demands a constant. Watch instantiation count — template bloat is an instruction-cache cost, and i-cache is a separate budget from d-cache.',
      },
      { id: 'cpp-falsesharing', label: 'std::hardware_destructive_interference_size', note: 'Padding shared state apart, in the standard rather than by hand-rolled 64.' },
      {
        id: 'cpp-aliasing',
        label: 'Aliasing, type punning and restrict',
        note: 'Why the compiler reloads a value you know did not change — and the other half: reinterpret_cast’ing a received byte buffer to a packed struct is the obvious way to decode a wire message and is undefined behaviour. std::memcpy has always been the correct answer; std::bit_cast (C++20) is the constexpr-friendly one. Both compile to nothing.',
      },
      {
        id: 'cpp-slowpath',
        label: 'Slow-path removal and short-circuiting',
        note: 'Get everything that is not the common case out of the common case. Hoist the rare branch into a separate cold function so it stops occupying i-cache and the branch predictor, order conditions so the cheap test settles it, and let [[unlikely]] and __attribute__((noinline, cold)) say what you mean. Bilokon & Gunduz measure this; it is not folklore.',
      },
      {
        id: 'cpp-simd',
        label: 'SIMD and vectorisation',
        note: 'One instruction over several values. Auto-vectorisation when the compiler can prove independence — which aliasing usually prevents — then std::experimental::simd, intrinsics, or a library. Relevant here for bulk decode, checksums and scanning, not for a single message. Check the generated assembly rather than assuming it vectorised.',
      },
      { id: 'cpp-compiler', label: 'Compiler behaviour', note: '-march=native, LTO, PGO, BOLT, [[likely]], and reading the generated assembly.' },
      { id: 'cpp-bench', label: 'Microbenchmark discipline', note: 'Dead-code elimination, warm-up, DoNotOptimize, and why your benchmark lied.' },
    ],
    whatGoodLooksLike: [
      'Given a function, you can name every place it might allocate, copy, or take an unpredictable branch.',
      'You can justify a data structure choice in terms of cache lines touched per operation, not asymptotic complexity.',
      'You reach for the disassembly when a benchmark surprises you, and it usually explains the result.',
    ],
    misconceptions: [
      'Big-O is nearly irrelevant at these sizes. An O(n) scan over a contiguous array routinely beats an O(log n) pointer chase for n in the hundreds.',
      '"Zero-cost abstraction" means zero cost *relative to writing it by hand*, not zero cost absolutely.',
      'std::pmr is not automatically fast. It moves the allocation decision to where you can control it, which is only a win if you then control it.',
    ],
    citations: [
      {
        workId: 'bilokon-cpp-patterns',
        page: 10,
        label: 'Bilokon & Gunduz §3.1 — compile-time techniques (constexpr, templates)',
        note: 'Benchmarked, with constexpr among the largest measured wins.',
      },
      {
        workId: 'bilokon-cpp-patterns',
        page: 15,
        label: 'Bilokon & Gunduz §3.2 — optimisation techniques (inlining, branch reduction, loop unrolling)',
      },
      { workId: 'agner-optimizing-cpp', label: 'Agner Fog — Optimizing software in C++' },
      { workId: 'fowler-cpu-caches', label: 'Optimized C++ — measurement-driven optimisation' },
      { workId: 'csapp', label: 'CS:APP ch. 5 — optimising program performance' },
    ],
    links: [
      { label: 'Compiler Explorer', url: 'https://godbolt.org/', kind: 'tool', note: 'Non-negotiable. Keep it open while you learn this topic.' },
      { label: 'quick-bench', url: 'https://quick-bench.com/', kind: 'tool' },
      {
        label: 'cppreference',
        url: 'https://en.cppreference.com/',
        kind: 'tool',
        note: 'The reference you keep open, not one you read. Authoritative on what the standard actually guarantees, which matters most for the parts here that are undefined behaviour done the obvious way.',
      },
      {
        label: 'Cpp Stories — const, constexpr, consteval, constinit',
        url: 'https://www.cppstories.com/2022/const-options-cpp20/',
        kind: 'article',
        note: 'Untangles the four of them, including which one forces compile-time evaluation and which merely permits it.',
      },
      { label: 'CppCon — When a Microsecond Is an Eternity (Carl Cook)', url: 'https://www.youtube.com/watch?v=NH1Tta7purM', kind: 'talk', note: 'The single best talk on what HFT C++ actually looks like.' },
    ],
  },

  {
    id: 'hardware',
    title: 'CPU, cache, memory and NUMA',
    tagline: 'Explain why an optimisation improved the average and made p99.9 worse.',
    track: 'trunk',
    phase: 'p2',
    parent: 'goal',
    subtopics: [
      { id: 'hw-hierarchy', label: 'Cache hierarchy and line behaviour', note: 'L1/L2/LLC sizes, 64-byte lines, associativity, replacement.' },
      {
        id: 'hw-cacheorg',
        label: 'Cache organisation — sets, ways and tags',
        note: 'How an address becomes a location: tag / index / offset, direct-mapped vs N-way set associative vs fully associative, and why L1 is split into separate instruction and data caches. Virtually-indexed physically-tagged is the trick that lets an L1 lookup start before the TLB has finished translating — which is where this subtopic meets hw-tlb.',
      },
      {
        id: 'hw-cachepolicy',
        label: 'Write policy, inclusivity and the kinds of miss',
        note: 'Write-through vs write-back, write-allocate, and whether your levels are inclusive or exclusive — inclusivity decides whether an eviction in the LLC also kills your L1 line. Classify misses before fixing them: compulsory (first touch — prefetch or warm), capacity (working set too big — shrink it), conflict (bad stride into the same set — pad or re-lay-out). The counter says "miss"; the remedy depends on which kind.',
      },
      {
        id: 'hw-coherence',
        label: 'Coherence and false sharing',
        note: 'MESI states, cache-line ping-pong, and the cost of a shared counter. AMD and others extend this to MOESI — the Owned state lets a dirty line be shared without writing back to memory first, which changes what a read from another core actually costs.',
      },
      {
        id: 'hw-pipeline',
        label: 'Pipelining, hazards and out-of-order execution',
        note: 'Fetch / decode / execute / write-back, and what a stall costs. The three hazards — data, structural, control — with control hazards being branch misprediction seen from the machine\'s side. Then the modern parts: super-scalar issue, register renaming, reservation stations, speculative execution, and a front-end that can starve a back-end. This is the mechanism under hw-branch and hw-storebuffer; both of those are consequences of it.',
      },
      { id: 'hw-branch', label: 'Branch prediction', note: 'Misprediction cost, branchless alternatives, and when branchless is slower.' },
      { id: 'hw-prefetch', label: 'Prefetching', note: 'Hardware stride detection, why pointer chasing defeats it, __builtin_prefetch.' },
      { id: 'hw-tlb', label: 'TLB, page tables and huge pages', note: 'Walk cost, TLB reach, explicit hugetlbfs pages — and THP disabled.' },
      { id: 'hw-numa', label: 'NUMA', note: 'Local vs remote latency, first-touch policy, numactl, and pinning memory with the thread that uses it.' },
      { id: 'hw-storebuffer', label: 'Store buffers and memory ordering in hardware', note: 'Why x86-TSO still needs fences, and what a fence actually drains.' },
      { id: 'hw-tsc', label: 'The TSC as a measurement instrument', note: 'rdtsc / rdtscp, serialisation, invariant TSC, and converting cycles to nanoseconds.' },
      { id: 'hw-counters', label: 'Hardware performance counters', note: 'cache-misses, LLC-load-misses, branch-misses, stalled-cycles — read via perf.' },
    ],
    whatGoodLooksLike: [
      'You can predict, before running it, whether a change will help or hurt tail latency, and say why.',
      'You can look at a perf counter profile and point at the specific structure causing the misses.',
      'You know your machine: cache sizes, line size, socket count, NUMA topology, and whether SMT is on.',
    ],
    misconceptions: [
      'Transparent huge pages and explicit huge pages are not the same decision. Trading hosts usually run `transparent_hugepage=never` — khugepaged compaction causes multi-millisecond stalls — while still allocating explicit hugetlbfs pages for their own memory.',
      'Padding to 64 bytes is a guess. Some architectures and some Intel prefetchers work in 128-byte pairs; use std::hardware_destructive_interference_size and verify with a false-sharing benchmark.',
      'A cache miss is not a fixed cost. It depends on whether the line is in another core\'s cache, another socket\'s cache, or memory — and those differ by an order of magnitude.',
    ],
    citations: [
      {
        workId: 'bilokon-cpp-patterns',
        page: 10,
        label: 'Bilokon & Gunduz §3.1 — cache warming',
        note: 'Their largest measured latency win: keep the hot path resident by exercising it on idle.',
      },
      {
        workId: 'bilokon-cpp-patterns',
        page: 19,
        label: 'Bilokon & Gunduz §3.3 — data handling and layout',
      },
      { workId: 'drepper-memory', label: 'Drepper — What Every Programmer Should Know About Memory' },
      {
        workId: 'ostep',
        page: 183,
        label: 'OSTEP ch. 19 — paging: faster translations (TLBs)',
        note: 'The clearest explanation of TLB behaviour and reach anywhere.',
      },
      { workId: 'ostep', page: 169, label: 'OSTEP ch. 18 — paging: introduction' },
      { workId: 'ostep', page: 201, label: 'OSTEP ch. 20 — smaller page tables (multi-level paging)' },
      { workId: 'agner-microarch', label: 'Agner Fog — microarchitecture' },
      { workId: 'agner-instruction-tables', label: 'Agner Fog — instruction latency and throughput tables' },
      { workId: 'intel-optimization', label: 'Intel Optimization Reference Manual' },
      { workId: 'csapp', label: 'CS:APP ch. 6 — the memory hierarchy' },
      { workId: 'intel-sdm-vol3', label: 'Intel SDM Vol. 3 ch. 17 — TSC and invariant TSC' },
    ],
    links: [
      {
        label: 'Rigtorp — Using huge pages on Linux',
        url: 'https://rigtorp.se/hugepages/',
        kind: 'article',
        note: 'The practical how-to behind the THP-off / explicit-hugepages-on split.',
      },
      {
        label: 'Rigtorp — Latency implications of virtual memory',
        url: 'https://rigtorp.se/virtual-memory/',
        kind: 'article',
        note: 'Page faults and TLB misses as latency events rather than abstractions.',
      },
      {
        label: 'Rigtorp — Performance impact of split locks',
        url: 'https://rigtorp.se/split-locks/',
        kind: 'article',
        note: 'An atomic straddling two cache lines stalls the whole machine. Obscure until it happens to you.',
      },
      {
        label: 'BitLemon — Out-of-Order Execution (Tomasulo’s Algorithm)',
        url: 'https://www.youtube.com/watch?v=EzEKGlO9w4Y',
        kind: 'talk',
        note: 'The mechanism under store buffers and memory reordering: why the CPU is free to run your instructions in an order you did not write.',
      },
      { label: 'Latency numbers every programmer should know', url: 'https://colin-scott.github.io/personal_website/research/interactive_latency.html', kind: 'article' },
      { label: 'lmbench / MLC (Intel Memory Latency Checker)', url: 'https://www.intel.com/content/www/us/en/developer/articles/tool/intelr-memory-latency-checker.html', kind: 'tool' },
    ],
  },

  {
    id: 'concurrency',
    title: 'Concurrency and tail latency',
    tagline: 'Know when a mutex is fine, when it is not, and when lock-free complexity actually pays.',
    track: 'trunk',
    phase: 'p2',
    parent: 'goal',
    subtopics: [
      {
        id: 'cc-model',
        label: 'The C++ memory model',
        note: 'relaxed / acquire / release / seq_cst, and what each one actually forbids. The orderings are defined in terms of two relations — synchronizes-with and happens-before — and being able to name which pair of operations establishes one is what separates reasoning from guessing.',
      },
      {
        id: 'cc-atomics',
        label: 'Atomics and fences',
        note: 'CAS, fetch_add, ABA, and the cost of a lock-prefixed instruction. compare_exchange_weak may fail spuriously and belongs in a loop you were writing anyway; _strong does not and costs more on some architectures. is_lock_free() / is_always_lock_free tell you whether your atomic is actually an instruction or a hidden mutex.',
      },
      {
        id: 'cc-locks',
        label: 'Locks, and when one is the right answer',
        note: 'The baseline everything else is measured against. std::mutex, shared_mutex, lock_guard / unique_lock / scoped_lock, and locking granularity — the decision that usually matters more than the lock type. Deadlock and livelock, and the three standard preventions: a global lock order, std::lock / scoped_lock for multiple acquisition, and simply not holding two. Most real mutexes are hybrids that spin briefly before sleeping; build one and you understand both halves.',
      },
      {
        id: 'cc-signal',
        label: 'Signalling between threads',
        note: 'Condition variables and the parts people get wrong: spurious wakeups make the predicate loop mandatory, wait needs a unique_lock because it must unlock and relock, notify_one vs notify_all changes who thunders. Then the C++20 additions — latch (one-shot), barrier (reusable), counting_semaphore — which are usually the clearer choice for start-up and shut-down coordination.',
      },
      { id: 'cc-spsc', label: 'SPSC ring buffer', note: 'The workhorse. Cache-line-separated head and tail, cached indices, power-of-two masking.' },
      { id: 'cc-seqlock', label: 'Seqlock', note: 'The market-data primitive: writer never blocks, readers retry on an odd or changed sequence.' },
      { id: 'cc-shm', label: 'Shared-memory IPC rings', note: 'How a feed handler hands ticks to strategy processes without a syscall — mmap + the same ring discipline.' },
      { id: 'cc-backpressure', label: 'Backpressure and overload policy', note: 'Bounded queues force a decision: block, drop, or conflate. Choose explicitly.' },
      { id: 'cc-affinity', label: 'Thread affinity and placement', note: 'Pinning, keeping a pipeline on one NUMA node, and leaving the OS somewhere to run.' },
      { id: 'cc-spin', label: 'Spin vs sleep', note: '_mm_pause, exponential backoff, and why a busy-spin thread on an isolated core is normal here.' },
      { id: 'cc-lockfree', label: 'Lock-free tradeoffs', note: 'Progress guarantees, memory reclamation, and the fact that lock-free is not wait-free.' },
      {
        id: 'cc-testing',
        label: 'Testing concurrent code',
        note: 'A race that never fired is not a race you fixed. ThreadSanitizer on every concurrent test, stress runs long enough to hit the window, and tests that orchestrate threads into a specific interleaving rather than hoping for one. Every memory ordering you relaxed needs a test that would fail if you relaxed it wrongly — otherwise you have a guess with a comment.',
      },
      {
        id: 'cc-lifecycle',
        label: 'Thread lifecycle and cooperative interruption',
        note: 'Starting, joining and stopping. An exception that escapes a thread\'s entry point calls std::terminate — the whole process, not the thread. jthread and stop_token are the standard cooperative shutdown mechanism: you ask, the thread checks, it unwinds itself. This is what a kill switch and a warm restart both need underneath.',
      },
      {
        id: 'cc-offpath',
        label: 'Concurrency off the fast path',
        note: 'Not everything is a feed handler. Capture, replay, backtests and analytics are throughput problems where a thread pool over symbols or days is simply correct, and the control plane is a correctness problem where blocking is fine. std::async and its launch policies, futures and promises, and propagating an exception across a thread boundary instead of losing it. Know these so that "a pool is wrong here" is a judgement rather than a slogan.',
      },
    ],
    whatGoodLooksLike: [
      'You can implement and test an SPSC queue and a seqlock, and explain every memory ordering you chose.',
      'You can articulate your overload policy before the queue fills, rather than discovering it in production.',
      'You treat a lock-free structure as a liability to justify, not a trophy.',
    ],
    misconceptions: [
      'Lock-free does not mean fast. It means no thread is blocked by another\'s suspension. An uncontended mutex is often faster and always simpler.',
      'seq_cst is not the safe default to leave in place. It is the safe default to *start* with, then relax deliberately with a test that would catch the difference.',
      'A queue that never blocks has not removed backpressure — it has hidden it, usually as unbounded memory growth or silent loss.',
    ],
    citations: [
      {
        workId: 'bilokon-cpp-patterns',
        page: 31,
        label: 'Bilokon & Gunduz §5 — the Disruptor pattern in C++',
        note: 'A ring buffer with sequence barriers instead of a queue. Measured against conventional queuing.',
      },
      {
        workId: 'bilokon-cpp-patterns',
        page: 21,
        label: 'Bilokon & Gunduz §3.4 — concurrency and SIMD techniques',
      },
      {
        workId: 'williams-concurrency',
        page: 36,
        label: 'C++ Concurrency in Action ch. 3 — sharing data between threads',
        note: 'Mutexes, deadlock avoidance and locking granularity. The baseline the tagline above asks you to judge against.',
      },
      {
        workId: 'williams-concurrency',
        page: 72,
        label: 'C++ Concurrency in Action ch. 4 — synchronising concurrent operations',
        note: 'Condition variables, futures, latches and barriers.',
      },
      { workId: 'williams-concurrency', page: 124, label: 'C++ Concurrency in Action ch. 5 — the memory model and atomics' },
      { workId: 'williams-concurrency', page: 173, label: 'C++ Concurrency in Action ch. 6 — designing lock-based concurrent data structures' },
      { workId: 'williams-concurrency', page: 205, label: 'C++ Concurrency in Action ch. 7 — lock-free data structures' },
      { workId: 'williams-concurrency', page: 251, label: 'C++ Concurrency in Action ch. 8 — designing concurrent code' },
      {
        workId: 'williams-concurrency',
        page: 339,
        label: 'C++ Concurrency in Action ch. 11 — testing and debugging multithreaded applications',
        note: 'Locating concurrency bugs, designing for testability, and structuring a test that can actually fail.',
      },
      { workId: 'ostep', page: 263, label: 'OSTEP ch. 26 — concurrency: an introduction' },
      { workId: 'ostep', page: 291, label: 'OSTEP ch. 28 — locks, from the hardware primitives up' },
      { workId: 'ostep', page: 325, label: 'OSTEP ch. 30 — condition variables' },
      { workId: 'ostep', page: 341, label: 'OSTEP ch. 31 — semaphores' },
      { workId: 'ostep', page: 359, label: 'OSTEP ch. 32 — common concurrency problems' },
      { workId: 'mckenney-memory-barriers', label: 'McKenney — Memory Barriers: a Hardware View' },
      { workId: 'mckenney-perfbook', label: 'perfbook ch. 9 — deferred processing and reclamation' },
      { workId: 'lamport-seqlock', label: 'Lamport — Concurrent Reading and Writing' },
    ],
    links: [
      {
        label: 'Rigtorp — Optimizing a ring buffer for throughput',
        url: 'https://rigtorp.se/ringbuffer/',
        kind: 'article',
        note: 'Takes an SPSC queue from naive to fast, measuring each step. The false-sharing fix is the headline.',
      },
      {
        label: 'Rigtorp — Correctly implementing a spinlock in C++',
        url: 'https://rigtorp.se/spinlock/',
        kind: 'article',
        note: 'Why the obvious spinlock is wrong, and where _mm_pause belongs.',
      },
      {
        label: 'Rigtorp — Aligned AVX loads and stores are atomic',
        url: 'https://rigtorp.se/isatomic/',
        kind: 'article',
        note: 'Relevant when a seqlock payload is wider than a machine word.',
      },
      { label: 'rigtorp/SPSCQueue', url: 'https://github.com/rigtorp/SPSCQueue', kind: 'code', note: 'Reference C++ implementation to benchmark yours against.' },
      { label: 'rigtorp/Seqlock', url: 'https://github.com/rigtorp/Seqlock', kind: 'code' },
      { label: 'rigtorp/MPMCQueue', url: 'https://github.com/rigtorp/MPMCQueue', kind: 'code' },
      { label: 'rigtorp/awesome-lockfree', url: 'https://github.com/rigtorp/awesome-lockfree', kind: 'code', note: 'Curated index of the lock-free literature.' },
      { label: 'Preshing on Programming — lock-free series', url: 'https://preshing.com/archives/', kind: 'article' },
      {
        label: 'CppCon — Lock-free programming (Fedor Pikus)',
        url: 'https://www.youtube.com/watch?v=ZQFzMfHIxng',
        kind: 'talk',
        note: 'Pikus also has a dedicated "C++ atomics, from basic to advanced" talk (CppCon 2017) covering the layer beneath this one — worth finding alongside it.',
      },
      { label: 'Folly ProducerConsumerQueue (reference implementation)', url: 'https://github.com/facebook/folly/blob/main/folly/ProducerConsumerQueue.h', kind: 'code' },
    ],
  },

  {
    id: 'linux',
    title: 'Linux, kernel behaviour and determinism',
    tagline: 'Explain what the OS is doing to your hot path — and tune it out of the way.',
    track: 'trunk',
    phase: 'p3',
    parent: 'goal',
    subtopics: [
      { id: 'lx-sched', label: 'The scheduler', note: 'CFS/EEVDF, preemption, migration, and why your thread moved cores mid-burst.' },
      { id: 'lx-isolation', label: 'Core isolation', note: 'isolcpus, nohz_full, rcu_nocbs — take cores away from the kernel and give them to you.' },
      { id: 'lx-irq', label: 'Interrupt affinity', note: 'irqbalance off, pinning NIC queue IRQs deliberately, keeping them off your hot cores.' },
      { id: 'lx-cstates', label: 'C-states and P-states', note: 'Wake-up latency from deep idle, /dev/cpu_dma_latency, turbo and frequency variance.' },
      { id: 'lx-smt', label: 'SMT and its siblings', note: 'Hyper-threading shares execution resources; most latency-sensitive deployments disable it.' },
      { id: 'lx-mem', label: 'Memory behaviour', note: 'Page faults, mlockall, swappiness, THP off, explicit hugepages, page cache.' },
      { id: 'lx-syscall', label: 'Syscalls and futex', note: 'Entry cost, vDSO, and what a contended mutex actually asks the kernel to do.' },
      { id: 'lx-mmap', label: 'mmap and shared memory', note: 'File-backed vs anonymous, MAP_POPULATE, and building IPC on top.' },
      { id: 'lx-cgroups', label: 'cgroups, namespaces, containers', note: 'Where your CPU quota and your noisy neighbour come from.' },
      { id: 'lx-virt', label: 'Virtualisation', note: 'KVM, virtio, SR-IOV, IOMMU — and how much jitter each layer adds.' },
    ],
    whatGoodLooksLike: [
      'You can take an untuned box and a tuned box, run the same binary, and account for the difference in p99.9.',
      'You can read /proc/interrupts, /proc/schedstat and the kernel cmdline and describe how the machine is configured.',
      'You know which of your latency spikes are yours and which belong to the platform.',
    ],
    misconceptions: [
      'SCHED_FIFO is not a magic latency button. It stops you being preempted by normal tasks; it does nothing about C-states, IRQs, page faults or cache pressure, and it can starve the kernel if you get it wrong.',
      'Containers are not inherently slow. The jitter comes from cgroup CPU quota throttling, shared cores and network plumbing — all of which you can measure and configure.',
      'Isolating cores is not free: you have removed them from the general pool, and anything the kernel still needs to do on them (timers, RCU callbacks) has to be moved deliberately.',
    ],
    citations: [
      { workId: 'ostep', page: 59, label: 'OSTEP ch. 7 — scheduling: introduction' },
      { workId: 'ostep', page: 71, label: 'OSTEP ch. 8 — the multi-level feedback queue' },
      {
        workId: 'ostep',
        page: 93,
        label: 'OSTEP ch. 10 — multiprocessor scheduling',
        note: 'Cache affinity and why moving a thread between cores costs you. Read before tuning isolcpus.',
      },
      { workId: 'ostep', page: 45, label: 'OSTEP ch. 6 — limited direct execution (the syscall/trap mechanism)' },
      { workId: 'ostep', page: 109, label: 'OSTEP ch. 13 — the address space abstraction' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 35 — process priorities and scheduling' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 49 — memory mappings' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 53 — POSIX semaphores and futexes' },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 6 — CPUs' },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 7 — memory' },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 11 — cloud computing and virtualisation' },
    ],
    links: [
      {
        label: 'Rigtorp — Low latency tuning guide',
        url: 'https://rigtorp.se/low-latency-guide/',
        kind: 'article',
        note: 'The single most useful page for this topic: isolcpus, nohz_full, C-states, IRQ affinity, THP — all in one checklist, written by someone who does this for a living.',
      },
      { label: 'Red Hat low-latency tuning guide', url: 'https://access.redhat.com/documentation/en-us/red_hat_enterprise_linux_for_real_time/', kind: 'docs' },
      { label: 'cyclictest / rt-tests', url: 'https://wiki.linuxfoundation.org/realtime/documentation/howto/tools/cyclictest/start', kind: 'tool', note: 'Measures scheduling latency directly. Your first tuning feedback loop.' },
      { label: 'tuned-adm latency-performance profile', url: 'https://tuned-project.org/', kind: 'tool' },
    ],
  },

  {
    id: 'network',
    title: 'Networking and the I/O path',
    tagline: 'Trace a message from the wire to your handler and say where the time went.',
    track: 'trunk',
    phase: 'p3',
    parent: 'goal',
    subtopics: [
      {
        id: 'net-udp',
        label: 'UDP and multicast',
        note: 'Datagram semantics, IGMP join, PIM, group addressing, and why market data uses it. Two join models: any-source (ASM, join the group) and source-specific (SSM, join group-plus-sender) — exchanges usually publish for SSM. Keep datagrams under the path MTU: lose one fragment and the whole datagram is gone, so fragmentation turns a small loss into a large one.',
      },
      { id: 'net-tcp', label: 'TCP where it matters', note: 'Nagle off, delayed ACK interaction, retransmit behaviour on order-entry sessions.' },
      { id: 'net-sockets', label: 'Socket tuning', note: 'SO_RCVBUF sizing, SO_REUSEPORT, SO_BUSY_POLL, and measuring drops at every layer.' },
      { id: 'net-drops', label: 'Where packets actually die', note: 'NIC ring overrun, softirq budget, socket buffer overflow — each has its own counter.' },
      { id: 'net-nic', label: 'NIC behaviour', note: 'Ring sizes, RSS and flow steering, interrupt coalescing off, GRO/LRO off for latency.' },
      { id: 'net-poll', label: 'Readiness and polling models', note: 'epoll, busy polling, napi_defer_hard_irqs + gro_flush_timeout, and blocking recv on an isolated core.' },
      { id: 'net-capture', label: 'Capture and diagnosis', note: 'AF_PACKET/PACKET_MMAP, tcpdump, Wireshark, and reading a capture like a timeline.' },
      { id: 'net-iouring', label: 'io_uring, in its proper place', note: 'A throughput and syscall-amortisation mechanism. See the misconception below.' },
    ],
    whatGoodLooksLike: [
      'Given a drop, you can say which counter incremented and therefore which buffer overflowed.',
      'You can capture a multicast feed, open it in Wireshark, and walk the sequence numbers by hand.',
      'You can explain the full receive path: wire → NIC ring → DMA → softirq → socket buffer → your read.',
    ],
    misconceptions: [
      'io_uring is not the low-latency answer. It shines at throughput and syscall amortisation for many concurrent operations; for a single message on a tick-to-trade path, a busy-polled socket or a kernel-bypass API is what the field actually uses. Listing it beside epoll as an equivalent upgrade is the common mistake.',
      'A bigger SO_RCVBUF does not reduce latency. It reduces *loss* during bursts by letting you fall further behind — which is a correctness win and a latency cost.',
      'Multicast is not reliable-by-another-name. There is no retransmission in the protocol; recovery is something the exchange and you build on top.',
    ],
    citations: [
      { workId: 'stevens-unp1', label: 'UNP Vol. 1 ch. 21–22 — multicast and advanced UDP' },
      {
        workId: 'stevens-tcpip1',
        page: 435,
        label: 'TCP/IP Illustrated Vol. 1 ch. 9 — broadcasting and local multicasting (IGMP and MLD)',
        note: 'The join mechanics under a market-data subscription: IGMP membership, ASM vs SSM, and what the switch does with it.',
      },
      {
        workId: 'stevens-tcpip1',
        page: 473,
        label: 'TCP/IP Illustrated Vol. 1 ch. 10 — UDP and IP fragmentation',
        note: 'Fragmentation is a loss amplifier on a feed: lose one fragment and the whole datagram is gone.',
      },
      { workId: 'stevens-tcpip1', page: 595, label: 'TCP/IP Illustrated Vol. 1 ch. 13 — TCP connection management' },
      { workId: 'stevens-tcpip1', page: 647, label: 'TCP/IP Illustrated Vol. 1 ch. 14 — TCP timeout and retransmission' },
      { workId: 'stevens-tcpip1', page: 691, label: 'TCP/IP Illustrated Vol. 1 ch. 15 — TCP data flow and window management' },
      { workId: 'stevens-tcpip1', page: 793, label: 'TCP/IP Illustrated Vol. 1 ch. 17 — TCP keepalive' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 56–61 — sockets' },
      {
        workId: 'kerrisk-tlpi',
        page: 1325,
        label: 'TLPI ch. 63 — alternative I/O models',
        note: 'select, poll, epoll and signal-driven I/O compared. The chapter behind the readiness-model choice in net-poll.',
      },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 10 — network' },
      { workId: 'menon-linux-net-stack', label: 'The Linux receive path, end to end' },
    ],
    links: [
      {
        label: 'Rigtorp — Tips for using the sockets API',
        url: 'https://rigtorp.se/sockets/',
        kind: 'article',
        note: 'The socket options that actually matter for latency, and the ones that only look like they do.',
      },
      { label: 'Tuning the Linux networking stack: receiving data', url: 'https://blog.packagecloud.io/monitoring-tuning-linux-networking-stack-receiving-data/', kind: 'article', note: 'The clearest walk of the receive path that exists for free.' },
      { label: 'ethtool(8)', url: 'https://man7.org/linux/man-pages/man8/ethtool.8.html', kind: 'docs' },
      { label: 'rigtorp/udpreplay', url: 'https://github.com/rigtorp/udpreplay', kind: 'tool', note: 'Replays a pcap as real UDP traffic — how you drive a feed handler without an exchange connection.' },
    ],
  },

  {
    id: 'timing',
    title: 'Time, clocks and timestamping',
    tagline: 'Clock quality decides whether your p99.9 number means anything at all.',
    track: 'trunk',
    phase: 'p3',
    parent: 'goal',
    subtopics: [
      { id: 'tm-sources', label: 'Clock sources', note: 'TSC, HPET, kvm-clock; invariant TSC and why it is the only usable one on a hot path.' },
      { id: 'tm-vdso', label: 'clock_gettime and the vDSO', note: 'CLOCK_MONOTONIC vs CLOCK_REALTIME, and how the vDSO avoids a syscall per call.' },
      { id: 'tm-rdtsc', label: 'rdtsc / rdtscp discipline', note: 'Serialisation, out-of-order hazards, calibration, and cycles-to-nanoseconds conversion.' },
      { id: 'tm-ptp', label: 'PTP (IEEE 1588)', note: 'Grandmaster, boundary and transparent clocks, ptp4l, phc2sys, and sub-microsecond sync.' },
      { id: 'tm-phc', label: 'The PHC — the NIC\'s own clock', note: 'A hardware clock on the network card, disciplined by PTP, independent of the system clock.' },
      { id: 'tm-hwstamp', label: 'Hardware timestamping', note: 'SO_TIMESTAMPING, SOF_TIMESTAMPING_RX_HARDWARE — the packet is stamped at the NIC, before your process is even scheduled.' },
      { id: 'tm-ntp', label: 'NTP and why it is not enough', note: 'Milliseconds of accuracy against a microsecond problem.' },
      { id: 'tm-semantics', label: 'Event time vs processing time', note: 'Exchange timestamp, capture timestamp, ingress, handler start, publish — five different clocks, five different meanings.' },
      { id: 'tm-crossbox', label: 'Cross-host comparison', note: 'Comparing timestamps taken on two machines is only valid to the accuracy of their sync.' },
    ],
    whatGoodLooksLike: [
      'Every timestamp in your system has a documented source, and you know its accuracy relative to every other.',
      'You can tell the difference between "the exchange was slow", "the network was slow" and "we were slow" from the timestamps alone.',
      'You never subtract two timestamps without first checking they came from the same clock domain.',
    ],
    misconceptions: [
      'Software timestamps taken in your process include scheduling delay. If your thread was preempted, you are measuring your own jitter and attributing it to the network.',
      'A synchronised clock is not the same as a monotonic one. Use CLOCK_MONOTONIC for durations and a PTP-disciplined clock for cross-host correlation; never one for the other.',
      'rdtsc is not free and not automatically ordered. Without rdtscp or a fence the CPU may execute it out of order relative to the code you meant to time.',
    ],
    citations: [
      { workId: 'intel-sdm-vol3', label: 'Intel SDM Vol. 3 ch. 17 — time-stamp counter' },
      { workId: 'ieee-1588', label: 'IEEE 1588 PTP — architecture and clock types' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 10 — time' },
    ],
    links: [
      { label: 'linuxptp (ptp4l, phc2sys)', url: 'https://linuxptp.nwtime.org/', kind: 'tool' },
      { label: 'Linux kernel: timestamping documentation', url: 'https://www.kernel.org/doc/html/latest/networking/timestamping.html', kind: 'docs', note: 'The authoritative reference for SO_TIMESTAMPING.' },
    ],
  },

  {
    id: 'measurement',
    title: 'Measurement, profiling and honesty',
    tagline: 'Defend a design in terms of speed, correctness and recoverability — with numbers you trust.',
    track: 'trunk',
    phase: 'p0',
    parent: 'goal',
    subtopics: [
      { id: 'ms-histogram', label: 'Histograms, not averages', note: 'HdrHistogram, percentiles, and why the mean of a bimodal distribution describes nothing.' },
      { id: 'ms-omission', label: 'Coordinated omission', note: 'The single most common way latency benchmarks lie. Measure intended send time, not actual.' },
      { id: 'ms-perf', label: 'perf', note: 'perf stat, perf record, perf top, hardware counters, and reading a flame graph.' },
      { id: 'ms-ebpf', label: 'eBPF and bpftrace', note: 'Asking the kernel questions in production without a rebuild.' },
      { id: 'ms-ticktrade', label: 'Tick-to-trade and wire-to-wire', note: 'The field\'s actual vocabulary: first bit of the market-data packet in to first bit of the order out.' },
      { id: 'ms-wire', label: 'Measuring at the wire', note: 'Passive tap or port mirror with hardware timestamps. Your process cannot honestly time itself.' },
      { id: 'ms-queueing', label: 'Queueing intuition', note: 'Little\'s law, utilisation vs latency, and why the knee arrives well before 100%.' },
      { id: 'ms-regression', label: 'Regression discipline', note: 'A benchmark you run once is an anecdote; one you run every commit is an instrument.' },
    ],
    whatGoodLooksLike: [
      'You quote p50/p99/p99.9/max with a sample count and a load description, never a bare average.',
      'You can explain how your harness avoids coordinated omission.',
      'You can find the hot function, the cache miss, and the stall reason without guessing.',
    ],
    misconceptions: [
      'The average is not the number anyone cares about. Trading systems are judged on the tail, because the tail is where the money is lost.',
      'Timing inside your own process measures your process, not the system. Anything before your first instruction — NIC, driver, softirq, scheduler — is invisible to it.',
      'A profiler shows you where time is spent, not where latency comes from. A function that is 2% of CPU can own 100% of your p99.9.',
    ],
    citations: [
      {
        workId: 'bilokon-cpp-patterns',
        page: 35,
        label: 'Bilokon & Gunduz §6.1 — statistical benchmarking of each technique',
        note: 'A worked model for proving an optimisation helped rather than assuming it.',
      },
      { workId: 'lynch-hdrhistogram', label: 'Tene — How NOT to measure latency' },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 2 — methodologies' },
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 13 — perf' },
      { workId: 'gregg-bpf', label: 'BPF Performance Tools — bpftrace one-liners' },
    ],
    links: [
      { label: 'HdrHistogram', url: 'http://hdrhistogram.org/', kind: 'code' },
      { label: 'Brendan Gregg — flame graphs', url: 'https://www.brendangregg.com/flamegraphs.html', kind: 'article' },
      { label: 'perf examples', url: 'https://www.brendangregg.com/perf.html', kind: 'docs' },
    ],
  },

  {
    id: 'microstructure',
    title: 'Market structure and protocols',
    tagline: 'Understand what the system is processing, not just how fast it moves bytes.',
    track: 'trunk',
    phase: 'p4',
    parent: 'goal',
    subtopics: [
      { id: 'mi-book', label: 'The limit order book', note: 'Price-time priority, the matching engine\'s rules, and what an exchange actually guarantees.' },
      { id: 'mi-depth', label: 'L1 / L2 / L3 — MBP vs MBO', note: 'Top of book; aggregated price levels (market-by-price); every individual order (market-by-order). Different feeds, different reconstruction problems.' },
      { id: 'mi-lifecycle', label: 'Order lifecycle', note: 'New, ack, partial fill, fill, cancel, cancel-reject, replace, expire. Every one of these is a state transition you must handle.' },
      { id: 'mi-md-vs-oe', label: 'Market data vs order entry', note: 'Two separate systems: one multicast and one-to-many, one session-based and one-to-one.' },
      { id: 'mi-transport', label: 'Transport wrappers', note: 'MoldUDP64 carries ITCH and owns the sequence numbers; SoupBinTCP carries OUCH and owns the session. Read these before the payload specs.' },
      { id: 'mi-binary', label: 'Binary market-data formats', note: 'Nasdaq ITCH (MBO, fixed-length), CME MDP 3.0 (SBE-encoded, MBP with MBO overlay).' },
      {
        id: 'mi-encoding',
        label: 'Wire encoding and byte order',
        note: 'Network byte order is big-endian and your machine is not. Nasdaq ITCH publishes big-endian, so every integer field costs a bswap on decode; ntohl/ntohs, __builtin_bswap and std::byteswap (C++23) all lower to the same instruction. Fixed-width fields with known offsets are what make in-place decoding possible at all — and reading them requires memcpy or std::bit_cast, not a struct cast. See cpp-aliasing.',
      },
      {
        id: 'mi-sbe',
        label: 'SBE — Simple Binary Encoding',
        note: 'A FIX Trading Community standard, deployed in CME MDP 3.0 and iLink 3. Fixed offsets, decodable in place, no allocation — and deliberately little-endian, so that on the x86 hosts everyone actually runs, decoding a field is a load rather than a load plus a swap. That is the design point: ITCH pays the swap, SBE removes it.',
      },
      { id: 'mi-native-oe', label: 'Native order-entry protocols', note: 'Nasdaq OUCH, CME iLink 3 (SBE over FIXP), Eurex ETI. This is the latency-sensitive path.' },
      { id: 'mi-fix', label: 'FIX', note: 'Tag-value session protocol. Essential literacy for lifecycle and session semantics — see the misconception.' },
      { id: 'mi-arb', label: 'A/B feed arbitration', note: 'Exchanges publish identical data on two multicast groups. You take whichever sequence number arrives first.' },
      { id: 'mi-recovery-ch', label: 'Snapshot and recovery channels', note: 'CME natural refresh, Nasdaq GLIMPSE, TCP replay services — how you join or re-join mid-session.' },
      { id: 'mi-reg', label: 'Regulation as a system requirement', note: 'SEC Rule 15c3-5 is why pre-trade risk is inline and non-bypassable; exchange throttles are why your gateway needs a rate limiter.' },
    ],
    whatGoodLooksLike: [
      'You can read an exchange spec and implement a decoder from it without a tutorial.',
      'You can say, for a given feed, whether it is MBO or MBP, how it sequences, and how recovery works.',
      'You know why every design decision in the protocol exists — usually determinism, bandwidth, or a regulation.',
    ],
    misconceptions: [
      'FIX is not the HFT order-entry hot path. Tag-value FIX is verbose, variable-length and string-parsed; latency-sensitive order entry runs on native binary protocols — OUCH, iLink 3 over SBE, ETI. Learn FIX for session and lifecycle semantics, then expect the fast path to look nothing like it.',
      'ITCH and OUCH are not interchangeable. ITCH is Nasdaq market data flowing out to everyone; OUCH is Nasdaq order entry flowing from you to the exchange. They share a vendor and a design philosophy, nothing else.',
      'Gap recovery is usually not "ask for a retransmit". On A/B feeds the first move is arbitration against the redundant line, because a retransmit request costs a round trip you cannot afford.',
      'An exchange timestamp is not when you could have known. There is matching-engine time, feed-publication time, and your receive time, and the gaps between them are the actual game.',
    ],
    citations: [
      { workId: 'nasdaq-itch', label: 'Nasdaq TotalView-ITCH 5.0 — message formats' },
      { workId: 'nasdaq-moldudp64', label: 'MoldUDP64 — sequencing and packet structure' },
      { workId: 'nasdaq-ouch', label: 'Nasdaq OUCH 5.0 — order entry messages' },
      { workId: 'nasdaq-soupbintcp', label: 'SoupBinTCP — session layer' },
      { workId: 'cme-mdp3', label: 'CME MDP 3.0 — incremental refresh and snapshots' },
      { workId: 'fix-sbe', label: 'FIX SBE 1.0 — encoding rules' },
      { workId: 'harris-trading-exchanges', label: 'Trading and Exchanges — order types and market structure' },
      { workId: 'ohara-microstructure', label: 'Market Microstructure Theory — why spreads and depth behave as they do' },
      { workId: 'aldridge-hft', label: 'High-Frequency Trading — strategy-side vocabulary' },
      { workId: 'sec-15c3-5', label: 'SEC Rule 15c3-5 — market access controls' },
    ],
    links: [
      { label: 'Nasdaq technical specifications index', url: 'https://www.nasdaqtrader.com/trader.aspx?id=deprecateddata', kind: 'spec' },
      { label: 'CME MDP 3.0 documentation', url: 'https://www.cmegroup.com/confluence/display/EPICSANDBOX/CME+MDP+3.0+Market+Data', kind: 'spec' },
      { label: 'IEX sample ITCH-like historical data (free)', url: 'https://iextrading.com/trading/market-data/', kind: 'code', note: 'Real pcap files you can decode without an exchange connection.' },
      { label: 'databento — free sample MBO/MBP data', url: 'https://databento.com/', kind: 'code' },
      {
        label: 'Rigtorp — FIX protocol reference',
        url: 'https://rigtorp.se/fix',
        kind: 'spec',
        note: 'A readable index of FIX message and field semantics — faster than the official PDFs for lookups.',
      },
    ],
  },

  {
    id: 'reliability',
    title: 'Recovery, sessions and operational safety',
    tagline: 'Treat recovery, replay and the kill switch as first-class engineering, not cleanup.',
    track: 'trunk',
    phase: 'p5',
    parent: 'goal',
    subtopics: [
      { id: 'rl-session', label: 'Session semantics', note: 'Login, sequence expectations, heartbeats, resend requests, end-of-session, and sequence reset.' },
      { id: 'rl-gap', label: 'Gap handling policy', note: 'Detect, arbitrate, request, snapshot, or resynchronise — with a defined order and a timeout for each.' },
      { id: 'rl-warm', label: 'Warm restart', note: 'Persist enough state to come back mid-session without losing track of your own orders.' },
      { id: 'rl-recon', label: 'Reconciliation', note: 'On restart, what the exchange thinks you have vs what you think you have. The exchange is right.' },
      { id: 'rl-kill', label: 'Kill switch', note: 'Fast, unambiguous, auditable cessation of new risk — while still draining what is in flight.' },
      { id: 'rl-drain', label: 'Drain and shutdown semantics', note: 'A clean stop is a designed operation, not a SIGKILL.' },
      { id: 'rl-fault', label: 'Fault injection', note: 'Drop packets, stall a thread, kill the process mid-write. Discover the failure mode on purpose.' },
      { id: 'rl-observability', label: 'Operational observability', note: 'What an on-call human needs to see in ten seconds at 09:30.' },
    ],
    whatGoodLooksLike: [
      'You can restart a component mid-session and reconcile without human intervention.',
      'You can state, for every failure you have thought of, whether the system stops sending, keeps sending, or degrades — and prove it with an injected fault.',
      'Your kill switch has been tested under load, not just in a unit test.',
    ],
    misconceptions: [
      'Recovery is not an error path bolted on at the end. It determines your data structures — you cannot add "replayable" to a design that threw away its inputs.',
      'A kill switch that requires a clean shutdown is not a kill switch. It must work when the process is wedged.',
      '"It has never happened" is not a design. Market open, a bad deploy, and a flapping link will each happen this year.',
    ],
    citations: [
      { workId: 'nasdaq-soupbintcp', label: 'SoupBinTCP — sequence and session recovery' },
      { workId: 'nasdaq-glimpse', label: 'GLIMPSE — mid-session snapshot join' },
      { workId: 'sec-15c3-5', label: 'SEC Rule 15c3-5 — required controls' },
    ],
    links: [
      { label: 'Knight Capital 2012 — SEC order', url: 'https://www.sec.gov/litigation/admin/2013/34-70694.pdf', kind: 'article', note: '$460M in 45 minutes from a deploy that left stale code on one of eight servers. Read it as an engineering document.' },
    ],
  },

  /* ======================================================================== */
  /* Market-data track                                                        */
  /* ======================================================================== */
  {
    id: 'market-data',
    title: 'Market-data systems',
    tagline: 'Get exchange data off the wire correctly and quickly — correctness first, because a fast wrong book is worthless.',
    track: 'market-data',
    phase: 'p4',
    parent: 'goal',
    subtopics: [
      { id: 'md-pipeline', label: 'The pipeline shape', note: 'Wire → decode → sequence → book → normalise → publish. Each stage has its own failure mode.' },
      { id: 'md-budget', label: 'Latency budget', note: 'Know your target per stage before you write any of them.' },
    ],
    whatGoodLooksLike: [
      'You can build a feed handler that survives loss, restart and market open without producing a wrong book.',
    ],
    links: [
      {
        label: 'Rigtorp — Designing a high performance market data feed handler',
        url: 'https://rigtorp.se/2012/11/22/feed-handler',
        kind: 'article',
        note: 'A practitioner walking the same design you are about to build. Read before starting, then again after.',
      },
      { label: 'rigtorp/udpreplay', url: 'https://github.com/rigtorp/udpreplay', kind: 'tool', note: 'Drive your handler from a captured pcap at controlled speed.' },
    ],
  },
  {
    id: 'md-transport',
    title: 'Multicast transport and sequencing',
    tagline: 'MoldUDP64, IGMP, sequence numbers, and the receive path that must not drop.',
    track: 'market-data',
    phase: 'p4',
    parent: 'market-data',
    subtopics: [
      { id: 'mdt-join', label: 'Joining a group', note: 'IGMP membership, source-specific multicast, and confirming you are actually receiving.' },
      { id: 'mdt-mold', label: 'MoldUDP64 framing', note: 'Session id, sequence number, message count — one datagram carries many messages.' },
      { id: 'mdt-seq', label: 'Sequence tracking', note: 'Expected-next, gap detection, out-of-order and duplicate handling.' },
      { id: 'mdt-drop', label: 'Not dropping', note: 'Socket buffer sizing, kernel drop counters, and the burst at market open.' },
    ],
    whatGoodLooksLike: [
      'You can join a live multicast group, track sequence numbers, and prove you dropped nothing across a session.',
    ],
    citations: [
      { workId: 'nasdaq-moldudp64', label: 'MoldUDP64 specification' },
      { workId: 'stevens-unp1', label: 'UNP Vol. 1 ch. 21 — multicast' },
    ],
  },
  {
    id: 'md-recovery',
    title: 'Arbitration, gaps and recovery',
    tagline: 'A/B lines first, snapshot second, retransmit last.',
    track: 'market-data',
    phase: 'p4',
    parent: 'market-data',
    subtopics: [
      { id: 'mdr-ab', label: 'A/B line arbitration', note: 'Two identical multicast feeds. Take the first arrival per sequence number; the second is free redundancy.' },
      { id: 'mdr-snapshot', label: 'Snapshot channels', note: 'CME natural refresh, Nasdaq GLIMPSE — how you build a book without having seen the whole session.' },
      { id: 'mdr-join', label: 'Joining mid-session', note: 'Buffer increments while the snapshot arrives, then apply only those after the snapshot sequence.' },
      { id: 'mdr-retrans', label: 'Retransmission services', note: 'TCP replay, request windows, and the round-trip cost that makes it a last resort.' },
      { id: 'mdr-policy', label: 'Recovery policy and timeouts', note: 'How long you wait on B before escalating, and what you publish while degraded.' },
    ],
    whatGoodLooksLike: [
      'You can lose 30 seconds of one feed line and never publish a wrong book, because arbitration and snapshot recovery both worked.',
    ],
    misconceptions: [
      'Buffering increments during snapshot recovery is not optional. Applying an increment that predates your snapshot corrupts the book silently — no error, just wrong prices.',
    ],
    citations: [
      { workId: 'cme-mdp3', label: 'CME MDP 3.0 — recovery and natural refresh' },
      { workId: 'nasdaq-glimpse', label: 'GLIMPSE — snapshot service' },
    ],
  },
  {
    id: 'md-book',
    title: 'Order book construction',
    tagline: 'Rebuild exchange state from add/modify/delete/execute — and prove it stayed correct.',
    track: 'market-data',
    phase: 'p4',
    parent: 'market-data',
    subtopics: [
      { id: 'mdb-mbo', label: 'MBO reconstruction', note: 'Every order tracked individually: add, cancel, replace, execute. Needs an order-id index.' },
      { id: 'mdb-mbp', label: 'MBP reconstruction', note: 'Aggregated levels with explicit update actions. Fewer messages, less information.' },
      {
        id: 'mdb-struct',
        label: 'The data structure decision',
        note: 'Tick-indexed price array vs hash map vs std::map. The array wins when the price range is bounded — and it usually is. If you reach for a hash map, the collision strategy is the decision: separate chaining pointer-chases into scattered nodes, open addressing keeps probes inside the table and in cache. Check the degenerate case too — a hash that clusters turns an O(1) lookup into a scan, and that lands on the tail, not the mean.',
      },
      { id: 'mdb-intrusive', label: 'Intrusive lists at a level', note: 'Orders at a price form a FIFO queue; intrusive linking avoids allocation on every add.' },
      { id: 'mdb-top', label: 'Top-of-book fast path', note: 'Most consumers only want the BBO. Maintain it incrementally rather than recomputing.' },
      { id: 'mdb-validate', label: 'Correctness validation', note: 'Crossed-book checks, exchange-published summaries, and deterministic replay diffing.' },
    ],
    whatGoodLooksLike: [
      'You can replay a full session and assert your book matched the exchange at every checkpoint.',
      'You can update the book and the BBO in a bounded, allocation-free number of operations.',
    ],
    citations: [
      { workId: 'nasdaq-itch', label: 'ITCH 5.0 — add/execute/cancel/delete/replace messages' },
      { workId: 'harris-trading-exchanges', label: 'Trading and Exchanges — price-time priority' },
    ],
  },
  {
    id: 'md-normalize',
    title: 'Normalisation and the internal event model',
    tagline: 'One internal event schema across exchanges that disagree about everything.',
    track: 'market-data',
    phase: 'p5',
    parent: 'market-data',
    subtopics: [
      { id: 'mdn-schema', label: 'The internal schema', note: 'Fixed-size, no allocation, no strings on the hot path. Symbols become integer ids.' },
      { id: 'mdn-price', label: 'Price representation', note: 'Scaled integers, never floating point. Exchanges publish their own scale factor — respect it.' },
      { id: 'mdn-loss', label: 'Loss and quality metadata', note: 'Every event carries whether the book is trusted, degraded, or recovering.' },
      { id: 'mdn-semantics', label: 'Semantic differences', note: 'Auctions, halts, implied liquidity, self-match prevention — exchanges disagree, and the abstraction leaks.' },
    ],
    whatGoodLooksLike: [
      'You can add a third exchange without changing any downstream consumer.',
      'A consumer can always tell whether the data it is looking at is trustworthy right now.',
    ],
    misconceptions: [
      'Floating point has no place in a price. Use scaled integers — a double cannot represent 0.1 exactly, and the errors accumulate in exactly the arithmetic you care about.',
    ],
  },

  /* ======================================================================== */
  /* Execution track                                                          */
  /* ======================================================================== */
  {
    id: 'execution',
    title: 'Order entry and execution',
    tagline: 'Send orders, survive the consequences, and stop instantly when you must.',
    track: 'execution',
    phase: 'p5',
    parent: 'goal',
    subtopics: [
      { id: 'ex-path', label: 'The hot path', note: 'Decision → risk → encode → send, with a bounded, branch-predictable cost.' },
      { id: 'ex-safety', label: 'Safety is not optional overhead', note: 'It is inline, regulated, and must still be fast.' },
    ],
    whatGoodLooksLike: [
      'You can explain your gateway\'s behaviour for every failure it can encounter, and demonstrate it.',
    ],
  },
  {
    id: 'ex-protocols',
    title: 'Native order-entry protocols',
    tagline: 'OUCH, iLink 3 over SBE, ETI — fixed-length, decode-in-place, no strings.',
    track: 'execution',
    phase: 'p5',
    parent: 'execution',
    subtopics: [
      { id: 'exp-ouch', label: 'Nasdaq OUCH over SoupBinTCP', note: 'The most approachable native protocol to learn on. Small message set, clear semantics.' },
      { id: 'exp-ilink', label: 'CME iLink 3', note: 'SBE-encoded over the FIXP session layer. Binary, versioned, with strict sequencing.' },
      { id: 'exp-sbe', label: 'SBE encoding in practice', note: 'Fixed offsets, repeating groups, schema versioning, and generating decoders from XML.' },
      { id: 'exp-fix', label: 'FIX for literacy', note: 'Learn the session and lifecycle vocabulary; do not expect it on the fast path.' },
      { id: 'exp-encode', label: 'Zero-allocation encoding', note: 'Build the outbound message directly in a preallocated send buffer.' },
    ],
    whatGoodLooksLike: [
      'You can encode and decode a native binary order message from a spec, with no allocation and no branching on string content.',
    ],
    misconceptions: [
      'SBE messages are not "parsed" in the usual sense. Fields sit at known offsets — you cast and read. If your decoder allocates or copies, you have written the wrong decoder.',
    ],
    citations: [
      { workId: 'nasdaq-ouch', label: 'Nasdaq OUCH 5.0' },
      { workId: 'nasdaq-soupbintcp', label: 'SoupBinTCP session layer' },
      { workId: 'cme-ilink3', label: 'CME iLink 3' },
      { workId: 'fix-sbe', label: 'FIX SBE 1.0 encoding rules' },
      { workId: 'fix-protocol', label: 'FIX — session and lifecycle semantics' },
    ],
    links: [
      { label: 'real-logic/simple-binary-encoding', url: 'https://github.com/real-logic/simple-binary-encoding', kind: 'code', note: 'Reference SBE codec generator, including C++ output.' },
    ],
  },
  {
    id: 'ex-session',
    title: 'Session state machines',
    tagline: 'An order gateway is a state machine wearing a network socket.',
    track: 'execution',
    phase: 'p5',
    parent: 'execution',
    subtopics: [
      { id: 'exs-login', label: 'Login and sequence negotiation', note: 'What sequence number you claim, what the exchange claims, and reconciling the two.' },
      { id: 'exs-lifecycle', label: 'Order state transitions', note: 'Pending-new, new, partially-filled, filled, pending-cancel, cancelled, rejected. Every edge needs a handler.' },
      { id: 'exs-unknown', label: 'The unknown state', note: 'Sent but unacknowledged. The hardest state, and the one that loses money on a disconnect.' },
      { id: 'exs-heartbeat', label: 'Heartbeats and liveness', note: 'Detecting a dead session before the exchange does.' },
      { id: 'exs-reconnect', label: 'Reconnect and resend', note: 'Sequence gaps in your own session, and what the exchange will replay to you.' },
    ],
    whatGoodLooksLike: [
      'You can draw the full state machine on a whiteboard, including every timeout and every disconnect edge.',
      'You know exactly what your system does with an order that was sent but never acknowledged.',
    ],
    citations: [
      { workId: 'nasdaq-soupbintcp', label: 'SoupBinTCP — login, sequenced data, heartbeats' },
      { workId: 'fix-protocol', label: 'FIX — session-level recovery' },
    ],
  },
  {
    id: 'ex-risk',
    title: 'Pre-trade risk and throttles',
    tagline: 'Bounded, inline, non-bypassable — and fast enough that nobody argues about removing it.',
    track: 'execution',
    phase: 'p5',
    parent: 'execution',
    subtopics: [
      { id: 'exr-checks', label: 'The check set', note: 'Notional, quantity, price collar, position, message rate, duplicate/self-trade prevention.' },
      { id: 'exr-bounded', label: 'Bounded cost', note: 'Preallocated state, fixed-size lookups, no branching on data you do not control.' },
      { id: 'exr-reg', label: 'Why it is inline', note: 'SEC Rule 15c3-5 requires controls that cannot be bypassed. "It was too slow" is not a defence.' },
      { id: 'exr-throttle', label: 'Exchange message-rate throttles', note: 'Exceed them and you are throttled or disconnected. Your gateway must shape its own output.' },
      { id: 'exr-limits', label: 'Limit state management', note: 'Updating limits live, without a race against the hot path — a natural seqlock application.' },
    ],
    whatGoodLooksLike: [
      'Your risk check has a measured worst-case cost, not just an average.',
      'You can update a limit while the gateway is sending, with no lock on the hot path and no torn read.',
    ],
    misconceptions: [
      'Risk checks are not a tax you minimise by skipping them. They are a bounded cost you engineer, because the regulator and the exchange both require them to be there.',
    ],
    citations: [
      { workId: 'sec-15c3-5', label: 'SEC Rule 15c3-5 — required pre-trade controls' },
    ],
  },
  {
    id: 'ex-control',
    title: 'Kill switch and control plane',
    tagline: 'Stopping is a feature. Design it before you design sending.',
    track: 'execution',
    phase: 'p5',
    parent: 'execution',
    subtopics: [
      { id: 'exc-kill', label: 'The kill switch', note: 'Blocks new orders immediately, from outside the hot path, without requiring the process to be healthy.' },
      { id: 'exc-drain', label: 'Draining', note: 'Stop new risk, keep processing acks and fills, cancel resting orders deliberately.' },
      { id: 'exc-admin', label: 'The admin path', note: 'A separate, non-hot-path channel for inspection and control.' },
      { id: 'exc-audit', label: 'Auditability', note: 'Who stopped it, when, and what the state was at that moment.' },
    ],
    whatGoodLooksLike: [
      'You can kill order flow under full load and show the exact moment it stopped, from an independent capture.',
    ],
  },

  /* ======================================================================== */
  /* Quant infrastructure track                                               */
  /* ======================================================================== */
  {
    id: 'quant-infra',
    title: 'Quant infrastructure',
    tagline: 'The plant around the fast path — capture, replay, analytics, and serving research.',
    track: 'quant-infra',
    phase: 'p6',
    parent: 'goal',
    subtopics: [
      { id: 'qi-shape', label: 'The shape of the plant', note: 'Capture → store → replay → analyse → serve. Different constraints from the hot path, same discipline.' },
      { id: 'qi-tradeoff', label: 'Throughput, not latency', note: 'Here you optimise for bytes per second and reproducibility, not nanoseconds.' },
    ],
    whatGoodLooksLike: [
      'A researcher can answer a question about last Tuesday without asking you to run something.',
    ],
  },
  {
    id: 'qi-capture',
    title: 'Capture and historical storage',
    tagline: 'Store what actually arrived, in a form you can replay bit-for-bit.',
    track: 'quant-infra',
    phase: 'p6',
    parent: 'quant-infra',
    subtopics: [
      { id: 'qic-raw', label: 'Capture the raw wire', note: 'Store packets with hardware timestamps, not just your decoded events. You cannot re-derive what you discarded.' },
      { id: 'qic-append', label: 'Append-only writers', note: 'Sequential writes, preallocated files, mmap or O_DIRECT, and crash-consistent framing.' },
      { id: 'qic-index', label: 'Indexing for range reads', note: 'A small sparse index over time and symbol turns a linear scan into a seek.' },
      { id: 'qic-columnar', label: 'Columnar formats', note: 'Arrow and Parquet for research access; a compact custom format for replay fidelity. Usually both.' },
      { id: 'qic-retention', label: 'Retention and volume', note: 'A single active feed is tens of GB a day. Plan compaction before you need it.' },
    ],
    whatGoodLooksLike: [
      'You can read back an arbitrary time range for one symbol without scanning the day.',
      'Your capture survives a hard kill mid-write with a recoverable file.',
    ],
    misconceptions: [
      'Storing only decoded events is a one-way door. Every future bug fix in your decoder becomes unverifiable against history.',
    ],
    citations: [
      {
        workId: 'ostep',
        page: 491,
        label: 'OSTEP ch. 42 — crash consistency: FSCK and journaling',
        note: 'What "the file is still readable after SIGKILL mid-write" actually requires. Read before designing the writer.',
      },
      { workId: 'ostep', page: 461, label: 'OSTEP ch. 40 — file system implementation' },
      { workId: 'ostep', page: 511, label: 'OSTEP ch. 43 — log-structured file systems' },
      { workId: 'kerrisk-tlpi', label: 'TLPI ch. 13 — file I/O buffering' },
    ],
  },
  {
    id: 'qi-replay',
    title: 'Deterministic replay and simulation',
    tagline: 'Same inputs, same outputs, every time — or it is not a debugging tool.',
    track: 'quant-infra',
    phase: 'p6',
    parent: 'quant-infra',
    subtopics: [
      { id: 'qir-determinism', label: 'What determinism requires', note: 'Recorded inputs, fixed seeds, no wall-clock reads, no map iteration order dependence, no thread-race dependence.' },
      { id: 'qir-speed', label: 'Replay speeds', note: 'Original pacing, as-fast-as-possible, and single-step. Each finds different bugs.' },
      { id: 'qir-clock', label: 'Virtual clock injection', note: 'The system reads time from an interface, so replay can drive it. Retrofitting this is painful; design it in.' },
      { id: 'qir-sim', label: 'Matching simulation', note: 'Modelling queue position and fills. Optimistic fill assumptions are the classic backtest lie.' },
      { id: 'qir-diff', label: 'Replay diffing', note: 'Run old and new code over the same capture and diff the outputs. Your best regression test.' },
    ],
    whatGoodLooksLike: [
      'You can replay a production incident locally and reproduce it exactly.',
      'You can prove a refactor changed nothing by diffing a full session replay.',
    ],
    misconceptions: [
      'A simulator that fills you at the touch is lying. You were behind a queue; modelling queue position is the difference between a backtest and a fantasy.',
    ],
    links: [
      {
        label: 'Rigtorp — Estimating order queue position',
        url: 'https://rigtorp.se/2013/06/08/estimating-order-queue-position',
        kind: 'article',
        note: 'Exactly the problem above: how to infer where you actually sit in the queue from an MBP feed.',
      },
    ],
  },
  {
    id: 'qi-analytics',
    title: 'Execution analytics',
    tagline: 'Explain slippage and reaction time across market events, decisions, orders and fills.',
    track: 'quant-infra',
    phase: 'p6',
    parent: 'quant-infra',
    subtopics: [
      { id: 'qia-timeline', label: 'The per-order timeline', note: 'Market event → decision → send → ack → fill, each with its clock domain recorded.' },
      { id: 'qia-slippage', label: 'Slippage decomposition', note: 'How much came from decision delay, network, queue position, and market movement.' },
      { id: 'qia-buckets', label: 'Latency attribution', note: 'Per-stage histograms so a regression points at a stage, not at the whole system.' },
      { id: 'qia-join', label: 'Joining across systems', note: 'Correlating market data, orders and fills requires the clock work from the timing topic to have been done right.' },
    ],
    whatGoodLooksLike: [
      'You can answer "why did we miss that trade?" with a timeline rather than a theory.',
    ],
  },
  {
    id: 'qi-serving',
    title: 'Research-serving data systems',
    tagline: 'Make history queryable without anyone rebuilding it from raw captures.',
    track: 'quant-infra',
    phase: 'p7',
    parent: 'quant-infra',
    subtopics: [
      { id: 'qis-tsdb', label: 'Time-series storage', note: 'kdb+/q is the incumbent in this industry; Arrow/Parquet plus DuckDB is the open alternative.' },
      { id: 'qis-features', label: 'Feature serving', note: 'Precomputed derived series, and keeping the research and production definitions identical.' },
      { id: 'qis-api', label: 'Access patterns', note: 'Researchers want time ranges by symbol; the storage layout should match that, not your write path.' },
      { id: 'qis-lineage', label: 'Reproducibility and lineage', note: 'Which capture, which decoder version, which normalisation produced this dataset.' },
    ],
    whatGoodLooksLike: [
      'A research result can be traced back to the exact bytes that produced it.',
    ],
  },

  /* ======================================================================== */
  /* Frontier                                                                 */
  /* ======================================================================== */
  {
    id: 'frontier',
    title: 'Frontier: bypass and hardware',
    tagline: 'Deliberately last. Reach here only once you can explain what the kernel path already costs.',
    track: 'frontier',
    phase: 'p7',
    parent: 'goal',
    subtopics: [
      { id: 'fr-when', label: 'When it is justified', note: 'When you have measured the kernel path, know the number you need, and know the gap.' },
      { id: 'fr-cost', label: 'What it costs', note: 'Dedicated cores, vendor lock-in, harder debugging, and no tcpdump.' },
    ],
    whatGoodLooksLike: [
      'You can state, with your own measurements, what bypass would buy you and what it would cost to maintain.',
    ],
    misconceptions: [
      'Reaching for bypass before you understand the kernel path is the most common expensive mistake in this field. You end up with a harder-to-debug system and no idea whether the gain was from bypass or from the tuning you did along the way.',
    ],
  },
  {
    id: 'fr-bypass',
    title: 'Kernel bypass',
    tagline: 'ef_vi, Onload, VMA, DPDK, AF_XDP — and what each actually gives up.',
    track: 'frontier',
    phase: 'p7',
    parent: 'frontier',
    subtopics: [
      { id: 'frb-onload', label: 'Onload', note: 'Solarflare/AMD. Accelerates existing socket code via LD_PRELOAD — the lowest-effort entry point.' },
      { id: 'frb-efvi', label: 'ef_vi', note: 'The raw layer beneath Onload. You handle the packets yourself; this is what the quoted numbers are measured against.' },
      { id: 'frb-vma', label: 'VMA', note: 'NVIDIA/Mellanox equivalent of Onload for ConnectX cards.' },
      { id: 'frb-dpdk', label: 'DPDK', note: 'Full poll-mode userspace driver. You now own the whole network stack, including ARP.' },
      { id: 'frb-afxdp', label: 'AF_XDP', note: 'Kernel-native zero-copy path. Less bypass, less lock-in, still in-tree.' },
      { id: 'frb-compare', label: 'Comparing honestly', note: 'Same load, same measurement method, same host tuning. Otherwise you are comparing tuning to bypass.' },
    ],
    whatGoodLooksLike: [
      'You can produce a controlled comparison of a kernel socket path against one bypass path and explain where the difference appears.',
    ],
    citations: [
      { workId: 'onload-userguide', label: 'Onload User Guide' },
      { workId: 'efvi-userguide', label: 'ef_vi User Guide' },
      { workId: 'dpdk-prog-guide', label: 'DPDK Programmer\'s Guide' },
    ],
    links: [
      { label: 'AF_XDP kernel documentation', url: 'https://www.kernel.org/doc/html/latest/networking/af_xdp.html', kind: 'docs' },
    ],
  },
  {
    id: 'fr-hardware',
    title: 'FPGA and hardware acceleration',
    tagline: 'Where the actual tick-to-trade leaders live — and what the software engineer does next to one.',
    track: 'frontier',
    phase: 'p7',
    parent: 'frontier',
    subtopics: [
      { id: 'frh-why', label: 'Why FPGA wins', note: 'Deterministic nanosecond-scale pipelines with no OS, no cache, no scheduler.' },
      { id: 'frh-split', label: 'The hybrid split', note: 'FPGA handles the reflex path; software handles state, strategy, risk complexity and everything unusual.' },
      { id: 'frh-role', label: 'The software engineer\'s role', note: 'Feeding it, configuring it, verifying it, and owning everything it deliberately does not do.' },
      { id: 'frh-switches', label: 'Layer 1 switching', note: 'Sub-100ns cut-through switches; at this scale the wire itself is a budget line.' },
    ],
    whatGoodLooksLike: [
      'You understand where the boundary between hardware and software sits, and can design software that respects it.',
    ],
    misconceptions: [
      'FPGA is not a replacement for the software stack. It is a narrow, extremely fast path with a full software system around it doing everything else.',
    ],
  },
];
