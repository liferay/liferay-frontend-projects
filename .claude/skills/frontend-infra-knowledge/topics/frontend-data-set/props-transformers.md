# FDS props transformers: the internal contract

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Main reference: AdvancedPropsTransformer.ts in frontend-data-set-sample-web. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** anything a props transformer reads or produces: the `FrontendDataSet` props type and the other types exported by `@liferay/frontend-data-set-web`; custom renderers, custom views, per-item props, info panel, file drop, shared state atom, URL behavior, action and bulk action callbacks, creation menu handlers, selection filter options, `additionalProps`; how data sets declare a transformer (`SystemFDSEntry`, the `propsTransformer` taglib attribute); the sample transformers in `frontend-data-set-sample-web`.

## How it works

A **props transformer** is a JS module whose default export receives the props of the `FrontendDataSet` component and returns the final props. It runs in the browser, right before the component first renders, after the server has built the props ([`architecture.md`](architecture.md)).

**Why it exists:** server-side definitions are serialized to JSON, and JSON cannot carry functions or components. Click handlers, visibility rules, custom renderers and custom views all need code, so they live in a transformer that sits next to the definition.

**Who declares one:** any code-based data set.

-   A system data set declares it in its `SystemFDSEntry`.
-   An old-way data set passes it as a taglib attribute.

An imported copy keeps calling the transformer recorded at import time. Admins cannot edit transformers in the Data Set Manager: they are code.

**Who it is for:** transformers are an **internal contract for portal developers**. Third parties extend data sets through client extensions instead ([`client-extensions.md`](client-extensions.md)), a separate, public contract. The two must not be confused: an internal custom renderer is not a client extension renderer.

**Reference samples** are in `frontend-data-set-sample-web`:

-   `AdvancedPropsTransformer.ts` is the main reference and covers most use cases.
-   `CustomInternalViewPropsTransformer.ts`, `SingleSelectionPropsTransformer.ts`, `HiddenExcludeTogglePropsTransformer.ts`, `EmptyPropsTransformer.ts` and `FDSVisualizationModeCETPropsTransformer.ts` each cover one or two more.

### Use cases (each one is a contract)

| #   | Use case                         | What the transformer does                                                                                                                                                                                                                                                                    | Sample                                      |
| --- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1   | **Server data reaches JS logic** | Reads `additionalProps`, a free map the taglib passes through untouched, and uses it in callbacks or to build props.                                                                                                                                                                         | Advanced, FDSVisualizationModeCET           |
| 2   | **Custom view component**        | Adds a view that carries its own React component. The component receives the same props as a built-in view (items, actions, schema, selection callback, data set context).                                                                                                                   | CustomInternalView (`CarouselView`)         |
| 3   | **Views built in JS**            | Builds the views itself: a table with an inline schema, or a client extension visualization mode.                                                                                                                                                                                            | CustomInternalView, FDSVisualizationModeCET |
| 4   | **Change items on the fly**      | Gives table, list or cards views a `setItemComponentProps` function, which adjusts the props of each row, list item or card (class, image, sticker, title, schema).                                                                                                                          | Advanced                                    |
| 5   | **Internal custom renderers**    | Registers custom cell renderers (`customRenderers.tableCell`) and list section renderers (`customRenderers.listSection`) by name. Java view schemas and list schemas refer to them by that name.                                                                                             | Advanced, SingleSelection                   |
| 6   | **Info panel**                   | Provides the component of the info panel, which receives the selected items.                                                                                                                                                                                                                 | Advanced, SingleSelection                   |
| 7   | **Item action visibility**       | Adds `isVisible(item)` and `isDisabled(item)` to item actions.                                                                                                                                                                                                                               | CustomInternalView                          |
| 8   | **Bulk action visibility**       | Adds `isVisible` and `isDisabled` to bulk actions. They receive the selection, the select-all state, the active filters and the search.                                                                                                                                                      | Advanced                                    |
| 9   | **Action styling**               | Adds a `className` to actions, nested ones included.                                                                                                                                                                                                                                         | Advanced                                    |
| 10  | **Item action logic**            | Supplies `onActionDropdownItemClick` for all actions and/or `onClick` per action. The built-in click handler calls them after handling the action's target and before navigating. They receive the action, the event, the item, the items, and helpers to reload data and open a side panel. | Advanced                                    |
| 11  | **Bulk action logic**            | Supplies `onBulkActionItemClick`. It receives the action, the form and namespace, a reload helper and `selectedData`: the API URL and the selected items and keys or, under select all, the active filters and the search query instead.                                                     | Advanced                                    |
| 12  | **Creation menu logic**          | Replaces the creation menu with items that have `onClick` handlers, which receive a reload helper.                                                                                                                                                                                           | Empty                                       |
| 13  | **Filter defaults**              | Presets selection filters (`preloadedData`) or hides their exclude toggle (`showExcludeToggle`).                                                                                                                                                                                             | HiddenExcludeToggle                         |
| 14  | **File drop**                    | Enables dropping files onto the data set or onto items (`fileDropSettings`), and decides where drops are allowed and what happens to the files.                                                                                                                                              | Advanced                                    |
| 15  | **Shared state atom**            | Gives the data set a named `Liferay.State` atom, so other components on the page (such as search or filter fragments) share its state.                                                                                                                                                       | Advanced                                    |
| 16  | **URL behavior**                 | Chooses whether state in the URL pushes history, replaces it, or is off (`configInURLBehavior`).                                                                                                                                                                                             | CustomInternalView, SingleSelection         |
| 17  | **Pass-through**                 | Returns every prop it does not change, so serialized props keep flowing.                                                                                                                                                                                                                     | All                                         |

