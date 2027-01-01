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
  lines.push('', '## Layout / run errors', '');
  let anyDetail = false;
  for (const r of s.runs) {
    if (r.layoutErrors?.length) {
      anyDetail = true;
      lines.push(`- ${r.viewportId}/${r.scenarioId} layout: ${r.layoutErrors.join('; ')}`);
    }
    if (r.error) {
      anyDetail = true;
      lines.push(`- ${r.viewportId}/${r.scenarioId}: ${r.error}`);
    }
  }
  if (!anyDetail) lines.push('—');
  lines.push('', '## Key screenshots (post-start)', '');
  for (const r of s.runs) {
    const key = r.screenshots.find((s) => s.name.includes('post-start') || s.name === 'post-start');
    if (key) lines.push(`- ${r.viewportId}: ${key.path}`);
  }
  return lines.join('\n');
}