import { describe, expect, it } from 'vitest';
import { isCodeFile } from '../../src/code/classify.ts';

describe('isCodeFile', () => {
  it.each([
    'src/Relego.Server/Program.cs',
    'backend/src/services/storage.js',
    'internal/handlers/category_handler.go',
    'apps/web/src/App.svelte',
    'src/landing/index.html',
    'frontend/src/styles/main.css',
    'internal/db/schema.sql',
    'install.sh',
    'install.ps1',
    'src/relego.web/Pages/Index.cshtml',
    'tests/unit/http_contract_test.go',
  ])('counts %s as code', (p) => {
    expect(isCodeFile(p, 1000)).toBe(true);
  });

  it.each([
    ['specs/001-x/spec.md', 'spec artifacts'],
    ['README.md', 'markdown'],
    ['package-lock.json', 'lockfile'],
    ['pnpm-lock.yaml', 'lockfile'],
    ['go.sum', 'lockfile'],
    ['docs/assets/logo.png', 'binary'],
    ['.github/workflows/ci.yml', 'dot-folder'],
    ['.agents/skills/x/run.sh', 'dot-folder'],
    ['web/node_modules/x/index.js', 'dependencies'],
    ['apps/web/dist/assets/index.js', 'build output'],
    ['src/Relego.Server/bin/Debug/app.cs', 'build output'],
    ['src/Relego.Server/obj/x.cs', 'build output'],
    ['vendor/lib.go', 'vendored'],
    ['static/jquery.min.js', 'minified'],
    ['src/Relego.Server/Relego.Server.csproj', 'project file'],
  ])('excludes %s (%s)', (p) => {
    expect(isCodeFile(p, 1000)).toBe(false);
  });

  it('excludes files over 1 MB', () => {
    expect(isCodeFile('src/huge.ts', 1_000_001)).toBe(false);
  });
});
