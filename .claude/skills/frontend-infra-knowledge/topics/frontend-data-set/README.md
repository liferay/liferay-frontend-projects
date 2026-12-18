# Frontend Data Set (FDS)

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description; no old guideline covered FDS. -->

**Applies to:** `modules/apps/frontend-data-set/**`, the `<frontend-data-set:*>` taglib, imports of `@liferay/frontend-data-set-web`, Java data set definitions (`SystemFDSEntry`, FDS views, filters, actions, sorts), props transformers of data sets, the `L_DATA_SET*` object definitions, the Data Set fragment, and `@liferay/js-api/data-set`.

The Frontend Data Set is the component that renders lists of items across most of the admin UI, and on pages built by end users. Lists can be shown as tables, lists, cards and other views, with search, filters, sorting, pagination, selection and actions.

These documents explain how it is built and why. They are meant for developers who need to understand FDS before changing it, and for reviewers. Each file ends with a _Review tips_ section.

## Start here

-   **New to FDS, or designing a change:** read [`architecture.md`](architecture.md), then [`data-set-kinds.md`](data-set-kinds.md). Read the rest on demand.
-   **Reviewing an FDS change:** read [`review-checklist.md`](review-checklist.md), then the files whose area the change touches.

## The big picture

```mermaid
flowchart TD
    JSP["Admin JSP: data set taglib"] --> R[FDS renderer]
    PAGE["End-user page: Data Set fragment"] --> R
    R -->|"custom definition first, then system"| S{Serializers}
    S --> CS["Custom data sets (objects, Data Set Manager)"]
    S --> SS["System data sets (Java definitions)"]
    R -->|"props + props transformer"| PT[Props transformer]
    PT --> FDS["React FrontendDataSet"]
    JS["Hand-written JS (e.g. item selector)"] --> FDS
    FDS --> V["Views: table, list, cards, … and client extension modes"]
    FDS --> MB["Management bar: search, filters, sorts, creation menu, bulk actions"]
    EXT["External page app"] -.->|"takes over search or filters"| FDS
```

## Key design decisions

-   **One React component does the work.** All entry points (taglib, fragment, hand-written JS) end up rendering the same `FrontendDataSet` component. Behavior is fixed once, in one place, and every screen gets it.
-   **Configuration is data, behavior is code.** Serializers turn a data set definition into JSON props on the server. Anything that needs a function (click handlers, visibility rules, custom components) goes into a props transformer, a JS module that runs in the browser right before rendering.
-   **Definitions can live in code or in the database.** Java definitions ship with the product. Object-based definitions are created by admins in the Data Set Manager. A Java definition can be imported to make an editable copy, and import policies decide which parts keep following the code.
-   **REST first.** The normal path fetches items from a headless endpoint, with OData filtering, sorting and pagination. A server-side data provider path (classic display) exists for data no endpoint can serve, but it is not encouraged.
-   **Two extension audiences.** Portal developers extend a data set through props transformers, an internal contract. Third parties extend it through client extensions, a public and versioned contract.

## Which file answers what

| File                                                     | Explains                                                                                                         | Read it when working on                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [`review-checklist.md`](review-checklist.md)             | The cross-cutting regression matrix for any FDS change                                                           | Any FDS change (**always**, when reviewing)                                                       |
| [`architecture.md`](architecture.md)                     | The layers from the browser down, how props are built and in which order, headless vs classic display            | The React component as a whole, the renderer, serializers, the taglib, data providers             |
| [`data-set-kinds.md`](data-set-kinds.md)                 | The four ways a data set is defined, and what each one supports                                                  | Java data set definitions, direct renders of the component, taglib attributes, object definitions |
| [`importing.md`](importing.md)                           | Editable copies of system data sets and the import policies                                                      | Import code, import policies, ids of Java-defined items                                           |
| [`fragment.md`](fragment.md)                             | The Data Set fragment and URL token interpolation                                                                | `frontend-data-set-fragment-web`, token mappings, `LPD-38564`                                     |
| [`views-and-renderers.md`](views-and-renderers.md)       | Views, custom view components, cell and section renderers, empty states                                          | The `views` and `renderers` folders of the component, Java view definitions                       |
| [`filters-search-sorting.md`](filters-search-sorting.md) | Filters, search, sorting, pagination, external control through `FDSConnection`, state kept outside the component | The management bar controls, filter definitions, URL state, snapshots, user configuration         |
| [`actions-and-selection.md`](actions-and-selection.md)   | Item and bulk actions, the creation menu, selection                                                              | Actions, bulk actions, creation menu, selection state                                             |
| [`props-transformers.md`](props-transformers.md)         | The props-transformer contract and its use cases                                                                 | Anything a props transformer reads or produces; the sample transformers                           |
| [`client-extensions.md`](client-extensions.md)           | Cell renderer, filter and visualization mode client extensions, `@liferay/js-api/data-set`                       | Client extension handling in FDS, the `@liferay/js-api` dependency                                |
| [`data-set-manager.md`](data-set-manager.md)             | Placeholder for the Data Set Manager admin app                                                                   | `frontend-data-set-admin-web`, the `L_DATA_SET*` object definitions                               |

## Terms

-   **Data set:** a named configuration that feeds the React component: views, filters, actions, API URL and so on.
-   **System data set:** a data set defined in Java through `SystemFDSEntry`.
-   **Custom data set:** a data set stored as `L_DATA_SET` object entries and managed in the Data Set Manager.
-   **Old-way data set:** Java views, filters and actions with no `SystemFDSEntry`, configured through taglib attributes.
-   **View, or visualization mode:** how items are drawn (table, list, cards, …).
-   **Renderer:** draws one table cell or list section.
-   **Props transformer:** a JS module that receives the component props and returns the final ones.
-   **Import policy:** how an imported copy of a system data set keeps following the code.
-   **Classic display:** the taglib variant fed by a server-side data provider instead of a REST endpoint.

## Open flags and gaps

Each `REVIEW-FLAG` sits next to the claim it questions. These are the open ones in this folder:

-   [`data-set-kinds.md`](data-set-kinds.md): no ticket yet for the system serializer answering for data sets that are not system ones.
-   [`props-transformers.md`](props-transformers.md): two use cases have no Playwright guard.
-   [`architecture.md`](architecture.md): context contributors, URL resolvers, panels, inline editing, nested items and FDS events are not described.
-   [`views-and-renderers.md`](views-and-renderers.md): schema builders and what each view supports are not described.
-   [`filters-search-sorting.md`](filters-search-sorting.md): snapshots, user configuration and the `FDSConnection` handshake are not described.
-   [`data-set-manager.md`](data-set-manager.md): the whole Data Set Manager is still to write.