### What the contract covers

-   the names of the props and callbacks above;
-   the arguments those callbacks receive, and their shapes, including `selectedData` and its select-all form;
-   matching renderers by name, and the order in which renderers are resolved ([`views-and-renderers.md`](views-and-renderers.md));
-   the props a custom view and the info panel receive;
-   the types and enums exported by `@liferay/frontend-data-set-web` that the samples use: the props, view and schema types, the action types, the file drop settings, the filter and state types, the URL behavior enum, the default fetch headers, the `Card` component and the atom helper.

### Tests that guard it

The `advanced` Playwright suite of `frontend-data-set-web` exercises most use cases: actions, client extensions, URL state, renderers, drag and drop, empty state, filters, item customization, selection, search, sorting, columns, user views and accessibility. Smaller suites cover the other samples (`empty`, `hidden_exclude_toggle`, `fds_visualization_mode_cet`).

## Use cases and how-tos

-   **Adding behavior to a code-based data set:** write or extend its transformer, keep the pass-through, and keep logic keyed on stable action ids.
-   **Adding a new transformer capability to FDS:** add it to a sample transformer, cover it in a Playwright spec, and add a row to the table above.

## Pitfalls and side effects

-   **Consumers are invisible to the compiler.** A transformer is loaded by name at run time, so TypeScript does not flag a renamed prop in a consumer module. A search across `modules/apps` is the real check.
-   **Server-side changes can reach transformers.** Any change that makes a serializer value non-null changes what transformers receive.
-   **Renames break imported copies.** Renaming a transformer module breaks the copies that stored its name ([`importing.md`](importing.md)).

## Review tips

-   **Do not break the contract without saying so.** Every use case above is an API that must not break unless the PR explicitly says so: a stated breaking change, with the reason, the affected consumers found in portal (search for the prop or callback name and for `propsTransformer`), and a migration note. Without that statement, a change to any of these is **blocking**:
    -   callback names or arguments, including `selectedData` and its select-all form;
    -   visibility and disabled callbacks, or action class names;
    -   `setItemComponentProps`;
    -   custom renderer slots, name matching or resolution order;
    -   custom view support and the props views receive;
    -   the info panel component and its props;
    -   file drop, the shared atom, URL behavior;
    -   selection filter presets;
    -   `additionalProps` pass-through;
    -   the exported types.
-   **Transformer order.** It must still run last and receive all serialized props, from every entry point.
-   **Tests.** Ask for the matching Playwright specs, and for a sample plus a spec when a capability is added.

> **⚠️ REVIEW-FLAG [gap]:** Two use cases have no Playwright guard: the custom view component (use case 2, `CarouselView`) and clicking a creation menu item with a JS handler (use case 12). The empty sample's spec only checks that the button is rendered. Until specs exist, ask for manual checks when these are touched. Evidence: the `frontend-data-set-web` Playwright suites under `modules/test/playwright`.
