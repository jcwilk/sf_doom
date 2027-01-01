import * as path from 'path';
import * as fs from 'fs';
import type { PlaytestSummary, ScenarioRunResult } from './types.ts';
import { playtestArtifactRoot } from './paths.ts';

const ARTIFACT_ROOT = playtestArtifactRoot();

export function writeSummary(runs: ScenarioRunResult[]): PlaytestSummary {
  const summary: PlaytestSummary = {
    generatedAt: new Date().toISOString(),
    pass: runs.every((r) => r.pass),
    runs,
  };
  fs.mkdirSync(ARTIFACT_ROOT, { recursive: true });
  const jsonPath = path.join(ARTIFACT_ROOT, 'summary.json');
  const mdPath = path.join(ARTIFACT_ROOT, 'summary.md');
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2));
  fs.writeFileSync(mdPath, formatMarkdown(summary));
  return summary;
}

function formatMarkdown(s: PlaytestSummary): string {
  const lines: string[] = [
    `# SF Doom playtest summary`,
    ``,
    `Generated: ${s.generatedAt}`,
    ``,
    `**Overall:** ${s.pass ? 'PASS' : 'FAIL'}`,
    ``,
    `| Viewport | Scenario | Result | Missing events |`,
    `|----------|----------|--------|------------------|`,
  ];
  for (const r of s.runs) {
    const miss = r.missingEvents.length ? r.missingEvents.join(', ') : '—';
    lines.push(`| ${r.viewportId} | ${r.scenarioId} | ${r.pass ? 'PASS' : 'FAIL'} | ${miss} |`);
  }
  lines.push('', '## Screenshots', '');
  for (const r of s.runs) {
    for (const sh of r.screenshots) {
      lines.push(`- **${r.viewportId}/${r.scenarioId}** \`${sh.name}\`: ${sh.path}`);
    }
  }
  lines.push('', '## Errors', '');
  for (const r of s.runs) {
    if (r.error) lines.push(`- ${r.viewportId}/${r.scenarioId}: ${r.error}`);
  }
  return lines.join('\n');
}