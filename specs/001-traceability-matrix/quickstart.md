# Quickstart: Traceability Matrix

## Use it

1. Open https://leonelmerino.github.io/spectra/ in Safari or Chrome.
2. Either paste `https://github.com/emi-dm/SpecKit-Example` and press **Open**, or press **Choose folder** and pick a local clone.
3. Pick feature **001**. The matrix shows stories and requirements as rows and code folders as columns.
4. Expand `backend/` → `src/` → `services/`. The **US1 × storage.js** cell is explicit.
5. Select that cell. The detail panel shows task T018 in `tasks.md` and opens `storage.js`.
6. Check the gap summary: `backend/test-performance.js` and the two `backend/tests/performance/*.js` files are unlinked.

## Develop

```bash
npm install
./fixtures/fetch.sh
npm test              # core + component tests
npm run e2e           # Playwright, Chromium + WebKit
npm run dev           # http://localhost:5173/spectra/
```

## Validate the feature (Definition of Done)

- [ ] `npm test` and `npm run e2e` pass. They cover all fixtures, including Spectra itself.
- [ ] Inventories match: explicit links reach 100% precision and recall (SC-002).
- [ ] The SC-003 report, printed by `npm test -w @spectra/core -- infer`, shows ≥ 0.70 precision and ≥ 0.70 recall on `product-api`.
- [ ] Performance test: 1,000 synthetic files analyzed in ≤ 2 s.
- [ ] Manual live check, once: open `https://github.com/mfsimonbrz/spec-kit-example` on the deployed site in Safari, pick feature 002, and reach a code line in two selections (SC-001, SC-004).
