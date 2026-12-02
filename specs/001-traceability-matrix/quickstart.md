# Quickstart: Traceability Dashboard

## Use it

1. Open https://leonelmerino.github.io/spectra/ in Safari or Chrome.
2. Either paste `https://github.com/emi-dm/SpecKit-Example` and press **Open**, or press **Choose folder** and pick a local clone.
3. The dashboard shows the specification tree, the code treemap (area = lines of code, color = link state), the task strip and the dependency graph.
4. Select **US1** in the specification panel. The treemap highlights `backend/src/services/storage.js` among others, and the strip highlights the US1 tasks.
5. Select `storage.js`. The detail panel shows task T018 in `tasks.md` and opens `storage.js`.
6. Zoom the treemap into `backend/src/`. The graph shows `api/` above `services/` and `models/`.
7. Check the gap summary: `backend/test-performance.js` and the two `backend/tests/performance/*.js` files are unlinked.
8. The **Matrix** tab shows the specification × code matrix for the filtered feature. The **Overlap** and **Evolution** tabs come from features 003 and 004; the README explains every view.

## Develop

```bash
npm install
./fixtures/fetch.sh
npm test              # core + component tests
npm run e2e           # Playwright, Chromium + WebKit
npm run dev           # http://localhost:5173/spectra/
```

## Validate the feature (Definition of Done)

- [x] `npm test` and `npm run e2e` pass. They cover all fixtures, including Spectra itself.
- [x] Inventories match: explicit links reach 100% precision and recall (SC-002).
- [x] The SC-003 report, printed by `npm test -w @spectra/core -- infer`, shows ≥ 0.60 precision and ≥ 0.65 recall on `product-api` (0.64 and 0.78 since feature 005).
- [x] Performance tests: 1,000 synthetic files analyzed in ≤ 2 s; selection updates all views in ≤ 200 ms on relego (SC-006).
- [x] Dependency inventories match (SC-007).
- [x] Manual live check, once (2026-12-02: FR-010 → `internal/server/router.go:36` in two selections): open `https://github.com/mfsimonbrz/spec-kit-example` on the deployed site in Safari, pick feature 002, and reach a code line in two selections (SC-001, SC-004).
