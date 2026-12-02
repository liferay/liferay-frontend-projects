# FDS client extensions

Reference for `client-extensions.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: written from liferay-portal master code (Nov 2026), @liferay/js-api 0.10.0 and the team's description. Part of the frontend-data-set topic; start at README.md. This is the FDS slice of the planned Client extensions framework topic. -->

## What the reviewer needs to know

Client extensions are how **third-party developers** extend FDS without portal code. This is a public contract with customers' deployed extensions. It is stricter than the internal props-transformer contract ([`props-transformers.md`](props-transformers.md)), because no `git grep` in portal can find the consumers.

| Extension | CET type | Where FDS consumes it | Types in `@liferay/js-api/data-set` |
| --- | --- | --- | --- |
| Table cell renderer | `FDSCellRendererCET` | Table fields with a client extension renderer (`views/table/Table.tsx`) | `FDSTableCellHTMLElementBuilder`, `FDSTableCellHTMLElementBuilderArgs` |
| Filter | `FDSFilterCET` | `type: 'clientExtension'` filters (`ClientExtensionFilter.tsx`), `L_DATA_SET_CLIENT_EXTENSION_FILTER` | `FDSFilter`, `FDSFilterData`, `FDSFilterHTMLElementBuilder`, `FDSFilterODataQueryBuilder`, `FDSFilterDescriptionBuilder` |
| Visualization mode | `FDSVisualizationModeCET` | Views with `contentRenderer: 'clientExtension'` (`views/client_extension/ClientExtensionView.tsx`) | `FDSVisualizationMode`, `FDSVisualizationModeArgs`, `FDSVisualizationModeInstance`, `FDSVisualizationModeItem`, `FDSVisualizationModeSchema`, `FDSVisualizationModeSelection` |
| Search/filter delegation | (any page app, often a custom element) | `FDSConnection` ([`filters-search-sorting.md`](filters-search-sorting.md)) | `FDSConnection` and the `FDSConnection*` types |

- **Where the types come from:** they are defined in `@liferay/js-api`.
  - Its source is in liferay-frontend-projects at `client-extensions/js-api/data-set/` (`cell-renderer.ts`, `connection.ts`, `filter.ts`, `visualization-mode.ts`).
  - Portal consumes the published version: `"@liferay/js-api": "0.10.0"` in `frontend-data-set-web/package.json`, `frontend-js-web/package.json` and `frontend-js-dependencies-web/package.json`.
  - The sample workspace extensions pin older versions.
- **Loading:** `FrontendDataSet.tsx` loads filter and cell extensions with `loadClientExtensions`.
  - A failed resolution sets `clientExtensionResolutionError` on the filter or field.
  - Filters with an error are hidden from the filters dropdown (`FiltersDropdown.tsx:38`).
  - Cells with an error are drawn without the extension renderer (`Table.tsx:669`).
  - Visualization modes render through `getClientExtensionViewComponent` and show an alert on error (`ClientExtensionView.tsx`).
- **Serialization:** client extension filters and renderers reach the component through `CustomFDSSerializer` (custom data sets) and through Java views and filters in samples (`AdvancedClientExtensionFDSFilter`, `AdvancedTableFDSView`). A props transformer can also build client extension views in JS ([`props-transformers.md`](props-transformers.md), #3).
