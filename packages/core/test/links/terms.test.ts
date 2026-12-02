import { describe, expect, it } from 'vitest';
import { codeRouteTerms, fileTerms, routeTerms, specTerms, words } from '../../src/links/terms.ts';

describe('words', () => {
  it('splits camelCase and snake_case, lowercases, singularizes and drops stopwords', () => {
    expect(words('The system MUST create Categories via category_handler and ClippingsParser')).toEqual([
      'create', 'category', 'category', 'handler', 'clipping', 'parser',
    ]);
  });

  it('maps operation synonyms to one term', () => {
    expect(words('Add, remove, browse, retrieve, edit, find, login')).toEqual([
      'create', 'delete', 'list', 'get', 'update', 'search', 'login',
    ]);
  });

  it('drops ids, numbers and very short tokens', () => {
    expect(words('FR-001 SC-002 T018 US1 42 a an of to')).toEqual([]);
  });
});

describe('routes', () => {
  it('reads HTTP routes from spec text, with and without method, parameters as *', () => {
    expect(routeTerms('when POST /categories/{id}?limit=10, then it returns 201; GET /products/ lists')).toEqual([
      'route:/categories/*', 'route:post:/categories/*', 'route:/products', 'route:get:/products',
    ]);
  });

  it('reads routes from code literals and router calls', () => {
    const code = 'r.Post("/categories/{id}", h)\nr.Get(`/products`, list)\napp.get(\'/api/search/:q\', fn)\nconst x = "/not a route"';
    expect(codeRouteTerms(code).sort()).toEqual(
      ['route:/api/search/*', 'route:/categories/*', 'route:/products', 'route:get:/api/search/*', 'route:get:/products', 'route:post:/categories/*'].sort(),
    );
  });
});

describe('term weights', () => {
  it('weights spec words 1 and spec routes 3', () => {
    const t = specTerms('Users can create categories with POST /categories');
    expect(t.get('create')).toBe(1);
    expect(t.get('category')).toBe(1);
    expect(t.get('route:post:/categories')).toBe(3);
  });

  it('weights path words 3, route literals 3 and content words by frequency up to 1', () => {
    const t = fileTerms('internal/handlers/category_handler.go', 'func CreateCategory() {}\nr.Post("/categories", h)\n// token token token token');
    expect(t.get('category')).toBe(3);
    expect(t.get('handler')).toBe(3);
    expect(t.get('route:post:/categories')).toBe(3);
    expect(t.get('create')).toBeCloseTo(2 / 3); // CreateCategory + r.Post
    expect(t.get('token')).toBe(1);
  });
});
