#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   Runs the content validator from the command line.

   src/content/index.ts throws on module load in dev, which is what you want
   while editing — but that only fires when the page is opened. This loads the
   same module through Vite (so the `@/` alias and extensionless imports resolve
   exactly as they do in the app) and reports before you ever start the server.

   Usage: npm run check
--------------------------------------------------------------------------- */

import { createServer } from 'vite';

const server = await createServer({
  configFile: 'vite.config.ts',
  server: { middlewareMode: true },
  logLevel: 'error',
  appType: 'custom',
});

try {
  const mod = await server.ssrLoadModule('/src/content/index.ts');
  const { content, contentErrors } = mod;

  if (contentErrors.length > 0) {
    console.error(`\n✗ content validation failed (${contentErrors.length}):`);
    for (const e of contentErrors) console.error(`  - ${e}`);
    process.exitCode = 1;
  } else {
    const crossEdges = content.problems.reduce((n, p) => n + p.exercises.length, 0);
    const multiTopic = content.problems.filter((p) => p.exercises.length >= 3).length;
    const citations = [...content.citationsByWork.values()].reduce((n, c) => n + c.length, 0);
    const orphanWorks = content.works.filter((w) => !content.citationsByWork.has(w.id));

    console.log('✓ content valid');
    console.log(`  topics       ${content.topics.length}`);
    console.log(`  problems     ${content.problems.length}`);
    console.log(`  projects     ${content.projects.length}`);
    console.log(`  phases       ${content.phases.length}`);
    console.log(`  works        ${content.works.length}`);
    console.log(`  cross-edges  ${crossEdges}  (problem → topic)`);
    console.log(`  citations    ${citations}`);
    console.log(`  problems touching 3+ topics: ${multiTopic}`);

    if (orphanWorks.length > 0) {
      console.log(`\n  note: ${orphanWorks.length} work(s) declared but never cited:`);
      for (const w of orphanWorks) console.log(`    · ${w.id} — ${w.title}`);
    }
  }
} catch (err) {
  // The dev-mode validator throws; its message already lists every problem.
  console.error(`\n✗ ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
} finally {
  await server.close();
}
