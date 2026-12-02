import { describe, expect, it } from 'vitest';
import { highlight, languageOf, MAX_LINES, splitLines } from './highlight.ts';

describe('languageOf', () => {
  it('picks the language by extension, Markdown for Spec Kit artifacts, and nothing for unknown ones', () => {
    expect(languageOf('internal/server/router.go')).toBe('go');
    expect(languageOf('src/Relego.Core/Contracts/SyncRequest.cs')).toBe('csharp');
    expect(languageOf('apps/web/src/lib/Dashboard.svelte')).toBe('xml');
    expect(languageOf('a/b.TSX')).toBe('typescript');
    expect(languageOf('specs/001-x/spec.md')).toBe('markdown');
    expect(languageOf('Makefile')).toBeNull();
    expect(languageOf('data.bin')).toBeNull();
  });
});

describe('splitLines', () => {
  it('closes and reopens spans that cross a newline, so every line is balanced', () => {
    const html = 'a <span class="hljs-comment">/* one\ntwo <span class="hljs-doctag">@x</span>\nthree */</span> b';
    expect(splitLines(html)).toEqual([
      'a <span class="hljs-comment">/* one</span>',
      '<span class="hljs-comment">two <span class="hljs-doctag">@x</span></span>',
      '<span class="hljs-comment">three */</span> b',
    ]);
  });

  it('keeps empty lines and entities', () => {
    expect(splitLines('x &lt; y\n\nz')).toEqual(['x &lt; y', '', 'z']);
  });
});

describe('highlight', () => {
  it('colors code, one balanced line per source line, with text escaped', async () => {
    const r = await highlight('a.go', 'package main\n\n// a <comment>\nfunc main() { s := "x" }');
    expect(r.language).toBe('go');
    expect(r.lines).toHaveLength(4);
    expect(r.lines[0]).toContain('<span class="hljs-keyword">package</span>');
    expect(r.lines[2]).toContain('hljs-comment');
    expect(r.lines[2]).toContain('&lt;comment&gt;');
    expect(r.lines[3]).toContain('hljs-string');
  });

  it('shows unknown languages and very large files as escaped plain text', async () => {
    const plain = await highlight('Makefile', 'all: <b>');
    expect(plain).toEqual({ language: null, lines: ['all: &lt;b&gt;'] });
    const big = await highlight('a.ts', 'const x = 1;\n'.repeat(MAX_LINES + 1));
    expect(big.language).toBeNull();
    expect(big.lines[0]).toBe('const x = 1;');
  });
});
