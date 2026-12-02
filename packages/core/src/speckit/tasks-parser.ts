import type { TraceNode, Unparsed } from '../model/graph.ts';

const TASK = /^\s*- \[([ xX])\] (T\d+[a-zA-Z]?)\b(.*)$/;
const CHECKBOX = /^\s*- \[[ xX]\]/;
const PHASE = /^##\s+(.*)$/;
const LEADING_TAGS = /^(\s*\[(?:P|US\d+)\])*\s*/;
const URL = /\b[a-z][a-z0-9+.-]*:\/\/\S+/gi;
const TOKEN = /(?:[\w.@-]*\/)*[\w.@-]*\{[^}\s]*\}[\w./@-]*|[\w./@-]+/g;
const EXT = /\.([A-Za-z0-9]{1,10})$/;

/** Extensions accepted for a bare file name (no folder) mentioned in a task. */
const FILE_EXTENSIONS = new Set([
  'ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'svelte', 'vue', 'astro', 'go', 'py', 'java',
  'kt', 'kts', 'scala', 'swift', 'rb', 'rs', 'dart', 'c', 'h', 'cc', 'cpp', 'hpp', 'cs', 'fs', 'vb',
  'php', 'ex', 'exs', 'lua', 'html', 'htm', 'cshtml', 'razor', 'css', 'scss', 'sass', 'less', 'sql',
  'sh', 'bash', 'ps1', 'md', 'json', 'yaml', 'yml', 'toml', 'xml', 'csproj', 'sln', 'slnx', 'props',
  'gradle', 'mod',
]);
/** Framework names that look like file names ("Node.js", "Vue.js"). */
const NOT_FILES = new Set(['node', 'express', 'vue', 'next', 'nuxt', 'react', 'three', 'chart', 'socket', 'angular', 'ember', 'alpine', 'backbone']);

export interface ParsedTasks {
  nodes: TraceNode[];
  unparsed: Unparsed[];
}

function expandBraces(token: string): string[] {
  const m = /\{([^}]*)\}/.exec(token);
  if (!m) return [token];
  const head = token.slice(0, m.index);
  const tail = token.slice(m.index + m[0].length);
  return m[1]!.split(',').flatMap((part) => expandBraces(head + part + tail));
}

/** File paths named in a task's text (explicit `touches` candidates). */
export function extractPaths(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.replace(URL, ' ').match(TOKEN) ?? []) {
    for (let p of expandBraces(raw)) {
      p = p.replace(/[.,:;]+$/, '');
      if (!p || p.startsWith('/') || p.includes('//')) continue;
      const ext = EXT.exec(p)?.[1];
      const slashes = p.split('/').length - 1;
      const ok =
        slashes > 0
          ? Boolean(ext) || p.endsWith('/') || slashes >= 2
          : Boolean(ext && FILE_EXTENSIONS.has(ext.toLowerCase()) && !NOT_FILES.has(p.slice(0, -ext.length - 1).toLowerCase()));
      if (ok && !out.includes(p)) out.push(p);
    }
  }
  return out;
}

/** Line-based, tolerant parser for a Spec Kit tasks.md. */
export function parseTasks(path: string, text: string, featureId: string): ParsedTasks {
  const nodes: TraceNode[] = [];
  const unparsed: Unparsed[] = [];
  const seen = new Set<string>();
  let phase: string | null = null;

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const ph = PHASE.exec(raw);
    if (ph) {
      phase = ph[1]!.trim();
      return;
    }
    const t = TASK.exec(raw);
    if (!t) {
      if (CHECKBOX.test(raw)) unparsed.push({ path, line, text: raw.trim(), reason: 'checkbox without a task id' });
      return;
    }
    const localId = t[2]!;
    if (seen.has(localId)) {
      unparsed.push({ path, line, text: raw.trim(), reason: `duplicate id ${localId}` });
      return;
    }
    seen.add(localId);
    const rest = t[3]!;
    const body = rest.replace(LEADING_TAGS, '').trim();
    nodes.push({
      id: `${featureId}/${localId}`,
      kind: 'task',
      featureId,
      label: localId,
      text: body,
      loc: { path, line },
      attrs: {
        done: t[1] !== ' ',
        parallel: /\[P\]/.test(rest),
        storyRef: /\[(US\d+)\]/.exec(rest)?.[1] ?? null,
        paths: extractPaths(body),
        phase,
      },
    });
  });

  return { nodes, unparsed };
}
