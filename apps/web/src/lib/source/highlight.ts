// Syntax highlighting for the source viewer (feature 006).

/** Over these limits the viewer shows plain text (006 FR-005). */
export const MAX_LINES = 2000;
export const MAX_CHARS = 200_000;

const BY_EXTENSION: Record<string, string> = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
  ts: 'typescript', tsx: 'typescript', mts: 'typescript', cts: 'typescript',
  html: 'xml', htm: 'xml', xml: 'xml', svg: 'xml', svelte: 'xml', vue: 'xml', astro: 'xml', cshtml: 'xml', razor: 'xml', csproj: 'xml',
  css: 'css', scss: 'scss', sass: 'scss', less: 'less',
  go: 'go', cs: 'csharp', py: 'python', java: 'java', kt: 'kotlin', kts: 'kotlin', swift: 'swift', rb: 'ruby', rs: 'rust', php: 'php',
  c: 'c', h: 'c', cc: 'cpp', cpp: 'cpp', cxx: 'cpp', hpp: 'cpp', m: 'c', mm: 'cpp',
  sql: 'sql', sh: 'bash', bash: 'bash', zsh: 'bash', ps1: 'powershell', psm1: 'powershell',
  json: 'json', yaml: 'yaml', yml: 'yaml', md: 'markdown', markdown: 'markdown', toml: 'ini', ini: 'ini',
};

/** The highlight.js language for a path, by extension; null when Spectra does not color it. */
export function languageOf(path: string): string | null {
  const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
  const dot = name.lastIndexOf('.');
  return dot > 0 ? (BY_EXTENSION[name.slice(dot + 1)] ?? null) : null;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Splits highlighted HTML into lines, closing the spans open at each newline and reopening them on the next line (006 FR-006). */
export function splitLines(html: string): string[] {
  const lines: string[] = [];
  const open: string[] = [];
  let line = '';
  for (const tok of html.match(/<span[^>]*>|<\/span>|\n|[^<\n]+|</g) ?? []) {
    if (tok === '\n') {
      lines.push(line + '</span>'.repeat(open.length));
      line = open.join('');
    } else if (tok.startsWith('<span')) {
      open.push(tok);
      line += tok;
    } else if (tok === '</span>') {
      open.pop();
      line += tok;
    } else {
      line += tok;
    }
  }
  lines.push(line);
  return lines;
}

export interface Highlighted {
  /** The language used, or null for plain text */
  language: string | null;
  /** One HTML string per source line, text escaped */
  lines: string[];
}

/** Colors a file by its extension. highlight.js is loaded on the first call (006 FR-007). */
export async function highlight(path: string, text: string): Promise<Highlighted> {
  const language = languageOf(path);
  const lineCount = text.split('\n').length;
  if (!language || lineCount > MAX_LINES || text.length > MAX_CHARS) {
    return { language: null, lines: text.split(/\r?\n/).map(escapeHtml) };
  }
  const { default: hljs } = await import('./hljs.ts');
  const html = hljs.highlight(text.replace(/\r\n/g, '\n'), { language, ignoreIllegals: true }).value;
  return { language, lines: splitLines(html) };
}
