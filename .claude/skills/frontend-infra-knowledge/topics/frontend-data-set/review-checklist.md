# FDS review checklist (cross-cutting)

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** any FDS change. Read it with [`README.md`](README.md) when reviewing, or when planning a change, to see what it must not break.

## Why coverage matters in FDS

The `FrontendDataSet` component is shared by:

-   hundreds of admin screens;
-   customers' custom data sets and imported copies;
-   customers' client extensions.

All of them reach it through several entry points. A change that fixes one screen can break another one that the author never opened. So FDS changes must keep existing behavior, and a review checks coverage, not only the case being fixed. The aspect files explain each area; this file lists what to check across all of them.

## Review tips: the regression matrix

For each row, ask the author which cases were checked. A gap is not automatically blocking, but it must be a conscious choice stated in the PR.

-   **Entry points.** Does the change reach each of these, and does it work there? A prop added in only one serializer, or only in the taglib, silently differs between entry points.

    | Entry point                                        | Explained in                                                                           |
    | -------------------------------------------------- | -------------------------------------------------------------------------------------- |
    | Hand-written JS render, including local data mode  | [`architecture.md`](architecture.md), [`data-set-kinds.md`](data-set-kinds.md)         |
    | Headless display taglib                            | [`architecture.md`](architecture.md)                                                   |
    | Classic display taglib                             | [`architecture.md`](architecture.md)                                                   |
    | The Data Set fragment, with `LPD-38564` on and off | [`fragment.md`](fragment.md)                                                           |
    | System data sets                                   | [`data-set-kinds.md`](data-set-kinds.md)                                               |
    | Old-way data sets configured by taglib attributes  | [`data-set-kinds.md`](data-set-kinds.md)                                               |
    | Custom data sets                                   | [`data-set-kinds.md`](data-set-kinds.md), [`data-set-manager.md`](data-set-manager.md) |
    | Imported copies, under each import policy          | [`importing.md`](importing.md)                                                         |

-   **Views:** every built-in view and client extension visualization modes ([`views-and-renderers.md`](views-and-renderers.md)).
-   **Selection:** single, multiple, select all, custom keys, preset selection, across pages and filters, nested items ([`actions-and-selection.md`](actions-and-selection.md)).
-   **Filtering:** every filter type, grouped and restored filters, filtering owned by an external app ([`filters-search-sorting.md`](filters-search-sorting.md)).
-   **Search:** every search mode, external ownership, local mode.
-   **Pagination and sorting:** page sizes, totals, the reset on changes, sorts in imported copies.
-   **Actions:** item actions, bulk actions, the creation menu, every target, classic display providers.
-   **State outside the component:** URL, snapshots, user configuration, shared atoms. Any change to their shape needs a story for data already stored.
-   **Contracts:**
    -   the props-transformer contract is internal, and breaking it without saying so is blocking ([`props-transformers.md`](props-transformers.md));
    -   the client extension contract is public and versioned ([`client-extensions.md`](client-extensions.md));
    -   the Java API and taglib attributes are public ([`architecture.md`](architecture.md)).
-   **Empty, loading and error states**, for API data and for local items.
-   **Accessibility** of new controls.

## Tests to ask for

-   **Jest:** the `frontend-data-set-web` tests, for component logic.
-   **Playwright:** the `frontend-data-set-web` suites under `modules/test/playwright`. Pick the ones that match the rows above. `advanced` is the broadest, and guards the props-transformer contract. The others cover classic display, React-only use, delegated filters, content renderers, dynamic actions, empty state, external control, client extension visualization modes and the exclude toggle.
-   **Other suites:** the `frontend-data-set-admin-web` and `frontend-data-set-fragment-web` suites, when the Data Set Manager, import or the fragment are touched.
-   **Manual checks:** for the cases no spec covers (see the flag in [`props-transformers.md`](props-transformers.md)).
