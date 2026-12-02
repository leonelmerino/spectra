import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/analyze.ts';
import { goDependencies } from '../../src/deps/go.ts';
import { fixtureSource } from '../helpers/fs-source.ts';

const goMod = { path: 'go.mod', content: 'module example.com/app\n\ngo 1.22\n' };

describe('goDependencies', () => {
  const code = [
    {
      path: 'internal/handlers/category.go',
      content: [
        'package handlers',
        '',
        'import (',
        '\t"net/http"',
        '\tsvc "example.com/app/internal/services"',
        '\t"example.com/app/internal/models"',
        ')',
        '',
        'func Create(w http.ResponseWriter) { svc.NewCategoryService(); _ = models.Thing }',
      ].join('\n'),
    },
    { path: 'internal/services/category.go', content: 'package services\n\nfunc NewCategoryService() *CategoryService { return nil }\n\ntype CategoryService struct{}' },
    { path: 'internal/services/product.go', content: 'package services\n\nfunc NewProductService() {}' },
    { path: 'internal/services/category_test.go', content: 'package services\n\nfunc TestX() { NewCategoryService() }' },
    { path: 'internal/models/a.go', content: 'package models\n\nvar Other = 1' },
    { path: 'internal/models/b.go', content: 'package models\n\nconst (\n\tUnused = 2\n)' },
  ];

  it('links to the package files that declare the identifiers the importer uses', () => {
    const links = goDependencies(code, [goMod]);
    const pairs = links.map((l) => [l.from, l.to, l.matched]);
    expect(pairs).toContainEqual(['file:internal/handlers/category.go', 'file:internal/services/category.go', ['NewCategoryService']]);
    expect(pairs.some(([, to]) => to === 'file:internal/services/product.go')).toBe(false);
    expect(pairs.some(([, to]) => String(to).endsWith('_test.go'))).toBe(false);
  });

  it('links to every non-test file of the package when no used identifier is found, and ignores outside modules', () => {
    const links = goDependencies(code, [goMod]).filter((l) => l.to.includes('/models/'));
    expect(links.map((l) => l.to).sort()).toEqual(['file:internal/models/a.go', 'file:internal/models/b.go']);
    expect(links[0]!.evidence[0]).toMatchObject({ path: 'internal/handlers/category.go', line: 6 });
  });

  it('finds product-api handler → service dependencies', async () => {
    const g = await analyze(fixtureSource('product-api'));
    const deps = g.links.filter((l) => l.kind === 'imports').map((l) => `${l.from} -> ${l.to}`);
    expect(deps).toContain('file:internal/handlers/category_handler.go -> file:internal/services/category_service.go');
  });
});
