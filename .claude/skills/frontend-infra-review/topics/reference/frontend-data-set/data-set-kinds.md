# FDS data set kinds

Reference for `data-set-kinds.md`. Not loaded by default; grep it when a checklist item needs background.

<!-- Sources: written from liferay-portal master code (Nov 2026) and the team's description. Part of the frontend-data-set topic; start at README.md. -->

## What the reviewer needs to know

A "data set" is a configuration that feeds the React component. There are four kinds. They differ in where their configuration comes from, which serializer (if any) handles them, and whether they can be imported into the Data Set Manager.

| Kind | Configuration comes from | Serializer | Importable |
| --- | --- | --- | --- |
| Manual (JS) | Props built in JS | none | no |
| System (`SystemFDSEntry`) | Java entry + components keyed by name | `SystemFDSSerializer` | yes |
| Old way (Java, not migrated) | Java views/filters/actions + taglib attributes | the taglib serializes views and filters itself; see the discrepancy below | no |
| Custom (object-based) | `L_DATA_SET*` object entries | `CustomFDSSerializer` | n/a (they are the import target) |

- **Manual (JS):** the consumer builds the props itself and renders `<FrontendDataSet>` directly, with no serializer involved. Example: the modern item selector, `frontend-js-item-selector-web/.../item_selector/ItemSelectorModal.tsx:284`. About 40 files outside `frontend-data-set` render the component directly.
- **System, `SystemFDSEntry`** (`frontend-data-set-api/.../SystemFDSEntry.java`): a Java component registered by name in `SystemFDSEntryRegistry`.
  - **It declares:** title, description, REST application, endpoint and schema, items per page, search options, snapshots, symbol, and an optional `getPropsTransformer()`.
  - **Separate OSGi components**, keyed by the same data set name, provide the rest: `FDSView`, `FDSFilter`, `GroupedFDSFilters`, `FDSItemsActions`, `FDSBulkActions`, `FDSCreationMenu`, `FDSSorts`, plus context contributors.
  - About 25 implementations exist in master.
  - **Only these can be imported** into the Data Set Manager: the import command reads the entry's properties (`ImportSystemDataSetMVCResourceCommand.java:105-150`). See [`importing.md`](importing.md).
- **Java-based, not yet migrated ("old way"):** views, filters and actions are registered by name in Java, but there is no `SystemFDSEntry`.
  - These are not system data sets, and are not meant to go through the system serializer at render time.
  - The taglib serializes their Java views and filters itself ([`architecture.md`](architecture.md), taglib layer).
  - Everything a `SystemFDSEntry` would declare comes from **taglib attributes**: API URL, props transformer, pagination, search options, and so on.
  - They are not importable. Migrating one means writing its `SystemFDSEntry`.
- **Custom (object-based):** object entries of the `L_DATA_SET` object definition and its related definitions:
  - `L_DATA_SET_ACTION` and `L_DATA_SET_SORT`;
  - `L_DATA_SET_{TABLE,LIST,CARDS}_SECTION`;
  - `L_DATA_SET_{SELECTION,DATE,CLIENT_EXTENSION}_FILTER`;
  - `L_DATA_SET_SNAPSHOT` and `L_DATA_SET_USER_CONFIGURATION`;
  - the `L_DATA_SET_TO_*` relationships.

  The definitions live in `frontend-data-set-impl/.../batch/01-object-definition.batch-engine-data.json`. They are managed in the **Data Set Manager** app (`frontend-data-set-admin-web`, see [`data-set-manager.md`](data-set-manager.md)). `CustomFDSSerializer` serves them, and only answers for active entries with properties (`isAvailable`).

## Flags from Pitfalls and side effects

> **⚠️ REVIEW-FLAG [gap]:** The discrepancy above is confirmed by the team, but there is no ticket or decision yet on whether to fix `SystemFDSSerializer.isAvailable()` or to document the current behavior. Link the ticket here once it exists. Evidence: `frontend-data-set-impl/.../serializer/SystemFDSSerializer.java:73-83`, `.../view/FDSViewRegistryImpl.java` `getFDSViews`.
