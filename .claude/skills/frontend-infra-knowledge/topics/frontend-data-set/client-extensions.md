# FDS client extensions

<!-- Sources: written from liferay-portal master code (Nov 2026), @liferay/js-api 0.10.0 and the team's description. Part of the frontend-data-set topic; start at README.md. This is the FDS slice of the planned Client extensions framework topic. -->

**Applies to:** client extension handling in `frontend-data-set-web` (client extension views, filters and cell renderers), the FDS client extension types (`FDSCellRendererCET`, `FDSFilterCET`, `FDSVisualizationModeCET`), client extension filters in custom data sets, the `@liferay/js-api` dependency and its `data-set` module.

## How it works

Client extensions let **third-party developers** extend data sets without portal code. They deploy JS modules that FDS loads at run time. This is a public contract with code that customers deploy: portal cannot search for those consumers, so the contract is stricter than the internal props-transformer contract ([`props-transformers.md`](props-transformers.md)).

| Extension                                      | What it does                                                                                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Cell renderer (`FDSCellRendererCET`)           | Draws a table cell. The module builds an HTML element from the cell's value and item.                                                       |
| Filter (`FDSFilterCET`)                        | A filter with its own UI. The module draws the filter UI, builds its OData expression and describes its value for the active filter labels. |
| Visualization mode (`FDSVisualizationModeCET`) | A whole view. The module draws the items in a container and reports selection back.                                                         |
| External control (`FDSConnection`)             | Not a CET type. A page app takes over search or filters ([`filters-search-sorting.md`](filters-search-sorting.md)).                         |

**The contract is typed in `@liferay/js-api`**, a published npm package:

-   its source lives in liferay-frontend-projects, under `client-extensions/js-api/`;
-   its `data-set` module defines what FDS passes to each extension and what it expects back;
-   portal pins one version, and customers build against whichever version they installed.

**Failures are isolated.** An extension that fails to load must not break the data set:

-   the filter is left out;
-   the cell is drawn without its renderer;
-   the visualization mode shows an error message in its place.

Data sets reference extensions through:

-   custom data sets (client extension filters, and sections that name a renderer);
-   Java views and filters;
-   views built by a props transformer.

## Use cases and how-tos

-   **A customer needs a custom cell, filter or view:** write the matching client extension against `@liferay/js-api/data-set`. The FDS samples (`FDSVisualizationModeCETPropsTransformer.ts`, the advanced client extension filter) show the wiring.
-   **Portal code needs the same thing:** use a props transformer, not a client extension.

## Pitfalls and side effects

-   **Shared rendering path.** Internal custom renderers and client extension renderers both feed table cells, so a change to renderer resolution affects both.
-   **Types are part of the contract.** Customers compile against them, so even a type-only change can break a deployed extension.

## Review tips

-   **Keep `@liferay/js-api` compatible.** A change to what FDS passes to an extension, or expects back, must match the `data-set` types. Changing those types needs a `@liferay/js-api` release (changelog and semver) and a dependency bump in portal. Extensions built against older versions must keep working, or the break must be stated.
-   **Failure isolation kept.** A missing or broken extension must not break the data set.
-   **Client extension type properties are public.** They are what deployed `client-extension.yaml` files set; renaming or removing one breaks them.
-   **Internal or third party?** Ask which audience a new capability is for. Portal-only needs belong in props transformers; customer needs belong here, with `js-api` types.
-   **Tests.** Ask for the client extension specs in the `advanced` and `fds_visualization_mode_cet` Playwright suites.
