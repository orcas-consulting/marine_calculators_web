# Marine Calculators maintainer handoff

Snapshot: 28 November 2026. This is the Vue application repository. Start here, then inspect the current branch and working tree. The README's early migration inventory and JSON reset/export description are historical.

## Purpose and design

Marine Calculators is a free-to-use coastal and marine engineering website from Dougal Greer / ORCAS Consulting. The application source is proprietary. See LICENSE. The browser performs calculations locally. Show the governing equations, sources, units, assumptions and applicability so engineers can check results and students can understand them.

Preserve the original Shiny design: coastal panorama and ORCAS logo, compact menus, coloured Input / Output / Graphical panels, white backgrounds, and expandable Background sections. Keep Home photos circular. Use thin black frames around plot axes, faint grid lines at ticks, and enough margin for tick labels, axis titles and legends. Include units in hover text. Use the existing info circles for short, substantive explanations. Avoid duplicate text on the banner, generic promotional copy, and em dashes in user-facing prose.

## Where things live

- `src/App.vue`: navigation, hash routes, calculator selection and page metadata. Preserve dropdown dismissal on selection and nested Engineering folders.
- `src/engineering/`: numerical functions. UI results and sensitivity plots should call the same functions.
- `src/calculators/`: dedicated Vue components for larger calculators. `RemainingCalculator.vue` is the configuration-driven component for simpler tools and their backgrounds.
- `src/components/`, `src/styles/main.css`: shared Plotly chart, info tips and presentation. KaTeX renders the equations.
- `src/export/`: ExcelJS workbook generators. `tests/`: Vitest numerical, boundary and workbook coverage.
- `src/pages/`, `public/`: Home, Resources, images, favicon and discovery files. Audit sitemap, robots and llms.txt when changing public scope. `src/analytics.ts` is the analytics entry point. Confirm actual configuration before claiming tracking is active.
- The workspace parent contains `shiny_app/marine_calculators2`, including `R/app_background.R`, `R/ocean_funcs.R`, and the original modules and assets. Treat it as reference material and keep it out of this repository. The workspace also has `stive_shallow_water_waves`. The separate EurOtop Shiny reference was supplied at `E:/work/02_nonpaying_projects/445_eurotop_calculators` if accessible.

## What has shipped

- Waves: linear theory, shoaling/refraction, Stokes drift, Carter and Breugem/Holthuijsen wind-wave tools, cyclone waves, Stive extreme individual heights and Battjes/Groenendijk shallow-water distribution. Linear wave orbitals widen towards the surface. The shared linear wavelength approximation comes from Fenton and McKee (1990). Battjes/Groenendijk supplies the distribution and EurOtop supplies the spectral-height conversion in this implementation.
- Sediment: fall velocity, combined wave/current bed shear, critical current, bed shear and orbital velocity, beach-face slope, and sediment density/porosity. The reference audit restored Van Rijn and Lara/Pemberton for density and Komar/Miller for critical orbital velocity. Compare the Shiny executable equations with its prose when they disagree. For example, the density code uses 415 for clay while the Shiny background says 420. The web formula preserves the executable coefficient.
- Run-up & Setup: Stockdon beach run-up/setup, Sánchez fringing-reef wind/wave setup, and Saville enclosed-basin wind setup. At Dougal's request, the continental-shelf discussion was removed.
- Engineering: Van der Meer double-layer rock sizing uses storm duration to derive the number of waves. EurOtop 2018 has separate Dikes, Armoured Rubble and Vertical/Steep Walls calculators. See each page for supported geometry and run-up/percentage overtopping outputs. The vertical tool is for plain walls, so its geometry uses toe depth h. Depth d above a toe mound belongs to the composite-wall method. Graph annotations identify equation regimes and mark the changeovers. Wave Transmission groups submerged breakwaters and Reef Balls. Both take period and calculate deep-water wavelength.
- Backgrounds and illustrations were ported from Shiny. The citation audit restored missing sources and added online links where available, including the official EurOtop manual and Sánchez paper. Resources includes the Deltares and HR Wallingford overtopping tools. Preserve attribution and check redistribution terms before adding third-party code or images.

## Current boundaries and pending decisions

