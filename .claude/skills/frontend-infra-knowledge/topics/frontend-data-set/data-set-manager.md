# Data Set Manager

<!-- Sources: placeholder. Part of the frontend-data-set topic; start at README.md. -->

**Applies to:** `frontend-data-set-admin-web`, the `L_DATA_SET*` object definitions and their upgrades in `frontend-data-set-impl`, the custom serializer.

## How it works

The Data Set Manager is the admin app for **custom data sets**:

-   it creates and edits them as `L_DATA_SET` object entries and related entries ([`data-set-kinds.md`](data-set-kinds.md));
-   it imports system data sets as editable copies ([`importing.md`](importing.md)).

The custom serializer turns those entries into component props ([`architecture.md`](architecture.md)), and the Data Set fragment places them on pages ([`fragment.md`](fragment.md)).

**Why objects:** storing data sets as object entries gives them, for free, everything objects provide: permissions, export and import, batch data and upgrades. Admins then work with them like any other object data.

## Pitfalls and side effects

-   **Customer data.** Custom data sets and imported copies are stored data. A change in how the manager writes entries must still let the serializer read entries written before it.

## Review tips

-   **Object definition changes need upgrades.** New or renamed fields in `L_DATA_SET*` need a batch data change and an upgrade process for existing entries. The manager UI and the custom serializer must stay in step.
-   **Tests.** Ask for the `frontend-data-set-admin-web` Playwright suite when the manager or the import changes.

> **⚠️ REVIEW-FLAG [gap]:** The Data Set Manager is not described yet. Still to write:
>
> -   its screens and how each one maps to `L_DATA_SET*` entries;
> -   permissions;
> -   moving data sets between environments;
> -   how snapshots and user configurations relate to it;
> -   its test coverage.
>
> The "why objects" rationale above is an inference and needs confirmation. Evidence: `frontend-data-set-admin-web`.
