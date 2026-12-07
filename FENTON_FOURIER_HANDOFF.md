# Fenton FOURIER module restoration

Dougal confirmed that the missing module is **Nonlinear Regular Wave Theory**, the periodic regular-wave calculator adapted from John Fenton's C++ FOURIER program. The complete browser implementation is in Git history. Upstream: [Fenton's steady-wave programs and instructions](https://johndfenton.com/Steady-waves/Fourier.html).

## Recover the exact implementation

- `7243668` introduced the C++/WebAssembly solver. `85de9a9` withdrew it, so **`85de9a9^`** is the snapshot immediately before withdrawal.
- In that snapshot, find the Vue page at `src/calculators/waves/theory-selection/TheorySelectionCalculator.vue`, the browser adapter at `src/engineering/waves/fourierSolver.ts`, the adapted C++ and build notes at `solver/fenton-fourier/`, the smoke test at `solver/test-fourier.mjs`, and the browser assets at `public/wasm/fourier.js` and `public/wasm/fourier.wasm`. The page displays the applicability map, theory explanations, nonlinear surface profile, harmonic spectrum and horizontal velocity field.
- `03f740c` subsequently removed the page from the app and redirected its old address to Home. The educational component still exists in the checkout.

## Restoration status

On 7 December 2026, Dougal confirmed written permission covering adaptation and distribution, with no additional terms. The solver has been restored to the bookmarkable `?preview=1` menu. It is an experimental periodic-wave solver, not a solitary-wave solver.

## Original restoration procedure

1. Run `git status --short` and preserve ongoing work. Inspect the old code with `git show 85de9a9^:solver/fenton-fourier/README.md` and `git show --stat 85de9a9`.
2. Restore the solver-specific files from `85de9a9^`: `solver/fenton-fourier/`, `solver/test-fourier.mjs`, `public/wasm/fourier.js`, `public/wasm/fourier.wasm` and `src/engineering/waves/fourierSolver.ts`. Use a path-scoped `git restore --source="85de9a9^" -- <paths>` after ensuring those paths contain no changes to preserve. Compare the old Vue component and solver-specific CSS with the current files and merge the relevant sections.
3. Register the page in the current route table (`src/routes.ts` in the current working tree), reconnect the component and Waves menu in `src/App.vue`, and update the special handling of the legacy `#theory-selection` link. The navigation has changed since withdrawal, so integrate with the current routing.
4. Follow the saved build notes, run `node solver/test-fourier.mjs`, `pnpm test` and `pnpm build`. Verify that a browser case loads both assets under the GitHub Pages base path and displays numerical results. Compare representative cases with the native solver and check that invalid or non-convergent cases produce clear feedback.

Retain the source attribution and independently check results before design use.
