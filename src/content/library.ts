import type { Work } from './types';

/* ---------------------------------------------------------------------------
   The library.

   Works are declared here whether or not you actually hold the file yet. The
   `file` path is where the app will look under `public/resources/`; the
   generated manifest decides at runtime whether it exists. Until then every
   citation renders as a muted chip with a `source` link, so the roadmap reads
   correctly against an empty resources folder.

   `pageOffset` is printedPage -> pdfPage. Set it once per work after you scan
   or download the PDF: open the file, find the PDF page showing printed page 1,
   and pageOffset is (pdfPage - 1). Citations elsewhere always use the printed
   page number.
--------------------------------------------------------------------------- */

export const works: Work[] = [
  /* ---------------------------------------------------------------- books -- */
  {
    id: 'williams-concurrency',
    kind: 'book',
    title: 'C++ Concurrency in Action (2nd ed.)',
    author: 'Anthony Williams',
    year: 2019,
    file: 'books/williams-cpp-concurrency-in-action-2e.pdf',
    source: 'https://www.manning.com/books/c-plus-plus-concurrency-in-action-second-edition',
    // Verified: 5/5 folio samples agree. printed = pdf - 23.
    pageOffset: 23,
    note: 'The memory-model chapters (5, 7) are the ones you will re-read most.',
  },
  {
    id: 'ostep',
    kind: 'book',
    title: 'Operating Systems: Three Easy Pieces',
    author: 'Remzi & Andrea Arpaci-Dusseau',
    year: 2018,
    file: 'books/ostep-three-easy-pieces.pdf',
    source: 'https://pages.cs.wisc.edu/~remzi/OSTEP/',
    // Verified against folios on pdf pages 40/165/205/300/421/500 — all agree.
    pageOffset: 36,
    note:
      'Free from the authors. The clearest explanation of virtualisation, concurrency and persistence ' +
      'anywhere; read it alongside Kerrisk, which is the reference rather than the explanation.',
  },
  {
    id: 'kerrisk-tlpi',
    kind: 'book',
    title: 'The Linux Programming Interface',
    author: 'Michael Kerrisk',
    year: 2010,
    file: 'books/kerrisk-tlpi.pdf',
    source: 'https://man7.org/tlpi/',
    // Detected unanimously from 10 sampled pages by `npm run outline -- kerrisk-tlpi --offset`.
    pageOffset: 44,
    note: 'Reference, not a cover-to-cover read. Predates io_uring and modern NIC offloads.',
  },
  {
    id: 'gregg-sysperf',
    kind: 'book',
    title: 'Systems Performance (2nd ed.)',
    author: 'Brendan Gregg',
    year: 2020,
    file: 'books/gregg-systems-performance-2e.pdf',
    source: 'https://www.brendangregg.com/systems-performance-2nd-edition-book.html',
  },
  {
    id: 'gregg-bpf',
    kind: 'book',
    title: 'BPF Performance Tools',
    author: 'Brendan Gregg',
    year: 2019,
    file: 'books/gregg-bpf-performance-tools.pdf',
    source: 'https://www.brendangregg.com/bpf-performance-tools-book.html',
  },
  {
    id: 'stevens-tcpip1',
    kind: 'book',
    title: 'TCP/IP Illustrated, Volume 1 (2nd ed.)',
    author: 'Fall & Stevens',
    year: 2011,
    file: 'books/stevens-tcpip-illustrated-v1-2e.pdf',
    source: 'https://www.pearson.com/en-us/subject-catalog/p/tcpip-illustrated-volume-1/P200000009291',
    // 1059 PDF pages against 1000 printed; ch. 1 opens on PDF page 40.
    // Detected unanimously from 13 sampled pages by `npm run outline -- stevens-tcpip1 --offset`.
    pageOffset: 39,
  },
  {
    id: 'stevens-unp1',
    kind: 'book',
    title: 'UNIX Network Programming, Volume 1 (3rd ed.)',
    author: 'Stevens, Fenner & Rudoff',
    year: 2003,
    file: 'books/stevens-unp-v1-3e.pdf',
    source: 'http://www.unpbook.com/',
    note: 'Chapters 21–22 on multicast and datagram sockets remain the clearest treatment.',
  },
  {
    id: 'csapp',
    kind: 'book',
    title: "Computer Systems: A Programmer's Perspective (3rd ed.)",
    author: "Bryant & O'Hallaron",
    year: 2015,
    file: 'books/csapp-3e.pdf',
    source: 'https://csapp.cs.cmu.edu/',
  },
  {
    id: 'harris-trading-exchanges',
    kind: 'book',
    title: 'Trading and Exchanges: Market Microstructure for Practitioners',
    author: 'Larry Harris',
    year: 2002,
    file: 'books/harris-trading-and-exchanges.pdf',
    source: 'https://global.oup.com/academic/product/trading-and-exchanges-9780195144703',
    note: 'Economics of market structure, not the wire format. Read it for why the protocols look the way they do.',
  },
  {
    id: 'ohara-microstructure',
    kind: 'book',
    title: 'Market Microstructure Theory',
    author: "Maureen O'Hara",
    year: 1995,
    file: 'books/ohara-market-microstructure-theory.pdf',
    source: 'https://www.wiley.com/en-us/Market+Microstructure+Theory-p-978155786361',
  },
  {
    id: 'aldridge-hft',
    kind: 'book',
    title: 'High-Frequency Trading (2nd ed.)',
    author: 'Irene Aldridge',
    year: 2013,
    file: 'books/aldridge-high-frequency-trading-2e.pdf',
    source: 'https://www.wiley.com/en-us/High+Frequency+Trading',
    note: 'Strategy-side context. Thin on systems engineering — read it for vocabulary.',
  },
  {
    id: 'fowler-cpu-caches',
    kind: 'book',
    title: 'Optimized C++',
    author: 'Kurt Guntheroth',
    year: 2016,
    file: 'books/guntheroth-optimized-cpp.pdf',
    source: 'https://www.oreilly.com/library/view/optimized-c/9781491922057/',
  },

  /* --------------------------------------------------------------- papers -- */
  {
    id: 'bilokon-cpp-patterns',
    kind: 'paper',
    title: 'C++ Design Patterns for Low-latency Applications Including High-frequency Trading',
    author: 'Paul Bilokon & Burak Gunduz',
    year: 2023,
    file: 'papers/bilokon-gunduz-cpp-design-patterns-low-latency.pdf',
    source: 'https://arxiv.org/abs/2309.04259',
    // Preprint with no front matter — printed page 1 is PDF page 1.
    pageOffset: 0,
    note:
      'arXiv:2309.04259, Imperial College London, 50pp. Unusual and valuable: an academic paper that ' +
      'statistically benchmarks low-latency C++ techniques rather than asserting them, precisely because ' +
      'the industry knowledge is normally locked behind confidentiality. Cache warming and constexpr ' +
      'produced the largest measured gains. §5 implements the Disruptor pattern in C++ and compares it ' +
      'against conventional queues. Read §3 (p.10–24) as a catalogue of the trunk techniques applied.',
  },
  {
    id: 'drepper-memory',
    kind: 'paper',
    title: 'What Every Programmer Should Know About Memory',
    author: 'Ulrich Drepper',
    year: 2007,
    file: 'papers/drepper-what-every-programmer-should-know-about-memory.pdf',
    source: 'https://people.freebsd.org/~lstewart/articles/cpumemory.pdf',
    note: 'Freely available. Dated on specific numbers, still the best mental model of the hierarchy.',
  },
  {
    id: 'agner-optimizing-cpp',
    kind: 'paper',
    title: 'Optimizing software in C++',
    author: 'Agner Fog',
    file: 'papers/agner-optimizing-cpp.pdf',
    source: 'https://www.agner.org/optimize/optimizing_cpp.pdf',
  },
  {
    id: 'agner-microarch',
    kind: 'paper',
    title: 'The microarchitecture of Intel, AMD and VIA CPUs',
    author: 'Agner Fog',
    file: 'papers/agner-microarchitecture.pdf',
    source: 'https://www.agner.org/optimize/microarchitecture.pdf',
  },
  {
    id: 'agner-instruction-tables',
    kind: 'paper',
    title: 'Instruction tables (latency, throughput, µops)',
    author: 'Agner Fog',
    file: 'papers/agner-instruction-tables.pdf',
    source: 'https://www.agner.org/optimize/instruction_tables.pdf',
  },
  {
    id: 'intel-optimization',
    kind: 'paper',
    title: 'Intel 64 and IA-32 Architectures Optimization Reference Manual',
    author: 'Intel',
    file: 'papers/intel-optimization-reference-manual.pdf',
    source: 'https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html',
  },
  {
    id: 'intel-sdm-vol3',
    kind: 'paper',
    title: 'Intel SDM Volume 3: System Programming Guide',
    author: 'Intel',
    file: 'papers/intel-sdm-vol3.pdf',
    source: 'https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html',
    note: 'Chapter 17 covers the TSC and invariant TSC semantics.',
  },
  {
    id: 'lamport-seqlock',
    kind: 'paper',
    title: 'Concurrent Reading and Writing',
    author: 'Leslie Lamport',
    year: 1977,
    file: 'papers/lamport-concurrent-reading-and-writing.pdf',
    source: 'https://lamport.azurewebsites.net/pubs/pubs.html#concurrent-reading',
    note: 'The ancestor of the seqlock.',
  },
  {
    id: 'lynch-hdrhistogram',
    kind: 'talk',
    title: 'How NOT to Measure Latency',
    author: 'Gil Tene',
    file: 'papers/tene-how-not-to-measure-latency.pdf',
    source: 'https://www.youtube.com/watch?v=lJ8ydIuPFeU',
    note: 'Where coordinated omission comes from. Watch it before you trust any latency number.',
  },
  {
    id: 'mckenney-memory-barriers',
    kind: 'paper',
    title: 'Memory Barriers: a Hardware View for Software Hackers',
    author: 'Paul E. McKenney',
    file: 'papers/mckenney-memory-barriers.pdf',
    source: 'http://www.rdrop.com/users/paulmck/scalability/paper/whymb.2010.07.23a.pdf',
  },
  {
    id: 'mckenney-perfbook',
    kind: 'book',
    title: 'Is Parallel Programming Hard, And, If So, What Can You Do About It?',
    author: 'Paul E. McKenney',
    file: 'books/mckenney-perfbook.pdf',
    source: 'https://mirrors.edge.kernel.org/pub/linux/kernel/people/paulmck/perfbook/perfbook.html',
    note: 'Free. The definitive treatment of why lock-free is harder than it looks.',
  },
  {
    id: 'menon-linux-net-stack',
    kind: 'paper',
    title: 'Understanding the Linux Network Stack (packet path reference)',
    file: 'papers/linux-network-stack-packet-path.pdf',
    source: 'https://blog.packagecloud.io/monitoring-tuning-linux-networking-stack-receiving-data/',
  },

  /* ---------------------------------------------------------------- specs -- */
  {
    id: 'nasdaq-itch',
    kind: 'spec',
    title: 'Nasdaq TotalView-ITCH 5.0',
    file: 'specs/nasdaq-totalview-itch-5.0.pdf',
    source: 'https://www.nasdaqtrader.com/content/technicalsupport/specifications/dataproducts/NQTVITCHspecification.pdf',
    note: 'Market data. Full order-by-order depth — the canonical MBO feed to learn on.',
  },
  {
    id: 'nasdaq-ouch',
    kind: 'spec',
    title: 'Nasdaq OUCH 5.0',
    file: 'specs/nasdaq-ouch-5.0.pdf',
    source: 'https://www.nasdaqtrader.com/content/technicalsupport/specifications/TradingProducts/OUCH5.0.pdf',
    note: 'Order entry. Note this is a different protocol from ITCH in both direction and purpose.',
  },
  {
    id: 'nasdaq-moldudp64',
    kind: 'spec',
    title: 'MoldUDP64',
    file: 'specs/nasdaq-moldudp64.pdf',
    source: 'https://www.nasdaqtrader.com/content/technicalsupport/specifications/dataproducts/moldudp64.pdf',
    note: 'The multicast transport wrapper that actually carries ITCH. Sequencing lives here, not in ITCH.',
  },
  {
    id: 'nasdaq-soupbintcp',
    kind: 'spec',
    title: 'SoupBinTCP',
    file: 'specs/nasdaq-soupbintcp.pdf',
    source: 'https://www.nasdaqtrader.com/content/technicalsupport/specifications/dataproducts/soupbintcp.pdf',
    note: 'The TCP session wrapper under OUCH. Login, sequenced data, heartbeats, end-of-session.',
  },
  {
    id: 'nasdaq-glimpse',
    kind: 'spec',
    title: 'Nasdaq GLIMPSE',
    file: 'specs/nasdaq-glimpse.pdf',
    source: 'https://www.nasdaqtrader.com/content/technicalsupport/specifications/dataproducts/glimpse.pdf',
    note: 'The snapshot service you use to join a MoldUDP64 stream mid-session.',
  },
  {
    id: 'cme-mdp3',
    kind: 'spec',
    title: 'CME MDP 3.0 (Market Data Platform)',
    file: 'specs/cme-mdp-3.0.pdf',
    source: 'https://www.cmegroup.com/confluence/display/EPICSANDBOX/CME+MDP+3.0+Market+Data',
    note: 'SBE-encoded, MBP with an MBO overlay, A/B redundant feeds, separate snapshot channel.',
  },
  {
    id: 'cme-ilink3',
    kind: 'spec',
    title: 'CME iLink 3 (binary order entry)',
    file: 'specs/cme-ilink3.pdf',
    source: 'https://www.cmegroup.com/confluence/display/EPICSANDBOX/iLink+3',
    note: 'SBE-encoded order entry. This, not FIX tag-value, is the latency-sensitive path.',
  },
  {
    id: 'fix-sbe',
    kind: 'spec',
    title: 'FIX Simple Binary Encoding (SBE) v1.0',
    file: 'specs/fix-sbe-1.0.pdf',
    source: 'https://www.fixtrading.org/standards/sbe/',
    note: 'The encoding standard behind CME MDP 3.0 and iLink 3. Fixed-length, zero-copy by design.',
  },
  {
    id: 'fix-protocol',
    kind: 'spec',
    title: 'FIX 4.4 / 5.0 protocol specification',
    file: 'specs/fix-4.4.pdf',
    source: 'https://www.fixtrading.org/standards/',
    note: 'Session semantics literacy. Tag-value FIX is not what a latency-sensitive path runs on.',
  },
  {
    id: 'sec-15c3-5',
    kind: 'spec',
    title: 'SEC Rule 15c3-5 — Risk Management Controls for Market Access',
    file: 'specs/sec-rule-15c3-5.pdf',
    source: 'https://www.sec.gov/rules/final/2010/34-63241.pdf',
    note: 'The legal reason pre-trade risk sits inline and cannot be bypassed for speed.',
  },
  {
    id: 'ieee-1588',
    kind: 'spec',
    title: 'IEEE 1588-2019 (PTP) — overview material',
    file: 'specs/ieee-1588-ptp-overview.pdf',
    source: 'https://standards.ieee.org/ieee/1588/6825/',
  },
  {
    id: 'onload-userguide',
    kind: 'docs',
    title: 'Onload User Guide (Solarflare / AMD)',
    file: 'specs/onload-user-guide.pdf',
    source: 'https://docs.amd.com/v/u/en-US/UG1586-onload-user',
    note: 'Kernel-bypass sockets without code changes. Read alongside the ef_vi guide.',
  },
  {
    id: 'efvi-userguide',
    kind: 'docs',
    title: 'ef_vi User Guide',
    file: 'specs/ef_vi-user-guide.pdf',
    source: 'https://docs.amd.com/v/u/en-US/UG1587-ef-vi-user',
    note: 'The low-level layer under Onload. This is what the tick-to-trade numbers are quoted against.',
  },
  {
    id: 'dpdk-prog-guide',
    kind: 'docs',
    title: 'DPDK Programmer’s Guide',
    file: 'specs/dpdk-programmers-guide.pdf',
    source: 'https://doc.dpdk.org/guides/prog_guide/',
  },
];
