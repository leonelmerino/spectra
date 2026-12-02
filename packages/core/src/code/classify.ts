import { isIgnoredPath } from '../sources/source.ts';

const MAX_CODE_BYTES = 1_000_000;

const CODE_EXTENSIONS = new Set([
  'ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'svelte', 'vue', 'astro',
  'go', 'py', 'java', 'kt', 'kts', 'scala', 'swift', 'm', 'mm', 'rb', 'rs', 'dart',
  'c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'cs', 'fs', 'vb', 'php', 'ex', 'exs', 'erl', 'clj', 'lua',
  'html', 'htm', 'cshtml', 'razor', 'css', 'scss', 'sass', 'less',
  'sql', 'sh', 'bash', 'zsh', 'ps1', 'psm1',
]);

const EXCLUDED_DIRS = new Set([
  'node_modules', 'dist', 'build', 'out', 'bin', 'obj', 'target', 'vendor', 'coverage', '__pycache__',
]);

/** Whether a repository path counts as a code column in the matrix (FR-015). */
export function isCodeFile(path: string, size: number): boolean {
  if (size > MAX_CODE_BYTES || isIgnoredPath(path)) return false;
  const segments = path.split('/');
  if (segments[0] === 'specs') return false;
  if (segments.slice(0, -1).some((s) => EXCLUDED_DIRS.has(s))) return false;
  const name = segments.at(-1)!.toLowerCase();
  if (/\.min\.(js|css)$/.test(name)) return false;
  const dot = name.lastIndexOf('.');
  return dot > 0 && CODE_EXTENSIONS.has(name.slice(dot + 1));
}

const TEST_DIRS = new Set(['test', 'tests', '__tests__', 'e2e', 'testing']);
const TEST_NAME = [
  /_test\.go$/i, // Go
  /\.(test|spec|e2e)\.[a-z0-9]+$/i, // JS/TS and others
  /^test[_-].+\.[a-z0-9]+$/i, // test_x.py, test-x.js
  /_test\.py$/i,
  /(Test|Tests|Spec)\.(java|kt|kts|cs|scala|swift)$/, // Java, Kotlin, C#, Scala, Swift
];

/** Whether a code file is a test, by path conventions (feature 008, Clarifications). */
export function isTestPath(path: string): boolean {
  const segments = path.split('/');
  if (segments[0] === 'specs') return false;
  const dirs = segments.slice(0, -1);
  if (dirs.some((d) => TEST_DIRS.has(d.toLowerCase()) || /\.Tests?$/i.test(d))) return true;
  const name = segments.at(-1)!;
  return TEST_NAME.some((re) => re.test(name));
}
