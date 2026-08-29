import type { Track } from './types';

export const tracks: Track[] = [
  {
    id: 'trunk',
    title: 'Shared systems trunk',
    blurb:
      'The portable foundation. Everything an HFT systems engineer and a quant-infrastructure engineer both need, before either specialises.',
  },
  {
    id: 'market-data',
    title: 'Market-data systems',
    blurb:
      'Getting exchange data off the wire correctly and quickly: multicast transport, sequencing, arbitration, recovery, book construction, normalisation.',
  },
  {
    id: 'execution',
    title: 'Order entry and execution',
    blurb:
      'Sending orders and surviving the consequences: session state machines, native binary protocols, pre-trade risk, throttles, kill switches.',
  },
  {
    id: 'quant-infra',
    title: 'Quant infrastructure',
    blurb:
      'The plant around the fast path: capture, storage, deterministic replay, simulation, execution analytics, research-serving data systems.',
  },
  {
    id: 'frontier',
    title: 'Frontier',
    blurb:
      'Kernel bypass and hardware acceleration. Deliberately last — this is where you go once you can already explain what the kernel path is doing, not before.',
  },
];