- Dougal confirmed written permission to adapt and distribute John Fenton's FOURIER program on 7 December 2026. The restored experimental Nonlinear Regular Wave Theory calculator is available only through the `?preview=1` navigation. It models periodic regular waves, not an isolated solitary wave. Preserve Fenton's attribution and the independent Fenton and McKee linear approximation and citation.
- BEWARE is a separate project because of its fitted model and deployment requirements. Solitary-wave tools are a possible future addition. The original Shiny app had no cnoidal/nonlinear solver modules.
- Excel templates are intended for repeat calculations. Seed the first row with the active case, keep inputs editable, and retain units, reference and formula visibility. For empirical branch rules, make applicability visible when new rows leave the equation's range. There is no planned Fourier workbook.
- Keep the internal validation evidence available to maintainers. Dougal asked to remove the public validation register and badges. Method-specific applicability checks still help users interpret results.
- GitHub Pages is the development host. The eventual domain is undecided and Dougal deferred Google Analytics setup. When the domain and measurement ID are confirmed, verify calculator-level tracking and aggregate country reporting. Preserve equations and citations as crawlable text and review canonical URLs and indexing at launch.

## Candidate calculator roadmap

Prioritise established methods for idealised conditions with a small set of representative inputs, such as one local depth, wave height and period, sediment size or a standard structure geometry. Keep bathymetric profiles, survey data, spatial grids and site models in a separate project category. BEWARE is off the active backlog. Confirm the method, edition, applicability and benchmark before implementing. Start with the USACE Coastal Engineering Manual (CEM), the Rock Manual (C683) and original method papers.

1. **Local scour at coastal structures.** Start with one clearly defined case, such as wave-driven scour at a vertical seawall toe. Consider combined wave/current scour at a cylindrical pile as a separate calculator. Inputs and validity should distinguish wave forcing, sediment mobility and structure geometry. Show equilibrium depth, datum and applicability. Add time development only if a source supports it.
2. **Toe armour stability.** Use Rock Manual guidance for a submerged rubble-mound toe. Expose toe depth, stone size and damage criteria. Keep armour stability and scour depth as distinct outputs derived from distinct methods.
3. **Armour, underlayer and filters.** Extend the existing rock sizing suite with armour grading and layer thickness, granular filter retention and permeability, and underlayer sizing checks. Include a labelled cross-section and identify the specific grading convention.
4. **Depth-limited breaking and beach behaviour.** Consider a local breaker-height or breaking-limit calculator with one depth and, where the method requires it, one representative slope. Beach-state indicators such as dimensionless fall velocity also fit this scope. Distinguish individual and spectral heights.
5. **Additional transmission and reflection.** Consider emerged and low-crested rubble mounds using published methods with explicit calibration ranges. Compare candidate methods where their ranges overlap. Identify the period and wavelength definitions used in each.
6. **Coastal sediment transport.** Consider CEM longshore transport screening and an optional wave/current sediment transport calculator. Show sign convention, volumetric units, porosity treatment and the difference between instantaneous potential transport and an annual estimate.
7. **Structure loading and overtopping.** Consider wave forces on piles, wave pressures on vertical structures, or additional EurOtop geometry and overtopping volumes. Keep different loading regimes explicit. Prioritise methods with published worked examples.
8. **Simple wave loads and sediment checks.** Consider wave force on a slender pile using specified local kinematics or a supported regular-wave theory, pipeline stability on an idealised seabed, and settling time through a specified water depth. Check these against the existing pile-loading candidate above when choosing the first implementation. Solitary-wave properties remain a possible later tool for idealised conditions.

9. **EurOtop 2018 composite vertical walls.** Add a separate Engineering → EurOtop 2018 entry for vertical walls with a significant toe mound, using the composite-wall guidance in Chapter 7. Use representative local wave conditions and structure dimensions. Show both the depth at the toe and the depth above the mound (d) on the geometry diagram. Explain the selected overtopping equation, applicability and regime changes. Benchmark the supported branches before publishing.

## Workflow and verification

Use Node.js and pnpm with the checked-in lockfile and CI configuration. From this directory, run `pnpm install`, `pnpm dev`, `pnpm test` and `pnpm build`. The build includes Vue type checking. On this Windows machine, if npm or pnpm is missing from PATH, inspect `Get-Command node,pnpm`. Prior checks successfully called the installed local Vue CLI, Vite and Vitest entry points using the Codex-bundled Node executable. A Stive workbook test has timed out in parallel runs and passed in isolation.

For each new calculator, identify the exact source and sample calculation first. Compare against a published worked example or independently reproduced calculation. Shiny parity checks migration behaviour. Independent benchmarks check the method implementation. Exercise boundary cases, units and branch changes. Inspect the graph and help text at desktop and narrow widths. Check workbook recalculation separately when a template is provided. Record what could and could not be benchmarked internally.

The GitHub repository is `dgreer1/marine_calculators_web`. A push to main triggers GitHub Actions and Pages. Confirm the successful deployment and test the affected live page before describing a change as live. Development URL: https://dgreer1.github.io/marine_calculators_web/
