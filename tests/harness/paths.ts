import * as path from 'path';

/** Override in CI with PLAYTEST_ARTIFACT_DIR (relative or absolute). */
export function playtestArtifactRoot(): string {
  const env = process.env.PLAYTEST_ARTIFACT_DIR;
  if (env) return path.isAbsolute(env) ? env : path.join(process.cwd(), env);
  return path.join(process.cwd(), 'out', 'playtest');
}