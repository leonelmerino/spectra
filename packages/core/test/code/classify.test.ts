import { describe, expect, it } from 'vitest';
import { isCodeFile, isTestPath } from '../../src/code/classify.ts';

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

describe('isTestPath (008 FR-001)', () => {
  it('recognizes test folders and test file names across languages', () => {
    for (const p of [
      'tests/integration/auth_integration_test.go', 'internal/server/router_test.go', 'src/Relego.Tests/Api/SyncTests.cs',
      'src/relego.web/tests/app.test.js', 'apps/web/e2e/overlap.spec.ts', 'src/__tests__/a.ts', 'apps/web/src/lib/Matrix.test.ts',
      'backend/test-performance.js', 'pkg/test_parser.py', 'pkg/parser_test.py', 'src/main/java/AppTest.java', 'app/UserSpec.scala',
      'src/relego.extension/tests/fixtures/us/page.html',
    ]) expect(isTestPath(p), p).toBe(true);
  });

  it('leaves code whose name only mentions tests, and Spec Kit specs', () => {
    for (const p of [
      'src/Relego.Core/Contracts/DeliveryTestRequest.cs', 'src/Relego.Core/Contracts/TestEmailRequest.cs', 'src/relego.extension/vitest.config.ts',
      'packages/core/src/speckit/spec-parser.ts', 'apps/web/src/lib/SpecPanel.svelte', 'specs/001-x/tests/a.ts', 'internal/testing.go',
    ]) expect(isTestPath(p), p).toBe(false);
  });
});

describe.each([
  ['relego', 134],
  ['paper-repo', 3],
  ['product-api', 13],
] as const)('SC-001: test files of %s, reviewed by hand', (name, count) => {
  it(`are ${count}`, async () => {
    const { fixtureSource } = await import('../helpers/fs-source.ts');
    const files = (await fixtureSource(name).list()).filter((f) => isCodeFile(f.path, f.size)).map((f) => f.path);
    expect(files.filter(isTestPath)).toHaveLength(count);
  });
});
