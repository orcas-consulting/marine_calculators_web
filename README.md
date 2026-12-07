# Marine Calculators Web

A browser-based collection of coastal and marine engineering calculators. The application includes migrated R Shiny calculators and additional screening calculators from the maintained candidate roadmap.

Additional calculator pages are hidden from the normal menu. Add `?preview=1` to the home URL to reveal them; navigation retains the query so this can be bookmarked. This is not access control. Preview pages are excluded from the generated sitemap and marked noindex. Several calculations are provisional and must not be used for design without source verification.

The preview includes the experimental Fenton FOURIER regular-wave solver, restored with the owner's confirmed permission. It does not model an isolated solitary wave. The composite vertical-wall calculator appears under Engineering > EurOtop 2018 only in preview; its present formula is provisional and is not the EurOtop composite-wall method.

## Technology

- Vue 3 and TypeScript
- Vite
- Plotly.js
- Vitest
- GitHub Actions and GitHub Pages

All normal calculations run locally in the browser. There is no application server or user session to expire.

## Local development

Requirements: Node.js 24 and pnpm 10.

```sh
pnpm install
pnpm dev
```

Run numerical tests and create a production build:

```sh
pnpm test
pnpm build
```

## Architecture

- `src/engineering/` contains framework-independent numerical functions.
- `src/calculators/` contains calculator UI, defaults, plot-series builders, and display behaviour.
- `src/components/` contains shared presentation components.
- `tests/` contains numerical parity and boundary tests.

Plots call the same engineering functions as headline results. Browser inputs are saved in namespaced local storage and may be reset or exported as versioned JSON.

## Deployment

`.github/workflows/deploy-pages.yml` tests and builds every pull request. A successful push to `main` deploys `dist/` to GitHub Pages using GitHub's official deployment actions.

In the GitHub repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** once. The published site will then be available under the repository's GitHub Pages URL.

The canonical site is `https://rippleforecast.com/calculator/`. For a build served there, set `VITE_BASE_PATH=/calculator/` and `VITE_SITE_URL=https://rippleforecast.com/calculator/` before building. The default asset base remains `/marine_calculators_web/` for the GitHub Pages development deployment. The build creates an `index.html` for each calculator and generates a sitemap from the route list. The host must publish these directories and serve their index files for direct visits and refreshes. The site's root `robots.txt` should reference `https://rippleforecast.com/calculator/sitemap.xml`; a `robots.txt` under `/calculator/` is not used as the site's root robots file.

Old `#calculator-id` links are converted to their clean URL in the browser. If the canonical site moves, update both build variables and arrange permanent redirects for the old URLs at the hosting layer. Update RippleForecast's root sitemap or submit the calculator sitemap in Search Console.

Google Analytics remains optional and disabled unless `VITE_GA_MEASUREMENT_ID` is set at build time. Confirm the measurement ID, consent requirements and deployment process with the RippleForecast maintainer before enabling it.

## Scope

The R Shiny source is a local numerical reference and is not part of this repository. Cnoidal/nonlinear wave modules are not present in that source. The separate FOURIER adaptation models periodic regular waves, not isolated solitary waves.

## Licence and use

This is proprietary software, not an open-source project. The hosted calculators may be used for their intended calculation functions, and users may use results and spreadsheets generated from their own inputs. The source code may not be copied, modified, redistributed, incorporated into another product, or used to create derivative works without prior written permission. See [LICENSE](LICENSE) for the complete notice.

Third-party material remains subject to its own terms. Technical publications cited by the calculators remain the property of their respective authors and publishers.
