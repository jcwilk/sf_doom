#!/usr/bin/env npx tsx
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { SCENARIOS, getScenario } from '../scenarios/registry.ts';
import { runScenarioHeadless } from '../src/sim/runScenario.ts';
import { runScenarioRender } from '../src/sim/runScenarioBrowser.ts';
import { configureEventBus } from '../src/events/bus.ts';
import { EVENT_JSON_SCHEMA } from '../src/events/catalog.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outRoot = path.join(root, 'out', 'scenarios');

const scriptIdx = process.argv.findIndex((a) => a.endsWith('scenario-runner.ts'));
const args = scriptIdx >= 0 ? process.argv.slice(scriptIdx + 1) : process.argv.slice(2);
const headless = args.includes('--headless') || !args.includes('--render');
const seedFlag = args.findIndex((a) => a === '--seed');
const cliSeed = seedFlag >= 0 ? Number(args[seedFlag + 1]) : undefined;
const positional = args.filter((a, i) => {
  if (a.startsWith('--')) return false;
  if (seedFlag >= 0 && i === seedFlag + 1) return false;
  return true;
});
const target = positional[0] ?? 'all';

if (args.includes('--write-schema')) {
  fs.mkdirSync(path.join(root, 'scenarios'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'scenarios', 'event-schema.json'),
    JSON.stringify(EVENT_JSON_SCHEMA, null, 2),
  );
  console.log('Wrote scenarios/event-schema.json');
  process.exit(0);
}

const list = target === 'all' ? SCENARIOS : [getScenario(target)];

async function main() {
let exit = 0;
const summary: unknown[] = [];

for (const def of list) {
  const dir = path.join(outRoot, def.id);
  fs.mkdirSync(dir, { recursive: true });
  const jsonl: string[] = [];
  configureEventBus({
    jsonlSink: (line) => jsonl.push(line),
    echoConsole: false,
  });

  const scenario = cliSeed !== undefined ? { ...def, seed: cliSeed } : def;

  if (headless) {
    const result = runScenarioHeadless(scenario);
    fs.writeFileSync(path.join(dir, 'events.jsonl'), jsonl.join('\n'));
    fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(result, null, 2));
    summary.push(result);
    console.log(result.pass ? 'PASS' : 'FAIL', def.id, result);
    if (!result.pass) exit = 1;
  } else {
    const result = await runScenarioRender(scenario, root);
    fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(result, null, 2));
    summary.push(result);
    console.log(result.pass ? 'PASS' : 'FAIL', def.id, '(render)', result);
    if (!result.pass) exit = 1;
  }
}

fs.mkdirSync(outRoot, { recursive: true });
fs.writeFileSync(
  path.join(outRoot, 'summary.json'),
  JSON.stringify({ pass: exit === 0, runs: summary }, null, 2),
);
process.exit(exit);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});