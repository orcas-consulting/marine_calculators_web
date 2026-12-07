# Marine Calculators Web

A browser-based collection of coastal and marine engineering calculators. The application includes migrated R Shiny calculators and additional screening calculators from the maintained candidate roadmap.

Additional calculator pages are hidden from the normal menu. Add `?preview=1` to the home URL to reveal them; navigation retains the query so this can be bookmarked. This is not access control. Preview pages are excluded from the generated sitemap and marked noindex. Several calculations are provisional and must not be used for design without source verification.

The preview includes the experimental Fenton FOURIER regular-wave solver, restored with the owner's confirmed permission. It does not model an isolated solitary wave. The composite vertical-wall calculator appears under Engineering > EurOtop 2018 only in preview; its present formula is provisional and is not the EurOtop composite-wall method.

## Technology

- Vue 3 and TypeScript
- Vite
- Plotly.js
- Vitest
- GitHub Actions and Nginx static hosting

All normal calculations run locally in the browser. There is no application server
or user session to expire.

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
- `src/calculators/` contains calculator UI, defaults, plot-series builders, and
  display behaviour.
- `src/components/` contains shared presentation components.
- `tests/` contains numerical parity and boundary tests.

Plots call the same engineering functions as headline results. Browser inputs are
saved in namespaced local storage and may be reset or exported as versioned JSON.

## Deployment

`.github/workflows/deploy-pages.yml` preserves GitHub Pages deployment on `main`
and runs tests for pull requests. The default build base is
`/marine_calculators_web/`; the default canonical URL is RippleForecast.
Set `VITE_BASE_PATH` and `VITE_SITE_URL` to build for another host. The build
updates entry-page metadata, `robots.txt`, `sitemap.xml`, and `llms.txt` together.
`VITE_SITE_URL` must include a trailing slash.

`.github/workflows/deploy-ocean.yml` is an optional, independent release workflow.
Set repository variable `OCEAN_DEPLOY_ENABLED=true` to enable it. Only a pushed
`v*` tag deploys to <https://rippleforecast.com/calculator/>; manual runs test and
build without deploying. The tagged commit must belong to `main` history.
Deployments are serialized and never cancelled mid-transfer.

Node.js 24 and pnpm are build-time dependencies only. Ocean serves `dist/` with
Nginx; no Node.js process, database, or changes to the main wave application are
required. The ocean workflow explicitly builds with `/calculator/` and the ocean
public URL; it does not change Pages build settings.

### Release configuration

Configure these repository-level settings in the repository publishing tags:

- Variable `OCEAN_DEPLOY_ENABLED`: `true` to opt in; unset disables ocean jobs.
- Variable `OCEAN_HOST`: Ocean SSH address, port 22.
- Secret `OCEAN_SSH_PRIVATE_KEY`: Dedicated `marine-deploy` Ed25519 key.
- Secret `OCEAN_KNOWN_HOSTS`: Pinned host key verified through existing SSH access.

The deploy job references environment `ocean` for deployment tracking. An
administrator should create it ahead of time, allow only `v*` tags, and move the
two secrets there if environment-scoped protection is required. Otherwise GitHub
creates the environment on its first deployment, without protection rules.
Repository-level secrets are accessible to other workflows with the necessary
permissions; merely marking this workflow tag-only is not a security boundary.

Protect release tags: allow only trusted publishers to create `v*`, and disallow
tag updates and deletion. Each repository should have a distinct restricted
deployment key so access can be revoked independently.

The optional repository variable `VITE_GA_MEASUREMENT_ID` enables analytics.
Never put private credentials in `VITE_*` variables: they are included in browser
assets.

Ocean's root-owned `/usr/local/sbin/deploy-marine-calculators` is installed from
`scripts/deploy-calculator.py`. The dedicated SSH key is restricted to that
receiver through an `authorized_keys` forced command; shell access, forwarding,
and PTYs are disabled. The receiver accepts only `check` or
`deploy <commit-sha> <tag>`. Its sudo rule grants access only to that receiver.
Receiver changes require a separate administrator installation; the workflow
cannot upload executable deployment code.

After the workflow has been merged and pushed to `main`, publish a version tag
pointing to the intended commit:

```sh
git tag v1.0.0 <commit-sha>
git push origin v1.0.0
```

Pushing the tag publishes to production automatically; do not push a release tag
until the replacement is approved. Use a new tag for each release rather than
moving existing tags.

### Activation and rollback

The receiver validates the archive, stages files under
`/var/www/calculator-releases/`, and atomically changes `/var/www/calculator`.
The first release preserves the existing R Shinylive directory; subsequent
releases preserve their predecessors. Existing hashed assets remain available
for already-open browser tabs. No release cleanup runs automatically.

An origin HTTP smoke check verifies the entry page and its scripts/styles. A
failed check restores the previous release. The workflow separately checks the
public `release.json` SHA and tag through Cloudflare. A public-check failure
marks the workflow failed but does not automatically undo a successful origin
activation; inspect CDN behavior before rolling back.

The retained `shinylive-sw.js` URL retires old calculator Service Workers and
removes only calculator-scoped cached requests, leaving other site caches alone.
The Vue entry point also requests an update of an existing calculator worker.

For an operator rollback, use the previous release path printed by the receiver.
On ocean, replace only the calculator symlink atomically:

```sh
sudo python3 - /var/www/calculator-releases/<previous-release> <<'PY'
import os, pathlib, sys
target = pathlib.Path(sys.argv[1]).resolve(strict=True)
assert target.parent == pathlib.Path("/var/www/calculator-releases")
assert (target / "index.html").is_file()
link = pathlib.Path("/var/www/calculator-rollback")
link.symlink_to(target)
os.replace(link, "/var/www/calculator")
PY
```

Verify `/calculator/` and the main site after rollback. Rolling back to the R
directory restores its original files, including its Service Worker.

The canonical site is `https://rippleforecast.com/calculator/`. For a build served there, set `VITE_BASE_PATH=/calculator/` and `VITE_SITE_URL=https://rippleforecast.com/calculator/` before building. The default asset base remains `/marine_calculators_web/` for the GitHub Pages development deployment. The build creates an `index.html` for each calculator and generates a sitemap from the route list. The host must publish these directories and serve their index files for direct visits and refreshes. The site's root `robots.txt` should reference `https://rippleforecast.com/calculator/sitemap.xml`; a `robots.txt` under `/calculator/` is not used as the site's root robots file.

Old `#calculator-id` links are converted to their clean URL in the browser. If the canonical site moves, update both build variables and arrange permanent redirects for the old URLs at the hosting layer. Update RippleForecast's root sitemap or submit the calculator sitemap in Search Console.

Google Analytics remains optional and disabled unless `VITE_GA_MEASUREMENT_ID` is set at build time. Confirm the measurement ID, consent requirements and deployment process with the RippleForecast maintainer before enabling it.

## Scope

The R Shiny source is a local numerical reference and is not part of this repository. Cnoidal/nonlinear wave modules are not present in that source. The separate FOURIER adaptation models periodic regular waves, not isolated solitary waves.

## Licence and use

This is proprietary software, not an open-source project. The hosted calculators
may be used for their intended calculation functions, and users may use results
and spreadsheets generated from their own inputs. The source code may not be
copied, modified, redistributed, incorporated into another product, or used to
create derivative works without prior written permission. See [LICENSE](LICENSE)
for the complete notice.

Third-party material remains subject to its own terms. Technical publications
cited by the calculators remain the property of their respective authors and
publishers.
