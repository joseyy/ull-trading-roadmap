import type { Problem } from './types';

/* ---------------------------------------------------------------------------
   Real problems.

   Each is framed the way you would actually meet it: a symptom first, before
   anyone knows the cause. `exercises` is the field that matters — it lists the
   topics the problem pulls on, and those become the cross-edges that turn the
   roadmap from a tree into a graph.
--------------------------------------------------------------------------- */

export const problems: Problem[] = [
  {
    id: 'zero-alloc-decode',
    title: 'Zero-allocation wire decode',
    symptom:
      'Throughput is fine on average, but p99 latency spikes irregularly and the spikes correlate with nothing in your code.',
    whyItHappens:
      'The decoder allocates per message. Most allocations hit a fast path, but occasionally one triggers a new arena from the OS, a page fault, or a free-list walk — and that lands on a random message with no warning.',
    practiceSlice:
      'Decode mock ITCH-style fixed-length and SBE-style messages into preallocated structs. Then write three variants — one allocating per message, one using a pool, one decoding in place over the receive buffer — and compare allocation counts and the p99.9 of decode time.',
    integratedProject:
      'The decode stage of a feed handler, and the encode stage of an order gateway.',
    exercises: ['cpp', 'microstructure', 'measurement'],
    leadsTo: ['packet-lab', 'feed-handler'],
    phase: 'p1',
    measuredBy: [
      'Allocations per message: must be zero in steady state',
      'p99.9 of decode time under sustained load',
      'Page faults during a timed run (should be zero after warm-up)',
    ],
    citations: [
      { workId: 'nasdaq-itch', label: 'ITCH 5.0 — fixed-length message layouts' },
      { workId: 'fix-sbe', label: 'SBE — decode-in-place semantics' },
    ],
  },

  {
    id: 'cache-friendly-containers',
    title: 'Cache-friendly event containers',
    symptom:
      'The hot path gets slower as the working set grows, far out of proportion to the extra data.',
    whyItHappens:
      'Pointer-heavy structures scatter data across memory. Each hop is a potential cache miss the prefetcher cannot predict, and as the structure outgrows L2 then LLC the miss cost jumps in steps.',
    practiceSlice:
      'Store the same 100k events two ways — a contiguous array of structs and a linked structure of heap nodes. Walk both, measure throughput and LLC-load-misses with perf, then sweep the size from 10k to 10M and plot where each cliff appears. Then explain the cliffs rather than just plotting them: write a small eviction simulator for your machine\'s L1 geometry — sets, ways, line size — and use it to predict a stride that will thrash one set. Confirm the prediction with perf before believing it.',
    integratedProject:
      'The normalised event container used by the feed handler, book engine and gateway alike.',
    exercises: ['cpp', 'hardware', 'measurement'],
    leadsTo: ['feed-handler', 'book-engine'],
    phase: 'p2',
    measuredBy: [
      'Cache misses per event (perf stat -e cache-misses,LLC-load-misses)',
      'Throughput vs working-set size, with the cliff located',
    ],
    citations: [
      { workId: 'drepper-memory', label: 'Drepper — cache effects on data structures' },
      {
        workId: 'bilokon-cpp-patterns',
        page: 19,
        label: 'Bilokon & Gunduz §3.3 — data handling, with measured cache utilisation',
      },
    ],
  },

  {
    id: 'bounded-handoff',
    title: 'Bounded cross-thread handoff',
    symptom:
      'Each stage benchmarks fast in isolation, but the assembled pipeline has a worse tail than any single stage.',
    whyItHappens:
      'The handoff itself costs: a shared queue head and tail on the same cache line ping-pong between cores, and when the consumer falls behind the queue either grows without bound or silently drops.',
    practiceSlice:
      'Implement an SPSC ring buffer with cache-line-separated indices and cached local copies of the far index. Pin producer and consumer, drive it with a bursty load, and measure handoff latency. Then remove the padding and measure again — the false-sharing cost is dramatic and worth seeing yourself. For the comparison your topic tagline demands, build the alternatives too: a mutex-and-condition-variable queue, and a hybrid mutex of your own that spins briefly before sleeping. Put all three on the same graph at low, medium and saturating load — the uncontended mutex will win somewhere, and knowing where is the point.',
    integratedProject:
      'Every stage boundary in the feed handler and the gateway pipeline.',
    exercises: ['concurrency', 'hardware', 'cpp', 'measurement'],
    leadsTo: ['feed-handler', 'latency-lab'],
    phase: 'p2',
    measuredBy: [
      'Handoff latency p50/p99/p99.9 under steady and bursty load',
      'Throughput with and without cache-line padding',
      'Behaviour at queue-full: which policy fired, and was it the one you chose',
    ],
    citations: [
      { workId: 'williams-concurrency', page: 205, label: 'C++ Concurrency in Action ch. 7 — lock-free queues' },
      {
        workId: 'bilokon-cpp-patterns',
        page: 31,
        label: 'Bilokon & Gunduz §5 — the Disruptor, benchmarked against conventional queues',
        note: 'Worth building after your SPSC ring: same problem, different structure, published numbers to compare against.',
      },
    ],
    links: [
      {
        label: 'Rigtorp — Optimizing a ring buffer for throughput',
        url: 'https://rigtorp.se/ringbuffer/',
        kind: 'article',
        note: 'Start here. It walks the exact optimisations this problem asks you to discover, with measurements at each step.',
      },
      { label: 'rigtorp/SPSCQueue', url: 'https://github.com/rigtorp/SPSCQueue', kind: 'code', note: 'Benchmark your implementation against this one.' },
    ],
  },

  {
    id: 'seqlock-publish',
    title: 'Publishing state to readers without blocking the writer',
    symptom:
      'Adding a second consumer of the book slows the book-building thread down, and adding a third slows it further.',
    whyItHappens:
      'A mutex around shared state makes every reader a potential blocker of the writer. On the market-data path the writer must never wait — a reader that is behind should get stale-and-retry, not priority over the feed.',
    practiceSlice:
      'Implement a seqlock over a top-of-book struct: writer increments the sequence to odd, writes, increments to even; readers snapshot the sequence, read, re-check, and retry on a change or an odd value. Verify with a race detector under load, then measure writer cost as you add readers.',
    integratedProject:
      'Top-of-book publication, and live risk-limit updates against a running gateway.',
    exercises: ['concurrency', 'cpp', 'ex-risk', 'md-book'],
    leadsTo: ['book-engine', 'risk-engine'],
    phase: 'p2',
    measuredBy: [
      'Writer latency as reader count goes 1 → 8 (should be flat)',
      'Reader retry rate under write pressure',
      'No torn reads under TSan/ASan across a long run',
    ],
    citations: [{ workId: 'lamport-seqlock', label: 'Lamport — Concurrent Reading and Writing' }],
    links: [
      { label: 'rigtorp/Seqlock', url: 'https://github.com/rigtorp/Seqlock', kind: 'code', note: 'A correct C++ seqlock to check your memory orderings against.' },
      {
        label: 'Rigtorp — Aligned AVX loads and stores are atomic',
        url: 'https://rigtorp.se/isatomic/',
        kind: 'article',
        note: 'Matters once your published struct is wider than a machine word.',
      },
    ],
  },

  {
    id: 'cold-path-warming',
    title: 'The first message is the slow one',
    symptom:
      'Median latency is excellent and p99.9 is terrible, and the slow messages are not random: they are the first message after every quiet spell. The busier the market, the better the system looks — which is exactly backwards from what matters, because the message you most want to be fast is the one that arrives when nothing has happened for two minutes.',
    whyItHappens:
      'Nothing has run, so nothing is resident. The instructions have fallen out of the i-cache, the order book and lookup tables have fallen out of the d-cache, the branch predictor has forgotten which way the hot path goes, and the TLB entries for your arenas are gone. Every one of those is a compulsory miss on the message you care most about. A busy system pays these costs once; an idle one pays them on every wake-up.',
    practiceSlice:
      'Write a benchmark that measures a decode-and-publish path twice: once immediately after running it, and once after sleeping long enough to be evicted. Report both distributions — the gap is the number this problem is about. Then measure your L1d size and cold read latency directly, so you know what you are fighting. Now add warming: run the hot path against a dummy message on a timer, with the publish suppressed at the last branch, and re-measure. Confirm with perf that L1-icache-load-misses and dTLB-load-misses actually fell, rather than trusting the wall clock.',
    integratedProject:
      'A warming task on every latency-critical path — feed handler, book update, risk check, order gateway — running whenever the path is idle.',
    exercises: ['hardware', 'cpp', 'measurement', 'concurrency'],
    leadsTo: ['latency-lab'],
    phase: 'p2',
    measuredBy: [
      'Cold-path vs warm-path p50 and p99.9 for the same code, as two separate distributions',
      'L1-icache-load-misses, L1-dcache-load-misses and dTLB-load-misses on the first message after idle',
      'Branch-miss rate on the first message versus the hundredth',
      'That the warming path provably cannot emit an order — the suppression is a test, not a comment',
    ],
    citations: [
      {
        workId: 'bilokon-cpp-patterns',
        page: 10,
        label: 'Bilokon & Gunduz §3.1 — cache warming',
        note: 'Their largest measured win of any technique in the paper, and the reason this problem exists.',
      },
      { workId: 'drepper-memory', label: 'Drepper — What Every Programmer Should Know About Memory' },
      { workId: 'agner-microarch', label: 'Agner Fog — microarchitecture' },
    ],
    links: [
      {
        label: 'CppCon — When a Microsecond Is an Eternity (Carl Cook)',
        url: 'https://www.youtube.com/watch?v=NH1Tta7purM',
        kind: 'talk',
        note: 'Describes running the full order path continuously with the send suppressed, so the real send is never the cold one.',
      },
    ],
  },

  {
    id: 'concurrency-deadlock',
    title: 'The system stops, and nothing is wrong',
    symptom:
      'Everything is up. No crash, no exception, no error in the log, CPU near zero. The feed handler is not consuming, the gateway is not sending, and the exchange session times out on its own heartbeat. Restarting fixes it, which is why it survives to happen again.',
    whyItHappens:
      'Two threads each hold what the other needs. Classically that is two mutexes taken in opposite orders on a path nobody thought could run concurrently — a control-plane command arriving while a recovery is in progress is the usual shape. Livelock is the variant that looks worse: both threads are running, backing off, retrying and making no progress, so CPU is high and throughput is still zero. Neither is a latency bug, which is why a roadmap organised around latency can miss them entirely.',
    practiceSlice:
      'Build the failure deliberately: two mutexes, two threads, opposite acquisition order, and a test that reproduces the hang within a bounded time. Then fix it three different ways and keep all three — a global lock ordering, std::scoped_lock acquiring both at once, and a redesign that holds only one. Run the whole thing under ThreadSanitizer, which reports lock-order inversions before they deadlock in production. Finally, add a watchdog: a thread that checks each worker has made progress within a deadline and reports which one has not.',
    integratedProject:
      'The lock discipline and progress watchdog that the control plane, recovery path and kill switch all rely on.',
    exercises: ['concurrency', 'reliability', 'measurement', 'linux'],
    leadsTo: ['latency-lab'],
    phase: 'p2',
    measuredBy: [
      'A test that reproduces the deadlock deterministically, and passes once fixed',
      'ThreadSanitizer reports zero lock-order inversions across the full test suite',
      'The watchdog names the stalled component within its deadline, rather than the system simply going quiet',
      'A documented lock ordering that a reviewer can check a new call site against',
    ],
    citations: [
      {
        workId: 'williams-concurrency',
        page: 36,
        label: 'C++ Concurrency in Action ch. 3 — sharing data between threads',
        note: 'Deadlock avoidance, lock ordering, and std::lock / scoped_lock for multiple acquisition.',
      },
      {
        workId: 'williams-concurrency',
        page: 339,
        label: 'C++ Concurrency in Action ch. 11 — testing and debugging multithreaded applications',
      },
      { workId: 'ostep', page: 359, label: 'OSTEP ch. 32 — common concurrency problems' },
    ],
    links: [
      {
        label: 'ThreadSanitizer',
        url: 'https://github.com/google/sanitizers/wiki/ThreadSanitizerCppManual',
        kind: 'tool',
        note: 'Detects lock-order inversions and data races before they become a production hang.',
      },
    ],
  },

  {
    id: 'shm-ipc-handoff',
    title: 'Cross-process handoff without a syscall',
    symptom:
      'Splitting the feed handler and the strategy into separate processes for isolation adds tens of microseconds you cannot explain.',
    whyItHappens:
      'The obvious IPC mechanisms — pipes, Unix sockets, loopback TCP — all go through the kernel, which means a syscall, a copy, and a scheduler wake-up per message.',
    practiceSlice:
      'Put an SPSC ring in a shared memory segment via mmap and have two separate processes drive it. Compare its latency against a Unix domain socket and loopback TCP carrying the same messages. Then handle the hard part: what happens when the reader process dies mid-read.',
    integratedProject:
      'The feed handler → strategy boundary, which is how this is actually deployed.',
    exercises: ['concurrency', 'linux', 'cpp', 'measurement'],
    leadsTo: ['feed-handler', 'latency-lab'],
    phase: 'p3',
    measuredBy: [
      'One-way latency: shm ring vs unix socket vs loopback TCP',
      'Syscalls per message (strace -c: should be zero for the ring)',
      'Recovery behaviour when one side is killed with SIGKILL',
    ],
    citations: [{ workId: 'kerrisk-tlpi', label: 'TLPI ch. 49, 54 — mmap and POSIX shared memory' }],
    links: [
      {
        label: 'rigtorp/ipc-bench',
        url: 'https://github.com/rigtorp/ipc-bench',
        kind: 'tool',
        note: 'Benchmarks exactly the comparison this problem asks for — shm vs pipes vs sockets — so you have a reference to check your numbers against.',
      },
    ],
  },

  {
    id: 'determinism-tuning',
    title: 'OS-induced jitter',
    symptom:
      'The same binary on two supposedly identical hosts shows a 10× difference in p99.9, and nobody changed the code.',
    whyItHappens:
      'The hosts are not identical. Core isolation, IRQ affinity, C-state depth, turbo behaviour, SMT, transparent huge pages and cgroup quota all move the tail, and none of them are visible from inside your process.',
    practiceSlice:
      'Run cyclictest on an untuned box and record the distribution. Then change one thing at a time — isolcpus, nohz_full, IRQ pinning off your cores, writing 0 to /dev/cpu_dma_latency, THP off, SMT off — and record each. Build the table of which change bought what.',
    integratedProject:
      'The deployment tuning baseline every other component is validated against.',
    exercises: ['linux', 'hardware', 'measurement'],
    leadsTo: ['latency-lab'],
    phase: 'p3',
    measuredBy: [
      'cyclictest max and p99.9 wake-up latency per configuration change',
      'Involuntary context switches on the hot thread (should approach zero)',
      'Frequency stability during a sustained run',
    ],
    citations: [
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 6 — CPUs and scheduling' },
      {
        workId: 'ostep',
        page: 93,
        label: 'OSTEP ch. 10 — multiprocessor scheduling and cache affinity',
        note: 'Explains what you are actually buying when you pin a thread.',
      },
    ],
    links: [
      {
        label: 'Rigtorp — Low latency tuning guide',
        url: 'https://rigtorp.se/low-latency-guide/',
        kind: 'article',
        note: 'Your checklist for this problem. Work down it one change at a time and record cyclictest after each.',
      },
      { label: 'Rigtorp — Using huge pages on Linux', url: 'https://rigtorp.se/hugepages/', kind: 'article' },
      { label: 'cyclictest', url: 'https://wiki.linuxfoundation.org/realtime/documentation/howto/tools/cyclictest/start', kind: 'tool' },
    ],
  },

  {
    id: 'socket-jitter',
    title: 'Socket and NIC configuration jitter',
    symptom:
      'Latency is fine in the lab and worse in production, on the same code, with the same tuning.',
    whyItHappens:
      'The NIC and socket layer are configured differently: interrupt coalescing batching your packets, GRO merging them, an undersized socket buffer dropping bursts, or RSS spreading a single flow across cores that then have to be woken.',
    practiceSlice:
      'Send a fixed message pattern and sweep the receive-side configuration: rx-usecs from default to 0, GRO/LRO on and off, SO_RCVBUF across three orders of magnitude, busy polling on and off. Track p50 through p99.9 and the drop counters at every layer for each.',
    integratedProject:
      'The receive-path configuration your feed handler is deployed with, justified by data.',
    exercises: ['network', 'linux', 'measurement'],
    leadsTo: ['latency-lab', 'feed-handler'],
    phase: 'p3',
    measuredBy: [
      'p50 → p99.9 per configuration',
      'Drops at each layer: ethtool -S, /proc/net/snmp, netstat -su',
      'Interrupt count vs packet count (the coalescing ratio)',
    ],
    citations: [
      { workId: 'gregg-sysperf', label: 'Systems Performance ch. 10 — network tuning' },
      { workId: 'menon-linux-net-stack', label: 'The Linux receive path' },
    ],
    links: [
      { label: 'Rigtorp — Tips for using the sockets API', url: 'https://rigtorp.se/sockets/', kind: 'article' },
      { label: 'rigtorp/udpreplay', url: 'https://github.com/rigtorp/udpreplay', kind: 'tool', note: 'Gives you a repeatable traffic pattern, so each config change is measured against identical input.' },
    ],
  },

  {
    id: 'multicast-gap-detection',
    title: 'Multicast gap detection',
    symptom:
      'The book is subtly wrong — a price level that should have been removed is still there — and there was no error anywhere.',
    whyItHappens:
      'A UDP datagram was lost. Nothing in the protocol tells you; the only evidence is that the next sequence number is not the one you expected. If you are not checking, the loss is silent and permanent.',
    practiceSlice:
      'Build a UDP listener that tracks MoldUDP64 sequence numbers, detects gaps, duplicates and out-of-order arrivals, and calls a recovery hook. Then deliberately drop packets with tc netem and confirm every gap is detected and classified.',
    integratedProject:
      'The sequencing layer of a production feed handler.',
    exercises: ['network', 'microstructure', 'md-transport', 'reliability'],
    leadsTo: ['feed-handler', 'packet-lab'],
    phase: 'p4',
    measuredBy: [
      'Detection rate under injected loss: must be 100%',
      'Correct classification of gap vs duplicate vs reorder',
      'Detection latency — how many messages before you notice',
    ],
    citations: [{ workId: 'nasdaq-moldudp64', label: 'MoldUDP64 — sequence semantics' }],
    links: [
      { label: 'tc netem — packet loss injection', url: 'https://man7.org/linux/man-pages/man8/tc-netem.8.html', kind: 'tool' },
      { label: 'rigtorp/udpreplay', url: 'https://github.com/rigtorp/udpreplay', kind: 'tool', note: 'Replay a captured feed as live multicast, then drop packets from it with netem.' },
    ],
  },

  {
    id: 'ab-arbitration',
    title: 'A/B line arbitration',
    symptom:
      'A gap on the primary feed triggers a recovery request, and the resulting round trip puts you seconds behind during the exact minute that mattered.',
    whyItHappens:
      'You treated a single-line gap as data loss. It usually is not — the exchange published the same data on a redundant B line, and the packet you missed on A probably arrived on B already.',
    practiceSlice:
      'Receive two multicast groups carrying identical sequenced data, arbitrate by taking the first arrival of each sequence number, and discard the duplicate. Inject independent loss on each line and confirm the arbitrated output is gapless. Then measure how much of the loss B actually covered.',
    integratedProject:
      'The arbitration front end of a feed handler, ahead of decode.',
    exercises: ['network', 'md-recovery', 'microstructure', 'reliability'],
    leadsTo: ['feed-handler'],
    phase: 'p4',
    measuredBy: [
      'Gaps surviving arbitration with 1% independent loss on each line',
      'Arbitration buffer depth needed for realistic line skew',
      'Added latency from arbitration (should be near zero for the leading line)',
    ],
    citations: [{ workId: 'cme-mdp3', label: 'CME MDP 3.0 — redundant feed architecture' }],
  },

  {
    id: 'snapshot-join',
    title: 'Joining a feed mid-session',
    symptom:
      'You restart the feed handler at 11:00 and the book is wrong for the rest of the day, with no error at any point.',
    whyItHappens:
      'You have increments but never saw the session start, so your book is missing everything before you joined. Worse: if you apply a snapshot and then replay increments you buffered from before that snapshot, you double-apply changes and corrupt it silently.',
    practiceSlice:
      'Implement the join sequence properly: start buffering increments, request the snapshot, note its sequence number, discard buffered increments at or below it, apply the remainder, then go live. Test it by joining at a random point in a captured session and diffing against a book built from the start.',
    integratedProject:
      'The startup and recovery path of any feed handler that is not started before the open.',
    exercises: ['md-recovery', 'microstructure', 'reliability', 'md-book'],
    leadsTo: ['feed-handler', 'book-engine'],
    phase: 'p4',
    measuredBy: [
      'Book equality against a from-the-start build, joining at 100 random points',
      'Time from start to a trusted book',
      'Correct handling of increments arriving during snapshot transfer',
    ],
    citations: [
      { workId: 'nasdaq-glimpse', label: 'GLIMPSE — snapshot join procedure' },
      { workId: 'cme-mdp3', label: 'CME MDP 3.0 — natural refresh' },
    ],
  },

  {
    id: 'book-reconstruction',
    title: 'Order book reconstruction correctness',
    symptom:
      'Everything parses, no errors are logged, and the book still disagrees with the exchange by the afternoon.',
    whyItHappens:
      'Parsing bytes successfully is not the same as applying them correctly. A mishandled replace, an off-by-one in priority, or an execute against an order you already deleted produces a book that is wrong but never complains.',
    practiceSlice:
      'Reconstruct an MBO book from a captured ITCH session — add, execute, execute-with-price, cancel, delete, replace — and validate continuously: never crossed, never negative quantity, and matching the exchange summary at every checkpoint.',
    integratedProject:
      'The book engine, used by market-data systems, analytics and simulation alike.',
    exercises: ['md-book', 'microstructure', 'cpp', 'measurement'],
    leadsTo: ['book-engine', 'replay-sim'],
    phase: 'p4',
    measuredBy: [
      'Book matches exchange checkpoints across a full session',
      'Invariants hold on every update: not crossed, no negative sizes',
      'Update cost p99.9, and allocations per update (zero)',
    ],
    citations: [{ workId: 'nasdaq-itch', label: 'ITCH 5.0 — order message semantics' }],
  },

  {
    id: 'book-structure-shootout',
    title: 'Choosing the book data structure',
    symptom:
      'The book is correct but the update path is the slowest stage in the handler, and it gets worse for actively quoted symbols.',
    whyItHappens:
      'std::map is the obvious choice and the wrong one: every update is a pointer chase through a red-black tree scattered across memory. The access pattern here is overwhelmingly near the touch, which a flat structure exploits and a tree does not.',
    practiceSlice:
      'Implement the same book three ways — std::map keyed by price, a hash map, and a tick-indexed flat array with intrusive FIFO lists per level — then replay identical captured data through each and measure update cost and BBO query cost. Include the cost of handling a price outside your array bounds.',
    integratedProject:
      'The internal representation of the book engine.',
    exercises: ['md-book', 'cpp', 'hardware', 'measurement'],
    leadsTo: ['book-engine'],
    phase: 'p4',
    measuredBy: [
      'Update latency p50/p99.9 per implementation, same input',
      'Cache misses per update',
      'Memory footprint, and behaviour on an out-of-range price',
    ],
    links: [
      {
        label: 'Rigtorp — Designing a high performance market data feed handler',
        url: 'https://rigtorp.se/2012/11/22/feed-handler',
        kind: 'article',
        note: 'Covers the book representation decision from a practitioner’s side.',
      },
      { label: 'rigtorp/HashMap', url: 'https://github.com/rigtorp/HashMap', kind: 'code', note: 'Open-addressing map worth including as a fourth contender in the shootout.' },
    ],
  },

  {
    id: 'feed-normalization',
    title: 'Feed normalisation across exchanges',
    symptom:
      'Adding a second exchange requires changes in the strategy, the analytics pipeline and the storage layer.',
    whyItHappens:
      'Exchange semantics leaked all the way through the system. Different price scales, different order-id spaces, different auction and halt semantics — each one became a conditional somewhere downstream.',
    practiceSlice:
      'Normalise two mock feeds with genuinely different layouts into one internal event schema, with no per-message allocation, integer symbol ids, scaled-integer prices, and explicit data-quality metadata on every event. Then add a third feed and count how many files you had to touch.',
    integratedProject:
      'The exchange-agnostic normalised event bus everything downstream consumes.',
    exercises: ['md-normalize', 'cpp', 'microstructure', 'quant-infra'],
    leadsTo: ['feed-handler', 'data-plant'],
    phase: 'p5',
    measuredBy: [
      'Files changed to add a third venue',
      'Allocations per normalised event (zero)',
      'Every event carries a trustworthy quality flag',
    ],
  },

  {
    id: 'timestamp-integrity',
    title: 'Timestamp integrity',
    symptom:
      'Your latency dashboard shows negative durations, and occasionally a stage that takes longer than the whole pipeline.',
    whyItHappens:
      'Timestamps are being taken from different clocks and compared as if they were the same one — a software timestamp in your process versus a hardware timestamp at the NIC, or two hosts synced only by NTP.',
    practiceSlice:
      'Enable SO_TIMESTAMPING and capture hardware receive timestamps alongside your own in-process timestamps at ingress, queue entry, handler start and publish. Quantify the gap between the NIC timestamp and your first instruction — that gap is the part of your latency you were previously blind to.',
    integratedProject:
      'The measurement substrate every other latency claim depends on.',
    exercises: ['timing', 'network', 'measurement', 'linux'],
    leadsTo: ['latency-lab', 'analytics-backend'],
    phase: 'p3',
    measuredBy: [
      'NIC-to-userspace delta distribution, including its tail',
      'Every timestamp in the system has a documented clock domain',
      'Cross-host clock offset, measured rather than assumed',
    ],
    citations: [{ workId: 'ieee-1588', label: 'PTP — synchronisation architecture' }],
    links: [
      { label: 'Kernel timestamping docs', url: 'https://www.kernel.org/doc/html/latest/networking/timestamping.html', kind: 'docs' },
    ],
  },

  {
    id: 'tick-to-trade-wire',
    title: 'Measuring tick-to-trade at the wire',
    symptom:
      'Your internal instrumentation reports 4µs; an independent measurement says 11µs, and the difference is not accounted for anywhere.',
    whyItHappens:
      'A process cannot honestly measure itself. Everything before your first instruction — NIC, DMA, driver, softirq, scheduler wake-up — and everything after your send() returns is invisible to in-process timing.',
    practiceSlice:
      'Set up a passive capture (port mirror or tap) with hardware timestamps that sees both the inbound market-data packet and your outbound order. Compute tick-to-trade from those two wire timestamps alone, and compare it against what your process believed.',
    integratedProject:
      'The end-to-end latency harness used to validate every change to the fast path.',
    exercises: ['measurement', 'timing', 'network', 'execution'],
    leadsTo: ['latency-lab'],
    phase: 'p5',
    measuredBy: [
      'Wire-to-wire tick-to-trade p50/p99/p99.9/max',
      'The delta between wire measurement and in-process measurement',
      'A harness free of coordinated omission',
    ],
    citations: [{ workId: 'lynch-hdrhistogram', label: 'Tene — coordinated omission' }],
  },

  {
    id: 'gateway-session-machine',
    title: 'Order gateway session state',
    symptom:
      'A brief disconnect leaves the system unsure whether three orders are live, and someone has to check the exchange portal by hand.',
    whyItHappens:
      'Orders sent but not yet acknowledged have no defined state. On a disconnect they are neither confirmed live nor confirmed rejected, and if the design has no explicit representation for that, the code guesses.',
    practiceSlice:
      'Simulate an exchange session — login, sequence negotiation, order send, ack, reject, partial fill, fill, disconnect, reconnect, resend. Model the sent-but-unacknowledged state explicitly. Then kill the connection at each point in the lifecycle and confirm the state machine reaches a defined, correct state every time.',
    integratedProject:
      'The session layer of a production order gateway.',
    exercises: ['ex-session', 'ex-protocols', 'reliability', 'network', 'cpp'],
    leadsTo: ['order-gateway'],
    phase: 'p5',
    measuredBy: [
      'Every disconnect point reaches a defined state — no unknowns',
      'Post-reconnect reconciliation matches the exchange',
      'No order can be silently lost or silently duplicated',
    ],
    citations: [
      { workId: 'nasdaq-soupbintcp', label: 'SoupBinTCP — session and sequencing' },
      { workId: 'nasdaq-ouch', label: 'OUCH — order lifecycle messages' },
    ],
  },

  {
    id: 'pretrade-risk-hotpath',
    title: 'Pre-trade risk on the hot path',
    symptom:
      'Risk checks add 800ns on average, and somebody proposes making them asynchronous to win it back.',
    whyItHappens:
      'The checks were written as ordinary business logic — hash lookups, dynamic containers, occasional allocation — instead of as a bounded hot-path component. The average is acceptable and the tail is not, which is what makes the bypass argument sound reasonable.',
    practiceSlice:
      'Implement notional, quantity, price-collar, position, message-rate and duplicate-order checks over fully preallocated, fixed-size state. Benchmark steady and bursty load, and report worst case rather than average. Read SEC 15c3-5 so you understand why "make it async" is not on the table.',
    integratedProject:
      'The inline risk engine beside the gateway.',
    exercises: ['ex-risk', 'cpp', 'hardware', 'concurrency', 'measurement'],
    leadsTo: ['risk-engine', 'order-gateway'],
    phase: 'p5',
    measuredBy: [
      'Worst-case check cost, not average',
      'Zero allocations, zero syscalls in the check path',
      'Cost stability as position and order counts grow',
    ],
    citations: [{ workId: 'sec-15c3-5', label: 'SEC Rule 15c3-5 — controls must be non-bypassable' }],
  },

  {
    id: 'throttle-compliance',
    title: 'Exchange message-rate throttles',
    symptom:
      'During a volatile minute the exchange throttles your session, and your cancels queue behind your own new orders.',
    whyItHappens:
      'The gateway sent as fast as it could rather than as fast as it was allowed. Once the exchange applies backpressure, everything in your outbound queue is delayed — including the cancel you now urgently need.',
    practiceSlice:
      'Implement an outbound rate limiter matching a published exchange throttle, with a priority lane so cancels overtake new orders when the budget is scarce. Drive it past the limit and confirm cancels still get out promptly.',
    integratedProject:
      'The outbound shaping layer of the gateway.',
    exercises: ['ex-risk', 'ex-session', 'concurrency', 'reliability'],
    leadsTo: ['order-gateway', 'risk-engine'],
    phase: 'p5',
    measuredBy: [
      'Never exceeding the published rate over any measurement window',
      'Cancel latency while the new-order lane is saturated',
      'No unbounded growth in the outbound queue',
    ],
  },

  {
    id: 'killswitch-control',
    title: 'Kill switch and control plane',
    symptom:
      'Something is clearly wrong at 09:31 and the fastest available way to stop trading is to kill the process — which leaves resting orders live on the exchange.',
    whyItHappens:
      'Stopping was never designed. SIGKILL stops your process, not your risk: orders already resting at the exchange stay there, and orders in flight land after you are gone.',
    practiceSlice:
      'Add an administrative control path, off the hot path, that blocks new orders immediately, exposes current state, cancels resting orders, and drains in-flight activity deterministically. Then trigger it under full load and prove from an independent capture exactly when order flow stopped. The stop itself needs a mechanism: implement cooperative interruption end to end — a stop_token every worker checks, and a jthread-shaped join that guarantees each thread unwound rather than was abandoned. Building a minimal stop_token and jthread yourself first is the fastest way to understand what you are relying on.',
    integratedProject:
      'The operational control plane for the gateway and risk services.',
    exercises: ['ex-control', 'reliability', 'concurrency', 'execution'],
    leadsTo: ['order-gateway'],
    phase: 'p5',
    measuredBy: [
      'Time from kill command to last order on the wire',
      'Works when the hot-path thread is wedged',
      'Resting orders are accounted for, not abandoned',
    ],
    links: [
      { label: 'Knight Capital — SEC order', url: 'https://www.sec.gov/litigation/admin/2013/34-70694.pdf', kind: 'article' },
    ],
  },

  {
    id: 'warm-restart-recon',
    title: 'Warm restart and reconciliation',
    symptom:
      'Restarting a component mid-session requires a human to compare your state against the exchange before trading can resume.',
    whyItHappens:
      'The process kept its critical state only in memory. On restart it has no idea what it had sent, what was live, or where it was in the sequence — so a human becomes the recovery mechanism.',
    practiceSlice:
      'Persist compact session and book state as you go, kill the process at a random moment, restart it, replay what happened during the gap, and reconcile against the exchange view. Automate the comparison so the answer is a diff, not a judgement call.',
    integratedProject:
      'Restart-safe feed handler, gateway and control services.',
    exercises: ['reliability', 'linux', 'microstructure', 'qi-replay'],
    leadsTo: ['order-gateway', 'feed-handler'],
    phase: 'p5',
    measuredBy: [
      'Time from restart to a reconciled, trading-ready state',
      'Reconciliation diff is empty across 100 random kill points',
      'Survives SIGKILL mid-write without corrupt state',
    ],
  },

  {
    id: 'open-burst-backpressure',
    title: 'The market-open burst',
    symptom:
      'Everything is comfortable all day and falls over in the first two seconds after the open.',
    whyItHappens:
      'Opening auction message rates can be an order of magnitude above the daily average. Buffers sized for the average overflow, queues back up, and the component that drops is rarely the one that was under-provisioned.',
    practiceSlice:
      'Replay a captured open at true pace, then at 2× and 5×. Find which buffer overflows first, size it, and repeat until the bottleneck moves. Decide and implement an explicit overload policy — drop, conflate, or block — and verify which one actually fires.',
    integratedProject:
      'Capacity and overload behaviour for the whole market-data path.',
    exercises: ['concurrency', 'network', 'measurement', 'market-data', 'reliability'],
    leadsTo: ['feed-handler', 'latency-lab'],
    phase: 'p5',
    measuredBy: [
      'Peak sustained message rate before the first drop',
      'Which buffer overflows first, at each multiple of real pace',
      'Recovery time to normal latency after the burst subsides',
    ],
  },

  {
    id: 'historical-capture',
    title: 'Replayable historical capture',
    symptom:
      'A decoder bug is found six months later, and there is no way to know what the data actually looked like at the time.',
    whyItHappens:
      'Only decoded events were stored. The raw bytes — the one artefact that could have settled the question — were discarded at ingest, so every historical dataset inherits the bug permanently.',
    practiceSlice:
      'Build an append-only writer that stores raw wire data with hardware timestamps, plus a sparse index over time and symbol that supports deterministic range reads. Kill it mid-write and confirm the file is still readable up to the last complete record.',
    integratedProject:
      'The historical data plant behind capture, storage and replay.',
    exercises: ['qi-capture', 'linux', 'cpp', 'microstructure'],
    leadsTo: ['data-plant'],
    phase: 'p6',
    measuredBy: [
      'Sustained write throughput vs peak feed rate, with headroom',
      'Range read cost independent of day size',
      'Crash-consistency: readable after SIGKILL mid-write',
    ],
    citations: [
      {
        workId: 'ostep',
        page: 491,
        label: 'OSTEP ch. 42 — crash consistency: FSCK and journaling',
        note: 'The crash-consistency problem you are about to re-solve, explained from first principles.',
      },
    ],
  },

  {
    id: 'deterministic-replay',
    title: 'Deterministic replay',
    symptom:
      'A production incident cannot be reproduced locally, so the fix is a theory that never gets confirmed.',
    whyItHappens:
      'The system reads the wall clock, iterates unordered containers, and depends on thread interleaving. Given identical inputs it produces different outputs, which makes replay a rough approximation rather than an instrument.',
    practiceSlice:
      'Make one component fully deterministic: inject the clock behind an interface, remove iteration-order dependencies, fix every seed. Replay a captured session at original pace, as fast as possible, and single-stepped, and confirm all three produce byte-identical output.',
    integratedProject:
      'The replay and simulation engine for market data and execution.',
    exercises: ['qi-replay', 'timing', 'measurement', 'cpp'],
    leadsTo: ['replay-sim'],
    phase: 'p6',
    measuredBy: [
      'Byte-identical output across 100 replays of the same capture',
      'Identical output at all three replay speeds',
      'A production capture reproduces the original incident',
    ],
    links: [
      {
        label: 'Rigtorp — Estimating order queue position',
        url: 'https://rigtorp.se/2013/06/08/estimating-order-queue-position',
        kind: 'article',
        note: 'Needed the moment your replay starts simulating fills rather than just re-emitting events.',
      },
      { label: 'rigtorp/udpreplay', url: 'https://github.com/rigtorp/udpreplay', kind: 'tool' },
    ],
  },

  {
    id: 'execution-timeline',
    title: 'Explaining a missed trade',
    symptom:
      'A trade was missed and three teams have three theories: the feed was slow, the decision was slow, the exchange was busy.',
    whyItHappens:
      'Nothing joins the market event, the decision, the order, the ack and the fill into one timeline. Without shared clock discipline the timestamps cannot even be compared, so the argument is unresolvable.',
    practiceSlice:
      'Join captured market events, order sends, acks and fills into a per-order timeline with each stage in its own latency bucket. Then take a real missed trade and attribute the delay to a specific stage.',
    integratedProject:
      'The execution analytics and research-serving backend.',
    exercises: ['qi-analytics', 'timing', 'measurement', 'microstructure'],
    leadsTo: ['analytics-backend'],
    phase: 'p6',
    measuredBy: [
      'Every order reconstructable as a complete timeline',
      'Per-stage latency attribution with named clock domains',
      'Slippage decomposed into delay vs market movement',
    ],
  },

  {
    id: 'research-production-skew',
    title: 'Research and production disagree',
    symptom:
      'A signal that backtested well performs differently live, and the difference is not explained by market impact.',
    whyItHappens:
      'Research computed the feature one way and production computes it another. Different normalisation, a different timestamp convention, or history that was silently cleaned in a way the live feed is not.',
    practiceSlice:
      'Build a research-serving layer where the feature definition is shared, not reimplemented: one definition, consumed by both the replay path and the live path. Then compute a feature both ways over the same session and assert equality bit for bit.',
    integratedProject:
      'The research-serving and feature-storage layer of the data plant.',
    exercises: ['qi-serving', 'qi-replay', 'md-normalize', 'quant-infra'],
    leadsTo: ['data-plant', 'analytics-backend'],
    phase: 'p7',
    measuredBy: [
      'Feature values identical between replay and live over a full session',
      'Every dataset traceable to a capture, a decoder version and a normalisation version',
      'A researcher can pull a time range without rebuilding from raw',
    ],
  },

  {
    id: 'hardware-software-boundary',
    title: 'Drawing the hardware/software boundary',
    symptom:
      'The FPGA handles the fast path, and every edge case it cannot handle has to fall back to software — where the behaviour quietly differs.',
    whyItHappens:
      'The boundary was drawn by what was easy to implement in hardware rather than by what the system semantically needs. Two implementations of the same logic drift, and the fallback path is the one that gets less testing and more surprises.',
    practiceSlice:
      'Take one decision your software makes on the hot path and specify it precisely enough that it could be implemented twice — bounded state, no dynamic allocation, fully enumerable inputs. Then write a conformance test both implementations must pass. You do not need an FPGA to learn what the boundary demands.',
    integratedProject:
      'The software side of a hybrid hardware/software execution stack.',
    exercises: ['fr-hardware', 'execution', 'measurement', 'reliability'],
    leadsTo: ['bypass-lab'],
    phase: 'p7',
    measuredBy: [
      'The fast-path decision is specified without reference to its implementation',
      'A conformance suite that any implementation must pass',
      'The fallback path is tested as heavily as the primary',
    ],
  },

  {
    id: 'kernel-bypass-lab',
    title: 'Is bypass actually worth it here?',
    symptom:
      'Someone proposes kernel bypass to fix latency, and nobody can say how much it would buy on this workload.',
    whyItHappens:
      'The kernel path was never characterised, so there is no baseline to improve on. Bypass then gets adopted on reputation, and any gain gets attributed to it even when it came from the host tuning done at the same time.',
    practiceSlice:
      'Build a controlled comparison: identical host tuning, identical load, identical measurement method, one kernel socket path against one bypass path. Report where the gain appears in the distribution — and separately, what it cost you in cores, debuggability and lock-in.',
    integratedProject:
      'An evidence-backed decision on whether the frontier is worth entering.',
    exercises: ['fr-bypass', 'network', 'measurement', 'linux'],
    leadsTo: ['bypass-lab'],
    phase: 'p7',
    measuredBy: [
      'Full distribution for both paths, same harness',
      'Cores consumed by each approach',
      'An honest write-up of the operational cost, not only the latency win',
    ],
    citations: [
      { workId: 'efvi-userguide', label: 'ef_vi — the reference bypass API' },
      { workId: 'onload-userguide', label: 'Onload — socket acceleration' },
    ],
  },
];
