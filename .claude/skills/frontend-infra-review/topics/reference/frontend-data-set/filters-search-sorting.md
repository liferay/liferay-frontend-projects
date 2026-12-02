# FDS filters, search, sorting and pagination

Reference for `filters-search-sorting.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

## What the reviewer needs to know

- **Filters:** `type: 'selection' | 'dateRange' | 'dateTimeRange' | 'clientExtension'` (`utils/types.ts:566`), implemented in `management_bar/controls/filters/implementation/`.
  - Client extension filters come from `FDSFilterCET` ([`client-extensions.md`](client-extensions.md)).
  - Filters become OData `filter` strings (`utils/filters/getOdataFiltersStrings.ts`).
  - Server side, filters are Java `FDSFilter`/`GroupedFDSFilters` components with context contributors per type (`frontend-data-set-impl/.../filter/*FDSFilterContextContributor.java`), or `L_DATA_SET_*_FILTER` entries for custom data sets.
  - Selection filters accept `preloadedData` and `showExcludeToggle` from a props transformer ([`props-transformers.md`](props-transformers.md), #13).
- **Search:** plain search, `searchAsYouType`, `searchSuggestionsEnabled`, recent searches and `showSearch=false`. Local data mode uses `onItemsPropSearch`.
- **Sorting and pagination:**
  - sorts come from `FDSSorts`, and are imported as `DETACHED` copies;
  - deltas come from `listOfItemsPerPage`, with an initial delta and page;
  - the page resets when filters, search or sort change.
- **Delegation to external apps:** a page app can take over the data set's **search** and/or **filtering** through `FDSConnection`.
  - **Where it lives:** `js/api/FDSConnection.ts`, exported as the `api` submodule of `frontend-data-set-web` and typed by `@liferay/js-api/data-set/connection`.
  - **Ownership:** either `'search'` or `'filters'`. Each data set has one owner at a time, and a refused connection gets status `refused`.
  - **Filtering owners** push `FDSConnectionFilter` OData expressions, plus an opaque `customConfig` that is kept in the URL and handed back through `apply`.
  - **The bridge** is the data set's `Liferay.State` atom (`getFDSAtom`, `getOrCreateFDSAtom`).
- **State outside the component:**
  - config in the URL (`configInURLBehavior`, `readConfigFromURL`, `serializeFDSConfig`);
  - snapshots (`L_DATA_SET_SNAPSHOT`);
  - per-user configuration (`L_DATA_SET_USER_CONFIGURATION`, `saveDataSetUserConfigurationURL`);
  - the data set atom read by external apps.

## Use cases and how-tos

- **External app driving search or filters:** use `FDSConnection` from the `frontend-data-set-web` `api` submodule (typed by `@liferay/js-api/data-set/connection`) instead of reaching into the component.

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [gap]:** Not described yet: snapshots and their sharing (`frontend-data-set-impl/.../sharing/DataSetSnapshotSharingEntryInterpreter.java`), the user configuration lifecycle, and the full `FDSConnection` handshake (statuses `connecting`, `ready`, `refused`, `timeout`, `disconnected` in `@liferay/js-api/data-set/connection`).
