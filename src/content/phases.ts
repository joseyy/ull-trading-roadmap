import type { Phase } from './types';

/* ---------------------------------------------------------------------------
   Phases.

   Effort ranges, not calendar promises. The original roadmap quoted weeks; the
   honest version is a range plus an exit condition, because the exit condition
   is the thing that actually decides whether you move on.

   The ordering argument matters more than the durations: each phase exists to
   make the *next* class of failure legible.
--------------------------------------------------------------------------- */

export const phases: Phase[] = [
  {
    id: 'p0',
    ordinal: 0,
    title: 'Tooling and measurement baseline',
    effort: '20–40 focused hours',
    intent:
      'Remove friction from building, debugging, profiling and packet inspection, and learn to distrust averages from day one.',
    whyHere:
      'If profiling or capturing traffic is awkward, you will quietly avoid the habits this field is built on. This phase is cheap and it changes everything after it.',
    topics: ['measurement'],
    problems: [],
    exitCriteria: [
      'You can build with CMake, debug with gdb, profile with perf, inspect sockets with ss and capture with tcpdump — without looking anything up.',
      'You can produce a latency histogram with percentiles and explain why the average is not the answer.',
      'You can read a flame graph and find the hot path in it.',
    ],
  },
  {
    id: 'p1',
    ordinal: 1,
    title: 'C++ systems foundations',
    effort: '80–160 hours',
    intent: 'Build a local cost model: read source and predict what the machine will do.',
    whyHere:
      'Everything downstream assumes you can look at a function and see its allocations, copies and branches. Without that, performance stays magic.',
    topics: ['cpp'],
    problems: ['zero-alloc-decode'],
    exitCriteria: [
      'You can write an arena allocator and explain when it beats the general allocator and when it does not.',
      'You can decode a binary message format with zero allocations and prove it.',
      'You reach for Compiler Explorer instinctively when a result surprises you.',
    ],
  },
  {
    id: 'p2',
    ordinal: 2,
    title: 'Hardware and concurrency',
    effort: '80–160 hours',
    intent: 'Make the cost model survive contention, sharing and real memory hierarchies.',
    whyHere:
      'Code that looks good in isolation falls apart under queueing, false sharing and affinity mistakes. This is where tail latency starts to behave differently from average latency.',
    topics: ['hardware', 'concurrency'],
    problems: [
      'cache-friendly-containers',
      'cold-path-warming',
      'bounded-handoff',
      'concurrency-deadlock',
      'seqlock-publish',
    ],
    exitCriteria: [
      'You can demonstrate false sharing, then remove it, and explain the counter that proves it.',
      'You can implement and defend an SPSC ring buffer and a seqlock.',
      'You can explain your queue-full policy before it happens.',
      'You can show the cold-path penalty as a separate distribution, and demonstrate a warming scheme that provably cannot trade.',
      'You can reproduce a deadlock on demand, fix it three ways, and state the lock ordering a reviewer would check against.',
    ],
  },
  {
    id: 'p3',
    ordinal: 3,
    title: 'Platform: Linux, network path and clocks',
    effort: '80–160 hours',
    intent:
      'Explain what the OS, the NIC and the clock are doing to your latency — and tune them deliberately.',
    whyHere:
      'At this point your code is no longer the largest source of jitter. Until you can measure the platform, you will keep optimising the wrong layer.',
    topics: ['linux', 'network', 'timing'],
    problems: ['determinism-tuning', 'socket-jitter', 'shm-ipc-handoff', 'timestamp-integrity'],
    projects: ['latency-lab'],
    exitCriteria: [
      'You can take an untuned host to a tuned one and account for the p99.9 difference change by change.',
      'You can trace a packet from the wire to your handler and name every buffer it crossed.',
      'Every timestamp you take has a known clock domain and a known accuracy.',
    ],
  },
  {
    id: 'p4',
    ordinal: 4,
    title: 'Market data: protocols, sequencing and books',
    effort: '80–160 hours',
    intent: 'Turn packets into market meaning — sequences, sessions, gaps, books and replay semantics.',
    whyHere:
      'Now that you can move bytes predictably, the hard problems become semantic. Correctness under loss and restart matters more here than nanoseconds.',
    topics: ['microstructure', 'market-data', 'md-transport', 'md-recovery', 'md-book'],
    problems: [
      'multicast-gap-detection',
      'ab-arbitration',
      'snapshot-join',
      'book-reconstruction',
      'book-structure-shootout',
    ],
    projects: ['packet-lab', 'book-engine'],
    exitCriteria: [
      'You can build a book from a real capture and prove it matched the exchange throughout.',
      'You can join a feed mid-session and reach a correct book.',
      'You can read an exchange spec and implement from it directly.',
    ],
  },
  {
    id: 'p5',
    ordinal: 5,
    title: 'Closing the trading loop',
    effort: '160–240 hours',
    intent: 'Assemble feed handling, order entry, risk and safety into one execution plant.',
    whyHere:
      'The individual pieces exist. This phase is about the seams between them — sessions, throttles, kill switches and the states nobody designed for.',
    topics: ['execution', 'ex-protocols', 'ex-session', 'ex-risk', 'ex-control', 'reliability', 'md-normalize'],
    problems: [
      'feed-normalization',
      'gateway-session-machine',
      'pretrade-risk-hotpath',
      'throttle-compliance',
      'killswitch-control',
      'warm-restart-recon',
      'open-burst-backpressure',
      'tick-to-trade-wire',
    ],
    projects: ['feed-handler', 'order-gateway', 'risk-engine'],
    exitCriteria: [
      'You can describe a realistic path from market data intake to order submission and quote its tick-to-trade distribution, measured at the wire.',
      'You can kill the system at any point and describe exactly what state it lands in.',
      'You can restart any component mid-session and reconcile automatically.',
    ],
  },
  {
    id: 'p6',
    ordinal: 6,
    title: 'The surrounding plant',
    effort: 'Ongoing',
    intent: 'Build the capture, replay, simulation and analytics systems the fast path depends on.',
    whyHere:
      'Replay and analytics are what make everything before this debuggable and improvable. They are also the half of the field most people skip.',
    topics: ['quant-infra', 'qi-capture', 'qi-replay', 'qi-analytics'],
    problems: ['historical-capture', 'deterministic-replay', 'execution-timeline'],
    projects: ['data-plant', 'replay-sim', 'analytics-backend'],
    exitCriteria: [
      'You can reproduce a production incident locally, exactly.',
      'You can prove a refactor changed nothing by replay-diffing a full session.',
      'You can attribute a missed trade to a specific stage with evidence.',
    ],
  },
  {
    id: 'p7',
    ordinal: 7,
    title: 'Frontier and research serving',
    effort: 'Ongoing, optional',
    intent: 'Enter kernel bypass and hardware acceleration on evidence, and serve research at scale.',
    whyHere:
      'Last on purpose. Bypass adopted before you can characterise the kernel path leaves you with a harder system and no idea what bought the improvement.',
    topics: ['frontier', 'fr-bypass', 'fr-hardware', 'qi-serving'],
    problems: ['kernel-bypass-lab', 'research-production-skew', 'hardware-software-boundary'],
    projects: ['bypass-lab'],
    exitCriteria: [
      'You can state what bypass buys on your workload, from your own controlled measurement.',
      'You can argue honestly against adopting it as well as for it.',
    ],
  },
];
